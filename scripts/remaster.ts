// Re-mux audio onto an existing raw render (no re-render): npx tsx scripts/remaster.ts B1_01 [B1_02 ...]
import fs from 'fs';
import path from 'path';
import { ffmpegProcessTool } from '../src/tools/ffmpegTool.js';
import { OUTPUT_DIR, ROOT_DIR } from '../src/utils/paths.js';

for (const id of process.argv.slice(2)) {
  const ep = JSON.parse(fs.readFileSync(path.join(ROOT_DIR, 'lectures_workspace/episodes', `${id}_episode.json`), 'utf8'));
  const sfx: Array<{ t: number; kind: 'tick' | 'whoosh' }> = [];
  let t0 = 0;
  for (const sc of ep.scenes) {
    if (t0 > 0) sfx.push({ t: Math.max(0, t0 - 0.15), kind: 'whoosh' });
    if (sc.holdStartSeconds !== undefined && sc.holdSeconds) sfx.push({ t: t0 + sc.holdStartSeconds + sc.holdSeconds, kind: 'tick' });
    t0 += sc.durationInSeconds;
  }
  const res: any = await (ffmpegProcessTool as any).invoke({
    action: 'merge_audio', videoPath: path.join(OUTPUT_DIR, `${id}_raw.mp4`),
    audioPath: path.join(ROOT_DIR, 'assets', `${id}_voiceover.mp3`), outputFileName: `${id}_master_lecture.mp4`, audioVolume: 0.95, sfx,
  });
  console.log(id, 'whooshes/ticks:', sfx.length, typeof res === 'string' ? res.slice(0, 120) : res);
}
