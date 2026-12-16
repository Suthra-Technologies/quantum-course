import fs from 'fs';
import { ffmpeg } from '../utils/ffmpegHelper.js';

export interface MediaProbe {
  durationSeconds: number;
  hasVideo: boolean;
  hasAudio: boolean;
  width?: number;
  height?: number;
  sizeBytes: number;
}

export interface QACheck {
  name: string;
  passed: boolean;
  detail: string;
}

export interface QAReport {
  passed: boolean;
  score: number;
  checks: QACheck[];
}

/** Returns null when the file is missing or ffprobe cannot read it (no guessed durations). */
export function probeMedia(filePath: string): Promise<MediaProbe | null> {
  if (!fs.existsSync(filePath)) return Promise.resolve(null);
  return new Promise((resolve) => {
    ffmpeg.ffprobe(filePath, (err, meta) => {
      if (err || !meta?.format) return resolve(null);
      const video = meta.streams.find((s) => s.codec_type === 'video');
      const audio = meta.streams.find((s) => s.codec_type === 'audio');
      resolve({
        durationSeconds: Number(meta.format.duration) || 0,
        hasVideo: !!video,
        hasAudio: !!audio,
        width: video?.width,
        height: video?.height,
        sizeBytes: fs.statSync(filePath).size,
      });
    });
  });
}

function report(checks: QACheck[]): QAReport {
  const passed = checks.every((c) => c.passed);
  const score = Math.round((checks.filter((c) => c.passed).length / Math.max(1, checks.length)) * 100);
  return { passed, score, checks };
}

export class MediaQA {
  /** Speech rate bounds in words/second; outside these the audio is truncated or garbled. */
  constructor(private readonly minWps = 0.8, private readonly maxWps = 4.5) {}

  public async checkVoiceover(audioPath: string, narration: string): Promise<{ qa: QAReport; probe: MediaProbe | null }> {
    const probe = await probeMedia(audioPath);
    const words = narration.split(/\s+/).filter(Boolean).length;
    const checks: QACheck[] = [];

    checks.push({ name: 'audio_readable', passed: !!probe?.hasAudio, detail: probe ? 'ffprobe ok' : 'unreadable or missing' });
    if (probe) {
      const wps = words / Math.max(0.1, probe.durationSeconds);
      checks.push({
        name: 'speech_rate',
        passed: wps >= this.minWps && wps <= this.maxWps,
        detail: `${words} words in ${probe.durationSeconds.toFixed(1)}s = ${wps.toFixed(2)} words/s (allowed ${this.minWps}-${this.maxWps})`,
      });
    }
    return { qa: report(checks), probe };
  }

  public async checkMaster(
    masterPath: string,
    expected: { audioDurationSeconds: number; width: number; height: number }
  ): Promise<{ qa: QAReport; probe: MediaProbe | null }> {
    const probe = await probeMedia(masterPath);
    const checks: QACheck[] = [];

    checks.push({ name: 'file_readable', passed: !!probe, detail: probe ? `${(probe.sizeBytes / 1048576).toFixed(2)} MB` : 'unreadable or missing' });
    if (probe) {
      checks.push({ name: 'has_video_stream', passed: probe.hasVideo, detail: String(probe.hasVideo) });
      checks.push({ name: 'has_audio_stream', passed: probe.hasAudio, detail: String(probe.hasAudio) });
      checks.push({
        name: 'resolution',
        passed: probe.width === expected.width && probe.height === expected.height,
        detail: `${probe.width}x${probe.height} (expected ${expected.width}x${expected.height})`,
      });
      // Narration must not be cut off: the master has to cover the whole voiceover.
      const gap = probe.durationSeconds - expected.audioDurationSeconds;
      checks.push({
        name: 'av_duration_sync',
        passed: gap >= -0.35 && gap <= 2,
        detail: `master ${probe.durationSeconds.toFixed(2)}s vs voiceover ${expected.audioDurationSeconds.toFixed(2)}s`,
      });
      checks.push({ name: 'min_size', passed: probe.sizeBytes > 100 * 1024, detail: `${probe.sizeBytes} bytes` });
    }
    return { qa: report(checks), probe };
  }
}
