/**
 * 30-second test of the notepad lesson: the opening of B1_01 written by hand on a notebook page while the
 * CEO's cloned voice (tools/voice/ceo/test_voice.wav + .cues.json from tools/voice/speak.py) explains it.
 * No LLM, no paid service.   npx tsx scripts/notepad_test.ts [out.mp4]
 */
import fs from 'fs';
import path from 'path';
import { spawnSync } from 'child_process';
import { bundle } from '@remotion/bundler';
import { renderMedia, selectComposition } from '@remotion/renderer';
import ffmpegInstaller from '@ffmpeg-installer/ffmpeg';
import { voiceLevels } from '../src/utils/voiceLevels';
import type { NoteItem, Cue } from '../src/remotion/compositions/Notepad';

const AUDIO = path.resolve('tools/voice/ceo/test_voice.wav');
const cues: Cue[] = JSON.parse(fs.readFileSync(AUDIO.replace(/\.wav$/, '.cues.json'), 'utf8')).map((c: Cue) => ({ ...c, text: c.text.replace(/^﻿/, '') }));

const r = 70; // angle arc radius on the plane sketch
const arc = [0, 15, 30, 43].map((d) => [990 + r * Math.cos((d * Math.PI) / 180), 580 - r * Math.sin((d * Math.PI) / 180)]);
const items: NoteItem[] = [
  { cue: 0, kind: 'title', text: 'Quantum Computing' },
  { cue: 1, kind: 'text', text: 'from scratch  →  real quantum programs' },
  { cue: 2, kind: 'text', text: 'Foundations Bridge = the maths of amplitudes' },
  { cue: 3, kind: 'text', text: 'real number: a point on a line', ink: 'black' },
  {
    cue: 3, delay: 2.4, kind: 'sketch', ink: 'black',
    strokes: [
      { x1: 480, y1: 430, x2: 760, y2: 430, arrow: true },
      { x1: 480, y1: 430, x2: 200, y2: 430, arrow: true },
      ...[260, 370, 480, 590, 700].map((x) => ({ x1: x, y1: 418, x2: x, y2: 442 })),
    ],
    labels: [{ x: 196, y: 492, text: '← back', size: 38 }, { x: 600, y: 492, text: 'forward →', size: 38 }, { x: 470, y: 400, text: '0', size: 34 }],
  },
  { cue: 4, kind: 'text', text: 'amplitude: size + direction', ink: 'green', row: 7 },
  {
    cue: 4, delay: 2.0, kind: 'sketch', ink: 'green',
    strokes: [
      { x1: 870, y1: 580, x2: 1230, y2: 580, arrow: true },
      { x1: 990, y1: 760, x2: 990, y2: 330, arrow: true },
      { x1: 990, y1: 580, x2: 1160, y2: 420, arrow: true },
      ...arc.slice(1).map((p, i) => ({ x1: arc[i][0], y1: arc[i][1], x2: p[0], y2: p[1] })),
    ],
    labels: [{ x: 1238, y: 592, text: 'Re', size: 36 }, { x: 1004, y: 340, text: 'Im', size: 36 }, { x: 1010, y: 470, text: 'size', size: 36 }, { x: 1070, y: 562, text: 'θ', size: 38 }, { x: 900, y: 820, text: '2-D plane', size: 40 }],
  },
  { cue: 5, kind: 'text', text: 'a road  vs  an open canvas', ink: 'red', row: 9 },
];

async function main() {
  const out = path.resolve(process.argv[2] || 'output/notepad_review/B1_01_notepad_test.mp4');
  fs.mkdirSync(path.dirname(out), { recursive: true });
  const durationInSeconds = cues[cues.length - 1].end + 1.2;
  const inputProps = { items, cues, voiceLevels: voiceLevels(AUDIO, 30), burnCaptions: true, durationInSeconds };
  const serveUrl = await bundle({ entryPoint: path.resolve('src/remotion/index.ts') });
  const composition = await selectComposition({ serveUrl, id: 'NotepadLesson', inputProps });
  const silent = out.replace(/\.mp4$/, '_silent.mp4');
  const only = process.env.STILLS; // e.g. STILLS=3,9,16 → just PNG frames at those seconds
  if (only) {
    const { renderStill } = await import('@remotion/renderer');
    for (const s of only.split(',').map(Number)) {
      await renderStill({ composition, serveUrl, inputProps, frame: Math.round(s * 30), output: out.replace(/\.mp4$/, `_t${s}.png`) });
    }
    return;
  }
  await renderMedia({ composition, serveUrl, codec: 'h264', inputProps, outputLocation: silent, concurrency: 4 });
  const ff = spawnSync(ffmpegInstaller.path, ['-v', 'error', '-y', '-i', silent, '-i', AUDIO, '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', out], { encoding: 'utf8' });
  if (ff.status !== 0) throw new Error(ff.stderr);
  fs.unlinkSync(silent);
  console.log(out);
}
main().catch((e) => { console.error(e); process.exit(1); });
