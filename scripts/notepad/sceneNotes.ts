/**
 * Turns a lecture's timed scenes into notepad notes (src/remotion/compositions/Notepad.tsx): one page per scene,
 * written from the scene's own content only (heading, formulas, steps, points, plot data); nothing is invented
 * and no LLM is used. Each note is tied to the sentence that speaks about it.
 */
import type { NoteItem, Stroke, SketchLabel, Ink, Cue } from '../../src/remotion/compositions/Notepad';
import { TEXT_X, rowY } from '../../src/remotion/compositions/Notepad';

export type SceneCue = Cue & { scene: number; pause?: number };

const BOX = { x: 850, y: 210, w: 440, h: 570 }; // sketch area on the right of a page
const ROW_H_NC = 62; // ruled row pitch (Notepad ROW_H)
const LAST_ROW_NC = 13; // last usable ruled row on a page without a caption band
const LEFT_W = BOX.x - TEXT_X - 40; // text column width beside a sketch
const COL2 = TEXT_X + 590; // second column (comparisons, side notes)

const INK_OF: Record<string, Ink> = { real: 'blue', imag: 'red', vec: 'green', accent: 'green', conj: 'black' };
const fmt = (n: number) => (Math.abs(n - Math.round(n)) < 1e-9 ? String(Math.round(n)) : String(+n.toFixed(3))).replace('-', '−');
const complexText = (re: number, im: number) => {
  if (!im) return fmt(re);
  const b = Math.abs(im) === 1 ? '' : fmt(Math.abs(im));
  if (!re) return `${im < 0 ? '−' : ''}${b}i`;
  return `${fmt(re)} ${im < 0 ? '−' : '+'} ${b}i`;
};

/** A coordinate frame inside BOX that fits the given data extents (always including the origin). */
function frame(xs: number[], ys: number[], box = BOX) {
  const pad = 0.35;
  let x0 = Math.min(0, ...xs), x1 = Math.max(0, ...xs), y0 = Math.min(0, ...ys), y1 = Math.max(0, ...ys);
  const sx = x1 - x0 || 1, sy = y1 - y0 || 1;
  x0 -= sx * pad; x1 += sx * pad; y0 -= sy * pad; y1 += sy * pad;
  const k = Math.min(box.w / (x1 - x0), box.h / (y1 - y0));
  const ox = box.x + (box.w - (x1 - x0) * k) / 2 - x0 * k;
  const oy = box.y + (box.h - (y1 - y0) * k) / 2 + y1 * k;
  const P = (x: number, y: number): [number, number] => [ox + x * k, oy - y * k];
  const axes: Stroke[] = [
    { x1: ox + x0 * k, y1: oy, x2: ox + x1 * k, y2: oy, arrow: true },
    { x1: ox, y1: oy - y0 * k, x2: ox, y2: oy - y1 * k, arrow: true },
  ];
  const axisLabels: SketchLabel[] = [
    { x: ox + x1 * k + 4, y: oy + 34, text: 'Re', size: 32, ink: 'grey' },
    { x: ox + 12, y: oy - y1 * k + 8, text: 'Im', size: 32, ink: 'grey' },
  ];
  return { P, axes, axisLabels, k, ox, oy };
}
const seg = (a: [number, number], b: [number, number], extra: Partial<Stroke> = {}): Stroke => ({ x1: a[0], y1: a[1], x2: b[0], y2: b[1], ...extra });
const circle = (cx: number, cy: number, r: number, fromDeg = 0, toDeg = 360, n = 40, extra: Partial<Stroke> = {}): Stroke[] => {
  const out: Stroke[] = [];
  const steps = Math.max(4, Math.round((n * Math.abs(toDeg - fromDeg)) / 360));
  for (let i = 0; i < steps; i++) {
    const a = ((fromDeg + ((toDeg - fromDeg) * i) / steps) * Math.PI) / 180;
    const b = ((fromDeg + ((toDeg - fromDeg) * (i + 1)) / steps) * Math.PI) / 180;
    out.push({ x1: cx + r * Math.cos(a), y1: cy - r * Math.sin(a), x2: cx + r * Math.cos(b), y2: cy - r * Math.sin(b), ...extra });
  }
  return out;
};

/** Width of the page's text column beside a sketch; also the visible width when the page is shown as a narrow strip. */
export const NARROW_W = LEFT_W;

export function sceneNotes(
  scenes: any[],
  cues: SceneCue[],
  opts: { warn?: (m: string) => void; /** scenes (0-based) shown as a narrow strip beside an animated diagram: no sketches, text kept within NARROW_W */ narrowPages?: Set<number> } = {},
): { items: NoteItem[]; pageHeaders: string[] } {
  const items: NoteItem[] = [];
  const pageHeaders: string[] = [];
  scenes.forEach((s0, page) => {
    // a matrix acting on vectors is drawn as vectors: each start vector, then M·v after each step (computed here)
    const s = s0.type === 'matrix_plane' ? matrixPlaneAsVectors(s0) : s0;
    const idx = cues.map((c, i) => (c.scene === page ? i : -1)).filter((i) => i >= 0);
    if (!idx.length) return;
    const n = idx.length;
    const at = (k: number) => idx[Math.max(0, Math.min(n - 1, k))];
    const spread = (j: number, m: number, from = 0) => at(from + Math.floor((j * (n - from)) / Math.max(1, m)));
    const narrow = opts.narrowPages?.has(page) ?? false;
    const add = (it: Omit<NoteItem, 'page'> & { page?: number }) => {
      if (narrow) {
        if (it.kind === 'sketch') return; // the animated diagram beside the strip replaces the hand sketch
        if ((it as { x?: number }).x !== undefined && (it as { x: number }).x >= COL2) {
          // Reflow side notes into the narrow strip instead of dropping them (Phase 8 B10-B12 fix).
          (it as { x: number }).x = 340;
          if ((it as { y?: number }).y !== undefined) (it as { y: number }).y += 32;
          (it as { maxW?: number }).maxW = NARROW_W - 20;
        }
        (it as { maxW?: number }).maxW = Math.min((it as { maxW?: number }).maxW ?? Infinity, NARROW_W);
        // the strip is shown at 0.62 scale: grey/black notes get a larger default size so they stay readable (2026-12-14, QJ-07)
        if (it.kind === 'note' && (it as { size?: number }).size === undefined) (it as { size?: number }).size = 46;
      }
      items.push({ ...(it as NoteItem), page });
    };
    pageHeaders[page] = s.section ?? '';
    const heading = s.heading ?? s.title ?? s.headline;
    if (heading && s.type !== 'title' && s.type !== 'outro') add({ cue: at(0), kind: 'title', text: heading });

    const stepCue = (k: number, count: number, from = 0) => {
      const sc: number[] | undefined = s.stageCues;
      if (sc?.length === count) return at(sc[k]);
      if (sc?.length === count + 1) return at(sc[k + 1]);
      return spread(k, count, from);
    };
    const stepsWithNotes = (firstRow: number, from = 0, full = true) => {
      const steps: string[] = s.steps ?? [];
      const notes: string[] = s.notes ?? [];
      steps.forEach((st, k) => {
        const cue = stepCue(k, steps.length, from);
        const recap = s.variant === 'recap';
        // a narrow strip has no second column: each side note goes on the line under its step (if the page has room)
        const under = recap || (narrow && full && notes.some(Boolean) && firstRow + 2 * steps.length - 1 <= LAST_ROW_NC - 1);
        const row = firstRow + k * (under ? 2 : 1);
        add({ cue, kind: 'text', text: recap ? `${k + 1}.  ${st}` : st, row, maxW: notes[k] && !under && full ? COL2 - TEXT_X - 30 : full ? undefined : LEFT_W });
        if (notes[k]) {
          if (under) add({ cue, kind: 'note', text: notes[k], row: row + 1, x: TEXT_X + 52, ink: 'grey', ...(narrow ? { maxW: NARROW_W - 60 } : {}) });
          else if (full) add({ cue, kind: 'note', text: `← ${notes[k]}`, row, x: COL2, ink: 'grey' });
        }
      });
    };

    switch (s.type) {
      case 'title':
        add({ cue: at(0), kind: 'title', text: s.title, size: 76 });
        if (s.subtitle) add({ cue: at(Math.min(1, n - 1)), kind: 'text', text: s.subtitle, row: 2 });
        if (s.badge) add({ cue: at(Math.min(2, n - 1)), kind: 'note', text: s.badge, row: 4, ink: 'grey' });
        break;

      case 'outro':
        add({ cue: at(0), kind: 'title', text: s.headline });
        if (s.subtext) add({ cue: at(0), kind: 'text', text: s.subtext, row: 2 });
        if (s.callToAction) add({ cue: at(Math.min(1, n - 1)), kind: 'text', text: s.callToAction, row: 4, ink: 'red', box: true, maxW: 1000 });
        break;

      case 'math_formula': {
        const pts: string[] = s.points ?? [];
        const list: Array<Omit<NoteItem, 'page'>> = [
          { cue: 0, kind: 'text', text: s.formula, row: 2, size: 64, box: true },
          ...(s.explanation ? [{ cue: 0, kind: 'note' as const, text: s.explanation, row: 4, ink: 'black' as Ink }] : []),
          ...pts.map((p, k) => ({ cue: 0, kind: 'text' as const, text: `•  ${p}`, row: 5 + k })),
        ];
        list.forEach((it, j) => add({ ...it, cue: spread(j, list.length) }));
        break;
      }

      case 'equation_build':
      case 'pause_check':
      case 'pause_question': {
        const pause = s.type !== 'equation_build';
        let first = 2;
        let from = 0;
        if (s.subheading) {
          // the question (pause scenes) is written as the question sentence is spoken
          const qk = pause ? Math.max(0, idx.findIndex((i) => (cues[i].pause ?? 0) > 2)) : 0;
          add({ cue: at(qk), kind: pause ? 'text' : 'note', text: s.subheading, row: 1, ink: pause ? 'red' : 'black', box: pause,
            // the question stops short of the grey "pause and think…" note at x 1040 (shrinks, then wraps)
            ...(pause ? { maxW: 1040 - TEXT_X - 50 } : {}) });
          if (pause) {
            // (a strip page sits beside the check card, which says "pause and think" itself)
            if (!narrow) add({ cue: at(qk), kind: 'note', text: 'pause and think…', row: 1, x: 1040, ink: 'grey' });
            from = qk + 1;
          }
        }
        if (s.variant === 'recap') first = 1;
        stepsWithNotes(first + (pause ? 1 : 0), from);
        break;
      }

      case 'comparison': {
        const L: string[] = s.leftPoints ?? [], R: string[] = s.rightPoints ?? [];
        const rows = Math.max(L.length, R.length);
        if (narrow) {
          // a narrow strip has no second column: right column goes under the left one (2026-12-14, was overlapping)
          const r2 = 3 + L.length;
          const stacked: Array<Omit<NoteItem, 'page'>> = [
            { cue: 0, kind: 'text', text: s.leftTitle, row: 2, ink: 'blue', size: 48 },
            ...L.map((p, k) => ({ cue: 0, kind: 'note' as const, text: `•  ${p}`, row: 3 + k })),
            { cue: 0, kind: 'text', text: s.rightTitle, row: r2, ink: 'red', size: 48 },
            ...R.map((p, k) => ({ cue: 0, kind: 'note' as const, text: `•  ${p}`, row: r2 + 1 + k })),
          ];
          stacked.forEach((it, j) => add({ ...it, cue: spread(j, stacked.length) }));
          break;
        }
        const list: Array<Omit<NoteItem, 'page'>> = [
          { cue: 0, kind: 'text', text: s.leftTitle, row: 2, ink: 'blue', maxW: 540, size: 54 },
          ...L.map((p, k) => ({ cue: 0, kind: 'note' as const, text: `•  ${p}`, row: 3 + k, maxW: 540 })),
          { cue: 0, kind: 'text', text: s.rightTitle, row: 2, x: COL2, ink: 'red', maxW: 540, size: 54 },
          ...R.map((p, k) => ({ cue: 0, kind: 'note' as const, text: `•  ${p}`, row: 3 + k, x: COL2, maxW: 540 })),
        ];
        add({ cue: at(0), kind: 'sketch', ink: 'grey', width: 3, strokes: [{ x1: COL2 - 30, y1: rowY(2) - 50, x2: COL2 - 30, y2: rowY(2 + rows) + 20 }] });
        list.forEach((it, j) => add({ ...it, cue: spread(j, list.length) }));
        break;
      }

      case 'complex_plane': {
        const pts: Array<{ label: string; re: number; im: number }> = s.plotPoints ?? [];
        const F = frame(pts.map((p) => p.re), pts.map((p) => p.im));
        if (s.subheading) add({ cue: at(0), kind: 'note', text: s.subheading, row: 1, maxW: LEFT_W });
        add({ cue: at(0), kind: 'sketch', ink: 'grey', width: 3, strokes: F.axes, labels: F.axisLabels });
        pts.forEach((p, k) => {
          const cue = spread(k, pts.length);
          const t = F.P(p.re, p.im);
          add({
            cue, kind: 'sketch', ink: k === 0 ? 'blue' : k === 1 ? 'red' : 'green', width: 3,
            strokes: [seg(F.P(p.re, 0), t, { dash: true }), seg(F.P(0, p.im), t, { dash: true }), { x1: t[0], y1: t[1], x2: t[0], y2: t[1], dot: true }],
            labels: [{ x: t[0] + 14, y: t[1] - 14, text: p.label, size: 36, after: 1 }],
          });
          add({ cue, kind: 'text', text: `${p.label}  →  (${fmt(p.re)}, ${fmt(p.im)})`, row: 3 + k, maxW: LEFT_W, ink: k === 0 ? 'blue' : k === 1 ? 'red' : 'green' });
        });
        if (s.caption) add({ cue: at(n - 1), kind: 'note', text: s.caption, row: 7, maxW: LEFT_W });
        break;
      }

      case 'line_to_plane': {
        if (s.subheading) add({ cue: at(0), kind: 'note', text: s.subheading, row: 1, maxW: 1100 });
        add({ cue: at(0), kind: 'text', text: 'a line: forward or back', row: 3, maxW: LEFT_W, ink: 'black' });
        const y = rowY(5) - 10;
        add({
          cue: at(0), kind: 'sketch', ink: 'black',
          strokes: [{ x1: 480, y1: y, x2: 760, y2: y, arrow: true }, { x1: 480, y1: y, x2: 200, y2: y, arrow: true }, ...[260, 370, 480, 590, 700].map((x) => ({ x1: x, y1: y - 12, x2: x, y2: y + 12 }))],
          labels: [{ x: 470, y: y - 26, text: '0', size: 32 }],
        });
        const F = frame([s.real ?? 3], [s.imaginary ?? 2]);
        const t = F.P(s.real ?? 3, s.imaginary ?? 2);
        const k1 = Math.min(1, n - 1);
        add({ cue: at(k1), kind: 'text', text: 'a plane: across and up', row: narrow ? 5 : 7, maxW: LEFT_W, ink: 'green' });
        add({ cue: at(k1), kind: 'sketch', ink: 'grey', width: 3, strokes: F.axes, labels: F.axisLabels });
        add({
          cue: at(k1), kind: 'sketch', ink: 'green',
          strokes: [seg(F.P(0, 0), F.P(s.real ?? 3, 0), { dash: true }), seg(F.P(s.real ?? 3, 0), t, { dash: true }), seg(F.P(0, 0), t, { arrow: true })],
          labels: [{ x: (F.P(0, 0)[0] + t[0]) / 2, y: F.P(0, 0)[1] + 40, text: `${fmt(s.real ?? 3)} across`, size: 32, anchor: 'middle' }, { x: t[0] + 14, y: (t[1] + F.P(0, 0)[1]) / 2, text: `${fmt(s.imaginary ?? 2)} up`, size: 32 }],
        });
        if (s.explanation) add({ cue: at(n - 1), kind: 'note', text: s.explanation, row: 9, maxW: LEFT_W });
        break;
      }

      case 'complex_number_motion':
      case 'conjugate_motion': {
        const re = s.real ?? 3, im = s.imaginary ?? 2;
        const conj = s.type === 'conjugate_motion';
        const F = frame([re], conj ? [im, -im] : [im]);
        const O = F.P(0, 0), t = F.P(re, im);
        if (s.subheading) add({ cue: at(0), kind: 'note', text: s.subheading, row: 1, maxW: LEFT_W });
        add({ cue: at(0), kind: 'sketch', ink: 'grey', width: 3, strokes: F.axes, labels: F.axisLabels });
        add({ cue: at(0), kind: 'text', text: conj ? `z = ${complexText(re, im)}` : s.label ?? `z = ${complexText(re, im)}`, row: 3, maxW: LEFT_W });
        add({
          cue: at(0), kind: 'sketch', ink: 'blue',
          strokes: [seg(O, F.P(re, 0), { dash: !conj }), seg(F.P(re, 0), t, { dash: true }), seg(O, t, { arrow: true })],
          labels: conj ? [{ x: t[0] + 12, y: t[1] - 10, text: 'z', size: 38, after: 2 }] : [{ x: (O[0] + t[0]) / 2, y: O[1] + 40, text: `a = ${fmt(re)}`, size: 32, anchor: 'middle' }, { x: t[0] + 14, y: (t[1] + O[1]) / 2, text: `b = ${fmt(im)}`, size: 32 }, { x: t[0] + 12, y: t[1] - 12, text: 'z', size: 38 }],
        });
        if (conj) {
          const c = F.P(re, -im);
          const k1 = Math.min(1, n - 1);
          add({ cue: at(k1), kind: 'text', text: `z* = ${complexText(re, -im)}`, row: 4, maxW: LEFT_W, ink: 'red' });
          add({ cue: at(k1), kind: 'sketch', ink: 'red', strokes: [seg(O, c, { arrow: true }), seg(t, c, { dash: true })], labels: [{ x: c[0] + 12, y: c[1] + 30, text: 'z*', size: 38, after: 0 }] });
        }
        if (s.explanation) add({ cue: at(n - 1), kind: 'note', text: s.explanation, row: 6, maxW: LEFT_W });
        break;
      }

      case 'unit_circle_motion': {
        const F = frame([-1, 1], [-1, 1]);
        const O = F.P(0, 0), r = F.k;
        if (s.subheading) add({ cue: at(0), kind: s.variant === 'euler' ? 'text' : 'note', text: s.subheading, row: 1, maxW: s.variant === 'euler' ? 1100 : LEFT_W, box: s.variant === 'euler' });
        add({ cue: at(0), kind: 'sketch', ink: 'grey', width: 3, strokes: [...F.axes, ...circle(O[0], O[1], r)], labels: [...F.axisLabels, { x: O[0] + r + 8, y: O[1] - 10, text: '1', size: 30, ink: 'grey' }] });
        const tip = (deg: number, rr = r): [number, number] => [O[0] + rr * Math.cos((deg * Math.PI) / 180), O[1] - rr * Math.sin((deg * Math.PI) / 180)];
        if (s.variant === 'stops') {
          const stops: number[] = s.angleStops ?? [];
          const labels: string[] = s.stopLabels ?? [];
          stops.forEach((d, k) => {
            const cue = spread(k + 1, stops.length + 1);
            const deg = d > 359 ? 360 : d;
            const p = tip(deg), lp = tip(deg + 12, r + 46);
            add({
              cue, kind: 'sketch', ink: k % 2 ? 'red' : 'blue',
              strokes: [seg(O, p, { arrow: true }), { x1: p[0], y1: p[1], x2: p[0], y2: p[1], dot: true }],
              labels: [{ x: lp[0], y: lp[1] + 10, text: labels[k] ?? `${fmt(d)}°`, size: 34, anchor: 'middle', after: 0 }],
            });
            if (labels[k]) add({ cue, kind: 'text', text: s.multiplier && k > 0 ? `× ${s.multiplier}  →  ${labels[k]}` : labels[k], row: 3 + k, maxW: LEFT_W, ink: k % 2 ? 'red' : 'blue' });
          });
          if (s.explanation) add({ cue: at(n - 1), kind: 'note', text: s.explanation, row: 4 + stops.length, maxW: LEFT_W });
        } else {
          const deg = 40;
          const p = tip(deg);
          const euler = s.variant === 'euler';
          add({
            cue: at(Math.min(1, n - 1)), kind: 'sketch', ink: 'blue',
            strokes: [seg(O, p, { arrow: true }), ...circle(O[0], O[1], 54, 0, deg, 8)],
            labels: [{ x: O[0] + 62, y: O[1] - 14, text: 'θ', size: 34 }, { x: p[0] + 12, y: p[1] - 12, text: euler ? 'e^(iθ)' : '(cos θ, sin θ)', size: 34 }],
          });
          add({
            cue: at(Math.min(2, n - 1)), kind: 'sketch', ink: 'green',
            strokes: [seg(p, [p[0], O[1]], { dash: true }), seg(O, [p[0], O[1]])],
            labels: [{ x: (O[0] + p[0]) / 2, y: O[1] + 38, text: 'cos θ', size: 32, anchor: 'middle' }, { x: p[0] + 10, y: (p[1] + O[1]) / 2 + 10, text: euler ? 'i sin θ' : 'sin θ', size: 32 }],
          });
          add({ cue: at(Math.min(1, n - 1)), kind: 'text', text: 'across = cos θ', row: 3, maxW: LEFT_W, ink: 'green' });
          add({ cue: at(Math.min(2, n - 1)), kind: 'text', text: 'up = sin θ', row: 4, maxW: LEFT_W, ink: 'green' });
        }
        break;
      }

      case 'vector_plane': {
        const arrows: any[] = s.arrows ?? [];
        const xs = arrows.flatMap((a) => [a.x, ...(a.from ? [a.from[0]] : [])]);
        const ys = arrows.flatMap((a) => [a.y, ...(a.from ? [a.from[1]] : [])]);
        const marks: any[] = s.vmarks ?? [];
        if (marks.some((m) => m.kind === 'unitCircle')) xs.push(-1, 1), ys.push(-1, 1);
        if (marks.some((m) => m.kind === 'rotatingAxes')) xs.push(-1.3, 1.3), ys.push(-1, 1.3);
        const F = frame(xs, ys);
        const O = F.P(0, 0);
        const steps: string[] = s.steps ?? [];
        const lineStages: number[] = s.lineStages ?? steps.map((_, k) => k);
        const stageCue = (st: number) => {
          const k = lineStages.indexOf(st);
          return k >= 0 ? spread(k, steps.length) : spread(st, Math.max(1, ...lineStages) + 1);
        };
        if (s.subheading) add({ cue: at(0), kind: 'note', text: s.subheading, row: 1, maxW: LEFT_W });
        add({ cue: at(0), kind: 'sketch', ink: 'grey', width: 3, strokes: F.axes });
        const tipOf = (name: string) => arrows.find((a) => a.label === name);
        const drawMark = (m: any) => {
          const cue = stageCue(m.stage ?? 0);
          if (m.kind === 'unitCircle') add({ cue, kind: 'sketch', ink: 'grey', width: 2.5, strokes: circle(O[0], O[1], F.k, 0, 360, 40, { dash: true }) });
          if (m.kind === 'rotatingAxes') {
            const a = ((m.angle ?? 45) * Math.PI) / 180, R = F.k * 1.25;
            const d1: [number, number] = [O[0] + R * Math.cos(a), O[1] - R * Math.sin(a)], d2: [number, number] = [O[0] - R * Math.sin(a), O[1] - R * Math.cos(a)];
            // names sit past the dashed ends, clear of arrows drawn along the new axes
            const L = (ang: number): [number, number] => [O[0] + R * 1.12 * Math.cos(ang), O[1] - R * 1.12 * Math.sin(ang)];
            const n1 = L(a), n2 = L(a + Math.PI / 2);
            add({ cue, kind: 'sketch', ink: 'red', width: 3, strokes: [seg(O, d1, { dash: true, arrow: true }), seg(O, d2, { dash: true, arrow: true })], labels: (m.names ?? []).map((t: string, i: number) => ({ x: (i ? n2 : n1)[0], y: (i ? n2 : n1)[1] - 6, text: t, size: 30, anchor: i ? 'end' : 'start' })) });
          }
          if (m.kind === 'rightAngle' || m.kind === 'angle') {
            const A = tipOf(m.a), B = tipOf(m.b);
            if (!A || !B) return;
            const aa = Math.atan2(A.y, A.x), bb = Math.atan2(B.y, B.x);
            const rr = 40;
            const u = (ang: number, d: number): [number, number] => [O[0] + d * Math.cos(ang), O[1] - d * Math.sin(ang)];
            const strokes = m.kind === 'rightAngle' ? [seg(u(aa, rr), [u(aa, rr)[0] + u(bb, rr)[0] - O[0], u(aa, rr)[1] + u(bb, rr)[1] - O[1]]), seg([u(aa, rr)[0] + u(bb, rr)[0] - O[0], u(aa, rr)[1] + u(bb, rr)[1] - O[1]], u(bb, rr))] : circle(O[0], O[1], 60, (aa * 180) / Math.PI, (bb * 180) / Math.PI, 12);
            const mid = u((aa + bb) / 2 + 0.35, 110);
            add({ cue, kind: 'sketch', ink: 'black', width: 3, strokes, labels: m.label ? [{ x: mid[0], y: mid[1], text: m.label, size: 30, anchor: 'start' }] : [] });
          }
          if (m.kind === 'projection') {
            const A = tipOf(m.a), B = tipOf(m.b);
            if (!A || !B) return;
            const bl = Math.hypot(B.x, B.y) || 1;
            const dot = (A.x * B.x + A.y * B.y) / bl;
            const foot = F.P((dot * B.x) / bl, (dot * B.y) / bl);
            add({ cue, kind: 'sketch', ink: 'green', width: 3, strokes: [seg(F.P(A.x, A.y), foot, { dash: true }), { x1: foot[0], y1: foot[1], x2: foot[0], y2: foot[1], dot: true }], labels: m.label ? [{ x: foot[0] + (B.x ? 0 : -16), y: foot[1] + (B.x ? 40 : 8), text: m.label, size: 30, anchor: B.x ? 'middle' : 'end', after: 0 }] : [] });
          }
        };
        const stages = [...new Set([...arrows.map((a) => a.stage ?? 0), ...marks.map((m) => m.stage ?? 0)])].sort((a, b) => a - b);
        for (const st of stages) {
          for (const m of marks.filter((m) => (m.stage ?? 0) === st && m.kind === 'unitCircle')) drawMark(m);
          for (const a of arrows.filter((a) => (a.stage ?? 0) === st)) {
            const from: [number, number] = a.from ? F.P(a.from[0], a.from[1]) : O;
            const to = a.from ? F.P(a.from[0] + a.x, a.from[1] + a.y) : F.P(a.x, a.y);
            // label beside the tip (clockwise side of the arrow), clear of the head and of lines along it
            const d = Math.atan2(-(to[1] - from[1]), to[0] - from[0]);
            const ux = Math.cos(d), uy = -Math.sin(d);
            const px = -uy, py = ux; // screen-space clockwise normal
            const lx = to[0] - ux * 12 + px * 30, ly = to[1] - uy * 12 + py * 30 + 12;
            add({ cue: stageCue(st), kind: 'sketch', ink: INK_OF[a.color] ?? 'blue', width: a.thin ? 3 : 4.5, strokes: [seg(from, to, { arrow: true })], labels: [{ x: lx, y: ly, text: a.label, size: 34, anchor: px < -0.3 ? 'end' : px > 0.3 ? 'start' : 'middle', after: 0 }] });
          }
          for (const m of marks.filter((m) => (m.stage ?? 0) === st && m.kind !== 'unitCircle')) drawMark(m);
        }
        steps.forEach((st, k) => add({ cue: spread(k, steps.length), kind: 'text', text: st, row: 3 + k, maxW: LEFT_W, ink: k === steps.length - 1 ? 'green' : 'blue' }));
        break;
      }

      case 'bar_chart': {
        const bars: Array<{ label: string; value: number }> = s.bars ?? [];
        if (s.subheading) add({ cue: at(0), kind: 'note', text: s.subheading, row: 1, maxW: LEFT_W });
        const max = Math.max(...bars.map((b) => b.value), 1e-9);
        const bx = BOX.x + 30, base = BOX.y + BOX.h - 60, hmax = BOX.h - 150;
        const bw = Math.min(110, (BOX.w - 40) / bars.length - 30);
        add({ cue: at(0), kind: 'sketch', ink: 'grey', width: 3, strokes: [{ x1: bx - 20, y1: base, x2: BOX.x + BOX.w, y2: base }], labels: s.yLabel ? [{ x: BOX.x, y: BOX.y - 10, text: s.yLabel, size: 28, ink: 'grey' }] : [] });
        bars.forEach((b, k) => {
          const x = bx + k * (bw + 30), h = (b.value / max) * hmax;
          const cue = spread(k, bars.length);
          add({
            cue, kind: 'sketch', ink: k % 2 ? 'red' : 'blue',
            strokes: [{ x1: x, y1: base, x2: x, y2: base - h }, { x1: x, y1: base - h, x2: x + bw, y2: base - h }, { x1: x + bw, y1: base - h, x2: x + bw, y2: base }],
            labels: [{ x: x + bw / 2, y: base - h - 14, text: fmt(b.value), size: 34, anchor: 'middle' }, { x: x + bw / 2, y: base + 38, text: b.label, size: 28, anchor: 'middle', ink: 'grey' }],
          });
          add({ cue, kind: 'text', text: `${b.label}: ${fmt(b.value)}`, row: 3 + k, maxW: LEFT_W, ink: k % 2 ? 'red' : 'blue' });
        });
        if (s.caption) add({ cue: at(n - 1), kind: 'note', text: s.caption, row: 4 + bars.length, maxW: LEFT_W });
        break;
      }

      case 'code_snippet': {
        // the code written line by line (blank lines keep their space), then what it does
        const lines = String(s.code ?? '').split('\n');
        const shown = lines.map((l, k) => ({ l: l.replace(/\s+$/, ''), k })).filter((x) => x.l.trim());
        if (narrow) {
          // beside the code card the code is not copied a second time in small handwriting (QJ-09):
          // the page keeps the scene's own subheading and explanation, written large
          add({ cue: at(0), kind: 'note', text: `${s.language ?? 'code'}`, row: 1, ink: 'grey' });
          if (s.subheading) add({ cue: at(0), kind: 'text', text: s.subheading, row: 2 });
          if (s.explanation) add({ cue: at(Math.max(0, n - 1)), kind: 'text', text: `→ ${s.explanation}`, row: 5, ink: 'green' });
          break;
        }
        add({ cue: at(0), kind: 'note', text: `${s.language ?? 'code'}:`, row: 1, ink: 'grey' });
        shown.forEach((x, j) => add({ cue: spread(j, shown.length), kind: 'text', text: x.l, row: 2 + x.k, ink: x.l.trim().startsWith('#') ? 'grey' : 'black', size: 40 }));
        if (s.explanation) add({ cue: at(n - 1), kind: 'note', text: `→ ${s.explanation}`, row: 3 + lines.length, ink: 'green' });
        break;
      }

      case 'circuit': {
        const q = Math.max(1, s.qubits ?? 1);
        const gates: Array<{ gate: string; target: number; control?: number; step?: number }> = s.gates ?? [];
        const nSteps = Math.max(1, ...gates.map((g) => (g.step ?? 0) + 1));
        const x0 = 300, x1 = 1240;
        const top = rowY(3) - 10;
        const pitch = Math.min(110, (rowY(LAST_ROW_NC) - top) / Math.max(1, q));
        const wy = (i: number) => top + i * pitch;
        const colX = (st: number) => x0 + 60 + ((x1 - x0 - 120) * (st + 0.5)) / nSteps;
        if (s.subheading) add({ cue: at(0), kind: 'note', text: s.subheading, row: 1 });
        add({
          cue: at(0), kind: 'sketch', ink: 'grey', width: 3,
          strokes: Array.from({ length: q }, (_, i) => ({ x1: x0, y1: wy(i), x2: x1, y2: wy(i) })),
          labels: Array.from({ length: q }, (_, i) => ({ x: x0 - 20, y: wy(i) + 12, text: `q${i}`, size: 34, anchor: 'end' as const, ink: 'black' as Ink, after: i })),
        });
        for (let st = 0; st < nSteps; st++) {
          const cue = spread(st, nSteps);
          const strokes: Stroke[] = [];
          const labels: SketchLabel[] = [];
          for (const g of gates.filter((g) => (g.step ?? 0) === st)) {
            const cx = colX(st), ty = wy(g.target);
            const name = g.gate;
            if (g.control !== undefined) {
              const cy = wy(g.control);
              strokes.push({ x1: cx, y1: cy, x2: cx, y2: cy, dot: true }, { x1: cx, y1: cy, x2: cx, y2: ty });
              if (/^(CNOT|CX|X)$/.test(name)) {
                strokes.push(...circle(cx, ty, 24, 0, 360, 20), { x1: cx - 24, y1: ty, x2: cx + 24, y2: ty }, { x1: cx, y1: ty - 24, x2: cx, y2: ty + 24 });
                continue;
              }
              if (/^(CZ|Z)$/.test(name)) {
                strokes.push({ x1: cx, y1: ty, x2: cx, y2: ty, dot: true });
                continue;
              }
            }
            const bw = Math.max(64, [...name].length * 20 + 24), bh = 62;
            strokes.push(
              { x1: cx - bw / 2, y1: ty - bh / 2, x2: cx + bw / 2, y2: ty - bh / 2 },
              { x1: cx + bw / 2, y1: ty - bh / 2, x2: cx + bw / 2, y2: ty + bh / 2 },
              { x1: cx + bw / 2, y1: ty + bh / 2, x2: cx - bw / 2, y2: ty + bh / 2 },
              { x1: cx - bw / 2, y1: ty + bh / 2, x2: cx - bw / 2, y2: ty - bh / 2 },
            );
            labels.push({ x: cx, y: ty + 13, text: name, size: 36, anchor: 'middle', ink: name === 'M' ? 'red' : 'blue', after: strokes.length - 1, fixed: true });
          }
          if (strokes.length) add({ cue, kind: 'sketch', ink: 'blue', width: 3.5, strokes, labels });
        }
        if (s.caption) add({ cue: at(n - 1), kind: 'note', text: s.caption, row: Math.min(LAST_ROW_NC, 4 + Math.ceil((q * pitch) / ROW_H_NC)), ink: 'green' });
        break;
      }

      case 'measurement': {
        const outs: Array<{ label: string; probability: number }> = s.outcomes ?? [];
        if (s.subheading) add({ cue: at(0), kind: 'note', text: s.subheading, row: 1, maxW: LEFT_W });
        if (s.stateLabel) add({ cue: at(0), kind: 'text', text: `state: ${s.stateLabel}`, row: 3, maxW: LEFT_W });
        const bx = BOX.x + 20, base = BOX.y + BOX.h - 60, hmax = BOX.h - 170;
        const bw = Math.min(100, (BOX.w - 40) / Math.max(1, outs.length) - 26);
        add({ cue: at(0), kind: 'sketch', ink: 'grey', width: 3, strokes: [{ x1: bx - 16, y1: base, x2: BOX.x + BOX.w, y2: base }], labels: [{ x: BOX.x, y: BOX.y - 10, text: 'probability of each result', size: 28, ink: 'grey' }] });
        outs.forEach((o, k) => {
          const x = bx + k * (bw + 26), hh = o.probability * hmax;
          const cue = spread(k + 1, outs.length + 1);
          add({
            cue, kind: 'sketch', ink: k % 2 ? 'red' : 'blue',
            strokes: [{ x1: x, y1: base, x2: x, y2: base - hh }, { x1: x, y1: base - hh, x2: x + bw, y2: base - hh }, { x1: x + bw, y1: base - hh, x2: x + bw, y2: base }],
            labels: [{ x: x + bw / 2, y: base - hh - 14, text: fmt(o.probability), size: 32, anchor: 'middle' }, { x: x + bw / 2, y: base + 38, text: o.label, size: 30, anchor: 'middle', ink: 'black' }],
          });
          add({ cue, kind: 'text', text: `P(${o.label}) = ${fmt(o.probability)}`, row: 4 + k, maxW: LEFT_W, ink: k % 2 ? 'red' : 'blue' });
        });
        if (s.shots) add({ cue: at(n - 1), kind: 'note', text: `${s.shots} runs: counts land near these probabilities`, row: 5 + outs.length, maxW: LEFT_W });
        if (s.caption) add({ cue: at(n - 1), kind: 'note', text: s.caption, row: 6 + outs.length, maxW: LEFT_W, ink: 'green' });
        break;
      }

      case 'bloch': {
        // oblique view: x to the right, y going back (short diagonal), z up
        const cx = BOX.x + BOX.w / 2, cy = BOX.y + BOX.h / 2, R = Math.min(BOX.w, BOX.h) * 0.36;
        const proj = (x: number, y: number, z: number): [number, number] => [cx + R * (x + 0.35 * y), cy - R * (z + 0.22 * y)];
        const vec = (th: number, ph: number): [number, number] => {
          const t = (th * Math.PI) / 180, p = (ph * Math.PI) / 180;
          return proj(Math.sin(t) * Math.cos(p), Math.sin(t) * Math.sin(p), Math.cos(t));
        };
        const equator: Stroke[] = [];
        for (let i = 0; i < 24; i++) {
          const a = (i / 24) * 2 * Math.PI, b = ((i + 1) / 24) * 2 * Math.PI;
          const [ax, ay] = proj(Math.cos(a), Math.sin(a), 0), [bx2, by] = proj(Math.cos(b), Math.sin(b), 0);
          equator.push({ x1: ax, y1: ay, x2: bx2, y2: by, dash: i % 2 === 1 });
        }
        if (s.subheading) add({ cue: at(0), kind: 'note', text: s.subheading, row: 1, maxW: LEFT_W });
        add({
          cue: at(0), kind: 'sketch', ink: 'grey', width: 2.5,
          strokes: [...circle(cx, cy, R, 0, 360, 36), ...equator, seg(proj(0, 0, -1.15), proj(0, 0, 1.15), { arrow: true }), seg(proj(-1.15, 0, 0), proj(1.15, 0, 0), { arrow: true })],
          labels: [{ x: proj(0, 0, 1.15)[0] + 12, y: proj(0, 0, 1.15)[1] + 6, text: '|0⟩', size: 32, ink: 'black' }, { x: proj(0, 0, -1.15)[0] + 12, y: proj(0, 0, -1.15)[1] + 6, text: '|1⟩', size: 32, ink: 'black' }, { x: proj(1.15, 0, 0)[0] + 8, y: proj(1.15, 0, 0)[1] + 34, text: 'x', size: 30, ink: 'grey' }],
        });
        const O: [number, number] = [cx, cy];
        if (s.fromThetaDeg !== undefined && s.fromThetaDeg !== s.thetaDeg) {
          add({ cue: at(0), kind: 'sketch', ink: 'grey', strokes: [seg(O, vec(s.fromThetaDeg, s.fromPhiDeg ?? 0), { dash: true, arrow: true })] });
        }
        const tip = vec(s.thetaDeg ?? 0, s.phiDeg ?? 0);
        add({ cue: at(Math.min(1, n - 1)), kind: 'sketch', ink: 'blue', width: 5, strokes: [seg(O, tip, { arrow: true })], labels: s.stateLabel ? [{ x: tip[0] + 14, y: tip[1] - 12, text: s.stateLabel, size: 36, after: 0 }] : [] });
        add({ cue: at(Math.min(1, n - 1)), kind: 'text', text: `${s.stateLabel ?? 'state'}: θ = ${fmt(s.thetaDeg ?? 0)}°, φ = ${fmt(s.phiDeg ?? 0)}°`, row: 3, maxW: LEFT_W });
        (s.points ?? []).forEach((pt: string, k: number) => add({ cue: spread(k + 1, (s.points ?? []).length + 1), kind: 'note', text: `•  ${pt}`, row: 4 + k, maxW: LEFT_W }));
        break;
      }

      case 'matrix': {
        // the matrix written cell by cell on the ruled rows, inside drawn brackets (right side of the page)
        const rows: string[][] = s.rows ?? [];
        const nc = Math.max(1, ...rows.map((r) => r.length));
        const cw = Math.min(118, (BOX.w + 20) / nc);
        const mx = BOX.x - 10, r0 = 3;
        const mw = nc * cw + 10;
        const yTop = rowY(r0) - 52, yBot = rowY(r0 + rows.length - 1) + 22;
        if (s.subheading) add({ cue: at(0), kind: 'note', text: s.subheading, row: 1, maxW: LEFT_W });
        // on a narrow page the drawn matrix is not shown: write it inline so the line is complete
        const inline = nc === 1 ? `[${rows.map((r) => r[0]).join(', ')}]` : `[${rows.map((r) => `[${r.join(', ')}]`).join(', ')}]`;
        const nm = String(s.name ?? '').replace(/\s*=\s*$/, '');
        // narrow page: a small matrix is written on one line; a bigger table is drawn in full beside the notepad
        const small = rows.length <= 2 && nc <= 2;
        if (nm) add({ cue: at(0), kind: 'text', text: narrow ? (small ? `${nm} = ${inline}` : nm) : `${nm} =`, row: 3, maxW: LEFT_W });
        // (2026-12-15: brackets and cells were also drawn on the narrow page, on top of that line)
        if (!narrow) add({
          cue: at(0), kind: 'sketch', ink: 'black', width: 3.5,
          strokes: [
            { x1: mx + 16, y1: yTop, x2: mx, y2: yTop }, { x1: mx, y1: yTop, x2: mx, y2: yBot }, { x1: mx, y1: yBot, x2: mx + 16, y2: yBot },
            { x1: mx + mw - 16, y1: yTop, x2: mx + mw, y2: yTop }, { x1: mx + mw, y1: yTop, x2: mx + mw, y2: yBot }, { x1: mx + mw, y1: yBot, x2: mx + mw - 16, y2: yBot },
          ],
        });
        if (!narrow) rows.forEach((r, i) =>
          r.forEach((cell, j) => add({ cue: spread(i, rows.length), kind: 'text', text: cell, row: r0 + i, x: mx + 18 + j * cw, maxW: cw - 12, size: nc > 4 ? 34 : 42 })),
        );
        if (s.explanation) add({ cue: at(Math.min(1, n - 1)), kind: 'note', text: s.explanation, row: 4, maxW: LEFT_W });
        (s.points ?? []).forEach((pt: string, k: number) => add({ cue: spread(k + 1, (s.points ?? []).length + 1), kind: 'text', text: `•  ${pt}`, row: 6 + k, maxW: LEFT_W }));
        break;
      }

      case 'protocol_flow': {
        const lanes: string[] = s.lanes ?? ['Alice', 'Bob'];
        const events: Array<{ kind: string; lane?: number; label: string; detail?: string }> = s.events ?? [];
        const lx = (i: number) => TEXT_X + 60 + i * 560;
        if (s.subheading) add({ cue: at(0), kind: 'note', text: s.subheading, row: 1 });
        lanes.forEach((ln, i) => add({ cue: at(0), kind: 'text', text: ln, row: 2, x: lx(i), ink: i ? 'red' : 'blue', size: 52 }));
        const sc: number[] | undefined = s.stageCues;
        events.forEach((e, k) => {
          const cue = sc?.length === events.length ? at(sc[k]) : spread(k, events.length);
          const row = 4 + k * 2;
          const y = rowY(row) - 16;
          if (e.kind === 'op') add({ cue, kind: 'text', text: e.label, row, x: lx(e.lane ?? 0), maxW: 520 });
          else {
            const from = e.lane ?? 0, to = from === 0 ? 1 : 0;
            add({ cue, kind: 'sketch', ink: e.kind === 'link' ? 'green' : 'red', strokes: [{ x1: lx(from) + 20, y1: y + 30, x2: lx(to) - 20, y2: y + 30, arrow: e.kind === 'send', dash: e.kind === 'link' }], labels: [{ x: (lx(0) + lx(1)) / 2 + 20, y: y + 10, text: e.label, size: 32, anchor: 'middle', after: 0 }] });
          }
          if (e.detail) add({ cue, kind: 'note', text: e.detail, row: row + 1, x: lx(e.lane ?? 0) + 30, maxW: 900, ink: 'grey' });
        });
        break;
      }

      default: {
        opts.warn?.(`scene ${page + 1}: type ${s.type} has no notepad layout; writing its text only`);
        const lines: string[] = [s.subheading, s.formula, s.explanation, ...(s.points ?? []), ...(s.steps ?? [])].filter(Boolean);
        lines.forEach((t, j) => add({ cue: spread(j, lines.length), kind: 'text', text: t, row: 1 + j }));
      }
    }
  });
  placeLabels(items);
  return { items, pageHeaders };
}

/** matrix_plane scene → vector_plane scene: start vectors at stage 0, and the result of each matrix step at its stage. */
function matrixPlaneAsVectors(s: any): any {
  const arrows: any[] = [];
  for (const tr of s.tracks ?? []) {
    let v: [number, number] = [tr.start?.[0] ?? 0, tr.start?.[1] ?? 0];
    arrows.push({ label: tr.label ?? '', x: v[0], y: v[1], color: tr.color ?? 'real', stage: 0 });
    for (const st of tr.steps ?? []) {
      const m: number[][] = st.matrix;
      v = [m[0][0] * v[0] + m[0][1] * v[1], m[1][0] * v[0] + m[1][1] * v[1]];
      arrows.push({ label: st.label ?? '', x: Math.round(v[0] * 1000) / 1000, y: Math.round(v[1] * 1000) / 1000, color: 'vec', stage: st.stage ?? 1 });
    }
  }
  return { ...s, type: 'vector_plane', arrows, vmarks: s.unitCircle ? [{ kind: 'unitCircle', stage: 0 }] : [] };
}

/**
 * Moves sketch labels so they do not sit on drawn lines or on each other: each label keeps its spot if it is
 * clear, otherwise takes the nearest clear spot on rings around it (up to ~90 px away).
 */
function placeLabels(items: NoteItem[]) {
  const pages = new Map<number, NoteItem[]>();
  items.forEach((it) => pages.set(it.page ?? 0, [...(pages.get(it.page ?? 0) ?? []), it]));
  for (const list of pages.values()) {
    const pts: Array<[number, number]> = [];
    for (const it of list) {
      if (it.kind !== 'sketch') continue;
      for (const s of it.strokes) {
        const L = Math.hypot(s.x2 - s.x1, s.y2 - s.y1);
        const n = Math.max(1, Math.ceil(L / 8));
        for (let i = 0; i <= n; i++) pts.push([s.x1 + ((s.x2 - s.x1) * i) / n, s.y1 + ((s.y2 - s.y1) * i) / n]);
      }
    }
    const boxes: Array<[number, number, number, number]> = [];
    const boxOf = (l: SketchLabel, x: number, y: number): [number, number, number, number] => {
      const size = l.size ?? 36;
      const w = [...l.text].length * size * 0.42;
      const x0 = l.anchor === 'middle' ? x - w / 2 : l.anchor === 'end' ? x - w : x;
      return [x0 - 4, y - size * 0.78, x0 + w + 4, y + size * 0.22];
    };
    const clear = (b: [number, number, number, number]) =>
      !pts.some(([px, py]) => px > b[0] && px < b[2] && py > b[1] && py < b[3]) &&
      !boxes.some((o) => b[0] < o[2] && b[2] > o[0] && b[1] < o[3] && b[3] > o[1]);
    for (const it of list) {
      if (it.kind !== 'sketch' || !it.labels) continue;
      for (const l of it.labels) {
        if (l.fixed) {
          boxes.push(boxOf(l, l.x, l.y));
          continue;
        }
        let best: [number, number] = [l.x, l.y];
        search: for (const r of [0, 14, 28, 42, 58, 74, 90]) {
          for (let k = 0; k < (r ? 12 : 1); k++) {
            const a = (k * Math.PI) / 6;
            const c: [number, number] = [l.x + r * Math.cos(a), l.y + r * Math.sin(a)];
            if (clear(boxOf(l, c[0], c[1]))) {
              best = c;
              break search;
            }
          }
        }
        l.x = best[0];
        l.y = best[1];
        boxes.push(boxOf(l, l.x, l.y));
      }
    }
  }
}
