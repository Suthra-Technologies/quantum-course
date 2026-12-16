import fs from 'fs';
import { writeCaptionFiles, writeChapters } from '../utils/captions.js';
import path from 'path';
import { OUTPUT_DIR, ROOT_DIR } from '../utils/paths.js';
import { hashOf, writeJsonAtomic } from '../utils/jsonStore.js';
import { JobQueueEngine, RenderJob } from '../engine/jobQueue.js';
import { CheckpointManager, EPISODES_DIR } from '../engine/checkpointEngine.js';
import { generateTTSVoiceoverTool } from '../tools/ttsTool.js';
import { remotionRenderTool } from '../tools/remotionRenderTool.js';
import { ffmpegProcessTool } from '../tools/ffmpegTool.js';
import { VideoLibrary } from '../library/VideoLibrary.js';
import { MediaQA } from './MediaQA.js';
import { hasSceneNarration, voiceScenes } from './SceneVoiceover.js';
import { VideoJudge } from './VideoJudge.js';
import { currentPace } from '../agentic/pace.js';
import { voiceLevels } from '../utils/voiceLevels.js';
import { spawnSync } from 'child_process';
import ffmpegInstaller from '@ffmpeg-installer/ffmpeg';

type Scene = RenderJob['visualData']['scenes'][number];

async function invokeTool(t: { invoke: (input: any) => Promise<unknown> }, input: Record<string, unknown>) {
  const raw = await t.invoke(input);
  const res = JSON.parse(typeof raw === 'string' ? raw : String((raw as any)?.content ?? raw));
  if (res.status !== 'success') throw new Error(res.message || 'tool failed');
  return res;
}

/**
 * Stretches scene durations to cover the voiceover exactly, quantized to whole frames so
 * the Remotion composition length equals the sum of its scenes.
 */
export function syncScenesToAudio(scenes: Scene[], audioSeconds: number, fps: number, tailPadSeconds = 0.6): Scene[] {
  const targetFrames = Math.round((audioSeconds + tailPadSeconds) * fps);
  const total = scenes.reduce((a, s) => a + (Number(s.durationInSeconds) || 4), 0);
  const frames = scenes.map((s) => Math.max(2 * fps, Math.round(((Number(s.durationInSeconds) || 4) / total) * targetFrames)));
  const drift = targetFrames - frames.reduce((a, b) => a + b, 0);
  frames[frames.length - 1] = Math.max(2 * fps, frames[frames.length - 1] + drift);
  return scenes.map((s, i) => ({ ...s, durationInSeconds: frames[i] / fps }));
}

export class VideoExportWorker {
  constructor(
    public readonly workerId: string,
    private readonly queue = new JobQueueEngine(),
    private readonly library = new VideoLibrary(),
    private readonly qa = new MediaQA()
  ) {}

  /** Claims and exports one job. Returns null when the queue is empty. */
  public async runOnce(): Promise<boolean | null> {
    const job = this.queue.claimNextJob(this.workerId);
    if (!job) return null;
    return this.execute(job);
  }

  public async execute(job: RenderJob): Promise<boolean> {
    const { classId } = job;
    const checkpoint = new CheckpointManager(classId);
    const tag = `[${this.workerId} ${classId}]`;
    const beat = () => this.queue.heartbeat(job.jobId);

    console.log(`\n🎬 ${tag} Export "${job.classTitle}" (quality ${job.qualityScore ?? job.confidenceScore})`);

    try {
      const narration = job.visualData.narrationScript;
      const { voice, rate, provider } = job.ttsConfig;
      const { fps, width, height } = job.renderConfig;
      let audioPath = path.resolve(ROOT_DIR, `assets/${classId}_voiceover.mp3`);
      let audioSeconds: number;
      let scenes: Scene[];
      let providerUsed: RenderJob['ttsConfig']['provider'] = provider;

      if (hasSceneNarration(job.visualData.scenes)) {
        // 1-2. Lecture mode: one clip per scene, each scene exactly as long as its own speech.
        console.log(`🎙️  ${tag} [1/5] Voicing ${job.visualData.scenes.length} scenes individually (${voice}, ${rate})`);
        const pace = currentPace();
        console.log(`   🐢 Pace: ${pace.pace} (rate ${pace.rate}, ${pace.sentencePauseMs}ms after sentences, ${pace.sceneGapSeconds}s between scenes)`);
        const voiced = await voiceScenes(
          classId,
          job.visualData.scenes,
          { provider, voice, rate: pace.rate, sentencePauseMs: pace.sentencePauseMs },
          fps,
          this.qa,
          pace.sceneGapSeconds,
          (() => { try { return JSON.parse(fs.readFileSync(path.join(ROOT_DIR, 'course_content', classId.split('_')[0], classId, 'plan.json'), 'utf8')).exactDurationSeconds as number | undefined; } catch { return undefined; } })()
        );
        ({ audioPath, audioSeconds, scenes, providerUsed } = voiced);
        if (providerUsed !== provider) console.warn(`⚠️  ${tag} TTS fell back to ${providerUsed}`);
        checkpoint.saveState({ stage: 'AUDIO_SYNTHESIZED', audioPath, audioDurationSeconds: audioSeconds, audioScriptHash: hashOf(scenes.map((x) => x.narration)) });
        console.log(`⏱️  ${tag} [2/5] ${scenes.length} scenes timed to their own narration: ${(audioSeconds / 60).toFixed(1)} min`);
        beat();
      } else {
        // 1. Voiceover — reused only if synthesized from this exact narration/voice/rate.
        const audioHash = hashOf({ narration, voice, rate, provider });
        const state = checkpoint.loadState();
        audioPath = state?.audioPath || audioPath;

        const synthesize = async () => {
          const res = await invokeTool(generateTTSVoiceoverTool, {
            text: narration,
            fileName: `${classId}_voiceover`,
            provider,
            voice,
            rate,
          });
          audioPath = res.audioPath;
          providerUsed = res.providerUsed || provider;
          if (providerUsed !== provider) console.warn(`⚠️  ${tag} TTS fell back to ${providerUsed}`);
        };

        if (state?.audioScriptHash === audioHash && fs.existsSync(audioPath)) {
          console.log(`⚡ ${tag} [1/5] Reusing voiceover (narration unchanged)`);
        } else {
          console.log(`🎙️  ${tag} [1/5] Synthesizing voiceover (${voice}, ${rate})`);
          await synthesize();
        }

        let voiceQA = await this.qa.checkVoiceover(audioPath, narration);
        if (!voiceQA.qa.passed) {
          console.warn(`⚠️  ${tag} Voiceover QA failed, re-synthesizing once: ${this.failedChecks(voiceQA.qa)}`);
          await synthesize();
          voiceQA = await this.qa.checkVoiceover(audioPath, narration);
          if (!voiceQA.qa.passed) throw new Error(`Voiceover QA failed: ${this.failedChecks(voiceQA.qa)}`);
        }
        audioSeconds = voiceQA.probe!.durationSeconds;
        checkpoint.saveState({ stage: 'AUDIO_SYNTHESIZED', audioPath, audioDurationSeconds: audioSeconds, audioScriptHash: audioHash });
        beat();

        // 2. Short clips: stretch scenes proportionally over the single voiceover.
        scenes = syncScenesToAudio(job.visualData.scenes, audioSeconds, fps);
        console.log(`⏱️  ${tag} [2/5] Synced ${scenes.length} scenes to ${audioSeconds.toFixed(1)}s of narration`);
      }

      // 3. Remotion render — reused only if the synced storyboard is identical.
      const rawVideoPath = path.resolve(OUTPUT_DIR, `${classId}_raw.mp4`);
      // Burn captions disabled by default for clean presentation; enabled only if BURN_CAPTIONS=1
      const burnCaptions = process.env.BURN_CAPTIONS === '1';
      const renderHash = hashOf({ scenes, narration, burnCaptions, layout: 'design-v16-white-paper-notepad-sync-iθ-gap' }); // bump when the renderer's look changes (v10: stages only with scene data, ruled cream notebook, Bloch fits its card; v9: larger matrices, monospace code cards, check question clear of its note; v7: new monochrome QN watermark + female educator avatar + clean picture; v8: fonts bundled locally, no Google Fonts)
      if (checkpoint.loadState()?.renderHash === renderHash && fs.existsSync(rawVideoPath)) {
        console.log(`⚡ ${tag} [3/5] Reusing raw render (storyboard unchanged)`);
      } else {
        console.log(`🖥️  ${tag} [3/5] Rendering ${width}x${height}@${fps} with Remotion (${burnCaptions ? 'burned captions' : 'clean picture, captions as a subtitle track'})`);
        await invokeTool(remotionRenderTool, { outputFileName: path.basename(rawVideoPath), scenes, narrationScript: narration, burnCaptions, voiceLevels: voiceLevels(audioPath, fps) });
      }
      checkpoint.saveState({ stage: 'REMOTION_RENDERED', rawVideoPath, renderHash });
      beat();

      // 4. Master: mux voiceover onto the render.
      console.log(`🎚️  ${tag} [4/5] Mastering audio + video`);
      const masterRes = await invokeTool(ffmpegProcessTool, {
        action: 'merge_audio',
        videoPath: rawVideoPath,
        audioPath,
        outputFileName: `${classId}_master_lecture.mp4`,
        audioVolume: 0.95,
        sfx: (() => {
          const ev: Array<{ t: number; kind: 'tick' | 'whoosh' }> = [];
          let t0 = 0;
          for (const sc of scenes as any[]) {
            if (t0 > 0) ev.push({ t: Math.max(0, t0 - 0.15), kind: 'whoosh' });
            if (sc.holdStartSeconds !== undefined && sc.holdSeconds) ev.push({ t: t0 + sc.holdStartSeconds + sc.holdSeconds, kind: 'tick' });
            t0 += sc.durationInSeconds;
          }
          return ev;
        })(),
      });
      const masterPath: string = masterRes.outputPath;
      // Captions are delivered as separate files (not burned in); chapters follow the lecture sections.
      const captionFiles = writeCaptionFiles(OUTPUT_DIR, classId, scenes as any);
      const chaptersFile = writeChapters(OUTPUT_DIR, classId, scenes as any);
      if (!burnCaptions) embedSubtitleTrack(masterPath, captionFiles.srt); // not both: a player would show the text twice
      console.log(`📝 ${tag} Captions ${path.basename(captionFiles.srt)}, ${path.basename(captionFiles.vtt)}; chapters ${path.basename(chaptersFile)}`);
      beat();

      // 5. Media QA, then publish to the library.
      const masterQA = await this.qa.checkMaster(masterPath, { audioDurationSeconds: audioSeconds, width, height });
      masterQA.qa.checks.forEach((c) => console.log(`   ${c.passed ? '✅' : '❌'} ${c.name}: ${c.detail}`));
      if (!masterQA.qa.passed) throw new Error(`Master QA failed: ${this.failedChecks(masterQA.qa)}`);

      // Vision review of real frames. Advisory when the model is unavailable; blocking when it is confident.
      const videoReview = process.env.VIDEO_JUDGE === 'off' ? null : await new VideoJudge().judge(masterPath, scenes);
      const visualFail = !!videoReview && !videoReview.error && videoReview.score < 60 && videoReview.confidence >= 0.6;
      if (videoReview?.error) console.warn(`   👁️  Video judge unavailable: ${videoReview.error.slice(0, 100)}`);
      else if (videoReview) {
        console.log(`   👁️  Video judge ${videoReview.score}/100 (conf ${videoReview.confidence})${visualFail ? ' → needs review' : ''}`);
        videoReview.issues.slice(0, 4).forEach((i) => console.log(`      • ${i}`));
      }

      const episodeJsonPath = path.join(EPISODES_DIR, `${classId}_episode.json`);
      const episode = {
        courseId: 'quantum_computing_course_2026',
        classId,
        title: job.classTitle,
        moduleId: job.moduleId,
        moduleTitle: job.moduleTitle,
        level: job.level,
        chapterTitle: job.chapterTitle,
        subchapterTitle: job.subchapterTitle,
        videoPath: masterPath,
        rawVideoPath,
        durationSeconds: masterQA.probe!.durationSeconds,
        resolution: `${width}x${height}`,
        fps,
        voiceover: { provider: providerUsed, voice, rate, audioPath, durationSeconds: audioSeconds },
        confidenceScore: job.confidenceScore,
        qualityScore: job.qualityScore,
        review: job.review,
        mediaQA: masterQA.qa,
        videoReview,
        renderedByWorker: this.workerId,
        completedAt: new Date().toISOString(),
        scenes,
        narrationScript: narration,
      };
      writeJsonAtomic(episodeJsonPath, episode);

      const entry = this.library.register({
        classId,
        moduleId: job.moduleId,
        moduleTitle: job.moduleTitle,
        level: job.level,
        classTitle: job.classTitle,
        chapterTitle: job.chapterTitle,
        subchapterTitle: job.subchapterTitle,
        status: job.review?.accepted === false || visualFail ? 'needs_review' : 'published',
        source: 'agentic',
        video: {
          masterPath,
          rawPath: rawVideoPath,
          durationSeconds: masterQA.probe!.durationSeconds,
          sizeMB: Math.round((masterQA.probe!.sizeBytes / 1048576) * 100) / 100,
          resolution: `${width}x${height}`,
        },
        audio: { path: audioPath, voice, provider: providerUsed, durationSeconds: audioSeconds },
        quality: {
          qualityScore: job.qualityScore ?? job.confidenceScore,
          confidence: job.confidenceScore / 100,
          agreement: job.review?.agreement,
          judges: job.review?.judges,
          mediaQA: masterQA.qa,
          videoReview: videoReview ?? undefined,
        },
        episodeJsonPath,
        renderedBy: this.workerId,
      });

      checkpoint.saveState({ stage: 'MASTERED_COMPLETE', finalMasterVideoPath: masterPath, episodeJsonPath });
      this.queue.completeJob(job.jobId, { voiceoverAudio: audioPath, rawVideo: rawVideoPath, masterVideo: masterPath, episodeJson: episodeJsonPath });
      console.log(`📚 ${tag} Published to library (rev ${entry.revision}, status ${entry.status})`);
      return true;
    } catch (err: any) {
      console.error(`💥 ${tag} ${err?.message || err}`);
      this.queue.failJob(job.jobId, err?.message || String(err));
      return false;
    }
  }

  private failedChecks(qa: { checks: Array<{ name: string; passed: boolean; detail: string }> }) {
    return qa.checks.filter((c) => !c.passed).map((c) => `${c.name} (${c.detail})`).join('; ');
  }
}

/** Adds the .srt as a switchable English subtitle track (like YouTube CC) to the master, without re-encoding. */
export function embedSubtitleTrack(masterPath: string, srtPath: string): void {
  const tmp = masterPath.replace(/\.mp4$/, '.subs.tmp.mp4');
  const r = spawnSync(ffmpegInstaller.path, ['-hide_banner', '-loglevel', 'error', '-y', '-i', masterPath, '-i', srtPath,
    '-map', '0:v', '-map', '0:a', '-map', '1:0', '-c:v', 'copy', '-c:a', 'copy', '-c:s', 'mov_text',
    '-metadata:s:s:0', 'language=eng', '-metadata:s:s:0', 'title=English', '-movflags', '+faststart', tmp], { windowsHide: true });
  if (r.status !== 0 || !fs.existsSync(tmp)) {
    console.warn(`⚠️ Subtitle track not embedded: ${String(r.stderr || '').trim()}`);
    return;
  }
  fs.renameSync(tmp, masterPath);
}
