import dotenv from 'dotenv';

// Read .env here too: prompt constants that depend on pace are built at import time,
// before the CLI's own dotenv.config() statement runs.
dotenv.config();

export type Pace = 'slow' | 'medium' | 'fast' | 'brisk';

export interface PaceSettings {
  pace: Pace;
  /** Edge TTS prosody rate. */
  rate: string;
  /** Measured spoken words per minute at this rate, including sentence pauses (used for script length). */
  wpm: number;
  /** Silence inserted after each sentence inside a scene. */
  sentencePauseMs: number;
  /** Silence after each scene's narration before the next scene starts. */
  sceneGapSeconds: number;
}

/** Calibrated with en-US-ChristopherNeural (see CLAUDE.md). */
export const PACES: Record<Pace, PaceSettings> = {
  // wpm values measured on real narration (225 words) including the sentence pauses.
  // Gaps between ordinary lines 0.4-0.8 s; longer silences are added only after new definitions and pause-and-think questions (SceneVoiceover).
  slow: { pace: 'slow', rate: '-6%', wpm: 125, sentencePauseMs: 260, sceneGapSeconds: 0.45 },
  medium: { pace: 'medium', rate: '+0%', wpm: 140, sentencePauseMs: 220, sceneGapSeconds: 0.4 },
  // brisk: base rate, 0.45 s between sentences - used to fit the 480 s class length.
  brisk: { pace: 'brisk', rate: '+10%', wpm: 158, sentencePauseMs: 450, sceneGapSeconds: 0.45 },
  fast: { pace: 'fast', rate: '+0%', wpm: 146, sentencePauseMs: 0, sceneGapSeconds: 0.45 },
};

/** LECTURE_PACE in .env, or --pace=slow|medium|fast on the command line. Default: slow (chosen for this course). */
export function currentPace(): PaceSettings {
  const flag = process.argv.find((a) => a.startsWith('--pace='))?.split('=')[1];
  const value = (flag || process.env.LECTURE_PACE || 'slow').trim().toLowerCase() as Pace;
  return PACES[value] ?? PACES.slow;
}
