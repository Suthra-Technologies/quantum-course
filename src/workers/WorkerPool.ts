import { JobQueueEngine } from '../engine/jobQueue.js';
import { VideoLibrary } from '../library/VideoLibrary.js';
import { VideoExportWorker } from './VideoExportWorker.js';
import { writeProgressReport } from '../library/ProgressReport.js';

export interface WorkerPoolOptions {
  /** Parallel export workers. Remotion already uses several cores per render, so keep this small. */
  concurrency?: number;
  /** Keep polling for new jobs instead of exiting when the queue drains. */
  daemon?: boolean;
  pollIntervalMs?: number;
  maxJobs?: number;
  /** In daemon mode, exit once the queue is empty and this returns true (e.g. scripting finished). */
  until?: () => boolean;
}

export class WorkerPool {
  private readonly queue = new JobQueueEngine();
  private readonly library = new VideoLibrary();

  public async run(options: WorkerPoolOptions = {}) {
    const { concurrency = 1, daemon = false, pollIntervalMs = 3000, maxJobs = Infinity, until } = options;

    const recovered = this.queue.reconcileStaleJobs();
    if (recovered) console.log(`🧹 Reconciled ${recovered} stale job(s) back to PENDING.`);

    const stats = this.queue.getQueueStats();
    console.log(`\n⚙️  Worker pool: ${concurrency} worker(s) | ${daemon ? 'daemon' : 'batch'} | pending ${stats.pending}`);

    let claimed = 0;
    let succeeded = 0;
    let failed = 0;

    const loop = async (worker: VideoExportWorker) => {
      while (claimed < maxJobs) {
        claimed++;
        const result = await worker.runOnce();
        if (result === null) {
          claimed--;
          if (!daemon || until?.()) return;
          await new Promise((r) => setTimeout(r, pollIntervalMs));
          continue;
        }
        result ? succeeded++ : failed++;
        try {
          writeProgressReport();
        } catch (_) {}
      }
    };

    const workers = Array.from(
      { length: Math.max(1, concurrency) },
      (_, i) => new VideoExportWorker(`worker_${process.pid}_${i + 1}`, this.queue, this.library)
    );
    await Promise.all(workers.map(loop));

    const after = this.queue.getQueueStats();
    const lib = this.library.stats();
    console.log(`\n📊 Pool finished: ${succeeded} exported, ${failed} failed attempt(s)`);
    console.log(`   Queue → pending ${after.pending} | processing ${after.processing} | completed ${after.completed} | failed ${after.failed}`);
    console.log(`   Library → ${lib.published} published | ${lib.needsReview} needs review | ${lib.totalMinutes} min | avg quality ${lib.avgQuality}`);
    return { succeeded, failed };
  }
}
