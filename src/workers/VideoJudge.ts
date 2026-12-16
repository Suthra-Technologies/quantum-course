import fs from 'fs';
import os from 'os';
import path from 'path';
import { spawn } from 'child_process';
import { BaseAgent } from '../agentic/BaseAgent.js';
import { ffmpegInstaller } from '../utils/ffmpegHelper.js';
import type { RenderJob } from '../engine/jobQueue.js';

type Scene = RenderJob['visualData']['scenes'][number];

export interface VideoJudgeResult {
  score: number;
  confidence: number;
  rubric: Record<string, number>;
  issues: string[];
  framesJudged: number;
  error?: string;
}

/**
 * Per-frame yes/no defect checks. Small vision models observe reliably but score leniently,
 * so the model only answers questions and the score is computed here.
 */
const CHECKS = [
  { key: 'unreadable', penalty: 30, q: 'Is any important text/formula too small, blurry, cut off or overlapping to read at 1080p (e.g. a whole document page shrunk into a box)?' },
  { key: 'mostlyEmpty', penalty: 20, q: 'Does the content fill less than about half of the frame, leaving large empty areas?' },
  { key: 'generic', penalty: 25, q: 'Is the frame only a few generic labels with no specific numbers, states, equations, circuits or charts?' },
  { key: 'decorative', penalty: 25, q: 'Is a logo or decorative picture presented as if it were a teaching diagram?' },
  { key: 'mismatch', penalty: 25, q: 'Does the frame fail to show what the narration line is talking about?' },
] as const;

type FrameAnswer = { frame: number; note?: string } & Partial<Record<(typeof CHECKS)[number]['key'], boolean>>;

const SYSTEM = `
You inspect sample frames from a rendered lecture video for a quantum computing course. Each frame comes with the narration spoken
at that moment. Look carefully and answer each question with true or false for EVERY frame. Be literal and honest:
answering true for a real defect is what we need.

QUESTIONS:
${CHECKS.map((c) => `- ${c.key}: ${c.q}`).join('\n')}

Return ONLY JSON:
{ "frames": [ { "frame": 1, ${CHECKS.map((c) => `"${c.key}": true|false`).join(', ')}, "note": "what you see, one sentence" } ], "confidence": <0-1> }
`.trim();

function grabFrame(video: string, atSeconds: number, out: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const p = spawn(
      ffmpegInstaller.path,
      ['-y', '-loglevel', 'error', '-ss', atSeconds.toFixed(2), '-i', video, '-frames:v', '1', '-vf', 'scale=768:-1', out],
      { windowsHide: true }
    );
    p.on('close', (code) => (code === 0 && fs.existsSync(out) ? resolve() : reject(new Error(`frame grab failed at ${atSeconds}s`))));
    p.on('error', reject);
  });
}

/** Post-render review of real frames by a multimodal model (VISION_MODEL). */
export class VideoJudge extends BaseAgent {
  constructor(private readonly maxFrames = 6) {
    super('VideoJudge', { role: 'vision', temperature: 0.1, maxTokens: 3000 });
  }

  public async judge(videoPath: string, scenes: Scene[]): Promise<VideoJudgeResult> {
    // Sample evenly across the lecture, late in each scene so animations have revealed content.
    let t = 0;
    const timeline = scenes.map((s) => {
      const at = t + s.durationInSeconds * 0.75;
      t += s.durationInSeconds;
      return { at, scene: s };
    });
    // Title and outro cards are sparse by design; judge the teaching scenes.
    const teaching = timeline.filter((x) => x.scene.type !== 'title' && x.scene.type !== 'outro');
    const pool = teaching.length ? teaching : timeline;
    const step = Math.max(1, Math.floor(pool.length / this.maxFrames));
    const picks = pool.filter((_, i) => i % step === 0).slice(0, this.maxFrames);

    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lecture-frames-'));
    try {
      const images: string[] = [];
      for (let i = 0; i < picks.length; i++) {
        const file = path.join(dir, `f${i + 1}.png`);
        await grabFrame(videoPath, picks[i].at, file);
        images.push(`data:image/png;base64,${fs.readFileSync(file).toString('base64')}`);
      }
      const prompt =
        `Frames in order (${picks.length}):\n` +
        picks.map((p, i) => `frame ${i + 1} [${p.scene.type}] narration: "${String(p.scene.narration || '').slice(0, 220)}"`).join('\n');

      const reply = await this.invokeJson<{ frames?: FrameAnswer[]; confidence?: number }>(SYSTEM, prompt, images);
      const frames = (reply.frames || []).slice(0, picks.length);
      if (frames.length === 0) throw new Error('vision model returned no frame answers');

      // Score per frame = 100 - penalties; the lecture score is the mean, so one bad frame pulls it down.
      const counts: Record<string, number> = {};
      const issues: string[] = [];
      const frameScores = frames.map((f, i) => {
        let score = 100;
        for (const c of CHECKS) {
          if (f[c.key] === true) {
            score -= c.penalty;
            counts[c.key] = (counts[c.key] || 0) + 1;
            issues.push(`frame ${f.frame ?? i + 1}: ${c.key}${f.note ? ` — ${f.note}` : ''}`);
          }
        }
        return Math.max(0, score);
      });
      let confidence = Number(reply.confidence);
      if (!Number.isFinite(confidence)) confidence = 0.5;
      if (confidence > 1) confidence /= 100;
      // Fewer answered frames than sampled → less certain.
      confidence *= frames.length / picks.length;
      return {
        score: Math.round(frameScores.reduce((a, b) => a + b, 0) / frameScores.length),
        confidence: Math.round(Math.min(1, Math.max(0, confidence)) * 100) / 100,
        rubric: counts,
        issues,
        framesJudged: frames.length,
      };
    } catch (err: any) {
      return { score: 0, confidence: 0, rubric: {}, issues: [], framesJudged: 0, error: String(err?.message || err).slice(0, 200) };
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  }
}
