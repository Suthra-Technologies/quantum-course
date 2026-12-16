import { VisualConcentrationData } from '../agent/lectureScriptAgent.js';
import { ReviewPanel } from './ReviewPanel.js';
import { ScriptWriterAgent } from './ScriptWriterAgent.js';
import { LLMUnavailableError } from './BaseAgent.js';
import { isTemplateStoryboard } from './judges/SchemaValidator.js';
import { Candidate, ClassBrief, DEFAULT_LOOP_CONFIG, LoopConfig, LoopOutcome } from './types.js';

/**
 * Autonomous generate → judge → revise loop.
 *
 * - Always revises from the best candidate so far, so a bad revision never propagates.
 * - A confident REJECT from the panel triggers a fresh draft instead of a revision.
 * - Stops on acceptance, on a score plateau (`patience`), or at `maxIterations`.
 */
/** Anything that can draft and revise a storyboard for a brief (whole class or one segment). */
export interface StoryboardWriter {
  draft(brief: ClassBrief): Promise<VisualConcentrationData>;
  revise(brief: ClassBrief, previous: VisualConcentrationData, repairPlan: string[]): Promise<VisualConcentrationData>;
}

export class RefinementLoop {
  constructor(
    private readonly writer: StoryboardWriter = new ScriptWriterAgent(),
    private readonly panel = new ReviewPanel(),
    private readonly config: LoopConfig = DEFAULT_LOOP_CONFIG
  ) {}

  public async run(brief: ClassBrief): Promise<LoopOutcome> {
    let best: Candidate | null = null;
    let last: Candidate | null = null;
    let stale = 0;
    let stopReason = `reached max iterations (${this.config.maxIterations})`;
    let llmUnavailable = false;
    const history: LoopOutcome['history'] = [];

    for (let iteration = 1; iteration <= this.config.maxIterations; iteration++) {
      console.log(`\n🔁 [Loop ${brief.classId}] Iteration ${iteration}/${this.config.maxIterations}`);

      let data: VisualConcentrationData;
      try {
        if (!best || last?.consensus.decision === 'REJECT') {
          data = await this.writer.draft(brief);
        } else {
          const plan = [...best.consensus.repairPlan];
          if (last && last !== best) {
            plan.unshift(
              `A previous revision scored ${last.consensus.qualityScore} (worse than ${best.consensus.qualityScore}); change only what the plan asks.`
            );
          }
          data = await this.writer.revise(brief, best.data, plan);
        }
      } catch (err: any) {
        if (err instanceof LLMUnavailableError) {
          llmUnavailable = true;
          stopReason = 'LLM unavailable (writer: quota or outage)';
          console.warn(`   ⏸️  ${stopReason}`);
          break;
        }
        console.warn(`   ✍️  Writer failed: ${err?.message || err}`);
        history.push({ iteration, qualityScore: 0, confidence: 0, decision: 'REVISE', judges: [] });
        continue;
      }

      const consensus = await this.panel.review(data, brief, this.config);

      // Outage: retrying is pointless and the output is not real work. Pause instead.
      const llmJudges = consensus.reports.filter((r) => !r.hardGate);
      const judgesDown = llmJudges.length > 0 && llmJudges.every((r) => r.error);
      if (isTemplateStoryboard(data) || judgesDown) {
        llmUnavailable = true;
        stopReason = `LLM unavailable (${isTemplateStoryboard(data) ? 'writer' : 'all judges'} failed: quota or outage)`;
        console.warn(`   ⏸️  ${stopReason}`);
        if (!best) best = { iteration, data, consensus };
        break;
      }
      const candidate: Candidate = { iteration, data, consensus };
      last = candidate;
      history.push({
        iteration,
        qualityScore: consensus.qualityScore,
        confidence: consensus.confidence,
        decision: consensus.decision,
        judges: consensus.reports.map(({ judge, score, confidence, verdict, error }) => ({
          judge,
          score,
          confidence,
          verdict,
          error,
        })),
      });

      console.log(
        `   📊 Quality ${consensus.qualityScore} | Confidence ${consensus.confidence} | Agreement ${consensus.agreement} → ${consensus.decision}`
      );
      if (!consensus.accepted) consensus.reasons.forEach((r) => console.log(`      • ${r}`));

      if (!best || this.isBetter(candidate, best)) {
        const gain = best ? candidate.consensus.qualityScore - best.consensus.qualityScore : Infinity;
        best = candidate;
        stale = gain >= this.config.minImprovement ? 0 : stale + 1;
      } else {
        stale++;
      }

      if (consensus.accepted) {
        stopReason = `accepted at iteration ${iteration}`;
        break;
      }
      if (stale >= this.config.patience) {
        stopReason = `quality plateaued for ${stale} iteration(s)`;
        break;
      }
    }

    if (!best && llmUnavailable) {
      // Nothing usable was produced; callers only read llmUnavailable/stopReason in this case.
      return { accepted: false, best: null as unknown as Candidate, history, stopReason, llmUnavailable };
    }
    if (!best) {
      throw new Error(`Writer produced no usable draft for ${brief.classId} in ${this.config.maxIterations} iterations`);
    }
    return { accepted: !llmUnavailable && best.consensus.accepted, best, history, stopReason, llmUnavailable };
  }

  /** Accepted beats not accepted; otherwise quality, then confidence. */
  private isBetter(a: Candidate, b: Candidate): boolean {
    if (a.consensus.accepted !== b.consensus.accepted) return a.consensus.accepted;
    if (a.consensus.qualityScore !== b.consensus.qualityScore) return a.consensus.qualityScore > b.consensus.qualityScore;
    return a.consensus.confidence > b.consensus.confidence;
  }
}
