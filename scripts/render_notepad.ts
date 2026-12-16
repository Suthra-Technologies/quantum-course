/**
 * Notepad lecture in the presenter's voice: every scene of a published lecture is handwritten on a notebook
 * page (scripts/notepad/sceneNotes.ts) while the cloned voice (tools/voice/speak.py → <class>_ceo.wav +
 * .cues.json) explains it. Free and local: no LLM, no paid service.
 *
 *   npx tsx scripts/render_notepad.ts B1_01                 → output/B1_01_notepad_ceo.mp4
 *   STILLS=6:0.5,6:0.97 npx tsx scripts/render_notepad.ts B1_01   → PNGs of scene 6 at 50% and 97% (no video)
 *   STILLS=all npx tsx scripts/render_notepad.ts B1_01      → the end of every page (layout check)
 */
import fs from 'fs';
import path from 'path';
import { spawnSync } from 'child_process';
import { bundle } from '@remotion/bundler';
import { renderMedia, renderStill, selectComposition } from '@remotion/renderer';
import ffmpegInstaller from '@ffmpeg-installer/ffmpeg';
import { voiceLevels } from '../src/utils/voiceLevels';
import { sceneNotes, SceneCue } from './notepad/sceneNotes';

async function main() {
  const classId = process.argv[2];
  if (!classId) throw new Error('Usage: npx tsx scripts/render_notepad.ts <classId>');
  // scenes: the class's notepad storyboard (scripts/beginner_notepad.ts, built from course_content) or its rendered episode
  const storyboard = path.resolve('lectures_workspace/notepad', `${classId}_scenes.json`);
  const ep = JSON.parse(fs.readFileSync(fs.existsSync(storyboard) ? storyboard : path.resolve('lectures_workspace/episodes', `${classId}_episode.json`), 'utf8'));
  // NOTEPAD_PRESENTER=woman: female Edge voice (scripts/edge_voice.ts), generated portrait, no captions, watermark logo
  const who = process.env.NOTEPAD_PRESENTER || 'woman';
  const woman = who === 'woman';
  const photoFile = path.resolve('assets/brand', `presenter_${who}.jpg`);
  const presenterPhoto = fs.existsSync(photoFile) ? `data:image/jpeg;base64,${fs.readFileSync(photoFile).toString('base64')}` : undefined;
  const burnCaptions = process.env.CAPTIONS ? process.env.CAPTIONS !== '0' : false;
  let audio = path.resolve('tools/voice', who, `${classId}_${who}.wav`);
  let cues: SceneCue[];
  if (process.env.NOTEPAD_VOICE === 'estimate') {
    // layout check before voicing (stills only): sentence timings estimated at 2.4 words/s
    const sent = JSON.parse(fs.readFileSync(path.resolve('tools/voice/ceo', `${classId}_sentences.json`), 'utf8'));
    let t = 0;
    cues = sent.map((s: { text: string; pause: number; scene: number }) => {
      const d = Math.max(1.2, s.text.split(/\s+/).length / 2.4);
      const c = { text: s.text, start: t, end: t + d, scene: s.scene, pause: s.pause };
      t += d + s.pause;
      return c;
    });
  } else if (process.env.NOTEPAD_VOICE === 'episode' || !fs.existsSync(audio)) {
    // layout check / fallback: the episode's own voiceover and sentence timings
    console.warn(`using the episode voiceover (${process.env.NOTEPAD_VOICE === 'episode' ? 'NOTEPAD_VOICE=episode' : 'no CEO voice yet'})`);
    audio = ep.voiceover.audioPath;
    cues = [];
    let t = 0;
    ep.scenes.forEach((s: any, i: number) => {
      for (const c of s.cues ?? []) {
        const hold = s.holdSeconds && Math.abs(c.end - (s.holdStartSeconds ?? -9)) < 0.1 ? s.holdSeconds + 0.6 : 0.65;
        cues.push({ text: c.text, start: t + c.start, end: t + c.end, scene: i, pause: hold });
      }
      t += Number(s.durationInSeconds);
    });
  } else {
    cues = JSON.parse(fs.readFileSync(audio.replace(/\.wav$/, '.cues.json'), 'utf8'));
    // the pause after each sentence was recorded in the sentence list
    const sent = JSON.parse(fs.readFileSync(path.resolve('tools/voice/ceo', `${classId}_sentences.json`), 'utf8'));
    cues.forEach((c, i) => (c.pause = sent[i]?.pause));
  }
  const { items, pageHeaders } = sceneNotes(ep.scenes, cues, { warn: (m) => console.warn(m) });
  const last = cues[cues.length - 1];
  const durationInSeconds = last.end + 2;
  const fps = 30;
  const inputProps = { items, cues, pageHeaders, voiceLevels: voiceLevels(audio, fps), burnCaptions, presenterPhoto, watermark: woman, durationInSeconds };
  const serveUrl = await bundle({ entryPoint: path.resolve('src/remotion/index.ts') });
  const composition = await selectComposition({ serveUrl, id: 'NotepadLesson', inputProps });

  const sceneSpan = (n: number) => {
    const mine = cues.filter((c) => c.scene === n - 1);
    const next = cues.find((c) => c.scene > n - 1);
    return [mine[0].start, next ? next.start - 0.7 : durationInSeconds - 0.1]; // before the next sheet starts turning
  };
  const stills = process.env.STILLS;
  if (stills) {
    const dir = path.resolve('output/notepad_review', woman ? `${classId}_woman` : classId);
    fs.mkdirSync(dir, { recursive: true });
    const picks = stills === 'all' ? ep.scenes.map((_: unknown, i: number) => `${i + 1}:1`) : stills.split(',');
    for (const p of picks) {
      const [n, f] = p.split(':').map(Number);
      const [a, b] = sceneSpan(n);
      const frame = Math.min(composition.durationInFrames - 1, Math.round((a + (b - a) * (f ?? 1)) * fps) - 1);
      const out = path.join(dir, `scene${String(n).padStart(2, '0')}_${Math.round((f ?? 1) * 100)}.png`);
      await renderStill({ composition, serveUrl, inputProps, frame, output: out });
      console.log(out);
    }
    return;
  }

  const out = path.resolve('output', `${classId}_notepad_${who}.mp4`);
  const silent = out.replace(/\.mp4$/, '_silent.mp4');
  let lastPct = -1;
  await renderMedia({
    composition, serveUrl, codec: 'h264', inputProps, outputLocation: silent, concurrency: Number(process.env.RENDER_CONCURRENCY) || 6, crf: 20,
    onProgress: ({ progress }) => {
      const pct = Math.floor(progress * 20) * 5;
      if (pct !== lastPct) console.log(`render ${pct}%`), (lastPct = pct);
    },
  });
  const ff = spawnSync(ffmpegInstaller.path, ['-v', 'error', '-y', '-i', silent, '-i', audio, '-map', '0:v', '-map', '1:a', '-c:v', 'copy',
    '-af', 'loudnorm=I=-16:TP=-1.5:LRA=11', '-ar', '48000', '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', out], { encoding: 'utf8' });
  if (ff.status !== 0) throw new Error(ff.stderr);
  fs.unlinkSync(silent);
  const master = path.resolve('output', `${classId}_master_lecture.mp4`);
  fs.copyFileSync(out, master);
  console.log('Saved:', out);
  console.log('Updated master lecture:', master);
}
main().catch((e) => { console.error(e); process.exit(1); });
