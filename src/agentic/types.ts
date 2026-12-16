import { VisualConcentrationData } from '../agent/lectureScriptAgent.js';

export type Verdict = 'accept' | 'revise' | 'reject';
export type Severity = 'critical' | 'major' | 'minor';

export interface JudgeIssue {
  severity: Severity;
  message: string;
  sceneId?: string;
}

/** One judge's assessment of one candidate. */
export interface JudgeReport {
  judge: string;
  /** 0-100 quality score, computed from the rubric (never trusted from the model blindly). */
  score: number;
  /** 0-1 how certain the judge is about its own score. */
  confidence: number;
  verdict: Verdict;
  rubric: Record<string, number>;
  issues: JudgeIssue[];
  /** Concrete, actionable edits for the writer. */
  fixes: string[];
  /** True for rule-based judges whose failures block acceptance outright. */
  hardGate: boolean;
  /** Set when the judge could not produce a usable report. */
  error?: string;
}

export interface ConsensusResult {
  /** Confidence-weighted quality score 0-100. */
  qualityScore: number;
  /** 0-1: average judge confidence scaled by inter-judge agreement. */
  confidence: number;
  /** 0-1: 1 means all judges gave the same score. */
  agreement: number;
  accepted: boolean;
  decision: 'ACCEPT' | 'REVISE' | 'REJECT';
  reasons: string[];
  /** Merged, de-duplicated fixes ranked by severity, fed back to the writer. */
  repairPlan: string[];
  reports: JudgeReport[];
}

export interface Candidate {
  iteration: number;
  data: VisualConcentrationData;
  consensus: ConsensusResult;
}

export interface LoopConfig {
  maxIterations: number;
  minQuality: number;
  minConfidence: number;
  /** Stop when the best score fails to improve by this many points for `patience` rounds. */
  minImprovement: number;
  patience: number;
}

export const DEFAULT_LOOP_CONFIG: LoopConfig = {
  maxIterations: 4,
  minQuality: 85,
  minConfidence: 0.7,
  minImprovement: 2,
  patience: 2,
};

export interface LoopOutcome {
  accepted: boolean;
  best: Candidate;
  history: Array<{
    iteration: number;
    qualityScore: number;
    confidence: number;
    decision: ConsensusResult['decision'];
    judges: Array<Pick<JudgeReport, 'judge' | 'score' | 'confidence' | 'verdict' | 'error'>>;
  }>;
  stopReason: string;
  /** True when the loop stopped because no LLM could write or judge (quota/outage). */
  llmUnavailable?: boolean;
}

/** Context that flows forward from previously accepted classes. */
export interface PriorClassSummary {
  classId: string;
  classTitle: string;
  keyConcepts: string[];
  formulas: string[];
  nextTeaser?: string;
  qualityScore: number;
}

export interface SegmentPlan {
  id: string;
  title: string;
  objective: string;
  keyPoints: string[];
  workedExample?: string | null;
  /** Terms this segment introduces, with plain one-line definitions. */
  newTerms?: Array<{ term: string; definition: string }>;
  visualPlan?: string[];
  targetSeconds: number;
}

export interface LessonPlan {
  learningObjectives: string[];
  prerequisites?: string[];
  misconceptions?: string[];
  segments: SegmentPlan[];
  recap?: string[];
  checkQuestions?: Array<{ q: string; a: string }>;
  nextClassHook?: string;
}

export interface SegmentContext {
  plan: SegmentPlan;
  index: number;
  total: number;
  /** Last sentences of the previous segment, for spoken continuity. */
  previousTail?: string;
  /** Compact digest of everything earlier segments already said, so this one does not repeat it. */
  alreadyCovered?: string;
  /** Fingerprints of the data visuals earlier segments showed (see visualFingerprint). */
  usedVisuals?: string[];
}

export interface ClassBrief {
  moduleId: string;
  moduleTitle?: string;
  level?: string;
  classId: string;
  classTitle: string;
  chapterTitle?: string;
  subchapterTitle?: string;
  targetDurationSeconds: number;
  knowledgeContent: string;
  diagramAssets: string[];
  priorClasses: PriorClassSummary[];
  nextClassTitle?: string;
  /** Knowledge-base section this class is locked to (e.g. "P1.1 Complex numbers, slides 12-20"). */
  scope?: string;
  /** Demo-lesson spec (demos/lessons/*.json): what must and must not be taught. */
  lesson?: { objective: string; priorKnowledge: string[]; include: string[]; requirements: string[] };
  /** Terms that belong to other levels/topics and must not appear in this lesson. */
  excludedTerms?: string[];
  /** Lecture mode: the approved plan for the whole class. */
  lessonPlan?: LessonPlan;
  /** Lecture mode: set when this brief describes one segment of the class. */
  segment?: SegmentContext;
}
