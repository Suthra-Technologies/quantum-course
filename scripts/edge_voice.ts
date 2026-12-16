/**
 * Voices a lecture's sentence list (scripts/ceo_voice_prep.ts) with a free Microsoft Edge neural voice,
 * keeping the same pauses (thinking time after questions). Writes the same files as tools/voice/speak.py:
 *   tools/voice/<name>/<class>_<name>.wav + .cues.json
 *   npx tsx scripts/edge_voice.ts B1_01 [voice=en-US-JennyNeural] [name=woman]
 */
import fs from 'fs';
import path from 'path';
import { spawnSync } from 'child_process';
import ffmpegInstaller from '@ffmpeg-installer/ffmpeg';
import { synthesizeSpeech } from '../src/tools/ttsTool';
import { spokenMath } from '../src/tools/spokenMath';
import { currentPace } from '../src/agentic/pace';

const RATE = 24000;
const pcm = (file: string): Buffer => {
  const r = spawnSync(ffmpegInstaller.path, ['-v', 'error', '-i', file, '-ac', '1', '-ar', String(RATE), '-f', 's16le', 'pipe:1'], { maxBuffer: 512 * 1024 * 1024 });
  if (r.status !== 0) throw new Error(`cannot decode ${file}`);
  return r.stdout;
};

async function main() {
  const [classId, voice = 'en-US-JennyNeural', name = 'woman'] = process.argv.slice(2);
  if (!classId) throw new Error('Usage: npx tsx scripts/edge_voice.ts <classId> [voice] [name]');
  const sentences: Array<{ text: string; pause: number; scene: number }> = JSON.parse(fs.readFileSync(path.resolve('tools/voice/ceo', `${classId}_sentences.json`), 'utf8'));
  const dir = path.resolve('tools/voice', name);
  const clips = path.join(dir, `${classId}_clips`);
  fs.mkdirSync(clips, { recursive: true });
  const rate = process.env.VOICE_RATE || '-8%';
  const force = process.env.FORCE_VOICE === '1';
  const bufs: Buffer[] = [];
  const cues: Array<Record<string, unknown>> = [];
  let pos = 0;
  for (let i = 0; i < sentences.length; i++) {
    const s = sentences[i];
    const clip = path.join(clips, `s${String(i).padStart(3, '0')}.mp3`);
    if (force || !fs.existsSync(clip)) await synthesizeSpeech(spokenMath(s.text), clip, 'microsoft-neural', voice, rate, 0); // resumable
    const b = pcm(clip);
    const pause = Buffer.alloc(Math.round(s.pause * RATE) * 2);
    cues.push({ text: s.text, scene: s.scene, start: +(pos / RATE).toFixed(3), end: +((pos + b.length / 2) / RATE).toFixed(3) });
    bufs.push(b, pause);
    pos += (b.length + pause.length) / 2;
    if (i % 20 === 0 || i === sentences.length - 1) console.log(`${classId}: ${i + 1}/${sentences.length}, ${Math.round(pos / RATE)} s`);
  }
  const data = Buffer.concat(bufs);
  const head = Buffer.alloc(44);
  head.write('RIFF', 0); head.writeUInt32LE(36 + data.length, 4); head.write('WAVE', 8); head.write('fmt ', 12);
  head.writeUInt32LE(16, 16); head.writeUInt16LE(1, 20); head.writeUInt16LE(1, 22); head.writeUInt32LE(RATE, 24);
  head.writeUInt32LE(RATE * 2, 28); head.writeUInt16LE(2, 32); head.writeUInt16LE(16, 34); head.write('data', 36); head.writeUInt32LE(data.length, 40);
  const out = path.join(dir, `${classId}_${name}.wav`);
  fs.writeFileSync(out, Buffer.concat([head, data]));
  fs.writeFileSync(out.replace(/\.wav$/, '.cues.json'), JSON.stringify(cues, null, 1));
  console.log('saved', out, `${voice} @ ${rate}`);
}
main().catch((e) => { console.error(e); process.exit(1); });
