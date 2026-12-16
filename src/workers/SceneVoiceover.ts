import fs from 'fs';
import path from 'path';
import { spawn } from 'child_process';
import { ASSETS_DIR } from '../utils/paths.js';
import { hashOf } from '../utils/jsonStore.js';
import { ffmpegInstaller } from '../utils/ffmpegHelper.js';
import { SpeechCue, synthesizeWithCues, TTSProvider } from '../tools/ttsTool.js';
import { spokenMath } from '../tools/spokenMath.js';
import { MediaQA, probeMedia } from './MediaQA.js';
import type { RenderJob } from '../engine/jobQueue.js';

type Scene = RenderJob['visualData']['scenes'][number];

/** Silence after a "Pause and think" question, with a visible countdown on screen. */
export const PAUSE_HOLD_SECONDS = 4;
const isPause = (t: string) => t === 'pause_question' || t === 'pause_check';

export interface SceneVoiceResult {
  audioPath: string;
  audioSeconds: number;
  scenes: Scene[];
  providerUsed: TTSProvider;
}

/** True when every content scene carries its own narration (lecture-mode storyboards). */
export function hasSceneNarration(scenes: Scene[]): boolean {
  const spoken = scenes.filter((s) => s.narration && s.narration.trim().length > 0);
  return spoken.length >= Math.max(1, scenes.length - 2);
}

function runFfmpeg(args: string[]): Promise<void> {
  return new Promise((resolve, reject) => {
    const p = spawn(ffmpegInstaller.path, args, { windowsHide: true });
    let err = '';
    p.stderr.on('data', (d) => (err += d.toString()));
    p.on('close', (code) => (code === 0 ? resolve() : reject(new Error(`ffmpeg exited ${code}: ${err.slice(-400)}`))));
    p.on('error', reject);
  });
}

/**
 * Voices each scene separately (cached per narration), sets every scene's duration to its own
 * speech length (+ a short breath, frame-quantized), then concatenates one padded voiceover track.
 * Speech and visuals therefore line up scene by scene instead of being stretched proportionally.
 */
export async function voiceScenes(
  classId: string,
  scenes: Scene[],
  tts: { provider: TTSProvider; voice: string; rate: string; sentencePauseMs?: number },
  fps: number,
  qa = new MediaQA(),
  /** Silence after each scene's speech before the next scene (pace setting). */
  sceneGapSeconds = 0.45,
  /** Optional exact class length: spare time is spread as silence between scenes; too long is an error. */
  targetTotalSeconds?: number
): Promise<SceneVoiceResult> {
  const dir = path.join(ASSETS_DIR, 'scene_audio', classId);
  fs.mkdirSync(dir, { recursive: true });
  let providerUsed: TTSProvider = tts.provider;

  const clips: Array<{ file?: string; seconds: number; cues?: SpeechCue[]; hold?: { start: number; seconds: number } }> = new Array(scenes.length);
  const jobs = scenes.map((scene, i) => async () => {
    const text = String(scene.narration || '').trim();
    const sceneType = String((scene as any).type || '');
    const beat = String((scene as any).beat || '');
    // New concepts are spoken ~8% slower, recaps ~10% faster than the base pace.
    const baseRate = parseInt(tts.rate, 10) || 0;
    const sceneRate = beat === 'define' || beat === 'formal' ? `${baseRate - 8}%` : beat === 'recap' ? `${baseRate + 10}%` : tts.rate;
    if (!text) {
      clips[i] = { seconds: Math.max(3, Number(scene.durationInSeconds) || 3) };
      return;
    }
    const file = path.join(dir, `s${String(i + 1).padStart(3, '0')}_${hashOf({ text, ...tts, rate: sceneRate, hold: isPause(sceneType) ? PAUSE_HOLD_SECONDS : 0, speech: 'spoken-math-v4' })}.mp3`);
    // "Pause and think": voice the question, hold 8 s of silence for the learner, then voice the answer.
    if (isPause(sceneType)) {
      const sentences = text.split(/(?<=[.!?])\s+/).filter(Boolean);
      const qEnd = Math.max(0, sentences.findIndex((s) => s.trim().endsWith('?')));
      if (sentences.length > qEnd + 1) {
        const cueFile = `${file}.cues.json`;
        const questionText = sentences.slice(0, qEnd + 1).join(' ');
        const answerText = sentences.slice(qEnd + 1).join(' ');
        if (!fs.existsSync(file) || !fs.existsSync(cueFile)) {
          const fa = file.replace(/\.mp3$/, '.q.mp3');
          const fb = file.replace(/\.mp3$/, '.a.mp3');
          const va = await synthesizeWithCues(questionText, fa, tts.provider, tts.voice, sceneRate, tts.sentencePauseMs || 0);
          const vb = await synthesizeWithCues(answerText, fb, tts.provider, tts.voice, sceneRate, tts.sentencePauseMs || 0);
          if (va.provider !== tts.provider) providerUsed = va.provider;
          const lenA = (await probeMedia(fa))?.durationSeconds ?? 0;
          await runFfmpeg([
            '-y', '-hide_banner', '-loglevel', 'error', '-i', fa, '-f', 'lavfi', '-t', String(PAUSE_HOLD_SECONDS), '-i', 'anullsrc=r=24000:cl=mono', '-i', fb,
            '-filter_complex',
            '[0:a]aresample=24000,aformat=sample_fmts=fltp:channel_layouts=mono[a];[1:a]aresample=24000,aformat=sample_fmts=fltp:channel_layouts=mono[s];[2:a]aresample=24000,aformat=sample_fmts=fltp:channel_layouts=mono[b];[a][s][b]concat=n=3:v=0:a=1[o]',
            '-map', '[o]', '-c:a', 'libmp3lame', '-b:a', '96k', file,
          ]);
          const offset = lenA + PAUSE_HOLD_SECONDS;
          const cues = [...va.cues, ...vb.cues.map((c) => ({ ...c, start: c.start + offset, end: c.end + offset }))];
          fs.writeFileSync(cueFile, JSON.stringify({ cues, holdStartSeconds: lenA, holdSeconds: PAUSE_HOLD_SECONDS }), 'utf-8');
          [fa, fb].forEach((f) => fs.existsSync(f) && fs.unlinkSync(f));
        }
        const probe = await probeMedia(file);
        if (!probe) throw new Error(`Scene ${scene.id} pause voiceover unreadable`);
        const saved = JSON.parse(fs.readFileSync(cueFile, 'utf-8'));
        clips[i] = { file, seconds: probe.durationSeconds, cues: saved.cues, hold: { start: saved.holdStartSeconds, seconds: saved.holdSeconds } };
        return;
      }
    }
    for (let attempt = 1; attempt <= 2; attempt++) {
      const cueFile = `${file}.cues.json`;
      if (!fs.existsSync(file) || !fs.existsSync(cueFile) || attempt > 1) {
        const voiced = await synthesizeWithCues(text, file, tts.provider, tts.voice, sceneRate, tts.sentencePauseMs || 0);
        if (voiced.provider !== tts.provider) providerUsed = voiced.provider;
        fs.writeFileSync(cueFile, JSON.stringify(voiced.cues), 'utf-8');
      }
      // Words actually spoken (math expanded), so the speech-rate check measures the real speech.
      const { qa: report, probe } = await qa.checkVoiceover(file, spokenMath(text));
      if (report.passed && probe) {
        clips[i] = { file, seconds: probe.durationSeconds, cues: JSON.parse(fs.readFileSync(cueFile, 'utf-8')) };
        return;
      }
      if (attempt === 2) {
        throw new Error(`Scene ${scene.id} voiceover failed QA: ${report.checks.filter((c) => !c.passed).map((c) => c.detail).join('; ')}`);
      }
    }
  });

  // Edge TTS tolerates a few parallel requests.
  for (let i = 0; i < jobs.length; i += 2) await Promise.all(jobs.slice(i, i + 2).map((j) => j()));

  const timed = scenes.map((s, i) => {
    // Short breath between scenes; 1.7 s of silence after a new definition or key formula so it can sink in.
    const beat = String((s as any).beat || '');
    const breath = beat === 'define' || beat === 'formal' ? 1.7 : sceneGapSeconds;
    const frames = Math.max(2 * fps, Math.ceil((clips[i].seconds + (clips[i].file ? breath : 0)) * fps));
    // cues: sentence timings relative to the scene start; Remotion syncs reveals and captions to them.
    return {
      ...s,
      durationInSeconds: frames / fps,
      ...(clips[i].cues ? { cues: clips[i].cues } : {}),
      ...(clips[i].hold ? { holdStartSeconds: clips[i].hold!.start, holdSeconds: clips[i].hold!.seconds } : {}),
    };
  });

  if (targetTotalSeconds) {
    const want = Math.round(targetTotalSeconds * fps);
    const have = timed.reduce((a, s) => a + Math.round(s.durationInSeconds * fps), 0);
    if (have > want) throw new Error(`Class is ${(have / fps).toFixed(2)} s, over the required ${targetTotalSeconds} s: shorten the narration`);
    let extra = want - have;
    // spread the spare frames (silence) evenly over the scenes that have speech
    const idx = timed.map((_, i) => i).filter((i) => clips[i].file);
    for (let k = 0; extra > 0; k++, extra--) {
      const i = idx[k % idx.length];
      timed[i] = { ...timed[i], durationInSeconds: Math.round(timed[i].durationInSeconds * fps + 1) / fps };
    }
  }

  // Concatenate: each clip is padded/trimmed to its scene length so audio and video stay locked.
  const audioPath = path.join(ASSETS_DIR, `${classId}_voiceover.mp3`);
  const args: string[] = ['-y', '-hide_banner', '-loglevel', 'error'];
  const filters: string[] = [];
  timed.forEach((s, i) => {
    const clip = clips[i];
    if (clip.file) args.push('-i', clip.file);
    else args.push('-f', 'lavfi', '-t', String(s.durationInSeconds), '-i', 'anullsrc=r=24000:cl=mono');
    filters.push(
      `[${i}:a]aresample=24000,aformat=sample_fmts=fltp:channel_layouts=mono,apad,atrim=0:${s.durationInSeconds.toFixed(4)},asetpts=N/SR/TB[a${i}]`
    );
  });
  filters.push(`${timed.map((_, i) => `[a${i}]`).join('')}concat=n=${timed.length}:v=0:a=1[out]`);
  const scriptFile = path.join(dir, 'concat_filter.txt');
  fs.writeFileSync(scriptFile, filters.join(';\n'), 'utf-8');
  args.push('-filter_complex_script', scriptFile, '-map', '[out]', '-c:a', 'libmp3lame', '-b:a', '96k', audioPath);
  await runFfmpeg(args);

  const probe = await probeMedia(audioPath);
  if (!probe) throw new Error(`Concatenated voiceover unreadable: ${audioPath}`);
  return { audioPath, audioSeconds: probe.durationSeconds, scenes: timed, providerUsed };
}
