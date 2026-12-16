import fs from 'fs';
import path from 'path';
import { ROOT_DIR } from '../utils/paths.js';
import { VisualConcentrationData } from '../agent/lectureScriptAgent.js';

export type JobStatus = 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED';

export interface RenderJob {
  jobId: string;
  moduleId: string;
  chapterTitle?: string;
  subchapterTitle?: string;
  classId: string;
  classTitle: string;
  targetDurationSeconds: number;
  status: JobStatus;
  /** Review-panel confidence ×100 (legacy jobs stored a single-judge score here). */
  confidenceScore: number;
  /** Confidence-weighted panel quality score 0-100. */
  qualityScore?: number;
  moduleTitle?: string;
  level?: string;
  review?: {
    accepted: boolean;
    agreement: number;
    iterations: number;
    judges: Array<{ judge: string; score: number; confidence: number }>;
  };
  evaluationBreakdown?: {
    accuracy: number;
    timing: number;
    visuals: number;
    engagement: number;
    schema: number;
  };
  createdAt: string;
  updatedAt: string;
  workerId?: string;
  retryCount: number;
  maxRetries: number;
  visualData: VisualConcentrationData;
  ttsConfig: {
    provider: 'microsoft-neural' | 'windows-system' | 'openai';
    voice: string;
    rate: string;
    pitch: string;
  };
  renderConfig: {
    width: number;
    height: number;
    fps: number;
  };
  outputPaths?: {
    voiceoverAudio?: string;
    rawVideo?: string;
    masterVideo?: string;
    episodeJson?: string;
  };
  errorTrace?: string;
}

export interface QueueStats {
  pending: number;
  processing: number;
  completed: number;
  failed: number;
  total: number;
}

/** Worker ids look like `worker_<pid>_<n>`; true when that process is still running. */
function isWorkerAlive(workerId?: string): boolean {
  const pid = Number(workerId?.match(/^worker_(\d+)_/)?.[1]);
  if (!pid) return true; // unknown format: fall back to the time-based rule
  if (pid === process.pid) return true;
  try {
    process.kill(pid, 0);
    return true;
  } catch (err: any) {
    return err?.code === 'EPERM';
  }
}

export class JobQueueEngine {
  private baseDir: string;
  private pendingDir: string;
  private processingDir: string;
  private completedDir: string;
  private failedDir: string;

  constructor(customBaseDir?: string) {
    this.baseDir = customBaseDir || path.resolve(ROOT_DIR, 'lectures_workspace/jobs');
    this.pendingDir = path.join(this.baseDir, 'pending');
    this.processingDir = path.join(this.baseDir, 'processing');
    this.completedDir = path.join(this.baseDir, 'completed');
    this.failedDir = path.join(this.baseDir, 'failed');

    this.ensureDirectories();
  }

  private ensureDirectories() {
    [this.baseDir, this.pendingDir, this.processingDir, this.completedDir, this.failedDir].forEach((dir) => {
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
    });
  }

  private getJobPath(status: JobStatus, jobId: string): string {
    const dirMap: Record<JobStatus, string> = {
      PENDING: this.pendingDir,
      PROCESSING: this.processingDir,
      COMPLETED: this.completedDir,
      FAILED: this.failedDir,
    };
    return path.join(dirMap[status], `${jobId}.json`);
  }

  public findJobLocation(jobId: string): { status: JobStatus; filePath: string } | null {
    const statuses: JobStatus[] = ['PENDING', 'PROCESSING', 'COMPLETED', 'FAILED'];
    for (const status of statuses) {
      const p = this.getJobPath(status, jobId);
      if (fs.existsSync(p)) {
        return { status, filePath: p };
      }
    }
    return null;
  }

  public enqueueJob(
    jobData: Omit<RenderJob, 'status' | 'createdAt' | 'updatedAt' | 'retryCount'>,
    overwrite = false
  ): RenderJob {
    this.ensureDirectories();
    const existing = this.findJobLocation(jobData.jobId);

    if (existing && !overwrite) {
      const raw = fs.readFileSync(existing.filePath, 'utf-8');
      return JSON.parse(raw) as RenderJob;
    }

    // If overwriting, remove from old location
    if (existing && overwrite) {
      try {
        fs.unlinkSync(existing.filePath);
      } catch (_) {}
    }

    const now = new Date().toISOString();
    const fullJob: RenderJob = {
      ...jobData,
      status: 'PENDING',
      createdAt: now,
      updatedAt: now,
      retryCount: 0,
      maxRetries: jobData.maxRetries || 3,
    };

    const targetPath = this.getJobPath('PENDING', fullJob.jobId);
    fs.writeFileSync(targetPath, JSON.stringify(fullJob, null, 2), 'utf-8');
    return fullJob;
  }

  public claimNextJob(workerId: string): RenderJob | null {
    this.ensureDirectories();
    const files = fs.readdirSync(this.pendingDir).filter((f) => f.endsWith('.json'));
    if (files.length === 0) {
      return null;
    }

    // Sort alphabetically/FIFO
    files.sort();

    for (const file of files) {
      const srcPath = path.join(this.pendingDir, file);
      const jobId = path.basename(file, '.json');
      const destPath = this.getJobPath('PROCESSING', jobId);

      try {
        if (!fs.existsSync(srcPath)) continue;
        const raw = fs.readFileSync(srcPath, 'utf-8');
        const job = JSON.parse(raw) as RenderJob;

        // Atomically move from pending to processing
        fs.renameSync(srcPath, destPath);

        job.status = 'PROCESSING';
        job.workerId = workerId;
        job.updatedAt = new Date().toISOString();

        fs.writeFileSync(destPath, JSON.stringify(job, null, 2), 'utf-8');
        return job;
      } catch (err) {
        // another worker might have claimed it, continue to next
        continue;
      }
    }

    return null;
  }

  /** Refreshes updatedAt on a PROCESSING job so reconcileStaleJobs does not reclaim it mid-render. */
  public heartbeat(jobId: string) {
    const p = this.getJobPath('PROCESSING', jobId);
    if (!fs.existsSync(p)) return;
    try {
      const job = JSON.parse(fs.readFileSync(p, 'utf-8')) as RenderJob;
      job.updatedAt = new Date().toISOString();
      fs.writeFileSync(p, JSON.stringify(job, null, 2), 'utf-8');
    } catch (_) {}
  }

  public completeJob(jobId: string, outputPaths: RenderJob['outputPaths']): RenderJob {
    const existing = this.findJobLocation(jobId);
    if (!existing) {
      throw new Error(`Cannot complete job ${jobId}: not found in queue.`);
    }

    const raw = fs.readFileSync(existing.filePath, 'utf-8');
    const job = JSON.parse(raw) as RenderJob;

    job.status = 'COMPLETED';
    job.updatedAt = new Date().toISOString();
    job.outputPaths = outputPaths;

    const destPath = this.getJobPath('COMPLETED', jobId);
    fs.writeFileSync(destPath, JSON.stringify(job, null, 2), 'utf-8');

    if (existing.filePath !== destPath && fs.existsSync(existing.filePath)) {
      try {
        fs.unlinkSync(existing.filePath);
      } catch (_) {}
    }

    return job;
  }

  public failJob(jobId: string, error: string): RenderJob {
    const existing = this.findJobLocation(jobId);
    if (!existing) {
      throw new Error(`Cannot fail job ${jobId}: not found in queue.`);
    }

    const raw = fs.readFileSync(existing.filePath, 'utf-8');
    const job = JSON.parse(raw) as RenderJob;

    job.retryCount = (job.retryCount || 0) + 1;
    job.updatedAt = new Date().toISOString();
    job.errorTrace = error;

    // Check if eligible for retry
    if (job.retryCount < job.maxRetries) {
      console.log(`🔁 Job ${jobId} failed (attempt ${job.retryCount}/${job.maxRetries}). Returning to PENDING queue...`);
      job.status = 'PENDING';
      const destPath = this.getJobPath('PENDING', jobId);
      fs.writeFileSync(destPath, JSON.stringify(job, null, 2), 'utf-8');

      if (existing.filePath !== destPath && fs.existsSync(existing.filePath)) {
        try {
          fs.unlinkSync(existing.filePath);
        } catch (_) {}
      }
      return job;
    }

    // Exhausted retries -> move to failed
    console.error(`❌ Job ${jobId} permanently failed after ${job.retryCount} attempts.`);
    job.status = 'FAILED';
    const destPath = this.getJobPath('FAILED', jobId);
    fs.writeFileSync(destPath, JSON.stringify(job, null, 2), 'utf-8');

    if (existing.filePath !== destPath && fs.existsSync(existing.filePath)) {
      try {
        fs.unlinkSync(existing.filePath);
      } catch (_) {}
    }

    return job;
  }

  public reconcileStaleJobs(maxProcessingMinutes = 30): number {
    this.ensureDirectories();
    const files = fs.readdirSync(this.processingDir).filter((f) => f.endsWith('.json'));
    let reconciledCount = 0;
    const now = Date.now();

    for (const file of files) {
      const p = path.join(this.processingDir, file);
      try {
        const raw = fs.readFileSync(p, 'utf-8');
        const job = JSON.parse(raw) as RenderJob;
        const updatedTime = new Date(job.updatedAt || job.createdAt).getTime();

        // A job whose worker process no longer exists (Ctrl+C, crash, closed terminal) is reclaimed at once.
        const ownerGone = !isWorkerAlive(job.workerId);
        if (ownerGone || now - updatedTime > maxProcessingMinutes * 60 * 1000) {
          console.warn(`[Self-Reconciliation] Recovering stale/orphaned job: ${job.jobId} (Worker: ${job.workerId})`);
          job.status = 'PENDING';
          job.workerId = undefined;
          job.updatedAt = new Date().toISOString();

          const pendingPath = this.getJobPath('PENDING', job.jobId);
          fs.writeFileSync(pendingPath, JSON.stringify(job, null, 2), 'utf-8');
          fs.unlinkSync(p);
          reconciledCount++;
        }
      } catch (err) {
        console.error(`Error reconciling file ${file}:`, err);
      }
    }

    return reconciledCount;
  }

  public getQueueStats(): QueueStats {
    this.ensureDirectories();
    const countFiles = (dir: string) =>
      fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => f.endsWith('.json')).length : 0;

    const pending = countFiles(this.pendingDir);
    const processing = countFiles(this.processingDir);
    const completed = countFiles(this.completedDir);
    const failed = countFiles(this.failedDir);

    return {
      pending,
      processing,
      completed,
      failed,
      total: pending + processing + completed + failed,
    };
  }

  public listJobs(status?: JobStatus): RenderJob[] {
    this.ensureDirectories();
    const statuses: JobStatus[] = status ? [status] : ['PENDING', 'PROCESSING', 'COMPLETED', 'FAILED'];
    const jobs: RenderJob[] = [];

    for (const s of statuses) {
      const dirMap: Record<JobStatus, string> = {
        PENDING: this.pendingDir,
        PROCESSING: this.processingDir,
        COMPLETED: this.completedDir,
        FAILED: this.failedDir,
      };
      const dir = dirMap[s];
      if (fs.existsSync(dir)) {
        const files = fs.readdirSync(dir).filter((f) => f.endsWith('.json'));
        for (const file of files) {
          try {
            const raw = fs.readFileSync(path.join(dir, file), 'utf-8');
            jobs.push(JSON.parse(raw) as RenderJob);
          } catch (_) {}
        }
      }
    }

    return jobs;
  }
}
