import { ConsensusResult, JudgeReport, LoopConfig, Severity } from './types.js';

const SEVERITY_RANK: Record<Severity, number> = { critical: 0, major: 1, minor: 2 };

export interface ConsensusOptions {
  /** Relative weight of each judge in the quality score. Unlisted judges weigh 1. */
  weights: Record<string, number>;
  /** Any single judge below this score blocks acceptance, so averages cannot hide a failure. */
  judgeFloor: number;
  /** Minimum number of LLM judges that must return a usable report. */
  minValidJudges: number;
  maxRepairItems: number;
}

export const DEFAULT_CONSENSUS_OPTIONS: ConsensusOptions = {
  weights: { SchemaValidator: 1, AccuracyJudge: 1.5, PedagogyJudge: 1, VisualJudge: 0.8 },
  judgeFloor: 65,
  minValidJudges: 2,
  maxRepairItems: 12,
};

export class ConsensusEngine {
  constructor(private readonly options: ConsensusOptions = DEFAULT_CONSENSUS_OPTIONS) {}

  public aggregate(reports: JudgeReport[], config: Pick<LoopConfig, 'minQuality' | 'minConfidence'>): ConsensusResult {
    const valid = reports.filter((r) => !r.error);
    const validLLM = valid.filter((r) => !r.hardGate);
    const weight = (r: JudgeReport) => this.options.weights[r.judge] ?? 1;

    // Confidence-weighted quality: an unsure judge moves the score less.
    const denom = valid.reduce((a, r) => a + weight(r) * r.confidence, 0);
    const qualityScore = denom > 0 ? valid.reduce((a, r) => a + weight(r) * r.confidence * r.score, 0) / denom : 0;

    // Agreement from the spread of scores (stdev of 25+ points → no agreement).
    const scores = valid.map((r) => r.score);
    const mean = scores.reduce((a, b) => a + b, 0) / Math.max(1, scores.length);
    const stdev = Math.sqrt(scores.reduce((a, s) => a + (s - mean) ** 2, 0) / Math.max(1, scores.length));
    const agreement = scores.length > 1 ? Math.max(0, 1 - stdev / 25) : 0.5;

    // Errored judges count as zero confidence, so a broken panel cannot look certain.
    const meanConfidence = reports.reduce((a, r) => a + (r.error ? 0 : r.confidence), 0) / Math.max(1, reports.length);
    const confidence = meanConfidence * (0.6 + 0.4 * agreement);

    const reasons: string[] = [];
    const gateFailures = valid.filter((r) => r.hardGate && r.issues.some((i) => i.severity === 'critical'));
    gateFailures.forEach((r) => reasons.push(`${r.judge} hard gate failed`));
    reports.filter((r) => r.error).forEach((r) => reasons.push(`${r.judge} unavailable: ${r.error}`));
    if (validLLM.length < this.options.minValidJudges) {
      reasons.push(`only ${validLLM.length} LLM judge(s) responded (need ${this.options.minValidJudges})`);
    }
    valid
      .filter((r) => r.score < this.options.judgeFloor)
      .forEach((r) => reasons.push(`${r.judge} scored ${r.score} (< floor ${this.options.judgeFloor})`));
    validLLM
      .filter((r) => r.issues.some((i) => i.severity === 'critical'))
      .forEach((r) => reasons.push(`${r.judge} raised a critical issue`));
    if (qualityScore < config.minQuality) reasons.push(`quality ${qualityScore.toFixed(1)} < ${config.minQuality}`);
    if (confidence < config.minConfidence) reasons.push(`confidence ${confidence.toFixed(2)} < ${config.minConfidence}`);

    const accepted = reasons.length === 0;
    const strongReject = validLLM.some((r) => r.verdict === 'reject' && r.confidence >= 0.6);
    const decision: ConsensusResult['decision'] = accepted ? 'ACCEPT' : strongReject ? 'REJECT' : 'REVISE';

    return {
      qualityScore: Math.round(qualityScore * 10) / 10,
      confidence: Math.round(confidence * 100) / 100,
      agreement: Math.round(agreement * 100) / 100,
      accepted,
      decision,
      reasons,
      repairPlan: this.buildRepairPlan(valid),
      reports,
    };
  }

  /** Critical issues first, then major, then the judges' suggested fixes; de-duplicated. */
  private buildRepairPlan(reports: JudgeReport[]): string[] {
    const items: Array<{ rank: number; text: string }> = [];
    for (const r of reports) {
      for (const i of r.issues) {
        if (i.severity === 'minor') continue;
        items.push({
          rank: SEVERITY_RANK[i.severity],
          text: `[${r.judge}/${i.severity}]${i.sceneId ? ` ${i.sceneId}:` : ''} ${i.message}`,
        });
      }
      r.fixes.forEach((f) => items.push({ rank: 1.5, text: `[${r.judge}] ${f}` }));
    }
    const seen = new Set<string>();
    return items
      .sort((a, b) => a.rank - b.rank)
      .filter((i) => {
        const key = i.text.replace(/^\[[^\]]+\]\s*/, '').toLowerCase();
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      })
      .slice(0, this.options.maxRepairItems)
      .map((i) => i.text);
  }
}
