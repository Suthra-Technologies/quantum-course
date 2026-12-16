import fs from 'fs';
import path from 'path';
import { Annotation, END, START, StateGraph } from '@langchain/langgraph';
import { VisualConcentrationData } from '../agent/lectureScriptAgent.js';
import { authoredDir } from '../agentic/authored.js';
import { LectureProducer } from '../agentic/LectureProducer.js';
import { assembleLecture, SegmentWriterAgent } from '../agentic/LectureAgents.js';
import { ReviewPanel } from '../agentic/ReviewPanel.js';
import { COHERENCE_JUDGE, LLMJudge } from '../agentic/judges/LLMJudge.js';
import { SchemaValidator } from '../agentic/judges/SchemaValidator.js';
import { ClassBrief, DEFAULT_LOOP_CONFIG, JudgeReport, LessonPlan, LoopConfig } from '../agentic/types.js';
import { CHECKPOINTS_DIR } from '../engine/checkpointEngine.js';
import { writeJsonAtomic } from '../utils/jsonStore.js';
import { plannerChain, segmentChain } from './chains.js';
import { openRouterModels, reasoningEffort } from './openRouterModel.js';

/**
 * LangGraph workflow that writes one class as course_content JSON:
 *
 *   planClass → writeSegment → hardGate → llmJudges → nextSegment (repeat)
 *   → reviewClass (whole-class coherence) → saveClass
 *
 * gate = SchemaValidator (deterministic hard rules: grounding, level, timing, visuals, style).
 * segment judges = Accuracy/Pedagogy/Visual.
 * class judge = CoherenceJudge, which must accept the assembled lecture before it is published.
 * save writes authored files only when every segment and the whole-class review pass; otherwise
 * drafts and open issues go to lectures_workspace/review/langchain/<class>/.
 */

export interface SegmentResult {
  segmentId: string;
  passed: boolean;
  attempts: number;
  gateScore: number;
  quality?: number;
  issues: string[];
}

const last = <T>() => Annotation<T>({ reducer: (_a: T, b: T) => b, default: () => undefined as T });

const ClassState = Annotation.Root({
  brief: last<ClassBrief>(),
  plan: last<LessonPlan | null>(),
  index: last<number>(),
  attempt: last<number>(),
  draft: last<VisualConcentrationData | null>(),
  fixes: last<string[]>(),
  /** Gate/judge verdict on the current draft: 'pass', 'revise' or 'fail' (attempts used up). */
  verdict: last<'pass' | 'revise' | 'fail' | null>(),
  segments: last<VisualConcentrationData[]>(),
  results: last<SegmentResult[]>(),
  coherence: last<JudgeReport | null>(),
  outDir: last<string | null>(),
  /** A held run's segments (resume): index → saved scenes + result. Passed ones are kept, failed ones revised. */
  preloaded: last<Record<number, { scenes: any[]; result: SegmentResult }>>(),
});

type State = typeof ClassState.State;

export interface ClassGraphOptions {
  /** Run the LLM judges after the hard gate (default true). */
  judges?: boolean;
  /** Write + review attempts per segment (default 3). */
  maxAttempts?: number;
  /** Review the lesson plan with the judge model and revise it once before writing (default true). */
  critiquePlan?: boolean;
  /** Reuse a held run's plan and passed segments; only the failed ones are rewritten (default true). */
  resume?: boolean;
  loop?: LoopConfig;
}

/** Where a class that did not fully pass is kept (lectures_workspace/review/langchain/<class>/). */
export const heldDir = (classId: string) => path.resolve(CHECKPOINTS_DIR, '..', 'review', 'langchain', classId);

/** A held run of this class, if any: its plan and the segments that passed. */
function loadHeld(brief: ClassBrief) {
  const dir = heldDir(brief.classId);
  const planFile = path.join(dir, 'plan.json');
  const reviewFile = path.join(dir, 'review.json');
  if (!fs.existsSync(planFile) || !fs.existsSync(reviewFile)) return null;
  const { generatedBy: _g, ...plan } = JSON.parse(fs.readFileSync(planFile, 'utf-8')) as LessonPlan & { generatedBy?: unknown };
  const results = (JSON.parse(fs.readFileSync(reviewFile, 'utf-8')).results || []) as SegmentResult[];
  if (!Array.isArray(plan.segments) || plan.segments.length !== results.length) return null;
  const preloaded: Record<number, { scenes: any[]; result: SegmentResult }> = {};
  results.forEach((result, i) => {
    const file = path.join(dir, `${plan.segments[i].id}.json`);
    if (fs.existsSync(file)) preloaded[i] = { scenes: JSON.parse(fs.readFileSync(file, 'utf-8')).scenes, result };
  });
  return { plan: plan as LessonPlan, preloaded };
}

export function buildClassGraph(options: ClassGraphOptions = {}) {
  const maxAttempts = options.maxAttempts ?? 3;
  const loop = options.loop ?? DEFAULT_LOOP_CONFIG;
  const planner = plannerChain({ critique: options.critiquePlan });
  const writer = segmentChain();
  const validator = new SchemaValidator();
  const helper = new SegmentWriterAgent();
  const panel = new ReviewPanel();

  const producer = (s: State) => new LectureProducer(loop, path.join(CHECKPOINTS_DIR, s.brief.classId));
  const segBrief = (s: State) => producer(s).segmentBrief({ ...s.brief, lessonPlan: s.plan! }, s.plan!, s.index, s.segments);

  /** Moves past segments that already passed in a held run, so only the failed ones are written again. */
  const skipPreloaded = (s: State, from: Partial<State>): Partial<State> => {
    let { index = s.index, segments = s.segments, results = s.results } = from;
    const pre = from.preloaded ?? s.preloaded ?? {};
    const p = from.plan ?? s.plan!;
    while (index < p.segments.length && pre[index]?.result.passed) {
      const b = producer(s).segmentBrief({ ...s.brief, lessonPlan: p }, p, index, segments);
      segments = [...segments, { ...helper.normalize(pre[index].scenes, b), provenance: 'llm' }];
      results = [...results, pre[index].result];
      console.log(`   ⏩ ${p.segments[index].id}: kept from the held run (passed before)`);
      index++;
    }
    return { ...from, index, segments, results };
  };

  const plan = async (s: State): Promise<Partial<State>> => {
    const held = options.resume === false ? null : loadHeld(s.brief);
    const fresh = { index: 0, attempt: 0, segments: [], results: [], fixes: [], draft: null, coherence: null };
    if (held) {
      const failed = held.plan.segments.filter((_x, i) => !held.preloaded[i]?.result.passed).map((x) => x.id);
      console.log(`♻️  [${s.brief.classId}] Resuming the held run: rewriting ${failed.join(', ') || 'nothing'} (use --fresh to start over)`);
      return skipPreloaded(s, { ...fresh, plan: held.plan, preloaded: held.preloaded });
    }
    const p = await planner.invoke(s.brief);
    console.log(`📐 [${s.brief.classId}] Final plan: ${p.segments.length} segments`);
    p.segments.forEach((x) => console.log(`     ${x.id}  ${String(x.targetSeconds).padStart(3)}s  ${x.title}`));
    return { ...fresh, plan: p, preloaded: {} };
  };

  const write = async (s: State): Promise<Partial<State>> => {
    const b = segBrief(s);
    const seg = s.plan!.segments[s.index];
    // First attempt at a segment that failed in the held run: revise that draft with its open issues.
    const held = s.attempt === 0 && !s.draft ? s.preloaded?.[s.index] : undefined;
    if (held && !held.result.passed && held.result.issues.length) {
      s = { ...s, draft: { ...helper.normalize(held.scenes, b), provenance: 'llm' }, fixes: held.result.issues.slice(0, 8) };
    }
    const revising = !!(s.draft && s.fixes.length);
    console.log(`\n${revising ? '🔁' : '✍️ '} [${s.brief.classId}] ${seg.id} "${seg.title}" — attempt ${s.attempt + 1}/${maxAttempts}`);
    const draft = await writer.invoke(revising ? { brief: b, previous: s.draft!, fixes: s.fixes } : { brief: b });
    return { draft, attempt: s.attempt + 1 };
  };

  const record = (s: State, passed: boolean, gateScore: number, issues: string[], quality?: number): SegmentResult => ({
    segmentId: s.plan!.segments[s.index].id,
    passed,
    attempts: s.attempt,
    gateScore,
    quality,
    issues,
  });

  const gate = async (s: State): Promise<Partial<State>> => {
    const report = validator.evaluate(s.draft!, segBrief(s));
    const critical = report.issues.filter((i) => i.severity === 'critical');
    console.log(`   🚦 gate ${report.score}/100${critical.length ? ` — ${critical.length} critical: ${critical[0].message}` : ''}`);
    if (!critical.length) return { verdict: 'pass', fixes: [] };
    const fixes = [...critical.map((i) => i.message), ...report.fixes];
    if (s.attempt < maxAttempts) return { verdict: 'revise', fixes };
    return { verdict: 'fail', results: [...s.results, record(s, false, report.score, fixes)] };
  };

  const judge = async (s: State): Promise<Partial<State>> => {
    const b = segBrief(s);
    const gateScore = validator.evaluate(s.draft!, b).score;
    if (options.judges === false) return { verdict: 'pass', results: [...s.results, record(s, true, gateScore, [])] };
    const c = await panel.review(s.draft!, b, loop);
    // A judge that could not answer is an outage, not a verdict: stop instead of accepting unreviewed work.
    const down = c.reports.find((r) => r.error);
    if (down) throw new Error(`LLM judge unavailable (${down.judge}): ${down.error}`);
    if (c.accepted) return { verdict: 'pass', results: [...s.results, record(s, true, gateScore, [], c.qualityScore)] };
    if (s.attempt < maxAttempts) return { verdict: 'revise', fixes: c.repairPlan.slice(0, 8) };
    return { verdict: 'fail', results: [...s.results, record(s, false, gateScore, [...c.reasons, ...c.repairPlan], c.qualityScore)] };
  };

  const next = async (s: State): Promise<Partial<State>> => {
    const res = s.results[s.results.length - 1];
    console.log(`   ${res.passed ? '✅' : '⚠️ '} ${res.segmentId}: ${res.passed ? 'accepted' : 'kept with open issues'}${res.quality !== undefined ? ` (quality ${res.quality})` : ''}`);
    return skipPreloaded(s, { segments: [...s.segments, s.draft!], index: s.index + 1, attempt: 0, draft: null, fixes: [], verdict: null });
  };

  const reviewClass = async (s: State): Promise<Partial<State>> => {
    if (options.judges === false) {
      console.log(`🧩 [${s.brief.classId}] Whole-class coherence review skipped because judges=false; class will remain held.`);
      return { coherence: null };
    }
    const brief: ClassBrief = { ...s.brief, lessonPlan: s.plan! };
    const lecture = assembleLecture(brief, s.segments);
    const reviewer = new LLMJudge(COHERENCE_JUDGE);
    const report = await reviewer.evaluate(lecture, brief);
    if (report.error) throw new Error(`LLM coherence judge unavailable: ${report.error}`);
    const critical = report.issues.filter((issue) => issue.severity === 'critical');
    console.log(`🧩 [${s.brief.classId}] Whole-class coherence ${report.score}/100 → ${report.verdict}${critical.length ? ` (${critical.length} critical)` : ''}`);
    return { coherence: report };
  };

  const save = async (s: State): Promise<Partial<State>> => {
    const coherencePassed = !!s.coherence &&
      s.coherence.verdict === 'accept' &&
      s.coherence.score >= 75 &&
      !s.coherence.issues.some((issue) => issue.severity === 'critical' || issue.severity === 'major');
    const ok = s.results.every((r) => r.passed) && coherencePassed;
    const dir = ok ? authoredDir(s.brief.moduleId, s.brief.classId) : heldDir(s.brief.classId);
    fs.mkdirSync(dir, { recursive: true });
    if (ok) fs.rmSync(heldDir(s.brief.classId), { recursive: true, force: true });
    const generatedBy = {
      pipeline: 'langchain',
      models: openRouterModels('writer'),
      judgeModels: openRouterModels('judge'),
      reasoning: { writer: reasoningEffort('writer'), judge: reasoningEffort('judge') },
      judges: options.judges !== false,
      at: new Date().toISOString(),
    };
    writeJsonAtomic(path.join(dir, 'plan.json'), { ...s.plan, generatedBy });
    s.segments.forEach((seg, i) => {
      // Same shape as hand-written segments: ids, section and durations are filled in by the loader.
      const scenes = seg.scenes.map(({ id: _id, section: _sec, durationInSeconds: _d, cues: _c, ...rest }: any) => rest);
      writeJsonAtomic(path.join(dir, `${s.plan!.segments[i].id}.json`), { segmentId: s.plan!.segments[i].id, scenes });
    });
    writeJsonAtomic(path.join(dir, 'review.json'), {
      classId: s.brief.classId,
      passed: ok,
      results: s.results,
      coherence: s.coherence,
      generatedBy,
    });
    console.log(`\n${ok ? '💾' : '⛔'} [${s.brief.classId}] ${ok ? 'Saved' : 'Held for review'}: ${dir}`);
    return { outDir: dir };
  };

  return new StateGraph(ClassState)
    .addNode('planClass', plan)
    .addNode('writeSegment', write)
    .addNode('hardGate', gate)
    .addNode('llmJudges', judge)
    .addNode('nextSegment', next)
    .addNode('reviewClass', reviewClass)
    .addNode('saveClass', save)
    .addEdge(START, 'planClass')
    .addConditionalEdges('planClass', (s: State) => (s.index < s.plan!.segments.length ? 'writeSegment' : 'reviewClass'), ['writeSegment', 'reviewClass'])
    .addEdge('writeSegment', 'hardGate')
    .addConditionalEdges('hardGate', (s: State) => (s.verdict === 'pass' ? 'llmJudges' : s.verdict === 'revise' ? 'writeSegment' : 'nextSegment'), ['llmJudges', 'writeSegment', 'nextSegment'])
    .addConditionalEdges('llmJudges', (s: State) => (s.verdict === 'revise' ? 'writeSegment' : 'nextSegment'), ['writeSegment', 'nextSegment'])
    .addConditionalEdges('nextSegment', (s: State) => (s.index < s.plan!.segments.length ? 'writeSegment' : 'reviewClass'), ['writeSegment', 'reviewClass'])
    .addEdge('reviewClass', 'saveClass')
    .addEdge('saveClass', END)
    .compile();
}

/** Runs the graph for one class brief; returns where the files went and whether every segment passed. */
export async function runClassGraph(brief: ClassBrief, options: ClassGraphOptions = {}) {
  const graph = buildClassGraph(options);
  const final = await graph.invoke({ brief }, { recursionLimit: 400 });
  const coherence = final.coherence as JudgeReport | null;
  const coherencePassed = !!coherence && coherence.verdict === 'accept' && coherence.score >= 75 &&
    !coherence.issues.some((issue) => issue.severity === 'critical' || issue.severity === 'major');
  return {
    outDir: final.outDir as string,
    passed: (final.results as SegmentResult[]).every((r) => r.passed) && coherencePassed,
    results: final.results as SegmentResult[],
    coherence,
  };
}
