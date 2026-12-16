/**
 * Preview MP4 of chosen scenes from a published lecture, using the real pipeline pieces: the episode's timed
 * scenes (sentence cues, thinking holds), the same DynamicVideo composition with burned captions, and the real
 * voiceover cut to each scene. Nothing is synthesised and no LLM is called.
 *
 *   npx tsx scripts/preview_clip.ts B1_02 6,7,20,24,32 [out.mp4]
 *
 * The finished master also mixes small UI sound effects; previews carry the narration only.
 */
import fs from 'fs';
import os from 'os';
import path from 'path';
import { spawnSync } from 'child_process';
import { bundle } from '@remotion/bundler';
import { renderMedia, selectComposition } from '@remotion/renderer';
import ffmpegInstaller from '@ffmpeg-installer/ffmpeg';
import { voiceLevels } from '../src/utils/voiceLevels';

const ff = ffmpegInstaller.path;
const run = (args: string[], cwd?: string) => {
  const r = spawnSync(ff, ['-v', 'error', '-y', ...args], { encoding: 'utf8', cwd });
  if (r.status !== 0) throw new Error(`ffmpeg failed: ${r.stderr}`);
};

async function main() {
  const [classId, list, outArg] = process.argv.slice(2);
  if (!classId || !list) throw new Error('Usage: npx tsx scripts/preview_clip.ts <classId> <scene numbers, e.g. 6,7,20> [out.mp4]');
  const ep = JSON.parse(fs.readFileSync(path.resolve('lectures_workspace/episodes', `${classId}_episode.json`), 'utf8'));
  const scenes = ep.scenes as Array<{ durationInSeconds: number; type: string; heading?: string }>;
  const audio: string = ep.voiceover?.audioPath;
  if (!audio || !fs.existsSync(audio)) throw new Error(`Voiceover not found: ${audio}`);
  const out = path.resolve(outArg || `output/${classId}_preview.mp4`);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  const picks = list.split(',').map(Number).filter((n) => n >= 1 && n <= scenes.length);

  const inputProps = { scenes, narrationScript: ep.narrationScript || '', burnCaptions: true, voiceLevels: voiceLevels(audio, 30) };
  const serveUrl = await bundle({ entryPoint: path.resolve('src/remotion/index.ts') });
  const composition = await selectComposition({ serveUrl, id: 'DynamicVideo', inputProps });
  const fps = composition.fps;

  // Scene start frames exactly as DynamicVideo lays them out.
  const starts: number[] = [];
  let acc = 0;
  for (const s of scenes) {
    starts.push(acc);
    acc += Math.max(1, Math.round((Number(s.durationInSeconds) || 4) * fps));
  }

  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), `${classId}_preview_`));
  const parts: string[] = [];
  for (const n of picks) {
    const from = starts[n - 1];
    const to = (n < scenes.length ? starts[n] : acc) - 1;
    const silent = path.join(tmp, `s${n}_v.mp4`);
    const part = path.join(tmp, `s${n}.mp4`);
    console.log(`scene ${n} (${scenes[n - 1].type}: ${scenes[n - 1].heading ?? ''}) frames ${from}-${to}`);
    await renderMedia({ composition, serveUrl, codec: 'h264', inputProps, outputLocation: silent, frameRange: [from, to], concurrency: Number(process.env.RENDER_CONCURRENCY) || 4 });
    // The scene's own stretch of the real voiceover.
    run(['-i', silent, '-ss', (from / fps).toFixed(3), '-t', ((to - from + 1) / fps).toFixed(3), '-i', audio, '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-shortest', part]);
    parts.push(part);
  }
  const listFile = path.join(tmp, 'list.txt');
  // Plain names: concat resolves them next to the list file (Windows drive paths are not read as absolute).
  fs.writeFileSync(listFile, parts.map((p) => `file '${path.basename(p)}'`).join('\n'));
  // Run inside the temp folder: concat then only sees plain names (short Windows paths like ASUSF1~1 break it).
  run(['-f', 'concat', '-safe', '0', '-i', path.basename(listFile), '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', out], tmp);
  console.log(out);
}
main().catch((e) => { console.error(e); process.exit(1); });
