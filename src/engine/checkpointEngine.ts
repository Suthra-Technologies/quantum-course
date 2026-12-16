import fs from 'fs';
import path from 'path';
import { ROOT_DIR } from '../utils/paths.js';
import { writeJsonAtomic } from '../utils/jsonStore.js';

export type JobStage =
  | 'INITIALIZED'
  | 'KNOWLEDGE_EXTRACTED'
  | 'SCRIPT_GENERATED'
  | 'EVALUATION_PASSED'
  | 'NEEDS_REVIEW'
  | 'ENQUEUED'
  | 'AUDIO_SYNTHESIZED'
  | 'REMOTION_RENDERED'
  | 'MASTERED_COMPLETE';

export interface ClassJobState {
  classId: string;
  moduleId: string;
  classTitle: string;
  /** Hash of the class's course_content/ files the kept storyboard was reviewed from. */
  authoredHash?: string;
  stage: JobStage;
  updatedAt: string;
  knowledgeManifestPath?: string;
  scriptPath?: string;
  visualConcentrationPath?: string;
  evaluationResult?: {
    score: number;
    feedback: string[];
    passed: boolean;
    breakdown?: Record<string, number>;
  };
  /** Review-panel consensus for the storyboard that was kept. */
  consensus?: {
    accepted: boolean;
    qualityScore: number;
    confidence: number;
    agreement: number;
    decision: string;
    reasons: string[];
    iterations: number;
    stopReason: string;
  };
  confidenceScore?: number;
  qualityEvaluation?: unknown;
  loopTracePath?: string;
  audioPath?: string;
  /** Hash of the narration the cached voiceover was synthesized from. */
  audioScriptHash?: string;
  /** Hash of the synchronized scenes the cached raw render was made from. */
  renderHash?: string;
  audioDurationSeconds?: number;
  rawVideoPath?: string;
  finalMasterVideoPath?: string;
  episodeJsonPath?: string;
  errorLog?: string[];
}

export const CHECKPOINTS_DIR = path.resolve(ROOT_DIR, 'lectures_workspace/checkpoints');
export const EPISODES_DIR = path.resolve(ROOT_DIR, 'lectures_workspace/episodes');

export function ensureWorkspaceDirs() {
  if (!fs.existsSync(CHECKPOINTS_DIR)) {
    fs.mkdirSync(CHECKPOINTS_DIR, { recursive: true });
  }
  if (!fs.existsSync(EPISODES_DIR)) {
    fs.mkdirSync(EPISODES_DIR, { recursive: true });
  }
}

ensureWorkspaceDirs();

export class CheckpointManager {
  private classId: string;
  private checkpointDir: string;
  private stateFile: string;

  constructor(classId: string) {
    this.classId = classId;
    this.checkpointDir = path.join(CHECKPOINTS_DIR, classId);
    this.stateFile = path.join(this.checkpointDir, 'state.json');
    if (!fs.existsSync(this.checkpointDir)) {
      fs.mkdirSync(this.checkpointDir, { recursive: true });
    }
  }

  public loadState(): ClassJobState | null {
    if (!fs.existsSync(this.stateFile)) {
      return null;
    }
    try {
      return JSON.parse(fs.readFileSync(this.stateFile, 'utf-8'));
    } catch {
      return null;
    }
  }

  public getState(): ClassJobState | null {
    return this.loadState();
  }

  public saveState(updates: Partial<ClassJobState>): ClassJobState {
    const existing = this.loadState() || {
      classId: this.classId,
      moduleId: this.classId.split('_')[0] || 'B1',
      classTitle: `Class ${this.classId}`,
      stage: 'INITIALIZED' as JobStage,
      updatedAt: new Date().toISOString(),
      errorLog: [],
    };

    const newState: ClassJobState = {
      ...existing,
      ...updates,
      updatedAt: new Date().toISOString(),
    };

    writeJsonAtomic(this.stateFile, newState); // crash-safe: never a half-written state.json
    return newState;
  }

  public getDirectory(): string {
    return this.checkpointDir;
  }
}
