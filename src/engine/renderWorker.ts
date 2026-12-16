import fs from 'fs';
import path from 'path';
import { ROOT_DIR, OUTPUT_DIR } from '../utils/paths.js';
import { JobQueueEngine, RenderJob } from './jobQueue.js';
import { generateTTSVoiceoverTool } from '../tools/ttsTool.js';
import { remotionRenderTool } from '../tools/remotionRenderTool.js';
import { ffmpegProcessTool } from '../tools/ffmpegTool.js';
import { CheckpointManager } from './checkpointEngine.js';

export interface WorkerRunOptions {
  workerId?: string;
  maxJobs?: number;
  daemon?: boolean;
  pollIntervalMs?: number;
}

export class RenderWorkerEngine {
  private queue: JobQueueEngine;
  private workerId: string;

  constructor(workerId?: string) {
    this.workerId = workerId || `worker_${process.pid}_${Math.random().toString(36).slice(2, 7)}`;
    this.queue = new JobQueueEngine();
  }

  public async startWorker(options: WorkerRunOptions = {}): Promise<{
    processedCount: number;
    failedCount: number;
  }> {
    const { maxJobs = Infinity, daemon = false, pollIntervalMs = 3000 } = options;

    console.log(`\n========================================================================`);
    console.log(`⚙️  ASYNC RENDER WORKER BOOTED`);
    console.log(`   Worker ID: ${this.workerId}`);
    console.log(`   Mode: ${daemon ? 'Continuous Daemon' : 'Batch Processor'}`);
    console.log(`========================================================================\n`);

    // Self-reconcile stalled jobs first
    const recovered = this.queue.reconcileStaleJobs();
    if (recovered > 0) {
      console.log(`🧹 Reconciled ${recovered} orphaned job(s) from previous interruptions.`);
    }

    let processedCount = 0;
    let failedCount = 0;

    while (processedCount < maxJobs) {
      const job = this.queue.claimNextJob(this.workerId);

      if (!job) {
        if (!daemon) {
          console.log(`✨ No more pending jobs in queue. Worker finished batch execution.`);
          break;
        }
        // Wait and poll again
        await new Promise((resolve) => setTimeout(resolve, pollIntervalMs));
        continue;
      }

      console.log(`\n------------------------------------------------------------------------`);
      console.log(`[Worker ${this.workerId}] Processing Job: [${job.jobId}] "${job.classTitle}"`);
      console.log(`   Module: ${job.moduleId} | Confidence Score: ${job.confidenceScore}%`);
      console.log(`   Target Duration: ${job.targetDurationSeconds}s`);
      console.log(`------------------------------------------------------------------------`);

      const success = await this.executeJob(job);
      if (success) {
        processedCount++;
      } else {
        failedCount++;
      }
    }

    const stats = this.queue.getQueueStats();
    console.log(`\n========================================================================`);
    console.log(`📊 WORKER RUN SUMMARY [${this.workerId}]:`);
    console.log(`   Processed This Run: ${processedCount} | Failed: ${failedCount}`);
    console.log(`   Global Queue: Pending: ${stats.pending} | Processing: ${stats.processing} | Completed: ${stats.completed} | Failed: ${stats.failed}`);
    console.log(`========================================================================\n`);

    return { processedCount, failedCount };
  }

  private async executeJob(job: RenderJob): Promise<boolean> {
    const classId = job.classId;
    const checkpoint = new CheckpointManager(classId);

    try {
      // -----------------------------------------------------------------------
      // STAGE 1: HIGH-SPEED FAST-PACED TTS AUDIO GENERATION
      // -----------------------------------------------------------------------
      console.log(`[Worker: Stage 1/4] Synthesizing Voiceover (+22% speed boost for masterclass tempo)...`);
      const audioFileName = `${classId}_voiceover`;
      const expectedAudioPath = path.resolve(ROOT_DIR, `assets/${audioFileName}.mp3`);

      let ttsAudioPath = expectedAudioPath;
      let audioDuration = job.targetDurationSeconds;

      if (fs.existsSync(expectedAudioPath) && fs.statSync(expectedAudioPath).size > 1000) {
        console.log(`⚡ [Worker Resumed] Using existing voiceover: ${expectedAudioPath}`);
      } else {
        const ttsRaw = await generateTTSVoiceoverTool.invoke({
          text: job.visualData.narrationScript,
          fileName: audioFileName,
          provider: job.ttsConfig.provider,
          voice: job.ttsConfig.voice,
        });

        const ttsRes = JSON.parse(ttsRaw);
        if (ttsRes.status !== 'success') {
          throw new Error(`TTS generation failed: ${ttsRes.message}`);
        }
        ttsAudioPath = ttsRes.audioPath;
        audioDuration = ttsRes.durationSeconds || job.targetDurationSeconds;
        console.log(`✅ [Worker] Voiceover rendered (${audioDuration}s) at ${ttsAudioPath}`);
      }

      // Proportional scene synchronization with voiceover
      const initialTotalSeconds = job.visualData.scenes.reduce(
        (acc, s) => acc + (s.durationInSeconds || 4),
        0
      );
      const scaleRatio = (audioDuration || job.targetDurationSeconds) / Math.max(1, initialTotalSeconds);

      const synchronizedScenes = job.visualData.scenes.map((s) => ({
        ...s,
        durationInSeconds: Math.max(3, Math.round((s.durationInSeconds || 4) * scaleRatio)),
      }));

      // -----------------------------------------------------------------------
      // STAGE 2: REMOTION CHROMIUM HEADLESS RENDER (KINETIC SUBTITLES & SLIDES)
      // -----------------------------------------------------------------------
      console.log(`[Worker: Stage 2/4] Rendering 1080p Remotion Slides with Kinetic Captions...`);
      const rawVideoName = `${classId}_raw.mp4`;
      const rawVideoPath = path.resolve(OUTPUT_DIR, rawVideoName);

      const renderRaw = await remotionRenderTool.invoke({
        outputFileName: rawVideoName,
        scenes: synchronizedScenes,
        narrationScript: job.visualData.narrationScript,
      });

      const renderRes = JSON.parse(renderRaw);
      if (renderRes.status !== 'success') {
        throw new Error(`Remotion rendering failed: ${renderRes.message}`);
      }
      console.log(`✅ [Worker] Remotion video generated at: ${rawVideoPath}`);

      // -----------------------------------------------------------------------
      // STAGE 3: FFMPEG AUDIO-VIDEO MASTERING
      // -----------------------------------------------------------------------
      console.log(`[Worker: Stage 3/4] Mastering final lecture with FFmpeg audio-video merge...`);
      const masterFileName = `${classId}_master_lecture.mp4`;
      const masterVideoPath = path.resolve(OUTPUT_DIR, masterFileName);

      const ffmpegRaw = await ffmpegProcessTool.invoke({
        action: 'merge_audio',
        videoPath: rawVideoPath,
        audioPath: ttsAudioPath,
        outputFileName: masterFileName,
        audioVolume: 0.95,
      });

      const ffmpegRes = JSON.parse(ffmpegRaw);
      if (ffmpegRes.status !== 'success') {
        throw new Error(`FFmpeg mastering failed: ${ffmpegRes.message}`);
      }
      console.log(`✅ [Worker] Master video exported: ${masterVideoPath}`);

      // -----------------------------------------------------------------------
      // STAGE 4: QUALITY VERIFICATION & EPISODE EXPORT
      // -----------------------------------------------------------------------
      console.log(`[Worker: Stage 4/4] Verifying file integrity & exporting episode manifest...`);
      if (!fs.existsSync(masterVideoPath) || fs.statSync(masterVideoPath).size < 10000) {
        throw new Error(`Integrity check failed: output file is missing or corrupted (${masterVideoPath})`);
      }

      const episodesDir = path.resolve(ROOT_DIR, 'lectures_workspace/episodes');
      if (!fs.existsSync(episodesDir)) fs.mkdirSync(episodesDir, { recursive: true });

      const episodeJsonPath = path.join(episodesDir, `${classId}_episode.json`);
      const episodeManifest = {
        classId,
        title: job.classTitle,
        moduleId: job.moduleId,
        chapterTitle: job.chapterTitle,
        subchapterTitle: job.subchapterTitle,
        videoPath: masterVideoPath,
        durationSeconds: audioDuration,
        confidenceScore: job.confidenceScore,
        evaluationBreakdown: job.evaluationBreakdown,
        renderedByWorker: this.workerId,
        completedAt: new Date().toISOString(),
        scenesCount: synchronizedScenes.length,
        narrationScript: job.visualData.narrationScript,
      };

      fs.writeFileSync(episodeJsonPath, JSON.stringify(episodeManifest, null, 2), 'utf-8');

      // Update checkpoint engine for persistence
      checkpoint.saveState({
        stage: 'MASTERED_COMPLETE',
        finalMasterVideoPath: masterVideoPath,
        episodeJsonPath,
        audioPath: ttsAudioPath,
        audioDurationSeconds: audioDuration,
        confidenceScore: job.confidenceScore,
      });

      // Mark Job Completed in JobQueueEngine
      this.queue.completeJob(job.jobId, {
        voiceoverAudio: ttsAudioPath,
        rawVideo: rawVideoPath,
        masterVideo: masterVideoPath,
        episodeJson: episodeJsonPath,
      });

      console.log(`🎉 [Worker ${this.workerId}] Job ${job.jobId} fully mastered & completed!`);
      return true;
    } catch (err: any) {
      console.error(`💥 [Worker ${this.workerId}] Job ${job.jobId} error: ${err?.message || err}`);
      this.queue.failJob(job.jobId, err?.message || String(err));
      return false;
    }
  }
}
