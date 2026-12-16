import React, { useContext } from 'react';
import { Easing, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import { CueContext } from './VisualScenes';
import { COLOR, HEADING_FONT, MATH_FONT, SCENE_PADDING, TYPE, UI_FONT } from '../styles/designSystem';

/**
 * Shared pieces for the animated maths scenes (complex plane, unit circle, conjugate, equation builds).
 * Everything is a pure function of the frame number. Timing follows the narration: stage j of a scene
 * starts when sentence j begins (scene.cues from the voiceover step); without cues the stages are
 * spread over the scene so stills and previews still show every stage.
 */
export const K = {
  // Semantic palette, identical in every video (tokens in styles/designSystem.ts): cyan = real part / z,
  // pink = imaginary part / z*, amber = angle / phase / what is being pointed at, green = correct answer.
  text: COLOR.text,
  muted: COLOR.muted,
  real: COLOR.cyan, // cyan: real part
  imag: COLOR.pink, // pink: imaginary part
  vec: COLOR.cyan, // cyan: the number z / a vector
  conj: COLOR.pink, // pink: the conjugate z*
  accent: COLOR.amber, // amber: angle, phase, the item being explained
  axis: COLOR.axis,
  grid: COLOR.grid,
  ok: COLOR.green, // green: the correct answer
};

/** Maths font with lining figures (Georgia's old-style 0 looks like the letter o). */
export { MATH_FONT };

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));

/** Plain-text signed number with a true minus sign. */
export function fmt(x: number, digits = 2): string {
  const v = Math.abs(x) < 0.5 * Math.pow(10, -digits) ? 0 : x;
  return (v < 0 ? '−' : '') + Math.abs(v).toFixed(digits);
}

export function useStageClock(n: number, durationInFrames: number, map?: number[]) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const cues = useContext(CueContext);
  /** Frame at which stage j begins. */
  const at = (j: number) =>
    cues && cues.length ? Math.round(cues[Math.min(map?.[j] ?? j, cues.length - 1)].start * fps) + 3 : Math.round(8 + j * ((durationInFrames * 0.8) / Math.max(1, n)));
  /** Frame in the middle of sentence j. */
  const mid = (j: number) => {
    if (cues && cues.length) {
      const c = cues[Math.min(j, cues.length - 1)];
      return Math.round(((c.start + c.end) / 2) * fps);
    }
    return at(j) + Math.round((durationInFrames * 0.8) / Math.max(1, n) / 2);
  };
  /** 0→1 eased progress of an animation starting at frame f. */
  const ease = (f: number, len = 24) => interpolate(frame, [f, f + len], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic) });
  const prog = (j: number, len = 24) => ease(at(j), len);
  let stage = -1;
  for (let j = 0; j < n; j++) if (frame >= at(j)) stage = j;
  return { frame, fps, at, mid, ease, prog, stage, cues };
}

export const MotionShell: React.FC<{ heading: string; subheading?: string; children: React.ReactNode; renderMath: (s: string) => React.ReactNode }> = ({
  heading,
  subheading,
  children,
  renderMath,
}) => {
  const frame = useCurrentFrame();
  const intro = interpolate(frame, [0, 16], [0, 1], { extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic) });
  return (
    <div style={{ width: '100%', height: '100%', boxSizing: 'border-box', padding: `${SCENE_PADDING.top}px ${SCENE_PADDING.side}px ${SCENE_PADDING.bottom}px`, color: K.text, fontFamily: UI_FONT, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
      <div style={{ opacity: intro, transform: `translateY(${(1 - intro) * 16}px)`, marginBottom: 12 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <div style={{ width: 4, height: 36, borderRadius: 2, background: `linear-gradient(180deg, ${K.real}, ${K.imag})`, boxShadow: `0 0 16px ${K.real}88` }} />
          <div style={{ fontSize: TYPE.title, fontWeight: 800, letterSpacing: -1.2, fontFamily: HEADING_FONT, textShadow: '0 2px 14px rgba(0,0,0,0.6)' }}>{renderMath(heading)}</div>
        </div>
        <div style={{ height: 3, width: 220 * intro, borderRadius: 2, marginTop: 10, marginLeft: 18, background: `linear-gradient(90deg, ${K.real}, ${K.imag}, transparent)` }} />
        {subheading && <div style={{ fontSize: TYPE.support, color: K.muted, marginTop: 10, marginLeft: 18, fontWeight: 500, fontFamily: /[|⟩⟨=√^_]/.test(subheading) ? MATH_FONT : UI_FONT }}>{renderMath(subheading)}</div>}
      </div>
      <div style={{ flex: 1, minHeight: 0, display: 'flex', alignItems: 'center', gap: 40 }}>{children}</div>
    </div>
  );
};

export const SVG_W = 1080;
export const SVG_H = 640;

/** Square-gridded complex plane. `axes` is the 0→1 draw-in progress of the two axes. */
export const Plane: React.FC<{ cx: number; cy: number; scale: number; xe: number; ye: number; axes: number; ticks?: boolean; xName?: string; yName?: string }> = ({ cx, cy, scale, xe, ye, axes, ticks = true, xName = 'Real', yName = 'Imaginary' }) => {
  const sx = (x: number) => cx + x * scale;
  const sy = (y: number) => cy - y * scale;
  const xs = Array.from({ length: 2 * Math.floor(xe) + 1 }, (_, i) => i - Math.floor(xe));
  const ys = Array.from({ length: 2 * Math.floor(ye) + 1 }, (_, i) => i - Math.floor(ye));
  return (
    <g>
      {xs.map((v) => <line key={`x${v}`} x1={sx(v)} x2={sx(v)} y1={sy(-ye)} y2={sy(ye)} stroke={K.grid} strokeWidth={1.5} opacity={axes} />)}
      {ys.map((v) => <line key={`y${v}`} x1={sx(-xe)} x2={sx(xe)} y1={sy(v)} y2={sy(v)} stroke={K.grid} strokeWidth={1.5} opacity={axes} />)}
      <line x1={sx(-xe * axes)} x2={sx(xe * axes)} y1={cy} y2={cy} stroke={K.axis} strokeWidth={3} strokeLinecap="round" />
      <line x1={cx} x2={cx} y1={sy(-ye * axes)} y2={sy(ye * axes)} stroke={K.axis} strokeWidth={3} strokeLinecap="round" />
      <g opacity={clamp01((axes - 0.7) / 0.3)}>
        <text x={sx(xe) - 6} y={cy + 34} fill={K.real} fontSize={28} fontWeight={700} textAnchor="end">{xName}</text>
        <text x={cx + 14} y={sy(ye) + 24} fill={K.imag} fontSize={28} fontWeight={700}>{yName}</text>
        {ticks && xs.filter((v) => v !== 0).map((v) => <text key={`tx${v}`} x={sx(v)} y={cy + 28} fill={K.muted} fontSize={28} textAnchor="middle" opacity={0.8}>{v}</text>)}
        {ticks && ys.filter((v) => v !== 0).map((v) => <text key={`ty${v}`} x={cx - 12} y={sy(v) + 7} fill={K.muted} fontSize={28} textAnchor="end" opacity={0.8}>{v}i</text>)}
      </g>
    </g>
  );
};

/** SVG arc path from angle a0 to a1 (degrees, counter-clockwise positive) at radius r. */
export function arcPath(cx: number, cy: number, r: number, a0: number, a1: number): string {
  const p = (a: number) => [cx + r * Math.cos((a * Math.PI) / 180), cy - r * Math.sin((a * Math.PI) / 180)];
  const [x0, y0] = p(a0);
  const [x1, y1] = p(a1);
  return `M ${x0} ${y0} A ${r} ${r} 0 ${Math.abs(a1 - a0) > 180 ? 1 : 0} ${a1 >= a0 ? 0 : 1} ${x1} ${y1}`;
}

/** An arrow from (x0,y0) to (x1,y1) drawn to fraction p, with its own head (no SVG markers). */
export const Arrow: React.FC<{ x0: number; y0: number; x1: number; y1: number; p?: number; color: string; width?: number; head?: number }> = ({ x0, y0, x1, y1, p = 1, color, width = 8, head = 26 }) => {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  const ex = x0 + dx * p;
  const ey = y0 + dy * p;
  const h = Math.min(head, len * p);
  return (
    <g opacity={p > 0.02 ? 1 : 0}>
      <line x1={x0} y1={y0} x2={ex - ux * h * 0.6} y2={ey - uy * h * 0.6} stroke={color} strokeWidth={width} strokeLinecap="round" />
      <polygon points={`${ex},${ey} ${ex - ux * h - uy * h * 0.42},${ey - uy * h + ux * h * 0.42} ${ex - ux * h + uy * h * 0.42},${ey - uy * h - ux * h * 0.42}`} fill={color} />
    </g>
  );
};
