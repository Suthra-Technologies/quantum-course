import { spawnSync } from 'child_process';
import ffmpegInstaller from '@ffmpeg-installer/ffmpeg';

/**
 * Loudness of a voiceover per video frame (0..1), for the presenter ring that pulses with the voice.
 * Decodes the audio to 8 kHz mono PCM with ffmpeg, takes the RMS of each 1/fps window and scales by the
 * 95th percentile so normal speech reaches ~1. Returns [] if the audio cannot be read (ring then stays calm).
 */
export function voiceLevels(audioPath: string, fps: number): number[] {
  const rate = 8000;
  const r = spawnSync(ffmpegInstaller.path, ['-v', 'error', '-i', audioPath, '-ac', '1', '-ar', String(rate), '-f', 's16le', 'pipe:1'], {
    maxBuffer: 1024 * 1024 * 1024,
  });
  if (r.status !== 0 || !r.stdout?.length) return [];
  const buf = r.stdout as Buffer;
  const samples = buf.length / 2;
  const per = rate / fps;
  const out: number[] = [];
  for (let f = 0; f * per < samples; f++) {
    const a = Math.floor(f * per);
    const b = Math.min(samples, Math.floor((f + 1) * per));
    let sum = 0;
    for (let i = a; i < b; i++) {
      const v = buf.readInt16LE(i * 2) / 32768;
      sum += v * v;
    }
    out.push(Math.sqrt(sum / Math.max(1, b - a)));
  }
  const sorted = [...out].sort((x, y) => x - y);
  const ref = sorted[Math.floor(sorted.length * 0.95)] || 1;
  return out.map((v) => Math.round(Math.min(1, v / ref) * 100) / 100);
}
