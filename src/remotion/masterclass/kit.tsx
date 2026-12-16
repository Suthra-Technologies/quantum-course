/**
 * Shared pieces of the MasterClass teaching board: design tokens, timing helpers (sentence-cue driven), maths text
 * with real raised/lowered runs, column vectors with brackets, arrows and a coordinate plane fitted to its data.
 * Everything is SVG, sized by the caller; all motion uses the same easing family.
 */
import React from 'react';
import { Easing, interpolate } from 'remotion';
import { FONT } from '../styles/fonts';
import { prettyMath, MathTspans } from '../compositions/Notepad';

// ── design tokens (MasterClass Design System) ────────────────────────────────────────────────────────────
export const MC = {
  bg: '#071426', // Master primary background (dark navy)
  bg2: '#0B2038', // Secondary deep navy
  panel: '#0D233E', // Card/board surface
  panelEdge: '#1E3E66', // Clean border
  grid: '#132A47', // Subtle studio grid
  gridMajor: '#1B3B63',
  axis: '#6B89B0',
  text: '#F4F7FC', // Master primary text
  muted: '#A8B7CC', // Subtitle / secondary text
  dim: '#657E9E',
  cyan: '#16C7D9', // Master accent cyan (primary highlight)
  blue: '#3B82F6', // Electric blue (second quantity)
  violet: '#9475E8', // Secondary highlight purple (quantum concepts / phase)
  amber: '#FBBF24', // Questions, highlights, warnings
  green: '#19B89A', // Secondary accent teal (verified results, checks, recap)
  pink: '#F472B6',
} as const;
export const TYPE_MC = { title: 54, subtitle: 32, eq: 50, eqLarge: 66, label: 30, note: 27, small: 22 } as const;

// ── timing ─────────────────────────────────────────────────────────────────────────────────────────────────
/** Frame-level timing of one scene: `cue(k)` = frame where sentence k starts (clamped), `holdEnd` after a pause question. */
export interface SceneTime {
  frame: number;
  start: number;
  end: number;
  cues: number[];
  holdEnd?: number;
}
export const cueAt = (t: SceneTime, k: number) => t.cues[Math.max(0, Math.min(t.cues.length - 1, k))] ?? t.start;
const EASE = Easing.bezier(0.33, 0, 0.2, 1);
/** 0→1 eased progress of an animation that starts at frame `at` and lasts `dur` frames. */
export const prog = (t: SceneTime, at: number, dur = 18) => interpolate(t.frame, [at, at + dur], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: EASE });
export const lerp = (a: number, b: number, p: number) => a + (b - a) * p;

// ── text ───────────────────────────────────────────────────────────────────────────────────────────────────
type TextProps = { x: number; y: number; size?: number; color?: string; weight?: number; anchor?: 'start' | 'middle' | 'end'; opacity?: number; math?: boolean; children: string; italic?: boolean; code?: boolean };
/** Text with maths notation: `x^(2)`, `a_k`, `ᵢ`, `ᵀ` become raised/lowered runs; math=true uses the maths font.
 *  code=true: monospace code font, text drawn verbatim (no maths rewriting of `^`, `_`, `*`). */
export const T: React.FC<TextProps> = ({ x, y, size = TYPE_MC.label, color = MC.text, weight = 500, anchor = 'start', opacity = 1, math = false, italic = false, code = false, children }) => (
  <text x={x} y={y} fontSize={size} fill={color} fontWeight={weight} textAnchor={anchor} opacity={opacity} fontStyle={italic ? 'italic' : undefined}
    fontFamily={code ? FONT.code : math ? FONT.math : FONT.ui} style={{ whiteSpace: 'pre' }}>
    {code ? children : <MathTspans text={prettyMath(children)} size={size} />}
  </text>
);
/** The size at which a line of code fits `maxW` in the monospace font (≈ 0.6 em per character). */
export const fitCode = (s: string, size: number, maxW: number) => Math.min(size, maxW / Math.max(1, s.length * 0.6));

/** Rough text width for layout (Jost/maths average advance ≈ 0.52 em). */
export const approxW = (s: string, size: number) => [...prettyMath(s).replace(/[\u0001-\u0004]/g, '')].length * size * 0.52;

let mctx: CanvasRenderingContext2D | null = null;
/** Real text width in the font it is drawn with (raised/lowered runs counted at their smaller size). */
export const measure = (s: string, size: number, math = false, weight = 500): number => {
  if (!mctx && typeof document !== 'undefined') mctx = document.createElement('canvas').getContext('2d');
  if (!mctx) return approxW(s, size);
  const c = mctx;
  return prettyMath(s)
    .split(/(\u0001[^\u0002]*\u0002|\u0003[^\u0004]*\u0004)/)
    .filter(Boolean)
    .reduce((w, run) => {
      const small = run[0] === '\u0001' || run[0] === '\u0003';
      c.font = `${weight} ${small ? size * 0.62 : size}px ${math ? FONT.math : FONT.ui}`;
      return w + c.measureText(small ? run.slice(1, -1) : run).width;
    }, 0);
};
/** The size at which `s` fits into `maxW` (never larger than `size`). */
export const fitSize = (s: string, size: number, maxW: number, math = false, weight = 500) => Math.min(size, (size * maxW) / Math.max(1, measure(s, size, math, weight)));
/** Greedy word wrap by real width. */
export const wrapText = (s: string, size: number, maxW: number, math = false, weight = 500): string[] => {
  const out: string[] = [];
  let cur = '';
  for (const word of s.split(' ')) {
    const next = cur ? `${cur} ${word}` : word;
    if (cur && measure(next, size, math, weight) > maxW) {
      out.push(cur);
      cur = word;
    } else cur = next;
  }
  if (cur) out.push(cur);
  return out;
};

// ── column vector ──────────────────────────────────────────────────────────────────────────────────────────
type ColProps = {
  x: number; // centre
  y: number; // centre
  entries: string[];
  size?: number;
  color?: string;
  entryColors?: string[];
  gap?: number; // row pitch
  width?: number; // inner width
  open?: number; // 0..1 bracket draw
  show?: number[]; // per-entry opacity
  glow?: number; // 0..1 halo
  label?: string;
  labelColor?: string;
};
/** A column vector [e₀; e₁; …] with drawn square brackets. */
export const Column: React.FC<ColProps> = ({ x, y, entries, size = TYPE_MC.eq, color = MC.text, entryColors, gap, width, open = 1, show, glow = 0, label, labelColor = MC.muted }) => {
  const pitch = gap ?? size * 1.25;
  const h = pitch * entries.length + size * 0.25;
  const w = width ?? Math.max(...entries.map((e) => approxW(e, size))) + size * 0.7;
  const top = y - h / 2;
  const lip = size * 0.32;
  const bracket = (side: -1 | 1) => {
    const bx = x + (side * w) / 2;
    const len = h * open;
    return `M${bx - side * lip} ${top} L${bx} ${top} L${bx} ${top + len} ${open >= 1 ? `L${bx - side * lip} ${top + h}` : ''}`;
  };
  return (
    <g>
      {glow > 0 && <rect x={x - w / 2 - 14} y={top - 12} width={w + 28} height={h + 24} rx={16} fill={color} opacity={0.08 * glow} />}
      <path d={bracket(-1)} fill="none" stroke={color} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
      <path d={bracket(1)} fill="none" stroke={color} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
      {entries.map((e, i) => (
        <T key={i} x={x} y={top + size * 0.15 + pitch * (i + 0.5) + size * 0.35} size={size} anchor="middle" math color={entryColors?.[i] ?? color} opacity={show?.[i] ?? 1}>
          {e}
        </T>
      ))}
      {label && (
        <T x={x} y={top + h + size * 0.9} size={TYPE_MC.small} anchor="middle" color={labelColor}>
          {label}
        </T>
      )}
    </g>
  );
};
export const columnHeight = (n: number, size = TYPE_MC.eq, gap?: number) => (gap ?? size * 1.25) * n + size * 0.25;

export const MatrixGrid: React.FC<{
  x: number;
  y: number;
  rows: string[][];
  size?: number;
  color?: string;
  entryColors?: string[][];
  glow?: number;
  label?: string;
  labelColor?: string;
  open?: number;
}> = ({ x, y, rows, size = 36, color = MC.cyan, entryColors, glow = 0, label, labelColor = MC.muted, open = 1 }) => {
  const rowCount = rows.length;
  const colCount = Math.max(...rows.map((r) => r.length));
  const maxCellW = Math.max(0, ...rows.flat().map((v) => measure(String(v), size, true)));
  const colPitch = Math.max(size * 2.2, maxCellW + 34);
  const rowPitch = size * 1.65;
  const w = colCount * colPitch;
  const h = rowCount * rowPitch;
  const top = y - h / 2;
  const left = x - w / 2;
  const bracket = (dir: -1 | 1) => {
    const bx = dir < 0 ? left - 12 : left + w + 12;
    const lip = -14 * dir; // lips point inwards: [ ... ]
    return `M${bx + lip} ${top} L${bx} ${top} L${bx} ${top + h} L${bx + lip} ${top + h}`;
  };
  return (
    <g opacity={open}>
      {glow > 0 && <rect x={left - 18} y={top - 12} width={w + 36} height={h + 24} rx={16} fill={color} opacity={0.08 * glow} />}
      <path d={bracket(-1)} fill="none" stroke={color} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
      <path d={bracket(1)} fill="none" stroke={color} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
      {rows.map((r, ri) =>
        r.map((val, ci) => (
          <T
            key={`${ri}-${ci}`}
            x={left + (ci + 0.5) * colPitch}
            y={top + (ri + 0.5) * rowPitch + size * 0.35}
            size={size}
            anchor="middle"
            math
            color={entryColors?.[ri]?.[ci] ?? color}
          >
            {val}
          </T>
        ))
      )}
      {label && (
        <T x={x} y={top + h + size * 0.85} size={TYPE_MC.small} anchor="middle" color={labelColor}>
          {label}
        </T>
      )}
    </g>
  );
};

// ── arrows and planes ──────────────────────────────────────────────────────────────────────────────────────
export const Arrow: React.FC<{ x1: number; y1: number; x2: number; y2: number; color: string; width?: number; p?: number; opacity?: number; dash?: boolean; head?: number }> = ({ x1, y1, x2, y2, color, width = 5, p = 1, opacity = 1, dash = false, head = 18 }) => {
  if (p <= 0) return null;
  const ex = x1 + (x2 - x1) * p;
  const ey = y1 + (y2 - y1) * p;
  const a = Math.atan2(ey - y1, ex - x1);
  const len = Math.hypot(ex - x1, ey - y1);
  const hd = Math.min(head, len * 0.45);
  const hx = ex - Math.cos(a) * hd * 0.6;
  const hy = ey - Math.sin(a) * hd * 0.6;
  return (
    <g opacity={opacity}>
      <line x1={x1} y1={y1} x2={hx} y2={hy} stroke={color} strokeWidth={width} strokeLinecap="round" strokeDasharray={dash ? '12 10' : undefined} />
      <path d={`M${ex} ${ey} L${ex - Math.cos(a - 0.42) * hd} ${ey - Math.sin(a - 0.42) * hd} L${ex - Math.cos(a + 0.42) * hd} ${ey - Math.sin(a + 0.42) * hd} Z`} fill={color} />
    </g>
  );
};

export interface Plane {
  P: (x: number, y: number) => [number, number];
  k: number; // px per unit
  ox: number;
  oy: number;
  x0: number;
  x1: number;
  y0: number;
  y1: number;
}
/** A plane with equal x/y scale that fits the data (and the origin) into the box with padding. */
export const fitPlane = (xs: number[], ys: number[], box: { x: number; y: number; w: number; h: number }, pad = 0.28): Plane => {
  let x0 = Math.min(0, ...xs), x1 = Math.max(0, ...xs), y0 = Math.min(0, ...ys), y1 = Math.max(0, ...ys);
  const sx = x1 - x0 || 1, sy = y1 - y0 || 1;
  const m = Math.max(sx, sy) * pad;
  x0 -= m; x1 += m; y0 -= m; y1 += m;
  const k = Math.min(box.w / (x1 - x0), box.h / (y1 - y0));
  const ox = box.x + (box.w - (x1 - x0) * k) / 2 - x0 * k;
  const oy = box.y + (box.h - (y1 - y0) * k) / 2 + y1 * k;
  return { P: (x, y) => [ox + x * k, oy - y * k], k, ox, oy, x0, x1, y0, y1 };
};
/** Grid (unit lines when they are not too dense) and two axes, drawn in with progress p. */
export const PlaneGrid: React.FC<{ pl: Plane; p?: number; xName?: string; yName?: string; unitStep?: number }> = ({ pl, p = 1, xName, yName, unitStep }) => {
  const step = unitStep ?? (pl.k > 70 ? 1 : pl.k > 30 ? 2 : 5);
  const lines: React.ReactNode[] = [];
  const gx0 = Math.ceil(pl.x0 / step) * step, gy0 = Math.ceil(pl.y0 / step) * step;
  if (pl.k * step >= 36) {
    for (let x = gx0; x <= pl.x1; x += step) if (Math.abs(x) > 1e-9) lines.push(<line key={`x${x}`} x1={pl.P(x, pl.y0)[0]} y1={pl.P(x, pl.y0)[1]} x2={pl.P(x, pl.y1)[0]} y2={pl.P(x, pl.y1)[1]} stroke={MC.grid} strokeWidth={1.5} />);
    for (let y = gy0; y <= pl.y1; y += step) if (Math.abs(y) > 1e-9) lines.push(<line key={`y${y}`} x1={pl.P(pl.x0, y)[0]} y1={pl.P(pl.x0, y)[1]} x2={pl.P(pl.x1, y)[0]} y2={pl.P(pl.x1, y)[1]} stroke={MC.grid} strokeWidth={1.5} />);
  }
  const [ax0, ay] = pl.P(pl.x0, 0), [ax1] = pl.P(pl.x1, 0), [axx, ay0] = pl.P(0, pl.y0), [, ay1] = pl.P(0, pl.y1);
  return (
    <g opacity={p}>
      {lines}
      <Arrow x1={ax0} y1={ay} x2={lerp(ax0, ax1, p)} y2={ay} color={MC.axis} width={2.5} head={14} />
      <Arrow x1={axx} y1={ay0} x2={axx} y2={lerp(ay0, ay1, p)} color={MC.axis} width={2.5} head={14} />
      {xName && <T x={ax1 - 6} y={ay + 34} size={TYPE_MC.small} color={MC.dim} anchor="end">{xName}</T>}
      {yName && <T x={axx + 12} y={ay1 + 20} size={TYPE_MC.small} color={MC.dim}>{yName}</T>}
    </g>
  );
};

/** Rounded card. */
export const Card: React.FC<{ x: number; y: number; w: number; h: number; color?: string; fill?: number; edge?: number; opacity?: number; r?: number }> = ({ x, y, w, h, color = MC.panelEdge, fill = 0.06, edge = 1, opacity = 1, r = 18 }) => (
  <g opacity={opacity}>
    <rect x={x} y={y} width={w} height={h} rx={r} fill={color} fillOpacity={fill} stroke={color} strokeOpacity={0.55 * edge} strokeWidth={2} />
  </g>
);
