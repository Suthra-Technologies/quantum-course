import React, { useEffect, useMemo, useState } from 'react';
import { continueRender, delayRender, Easing, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import { HAND_FONT } from '../brand/handFont';
import { LOGO_LIGHT } from '../brand/logo';
import { WATERMARK } from '../brand/watermark';
import { useLocalFonts } from '../styles/fonts';
import { KineticCaptionsBar } from './KineticCaptionsBar';
import { Presenter, PRESENTER_CAPTION_INSET } from './Presenter';

/**
 * Notepad lesson: the class is written by hand on a notebook while the presenter's voice explains it.
 * Every note is tied to a spoken sentence (`cue`): it is written when that sentence starts (or as soon as the
 * pen has finished the note before it: there is one pen), and the pen follows the ink. Text fills ruled rows
 * top to bottom; sketches (axes, arrows, circles, bars) are drawn stroke by stroke. Each `page` is a fresh
 * sheet that turns over when its first note starts. Notes come from `scripts/notepad/sceneNotes.ts`.
 */

export type Ink = 'blue' | 'red' | 'green' | 'black' | 'grey';
export type TextNote = {
  cue: number;
  delay?: number;
  page?: number;
  kind: 'title' | 'text' | 'note';
  text: string;
  ink?: Ink;
  row?: number; // ruled row (1 = first row under the title); omitted = next free row of the page
  x?: number; // page px, default just right of the margin
  maxW?: number; // text shrinks, then wraps, to fit this width
  size?: number;
  box?: boolean; // ring the note in red ink once written (questions, homework)
};
export type SketchNote = { cue: number; delay?: number; page?: number; kind: 'sketch'; strokes: Stroke[]; ink?: Ink; labels?: SketchLabel[]; width?: number };
export type NoteItem = TextNote | SketchNote;
/** A straight pen stroke in page px. `arrow` adds a head, `dash` draws it dashed, `dot` is a filled point at (x1, y1). */
export type Stroke = { x1: number; y1: number; x2: number; y2: number; arrow?: boolean; dash?: boolean; dot?: boolean };
/** Text written beside a sketch; `after` = index of the stroke it waits for (default: spread over the drawing). */
/** `fixed`: keep exactly at (x, y) — e.g. a gate name inside its box (the label placer would move it off the box lines). */
export type SketchLabel = { x: number; y: number; text: string; size?: number; ink?: Ink; after?: number; anchor?: 'start' | 'middle' | 'end'; fixed?: boolean };
export type Cue = { text: string; start: number; end: number };

export interface NotepadProps {
  items: NoteItem[];
  cues: Cue[];
  /** Small header per page (section name), written in grey at the top right. */
  pageHeaders?: string[];
  voiceLevels?: number[];
  burnCaptions?: boolean;
  /** Portrait in the presenter circle (data URI); default: the brand presenter photo. */
  presenterPhoto?: string;
  /** Use the translucent watermark logo (assets/brand/watermark.png) in the top right instead of the full-colour logo. */
  watermark?: boolean;
  /** Notebook only (transparent background, no logo, presenter or captions): for embedding in the MasterClass board. */
  bare?: boolean;
  /** 0..1 visibility of the page header (hidden while only a strip of the page shows). */
  headerOpacity?: number;
  durationInSeconds?: number;
}

const INK: Record<Ink, string> = { blue: '#1E3A8A', red: '#B91C1C', green: '#166534', black: '#1F2937', grey: '#6B7280' };
const BAND = 112; // caption band (scenes never draw into it)
export const PAGE = { x: 300, y: 64, w: 1340, h: 1080 - BAND - 64 - 22 };
const PAGE_BASE = PAGE;
export const MARGIN_X = 150; // red margin line; text starts right of it
export const TEXT_X = MARGIN_X + 24;
export const ROW_H = 62; // ruled line spacing
export const FIRST_ROW = 124; // baseline of the title row
export const LAST_ROW = Math.floor((PAGE.h - 40 - FIRST_ROW) / ROW_H); // last usable row index
export const rowY = (row: number) => FIRST_ROW + row * ROW_H;
const FONT = "'NoteHand', 'QN Math', 'Segoe Print', 'Cambria Math', cursive";
// Caveat's own degree sign looks like an apostrophe, and its vertical bar is slanted (|ψ⟩ read as /ψ⟩):
// take ° and | from the next font (upright maths) instead
const HAND_RANGE = 'U+0000-007B, U+007D-00AF, U+00B1-FFFF';
const CHAR_SECONDS = 0.06; // handwriting speed
const SKETCH_PX_PER_S = 700;

const useHandFont = () => {
  const [handle] = useState(() => delayRender('notepad font'));
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const f = new FontFace('NoteHand', `url(${HAND_FONT})`, { unicodeRange: HAND_RANGE });
    const done = () => {
      setReady(true); // re-render so text widths are measured with the loaded font
      requestAnimationFrame(() => continueRender(handle));
    };
    f.load().then((ff) => {
      (document as any).fonts.add(ff);
      done();
    }).catch(done);
  }, [handle]);
  return ready;
};
/**
 * Handwritten maths: an exponent written `e^(iθ)` or `2^n` is drawn raised and smaller (a tspan), not with
 * Unicode superscript characters (the fallback fonts draw those badly). `prettyMath` marks exponents with
 * \u0001…\u0002; `mathParts` splits marked text into normal and raised runs.
 */
const SUP_MAP: Record<string, string> = {
  '⁰': '0', '¹': '1', '²': '2', '³': '3', '⁴': '4',
  '⁵': '5', '⁶': '6', '⁷': '7', '⁸': '8', '⁹': '9',
  'ⁿ': 'n', '⁻': '-', '⁺': '+',
};
export const prettyMath = (t: string) =>
  t
    // Convert Unicode superscript runs (e.g. 2ⁿ⁻¹, 2ⁿ, θ²) to ^(…) so they render in the same math/handwriting scale
    .replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹ⁿ⁻⁺]+/g, (run) => `^(${[...run].map((c) => SUP_MAP[c] ?? c).join('')})`)
    // subscript/superscript letters no bundled font has: write them as real lowered/raised letters
    .replace(/([ᵢₖ])/g, (c) => `_${c === 'ᵢ' ? 'i' : 'k'}`)
    .replace(/ᵀ/g, '^T')
    .replace(/\^\(((?:[^()]|\([^()]*\))*)\)|\^([0-9a-zA-Zθ])/g, (_m, a: string | undefined, b: string | undefined) => `\u0001${a ?? b ?? ''}\u0002`)
    // a_k / z_1 only: a single character not followed by another letter (code names like plot_bloch stay as written)
    .replace(/_\(([^()]*)\)|_([0-9a-zα-ω])(?![A-Za-z])/g, (_m, a: string | undefined, b: string | undefined) => `\u0003${a ?? b ?? ''}\u0004`);
const SUP_SCALE = 0.62;
type Run = { text: string; shift: -1 | 0 | 1 }; // 1 raised (exponent), -1 lowered (subscript)
const mathParts = (t: string): Run[] =>
  t
    .split(/(\u0001[^\u0002]*\u0002|\u0003[^\u0004]*\u0004)/)
    .filter(Boolean)
    .map((s) => (s[0] === '\u0001' ? { text: s.slice(1, -1), shift: 1 } : s[0] === '\u0003' ? { text: s.slice(1, -1), shift: -1 } : { text: s, shift: 0 }));
// an i directly before a Greek letter (fallback font) was covered by it: e^(iθ) read as e^θ. Keep a small gap. (fix proposed by Gemini, reviewed by Claude 2026-12-15)
const I_GREEK_GAP = 0.2;
export const MathTspans: React.FC<{ text: string; size: number }> = ({ text, size }) => {
  const parts = mathParts(text);
  let level = 0; // current baseline offset in px (negative = up)
  return (
    <>
      {parts.map((p, i) => {
        const s = p.shift ? size * SUP_SCALE : size;
        const target = p.shift === 1 ? -size * 0.42 : p.shift === -1 ? size * 0.2 : 0;
        const dy = target - level;
        level = target;
        return (
          <tspan key={i} dy={dy || undefined} fontSize={s}>
            {p.text.split(/([⟨⟩⊗]|(?<=i)[α-ωΑ-Ω])/).filter(Boolean).map((ch, j, arr) =>
              ch === '⟨' || ch === '⟩'
                ? <tspan key={j} fontFamily="STIX Two Text, Georgia, serif">{ch}</tspan>
                : ch === '⊗'
                  ? <tspan key={j} fontFamily="STIX Two Text, Georgia, serif" dx={arr[j - 1] === '⟩' ? s * 0.14 : s * 0.06}>{ch}</tspan>
                  : arr[j - 1]?.endsWith('i') && /^[α-ωΑ-Ω]$/.test(ch)
                    ? <tspan key={j} dx={s * I_GREEK_GAP}>{ch}</tspan>
                    : ch
            )}
          </tspan>
        );
      })}
    </>
  );
};
let ctx: CanvasRenderingContext2D | null = null;
const textWidth = (text: string, size: number, weight: number): number => {
  if (/[\u0001\u0003]/.test(text)) return mathParts(text).reduce((a, p) => a + textWidth(p.text, p.shift ? size * SUP_SCALE : size, weight), 0);
  const gap = (text.match(/i[α-ωΑ-Ω]/g)?.length ?? 0) * size * I_GREEK_GAP;
  if (!ctx) ctx = document.createElement('canvas').getContext('2d');
  if (!ctx) return text.length * size * 0.42 + gap;
  ctx.font = `${weight} ${size}px ${FONT}`;
  return ctx.measureText(text).width + gap;
};

type Placed = {
  item: NoteItem;
  text?: string;
  start: number;
  dur: number;
  pts: Array<[number, number]>; // pen path as stroke pairs
  page: number;
  x: number;
  y: number;
  size: number;
  weight: number;
  width: number;
};

const strokeLen = (s: Stroke) => Math.hypot(s.x2 - s.x1, s.y2 - s.y1);

const layout = (items: NoteItem[], cues: Cue[], fps: number): Placed[] => {
  const rows: Record<number, number> = {};
  const wraps: Record<number, Array<{ row: number; extra: number }>> = {};
  const penFree: Record<number, number> = {}; // frame at which the pen of each page is free again
  const out: Placed[] = [];
  for (const item of items) {
    const cue = cues[item.cue] ?? { start: 0, end: 2, text: '' };
    const page = item.page ?? 0;
    const nextCueStart = cues[item.cue + 1]?.start ?? cue.end + 1;
    const want = Math.round((cue.start + 0.12 + (item.delay ?? 0)) * fps);
    const place = (p: Omit<Placed, 'start' | 'dur' | 'page'>, seconds: number) => {
      const start = Math.max(want, penFree[page] ?? 0);
      // finish before the next sentence where possible, but never scribble faster than ~3x normal
      const room = Math.max(nextCueStart * fps - start, seconds * fps * 0.35);
      const dur = Math.max(8, Math.round(Math.min(seconds * fps, room)));
      penFree[page] = start + dur + 4;
      out.push({ ...p, start, dur, page });
    };
    if (item.kind === 'sketch') {
      const pts: Array<[number, number]> = [];
      item.strokes.forEach((s) => pts.push([s.x1, s.y1], [s.x2, s.y2]));
      const len = item.strokes.reduce((a, s) => a + strokeLen(s), 0);
      place({ item, pts, x: 0, y: 0, size: 0, weight: 0, width: 0 }, Math.min(3.6, Math.max(0.8, len / SKETCH_PX_PER_S + item.strokes.filter((s) => s.dot).length * 0.15)));
      continue;
    }
    const title = item.kind === 'title';
    const base = item.size ?? (title ? 66 : item.kind === 'note' ? 40 : 50);
    const weight = title ? 700 : item.kind === 'note' ? 500 : 600;
    const x = item.x ?? TEXT_X;
    const maxW = item.maxW ?? PAGE.w - x - 60;
    // fit: shrink up to 20%, else wrap on words
    let size = base;
    const txt = prettyMath(item.text);
    let lines = [txt];
    const w0 = textWidth(txt, base, weight);
    if (w0 > maxW) {
      if (w0 * 0.8 <= maxW) size = (base * maxW) / w0;
      else {
        size = base * 0.9;
        lines = [];
        let cur = '';
        for (const word of txt.split(' ')) {
          const tryLine = cur ? `${cur} ${word}` : word;
          if (cur && textWidth(tryLine, size, weight) > maxW) {
            lines.push(cur);
            cur = word;
          } else cur = tryLine;
        }
        if (cur) lines.push(cur);
      }
    }
    // a wrapped line pushes every explicitly placed row below it down by its extra lines
    const pushed = (r: number) => (wraps[page] ?? []).filter((w) => w.row < r).reduce((a, w) => a + w.extra, 0);
    let row = title ? 0 : item.row !== undefined ? item.row + pushed(item.row) : (rows[page] ?? 0) + 1;
    if (lines.length > 1) (wraps[page] = wraps[page] ?? []).push({ row: item.row ?? row, extra: lines.length - 1 });
    for (const line of lines) {
      const y = rowY(row);
      const width = textWidth(line, size, weight);
      place({ item, text: line, pts: [[x, y - size * 0.18], [x + width, y - size * 0.18]], x, y, size, weight, width }, Math.max(0.5, line.length * CHAR_SECONDS));
      rows[page] = Math.max(rows[page] ?? 0, row);
      row++;
    }
  }
  // every page must be fully written before the next one turns: if the notes would run past that point,
  // the page's writing is sped up evenly (starts and durations scaled towards the page's first note)
  const pages = [...new Set(out.map((p) => p.page))].sort((a, b) => a - b);
  pages.forEach((pg, i) => {
    const mine = out.filter((p) => p.page === pg);
    const nextFirst = out.filter((p) => p.page === pages[i + 1]).map((p) => cues[p.item.cue]?.start ?? Infinity);
    const end = nextFirst.length ? Math.round(Math.min(...nextFirst) * fps) - 22 : Infinity;
    const s0 = Math.min(...mine.map((p) => p.start));
    const last = Math.max(...mine.map((p) => p.start + p.dur));
    if (last <= end || end - s0 < 30) return;
    const f = (end - s0) / (last - s0);
    for (const p of mine) {
      p.start = Math.round(s0 + (p.start - s0) * f);
      p.dur = Math.max(6, Math.floor(p.dur * f));
    }
  });
  return out;
};

/** Point at fraction p (0..1) along stroke pairs. */
const along = (pts: Array<[number, number]>, p: number) => {
  const lens: number[] = [];
  for (let i = 0; i < pts.length; i += 2) lens.push(Math.max(14, Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]))); // dots take a moment too
  const total = lens.reduce((a, b) => a + b, 0) || 1;
  let d = p * total;
  for (let k = 0; k < lens.length; k++) {
    if (d <= lens[k] || k === lens.length - 1) {
      const t = Math.min(1, d / lens[k]);
      const [a, b] = [pts[2 * k], pts[2 * k + 1]];
      return { x: a[0] + (b[0] - a[0]) * t, y: a[1] + (b[1] - a[1]) * t, strokeIdx: k, strokeP: t };
    }
    d -= lens[k];
  }
  return { x: pts[0][0], y: pts[0][1], strokeIdx: 0, strokeP: 0 };
};

/** A fountain pen whose nib touches (x, y); `down` 0..1 lifts it off the paper between notes; `opacity` 0..1 hides it when resting. */
const Pen: React.FC<{ x: number; y: number; down: number; opacity?: number }> = ({ x, y, down, opacity = 1 }) => {
  if (opacity <= 0.001) return null;
  const lift = (1 - down) * 18;
  // Tilt right (+38 deg) and scale down (0.68) so the barrel stays in blank space to the right of the nib and never covers written equations.
  return (
    <g opacity={opacity * 0.92} transform={`translate(${x + lift * 0.6}, ${y - lift + 4}) rotate(38) scale(0.68)`}>
      <g transform={`translate(${10 + lift * 1.4}, ${8 + lift})`} opacity={0.18}>
        <rect x={-9} y={-250} width={18} height={232} rx={9} fill="#000" />
      </g>
      <path d="M0 0 L-7 -26 L7 -26 Z" fill="#C9A227" stroke="#7A5E0E" strokeWidth={1} />
      <line x1={0} y1={-4} x2={0} y2={-22} stroke="#5B4508" strokeWidth={1} />
      <rect x={-9} y={-60} width={18} height={36} rx={4} fill="#0F172A" />
      <rect x={-11} y={-250} width={22} height={196} rx={10} fill="#111827" />
      <rect x={-11} y={-170} width={22} height={7} fill="#C9A227" />
      <rect x={6} y={-240} width={4} height={70} rx={2} fill="#C9A227" />
      <rect x={-7} y={-245} width={5} height={180} rx={2.5} fill="#ffffff" opacity={0.12} />
    </g>
  );
};

const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;

export const NotepadLesson: React.FC<NotepadProps> = ({ items, cues, pageHeaders = [], voiceLevels = [], burnCaptions = true, presenterPhoto, watermark = false, bare = false, headerOpacity = 1 }) => {
  // without captions the sheet uses the freed caption band too (rows keep their positions)
  const PAGE = { ...PAGE_BASE, h: burnCaptions && !bare ? PAGE_BASE.h : 1080 - 64 - 26 };
  const LAST_ROW = Math.floor((PAGE.h - 40 - FIRST_ROW) / ROW_H);
  const mathReady = useLocalFonts(); // maths symbols the handwriting font lacks come from the bundled maths font
  const fontReady = useHandFont() && mathReady;
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const placed = useMemo(() => (fontReady ? layout(items, cues, fps) : []), [items, cues, fps, fontReady]);
  const windows = useMemo(
    () => cues.map((c, i) => ({ from: Math.round(c.start * fps), duration: Math.max(1, Math.round(((cues[i + 1]?.start ?? c.end + 0.8) - c.start) * fps)), text: c.text })),
    [cues, fps],
  );
  if (!fontReady) return null;

  // current page = page of the latest note that has started (pages turn 14 frames before their first note)
  const pageStarts = new Map<number, number>();
  placed.forEach((p) => pageStarts.set(p.page, Math.min(pageStarts.get(p.page) ?? Infinity, p.start)));
  let page = 0;
  pageStarts.forEach((s, pg) => {
    if (frame >= s - 14 && s >= (pageStarts.get(page) ?? -Infinity)) page = pg;
  });
  const pageStart = pageStarts.get(page) ?? 0;
  const turn = page > 0 ? interpolate(frame, [pageStart - 14, pageStart + 4], [0, 1], { ...clamp, easing: Easing.inOut(Easing.cubic) }) : 1;
  const onPage = placed.filter((p) => p.page === page);

  // pen: on the note being written, else resting after the last one / gliding to the next
  const active = onPage.find((p) => frame >= p.start && frame < p.start + p.dur);
  let pen = { x: PAGE.w + 200, y: PAGE.h + 200, down: 0, opacity: 0 };
  if (active) {
    const pt = along(active.pts, (frame - active.start) / active.dur);
    const isText = active.item.kind !== 'sketch';
    const bob = isText ? Math.sin(frame * 1.7) * active.size * 0.2 + Math.sin(frame * 0.63) * 4 : 0;
    pen = { x: pt.x, y: pt.y + bob, down: 1, opacity: 1 };
  } else {
    const done = onPage.filter((p) => frame >= p.start + p.dur);
    const next = onPage.find((p) => frame < p.start);
    const last = done[done.length - 1];
    const idleFor = last ? frame - (last.start + last.dur) : 999;
    const idleLeft = next ? next.start - frame : 999;

    // Lift smoothly away from finished note and fade out to 0 opacity over 8-10 frames
    if (last && idleFor < 12) {
      const from = last.pts[last.pts.length - 1];
      const p = interpolate(idleFor, [0, 10], [0, 1], clamp);
      pen = {
        x: from[0] + 45 * p,
        y: from[1] + 25 * p,
        down: 1 - p,
        opacity: 1 - p,
      };
    } else if (next && idleLeft <= 10) {
      // Fade in smoothly and move towards the next note starting point
      const p = interpolate(idleLeft, [0, 10], [1, 0], clamp);
      const to = next.pts[0];
      pen = {
        x: to[0] + 40 * (1 - p),
        y: to[1] + 25 * (1 - p),
        down: p * 0.7,
        opacity: p,
      };
    } else {
      // When idle, completely parked off page and invisible (never floating or occluding content)
      pen = { x: PAGE.w + 200, y: PAGE.h + 200, down: 0, opacity: 0 };
    }
  }
  const header = pageHeaders[page];

  return (
    <div style={{ position: 'absolute', inset: 0, background: bare ? 'transparent' : 'radial-gradient(ellipse at 50% 40%, #0F2036 0%, #07111F 60%, #040A14 100%)', overflow: bare ? 'visible' : 'hidden' }}>
      <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0 }}>
        <defs>
          {/* fixed region: a lone horizontal/vertical line has a zero-height/width box and would vanish */}
          <filter id="ink-rough" filterUnits="userSpaceOnUse" x={-200} y={-200} width={PAGE.w + 400} height={PAGE.h + 400}>
            <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves={2} seed={3} />
            <feDisplacementMap in="SourceGraphic" scale={1.3} />
          </filter>
          <filter id="paper-shadow" x="-10%" y="-10%" width="120%" height="130%">
            <feDropShadow dx={0} dy={18} stdDeviation={22} floodColor="#000" floodOpacity={0.55} />
          </filter>
          <linearGradient id="paper" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="100%" stopColor="#F8FAFC" />
          </linearGradient>
          <marker id="ink-arrow" viewBox="0 0 10 10" refX={8} refY={5} markerWidth={7} markerHeight={7} orient="auto-start-reverse">
            <path d="M0 0 L10 5 L0 10" fill="none" stroke="context-stroke" strokeWidth={1.6} strokeLinecap="round" />
          </marker>
        </defs>
        <g transform={`translate(${PAGE.x}, ${PAGE.y})`}>
          {/* clean plain white paper (unruled, no margin/binder clutter) */}
          <rect x={6} y={8} width={PAGE.w} height={PAGE.h} rx={10} fill="#E2E8F0" filter="url(#paper-shadow)" />
          <rect width={PAGE.w} height={PAGE.h} rx={10} fill="url(#paper)" />
          <g style={{ transformOrigin: '0px 0px', transform: `perspective(2400px) rotateX(${(1 - turn) * -80}deg)`, opacity: 0.2 + 0.8 * turn }}>
            <rect width={PAGE.w} height={PAGE.h} rx={10} fill="url(#paper)" />
            {header && headerOpacity > 0 && (
              <text x={PAGE.w - 40} y={44} textAnchor="end" fontFamily={FONT} fontSize={30} fontWeight={500} fill={INK.grey} opacity={headerOpacity}>
                {header}  ·  p. {page + 1}
              </text>
            )}
            {onPage.filter((p) => frame >= p.start).map((p, i) => {
              const prog = Math.min(1, (frame - p.start) / p.dur);
              const item = p.item;
              const ink = INK[item.ink ?? (item.kind === 'note' ? 'black' : 'blue')];
              if (item.kind === 'sketch') {
                const pos = along(p.pts, prog);
                const sw = item.width ?? 4.2;
                return (
                  <g key={i}>
                    <g filter="url(#ink-rough)">
                      {item.strokes.map((s, k) => {
                        const shown = prog >= 1 || k < pos.strokeIdx ? 1 : k === pos.strokeIdx ? pos.strokeP : 0;
                        if (shown <= 0) return null;
                        if (s.dot) return <circle key={k} cx={s.x1} cy={s.y1} r={7.5 * Math.min(1, shown * 2)} fill={ink} />;
                        return (
                          <line key={k} x1={s.x1} y1={s.y1} x2={s.x1 + (s.x2 - s.x1) * shown} y2={s.y1 + (s.y2 - s.y1) * shown} stroke={ink} strokeWidth={sw}
                            strokeLinecap="round" strokeDasharray={s.dash ? '10 10' : undefined} markerEnd={s.arrow && shown >= 1 ? 'url(#ink-arrow)' : undefined} />
                        );
                      })}
                    </g>
                    {(item.labels ?? []).map((l, k) => {
                      const n = item.labels?.length ?? 1;
                      const o = l.after !== undefined
                        ? (pos.strokeIdx > l.after || prog >= 1 ? 1 : 0)
                        : interpolate(prog, [0.4 + (0.5 * k) / n, 0.4 + (0.5 * k) / n + 0.08], [0, 1], clamp);
                      return (
                        <text key={k} x={l.x} y={l.y} textAnchor={l.anchor ?? 'start'} fontFamily={FONT} fontSize={l.size ?? 36} fontWeight={600} fill={INK[l.ink ?? item.ink ?? 'blue']} opacity={o} style={{ whiteSpace: 'pre' }}>
                          <MathTspans text={prettyMath(l.text)} size={l.size ?? 36} />
                        </text>
                      );
                    })}
                  </g>
                );
              }
              const reveal = p.width * prog;
              const id = `clip-${page}-${i}`;
              const group = onPage.filter((q) => q.item === item);
              const isFirstInGroup = group[0] === p;
              const lastInGroup = group[group.length - 1] ?? p;
              const boxP = item.box && isFirstInGroup ? interpolate(frame - lastInGroup.start - lastInGroup.dur, [0, 14], [0, 1], clamp) : 0;
              const bw = Math.max(...group.map((g) => g.width)) + 36;
              const bh = (lastInGroup.y - p.y) + p.size * 1.3;
              return (
                <g key={i}>
                  <clipPath id={id}>
                    <rect x={p.x - 10} y={p.y - p.size * 1.1} width={reveal + 12 + (prog >= 1 ? p.size : 0)} height={p.size * 1.6} />
                  </clipPath>
                  <text x={p.x} y={p.y} fontFamily={FONT} fontSize={p.size} fontWeight={p.weight} fill={ink} clipPath={`url(#${id})`} style={{ whiteSpace: 'pre' }}><MathTspans text={p.text ?? ''} size={p.size} /></text>
                  {item.kind === 'title' && prog >= 1 && (
                    <path d={`M${p.x - 4} ${p.y + 16} q ${p.width / 2} 10 ${p.width + 8} -2`} fill="none" stroke={INK.red} strokeWidth={4} strokeLinecap="round"
                      strokeDasharray={p.width + 20} strokeDashoffset={(p.width + 20) * (1 - interpolate(frame - p.start - p.dur, [0, 12], [0, 1], clamp))} />
                  )}
                  {boxP > 0 && (
                    <rect x={p.x - 18} y={p.y - p.size * 0.98} width={bw} height={bh} rx={18} fill="none" stroke={INK.red} strokeWidth={3.2}
                      strokeDasharray={2 * (bw + bh)} strokeDashoffset={2 * (bw + bh) * (1 - boxP)} />
                  )}
                </g>
              );
            })}
            <Pen x={pen.x} y={pen.y} down={pen.down} opacity={pen.opacity} />
          </g>
        </g>
      </svg>
      {!bare && (watermark ? (
        // ≤ 250 px wide so it stays right of the page (x > 1640) and never covers the page header
        <img src={WATERMARK} alt="" style={{ position: 'absolute', top: 18, right: 30, width: 250, opacity: 0.98, zIndex: 70 }} />
      ) : (
        <img src={LOGO_LIGHT} alt="" style={{ position: 'absolute', top: 20, right: 36, width: 360, opacity: 0.98, zIndex: 70 }} />
      ))}
      {!bare && <Presenter levels={voiceLevels} photo={presenterPhoto} badge="Faculty • Quantum Nova Labs" />}
      {!bare && burnCaptions && <KineticCaptionsBar windows={windows} bandHeight={BAND} sideInset={PRESENTER_CAPTION_INSET} />}
    </div>
  );
};
