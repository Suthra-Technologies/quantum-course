import React, { useMemo } from 'react';
import { Easing, interpolate, useCurrentFrame } from 'remotion';
import { PRESENTER_FACE_FRAMES, PRESENTER_PHOTO } from '../brand/presenter';
import { alpha, COLOR } from '../styles/designSystem';

/** Diameter of the presenter circle and its gap from the frame edge (px at 1920×1080). */
export const PRESENTER_D = 168;
export const PRESENTER_MARGIN = { left: 26, bottom: 12, top: 110 };
/** Horizontal room the captions leave free on each side so they never run under the circle. */
export const PRESENTER_CAPTION_INSET = PRESENTER_MARGIN.left + PRESENTER_D + 34;

/**
 * The presenter's portrait in a circle with audio-reactive lip movement.
 * The lips articulate in sync with voice loudness and syllables, while the ring glows with loudness.
 */
export const Presenter: React.FC<{
  levels?: number[];
  photo?: string;
  badge?: string | null;
  position?: 'top-left' | 'bottom-left';
}> = ({ levels = [], photo, badge = 'Faculty • Quantum Nova Labs', position = 'top-left' }) => {
  const frame = useCurrentFrame();
  // light smoothing over ±2 frames so the ring follows syllables without flicker
  let sum = 0;
  let cnt = 0;
  for (let k = -2; k <= 2; k++) {
    const v = levels[frame + k];
    if (v !== undefined) {
      sum += v;
      cnt++;
    }
  }
  const level = cnt ? sum / cnt : 0;
  const intro = interpolate(frame, [6, 26], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic) });
  const breathe = 1.05 + 0.01 * Math.sin(frame / 70);
  const R = PRESENTER_D / 2;
  const box = PRESENTER_D + 60; // room for the waves
  const c = box / 2;

  // Audio-reactive lip movement (visemes 0..3)
  const lipPhoto = useMemo(() => {
    if (photo) return photo;
    if (level < 0.035) return PRESENTER_FACE_FRAMES[0];
    const syl = Math.sin(frame * 1.6) * 0.5 + 0.5;
    const act = level * (0.35 + 0.65 * syl);
    if (act > 0.28) return PRESENTER_FACE_FRAMES[3];
    if (act > 0.12) return PRESENTER_FACE_FRAMES[2];
    return PRESENTER_FACE_FRAMES[1];
  }, [level, frame, photo]);

  const posStyle: React.CSSProperties =
    position === 'top-left'
      ? { left: PRESENTER_MARGIN.left - 20, top: PRESENTER_MARGIN.top }
      : { left: PRESENTER_MARGIN.left - 30, bottom: PRESENTER_MARGIN.bottom - 30 };

  return (
    <div
      style={{
        position: 'absolute',
        ...posStyle,
        width: box,
        height: box,
        zIndex: 65,
        pointerEvents: 'none',
        opacity: intro,
        transform: `scale(${0.85 + 0.15 * intro})`,
        transformOrigin: 'center center',
      }}
    >
      <svg width={box} height={box} style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
        <defs>
          <linearGradient id="presenter-ring" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={COLOR.cyan} />
            <stop offset="100%" stopColor={COLOR.violet} />
          </linearGradient>
        </defs>
        {/* voice waves */}
        <circle cx={c} cy={c} r={R + 8 + 18 * level} fill="none" stroke={COLOR.cyan} strokeWidth={2} opacity={0.45 * level} />
        <circle cx={c} cy={c} r={R + 4 + 9 * level} fill="none" stroke={COLOR.violet} strokeWidth={2} opacity={0.55 * level} />
      </svg>
      <div
        style={{
          position: 'absolute',
          left: c - R,
          top: c - R,
          width: PRESENTER_D,
          height: PRESENTER_D,
          borderRadius: '50%',
          overflow: 'hidden',
          background: COLOR.card,
          boxShadow: `0 10px 30px rgba(0,0,0,0.55), 0 0 ${10 + 26 * level}px ${alpha(COLOR.cyan, 0.25 + 0.35 * level)}`,
        }}
      >
        <img src={lipPhoto} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', transform: `scale(${breathe + 0.012 * level})` }} />
      </div>
      <svg width={box} height={box} style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
        <circle cx={c} cy={c} r={R} fill="none" stroke="url(#presenter-ring)" strokeWidth={3 + 3 * level} />
      </svg>
      {/* Executive Instructor Title Badge */}
      {badge && <div
        style={{
          position: 'absolute',
          left: c - 85,
          top: c + R - 14,
          width: 170,
          padding: '4px 8px',
          borderRadius: 12,
          background: 'rgba(7, 17, 31, 0.94)',
          border: `1.5px solid ${alpha(COLOR.cyan, 0.65)}`,
          boxShadow: `0 8px 20px rgba(0,0,0,0.7), 0 0 14px ${alpha(COLOR.cyan, 0.3)}`,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          textAlign: 'center',
          backdropFilter: 'blur(8px)',
        }}
      >
        <span style={{ fontSize: 13, fontWeight: 800, color: '#F8FAFC', letterSpacing: 0.6, fontFamily: 'Helvetica Neue, Jost, sans-serif' }}>
          {badge}
        </span>
      </div>}
    </div>
  );
};
