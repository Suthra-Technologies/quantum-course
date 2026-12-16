import fs from 'fs';
import path from 'path';
import { readJson, writeJsonAtomic } from '../utils/jsonStore.js';
import { VisualConcentrationData } from '../agent/lectureScriptAgent.js';
import { LLMUnavailableError } from './BaseAgent.js';
import { assembleLecture, LessonPlannerAgent, SegmentWriterAgent } from './LectureAgents.js';
import { COHERENCE_JUDGE, LLMJudge } from './judges/LLMJudge.js';
import { SchemaValidator, visualFingerprint } from './judges/SchemaValidator.js';
import { RefinementLoop } from './RefinementLoop.js';
import { ReviewPanel } from './ReviewPanel.js';
import { Candidate, ClassBrief, ConsensusResult, JudgeReport, LessonPlan, LoopConfig, LoopOutcome } from './types.js';
import { loadAuthoredPlan, loadAuthoredSegment, segmentHash } from './authored.js';

interface SegmentRecord {
  segmentId: string;
  accepted: boolean;
  qualityScore: number;
  confidence: number;
  agreement: number;
  iterations: number;
  stopReason: string;
  repairPlan: string[];
  judges: Array<{ judge: string; score: number; confidence: number }>;
  data: VisualConcentrationData;
  /** Authored segments: hash of the content this review is for (see authored.ts). */
  contentHash?: string;
}

/**
 * Long-form (≈10 min) class production:
 *   1. LessonPlanner designs objectives + 7-9 segments
 *   2. every segment runs its own write → judge → revise loop (saved, so a quota pause resumes mid-class)
 *   3. segments are assembled and the CoherenceJudge reviews the whole lecture
 *   4. segments it flags are rewritten once with its feedback, then the lecture is re-judged
 * Returns a LoopOutcome so ClassProducer can save, propagate and enqueue it like any class.
 */
export class LectureProducer {
  private readonly planner = new LessonPlannerAgent();
  private readonly writer = new SegmentWriterAgent();
  private readonly coherence = new LLMJudge(COHERENCE_JUDGE);

  constructor(
    private readonly config: LoopConfig,
    private readonly checkpointDir: string,
    private readonly force = false
  ) {}

  private get planFile() {
    return path.join(this.checkpointDir, 'lesson_plan.json');
  }
  private segFile(id: string) {
    return path.join(this.checkpointDir, 'segments', `${id}.json`);
  }

  public async run(brief: ClassBrief): Promise<LoopOutcome> {
    const history: LoopOutcome['history'] = [];
    const paused = (why: string): LoopOutcome => ({
      accepted: false,
      best: null as unknown as Candidate,
      history,
      stopReason: `LLM unavailable (${why})`,
      llmUnavailable: true,
    });

    // 1. Plan (cached so a resumed run keeps the same outline)
    // An authored plan (course_content/) always wins over a cached or generated one.
    const authoredPlan = loadAuthoredPlan(brief.moduleId, brief.classId);
    if (authoredPlan) writeJsonAtomic(this.planFile, authoredPlan);
    let plan = authoredPlan ?? (this.force ? null : readJson<LessonPlan | null>(this.planFile, null));
    if (!plan) {
      try {
        plan = await this.planner.plan(brief);
      } catch (err) {
        if (err instanceof LLMUnavailableError) return paused('planner');
        throw err;
      }
      writeJsonAtomic(this.planFile, plan);
    }
    console.log(`📐 [${brief.classId}] Plan: ${plan.segments.length} segments — ${plan.learningObjectives.length} objectives`);
    plan.segments.forEach((s) => console.log(`     ${s.id} ${String(s.targetSeconds).padStart(3)}s  ${s.title}`));
    const lectureBrief: ClassBrief = { ...brief, lessonPlan: plan };

    // 2. Segment loops
    const records: SegmentRecord[] = [];
    for (let i = 0; i < plan.segments.length; i++) {
      const cached = this.force ? null : readJson<SegmentRecord | null>(this.segFile(plan.segments[i].id), null);
      const earlier = records.slice(0, i).map((x) => x.data);
      const authored = loadAuthoredSegment(this.segmentBrief(lectureBrief, plan, i, earlier));
      if (authored) {
        const hash = segmentHash(authored);
        if (!this.force && cached?.contentHash === hash) {
          console.log(`⚡ [${brief.classId}] ${cached.segmentId} authored, review reused (quality ${cached.qualityScore})`);
          records.push(cached);
          continue;
        }
        const rec = await this.reviewAuthored(lectureBrief, plan, i, earlier, authored);
        if (!rec) return paused(`segment ${plan.segments[i].id}`);
        records.push(rec);
        history.push(this.historyEntry(history.length + 1, rec));
        continue;
      }
      let notes: string[] = [];
      if (cached?.accepted) {
        // A saved segment must still pass today's hard rules (they may be stricter than when it was written).
        const gate = new SchemaValidator().evaluate(cached.data, this.segmentBrief(lectureBrief, plan, i, earlier));
        const blocking = gate.issues.filter((x) => x.severity === 'critical');
        if (!blocking.length) {
          console.log(`⚡ [${brief.classId}] ${cached.segmentId} reused (quality ${cached.qualityScore})`);
          records.push(cached);
          continue;
        }
        console.log(`♻️  [${brief.classId}] ${cached.segmentId} fails current rules (${blocking.length} issue(s)) → rewriting`);
        notes = [...blocking.map((x) => x.message), ...gate.fixes];
      }
      const rec = await this.runSegment(lectureBrief, plan, i, earlier, notes, notes.length ? cached!.data : undefined);
      if (!rec) return paused(`segment ${plan.segments[i].id}`);
      records.push(rec);
      history.push(this.historyEntry(history.length + 1, rec));
    }

    // 3-4. Assemble, review as a whole, rewrite flagged segments once
    let lecture = assembleLecture(lectureBrief, records.map((r) => r.data));
    let review = await this.coherence.evaluate(lecture, lectureBrief);
    if (review.error) return paused('coherence judge');
    console.log(`🧩 [${brief.classId}] Coherence ${review.score}/100 (conf ${review.confidence}) → ${review.verdict}`);

    for (let round = 1; round <= 2; round++) {
      // Authored segments are edited by hand, never rewritten by the writer model.
      const flagged = this.flaggedSegments(review, plan).filter((id) => !records.find((r) => r.segmentId === id)?.contentHash);
      if ((review.score >= 80 && review.verdict === 'accept') || !flagged.length) break;
      console.log(`🔧 [${brief.classId}] Coherence round ${round}: rewriting ${flagged.join(', ')}`);
      const candidate = [...records];
      for (const id of flagged) {
        const i = plan.segments.findIndex((x) => x.id === id);
        const notes = [...review.issues.filter((x) => x.sceneId?.startsWith(id)).map((x) => x.message), ...review.fixes];
        const rec = await this.runSegment(lectureBrief, plan, i, candidate.slice(0, i).map((x) => x.data), notes, candidate[i].data);
        if (!rec) return paused(`segment ${id}`);
        history.push(this.historyEntry(history.length + 1, rec));
        if (rec.accepted || !candidate[i].accepted) {
          candidate[i] = rec;
        } else {
          // A rewrite that fails its own review never replaces an accepted segment.
          console.log(`   ↩️  ${id}: rewrite not accepted, keeping the original`);
          this.saveSegment(candidate[i]);
        }
      }
      const candidateLecture = assembleLecture(lectureBrief, candidate.map((x) => x.data));
      const second = await this.coherence.evaluate(candidateLecture, lectureBrief);
      if (second.error) return paused('coherence judge');
      console.log(`🧩 [${brief.classId}] Coherence after round ${round}: ${second.score}/100 → ${second.verdict}`);
      if (second.score > review.score) {
        records.splice(0, records.length, ...candidate);
        lecture = candidateLecture;
        review = second;
      } else {
        // A rewrite that does not improve the whole lecture is discarded (keeps the better version).
        console.log(`   ↩️  Kept the previous version (${review.score} ≥ ${second.score})`);
        for (const rec of records) this.saveSegment(rec);
        break;
      }
    }

    const consensus = this.lectureConsensus(records, review);
    return {
      accepted: consensus.accepted,
      best: { iteration: history.length, data: lecture, consensus },
      history,
      stopReason: consensus.accepted ? 'lecture accepted' : `lecture not accepted: ${consensus.reasons.join('; ')}`,
    };
  }

  /** Reviews an authored segment once (gate + LLM judges) and persists the verdict. Returns null on outage. */
  private async reviewAuthored(
    brief: ClassBrief,
    plan: LessonPlan,
    index: number,
    earlier: VisualConcentrationData[],
    data: VisualConcentrationData
  ): Promise<SegmentRecord | null> {
    const segPlan = plan.segments[index];
    console.log(`\n📝 [${brief.classId}] Segment ${index + 1}/${plan.segments.length} (authored): ${segPlan.title}`);
    let c: ConsensusResult;
    try {
      c = await new ReviewPanel().review(data, this.segmentBrief(brief, plan, index, earlier), this.config);
    } catch (err) {
      if (err instanceof LLMUnavailableError) return null;
      throw err;
    }
    // A judge that could not answer is an outage, not a verdict: nothing is saved, the class pauses.
    if (c.reports.some((r) => r.error)) return null;
    const rec: SegmentRecord = {
      segmentId: segPlan.id,
      accepted: c.accepted,
      qualityScore: c.qualityScore,
      confidence: c.confidence,
      agreement: c.agreement,
      iterations: 1,
      stopReason: c.accepted ? 'authored, accepted on review' : 'authored, held: edit course_content and re-run',
      repairPlan: c.repairPlan,
      judges: c.reports.map(({ judge, score, confidence }) => ({ judge, score, confidence })),
      data,
      contentHash: segmentHash(data),
    };
    this.saveSegment(rec);
    console.log(`   ${rec.accepted ? '✅' : '⚠️ '} ${segPlan.id}: quality ${rec.qualityScore}, confidence ${rec.confidence} (${rec.stopReason})`);
    return rec;
  }

  /**
   * Offline check of a class's authored segments against the hard gate (no LLM calls).
   * Returns the critical issue count, the mean gate score and the assembled storyboard.
   */
  public validateAuthored(brief: ClassBrief): { critical: number; score: number; lecture: VisualConcentrationData } {
    const plan = loadAuthoredPlan(brief.moduleId, brief.classId);
    if (!plan) throw new Error(`No authored plan for ${brief.classId} (course_content/${brief.moduleId}/${brief.classId}/plan.json)`);
    const lectureBrief: ClassBrief = { ...brief, lessonPlan: plan };
    const total = plan.segments.reduce((a, s) => a + s.targetSeconds, 0);
    console.log(`📐 [${brief.classId}] ${plan.segments.length} segments, ${total}s planned (class target ${brief.targetDurationSeconds}s)`);
    const earlier: VisualConcentrationData[] = [];
    let critical = 0;
    let spoken = 0;
    const scores: number[] = [];
    for (let i = 0; i < plan.segments.length; i++) {
      const segBrief = this.segmentBrief(lectureBrief, plan, i, earlier);
      const data = loadAuthoredSegment(segBrief);
      if (!data) {
        console.log(`   ❌ ${plan.segments[i].id}: missing file`);
        critical++;
        continue;
      }
      const gate = new SchemaValidator().evaluate(data, segBrief);
      const seconds = data.scenes.reduce((a, s) => a + s.durationInSeconds, 0);
      const words = data.narrationScript.split(/\s+/).filter(Boolean).length;
      spoken += seconds;
      const blocking = gate.issues.filter((x) => x.severity === 'critical').length;
      critical += blocking;
      scores.push(gate.score);
      console.log(`   ${blocking ? '❌' : gate.issues.length ? '🟡' : '✅'} ${plan.segments[i].id} ${String(gate.score).padStart(3)}/100  ${data.scenes.length} scenes  ${words} words  ${seconds}s/${plan.segments[i].targetSeconds}s  ${plan.segments[i].title}`);
      gate.issues.forEach((x) => console.log(`        [${x.severity}] ${x.message}`));
      earlier.push(data);
    }
    console.log(`   Spoken ≈ ${spoken}s (${Math.round((spoken / Math.max(1, brief.targetDurationSeconds)) * 100)}% of target) · ${critical} critical issue(s)`);
    const score = Math.round((scores.reduce((a, b) => a + b, 0) / Math.max(1, scores.length)) * 10) / 10;
    return { critical, score, lecture: assembleLecture(lectureBrief, earlier) };
  }

  /** Runs the refinement loop for one segment and persists the result. Returns null on outage. */
  private async runSegment(
    brief: ClassBrief,
    plan: LessonPlan,
    index: number,
    earlier: VisualConcentrationData[],
    extraNotes: string[],
    startFrom?: VisualConcentrationData
  ): Promise<SegmentRecord | null> {
    const segPlan = plan.segments[index];
    const segBrief = this.segmentBrief(brief, plan, index, earlier);

    console.log(`\n🎞️  [${brief.classId}] Segment ${index + 1}/${plan.segments.length}: ${segPlan.title}`);
    return this.loopSegment(brief, segBrief, segPlan, extraNotes, startFrom);
  }

  /** The brief one segment is written and reviewed against: its plan, a digest of earlier segments, visuals already shown. */
  public segmentBrief(brief: ClassBrief, plan: LessonPlan, index: number, earlier: VisualConcentrationData[]): ClassBrief {
    const segPlan = plan.segments[index];
    const previous = earlier[earlier.length - 1];
    const prevNarration = previous?.scenes.map((s) => s.narration || '').join(' ') || '';
    // Digest: each earlier segment's section, headings and opening sentence of every scene.
    const alreadyCovered = earlier
      .map((d) => {
        const sec = d.scenes[0]?.section || '';
        const items = d.scenes.map((sc) => `${sc.heading || sc.title || sc.type}: ${String(sc.narration || '').split(/(?<=[.!?])\s+/)[0]}`);
        return `    • ${sec} — ${items.join(' | ')}`;
      })
      .join('\n')
      .slice(-2500);
    const usedVisuals = [...new Set(earlier.flatMap((d) => d.scenes.map(visualFingerprint).filter((f): f is string => !!f)))];
    const digest = [alreadyCovered, usedVisuals.length ? `    • VISUALS ALREADY SHOWN (never repeat with the same numbers): ${usedVisuals.join(' | ')}` : '']
      .filter(Boolean)
      .join('\n');
    const segBrief: ClassBrief = {
      ...brief,
      targetDurationSeconds: segPlan.targetSeconds,
      segment: {
        plan: segPlan,
        index,
        total: plan.segments.length,
        previousTail: prevNarration.split(/(?<=[.!?])\s+/).slice(-2).join(' ') || undefined,
        alreadyCovered: digest || undefined,
        usedVisuals,
      },
    };
    return segBrief;
  }

  private async loopSegment(
    brief: ClassBrief,
    segBrief: ClassBrief,
    segPlan: LessonPlan['segments'][number],
    extraNotes: string[],
    startFrom?: VisualConcentrationData
  ): Promise<SegmentRecord | null> {
    // A coherence rewrite starts from the existing segment and its notes.
    const writer = startFrom
      ? {
          draft: (b: ClassBrief) => this.writer.revise(b, startFrom, extraNotes),
          revise: (b: ClassBrief, p: VisualConcentrationData, fixes: string[]) => this.writer.revise(b, p, [...extraNotes, ...fixes]),
        }
      : this.writer;
    const outcome = await new RefinementLoop(writer, new ReviewPanel(), this.config).run(segBrief);
    if (outcome.llmUnavailable) return null;

    const c = outcome.best.consensus;
    const rec: SegmentRecord = {
      segmentId: segPlan.id,
      accepted: outcome.accepted,
      qualityScore: c.qualityScore,
      confidence: c.confidence,
      agreement: c.agreement,
      iterations: outcome.history.length,
      stopReason: outcome.stopReason,
      repairPlan: c.repairPlan,
      judges: c.reports.filter((r) => !r.error).map(({ judge, score, confidence }) => ({ judge, score, confidence })),
      data: outcome.best.data,
    };
    fs.mkdirSync(path.dirname(this.segFile(segPlan.id)), { recursive: true });
    writeJsonAtomic(this.segFile(segPlan.id), rec);
    console.log(`   ${rec.accepted ? '✅' : '⚠️ '} ${segPlan.id}: quality ${rec.qualityScore}, confidence ${rec.confidence} (${rec.stopReason})`);
    return rec;
  }

  /** Persists a segment record (used to restore the kept version after a discarded rewrite). */
  private saveSegment(rec: SegmentRecord) {
    fs.mkdirSync(path.dirname(this.segFile(rec.segmentId)), { recursive: true });
    writeJsonAtomic(this.segFile(rec.segmentId), rec);
  }

  private flaggedSegments(review: JudgeReport, plan: LessonPlan): string[] {
    const ids = new Set<string>();
    for (const issue of review.issues) {
      if (issue.severity === 'minor') continue;
      const match = String(issue.sceneId || issue.message).match(/seg_\d{2}/);
      if (match && plan.segments.some((s) => s.id === match[0])) ids.add(match[0]);
    }
    return [...ids].slice(0, 3);
  }

  /** Class verdict: every segment accepted, coherent as a whole, quality above the bar. */
  private lectureConsensus(records: SegmentRecord[], review: JudgeReport): ConsensusResult {
    const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / Math.max(1, xs.length);
    const segQuality = mean(records.map((r) => r.qualityScore));
    const qualityScore = Math.round((segQuality * 0.7 + review.score * 0.3) * 10) / 10;
    const confidence = Math.round(Math.min(mean(records.map((r) => r.confidence)), review.confidence) * 100) / 100;
    const agreement = Math.round(mean(records.map((r) => r.agreement)) * 100) / 100;

    const reasons: string[] = [];
    records.filter((r) => !r.accepted).forEach((r) => reasons.push(`${r.segmentId} not accepted (quality ${r.qualityScore})`));
    if (review.score < 75) reasons.push(`coherence ${review.score} < 75`);
    if (review.issues.some((i) => i.severity === 'critical')) reasons.push('coherence judge raised a critical issue');
    if (qualityScore < this.config.minQuality) reasons.push(`quality ${qualityScore} < ${this.config.minQuality}`);
    if (confidence < this.config.minConfidence) reasons.push(`confidence ${confidence} < ${this.config.minConfidence}`);

    // Per-judge averages across segments, plus the coherence judge, for the job/library record.
    const byJudge = new Map<string, Array<{ score: number; confidence: number }>>();
    records.forEach((r) => r.judges.forEach((j) => byJudge.set(j.judge, [...(byJudge.get(j.judge) || []), j])));
    const reports: JudgeReport[] = [...byJudge.entries()].map(([judge, xs]) => ({
      judge,
      score: Math.round(mean(xs.map((x) => x.score))),
      confidence: Math.round(mean(xs.map((x) => x.confidence)) * 100) / 100,
      verdict: 'accept',
      rubric: {},
      issues: [],
      fixes: [],
      hardGate: judge === 'SchemaValidator',
    }));
    reports.push(review);

    const accepted = reasons.length === 0;
    return {
      qualityScore,
      confidence,
      agreement,
      accepted,
      decision: accepted ? 'ACCEPT' : 'REVISE',
      reasons,
      repairPlan: [...records.filter((r) => !r.accepted).flatMap((r) => r.repairPlan.map((f) => `${r.segmentId}: ${f}`)), ...review.fixes].slice(0, 20),
      reports,
    };
  }

  private historyEntry(iteration: number, rec: SegmentRecord): LoopOutcome['history'][number] {
    return {
      iteration,
      qualityScore: rec.qualityScore,
      confidence: rec.confidence,
      decision: rec.accepted ? 'ACCEPT' : 'REVISE',
      judges: rec.judges.map((j) => ({ ...j, verdict: 'accept' as const })),
    };
  }
}
