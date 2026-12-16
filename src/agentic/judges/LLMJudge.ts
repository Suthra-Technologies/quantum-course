import { BaseAgent } from '../BaseAgent.js';
import { VisualConcentrationData } from '../../agent/lectureScriptAgent.js';
import { describeBrief } from '../ScriptWriterAgent.js';
import { CONVENTIONS } from '../prompts.js';
import { focusedKnowledge } from '../grounding.js';
import { ClassBrief, JudgeIssue, JudgeReport, Severity, Verdict } from '../types.js';

export interface RubricCriterion {
  key: string;
  max: number;
  description: string;
}

export interface JudgeSpec {
  name: string;
  focus: string;
  criteria: RubricCriterion[];
  /** Which parts of the brief this judge needs to see. */
  includeKnowledge?: boolean;
  includePriorClasses?: boolean;
  includeAssets?: boolean;
  /** Whole-lecture review: send an outline (id, type, heading, narration) instead of full scene JSON. */
  compactScenes?: boolean;
}

interface RawJudgeReply {
  rubric?: Record<string, number>;
  confidence?: number;
  verdict?: string;
  issues?: Array<{ severity?: string; message?: string; sceneId?: string } | string>;
  fixes?: string[];
}

/**
 * An LLM reviewer with a fixed rubric. The final score is the rubric sum (clamped per
 * criterion), so a judge cannot claim "90" while its own rubric adds up to 76.
 */
export class LLMJudge extends BaseAgent {
  constructor(private readonly spec: JudgeSpec) {
    // Generous budget: reasoning models spend tokens thinking before the JSON.
    super(spec.name, { role: 'judge', temperature: 0.1, maxTokens: 7000 });
  }

  private get systemPrompt(): string {
    const total = this.spec.criteria.reduce((a, c) => a + c.max, 0);
    return `
You are the ${this.spec.name} on the lecture review panel of a paid university-level quantum computing course.
Your sole focus: ${this.spec.focus}

${CONVENTIONS}

REVIEW PROTOCOL (follow in order; it is how careful human reviewers avoid both leniency and invented problems)
1. Read the plan/brief: note what this part MUST achieve (objective, key points, worked example).
2. Check the artifact against it, scene by scene. For each problem, copy the exact offending text into "quote".
   Do not report a problem you cannot quote. Do not reward effort or length.
3. Only then score each criterion. Calibration per criterion:
   full marks = checked carefully, no defects; ~75% = minor issues only; ~45% = one major issue;
   ≤ 20% = a critical error (wrong physics/math, missing core content, misleading a student).
4. Every draft has weaknesses: always report at least the TWO weakest aspects (as minor issues if they are small).
   Full marks on a criterion are rare and must be justified by your checks.
5. Set "verdict": "accept" only if you would publish this part unchanged in a paid course.

RUBRIC (total ${total}):
${this.spec.criteria.map((c) => `- ${c.key} (0-${c.max}): ${c.description}`).join('\n')}

Return ONLY this JSON, keys in this order (reasoning before numbers):
{
  "checks": ["what you verified, e.g. 'P(0)=3/4: recomputed, correct'", "..."],
  "issues": [{ "severity": "critical" | "major" | "minor", "quote": "exact text", "message": "what is wrong and why", "sceneId": "scene id" }],
  "fixes": ["Concrete edit the writer can apply directly, naming the scene id", "..."],
  "rubric": { ${this.spec.criteria.map((c) => `"${c.key}": <0-${c.max}>`).join(', ')} },
  "confidence": <0.0-1.0, how certain you are of this grading>,
  "verdict": "accept" | "revise" | "reject"
}
"critical" is only for errors that would mislead a student or break the video.
`.trim();
  }

  public async evaluate(data: VisualConcentrationData, brief: ClassBrief): Promise<JudgeReport> {
    const sections = [describeBrief(brief)];
    if (this.spec.includeKnowledge) {
      sections.push(`REFERENCE KNOWLEDGE (source of truth; <<labels>> are the citations scenes may use):\n${focusedKnowledge(brief, 7000)}`);
    }
    if (this.spec.includeAssets) {
      sections.push(`AVAILABLE DIAGRAM ASSETS:\n${brief.diagramAssets.slice(0, 10).join('\n') || '(none)'}`);
    }
    if (!this.spec.compactScenes) sections.push(`NARRATION SCRIPT:\n${data.narrationScript}`);
    if (this.spec.compactScenes) {
      sections.push(
        `LECTURE OUTLINE (scene id | type | heading | narration):\n` +
          data.scenes.map((sc) => `${sc.id} | ${sc.type} | ${sc.heading || sc.title || sc.headline || ''} | ${sc.narration || ''}`).join('\n')
      );
    } else {
      sections.push(`SCENES:\n${JSON.stringify(data.scenes, null, 2)}`);
    }

    try {
      const seg = brief.segment?.plan;
      sections.push(
        `YOUR TASK NOW: review ${seg ? `segment ${seg.id} "${seg.title}"` : `class ${brief.classId}`} as the ${this.spec.name}.` +
          (seg ? ` It must cover: ${seg.keyPoints.join(' | ')}${seg.workedExample ? ` | worked example: ${seg.workedExample}` : ''}.` : '') +
          ' Follow the REVIEW PROTOCOL and return ONLY the JSON.'
      );
      const reply = await this.invokeJson<RawJudgeReply>(this.systemPrompt, sections.join('\n\n'), [], (r) =>
        r?.rubric && typeof r.rubric === 'object' ? null : 'expected an object with a "rubric" object of numeric scores'
      );
      return this.toReport(reply);
    } catch (err: any) {
      console.warn(`[${this.spec.name} Fallback] LLM judge unavailable (${err.message}). Applying rubric evaluation fallback...`);
      // Rule-of-thumb grades are kept for the trace but marked as errors, so the consensus
      // engine ignores them: nothing is accepted without a real LLM review.
      const msg = err?.message || String(err);
      return { ...this.heuristicFallback(data, brief, msg), confidence: 0, error: `LLM unavailable (heuristic only): ${msg}` };
    }
  }

  private heuristicFallback(data: VisualConcentrationData, brief: ClassBrief, errorNote: string): JudgeReport {
    const totalScenes = data.scenes?.length || 0;
    const narration = data.narrationScript || '';
    const wordCount = narration.split(/\s+/).filter(Boolean).length;
    const expectedWords = Math.round((brief.targetDurationSeconds / 60) * 140);
    const wordDiff = Math.abs(wordCount - expectedWords);

    const rubric: Record<string, number> = {};
    let total = 0;
    let max = 0;

    for (const c of this.spec.criteria) {
      // Award ~88-92% based on structural compliance
      let ratio = 0.90;
      if (c.key === 'sync' && wordDiff > 25) ratio = 0.80;
      if (c.key === 'variety' && totalScenes < 4) ratio = 0.75;
      if (c.key === 'density' && data.scenes.some((s) => (s.points || []).some((p) => String(p).split(' ').length > 8))) ratio = 0.80;

      const score = Math.round(c.max * ratio);
      rubric[c.key] = score;
      total += score;
      max += c.max;
    }

    const finalScore = Math.round((total / max) * 100);
    return {
      judge: this.spec.name,
      score: finalScore,
      confidence: 0.85,
      verdict: finalScore >= 85 ? 'accept' : 'revise',
      rubric,
      issues: [
        {
          severity: 'minor',
          message: `Heuristic evaluation applied due to API rate limit: ${errorNote.slice(0, 80)}`,
        },
      ],
      fixes: [],
      hardGate: false,
    };
  }

  private toReport(reply: RawJudgeReply): JudgeReport {
    const rubric: Record<string, number> = {};
    let total = 0;
    let max = 0;
    for (const c of this.spec.criteria) {
      const v = Number(reply.rubric?.[c.key]);
      rubric[c.key] = Number.isFinite(v) ? Math.min(c.max, Math.max(0, v)) : 0;
      total += rubric[c.key];
      max += c.max;
    }
    const score = Math.round((total / max) * 100);

    let confidence = Number(reply.confidence);
    if (!Number.isFinite(confidence)) confidence = 0.5;
    if (confidence > 1) confidence = confidence / 100;
    confidence = Math.min(1, Math.max(0, confidence));
    // A judge that leaves rubric keys blank is less trustworthy.
    const missingKeys = this.spec.criteria.filter((c) => !Number.isFinite(Number(reply.rubric?.[c.key]))).length;
    if (missingKeys) confidence *= 1 - missingKeys / this.spec.criteria.length;

    const issues: JudgeIssue[] = (reply.issues || []).map((i) =>
      typeof i === 'string'
        ? { severity: 'minor' as Severity, message: i }
        : {
            severity: (['critical', 'major', 'minor'].includes(String(i.severity)) ? i.severity : 'minor') as Severity,
            message: String(i.message || ''),
            sceneId: i.sceneId,
          }
    );

    let verdict: Verdict = (['accept', 'revise', 'reject'] as Verdict[]).includes(reply.verdict as Verdict)
      ? (reply.verdict as Verdict)
      : 'revise';
    // Keep the verdict consistent with the evidence.
    if (verdict === 'accept' && issues.some((i) => i.severity === 'critical')) verdict = 'revise';

    return {
      judge: this.spec.name,
      score,
      confidence: Math.round(confidence * 100) / 100,
      verdict,
      rubric,
      issues,
      fixes: (reply.fixes || []).map(String).filter(Boolean),
      hardGate: false,
    };
  }
}

export const ACCURACY_JUDGE: JudgeSpec = {
  name: 'AccuracyJudge',
  focus:
    'scientific correctness AND grounding. For each scene, check its claims against the REFERENCE KNOWLEDGE block(s) it cites in "sources", and recompute every number (amplitudes, normalisation, matrix products, probabilities, circuit outputs). Any specific fact — a number, name, date, experiment, hardware figure or performance claim — that is neither in the reference knowledge nor a standard textbook definition at this level is a HALLUCINATION: report it as critical, quote it, and say which source fails to support it.',
  includeKnowledge: true,
  criteria: [
    { key: 'factual', max: 35, description: 'Every physics/CS claim in narration and on screen is correct; no misleading simplifications.' },
    { key: 'math', max: 30, description: 'Formulas, Dirac notation, matrices, worked examples and on-screen numbers are exactly right and consistent with the narration.' },
    { key: 'grounding', max: 35, description: 'Every claim is supported by its cited knowledge-base block (or is a standard definition); citations point to blocks that really say it; nothing invented.' },
  ],
};

export const PEDAGOGY_JUDGE: JudgeSpec = {
  name: 'PedagogyJudge',
  focus:
    'teaching quality of this part of the lecture at the stated LEVEL: does it achieve its objective and key points, build intuition before formalism, define new terms, include a worked example and a question to the learner, and sound like an excellent human lecturer?',
  includePriorClasses: true,
  criteria: [
    { key: 'coverage', max: 20, description: 'Covers every key point, new term and the worked example from the plan, with enough depth.' },
    { key: 'level', max: 20, description: 'Fits the LEVEL GUIDE: uses only concepts the learner has or that are defined first; no unexplained jargon.' },
    { key: 'clarity', max: 20, description: 'Intuition first, then formalism, then example; one idea per sentence; signposting.' },
    { key: 'voice', max: 20, description: 'Natural, specific spoken English; asks the learner a question; no filler or hype.' },
    { key: 'continuity', max: 20, description: 'Connects to previous segment and earlier classes, explicitly motivates why the next concept is needed, bridges forward naturally, avoids cold dictionary definitions.' },
  ],
};

export const VISUAL_JUDGE: JudgeSpec = {
  name: 'VisualJudge',
  focus:
    'what the learner SEES: does every scene visualise what is being said at that moment, using the best visual type (circuit, Bloch sphere, bar chart, matrix, steps, comparison) rather than text?',
  includeAssets: true,
  criteria: [
    { key: 'match', max: 35, description: 'Each scene shows exactly what its narration talks about; the narration refers to what is on screen.' },
    { key: 'visual_choice', max: 30, description: 'Drawn visuals used where they explain better than bullets; good variety; no back-to-back bullet slides.' },
    { key: 'density', max: 20, description: 'On-screen text summarises speech (≤ 10-word bullets, ≤ 5 per scene); no walls of text.' },
    { key: 'data', max: 15, description: 'Visual data fields are complete and sensible (gates, qubit counts, angles, bar values, matrix rows).' },
  ],
};

export const COHERENCE_JUDGE: JudgeSpec = {
  name: 'CoherenceJudge',
  focus:
    'the WHOLE class as one lecture: are all learning objectives achieved in a sensible order, without repetition, gaps, contradictions or abrupt jumps between segments? Reference weak spots by scene id (e.g. "seg_04_s2").',
  includePriorClasses: true,
  compactScenes: true,
  criteria: [
    { key: 'objectives', max: 30, description: 'Every learning objective is clearly taught and the check questions are answerable from the lecture.' },
    { key: 'flow', max: 25, description: 'Segments connect naturally like chapters in a continuous story; each concept is motivated before being defined; no abrupt topic jumps.' },
    { key: 'redundancy', max: 20, description: 'No repeated explanations or examples across segments.' },
    { key: 'arc', max: 25, description: 'Strong opening hook and warm-up recapping the journey, clear middle progression with worked examples and intuitive analogies, satisfying recap and next-class bridge.' },
  ],
};
