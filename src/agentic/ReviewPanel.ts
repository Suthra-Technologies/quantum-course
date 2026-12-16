import { VisualConcentrationData } from '../agent/lectureScriptAgent.js';
import { ConsensusEngine } from './ConsensusEngine.js';
import { ACCURACY_JUDGE, LLMJudge, PEDAGOGY_JUDGE, VISUAL_JUDGE } from './judges/LLMJudge.js';
import { SchemaValidator } from './judges/SchemaValidator.js';
import { ClassBrief, ConsensusResult, LoopConfig } from './types.js';

/** Runs the deterministic gate, then the LLM judges in parallel, then reaches consensus. */
export class ReviewPanel {
  private readonly validator = new SchemaValidator();
  private readonly judges: LLMJudge[];

  constructor(
    private readonly consensus = new ConsensusEngine(),
    judges: LLMJudge[] = [new LLMJudge(ACCURACY_JUDGE), new LLMJudge(PEDAGOGY_JUDGE), new LLMJudge(VISUAL_JUDGE)],
    /** Skip paid LLM judging when the free rule-based gate already demands a revision. */
    private readonly skipJudgesOnGateFailure = true
  ) {
    this.judges = judges;
  }

  public async review(
    data: VisualConcentrationData,
    brief: ClassBrief,
    config: Pick<LoopConfig, 'minQuality' | 'minConfidence'>
  ): Promise<ConsensusResult> {
    const gate = this.validator.evaluate(data, brief);
    const gateFailed = gate.issues.some((i) => i.severity === 'critical');

    const llmReports =
      gateFailed && this.skipJudgesOnGateFailure
        ? []
        : await this.runJudges(data, brief);

    const result = this.consensus.aggregate([gate, ...llmReports], config);
    for (const r of result.reports) {
      const status = r.error ? `ERROR (${r.error.slice(0, 60)})` : `${r.score}/100 conf ${r.confidence} → ${r.verdict}`;
      console.log(`   ⚖️  ${r.judge.padEnd(16)} ${status}`);
    }
    if (gateFailed && this.skipJudgesOnGateFailure) {
      console.log(`   ⏭️  LLM judges skipped: hard gate failed`);
    }
    return result;
  }

  /** JUDGE_CONCURRENCY=1 runs judges one at a time (useful on rate-limited free models). */
  private async runJudges(data: VisualConcentrationData, brief: ClassBrief) {
    const limit = Math.max(1, Number(process.env.JUDGE_CONCURRENCY) || this.judges.length);
    const reports = [];
    for (let i = 0; i < this.judges.length; i += limit) {
      const batch = this.judges.slice(i, i + limit);
      reports.push(...(await Promise.all(batch.map((j) => j.evaluate(data, brief)))));
    }
    return reports;
  }
}
