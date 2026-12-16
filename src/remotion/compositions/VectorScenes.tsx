import React from 'react';
import { MathText } from './VisualScenes';
import { Arrow, arcPath, clamp01, K, MATH_FONT, MotionShell, Plane, SVG_H, SVG_W, useStageClock } from './MotionKit';
import { COLOR, TYPE } from '../styles/designSystem';

/**
 * Real-valued vectors drawn in the plane: arrows (optionally head-to-tail), right-angle and angle
 * marks, projections of one vector onto another and the unit circle. Everything is staged by the
 * narration: an item with `stage: j` appears when sentence j begins. Only vectors with real entries
 * can be drawn; complex entries stay in the equation scenes.
 */
export interface VArrow {
  label: string;
  x: number;
  y: number;
  from?: [number, number];
  color?: 'vec' | 'real' | 'imag' | 'conj' | 'accent';
  stage: number;
  /** stage at which the arrow disappears again */
  hideAt?: number;
  dashed?: boolean;
  /** label offset in pixels */
  dx?: number;
  dy?: number;
  thin?: boolean;
}
export interface VMark {
  kind: 'rightAngle' | 'angle' | 'projection' | 'unitCircle' | 'rotatingAxes';
  a?: string; // arrow label (angle: first, projection: the vector being projected)
  b?: string; // arrow label (angle: second, projection: the vector projected onto)
  stage: number;
  hideAt?: number;
  label?: string;
  /** rotatingAxes: how far (degrees) the second set of axes turns, and the names of its two axes */
  angle?: number;
  names?: [string, string];
}

type Props = {
  heading: string;
  subheading?: string;
  durationInFrames: number;
  arrows: VArrow[];
  marks?: VMark[];
  lines: string[];
  lineStages?: number[];
  xName?: string;
  yName?: string;
  theme?: string;
};

const COL: Record<string, string> = { vec: K.vec, real: K.real, imag: K.imag, conj: K.conj, accent: K.accent };

export const VectorPlaneScene: React.FC<Props> = (props) => {
  const arrows = props.arrows;
  const marks = props.marks || [];
  const maxStage = Math.max(0, ...arrows.map((a) => a.stage), ...marks.map((m) => m.stage), ...(props.lineStages || props.lines.map((_, i) => i)));
  const { ease, at, frame } = useStageClock(maxStage + 1, props.durationInFrames);
  const cx = 540;
  const cy = 340;
  const ex = Math.max(1, ...arrows.flatMap((a) => [Math.abs(a.x + (a.from?.[0] ?? 0)), Math.abs(a.from?.[0] ?? 0)])) + 0.5;
  const ey = Math.max(1, ...arrows.flatMap((a) => [Math.abs(a.y + (a.from?.[1] ?? 0)), Math.abs(a.from?.[1] ?? 0)])) + 0.5;
  const scale = Math.min(250, 500 / ex, 285 / ey);
  const sx = (x: number) => cx + x * scale;
  const sy = (y: number) => cy - y * scale;
  const axes = ease(2, 22);

  const shown = (stage: number, hideAt?: number) => {
    const p = ease(at(stage), 26);
    const gone = hideAt !== undefined ? ease(at(hideAt), 14) : 0;
    return p * (1 - gone);
  };
  const byLabel = (l?: string) => arrows.find((a) => a.label === l);
  const unit = (a: VArrow) => {
    const n = Math.hypot(a.x, a.y) || 1;
    return [a.x / n, a.y / n];
  };

  return (
    <MotionShell heading={props.heading} subheading={props.subheading} renderMath={(s) => <MathText text={s} />}>
      <svg width={SVG_W} height={SVG_H} viewBox={`0 0 ${SVG_W} ${SVG_H}`} style={{ flex: `0 0 ${SVG_W}px`, overflow: 'visible' }}>
        <Plane cx={cx} cy={cy} scale={scale} xe={500 / scale} ye={290 / scale} axes={axes} ticks={false} xName={props.xName ?? ''} yName={props.yName ?? ''} />

        {/* marks that sit under the arrows */}
        {marks.map((m, i) => {
          const p = shown(m.stage, m.hideAt);
          if (p <= 0.01) return null;
          if (m.kind === 'unitCircle') {
            return <circle key={i} cx={cx} cy={cy} r={scale} fill="none" stroke={K.imag} strokeWidth={4} strokeDasharray="12 10" opacity={0.85 * p} />;
          }
          if (m.kind === 'rotatingAxes') {
            // a second pair of axes turns from 0 to `angle` degrees: same arrow, new description
            const turn = (m.angle ?? 45) * ease(at(m.stage), 70);
            const r = (turn * Math.PI) / 180;
            const L = 1.5; // stays inside the plane
            const ends = [[Math.cos(r), Math.sin(r)], [-Math.sin(r), Math.cos(r)]];
            return (
              <g key={i} opacity={p}>
                {ends.map(([ux, uy], k) => (
                  <g key={k}>
                    <line x1={sx(-ux * L)} y1={sy(-uy * L)} x2={sx(ux * L)} y2={sy(uy * L)} stroke={COLOR.violet} strokeWidth={4} strokeDasharray="14 10" />
                    <text x={sx(ux * 1.42)} y={sy(uy * 1.42) + (k === 0 ? 44 : -14)} fill={COLOR.violet} fontSize={30} fontWeight={800} textAnchor="middle" style={{ paintOrder: 'stroke', stroke: 'rgba(8,10,30,0.85)', strokeWidth: 6, fontFamily: MATH_FONT }}>{m.names?.[k] ?? ''}</text>
                  </g>
                ))}
                {m.label && <text x={cx + 20} y={cy + 150} fill={COLOR.violet} fontSize={30} fontWeight={800} style={{ paintOrder: 'stroke', stroke: 'rgba(8,10,30,0.85)', strokeWidth: 6 }}>{m.label} {Math.round(turn)}°</text>}
              </g>
            );
          }
          if (m.kind === 'projection') {
            const v = byLabel(m.a);
            const w = byLabel(m.b);
            if (!v || !w) return null;
            const [ux, uy] = unit(w);
            const d = v.x * ux + v.y * uy;
            const fx = d * ux;
            const fy = d * uy;
            return (
              <g key={i} opacity={p}>
                <line x1={sx(v.x)} y1={sy(v.y)} x2={sx(fx)} y2={sy(fy)} stroke={K.accent} strokeWidth={3} strokeDasharray="8 8" />
                <line x1={cx} y1={cy} x2={sx(fx)} y2={sy(fy)} stroke={K.accent} strokeWidth={13} strokeLinecap="round" opacity={0.85} />
                <circle cx={sx(fx)} cy={sy(fy)} r={9} fill={K.accent} />
                {m.label && <text x={sx(fx) + (Math.abs(ux) > Math.abs(uy) ? 0 : 26)} y={sy(fy) + (Math.abs(ux) > Math.abs(uy) ? 52 : 8)} fill={K.accent} fontSize={28} fontWeight={800} textAnchor={Math.abs(ux) > Math.abs(uy) ? 'middle' : 'start'} style={{ paintOrder: 'stroke', stroke: 'rgba(8,10,30,0.85)', strokeWidth: 6 }}>{m.label}</text>}
              </g>
            );
          }
          return null;
        })}

        {arrows.map((a, i) => {
          const p = shown(a.stage, a.hideAt);
          if (p <= 0.01) return null;
          const col = COL[a.color || 'vec'];
          const t0 = at(a.stage);
          const fx = a.from?.[0] ?? 0;
          const fy = a.from?.[1] ?? 0;
          const placed = Math.abs(fx) + Math.abs(fy) > 1e-9;
          // Head-to-tail: a vector that starts at another vector's tip is first drawn from the origin
          // (where it "lives"), then slides into place; a faint copy marks where it came from.
          const slide = placed && !a.dashed ? ease(t0 + 24, 30) : 1;
          const ox = fx * slide;
          const oy = fy * slide;
          // Scaling: a vector parallel to an earlier one (same direction, from the origin) grows or shrinks out of it.
          const parent = !placed && !a.dashed
            ? arrows.find((b) => b !== a && b.stage < a.stage && !b.from && Math.abs(b.x * a.y - b.y * a.x) < 1e-6 * (1 + Math.hypot(b.x, b.y)) && b.x * a.x + b.y * a.y > 0 && Math.abs(Math.hypot(b.x, b.y) - Math.hypot(a.x, a.y)) > 1e-6)
            : undefined;
          const grow = parent ? ease(t0 + 6, 36) : 1;
          const vx = parent ? parent.x + (a.x - parent.x) * grow : a.x;
          const vy = parent ? parent.y + (a.y - parent.y) * grow : a.y;
          const tx = ox + vx;
          const ty = oy + vy;
          const drawP = parent ? 1 : placed ? ease(t0, 20) : p;
          const op = Math.min(1, p * 1.5); // p already fades out at hideAt
          return (
            <g key={i} opacity={op}>
              {placed && !a.dashed && slide > 0.02 && ease(t0 + 84, 30) < 0.99 && (
                <line x1={sx(0)} y1={sy(0)} x2={sx(a.x)} y2={sy(a.y)} stroke={col} strokeWidth={3} strokeDasharray="6 9" opacity={0.35 * slide * (1 - ease(t0 + 84, 30))} /> // fades once the vector is in place
              )}
              {a.dashed ? (
                <line x1={sx(fx)} y1={sy(fy)} x2={sx(fx + a.x * p)} y2={sy(fy + a.y * p)} stroke={col} strokeWidth={5} strokeDasharray="10 9" strokeLinecap="round" />
              ) : (
                <Arrow x0={sx(ox)} y0={sy(oy)} x1={sx(tx)} y1={sy(ty)} p={drawP} color={col} width={a.thin ? 5 : 9} head={a.thin ? 20 : 26} />
              )}
              <text
                x={sx(tx) + (a.dx ?? (a.x >= 0 ? 22 : -22))}
                y={sy(ty) + (a.dy ?? (a.y >= 0 ? -16 : 34))}
                fill={col}
                fontSize={30}
                fontWeight={800}
                textAnchor={(a.dx ?? (a.x >= 0 ? 1 : -1)) >= 0 ? 'start' : 'end'}
                opacity={parent ? clamp01((grow - 0.7) / 0.3) : placed ? clamp01((slide - 0.6) / 0.4) : clamp01((p - 0.6) / 0.4)}
                style={{ paintOrder: 'stroke', stroke: 'rgba(8,10,30,0.85)', strokeWidth: 6, strokeLinejoin: 'round', fontFamily: MATH_FONT }}
              >
                {a.label}
              </text>
            </g>
          );
        })}

        {/* marks drawn over the arrows */}
        {marks.map((m, i) => {
          const p = shown(m.stage, m.hideAt);
          if (p <= 0.01) return null;
          const A = byLabel(m.a);
          const B = byLabel(m.b);
          if (m.kind === 'rightAngle' && A && B) {
            const [ax, ay] = unit(A);
            const [bx, by] = unit(B);
            const s = 38;
            const pts = [[0, 0], [ax * s, -ay * s], [(ax + bx) * s, -(ay + by) * s], [bx * s, -by * s]].map(([x, y]) => `${cx + x},${cy + y}`).join(' ');
            // Label placement: along the bisector, but never on an axis line. When the bisector runs along
            // an axis (e.g. |+⟩ and |−⟩ around the x-axis) the label moves beside the axis, clear of the arrows.
            const bxs = ax + bx;
            const bys = ay + by;
            const bl = Math.hypot(bxs, bys) || 1;
            const [ux, uy] = [bxs / bl, bys / bl];
            const onX = Math.abs(uy) < 0.3;
            const onY = Math.abs(ux) < 0.3;
            const lx = onX ? cx + Math.sign(ux) * 150 : onY ? cx + 24 : cx + ux * 100;
            const ly = onX ? cy + 54 : onY ? cy - Math.sign(uy) * 150 : cy - uy * 100 + 10;
            const anchor = onX ? (ux > 0 ? 'start' : 'end') : onY ? 'start' : ux >= 0 ? 'start' : 'end';
            return (
              <g key={i} opacity={p}>
                <polygon points={pts} fill="rgba(253,224,71,0.25)" stroke={K.accent} strokeWidth={4} />
                {m.label && <text x={lx} y={ly} fill={K.accent} fontSize={TYPE.label + 2} fontWeight={800} textAnchor={anchor} style={{ paintOrder: 'stroke', stroke: 'rgba(8,10,30,0.9)', strokeWidth: 7, fontFamily: MATH_FONT }}>{m.label}</text>}
              </g>
            );
          }
          if (m.kind === 'angle' && A && B) {
            const a0 = (Math.atan2(A.y, A.x) * 180) / Math.PI;
            const a1 = (Math.atan2(B.y, B.x) * 180) / Math.PI;
            const am = ((a0 + a1) / 2) * (Math.PI / 180);
            return (
              <g key={i} opacity={p}>
                <path d={arcPath(cx, cy, 80, a0, a1)} fill="none" stroke={K.accent} strokeWidth={6} strokeLinecap="round" />
                {m.label && <text x={cx + Math.cos(am) * 128} y={cy - Math.sin(am) * 128 + 8} fill={K.accent} fontSize={30} fontWeight={800} textAnchor="middle" style={{ paintOrder: 'stroke', stroke: 'rgba(8,10,30,0.85)', strokeWidth: 6 }}>{m.label}</text>}
              </g>
            );
          }
          return null;
        })}
        <circle cx={cx} cy={cy} r={7} fill={K.text} />
      </svg>

      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 22, minWidth: 0 }}>
        {props.lines.map((l, i) => {
          const st = props.lineStages?.[i] ?? i;
          const p = ease(at(st), 22);
          const active = frame >= at(st) && (i === props.lines.length - 1 || frame < at(props.lineStages?.[i + 1] ?? i + 1));
          return (
            <div key={i} style={{ opacity: p * (active ? 1 : 0.72), transform: `translateX(${(1 - p) * 26}px)`, fontFamily: MATH_FONT, fontSize: l.length > 34 ? 32 : 40, color: active ? K.text : K.muted, borderLeft: `5px solid ${active ? K.accent : 'rgba(255,255,255,0.25)'}`, paddingLeft: 18, lineHeight: 1.25 }}>
              <MathText text={l} />
            </div>
          );
        })}
      </div>
    </MotionShell>
  );
};

/* ───────────────────── a matrix acting on vectors (real 2×2) ───────────────────── */

export interface MStep {
  /** real 2×2 matrix [[a, b], [c, d]] applied to the current vector */
  matrix: [[number, number], [number, number]];
  /** what the vector is called after this step */
  label: string;
  stage: number;
  /** extra frames to wait after the stage begins (two steps in one sentence) */
  delay?: number;
}
export interface MTrack {
  start: [number, number];
  label: string;
  color?: 'vec' | 'real' | 'imag' | 'conj' | 'accent';
  /** the vector appears when this stage begins (default: from the start) */
  showFrom?: number;
  steps: MStep[];
}

type MProps = {
  heading: string;
  subheading?: string;
  durationInFrames: number;
  tracks: MTrack[];
  unitCircle?: boolean;
  lines: string[];
  lineStages?: number[];
  theme?: string;
};

/** The vector slides to M·v at the moment the narration reaches that step; earlier positions stay as faded dots. */
export const MatrixPlaneScene: React.FC<MProps> = (props) => {
  const lineStages = props.lineStages || props.lines.map((_, i) => i);
  const maxStage = Math.max(0, ...lineStages, ...props.tracks.flatMap((t) => t.steps.map((s) => s.stage)));
  const { ease, at, frame } = useStageClock(maxStage + 1, props.durationInFrames);
  const cx = 540;
  const cy = 340;
  const apply = (m: MStep['matrix'], v: [number, number]): [number, number] => [m[0][0] * v[0] + m[0][1] * v[1], m[1][0] * v[0] + m[1][1] * v[1]];

  // positions of every track through its steps
  const paths = props.tracks.map((t) => {
    const pts: Array<[number, number]> = [t.start];
    t.steps.forEach((s) => pts.push(apply(s.matrix, pts[pts.length - 1])));
    return pts;
  });
  const all = paths.flat();
  const ex = Math.max(1, ...all.map((p) => Math.abs(p[0]))) + 0.5;
  const ey = Math.max(1, ...all.map((p) => Math.abs(p[1]))) + 0.5;
  const scale = Math.min(250, 500 / ex, 285 / ey);
  const sx = (x: number) => cx + x * scale;
  const sy = (y: number) => cy - y * scale;
  const axes = ease(2, 22);
  const halo = { paintOrder: 'stroke' as const, stroke: 'rgba(8,10,30,0.85)', strokeWidth: 6, strokeLinejoin: 'round' as const, fontFamily: MATH_FONT };

  return (
    <MotionShell heading={props.heading} subheading={props.subheading} renderMath={(s) => <MathText text={s} />}>
      <svg width={SVG_W} height={SVG_H} viewBox={`0 0 ${SVG_W} ${SVG_H}`} style={{ flex: `0 0 ${SVG_W}px`, overflow: 'visible' }}>
        <Plane cx={cx} cy={cy} scale={scale} xe={500 / scale} ye={290 / scale} axes={axes} ticks={false} xName="" yName="" />
        {props.unitCircle && <circle cx={cx} cy={cy} r={scale} fill="none" stroke={K.imag} strokeWidth={4} strokeDasharray="12 10" opacity={0.85 * axes} />}
        {props.tracks.map((t, ti) => {
          const col = COL[t.color || (['vec', 'real', 'imag', 'conj'] as const)[ti % 4]];
          const pts = paths[ti];
          // current state index and slide progress
          let cur: [number, number] = pts[0];
          let label = t.label;
          let done = 0;
          t.steps.forEach((s, k) => {
            const f0 = at(s.stage) + (s.delay ?? 0);
            if (frame >= f0) {
              const p = ease(f0, 38);
              cur = [pts[k][0] + (pts[k + 1][0] - pts[k][0]) * p, pts[k][1] + (pts[k + 1][1] - pts[k][1]) * p];
              if (p > 0.85) label = s.label;
              done = k + 1;
            }
          });
          const moved = done > 0;
          if (t.showFrom !== undefined && frame < at(t.showFrom)) return null;
          return (
            <g key={ti}>
              {/* earlier positions */}
              {pts.slice(0, done).map((q, k) => (
                <g key={k} opacity={0.55}>
                  <line x1={cx} y1={cy} x2={sx(q[0])} y2={sy(q[1])} stroke={col} strokeWidth={4} strokeDasharray="8 8" />
                  <circle cx={sx(q[0])} cy={sy(q[1])} r={8} fill={col} />
                </g>
              ))}
              <Arrow x0={cx} y0={cy} x1={sx(cur[0])} y1={sy(cur[1])} color={col} width={9} />
              <circle cx={sx(cur[0])} cy={sy(cur[1])} r={13} fill={K.text} stroke={col} strokeWidth={6} />
              <text
                x={sx(cur[0]) + (cur[0] >= -0.05 ? 26 : -26)}
                y={sy(cur[1]) + (cur[1] >= 0 ? -20 : 40) + (moved ? 0 : ti * 0)}
                fill={col}
                fontSize={30}
                fontWeight={800}
                textAnchor={cur[0] >= -0.05 ? 'start' : 'end'}
                style={halo}
              >
                {label}
              </text>
            </g>
          );
        })}
        <circle cx={cx} cy={cy} r={7} fill={K.text} />
      </svg>

      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 22, minWidth: 0 }}>
        {props.lines.map((l, i) => {
          const st = lineStages[i];
          const p = ease(at(st), 22);
          const active = frame >= at(st) && (i === props.lines.length - 1 || frame < at(lineStages[i + 1]));
          return (
            <div key={i} style={{ opacity: p * (active ? 1 : 0.72), transform: `translateX(${(1 - p) * 26}px)`, fontFamily: MATH_FONT, fontSize: l.length > 34 ? 32 : 40, color: active ? K.text : K.muted, borderLeft: `5px solid ${active ? K.accent : 'rgba(255,255,255,0.25)'}`, paddingLeft: 18, lineHeight: 1.25 }}>
              <MathText text={l} />
            </div>
          );
        })}
      </div>
    </MotionShell>
  );
};
