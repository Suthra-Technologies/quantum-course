import fs from 'fs';
import path from 'path';
import { spawnSync } from 'child_process';
import { bundle } from '@remotion/bundler';
import { renderMedia, selectComposition } from '@remotion/renderer';
import ffmpegInstaller from '@ffmpeg-installer/ffmpeg';
import { voiceLevels } from '../src/utils/voiceLevels.js';

const ff = ffmpegInstaller.path;
const run = (args: string[], cwd?: string) => {
  const r = spawnSync(ff, ['-v', 'error', '-y', ...args], { encoding: 'utf8', cwd });
  if (r.status !== 0) throw new Error(`ffmpeg failed: ${r.stderr}`);
};

async function renderFullLecture(classId: string) {
  console.log(`\n========================================`);
  console.log(`🎬 Rendering Full Master Lecture for ${classId} (CEO Voice + Digital Notepad)`);
  console.log(`========================================`);

  const ep = JSON.parse(fs.readFileSync(path.resolve('lectures_workspace/episodes', `${classId}_episode.json`), 'utf8'));
  const scenes = ep.scenes;
  const audio = ep.voiceover?.audioPath;
  if (!audio || !fs.existsSync(audio)) throw new Error(`Voiceover not found: ${audio}`);

  const out = path.resolve(`output/${classId}_master_lecture.mp4`);
  const rawOut = path.resolve(`output/${classId}_raw.mp4`);
  fs.mkdirSync(path.dirname(out), { recursive: true });

  const inputProps = {
    scenes,
    narrationScript: ep.narrationScript || '',
    burnCaptions: true,
    voiceLevels: voiceLevels(audio, 30),
  };

  console.log('📦 Bundling Remotion composition...');
  const serveUrl = await bundle({ entryPoint: path.resolve('src/remotion/index.ts') });
  const composition = await selectComposition({ serveUrl, id: 'DynamicVideo', inputProps });

  console.log(`🖥️ Rendering ${composition.durationInFrames} frames (${(composition.durationInFrames / 30).toFixed(1)}s) to ${path.basename(rawOut)}...`);
  await renderMedia({
    composition,
    serveUrl,
    codec: 'h264',
    inputProps,
    outputLocation: rawOut,
    concurrency: Number(process.env.RENDER_CONCURRENCY) || 4,
  });

  console.log(`🎚️ Muxing CEO Sir voiceover + mastering audio...`);
  run([
    '-i', rawOut,
    '-i', audio,
    '-map', '0:v',
    '-map', '1:a',
    '-c:v', 'copy',
    '-c:a', 'aac',
    '-b:a', '192k',
    '-shortest',
    out
  ]);

  const stat = fs.statSync(out);
  console.log(`🎉 Master lecture ${path.basename(out)} complete! Size: ${(stat.size / (1024 * 1024)).toFixed(2)} MB`);
}

async function main() {
  const target = process.argv[2] || 'all';
  if (target === 'B1_01' || target === 'all') await renderFullLecture('B1_01');
  if (target === 'B1_02' || target === 'all') await renderFullLecture('B1_02');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
