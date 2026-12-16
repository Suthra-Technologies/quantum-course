import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { getTheme } from '../styles/theme';

export interface KineticCaptionsBarProps {
  narrationScript?: string;
  theme?: string;
  /** Per-scene narration windows; when present, captions follow each scene's own speech. */
  windows?: Array<{ from: number; duration: number; text: string }>;
  /** Height of the reserved caption band at the bottom of the frame (scenes never draw into it). */
  bandHeight?: number;
  /** Room kept free on the left and right (the presenter circle sits bottom-left). */
  sideInset?: number;
}

export const KineticCaptionsBar: React.FC<KineticCaptionsBarProps> = ({
  narrationScript = '',
  theme: themeName = 'tech-dark',
  windows = [],
  bandHeight = 112,
  sideInset = 40,
}) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const theme = getTheme(themeName);

  // Pick the text and time window: the current scene's narration, or the whole script.
  const win = windows.find((w) => frame >= w.from && frame < w.from + w.duration);
  const text = windows.length ? win?.text ?? '' : narrationScript;
  const winFrom = windows.length ? win?.from ?? 0 : 0;
  const winDuration = windows.length ? win?.duration ?? 1 : durationInFrames;
  if (!text || text.trim().length === 0) {
    return null;
  }

  // Show the spoken sentence whole (cues are one sentence each); only long text is split into
  // even phrases, so a caption never ends mid-thought on two or three words.
  const words = text.trim().split(/\s+/);
  const wordsPerChunk = words.length <= 22 ? words.length : Math.ceil(words.length / Math.ceil(words.length / 16));
  const chunks: string[] = [];

  for (let i = 0; i < words.length; i += wordsPerChunk) {
    chunks.push(words.slice(i, i + wordsPerChunk).join(' '));
  }

  if (chunks.length === 0) return null;

  const framesPerChunk = winDuration / chunks.length;
  const currentChunkIndex = Math.min(
    chunks.length - 1,
    Math.floor((frame - winFrom) / framesPerChunk)
  );

  const chunkStartFrame = winFrom + currentChunkIndex * framesPerChunk;
  const frameIntoChunk = frame - chunkStartFrame;

  // Spring entrance for each new phrase chunk
  const chunkSpring = spring({
    frame: frameIntoChunk,
    fps,
    config: { damping: 15, mass: 0.5 },
  });

  const opacity = interpolate(chunkSpring, [0, 1], [0.4, 1]);
  const translateY = interpolate(chunkSpring, [0, 1], [8, 0]);
  const scale = interpolate(chunkSpring, [0, 1], [0.97, 1]);

  const currentText = chunks[currentChunkIndex] || '';
  // Long sentences get a wider box and a slightly smaller font so a caption never exceeds two lines
  // (two lines fit the reserved band above the progress bar; three would not).
  const long = currentText.length > 96;

  return (
    <div
      style={{
        position: 'absolute',
        bottom: '6px',
        height: `${bandHeight - 6}px`,
        left: 0,
        right: 0,
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        zIndex: 50,
        pointerEvents: 'none',
        padding: `0 ${sideInset}px`,
      }}
    >
      <div
        style={{
          background: 'rgba(8, 12, 24, 0.94)',
          backdropFilter: 'blur(20px)',
          border: `1.5px solid ${theme.accentColor || '#38BDF8'}66`,
          borderRadius: '14px',
          padding: '8px 26px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '12px',
          boxShadow: `0 8px 24px rgba(0, 0, 0, 0.7), 0 0 20px ${theme.accentColor || '#38BDF8'}22, inset 0 1px 0 rgba(255, 255, 255, 0.15)`,
          opacity,
          transform: `translateY(${translateY}px) scale(${scale})`,
          maxWidth: long ? `${1920 - 2 * sideInset}px` : `${Math.min(1400, 1920 - 2 * sideInset)}px`,
        }}
      >
        {/* Dynamic Spoken Text */}
        <div
          style={{
            fontSize: long ? '26px' : '28px',
            fontWeight: 600,
            fontFamily: theme.headingFontFamily || "'Poppins', 'Futura', 'Jost', -apple-system, sans-serif",
            color: '#F8FAFC',
            letterSpacing: '0.2px',
            textShadow: '0 2px 10px rgba(0,0,0,0.9)',
            lineHeight: 1.3,
            textAlign: 'center',
          }}
        >
          {currentText}
        </div>
      </div>
    </div>
  );
};
