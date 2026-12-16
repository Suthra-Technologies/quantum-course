/**
 * Teaching stages of the MasterClass board: purpose-built animated diagrams, one kind per teaching idea.
 * Each stage draws in an SVG of the given size and times every step to the scene's sentence cues (SceneTime),
 * so the picture changes exactly when the narration explains that step. Content comes from the scene data
 * (episode JSON); numbers shown are the scene's own numbers or computed from them.
 */
import React from 'react';
import { interpolate } from 'remotion';
import { Arrow, Card, Column, MatrixGrid, MC, Plane, PlaneGrid, SceneTime, T, TYPE_MC, cueAt, fitPlane, fitCode, fitSize, lerp, measure, prog, wrapText } from './kit';
import {
  AdiabaticGapStage,
  PhotonPolarizationStage,
  ProbabilityToolkitStage,
  SternGerlachStage,
} from './quantumStages';

export type StageProps = { t: SceneTime; w: number; h: number; scene: any; spec: any };

const ARROW_COLOR: Record<string, string> = { real: MC.cyan, imag: MC.violet, vec: MC.green, accent: MC.green, conj: MC.amber };
const colorOf = (c?: string): string => (c ? ((MC as Record<string, string>)[c] ?? c) : MC.text);
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

// ═══ A · concept: title ═══════════════════════════════════════════════════════════════════════════════════
export const TitleStage: React.FC<StageProps> = ({ t, w, h, scene, spec }) => {
  const p0 = prog(t, t.start, 24);
  // class-specific tiles / column only when the class's plan asks for them
  const tiles: Array<{ k: number; n: string; v: string }> = spec?.tiles ?? [];
  const column: string[] | undefined = spec?.column;
  const plain = !tiles.length && !column;
  const size = plain ? 78 : 60;
  const lines = wrapText(scene.title ?? '', size, w - 120, false, 700);
  const y0 = plain ? h / 2 - 40 - (lines.length - 1) * size * 0.6 : 170;
  const yEnd = y0 + (lines.length - 1) * size * 1.2;
  const pv = prog(t, cueAt(t, 2), 30);
  const rule = prog(t, t.start + 10, 30);
  return (
    <g>
      {lines.map((l, i) => <T key={i} x={w / 2} y={y0 + i * size * 1.2} size={size} weight={700} anchor="middle" opacity={p0}>{l}</T>)}
      {plain && <rect x={w / 2 - 110 * rule} y={yEnd + 40} width={220 * rule} height={5} rx={2.5} fill={MC.cyan} />}
      <T x={w / 2} y={yEnd + (plain ? 112 : 62)} size={plain ? 38 : TYPE_MC.subtitle} anchor="middle" color={MC.muted} opacity={p0}>{scene.subtitle ?? ''}</T>
      {tiles.map((tile, i) => {
        const p = prog(t, cueAt(t, tile.k), 22);
        const x = 120 + i * 360;
        return (
          <g key={i} opacity={p} transform={`translate(0 ${(1 - p) * 20})`}>
            <Card x={x} y={330} w={320} h={190} color={i ? MC.violet : MC.cyan} fill={0.08} />
            <T x={x + 160} y={400} size={TYPE_MC.label} anchor="middle" color={MC.muted}>{tile.n}</T>
            <T x={x + 160} y={480} size={64} weight={700} anchor="middle" color={i ? MC.violet : MC.cyan}>{tile.v}</T>
          </g>
        );
      })}
      {column && (
        <g opacity={pv}>
          <Column x={w - 260} y={430} entries={column} size={44} color={MC.green} open={pv} glow={pv} />
          <T x={w - 260} y={620} size={TYPE_MC.label} anchor="middle" color={MC.green} weight={600}>the vector</T>
          <T x={w - 260} y={660} size={TYPE_MC.small} anchor="middle" color={MC.muted}>one entry per possible result</T>
        </g>
      )}
      <T x={w / 2} y={h - 70} size={TYPE_MC.small} anchor="middle" color={MC.dim} opacity={p0}>{scene.badge ?? ''}</T>
    </g>
  );
};

// ═══ A · concept: one number → an ordered list ════════════════════════════════════════════════════════════
const Dial: React.FC<{ cx: number; cy: number; r: number; deg: number; len: number; color: string; name: string; p: number }> = ({ cx, cy, r, deg, len, color, name, p }) => {
  const a = (deg * Math.PI) / 180;
  const tx = cx + Math.cos(a) * r * len, ty = cy - Math.sin(a) * r * len;
  const arc = (d: number) => [cx + Math.cos((d * Math.PI) / 180) * 46, cy - Math.sin((d * Math.PI) / 180) * 46];
  const [ax, ay] = arc(deg);
  return (
    <g opacity={p}>
      <circle cx={cx} cy={cy} r={r} fill="none" stroke={MC.gridMajor} strokeWidth={2} strokeDasharray="6 8" />
      <line x1={cx - r - 14} y1={cy} x2={cx + r + 14} y2={cy} stroke={MC.axis} strokeWidth={2} />
      <line x1={cx} y1={cy + r + 14} x2={cx} y2={cy - r - 14} stroke={MC.axis} strokeWidth={2} />
      <Arrow x1={cx} y1={cy} x2={tx} y2={ty} color={color} p={p} width={5} />
      <path d={`M${cx + 46} ${cy} A46 46 0 0 0 ${ax} ${ay}`} fill="none" stroke={MC.amber} strokeWidth={3} />
      <T x={cx + 54} y={cy - 12} size={TYPE_MC.small} color={MC.amber}>angle</T>
      <T x={(cx + tx) / 2 - 18} y={(cy + ty) / 2 - 14} size={TYPE_MC.small} color={color} anchor="end">size</T>
      <T x={tx + 12} y={ty - 6} size={TYPE_MC.label} math color={color}>{name}</T>
    </g>
  );
};
export const ScalarToVectorStage: React.FC<StageProps> = ({ t, w, scene }) => {
  const p0 = prog(t, cueAt(t, 0), 22);
  const p1 = prog(t, cueAt(t, 1), 22);
  const p2 = prog(t, cueAt(t, 2), 30);
  const colX = w - 300;
  const L: string[] = scene.leftPoints ?? [];
  const R: string[] = scene.rightPoints ?? [];
  return (
    <g>
      <T x={70} y={90} size={TYPE_MC.subtitle} weight={600} color={MC.cyan} opacity={p0}>{scene.leftTitle ?? ''}</T>
      {L.map((s, i) => <T key={i} x={70} y={136 + i * 38} size={TYPE_MC.small} color={MC.muted} opacity={p0}>{`•  ${s}`}</T>)}
      <Dial cx={260} cy={360} r={120} deg={35} len={0.85} color={MC.cyan} name="z_0" p={p0} />
      <Dial cx={260} cy={650} r={120} deg={120} len={0.6} color={MC.violet} name="z_1" p={p1} />
      {/* both numbers move into one ordered column */}
      <g opacity={p2}>
        <Arrow x1={420} y1={360} x2={lerp(420, colX - 110, p2)} y2={lerp(360, 455, p2)} color={MC.dim} width={3} dash />
        <Arrow x1={420} y1={650} x2={lerp(420, colX - 110, p2)} y2={lerp(650, 545, p2)} color={MC.dim} width={3} dash />
        <Column x={colX} y={500} entries={['z_0', 'z_1']} size={58} entryColors={[MC.cyan, MC.violet]} color={MC.green} open={p2} glow={p2} />
        <T x={colX + 90} y={472} size={TYPE_MC.small} color={MC.muted}>entry 0  →  result 0</T>
        <T x={colX + 90} y={545} size={TYPE_MC.small} color={MC.muted}>entry 1  →  result 1</T>
        <T x={colX} y={300} size={TYPE_MC.subtitle} weight={600} anchor="middle" color={MC.green}>{scene.rightTitle ?? 'A vector'}</T>
        {R.map((s, i) => <T key={i} x={colX} y={680 + i * 38} size={TYPE_MC.small} anchor="middle" color={MC.muted}>{s}</T>)}
      </g>
    </g>
  );
};

// ═══ G · objectives / recap cards ════════════════════════════════════════════════════════════════════════
export const CardsStage: React.FC<StageProps> = ({ t, w, h, scene, spec }) => {
  // comparison: two cards, paired rows (row k appears when sentence k is spoken)
  if (scene.leftTitle || scene.rightTitle) {
    const cols: Array<[string, string[], string]> = [
      [scene.leftTitle ?? '', scene.leftPoints ?? [], MC.cyan],
      [scene.rightTitle ?? '', scene.rightPoints ?? [], MC.violet],
    ];
    const gw = 30, cw = (w - 120 - gw) / 2, PS = 34, LH = 46;
    const wrapped = cols.map(([, pts]) => pts.map((q) => wrapText(q, PS, cw - 110)));
    const rows = Math.max(...wrapped.map((c) => c.length));
    const rowH = Array.from({ length: rows }, (_, r) => Math.max(...wrapped.map((c) => (c[r]?.length ?? 0) * LH)) + 34);
    const ch = 140 + rowH.reduce((a, b) => a + b, 0);
    const y0 = Math.max(130, (h - ch) / 2);
    const p0 = prog(t, t.start, 20);
    return (
      <g>
        <T x={60} y={92} size={TYPE_MC.subtitle} weight={600} color={MC.muted} opacity={p0}>{spec.kicker ?? scene.heading ?? ''}</T>
        {cols.map(([title, , col], c) => {
          const x = 60 + c * (cw + gw);
          const p = prog(t, t.start + c * 24, 20);
          let y = y0 + 130;
          return (
            <g key={c} opacity={p} transform={`translate(0 ${(1 - p) * 16})`}>
              <Card x={x} y={y0} w={cw} h={ch} color={col} fill={0.08} edge={1.4} r={20} />
              <T x={x + 36} y={y0 + 70} size={fitSize(title, 42, cw - 72, false, 700)} weight={700} color={col}>{title}</T>
              {wrapped[c].map((ls, r) => {
                const pr = prog(t, cueAt(t, Math.min(r, t.cues.length - 1)) + c * 30, 20);
                const top = y;
                y += rowH[r];
                return (
                  <g key={r} opacity={pr}>
                    <circle cx={x + 48} cy={top - 2} r={7} fill={col} />
                    {ls.map((l, li) => <T key={li} x={x + 74} y={top + 10 + li * LH} size={PS}>{l}</T>)}
                  </g>
                );
              })}
            </g>
          );
        })}
      </g>
    );
  }

  const steps: string[] = scene.steps ?? scene.points ?? [];
  // scenes whose steps are formulas carry their wording in `notes`: formula large, wording below (never the same text twice)
  const noted = steps.length > 0 && scene.notes?.length === steps.length;
  const glyphs: string[] = spec.glyphs ?? (noted ? steps : []);
  const capts: string[] = spec.captions ?? (noted ? scene.notes : steps);
  const sc: number[] = scene.stageCues ?? steps.map((_, i) => i);
  const cols = steps.length > 4 ? 3 : 2;
  const rows = Math.max(1, Math.ceil(steps.length / cols));
  const gw = 34, cw = (w - 120 - gw * (cols - 1)) / cols, ch = Math.min(300, (h - 200 - gw * (rows - 1)) / rows);
  const colors = [MC.cyan, MC.violet, MC.blue, MC.green, MC.amber];
  const p0 = prog(t, t.start, 20);
  return (
    <g>
      <T x={60} y={92} size={TYPE_MC.subtitle} weight={600} color={MC.muted} opacity={p0}>{spec.kicker ?? ''}</T>
      {steps.map((s, i) => {
        const at = cueAt(t, sc[i] ?? i);
        const p = prog(t, at, 20);
        const nextAt = i + 1 < steps.length ? cueAt(t, sc[i + 1] ?? i + 1) : t.end;
        const active = t.frame >= at && t.frame < nextAt;
        const r = Math.floor(i / cols), c = i % cols;
        const inRow = r === rows - 1 ? steps.length - r * cols : cols;
        const x = 60 + c * (cw + gw) + ((cols - inRow) * (cw + gw)) / 2;
        const y = 140 + r * (ch + gw);
        const col = colors[i % colors.length];
        return (
          <g key={i} opacity={0.25 + 0.75 * p} transform={`translate(0 ${(1 - p) * 16})`}>
            <Card x={x} y={y} w={cw} h={ch} color={col} fill={active ? 0.16 : 0.06} edge={active ? 1.6 : 0.8} />
            <T x={x + 30} y={y + 50} size={TYPE_MC.small} color={col} weight={700}>{String(i + 1).padStart(2, '0')}</T>
            {glyphs[i] && <T x={x + cw / 2} y={y + ch * 0.46} size={fitSize(glyphs[i], 52, cw - 50, true)} anchor="middle" math color={col}>{glyphs[i]}</T>}
            {wrapText(capts[i] ?? s, 28, cw - 44).map((line, li, all) => (
              <T key={li} x={x + cw / 2} y={y + ch - 36 - (all.length - 1 - li) * 34} size={28} anchor="middle" color={MC.text} weight={500}>{line}</T>
            ))}
          </g>
        );
      })}
    </g>
  );
};

// ═══ B/E · entry-by-entry arithmetic (symbolic) ══════════════════════════════════════════════════════════
export const ColumnOpsStage: React.FC<StageProps> = ({ t, w }) => {
  const S = 42;
  const p0 = prog(t, cueAt(t, 0), 20), p1 = prog(t, cueAt(t, 1), 24), p2 = prog(t, cueAt(t, 2), 24), p3 = prog(t, cueAt(t, 3), 20);
  const hiTop = interpolate(t.frame, [cueAt(t, 1) + 20, cueAt(t, 1) + 40, cueAt(t, 1) + 60], [0, 1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  return (
    <g>
      <g opacity={p0}>
        <T x={60} y={80} size={TYPE_MC.label} color={MC.muted}>a vector is an ordered column</T>
        <T x={70} y={210} size={S} math>v =</T>
        <Column x={200} y={196} entries={['v_0', 'v_1']} size={S} />
        <T x={280} y={172} size={TYPE_MC.small} color={MC.dim}>← entry 0</T>
        <T x={280} y={226} size={TYPE_MC.small} color={MC.dim}>← entry 1</T>
      </g>
      <g opacity={p1}>
        <T x={60} y={350} size={TYPE_MC.label} color={MC.cyan}>add: matching entries</T>
        <Column x={110} y={470} entries={['u_0', 'u_1']} size={S} entryColors={[MC.cyan, MC.violet]} />
        <T x={190} y={485} size={S} math anchor="middle">+</T>
        <Column x={270} y={470} entries={['v_0', 'v_1']} size={S} entryColors={[MC.cyan, MC.violet]} />
        <T x={350} y={485} size={S} math anchor="middle">=</T>
        <Column x={520} y={470} entries={['u_0 + v_0', 'u_1 + v_1']} size={S} entryColors={[MC.cyan, MC.violet]} glow={hiTop} />
      </g>
      <g opacity={p2}>
        <T x={60} y={630} size={TYPE_MC.label} color={MC.amber}>scale: every entry by the same c</T>
        <T x={90} y={765} size={S} math color={MC.amber} anchor="middle">c</T>
        <T x={130} y={765} size={S} math anchor="middle">·</T>
        <Column x={200} y={750} entries={['v_0', 'v_1']} size={S} />
        <T x={280} y={765} size={S} math anchor="middle">=</T>
        <Column x={400} y={750} entries={['c v_0', 'c v_1']} size={S} entryColors={[MC.amber, MC.amber]} />
      </g>
      <T x={w / 2} y={880} size={TYPE_MC.small} anchor="middle" color={MC.violet} opacity={p3}>in quantum computing the entries may be complex, e.g. [1, i]</T>
    </g>
  );
};

// ═══ C · geometry: vectors on a plane (vector_plane scenes) ═════════════════════════════════════════════
type VArrowSpec = { label: string; x: number; y: number; color?: string; stage?: number; from?: [number, number]; thin?: boolean; hideAt?: number };
export const GeometryStage: React.FC<StageProps> = ({ t, w, h, scene, spec }) => {
  const arrows: VArrowSpec[] = spec.arrows ?? scene.arrows ?? [];
  const marks: any[] = spec.vmarks ?? scene.vmarks ?? [];
  if (arrows.length === 0 && marks.length === 0) {
    return <MathFormulaStage t={t} w={w} h={h} scene={scene} spec={spec} />;
  }
  const steps: string[] = scene.steps ?? [];
  const lineStages: number[] = scene.lineStages ?? steps.map((_: string, i: number) => i);
  const n = t.cues.length;
  // a stage starts with the first step that belongs to it (steps follow the sentences in order)
  const stageFrame = (st: number): number => {
    if (spec.cueOfStage) return cueAt(t, spec.cueOfStage[st] ?? spec.cueOfStage[spec.cueOfStage.length - 1]) + (spec.stageDelay?.[st] ?? 0);
    const k = lineStages.indexOf(st);
    const m = Math.max(1, steps.length);
    return cueAt(t, k >= 0 ? Math.floor((k * n) / m) : Math.min(n - 1, st));
  };
  const xs = arrows.flatMap((a) => [a.x + (a.from?.[0] ?? 0), a.from?.[0] ?? 0]);
  const ys = arrows.flatMap((a) => [a.y + (a.from?.[1] ?? 0), a.from?.[1] ?? 0]);
  if (marks.some((m) => m.kind === 'unitCircle' || m.kind === 'rotatingAxes')) xs.push(-1, 1), ys.push(-1, 1);
  const captions: Array<{ cue: number; text: string; color?: string }> = spec.captions ?? [];
  const box = { x: 40, y: spec.top ?? 40, w: w - 80, h: h - (spec.top ?? 40) - 60 - captions.length * 60 };
  const pl: Plane = fitPlane(xs, ys, box, 0.22);
  const O = pl.P(0, 0);
  const tip = (a: VArrowSpec) => pl.P(a.x + (a.from?.[0] ?? 0), a.y + (a.from?.[1] ?? 0));
  const byLabel = (l: string) => arrows.find((a) => a.label === l);
  const pg = prog(t, t.start, 20);

  // Label placement: every drawn line (axes, arrows at their final positions, mark lines) is an obstacle, as is
  // every label already placed. A label tries rings of spots around its anchor and takes the first clear one.
  const obstacles: Array<[number, number]> = [];
  const sample = (x1: number, y1: number, x2: number, y2: number) => {
    const n2 = Math.max(1, Math.ceil(Math.hypot(x2 - x1, y2 - y1) / 10));
    for (let i = 0; i <= n2; i++) obstacles.push([x1 + ((x2 - x1) * i) / n2, y1 + ((y2 - y1) * i) / n2]);
  };
  sample(pl.P(pl.x0, 0)[0], O[1], pl.P(pl.x1, 0)[0], O[1]);
  sample(O[0], pl.P(0, pl.y0)[1], O[0], pl.P(0, pl.y1)[1]);
  arrows.forEach((a) => {
    const [fx, fy] = a.from ? pl.P(a.from[0], a.from[1]) : O;
    const [tx, ty] = tip(a);
    sample(fx, fy, tx, ty);
  });
  if (marks.some((m) => m.kind === 'unitCircle')) {
    for (let d = 0; d < 360; d += 2) obstacles.push([O[0] + pl.k * Math.cos((d * Math.PI) / 180), O[1] + pl.k * Math.sin((d * Math.PI) / 180)]);
  }
  marks.filter((m) => m.kind === 'rotatingAxes').forEach((m) => {
    const R = pl.k * 1.25;
    [0, 90].forEach((d) => {
      const a2 = (((m.angle ?? 45) + d) * Math.PI) / 180;
      sample(O[0] - R * Math.cos(a2), O[1] + R * Math.sin(a2), O[0] + R * Math.cos(a2), O[1] - R * Math.sin(a2));
    });
  });
  const placed: Array<[number, number, number, number]> = [];
  /** returns the start-anchored baseline position of a label placed near (ax, ay) */
  const labelAt = (ax: number, ay: number, s: string, size: number): [number, number] => {
    const wdt = measure(s, size, true, 600);
    const boxAt = (cx: number, cy: number): [number, number, number, number] => [cx - wdt / 2 - 4, cy - size * 0.55, cx + wdt / 2 + 4, cy + size * 0.45];
    const clear = (b: [number, number, number, number]) =>
      b[0] > 4 && b[2] < w - 4 && b[1] > 4 && b[3] < h - 4 &&
      !obstacles.some(([px, py]) => px > b[0] && px < b[2] && py > b[1] && py < b[3]) &&
      !placed.some((o) => b[0] < o[2] && b[2] > o[0] && b[1] < o[3] && b[3] > o[1]);
    for (const r of [0.85, 1.2, 1.7, 2.4, 3.2].map((q) => size * q + wdt / 2)) {
      for (let k2 = 0; k2 < 16; k2++) {
        const a2 = (k2 * Math.PI) / 8 - Math.PI / 4;
        const cx = ax + r * Math.cos(a2), cy = ay + r * Math.sin(a2) * 0.7;
        const b = boxAt(cx, cy);
        if (clear(b)) {
          placed.push(b);
          return [cx - wdt / 2, cy + size * 0.32];
        }
      }
    }
    const lx = Math.max(8, Math.min(w - wdt - 8, ax + 20));
    placed.push(boxAt(lx + wdt / 2, ay));
    return [lx, ay + size * 0.32];
  };

  const nodes: React.ReactNode[] = [];
  let ucLabel = 0;
  const stagesSorted = [...new Set([...arrows.map((a) => a.stage ?? 0), ...marks.map((m) => m.stage ?? 0)])].sort((a, b) => a - b);
  for (const st of stagesSorted) {
    const f0 = stageFrame(st);
    for (const m of marks.filter((m) => (m.stage ?? 0) === st && m.kind === 'unitCircle')) {
      const p = prog(t, f0, 26);
      nodes.push(<circle key={`uc${st}`} cx={O[0]} cy={O[1]} r={pl.k} fill="none" stroke={MC.dim} strokeWidth={2.5} strokeDasharray="10 9" opacity={p} />);
      ucLabel = p;
    }
    arrows.filter((a) => (a.stage ?? 0) === st).forEach((a, i) => {
      const col = ARROW_COLOR[a.color ?? 'real'] ?? MC.cyan;
      const grow = prog(t, f0 + i * 8, 22);
      const gone = a.hideAt !== undefined ? 1 - prog(t, stageFrame(a.hideAt), 16) : 1;
      const [tx, ty] = tip(a);
      let x1 = O[0], y1 = O[1], x2 = tx, y2 = ty;
      if (a.from) {
        // head-to-tail: drawn at the origin first, then slides so its tail sits on the first arrow's tip
        const [fx, fy] = pl.P(a.from[0], a.from[1]);
        const slide = prog(t, f0 + 30, 30);
        const [ox2, oy2] = pl.P(a.x, a.y);
        x1 = lerp(O[0], fx, slide); y1 = lerp(O[1], fy, slide);
        x2 = lerp(ox2, tx, slide); y2 = lerp(oy2, ty, slide);
        if (slide > 0 && slide < 1) nodes.push(<Arrow key={`g${a.label}`} x1={O[0]} y1={O[1]} x2={ox2} y2={oy2} color={col} width={3} opacity={0.25 * (1 - slide)} dash />);
      }
      nodes.push(<Arrow key={`a${a.label}${st}`} x1={x1} y1={y1} x2={x2} y2={y2} color={col} width={a.thin ? 3.5 : 6} p={grow} opacity={gone} />);
      // anchor the label at the arrow's final tip (it does not jump while a head-to-tail arrow slides)
      const [px, py] = labelAt(tx, ty, a.label, 34);
      nodes.push(<T key={`l${a.label}${st}`} x={px} y={py} size={34} math color={col} opacity={grow * gone} weight={600}>{a.label}</T>);
    });
    for (const m of marks.filter((m) => (m.stage ?? 0) === st && m.kind !== 'unitCircle')) {
      const p = prog(t, f0 + 20, 30);
      const gone = m.hideAt !== undefined ? 1 - prog(t, stageFrame(m.hideAt), 16) : 1;
      if (m.kind === 'rotatingAxes') {
        const ang = ((m.angle ?? 45) * p * Math.PI) / 180;
        const R = pl.k * 1.25;
        const ends = [ang, ang + Math.PI / 2].map((a2) => [O[0] + R * Math.cos(a2), O[1] - R * Math.sin(a2), O[0] - R * Math.cos(a2), O[1] + R * Math.sin(a2)]);
        nodes.push(
          <g key={`ra${st}`} opacity={Math.min(1, p * 3) * gone}>
            {ends.map(([x1, y1, x2, y2], i) => <line key={i} x1={x2} y1={y2} x2={x1} y2={y1} stroke={MC.violet} strokeWidth={3} strokeDasharray="12 10" />)}
            {(m.names ?? []).map((nm: string, i: number) => {
              const [ex, ey] = ends[i];
              return <T key={`n${i}`} x={ex + (i ? -12 : 10)} y={ey - 12} size={26} color={MC.violet} anchor={i ? 'end' : 'start'} opacity={p}>{nm}</T>;
            })}
            <T x={O[0] + 70} y={O[1] - 18} size={TYPE_MC.small} color={MC.violet} opacity={p}>{`${Math.round((m.angle ?? 45) * p)}°`}</T>
          </g>,
        );
      }
      if (m.kind === 'rightAngle' || m.kind === 'angle') {
        const A = byLabel(m.a), B = byLabel(m.b);
        if (!A || !B) continue;
        const aa = Math.atan2(A.y, A.x), bb = Math.atan2(B.y, B.x);
        const r = 44;
        const u = (ang: number, d: number): [number, number] => [O[0] + d * Math.cos(ang), O[1] - d * Math.sin(ang)];
        const pa = u(aa, r), pb = u(bb, r), pc: [number, number] = [pa[0] + pb[0] - O[0], pa[1] + pb[1] - O[1]];
        const shape = m.kind === 'rightAngle'
          ? <path d={`M${pa[0]} ${pa[1]} L${pc[0]} ${pc[1]} L${pb[0]} ${pb[1]}`} fill="none" stroke={MC.amber} strokeWidth={3} />
          : <path d={`M${u(aa, 64)[0]} ${u(aa, 64)[1]} A64 64 0 0 ${bb > aa ? 0 : 1} ${u(bb, 64)[0]} ${u(bb, 64)[1]}`} fill="none" stroke={MC.amber} strokeWidth={3} />;
        const mid = u((aa + bb) / 2, 70);
        const [lx2, ly2] = m.label ? labelAt(mid[0], mid[1], m.label, 28) : [0, 0];
        nodes.push(
          <g key={`m${m.kind}${m.a}${m.b}`} opacity={p * gone}>
            {shape}
            {m.label && <T x={lx2} y={ly2} size={28} math color={MC.amber}>{m.label}</T>}
          </g>,
        );
      }
      if (m.kind === 'projection') {
        const A = byLabel(m.a), B = byLabel(m.b);
        if (!A || !B) continue;
        const bl = Math.hypot(B.x, B.y) || 1;
        const dot = (A.x * B.x + A.y * B.y) / bl;
        const foot = pl.P((dot * B.x) / bl, (dot * B.y) / bl);
        const [ax, ay] = pl.P(A.x, A.y);
        const [plx, ply] = m.label ? labelAt(foot[0], foot[1], m.label, 28) : [0, 0];
        nodes.push(
          <g key={`p${m.a}${m.b}`} opacity={gone}>
            <line x1={ax} y1={ay} x2={lerp(ax, foot[0], p)} y2={lerp(ay, foot[1], p)} stroke={MC.green} strokeWidth={3} strokeDasharray="10 8" />
            {/* the shadow on the basis vector: its length is the overlap */}
            <line x1={O[0]} y1={O[1]} x2={lerp(O[0], foot[0], p)} y2={lerp(O[1], foot[1], p)} stroke={MC.green} strokeWidth={14} strokeLinecap="round" opacity={0.35} />
            <circle cx={foot[0]} cy={foot[1]} r={8 * p} fill={MC.green} />
            {m.label && <T x={plx} y={ply} size={28} math color={MC.green} opacity={p}>{m.label}</T>}
          </g>,
        );
      }
    }
  }
  // placed last, so it takes a spot the arrow labels left free
  if (marks.some((m) => m.kind === 'unitCircle')) {
    const [ux, uy] = labelAt(O[0] - pl.k * 0.71, O[1] + pl.k * 0.71, 'length 1', TYPE_MC.small);
    nodes.push(<T key="ucl" x={ux} y={uy} size={TYPE_MC.small} color={MC.dim} opacity={ucLabel}>length 1</T>);
  }
  return (
    <g>
      <PlaneGrid pl={pl} p={pg} xName={spec.xName} yName={spec.yName} />
      {nodes}
      {captions.map((c, i) => (
        <T key={`cap${i}`} x={w / 2} y={h - 40 - (captions.length - 1 - i) * 56} size={fitSize(c.text, 38, w - 80, true, 600)} math anchor="middle" weight={600} color={colorOf(c.color ?? 'green')} opacity={prog(t, cueAt(t, c.cue), 22)}>{c.text}</T>
      ))}
    </g>
  );
};

// ═══ C · kets ═════════════════════════════════════════════════════════════════════════════════════════════
export const KetNamesStage: React.FC<StageProps> = ({ t, w }) => {
  const p1 = prog(t, cueAt(t, 1), 26), p2 = prog(t, cueAt(t, 2), 26), p3 = prog(t, cueAt(t, 3), 40);
  const morph = (p: number) => clamp01((p - 0.35) / 0.65);
  const pl = fitPlane([1.15], [1.15], { x: w - 330, y: 90, w: 290, h: 330 }, 0.15);
  const O = pl.P(0, 0);
  // transpose: a row [1, 0] stands up into a column
  const rowY = 760, cx = 300;
  const ent = ['1', '0'];
  return (
    <g>
      <T x={60} y={80} size={TYPE_MC.label} color={MC.violet} opacity={prog(t, cueAt(t, 0), 20)}>a ket |…⟩ is a name for a column</T>
      {[{ p: p1, y: 250, e: ['1', '0'], name: '|0⟩', col: MC.cyan }, { p: p2, y: 500, e: ['0', '1'], name: '|1⟩', col: MC.violet }].map((r, i) => (
        <g key={i} opacity={r.p}>
          <T x={110} y={r.y + 20} size={60} math color={r.col} weight={600} anchor="middle" opacity={morph(r.p)}>{r.name}</T>
          <T x={190} y={r.y + 18} size={48} math anchor="middle" opacity={morph(r.p)}>=</T>
          <Column x={lerp(110, 290, morph(r.p))} y={r.y} entries={r.e} size={48} color={MC.text} />
        </g>
      ))}
      <g opacity={Math.max(p1, p2)}>
        <PlaneGrid pl={pl} p={1} />
        <Arrow x1={O[0]} y1={O[1]} x2={pl.P(1, 0)[0]} y2={pl.P(1, 0)[1]} color={MC.cyan} p={p1} />
        <T x={pl.P(1, 0)[0] - 10} y={pl.P(1, 0)[1] + 44} size={34} math color={MC.cyan} opacity={p1}>|0⟩</T>
        <Arrow x1={O[0]} y1={O[1]} x2={pl.P(0, 1)[0]} y2={pl.P(0, 1)[1]} color={MC.violet} p={p2} />
        <T x={pl.P(0, 1)[0] + 16} y={pl.P(0, 1)[1] + 30} size={34} math color={MC.violet} opacity={p2}>|1⟩</T>
      </g>
      <g opacity={clamp01(p3 * 3)}>
        <T x={60} y={rowY - 120} size={TYPE_MC.label} color={MC.amber}>ᵀ: stand the row up as a column</T>
        {ent.map((e, i) => {
          const x = lerp(cx - 40 + i * 80, cx, p3);
          const y = lerp(rowY, rowY - 30 + i * 60, p3);
          return <T key={i} x={x} y={y + 16} size={46} math anchor="middle">{e}</T>;
        })}
        <T x={cx - 105} y={rowY + 16} size={46} math opacity={1 - p3}>[</T>
        <T x={cx + 85} y={rowY + 16} size={46} math opacity={1 - p3}>]</T>
        <T x={cx + 104} y={rowY - 12} size={30} math color={MC.amber} opacity={1 - p3}>T</T>
        <g opacity={p3}><Column x={cx} y={rowY} entries={['', '']} size={46} width={90} color={MC.amber} /></g>
        <T x={cx + 160} y={rowY + 16} size={TYPE_MC.small} color={MC.dim} opacity={p3}>[1, 0]ᵀ = |0⟩</T>
      </g>
    </g>
  );
};

export const KetCombineStage: React.FC<StageProps> = ({ t, w }) => {
  const p0 = prog(t, cueAt(t, 0), 20), p1 = prog(t, cueAt(t, 1), 24), p2 = prog(t, cueAt(t, 2), 24), p3 = prog(t, cueAt(t, 3), 34);
  const S = 44;
  return (
    <g>
      <T x={w / 2} y={110} size={50} math anchor="middle" opacity={p0}>|ψ⟩ = 0.6|0⟩ + 0.8i|1⟩</T>
      <g opacity={p1}>
        <T x={90} y={318} size={S} math color={MC.cyan} anchor="middle">0.6</T>
        <T x={150} y={318} size={S} math anchor="middle">·</T>
        <Column x={220} y={300} entries={['1', '0']} size={S} />
        <T x={300} y={318} size={S} math anchor="middle">=</T>
        <Column x={400} y={300} entries={['0.6', '0']} size={S} entryColors={[MC.cyan, MC.dim]} />
      </g>
      <g opacity={p2}>
        <T x={90} y={548} size={S} math color={MC.violet} anchor="middle">0.8i</T>
        <T x={150} y={548} size={S} math anchor="middle">·</T>
        <Column x={220} y={530} entries={['0', '1']} size={S} />
        <T x={300} y={548} size={S} math anchor="middle">=</T>
        <Column x={400} y={530} entries={['0', '0.8i']} size={S} entryColors={[MC.dim, MC.violet]} />
      </g>
      <g opacity={p3}>
        <T x={180} y={788} size={S} math anchor="middle">|ψ⟩ =</T>
        <Column x={400} y={770} entries={['0.6', '0.8i']} size={S + 6} entryColors={[MC.cyan, MC.violet]} color={MC.green} glow={p3} />
        {/* the two entries travel down from the partial results */}
        {p3 < 1 && <T x={400} y={lerp(300, 750, p3)} size={S} math anchor="middle" color={MC.cyan} opacity={1 - p3}>0.6</T>}
        {p3 < 1 && <T x={400} y={lerp(560, 815, p3)} size={S} math anchor="middle" color={MC.violet} opacity={1 - p3}>0.8i</T>}
        <T x={400} y={884} size={TYPE_MC.small} anchor="middle" color={MC.muted}>add entry by entry</T>
      </g>
    </g>
  );
};

// ═══ D · application: squared amplitudes are probabilities ═══════════════════════════════════════════════
export const ProbabilityStage: React.FC<StageProps> = ({ t, w, scene }) => {
  const bars: Array<{ label: string; value: number }> = scene.bars ?? [];
  // this picture is for one two-result state; anything else is drawn as plain bars
  if (bars.length !== 2 || Math.abs(bars[0].value + bars[1].value - 1) > 0.01) return <BarsStage t={t} w={w} h={920} scene={scene} spec={{}} />;
  const amps = bars.map((b) => Math.sqrt(b.value));
  const p0 = prog(t, cueAt(t, 0), 20), p1 = prog(t, cueAt(t, 1), 30), p2 = prog(t, cueAt(t, 2), 30);
  const base = 560, H = 360;
  const cols = [MC.cyan, MC.violet];
  const fmt = (v: number) => String(+v.toFixed(2));
  // stacked bar: 50/50 first ("not only 50/50"), then the real split
  const split = lerp(0.5, bars[0]?.value ?? 0.5, p2);
  const sx = 100, sw = w - 200;
  return (
    <g>
      <T x={w / 2} y={90} size={40} math anchor="middle" opacity={p0}>{(scene.subheading ?? '').split(':')[0]}</T>
      {bars.map((b, i) => {
        const x = 160 + i * 190;
        const ah = amps[i] * H;
        return (
          <g key={`a${i}`} opacity={p1}>
            <rect x={x} y={base - ah * p1} width={110} height={ah * p1} rx={8} fill={cols[i]} opacity={0.35} stroke={cols[i]} strokeWidth={2} />
            <T x={x + 55} y={base - ah - 16} size={34} math anchor="middle" color={cols[i]}>{fmt(amps[i])}</T>
            <T x={x + 55} y={base + 40} size={TYPE_MC.small} anchor="middle" color={MC.muted}>{b.label}</T>
          </g>
        );
      })}
      <T x={300} y={170} size={TYPE_MC.label} anchor="middle" color={MC.muted} opacity={p1}>amplitude</T>
      <g opacity={p1}>
        <Arrow x1={560} y1={380} x2={700} y2={380} color={MC.amber} width={4} />
        <T x={630} y={350} size={34} math anchor="middle" color={MC.amber}>|·|²</T>
      </g>
      {bars.map((b, i) => {
        const x = 760 + i * 190;
        const bh = b.value * H;
        const p = prog(t, cueAt(t, 1 + i), 30);
        return (
          <g key={`p${i}`} opacity={p}>
            <rect x={x} y={base - bh * p} width={110} height={bh * p} rx={8} fill={cols[i]} opacity={0.85} />
            <T x={x + 55} y={base - bh - 16} size={34} math anchor="middle" color={cols[i]} weight={700}>{fmt(b.value)}</T>
            <T x={x + 55} y={base + 40} size={TYPE_MC.small} anchor="middle" color={MC.muted}>{b.label}</T>
          </g>
        );
      })}
      <T x={900} y={170} size={TYPE_MC.label} anchor="middle" color={MC.muted} opacity={p1}>probability</T>
      <g opacity={p0}>
        <rect x={sx} y={700} width={sw * split} height={64} rx={10} fill={cols[0]} opacity={0.8} />
        <rect x={sx + sw * split} y={700} width={sw * (1 - split)} height={64} rx={10} fill={cols[1]} opacity={0.8} />
        <T x={sx + (sw * split) / 2} y={744} size={30} anchor="middle" weight={700} color={MC.bg}>{fmt(split)}</T>
        <T x={sx + sw * split + (sw * (1 - split)) / 2} y={744} size={30} anchor="middle" weight={700} color={MC.bg}>{fmt(1 - split)}</T>
        <T x={w / 2} y={830} size={34} math anchor="middle" color={MC.green} opacity={p2}>{`${fmt(bars[0]?.value ?? 0)} + ${fmt(bars[1]?.value ?? 0)} = 1`}</T>
        <T x={w / 2} y={876} size={TYPE_MC.small} anchor="middle" color={MC.muted} opacity={p2}>{scene.caption ?? ''}</T>
      </g>
    </g>
  );
};

// ═══ C · basis and (in)dependence ══════════════════════════════════════════════════════════════════════════
export const BasisStage: React.FC<StageProps> = ({ t, w, h }) => {
  const pl = fitPlane([-0.4, 2.2], [-0.4, 1.8], { x: 40, y: 60, w: w - 80, h: h - 220 }, 0.12);
  const O = pl.P(0, 0);
  const p0 = prog(t, cueAt(t, 0), 24), p1 = prog(t, cueAt(t, 1), 30), p2 = prog(t, cueAt(t, 2), 30), p3 = prog(t, cueAt(t, 3), 20);
  const v: [number, number] = [1.7, 1.3];
  const lattice: React.ReactNode[] = [];
  for (let k = -1; k <= 3; k++) {
    lattice.push(<line key={`h${k}`} x1={pl.P(-0.5, k * 0.5)[0]} y1={pl.P(-0.5, k * 0.5)[1]} x2={pl.P(2.4, k * 0.5)[0]} y2={pl.P(2.4, k * 0.5)[1]} stroke={MC.violet} strokeOpacity={0.18} strokeWidth={1.5} />);
    lattice.push(<line key={`v${k}`} x1={pl.P(k * 0.5, -0.5)[0]} y1={pl.P(k * 0.5, -0.5)[1]} x2={pl.P(k * 0.5, 2)[0]} y2={pl.P(k * 0.5, 2)[1]} stroke={MC.cyan} strokeOpacity={0.18} strokeWidth={1.5} />);
  }
  const V = pl.P(v[0], v[1]), A = pl.P(v[0], 0);
  return (
    <g>
      <PlaneGrid pl={pl} p={p0} unitStep={5} />
      <g opacity={p0 * 0.9}>{lattice}</g>
      <Arrow x1={O[0]} y1={O[1]} x2={pl.P(1, 0)[0]} y2={pl.P(1, 0)[1]} color={MC.cyan} p={p0} width={6} />
      <T x={pl.P(1, 0)[0] - 26} y={pl.P(1, 0)[1] - 20} size={34} math color={MC.cyan} opacity={p0}>|0⟩</T>
      <Arrow x1={O[0]} y1={O[1]} x2={pl.P(0, 1)[0]} y2={pl.P(0, 1)[1]} color={MC.violet} p={p0} width={6} />
      <T x={pl.P(0, 1)[0] - 64} y={pl.P(0, 1)[1] + 10} size={34} math color={MC.violet} opacity={p0}>|1⟩</T>
      {/* any vector: one way only, a|0⟩ + b|1⟩ */}
      <g opacity={p1}>
        <Arrow x1={O[0]} y1={O[1]} x2={V[0]} y2={V[1]} color={MC.green} width={5} p={p1} />
        <line x1={O[0]} y1={O[1] + 6} x2={A[0]} y2={A[1] + 6} stroke={MC.cyan} strokeWidth={4} strokeDasharray="10 8" opacity={p1} />
        <line x1={A[0]} y1={A[1]} x2={V[0]} y2={V[1]} stroke={MC.violet} strokeWidth={4} strokeDasharray="10 8" opacity={p1} />
        <T x={(O[0] + A[0]) / 2} y={A[1] + 48} size={30} math anchor="middle" color={MC.cyan}>a|0⟩</T>
        <T x={A[0] + 14} y={(A[1] + V[1]) / 2 + 10} size={30} math color={MC.violet}>b|1⟩</T>
        <T x={V[0] + 12} y={V[1] - 12} size={34} math color={MC.green}>v</T>
      </g>
      <g opacity={p2}>
        <line x1={pl.P(-0.5, 0)[0]} y1={O[1] - 3} x2={pl.P(2.4, 0)[0]} y2={O[1] - 3} stroke={MC.cyan} strokeWidth={8} strokeOpacity={0.25} />
        <T x={60} y={h - 120} size={TYPE_MC.small} color={MC.muted}>{"|1⟩ is not on |0⟩'s line: neither is built from the other"}</T>
      </g>
      <g opacity={p3}>
        <Card x={w - 330} y={h - 110} w={290} h={70} color={MC.green} fill={0.12} />
        <T x={w - 185} y={h - 64} size={TYPE_MC.small} anchor="middle" color={MC.green} weight={600}>2 vectors · dimension 2</T>
      </g>
    </g>
  );
};

export const DependentStage: React.FC<StageProps> = ({ t, w, h }) => {
  const pl = fitPlane([-0.6, 2.4], [-0.8, 2.4], { x: 40, y: 60, w: w - 80, h: h - 200 }, 0.1);
  const O = pl.P(0, 0);
  const p1 = prog(t, cueAt(t, 1), 30), p2 = prog(t, cueAt(t, 2), 30), p3 = prog(t, cueAt(t, 3), 24);
  const a = pl.P(1, 1), b = pl.P(2, 2);
  const stretch = prog(t, cueAt(t, 1) + 26, 34);
  const q = pl.P(1.6, -0.5);
  return (
    <g>
      <PlaneGrid pl={pl} p={1} />
      <g opacity={p2}>
        <line x1={pl.P(-0.6, -0.6)[0]} y1={pl.P(-0.6, -0.6)[1]} x2={pl.P(2.4, 2.4)[0]} y2={pl.P(2.4, 2.4)[1]} stroke={MC.amber} strokeWidth={10} strokeOpacity={0.22} />
        <T x={w - 40} y={50} size={TYPE_MC.small} anchor="end" color={MC.amber}>everything they build lies on this line</T>
      </g>
      <Arrow x1={O[0]} y1={O[1]} x2={lerp(a[0], b[0], stretch)} y2={lerp(a[1], b[1], stretch)} color={MC.amber} width={5} p={p1} opacity={0.9} />
      <Arrow x1={O[0]} y1={O[1]} x2={a[0]} y2={a[1]} color={MC.cyan} width={7} p={p1} />
      <T x={a[0] + 22} y={a[1] + 34} size={34} math color={MC.cyan} opacity={p1}>[1, 1]</T>
      <T x={b[0] - 30} y={b[1] + 6} size={34} math anchor="end" color={MC.amber} opacity={stretch}>[2, 2] = 2 × [1, 1]</T>
      <g opacity={p3}>
        <circle cx={q[0]} cy={q[1]} r={9} fill={MC.pink} />
        <T x={w - 40} y={q[1] + 46} size={TYPE_MC.small} anchor="end" color={MC.pink}>off the line: cannot be built</T>
        <Card x={60} y={h - 110} w={360} h={70} color={MC.pink} fill={0.12} />
        <T x={240} y={h - 64} size={TYPE_MC.small} anchor="middle" color={MC.pink} weight={600}>dependent: not a basis</T>
      </g>
    </g>
  );
};

// ═══ D · dimension doubles: basis states as boxes (not drawable directions) ══════════════════════════════
const bits = (n: number) => Array.from({ length: 2 ** n }, (_, i) => i.toString(2).padStart(n, '0'));
export const DoublingStage: React.FC<StageProps> = ({ t, w, h, scene, spec }) => {
  const only: number | undefined = spec.only;
  const rows = only ? [only] : [1, 2, 3, 4];
  const colors = [MC.cyan, MC.violet, MC.blue, MC.green];
  return (
    <g>
      {rows.map((nq, r) => {
        const at = only ? cueAt(t, 1) : cueAt(t, r);
        const p = prog(t, at, 22);
        const labels = bits(nq);
        const big = !!only;
        // beside the notepad (narrow stage) the row label goes above its boxes and the boxes shrink to fit
        const narrow = w < 1000;
        let bw = big ? 120 : nq === 4 ? 52 : 92;
        let gap = big ? 16 : nq === 4 ? 4 : 12;
        // beside the notepad the 16 four-qubit boxes wrap onto two lines of 8 so their labels stay readable (QJ-08)
        const perLine = narrow && !big && labels.length > 8 ? 8 : labels.length;
        if (narrow) {
          gap = big ? 12 : 8;
          bw = Math.min(big ? 120 : 92, Math.floor((w - 80) / perLine - gap));
        }
        const bh = big ? Math.min(120, bw + 10) : narrow ? (perLine < labels.length ? 52 : 60) : 92;
        const y = big ? 330 : narrow ? 110 + r * 180 : 90 + r * 190;
        const x0 = big || narrow ? (w - (bw + gap) * perLine + gap) / 2 : Math.min(330, w - 30 - (bw + gap) * labels.length);
        const fs = narrow && !big ? Math.min(24, bw * 0.3) : big ? Math.min(34, bw * 0.32) : nq === 4 ? Math.min(17, bw * 0.4) : Math.min(24, bw * 0.3);
        const bx = (i: number) => x0 + (i % perLine) * (bw + gap);
        const by = (i: number) => y + Math.floor(i / perLine) * (bh + 8);
        const col = colors[(nq - 1) % 4];
        return (
          <g key={nq} opacity={p}>
            {!big && !narrow && <T x={40} y={y + 44} size={TYPE_MC.label} weight={600} color={col}>{`${nq} qubit${nq > 1 ? 's' : ''}`}</T>}
            {!big && !narrow && <T x={40} y={y + 84} size={TYPE_MC.small} math color={MC.muted}>{`2^${nq} = ${2 ** nq} entries`}</T>}
            {!big && narrow && <T x={40} y={y - 18} size={TYPE_MC.small} weight={600} color={col}>{`${nq} qubit${nq > 1 ? 's' : ''}`}</T>}
            {!big && narrow && <T x={w - 40} y={y - 18} size={TYPE_MC.small} math anchor="end" color={MC.muted}>{`2^${nq} = ${2 ** nq} entries`}</T>}
            {labels.map((lb, i) => {
              // in the 3-qubit focus, labels count up from 000 to 111 across the next sentences
              const pi = big ? prog(t, lerp(cueAt(t, 1), cueAt(t, 2) + 20, i / labels.length), 10) : prog(t, at + i * 2, 10);
              return (
                <g key={lb} opacity={pi}>
                  <rect x={bx(i)} y={by(i)} width={bw} height={bh} rx={narrow ? 6 : 10} fill={col} fillOpacity={0.12} stroke={col} strokeWidth={2} />
                  <T x={bx(i) + bw / 2} y={by(i) + bh / 2 + fs * 0.35} size={fs} anchor="middle" math color={MC.text}>{lb}</T>
                </g>
              );
            })}
            {!big && !narrow && r > 0 && <T x={300} y={y - 30} size={TYPE_MC.small} color={MC.amber} anchor="end">× 2</T>}
            {!big && narrow && r > 0 && <T x={w / 2} y={y - 18} size={TYPE_MC.small} color={MC.amber} anchor="middle">× 2</T>}
          </g>
        );
      })}
      {only ? (
        <g opacity={prog(t, cueAt(t, 3), 22)}>
          <T x={w / 2} y={600} size={60} math anchor="middle" color={MC.green} weight={600}>2³ = 8 entries</T>
          <T x={w / 2} y={660} size={TYPE_MC.small} anchor="middle" color={MC.muted}>every 3-bit string labels one basis state</T>
        </g>
      ) : (
        (() => {
          const cap = `General pure-state vector size: 2ⁿ complex amplitudes (each box = one basis state).  ${scene.caption ?? ''}`.trim();
          // beside the notepad the caption wraps onto two lines instead of running off the board
          const lines = w < 1000 ? wrapText(cap, TYPE_MC.small, w - 80) : [cap];
          return lines.map((l, li) => (
            <T key={li} x={w / 2} y={h - 50 - (lines.length - 1 - li) * TYPE_MC.small * 1.3} size={TYPE_MC.small} anchor="middle" color={MC.muted} opacity={prog(t, cueAt(t, 3) + 30, 20)}>{l}</T>
          ));
        })()
      )}
    </g>
  );
};

// ═══ B/E · inner product: conjugate, multiply pairwise, add ══════════════════════════════════════════════
export const InnerProductStage: React.FC<StageProps> = ({ t, w, spec }) => {
  const numeric = spec.variant === 'numeric';
  const S = 44;
  // cue plan: symbolic 0 intro,1 notation,2 conjugate,3 multiply,4 add | numeric 0 conjugate,1 multiply,2 add,3 size,4 warning
  const c = numeric ? { show: 0, conj: 0, mult: 1, add: 2, size: 3, warn: 4 } : { show: 0, conj: 2, mult: 3, add: 4, size: -1, warn: -1 };
  const pShow = prog(t, cueAt(t, c.show), 20);
  const pConj = prog(t, cueAt(t, c.conj) + (numeric ? 10 : 0), 26);
  const pMult = prog(t, cueAt(t, c.mult), 30);
  const pAdd = prog(t, cueAt(t, c.add), 30);
  const pSize = c.size >= 0 ? prog(t, cueAt(t, c.size), 26) : 0;
  const pWarn = c.warn >= 0 ? prog(t, cueAt(t, c.warn), 20) : 0;
  const a = numeric ? ['1', 'i'] : ['a_0', 'a_1'];
  const aStar = numeric ? ['1', '−i'] : ['a_0*', 'a_1*'];
  const b = numeric ? ['1', '1'] : ['b_0', 'b_1'];
  const prod = numeric ? ['1 · 1 = 1', '(−i) · 1 = −i'] : ['a_0* b_0', 'a_1* b_1'];
  const ax = 110, bx = 270, px = 390, cy = 330;
  const rowY = (i: number) => cy - 28 + i * 55 + 15;
  return (
    <g>
      {!numeric && <T x={w / 2} y={100} size={60} math anchor="middle" color={MC.cyan} opacity={prog(t, cueAt(t, 1), 20)}>⟨a|b⟩</T>}
      {!numeric && <T x={w / 2} y={150} size={TYPE_MC.small} anchor="middle" color={MC.muted} opacity={pShow}>how much two vectors overlap</T>}
      {numeric && <T x={w / 2} y={100} size={TYPE_MC.label} anchor="middle" math color={MC.muted} opacity={pShow}>a = [1, i]/√2,   b = [1, 1]/√2</T>}
      <g opacity={pShow}>
        <T x={ax} y={cy - 110} size={TYPE_MC.label} anchor="middle" color={pConj > 0.5 ? MC.violet : MC.text} math>{pConj > 0.5 ? 'a*' : 'a'}</T>
        <Column x={ax} y={cy} entries={pConj > 0.5 ? aStar : a} size={S} entryColors={pConj > 0.5 ? [MC.violet, MC.violet] : undefined} color={pConj > 0.5 ? MC.violet : MC.text} glow={interpolate(pConj, [0, 0.5, 1], [0, 1, 0.3])} />
        <T x={bx} y={cy - 110} size={TYPE_MC.label} anchor="middle" math>b</T>
        <Column x={bx} y={cy} entries={b} size={S} />
      </g>
      {pWarn > 0 && (
        <g opacity={pWarn}>
          <circle cx={ax} cy={cy} r={95} fill="none" stroke={MC.amber} strokeWidth={4} strokeDasharray="8 8" />
          <T x={24} y={cy + 145} size={TYPE_MC.small} color={MC.amber} weight={600}>don’t forget to conjugate!</T>
        </g>
      )}
      <g opacity={pMult}>
        {[0, 1].map((i) => (
          <g key={i} opacity={prog(t, cueAt(t, c.mult) + i * 14, 20)}>
            <line x1={ax + 50} y1={rowY(i) - 14} x2={bx - 50} y2={rowY(i) - 14} stroke={i ? MC.violet : MC.cyan} strokeWidth={3} strokeDasharray="6 6" />
            <T x={bx + 62} y={rowY(i)} size={34} math color={i ? MC.violet : MC.cyan}>→</T>
            <T x={px} y={rowY(i)} size={34} math color={MC.text}>{prod[i]}</T>
          </g>
        ))}
      </g>
      <g opacity={pAdd}>
        <path d={`M${px - 40} ${cy + 100} L${w - 40} ${cy + 100}`} stroke={MC.green} strokeWidth={3} />
        <T x={px - 46} y={cy + 160} size={34} math color={MC.green}>Σ</T>
        <T x={px} y={cy + 160} size={32} math color={MC.green}>{numeric ? '½ (1 − i) = (1 − i)/2' : 'a_0* b_0 + a_1* b_1'}</T>
        {numeric && <T x={px} y={cy + 205} size={TYPE_MC.small} color={MC.muted} math>(1/√2)·(1/√2) = 1/2</T>}
      </g>
      <g opacity={pAdd}>
        <Card x={60} y={640} w={w - 120} h={110} color={MC.green} fill={0.1} />
        <T x={w / 2} y={710} size={44} math anchor="middle" color={MC.green} weight={600}>{numeric ? '⟨a|b⟩ = (1 − i)/2' : '⟨a|b⟩ = Σ a_i* b_i'}</T>
      </g>
      {numeric && (
        <T x={w / 2} y={820} size={36} math anchor="middle" color={MC.cyan} opacity={pSize}>|⟨a|b⟩|² = (1² + 1²)/4 = 0.5</T>
      )}
    </g>
  );
};

// ═══ F · knowledge check (question + visible thinking time) ═══════════════════════════════════════════
export const CheckStage: React.FC<StageProps & { qCue: number }> = ({ t, w, h, scene, qCue }) => {
  const p0 = prog(t, t.start, 18);
  const pq = prog(t, t.start + 4, 18);
  const qEnd = cueAt(t, qCue + 1) > cueAt(t, qCue) ? cueAt(t, qCue + 1) : t.end;
  const holdStart = t.holdEnd !== undefined ? t.holdEnd - 120 : qEnd;
  const think = t.holdEnd !== undefined ? interpolate(t.frame, [holdStart, t.holdEnd], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }) : 0;
  const R = 64, C = 2 * Math.PI * R;
  const rawQ = String(scene.subheading ?? scene.question ?? scene.heading ?? '').trim();
  const qText = rawQ && !rawQ.endsWith('?') ? `${rawQ}?` : rawQ;
  const qSize = qText.length > 55 ? 36 : 44;
  const qLines = wrapText(qText, qSize, w - 240, true, 600).slice(0, 3);
  const hint = scene.formula ? `Given: ${scene.formula}` : scene.section ? `Topic: ${scene.section}` : 'Predict the result before the reveal';
  return (
    <g>
      <T x={w / 2} y={132} size={TYPE_MC.small} anchor="middle" color={MC.amber} weight={700} opacity={p0}>KNOWLEDGE CHECK</T>
      <T x={w / 2} y={184} size={TYPE_MC.subtitle} anchor="middle" color={MC.muted} opacity={p0}>{scene.heading ?? ''}</T>
      <g opacity={pq} transform={`translate(0 ${(1 - pq) * 24})`}>
        <Card x={80} y={240} w={w - 160} h={260} color={MC.amber} fill={0.1} edge={1.6} r={24} />
        {qLines.map((ln, idx) => (
          <T key={idx} x={w / 2} y={325 + idx * (qSize * 1.32) + (qLines.length === 1 ? 45 : 0)} size={qSize} anchor="middle" math weight={600}>{ln}</T>
        ))}
      </g>
      <g opacity={pq}>
        <Card x={80} y={536} w={w - 160} h={90} color={MC.cyan} fill={0.07} edge={1.2} r={16} />
        <T x={w / 2} y={590} size={25} anchor="middle" color={MC.muted}>{hint}</T>
      </g>
      <g opacity={pq}>
        <circle cx={w / 2} cy={740} r={R} fill="none" stroke={MC.panelEdge} strokeWidth={10} />
        <circle cx={w / 2} cy={740} r={R} fill="none" stroke={MC.amber} strokeWidth={10} strokeLinecap="round" strokeDasharray={`${C * Math.max(0.03, think)} ${C}`} transform={`rotate(-90 ${w / 2} 740)`} />
        <T x={w / 2} y={752} size={TYPE_MC.label} anchor="middle" color={MC.amber} weight={600}>{String(Math.max(1, Math.ceil(4 * (1 - think))))}</T>
        <T x={w / 2} y={845} size={TYPE_MC.small} anchor="middle" color={MC.muted}>pause and predict before the reveal…</T>
      </g>
    </g>
  );
};

// ═══ G · outro ═════════════════════════════════════════════════════════════════════════════════════════════
export const OutroStage: React.FC<StageProps> = ({ t, w, scene, spec }) => {
  const p0 = prog(t, cueAt(t, 0), 24), p1 = prog(t, cueAt(t, 1), 24);
  const matrix = spec?.picture === 'matrix'; // only when the next class is about matrices
  const turn = prog(t, cueAt(t, 0) + 30, 50);
  const O: [number, number] = [w - 300, 400];
  const a0 = (20 * Math.PI) / 180, a1 = (75 * Math.PI) / 180;
  const ang = lerp(a0, a1, turn), len = lerp(170, 200, turn);
  const head = wrapText(String(scene.headline ?? '').replace(/^Next:\s*/, ''), 68, matrix ? w - 640 : w - 160, false, 700);
  const cta = wrapText(String(scene.callToAction ?? '').replace(/^(Practi[sc]e|Homework):\s*/, '').replace(/^[a-z]/, (c) => c.toUpperCase()), 38, w - 240, true);
  return (
    <g>
      <T x={80} y={170} size={26} color={MC.cyan} weight={700} opacity={p0}>NEXT CLASS</T>
      {head.map((l, i) => <T key={i} x={80} y={250 + i * 82} size={68} weight={700} opacity={p0}>{l}</T>)}
      <T x={80} y={230 + head.length * 82} size={TYPE_MC.subtitle} color={MC.muted} opacity={p0}>{scene.subtext ?? ''}</T>
      {matrix && (
        <g opacity={p0}>
          <Arrow x1={O[0]} y1={O[1]} x2={O[0] + Math.cos(a0) * 170} y2={O[1] - Math.sin(a0) * 170} color={MC.dim} width={4} opacity={0.6} />
          <T x={O[0] + Math.cos(a0) * 170 + 12} y={O[1] - Math.sin(a0) * 170 + 8} size={30} math color={MC.dim}>v</T>
          <Arrow x1={O[0]} y1={O[1]} x2={O[0] + Math.cos(ang) * len} y2={O[1] - Math.sin(ang) * len} color={MC.violet} width={6} p={turn} />
          <T x={O[0] + Math.cos(ang) * len + 12} y={O[1] - Math.sin(ang) * len} size={30} math color={MC.violet} opacity={turn}>Mv</T>
          <T x={O[0]} y={O[1] + 70} size={TYPE_MC.small} anchor="middle" color={MC.muted}>a matrix turns one vector into another</T>
        </g>
      )}
      {scene.callToAction && (
        <g opacity={p1} transform={`translate(0 ${(1 - p1) * 20})`}>
          <Card x={80} y={560} w={w - 160} h={116 + cta.length * 54} color={MC.amber} fill={0.1} />
          <T x={120} y={620} size={24} color={MC.amber} weight={700}>PRACTISE</T>
          {cta.map((l, i) => <T key={i} x={120} y={682 + i * 54} size={38} math>{l}</T>)}
        </g>
      )}
    </g>
  );
};

// ═══ D · bars: one bar per possible result ═════════════════════════════════════════════════════════════════
export const BarsStage: React.FC<StageProps> = ({ t, w, h, scene, spec }) => {
  const bars: Array<{ label: string; value: number }> = spec.bars ?? scene.bars ?? (scene.outcomes ?? []).map((o: any) => ({ label: o.label, value: o.probability }));
  const n = Math.max(1, bars.length);
  const cols = [MC.cyan, MC.violet, MC.green, MC.amber, MC.blue, MC.pink];
  const cueOf = (k: number) => cueAt(t, spec.cues?.[k] ?? Math.floor((k * t.cues.length) / n));
  const title: string = spec.title ?? scene.subheading ?? '';
  const H = 400, base = 660, max = Math.max(1e-9, ...bars.map((b) => Math.abs(b.value)));
  const slot = (w - 140) / n, bw = Math.min(150, slot * 0.6);
  const p0 = prog(t, t.start, 20);
  const caption: string = spec.caption ?? scene.caption ?? '';
  // maths font only where there is notation; plain words stay in the UI face (one type family per chart)
  const isMath = (s: string) => /[|⟨⟩√Σ∑πθψφΦΨ^_=±≤≥]/.test(s);
  return (
    <g>
      <T x={w / 2} y={100} size={fitSize(title, 42, w - 100, isMath(title), 600)} math={isMath(title)} weight={600} anchor="middle" opacity={p0}>{title}</T>
      <T x={w / 2} y={158} size={TYPE_MC.note} anchor="middle" color={MC.muted} opacity={p0}>{spec.yLabel ?? scene.yLabel ?? 'Probability'}</T>
      <line x1={60} y1={base} x2={w - 60} y2={base} stroke={MC.axis} strokeWidth={2.5} opacity={p0} />
      {bars.map((b, i) => {
        const cx = 70 + slot * (i + 0.5);
        const p = prog(t, cueOf(i), 28);
        const bh = (Math.abs(b.value) / max) * H * p;
        const col = cols[i % cols.length];
        return (
          <g key={i}>
            <T x={cx} y={base + 50} size={fitSize(b.label, 32, slot - 12, isMath(b.label))} math={isMath(b.label)} anchor="middle" color={MC.muted} opacity={p0}>{b.label}</T>
            <rect x={cx - bw / 2} y={base - bh} width={bw} height={bh} rx={Math.min(8, bh / 2)} fill={col} opacity={0.85} />
            <T x={cx} y={base - bh - 18} size={36} weight={700} anchor="middle" color={col} opacity={p}>{String(+b.value.toFixed(3))}</T>
          </g>
        );
      })}
      {spec.refLine && (() => {
        // optional dashed reference level (e.g. a bound named in the narration), drawn on the same scale as the bars
        const ry = base - (Math.abs(spec.refLine.value) / max) * H;
        const pr = prog(t, cueAt(t, spec.refLine.cue ?? 0), 24);
        return (
          <g opacity={pr}>
            <line x1={60} y1={ry} x2={60 + (w - 120) * pr} y2={ry} stroke={MC.amber} strokeWidth={3} strokeDasharray="12 10" />
            {/* label centred in the gap between bars, under the line: clear of bar tops and value labels */}
            <T x={w / 2} y={ry + 36} size={fitSize(spec.refLine.label ?? '', TYPE_MC.small, Math.max(120, slot - bw - 30), true, 600)} math weight={600} anchor="middle" color={MC.amber}>{spec.refLine.label ?? ''}</T>
          </g>
        );
      })()}
      {caption && <T x={w / 2} y={h - 120} size={fitSize(caption, 32, w - 100, isMath(caption), 600)} math={isMath(caption)} weight={600} anchor="middle" color={MC.green} opacity={prog(t, cueAt(t, t.cues.length - 1), 24)}>{caption}</T>}
    </g>
  );
};

// ═══ B/E · rows of maths: text, matrices and columns laid out by their measured widths ═════════════════════
type RowItem = {
  t?: string; // text
  m?: string[][]; // matrix
  c?: string[]; // column
  color?: string;
  colColors?: string[]; // per matrix column
  colors?: string[]; // per column entry
  cues?: number[]; // per matrix row / column entry: sentence at which it appears
  side?: string[]; // small labels right of a column's entries
  label?: string; // under a matrix or column
  cue?: number; // sentence at which the whole item appears (default: with its row)
};
type MathRow = { cue: number; items?: RowItem[]; text?: string; note?: string; noteCue?: number; box?: string; size?: number };
export const MathRowsStage: React.FC<StageProps> = ({ t, w, h, spec }) => {
  const rows: MathRow[] = spec.rows ?? [];
  const PAD = 50, GAP = 18;
  const cellsOf = (it: RowItem): string[][] => it.m ?? (it.c ?? []).map((v) => [v]);
  const cellW = (it: RowItem, S: number) => Math.max(S * 0.7, ...cellsOf(it).flat().map((v) => measure(v, S, true))) + S * (it.m ? 0.75 : 0.5);
  const gridW = (it: RowItem, S: number) => cellW(it, S) * Math.max(...cellsOf(it).map((r) => r.length)) + S * 0.4;
  const sideW = (it: RowItem, S: number) => (it.side ? S * 0.3 + Math.max(...it.side.map((v) => measure(v, S * 0.62, true))) : 0);
  const itemW = (it: RowItem, S: number): number => (it.t !== undefined ? measure(it.t, S, true, 600) : gridW(it, S) + sideW(it, S));
  const itemH = (it: RowItem, S: number) => (it.t !== undefined ? S * 1.3 : cellsOf(it).length * S * 1.4 + S * 0.35 + (it.label ? 80 : 0));
  const geoms = rows.map((r) => {
    const items: RowItem[] = r.items ?? [{ t: r.text ?? '' }];
    let S = r.size ?? spec.size ?? 46;
    const widthAt = (s: number) => items.reduce((a, it) => a + itemW(it, s), 0) + GAP * (items.length - 1);
    const avail = w - 2 * PAD - (r.box ? 60 : 0);
    for (let k = 0; k < 40 && widthAt(S) > avail; k++) S *= 0.97;
    const note = r.note ? wrapText(r.note, 28, w - 2 * PAD) : [];
    const hh = Math.max(...items.map((it) => itemH(it, S))) + (r.box ? 40 : 0);
    return { items, S, W: widthAt(S), hh, note, total: hh + note.length * 38 + (note.length ? 8 : 0) };
  });
  const sum = geoms.reduce((a, g) => a + g.total, 0);
  const gap = Math.max(6, Math.min(spec.gap ?? 60, (h - 60 - sum) / Math.max(1, rows.length - 1)));
  let y = Math.max(30, (h - sum - gap * (rows.length - 1)) / 2);
  return (
    <g>
      {rows.map((r, ri) => {
        const g = geoms[ri];
        const top = y;
        y += g.total + gap;
        const p = prog(t, cueAt(t, r.cue), 22);
        const cy = top + g.hh / 2;
        let x = (w - g.W) / 2;
        const S = g.S;
        return (
          <g key={ri} opacity={p} transform={`translate(0 ${(1 - p) * 14})`}>
            {r.box && <Card x={(w - g.W) / 2 - 30} y={top} w={g.W + 60} h={g.hh} color={colorOf(r.box)} fill={0.12} edge={1.4} />}
            {g.items.map((it, k) => {
              const iw = itemW(it, S);
              const x0 = x;
              x += iw + GAP;
              const o = it.cue === undefined ? 1 : prog(t, cueAt(t, it.cue), 20);
              if (it.t !== undefined) return <T key={k} x={x0} y={cy + S * 0.33} size={S} math color={colorOf(it.color ?? r.box)} weight={r.box ? 600 : 500} opacity={o}>{it.t}</T>;
              const cells = cellsOf(it);
              const gw = gridW(it, S), pitch = S * 1.4, hh = cells.length * pitch + S * 0.35;
              const cw = cellW(it, S), yt = cy - hh / 2, lip = S * 0.28, col = colorOf(it.color);
              const xL = x0 + 3, xR = x0 + gw - 3;
              return (
                <g key={k} opacity={o}>
                  <path d={`M${xL + lip} ${yt} H${xL} V${yt + hh} H${xL + lip}`} fill="none" stroke={col} strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round" />
                  <path d={`M${xR - lip} ${yt} H${xR} V${yt + hh} H${xR - lip}`} fill="none" stroke={col} strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round" />
                  {cells.map((q, i) =>
                    q.map((v, j) => (
                      <T key={`${i}-${j}`} x={x0 + S * 0.2 + cw * (j + 0.5)} y={yt + S * 0.175 + pitch * (i + 0.5) + S * 0.33} size={S} math anchor="middle"
                        color={colorOf(it.m ? it.colColors?.[j] ?? it.color : it.colors?.[i] ?? it.color)} opacity={it.cues ? prog(t, cueAt(t, it.cues[i]), 18) : 1}>
                        {v}
                      </T>
                    )),
                  )}
                  {it.side?.map((v, i) => <T key={`s${i}`} x={x0 + gw + S * 0.2} y={yt + S * 0.175 + pitch * (i + 0.5) + S * 0.22} size={S * 0.62} math color={MC.muted}>{v}</T>)}
                  {it.label && <T x={x0 + gw / 2} y={yt + hh + 34} size={26} anchor="middle" color={MC.muted}>{it.label}</T>}
                </g>
              );
            })}
            {g.note.map((l, i) => <T key={`n${i}`} x={w / 2} y={top + g.hh + 36 + i * 38} size={28} anchor="middle" color={MC.muted} opacity={r.noteCue === undefined ? 1 : prog(t, cueAt(t, r.noteCue), 20)}>{l}</T>)}
          </g>
        );
      })}
    </g>
  );
};

// ═══ C/E · Matrix Times Vector & Actions ══════════════════════════════════════════════════════════════════
export const MatrixActionStage: React.FC<StageProps> = ({ t, w, h, scene, spec }) => {
  const p0 = prog(t, t.start, 20);
  const p1 = prog(t, cueAt(t, 1), 22);
  const p2 = prog(t, cueAt(t, 2), 24);
  const p3 = prog(t, cueAt(t, 3), 24);
  const kind = spec.variant ?? 'generic';

  if (kind === 'pauliX') {
    return (
      <g>
        <T x={60} y={92} size={TYPE_MC.subtitle} weight={600} color={MC.cyan} opacity={p0}>Worked Example: Pauli X on |0⟩</T>
        <g opacity={p0} transform={`translate(0 ${(1 - p0) * 16})`}>
          <T x={60} y={240} size={38} math>X =</T>
          <MatrixGrid x={200} y={230} rows={[['0', '1'], ['1', '0']]} color={MC.cyan} label="Pauli X (Bit Flip)" />
          <T x={310} y={240} size={38} math anchor="middle">·</T>
          <Column x={380} y={230} entries={['1', '0']} color={MC.text} label="|0⟩" />
          <T x={450} y={240} size={38} math anchor="middle">=</T>
          <Column x={570} y={230} entries={['0·1 + 1·0', '1·1 + 0·0']} size={26} color={MC.amber} open={p1} />
        </g>
        <g opacity={p2} transform={`translate(0 ${(1 - p2) * 16})`}>
          <T x={340} y={400} size={42} math anchor="middle">=</T>
          <Column x={420} y={390} entries={['0', '1']} color={MC.green} label="|1⟩" glow={p2} />
          <Card x={60} y={500} w={w - 120} h={150} color={MC.green} fill={0.08} edge={1.4} r={16} />
          <T x={90} y={555} size={30} weight={700} color={MC.green}>Result: X |0⟩ = |1⟩</T>
          <T x={90} y={600} size={24} color={MC.muted}>Pauli X flips the computational basis state |0⟩ directly to |1⟩.</T>
        </g>
      </g>
    );
  }

  if (kind === 'columns') {
    return (
      <g>
        <T x={60} y={92} size={TYPE_MC.subtitle} weight={600} color={MC.cyan} opacity={p0}>Columns Reveal Matrix Actions</T>
        <g opacity={p0}>
          <T x={60} y={190} size={28} math color={MC.muted}>For any 2×2 matrix M = [ c₁ | c₂ ]:</T>
          <MatrixGrid x={230} y={300} rows={[['m₀₀', 'm₀₁'], ['m₁₀', 'm₁₁']]} color={MC.cyan} size={30} />
          <Column x={380} y={300} entries={['1', '0']} color={MC.text} label="|0⟩" />
          <T x={450} y={300} size={32} math anchor="middle">=</T>
          <Column x={530} y={300} entries={['m₀₀', 'm₁₀']} color={MC.cyan} label="Column 1 = M|0⟩" glow={p1} />
        </g>
        <g opacity={p2}>
          <T x={60} y={460} size={28} math color={MC.muted}>Applied to the second basis state |1⟩:</T>
          <MatrixGrid x={230} y={570} rows={[['m₀₀', 'm₀₁'], ['m₁₀', 'm₁₁']]} color={MC.violet} size={30} />
          <Column x={380} y={570} entries={['0', '1']} color={MC.text} label="|1⟩" />
          <T x={450} y={570} size={32} math anchor="middle">=</T>
          <Column x={530} y={570} entries={['m₀₁', 'm₁₁']} color={MC.violet} label="Column 2 = M|1⟩" glow={p3} />
        </g>
      </g>
    );
  }

  // Default: generic 2x2 M · v
  return (
    <g>
      <T x={60} y={92} size={TYPE_MC.subtitle} weight={600} color={MC.cyan} opacity={p0}>Matrix Times Vector: Row-by-Column</T>
      <g opacity={p0} transform={`translate(0 ${(1 - p0) * 16})`}>
        <T x={60} y={220} size={34} math>M · v =</T>
        <MatrixGrid x={200} y={210} rows={[['a', 'b'], ['c', 'd']]} color={MC.cyan} label="2×2 Matrix" size={32} />
        <T x={300} y={220} size={34} math anchor="middle">·</T>
        <Column x={370} y={210} entries={['x', 'y']} color={MC.text} label="Vector v" />
        <T x={440} y={220} size={34} math anchor="middle">=</T>
        <Column x={540} y={210} entries={['ax + by', 'cx + dy']} color={MC.green} label="Result" open={p1} glow={p1} />
      </g>
      <g opacity={p2} transform={`translate(0 ${(1 - p2) * 16})`}>
        <Card x={60} y={360} w={w - 120} h={120} color={MC.cyan} fill={0.06} edge={1.2} r={16} />
        <T x={90} y={405} size={26} weight={700} color={MC.cyan}>Top row × vector:</T>
        <T x={90} y={445} size={22} color={MC.text}>Take entry a times x, plus entry b times y  →  ax + by</T>
      </g>
      <g opacity={p3} transform={`translate(0 ${(1 - p3) * 16})`}>
        <Card x={60} y={500} w={w - 120} h={120} color={MC.violet} fill={0.06} edge={1.2} r={16} />
        <T x={90} y={545} size={26} weight={700} color={MC.violet}>Bottom row × vector:</T>
        <T x={90} y={585} size={22} color={MC.text}>Take entry c times x, plus entry d times y  →  cx + dy</T>
      </g>
    </g>
  );
};

// ═══ Commutation: XZ vs ZX ═══════════════════════════════════════════════════════════════════════════════
export const CommutationStage: React.FC<StageProps> = ({ t, w, h }) => {
  const p0 = prog(t, t.start, 20);
  const p1 = prog(t, cueAt(t, 1), 22);
  const p2 = prog(t, cueAt(t, 2), 24);
  const cw = (w - 140) / 2;
  return (
    <g>
      <T x={60} y={92} size={TYPE_MC.subtitle} weight={600} color={MC.cyan} opacity={p0}>Gate Order: XZ versus ZX</T>
      {/* Left: XZ */}
      <g opacity={p0} transform={`translate(0 ${(1 - p0) * 16})`}>
        <Card x={60} y={130} w={cw} h={350} color={MC.cyan} fill={0.08} edge={1.4} r={20} />
        <T x={90} y={185} size={30} weight={700} color={MC.cyan}>Operation: X · Z</T>
        <T x={90} y={230} size={22} color={MC.muted}>Time order: Z first, then X</T>
        <T x={90} y={285} size={26} math color={MC.text}>|0⟩  →  Z|0⟩ = |0⟩</T>
        <T x={90} y={335} size={26} math color={MC.text}>|0⟩  →  X|0⟩ = |1⟩</T>
        <T x={90} y={415} size={30} math weight={700} color={MC.cyan}>XZ |0⟩ = |1⟩</T>
      </g>
      {/* Right: ZX */}
      <g opacity={p1} transform={`translate(0 ${(1 - p1) * 16})`}>
        <Card x={80 + cw} y={130} w={cw} h={350} color={MC.violet} fill={0.08} edge={1.4} r={20} />
        <T x={110 + cw} y={185} size={30} weight={700} color={MC.violet}>Operation: Z · X</T>
        <T x={110 + cw} y={230} size={22} color={MC.muted}>Time order: X first, then Z</T>
        <T x={110 + cw} y={285} size={26} math color={MC.text}>|0⟩  →  X|0⟩ = |1⟩</T>
        <T x={110 + cw} y={335} size={26} math color={MC.text}>|1⟩  →  Z|1⟩ = −|1⟩</T>
        <T x={110 + cw} y={415} size={30} math weight={700} color={MC.violet}>ZX |0⟩ = −|1⟩</T>
      </g>
      {/* Bottom Alert Banner */}
      <g opacity={p2} transform={`translate(0 ${(1 - p2) * 16})`}>
        <Card x={60} y={505} w={w - 120} h={150} color={MC.amber} fill={0.12} edge={1.6} r={20} />
        <T x={90} y={555} size={30} weight={700} color={MC.amber}>Anti-Commutation: XZ = −ZX</T>
        <T x={90} y={605} size={22} color={MC.text}>Quantum gates do not commute in general! The sequence in time matters fundamentally.</T>
      </g>
    </g>
  );
};

// ═══ Conjugate Transpose: S† and (SX)† ═══════════════════════════════════════════════════════════════════
export const DaggerOpsStage: React.FC<StageProps> = ({ t, w, h, spec }) => {
  const p0 = prog(t, t.start, 20);
  const p1 = prog(t, cueAt(t, 1), 22);
  const p2 = prog(t, cueAt(t, 2), 24);
  const isReverse = spec.variant === 'reverse';

  if (isReverse) {
    return (
      <g>
        <T x={60} y={92} size={TYPE_MC.subtitle} weight={600} color={MC.cyan} opacity={p0}>Reversing a Sequence: The Socks & Shoes Rule</T>
        <g opacity={p0} transform={`translate(0 ${(1 - p0) * 16})`}>
          <Card x={60} y={140} w={w - 120} h={190} color={MC.cyan} fill={0.08} edge={1.4} r={20} />
          <T x={90} y={195} size={34} math weight={700} color={MC.cyan}>(S · X)† = X† · S†</T>
          <T x={90} y={245} size={24} color={MC.text}>To undo the sequence "X first, then S", invert in reverse order:</T>
          <T x={90} y={290} size={22} color={MC.muted}>Apply S† first, then apply X†. The order flips!</T>
        </g>
        <g opacity={p1} transform={`translate(0 ${(1 - p1) * 16})`}>
          <Card x={60} y={355} w={w - 120} h={180} color={MC.violet} fill={0.08} edge={1.4} r={20} />
          <T x={90} y={410} size={28} weight={700} color={MC.violet}>Verification with Identity:</T>
          <T x={90} y={460} size={30} math color={MC.text}>(X† S†) · (S X) = X† (S† S) X = X† I X = I</T>
          <T x={90} y={500} size={22} color={MC.green}>Everything cancels cleanly to Identity ✓</T>
        </g>
      </g>
    );
  }

  return (
    <g>
      <T x={60} y={92} size={TYPE_MC.subtitle} weight={600} color={MC.cyan} opacity={p0}>The Conjugate Transpose: S†</T>
      <g opacity={p0} transform={`translate(0 ${(1 - p0) * 16})`}>
        <T x={60} y={220} size={34} math>S =</T>
        <MatrixGrid x={200} y={210} rows={[['1', '0'], ['0', 'i']]} color={MC.cyan} label="Phase Gate S" size={32} />
        <T x={320} y={220} size={34} math anchor="middle">⟶</T>
        <T x={400} y={220} size={34} math>S† =</T>
        <MatrixGrid x={550} y={210} rows={[['1', '0'], ['0', '−i']]} color={MC.violet} label="Conjugate Transpose" size={32} glow={p1} />
      </g>
      <g opacity={p2} transform={`translate(0 ${(1 - p2) * 16})`}>
        <Card x={60} y={350} w={w - 120} h={250} color={MC.cyan} fill={0.06} edge={1.2} r={18} />
        <T x={90} y={400} size={26} weight={700} color={MC.cyan}>Two Operations in One Dagger (†):</T>
        <T x={90} y={450} size={22} color={MC.text}>1. Transpose: Swap rows with columns (along main diagonal)</T>
        <T x={90} y={500} size={22} color={MC.text}>2. Complex Conjugate: Negate the imaginary part (+i  →  −i)</T>
        <T x={90} y={550} size={22} color={MC.muted}>For real matrices (like X, Z, H), the dagger equals the regular transpose.</T>
      </g>
    </g>
  );
};

// ═══ The Unitary Test (U†U = I) ══════════════════════════════════════════════════════════════════════════
export const UnitaryTestStage: React.FC<StageProps> = ({ t, w }) => {
  const p0 = prog(t, t.start, 20);
  const p1 = prog(t, cueAt(t, 1), 22);
  const p2 = prog(t, cueAt(t, 2), 24);
  const p3 = prog(t, cueAt(t, 3), 24);

  return (
    <g>
      <T x={60} y={92} size={TYPE_MC.subtitle} weight={600} color={MC.cyan} opacity={p0}>The Unitary Condition: U†U = I</T>
      {/* Top Banner: Formal Definition */}
      <g opacity={p0} transform={`translate(0 ${(1 - p0) * 16})`}>
        <Card x={60} y={130} w={w - 120} h={140} color={MC.cyan} fill={0.12} edge={1.6} r={20} />
        <T x={w / 2} y={190} size={44} math weight={700} anchor="middle" color={MC.cyan}>U† · U = I</T>
        <T x={w / 2} y={235} size={22} anchor="middle" color={MC.muted}>The inverse of a unitary matrix is simply its dagger: U⁻¹ = U†</T>
      </g>
      {/* Three Pillars of Unitary Evolution */}
      <g opacity={p1} transform={`translate(0 ${(1 - p1) * 16})`}>
        <Card x={60} y={295} w={w - 120} h={105} color={MC.green} fill={0.06} edge={1.2} r={16} />
        <T x={90} y={340} size={24} weight={700} color={MC.green}>1. Orthonormal Columns:</T>
        <T x={90} y={375} size={20} color={MC.text}>Each column has length 1 (⟨c₁|c₁⟩ = 1), and columns are orthogonal (⟨c₁|c₂⟩ = 0).</T>
      </g>
      <g opacity={p2} transform={`translate(0 ${(1 - p2) * 16})`}>
        <Card x={60} y={420} w={w - 120} h={105} color={MC.violet} fill={0.06} edge={1.2} r={16} />
        <T x={90} y={465} size={24} weight={700} color={MC.violet}>2. Conserves Probability (Norm Preservation):</T>
        <T x={90} y={500} size={20} color={MC.text}>‖U|ψ⟩‖ = ‖|ψ⟩‖ = 1. A state vector rotates on the sphere without shrinking or expanding.</T>
      </g>
      <g opacity={p3} transform={`translate(0 ${(1 - p3) * 16})`}>
        <Card x={60} y={545} w={w - 120} h={105} color={MC.amber} fill={0.06} edge={1.2} r={16} />
        <T x={90} y={590} size={24} weight={700} color={MC.amber}>3. Reversible Physical Evolution:</T>
        <T x={90} y={625} size={20} color={MC.text}>Every valid closed-system quantum gate is unitary and perfectly reversible by U†.</T>
      </g>
    </g>
  );
};

// ═══ Pass or Fail: Unitary Verification ══════════════════════════════════════════════════════════════════
export const PassFailStage: React.FC<StageProps> = ({ t, w }) => {
  const p0 = prog(t, t.start, 20);
  const p1 = prog(t, cueAt(t, 1), 22);
  const cw = (w - 140) / 2;

  return (
    <g>
      <T x={60} y={92} size={TYPE_MC.subtitle} weight={600} color={MC.cyan} opacity={p0}>Unitary Test: Pass or Fail?</T>
      {/* Left Card: PASS (Pauli X) */}
      <g opacity={p0} transform={`translate(0 ${(1 - p0) * 16})`}>
        <Card x={60} y={130} w={cw} h={510} color={MC.green} fill={0.08} edge={1.6} r={20} />
        <T x={90} y={180} size={30} weight={700} color={MC.green}>Pauli X: PASS  ✓</T>
        <T x={90} y={220} size={22} color={MC.muted}>Check: X† = X</T>
        <MatrixGrid x={60 + cw / 2} y={300} rows={[['0', '1'], ['1', '0']]} color={MC.green} size={30} />
        <T x={90} y={400} size={24} math color={MC.text}>X† · X = X · X = I</T>
        <T x={90} y={445} size={20} color={MC.muted}>Columns [0, 1]ᵀ and [1, 0]ᵀ are orthonormal.</T>
        <Card x={80} y={490} w={cw - 40} h={70} color={MC.green} fill={0.16} edge={1} r={12} />
        <T x={80 + (cw - 40) / 2} y={535} size={22} weight={700} anchor="middle" color={MC.green}>VALID QUANTUM GATE</T>
      </g>
      {/* Right Card: FAIL (Matrix M) */}
      <g opacity={p1} transform={`translate(0 ${(1 - p1) * 16})`}>
        <Card x={80 + cw} y={130} w={cw} h={510} color={MC.amber} fill={0.08} edge={1.6} r={20} />
        <T x={110 + cw} y={180} size={30} weight={700} color={MC.amber}>Matrix M: FAIL  ✗</T>
        <T x={110 + cw} y={220} size={22} color={MC.muted}>Check: M = [[1, 1], [0, 1]]</T>
        <MatrixGrid x={80 + cw + cw / 2} y={300} rows={[['1', '1'], ['0', '1']]} color={MC.amber} size={30} />
        <T x={110 + cw} y={400} size={24} math color={MC.text}>M† · M = [[1, 1], [1, 2]] ≠ I</T>
        <T x={110 + cw} y={445} size={20} color={MC.muted}>Result is not Identity; norm not conserved!</T>
        <Card x={100 + cw} y={490} w={cw - 40} h={70} color={MC.amber} fill={0.16} edge={1} r={12} />
        <T x={100 + cw + (cw - 40) / 2} y={535} size={22} weight={700} anchor="middle" color={MC.amber}>CANNOT ACT AS A GATE</T>
      </g>
    </g>
  );
};

// ═══ Hermitian Matrices & Observables ════════════════════════════════════════════════════════════════════
export const HermitianOpsStage: React.FC<StageProps> = ({ t, w, spec }) => {
  const p0 = prog(t, t.start, 20);
  const p1 = prog(t, cueAt(t, 1), 22);
  const p2 = prog(t, cueAt(t, 2), 24);
  const variant = spec.variant ?? 'pauliZ';

  if (variant === 'pauliY') {
    return (
      <g>
        <T x={60} y={92} size={TYPE_MC.subtitle} weight={600} color={MC.cyan} opacity={p0}>The Pauli Matrix Y: Hermitian & Unitary</T>
        <g opacity={p0} transform={`translate(0 ${(1 - p0) * 16})`}>
          <T x={60} y={220} size={34} math>Y =</T>
          <MatrixGrid x={200} y={210} rows={[['0', '−i'], ['i', '0']]} color={MC.violet} label="Pauli Y" size={32} />
          <T x={320} y={220} size={34} math anchor="middle">⟶</T>
          <T x={400} y={220} size={34} math>Y† =</T>
          <MatrixGrid x={550} y={210} rows={[['0', '−i'], ['i', '0']]} color={MC.cyan} label="Y† = Y" size={32} glow={p1} />
        </g>
        <g opacity={p2} transform={`translate(0 ${(1 - p2) * 16})`}>
          <Card x={60} y={350} w={w - 120} h={250} color={MC.cyan} fill={0.06} edge={1.2} r={18} />
          <T x={90} y={400} size={26} weight={700} color={MC.cyan}>Off-diagonal Conjugate Symmetry:</T>
          <T x={90} y={450} size={22} color={MC.text}>• Upper-right entry is −i. Transpose moves it to lower-left, then conjugate makes it +i.</T>
          <T x={90} y={500} size={22} color={MC.text}>• Lower-left entry is +i. Transpose moves it to upper-right, then conjugate makes it −i.</T>
          <T x={90} y={550} size={22} color={MC.green}>Result: Y† = Y (Hermitian) and Y†Y = I (Unitary)  ✓</T>
        </g>
      </g>
    );
  }

  return (
    <g>
      <T x={60} y={92} size={TYPE_MC.subtitle} weight={600} color={MC.cyan} opacity={p0}>Hermitian Matrices: A† = A</T>
      <g opacity={p0} transform={`translate(0 ${(1 - p0) * 16})`}>
        <T x={60} y={220} size={34} math>Z =</T>
        <MatrixGrid x={200} y={210} rows={[['1', '0'], ['0', '−1']]} color={MC.cyan} label="Pauli Z" size={32} />
        <T x={320} y={220} size={34} math anchor="middle">=</T>
        <T x={400} y={220} size={34} math>Z†</T>
        <MatrixGrid x={550} y={210} rows={[['1', '0'], ['0', '−1']]} color={MC.cyan} label="Equal to its Dagger" size={32} glow={p1} />
      </g>
      <g opacity={p2} transform={`translate(0 ${(1 - p2) * 16})`}>
        <Card x={60} y={350} w={w - 120} h={250} color={MC.violet} fill={0.06} edge={1.2} r={18} />
        <T x={90} y={400} size={26} weight={700} color={MC.violet}>What Hermitian Matrices Guarantee in Physics:</T>
        <T x={90} y={450} size={22} color={MC.text}>1. Real Eigenvalues: Physical measurement results can never be complex!</T>
        <T x={90} y={500} size={22} color={MC.text}>2. Orthogonal Eigenstates: Mutually exclusive measurement outcomes.</T>
        <T x={90} y={550} size={22} color={MC.text}>3. Quantum Observables: Every measurable quantity in quantum mechanics is Hermitian.</T>
      </g>
    </g>
  );
};

// ═══ Quantum Circuit Stage (type: "circuit") ═════════════════════════════════════════════════════════════
export const CircuitStage: React.FC<StageProps> = ({ t, w, h, scene, spec }) => {
  const qubits = Math.max(1, Number(scene.qubits ?? spec?.qubits ?? 1));
  const gates: Array<{ gate: string; target?: number; control?: number; controls?: number[]; step?: number; label?: string }> = scene.gates ?? spec?.gates ?? [];
  const stepsCount = Math.max(1, ...gates.map((g) => (g.step ?? 0) + 1));
  const p0 = prog(t, t.start, 18);

  const wireLeft = 110;
  const wireRight = w - 56;
  const wireSpan = wireRight - wireLeft;
  const midY = h * 0.46;
  const rowPitch = qubits === 1 ? 0 : Math.min(130, (h * 0.42) / (qubits - 1));
  const topY = midY - ((qubits - 1) * rowPitch) / 2;
  const wireY = (q: number) => topY + q * rowPitch;
  const stepX = (st: number) => wireLeft + ((st + 0.55) / (stepsCount + 0.15)) * wireSpan;
  const titleSize = fitSize(scene.heading ?? 'Quantum Circuit', TYPE_MC.subtitle, w - 112, false, 600);

  return (
    <g>
      <T x={56} y={88} size={titleSize} weight={600} color={MC.cyan} opacity={p0}>{scene.heading ?? 'Quantum Circuit'}</T>
      {scene.subheading && <T x={56} y={128} size={fitSize(scene.subheading, 23, w - 112, false, 400)} color={MC.muted} opacity={p0}>{scene.subheading}</T>}

      {Array.from({ length: qubits }, (_, q) => {
        const y = wireY(q);
        const measGate = gates.find((g) => g.target === q && (String(g.gate ?? '').toUpperCase() === 'M' || String(g.gate ?? '').toLowerCase().includes('meas')));
        const measX = measGate ? stepX(measGate.step ?? 0) : null;
        return (
          <g key={q} opacity={p0}>
            <T x={wireLeft - 18} y={y + 10} size={30} math anchor="end" color={MC.text}>{qubits === 1 ? '|ψ⟩' : `q_${q}`}</T>
            {measX !== null ? (
              <>
                <line x1={wireLeft} y1={y} x2={measX} y2={y} stroke={MC.axis} strokeWidth={3} strokeLinecap="round" />
                <line x1={measX} y1={y - 3.5} x2={wireRight} y2={y - 3.5} stroke={MC.amber} strokeWidth={2} strokeLinecap="round" />
                <line x1={measX} y1={y + 3.5} x2={wireRight} y2={y + 3.5} stroke={MC.amber} strokeWidth={2} strokeLinecap="round" />
              </>
            ) : (
              <line x1={wireLeft} y1={y} x2={wireRight} y2={y} stroke={MC.axis} strokeWidth={3} strokeLinecap="round" />
            )}
          </g>
        );
      })}

      {gates.map((g, idx) => {
        const st = g.step ?? idx;
        const cueFrame = cueAt(t, Math.min(st, Math.max(0, t.cues.length - 1)));
        const p = prog(t, cueFrame, 18);
        const gx = stepX(st);
        const targetQ = g.target ?? 0;
        const gy = wireY(targetQ);
        const ctrls = g.controls ?? (g.control !== undefined ? [g.control] : []);
        const name = String(g.gate ?? '');
        const upper = name.toUpperCase();
        const isMeas = upper === 'M' || name.toLowerCase().includes('meas');
        const isCnotTarget = (upper === 'CNOT' || upper === 'CX' || upper === 'CCNOT' || upper === 'TOFFOLI' || (upper === 'X' && ctrls.length > 0));
        const isCZ = upper === 'CZ' && ctrls.length > 0;
        const col = isMeas ? MC.amber : upper === 'H' ? MC.cyan : upper === 'T' || upper.startsWith('R') ? MC.green : MC.violet;
        const bw = Math.max(78, measure(name, 26, true, 700) + 32);
        const bh = 74;

        const isTeleportCond = qubits === 3 && targetQ === 2 && (upper === 'X' || upper === 'Z') && gates.some((m) => String(m.gate ?? '').toUpperCase() === 'M');
        const condSrcQ = upper === 'X' ? 1 : 0;
        const condLabel = upper === 'X' ? 'if m₁ = 1' : 'if m₀ = 1';
        const labelY = upper === 'X' ? gy + bh / 2 + 26 : gy + bh / 2 + 52;
        return (
          <g key={idx} opacity={p} transform={`translate(0 ${(1 - p) * 14})`}>
            {isTeleportCond && (
              <g>
                <line x1={gx} y1={wireY(condSrcQ)} x2={gx} y2={gy - bh / 2} stroke={MC.amber} strokeWidth={2} strokeDasharray="6 5" />
                <circle cx={gx} cy={wireY(condSrcQ)} r={6} fill={MC.amber} />
                <T x={gx} y={labelY} size={20} anchor="middle" color={MC.amber} weight={700}>{condLabel}</T>
              </g>
            )}
            {ctrls.map((cq, ci) => (
              <g key={ci}>
                <line x1={gx} y1={wireY(cq)} x2={gx} y2={gy} stroke={col} strokeWidth={3} />
                <circle cx={gx} cy={wireY(cq)} r={10} fill={col} />
              </g>
            ))}
            {isCnotTarget ? (
              <g>
                <circle cx={gx} cy={gy} r={24} fill={MC.bg2} stroke={col} strokeWidth={3} />
                <line x1={gx - 16} y1={gy} x2={gx + 16} y2={gy} stroke={col} strokeWidth={3} />
                <line x1={gx} y1={gy - 16} x2={gx} y2={gy + 16} stroke={col} strokeWidth={3} />
                <T x={gx} y={gy + 46} size={18} anchor="middle" color={MC.muted} weight={600}>{ctrls.length > 1 ? 'Toffoli' : 'CNOT'}</T>
              </g>
            ) : isCZ ? (
              <g>
                <circle cx={gx} cy={gy} r={10} fill={col} />
                <T x={gx} y={gy + 34} size={18} anchor="middle" color={col} weight={700}>CZ</T>
              </g>
            ) : (
              <>
                <rect x={gx - bw / 2} y={gy - bh / 2} width={bw} height={bh} rx={14} fill={MC.bg2} stroke={col} strokeWidth={2.5} />
                {isMeas ? (
                  <g>
                    <path d={`M ${gx - 22} ${gy + 12} A 22 22 0 0 1 ${gx + 22} ${gy + 12}`} fill="none" stroke={col} strokeWidth={2.5} />
                    <line x1={gx} y1={gy + 12} x2={gx + 15} y2={gy - 14} stroke={col} strokeWidth={2.5} strokeLinecap="round" />
                    <T x={gx} y={gy + bh / 2 + 28} size={19} anchor="middle" color={MC.amber} weight={600}>Z-measure</T>
                  </g>
                ) : (
                  <T x={gx} y={gy + 10} size={26} math anchor="middle" weight={700} color={col}>{name}</T>
                )}
              </>
            )}
          </g>
        );
      })}

      {scene.caption && w > 900 && (
        <g opacity={prog(t, cueAt(t, Math.max(0, t.cues.length - 1)), 20)}>
          <Card x={56} y={h - 150} w={w - 112} h={86} color={MC.green} fill={0.08} edge={1.2} r={14} />
          <T x={w / 2} y={h - 97} size={fitSize(scene.caption, 25, w - 160, false, 600)} anchor="middle" color={MC.green} weight={600}>{scene.caption}</T>
        </g>
      )}
    </g>
  );
};

// ═══ Bloch Sphere Stage (type: "bloch") ══════════════════════════════════════════════════════════════════
export const BlochStage: React.FC<StageProps> = ({ t, w, h, scene }) => {
  const p0 = prog(t, t.start, 18);
  const rotP = prog(t, cueAt(t, 0) + 10, 42);
  const p1 = prog(t, cueAt(t, 1), 22);

  // Heading-aware defaults so every gate/state shows the TRUE axis & angle (never a misleading generic 60° vector)
  const label = `${scene.heading ?? ''} ${scene.subheading ?? ''}`.toLowerCase();
  let autoFromTh = 0, autoFromPh = 0, autoToTh = 0, autoToPh = 0;
  let axisHint = '';
  let stateBadge = scene.stateLabel ?? '';
  let isPhaseRotation = false;

  if (scene.thetaDeg !== undefined || scene.fromThetaDeg !== undefined) {
    autoFromTh = Number(scene.fromThetaDeg ?? 0);
    autoFromPh = Number(scene.fromPhiDeg ?? 0);
    autoToTh = Number(scene.thetaDeg ?? autoFromTh);
    autoToPh = Number(scene.phiDeg ?? autoFromPh);
  } else if (/\br[ _-]?x\b|x[-\s]?axis|pauli[-\s]?x|bit[-\s]?flip/.test(label)) {
    // Rotate around X axis: |0⟩ (+Z) → −Y/+Y toward |1⟩
    autoFromTh = 0; autoFromPh = -90; autoToTh = 120; autoToPh = -90;
    axisHint = 'Rotation about X-axis';
    if (!stateBadge) stateBadge = 'Rₓ(θ)|0⟩';
  } else if (/y\|0⟩|worked example:\s*y\|0⟩/.test(label)) {
    autoFromTh = 0; autoFromPh = 0; autoToTh = 180; autoToPh = 0;
    axisHint = 'Y|0⟩ = i|1⟩ (180° rotation about Y-axis)';
    if (!stateBadge) stateBadge = 'i|1⟩ (−Z)';
  } else if (/\br[ _-]?y\b|y[-\s]?axis|pauli[-\s]?y/.test(label)) {
    // Rotate around Y axis: |0⟩ (+Z) → +X (equator)
    autoFromTh = 0; autoFromPh = 0; autoToTh = 90; autoToPh = 0;
    axisHint = 'Rotation about Y-axis';
    if (!stateBadge) stateBadge = 'Rᵧ(θ)|0⟩';
  } else if (/\bs[-\s]?gate\b|diag\(1,\s*i\)/.test(label)) {
    autoFromTh = 90; autoFromPh = 0; autoToTh = 90; autoToPh = 90;
    axisHint = 'S gate: +90° Z-phase (P(0), P(1) unchanged)';
    isPhaseRotation = true;
    if (!stateBadge) stateBadge = '|+⟩ → |+i⟩';
  } else if (/\bt[-\s]?gate\b|pi\/4|π\/4/.test(label)) {
    autoFromTh = 90; autoFromPh = 0; autoToTh = 90; autoToPh = 45;
    axisHint = 'T gate: +45° Z-phase (P(0), P(1) unchanged)';
    isPhaseRotation = true;
    if (!stateBadge) stateBadge = 'T|+⟩';
  } else if (/\br[ _-]?z\b|phase|z[-\s]?rotat|z[-\s]?gate/.test(label)) {
    autoFromTh = 90; autoFromPh = 0; autoToTh = 90; autoToPh = 110;
    axisHint = 'Z-axis phase rotation (P(0), P(1) unchanged)';
    isPhaseRotation = true;
    if (!stateBadge) stateBadge = 'R_z(φ)|+⟩';
  } else if (/hadamard|\bh[-\s]?gate\b|\|\+⟩/.test(label)) {
    autoFromTh = 0; autoFromPh = 0; autoToTh = 90; autoToPh = 0;
    axisHint = 'Hadamard: |0⟩ → |+⟩ (50/50 Z-basis)';
    if (!stateBadge) stateBadge = '|+⟩';
  } else if (/\|0⟩/.test(label)) {
    // Explicit |0⟩ stays at +Z pole
    autoFromTh = 0; autoFromPh = 0; autoToTh = 0; autoToPh = 0;
    axisHint = 'Initial state |0⟩ at +Z pole';
    if (!stateBadge) stateBadge = '|0⟩';
  } else if (/\|1⟩/.test(label)) {
    autoFromTh = 180; autoFromPh = 0; autoToTh = 180; autoToPh = 0;
    axisHint = 'State |1⟩ at −Z pole';
    if (!stateBadge) stateBadge = '|1⟩';
  }

  // Keep sphere and ±Z labels cleanly separated from heading (no overlap with title!)
  const top = 195;
  const bottom = (scene.points ?? []).length > 0 ? h - 175 : h - 65;
  const cx = w * 0.48;
  const cy = (top + bottom) / 2;
  const R = Math.min(w * 0.27, Math.max(90, (bottom - top) / 2 / 1.38));
  const proj = (x: number, y: number, z: number): [number, number] => [cx + R * (x + 0.36 * y), cy - R * (z + 0.22 * y)];

  const th = lerp(autoFromTh, autoToTh, rotP) * (Math.PI / 180);
  const ph = lerp(autoFromPh, autoToPh, rotP) * (Math.PI / 180);

  const vx = Math.sin(th) * Math.cos(ph);
  const vy = Math.sin(th) * Math.sin(ph);
  const vz = Math.cos(th);
  const tip = proj(vx, vy, vz);
  const xProj = proj(vx, 0, 0);
  const zProj = proj(0, 0, vz);
  const startTip = proj(
    Math.sin(autoFromTh * Math.PI / 180) * Math.cos(autoFromPh * Math.PI / 180),
    Math.sin(autoFromTh * Math.PI / 180) * Math.sin(autoFromPh * Math.PI / 180),
    Math.cos(autoFromTh * Math.PI / 180),
  );

  // Dashed rotation arc trail showing exact gate trajectory (keep φ fixed on great-circle rotations from a pole!)
  const arcSteps = 20;
  const fromIsPole = autoFromTh === 0 || autoFromTh === 180;
  const hasArc = Math.abs(autoToTh - autoFromTh) > 2 || Math.abs(autoToPh - autoFromPh) > 2;
  const arcPath = hasArc
    ? Array.from({ length: arcSteps + 1 }, (_, i) => {
        const f = (i / arcSteps) * rotP;
        const aTh = lerp(autoFromTh, autoToTh, f) * (Math.PI / 180);
        const aPh = (fromIsPole ? autoToPh : lerp(autoFromPh, autoToPh, f)) * (Math.PI / 180);
        const pt = proj(Math.sin(aTh) * Math.cos(aPh), Math.sin(aTh) * Math.sin(aPh), Math.cos(aTh));
        return `${i === 0 ? 'M' : 'L'} ${pt[0].toFixed(1)} ${pt[1].toFixed(1)}`;
      }).join(' ')
    : '';

  const eqPts = Array.from({ length: 48 }, (_, i) => {
    const a = (i / 48) * 2 * Math.PI;
    return proj(Math.cos(a), Math.sin(a), 0);
  });
  const eqPath = eqPts.map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt[0].toFixed(1)} ${pt[1].toFixed(1)}`).join(' ') + ' Z';
  const zTopY = Math.max(166, proj(0, 0, 1.24)[1]);

  return (
    <g>
      <T x={56} y={84} size={TYPE_MC.subtitle} weight={600} color={MC.cyan} opacity={p0}>{scene.heading ?? 'Bloch Sphere'}</T>
      <T x={56} y={122} size={22} color={isPhaseRotation ? MC.violet : MC.muted} opacity={p0}>
        {scene.subheading ?? axisHint}
      </T>

      <g opacity={p0}>
        <circle cx={cx} cy={cy} r={R} fill="none" stroke={MC.gridMajor} strokeWidth={2.5} />
        <path d={eqPath} fill="none" stroke={MC.dim} strokeWidth={2} strokeDasharray="6 6" />
        <Arrow x1={proj(0, 0, -1.14)[0]} y1={proj(0, 0, -1.14)[1]} x2={proj(0, 0, 1.16)[0]} y2={proj(0, 0, 1.16)[1]} color={MC.axis} width={2.5} head={12} />
        <T x={proj(0, 0, 1.24)[0]} y={zTopY} size={24} math anchor="middle" color={MC.text}>|0⟩ (+Z)</T>
        <T x={proj(0, 0, -1.24)[0]} y={proj(0, 0, -1.24)[1] + 20} size={24} math anchor="middle" color={MC.muted}>|1⟩ (−Z)</T>
        <Arrow x1={proj(-1.12, 0, 0)[0]} y1={proj(-1.12, 0, 0)[1]} x2={proj(1.18, 0, 0)[0]} y2={proj(1.18, 0, 0)[1]} color={MC.axis} width={2.5} head={12} />
        <T x={proj(1.22, 0, 0)[0]} y={proj(1.22, 0, 0)[1] + 34} size={23} math anchor="end" color={MC.cyan}>|+⟩ (+X)</T>
        <Arrow x1={proj(0, -1.0, 0)[0]} y1={proj(0, -1.0, 0)[1]} x2={proj(0, 1.05, 0)[0]} y2={proj(0, 1.05, 0)[1]} color={MC.dim} width={2} head={10} />
        <T x={proj(0, 1.1, 0)[0] + 10} y={proj(0, 1.1, 0)[1] - 4} size={22} math anchor="start" color={MC.violet}>|+i⟩ (+Y)</T>
        <T x={proj(0, -1.1, 0)[0] - 10} y={proj(0, -1.1, 0)[1] + 22} size={21} math anchor="end" color={MC.dim}>|−i⟩ (−Y)</T>
      </g>

      {hasArc && (
        <g opacity={p0}>
          <Arrow x1={cx} y1={cy} x2={startTip[0]} y2={startTip[1]} color={MC.dim} width={3} head={12} />
          <circle cx={startTip[0]} cy={startTip[1]} r={4.5} fill={MC.dim} />
          <path d={arcPath} fill="none" stroke={isPhaseRotation ? MC.violet : MC.cyan} strokeWidth={3.5} strokeDasharray="8 6" />
        </g>
      )}

      <g opacity={p1}>
        <line x1={tip[0]} y1={tip[1]} x2={xProj[0]} y2={xProj[1]} stroke={MC.cyan} strokeWidth={2} strokeDasharray="5 5" />
        <line x1={tip[0]} y1={tip[1]} x2={zProj[0]} y2={zProj[1]} stroke={MC.violet} strokeWidth={2} strokeDasharray="5 5" />
      </g>

      <Arrow x1={cx} y1={cy} x2={tip[0]} y2={tip[1]} color={MC.green} width={5} head={18} />
      <circle cx={tip[0]} cy={tip[1]} r={6} fill={MC.green} />
      {stateBadge && (
        <T x={tip[0] + (vy < -0.2 ? 22 : 16)} y={tip[1] + (vy < -0.2 ? 32 : -10)} size={25} math weight={700} color={MC.green} opacity={Math.max(0.4, rotP)}>{stateBadge}</T>
      )}

      {(scene.points ?? []).length > 0 && (() => {
        const summary = (scene.points ?? []).slice(0, 3).join('   ·   ');
        const fs = fitSize(summary, 22, w - 150, false, 500);
        return (
          <g opacity={p1}>
            <Card x={56} y={h - 140} w={w - 112} h={84} color={MC.cyan} fill={0.08} edge={1.2} r={14} />
            <T x={w / 2} y={h - 88} size={fs} anchor="middle" color={MC.text} weight={500}>{summary}</T>
          </g>
        );
      })()}
    </g>
  );
};

// ═══ Generic Matrix Display Stage (type: "matrix") ════════════════════════════════════════════════════════
export const MatrixDisplayStage: React.FC<StageProps> = ({ t, w, h, scene }) => {
  const p0 = prog(t, t.start, 18);
  const rows: string[][] = scene.rows ?? [['a', 'b'], ['c', 'd']];
  const pts: string[] = scene.points ?? [];
  // the matrix fills the space between the heading and the point cards: as large as height and width allow
  const top = 165;
  const bottom = pts.length ? 455 : h - 70;
  const nRows = Math.max(1, rows.length);
  const nCols = Math.max(1, ...rows.map((r) => r.length));
  const cellW = (s: number) => Math.max(s * 2.2, Math.max(0, ...rows.flat().map((c) => measure(String(c), s, true))) + 34);
  let matSize = Math.min(64, (bottom - top - 40) / (nRows * 1.65 + 0.4)); // + label line
  while (matSize > 20 && nCols * cellW(matSize) > w - 220) matSize -= 2;
  matSize = Math.max(20, Math.floor(matSize));
  const matY = top + (bottom - top - matSize * 0.9) / 2;

  return (
    <g>
      <T x={56} y={88} size={TYPE_MC.subtitle} weight={600} color={MC.cyan} opacity={p0}>{scene.heading ?? 'Matrix Operator'}</T>
      {scene.explanation && <T x={56} y={128} size={23} color={MC.muted} opacity={p0}>{scene.explanation}</T>}
      <g opacity={p0} transform={`translate(0 ${(1 - p0) * 14})`}>
        <MatrixGrid x={w * 0.5} y={matY} rows={rows} size={matSize} color={MC.cyan} label={scene.name ?? ''} />
      </g>
      {pts.slice(0, 3).map((pt, i) => {
        const pi = prog(t, cueAt(t, Math.min(i + 1, Math.max(0, t.cues.length - 1))), 20);
        const y = 475 + i * 82;
        return (
          <g key={i} opacity={pi} transform={`translate(0 ${(1 - pi) * 12})`}>
            <Card x={56} y={y} w={w - 112} h={68} color={i % 2 ? MC.violet : MC.cyan} fill={0.07} edge={1.1} r={12} />
            <T x={84} y={y + 42} size={24} color={MC.text} weight={500}>{pt}</T>
          </g>
        );
      })}
    </g>
  );
};

// ═══ Typeset Math Formula / Equation Build Stage ═══════════════════════════════════════════════════════════
export const MathFormulaStage: React.FC<StageProps> = ({ t, w, h, scene, spec }) => {
  const p0 = prog(t, t.start, 18);
  const title = scene.heading ?? scene.title ?? 'Key Concept';
  const titleSize = fitSize(title, TYPE_MC.subtitle, w - 112, false, 600);
  const formula = scene.formula ?? '';
  const items: string[] = w < 900 && formula ? [] : (scene.points ?? scene.steps ?? []).slice(0, 5);
  const explanation = scene.explanation ?? scene.subheading ?? '';

  return (
    <g>
      <T x={56} y={88} size={titleSize} weight={600} color={MC.cyan} opacity={p0}>{title}</T>
      {explanation && <T x={56} y={128} size={fitSize(explanation, 22, w - 112, false, 400)} color={MC.muted} opacity={p0}>{explanation}</T>}

      {formula && (
        <g opacity={prog(t, cueAt(t, 0), 20)}>
          <Card x={56} y={175} w={w - 112} h={132} color={MC.cyan} fill={0.09} edge={1.6} r={18} />
          <T x={w / 2} y={252} size={fitSize(formula, 38, w - 160, true, 700)} math anchor="middle" weight={700} color={MC.text}>{formula}</T>
        </g>
      )}

      {items.map((pt, i) => {
        const pi = prog(t, cueAt(t, Math.min(i, Math.max(0, t.cues.length - 1))), 18);
        const startY = formula ? 342 : 185;
        const rowH = Math.min(104, Math.floor((h - startY - 60) / Math.max(1, items.length)) - 14);
        const y = startY + i * (rowH + 14);
        const col = i % 2 === 0 ? MC.cyan : MC.violet;
        return (
          <g key={i} opacity={pi} transform={`translate(0 ${(1 - pi) * 12})`}>
            <Card x={56} y={y} w={w - 112} h={rowH} color={col} fill={0.07} edge={1.1} r={14} />
            <T x={84} y={y + rowH * 0.62} size={fitSize(pt, 24, w - 170, false, 500)} color={MC.text} weight={500}>{pt}</T>
          </g>
        );
      })}
    </g>
  );
};

// ═══ Code Snippet Stage (type: "code_snippet") ════════════════════════════════════════════════════════════
export const CodeCardStage: React.FC<StageProps> = ({ t, w, h, scene }) => {
  const p0 = prog(t, t.start, 18);
  const title = scene.heading ?? 'Python / Qiskit Simulation';
  const lines = String(scene.code ?? '').split('\n').slice(0, 14);
  const lang = String(scene.language ?? 'python').toUpperCase();
  // Badge sized to its text; the title gets the width left of it, so the two never touch.
  const badgeW = Math.max(112, Math.round(lang.length * 18 * 0.68 + 32));

  const baseCodeSize = w > 900 ? (lines.length <= 6 ? 32 : lines.length <= 10 ? 27 : 24) : 23;
  const maxLineLen = Math.max(1, ...lines.map((l) => l.length));
  const uniformCodeSize = Math.max(15, Math.min(baseCodeSize, Math.floor((w - 170) / (maxLineLen * 0.6))));
  const showFooter = Boolean(scene.explanation) && w > 900;
  const cardH = showFooter ? h - 280 : h - 180;
  const lineStep = Math.max(36, Math.min(58, Math.floor((cardH - 70) / Math.max(1, lines.length))));

  return (
    <g>
      <T x={56} y={88} size={fitSize(title, TYPE_MC.subtitle, w - 56 - badgeW - 56 - 24, false, 600)} weight={600} color={MC.cyan} opacity={p0}>{title}</T>
      <g opacity={p0}>
        <Card x={w - 56 - badgeW} y={56} w={badgeW} h={38} color={MC.green} fill={0.14} edge={1.2} r={10} />
        <T x={w - 56 - badgeW / 2} y={81} size={18} weight={700} anchor="middle" color={MC.green}>{lang}</T>
      </g>

      <Card x={56} y={136} w={w - 112} h={cardH} color={MC.blue} fill={0.1} edge={1.4} r={16} />
      {lines.map((ln, i) => {
        const pi = prog(t, cueAt(t, Math.min(Math.floor(i / 2), Math.max(0, t.cues.length - 1))), 14);
        const y = 196 + i * lineStep;
        const isComment = ln.trim().startsWith('#');
        return (
          <T key={i} x={84} y={y} size={uniformCodeSize} code color={isComment ? MC.muted : MC.text} opacity={pi}>{ln || ' '}</T>
        );
      })}

      {showFooter && (
        <g opacity={prog(t, cueAt(t, Math.max(0, t.cues.length - 1)), 18)}>
          <Card x={56} y={h - 122} w={w - 112} h={72} color={MC.cyan} fill={0.08} edge={1.1} r={12} />
          <T x={w / 2} y={h - 78} size={fitSize(scene.explanation, 22, w - 160, false, 500)} anchor="middle" color={MC.text}>{scene.explanation}</T>
        </g>
      )}
    </g>
  );
};

// ═══ Measurement Outcomes Stage (type: "measurement") ═════════════════════════════════════════════════════
export const MeasurementStage: React.FC<StageProps> = ({ t, w, h, scene }) => {
  const p0 = prog(t, t.start, 18);
  // episode data names the field `probability`; older plans used `prob`. Never fall back to a made-up 50%.
  const outcomes: Array<{ label: string; prob?: number; probability?: number; count?: number }> = scene.outcomes ?? [];
  const shots = scene.shots ? `${scene.shots} shots` : 'Ideal Born-rule distribution';

  return (
    <g>
      <T x={56} y={88} size={fitSize(scene.heading ?? 'Measurement Outcomes', TYPE_MC.subtitle, w - 112, false, 600)} weight={600} color={MC.cyan} opacity={p0}>{scene.heading ?? 'Measurement Outcomes'}</T>
      <T x={56} y={128} size={22} color={MC.muted} opacity={p0}>{`${scene.subheading ?? ''}  ·  ${shots}`}</T>
      {scene.stateLabel && (
        <g opacity={p0}>
          <Card x={56} y={160} w={w - 112} h={72} color={MC.violet} fill={0.08} edge={1.2} r={14} />
          <T x={w / 2} y={205} size={28} math anchor="middle" color={MC.text}>{scene.stateLabel}</T>
        </g>
      )}

      {(() => {
        // Long labels such as "0 (constant)" push the bars right instead of being hidden under them.
        const shown = outcomes.slice(0, 4);
        const maxLen = Math.max(1, ...shown.map((o) => String(o.label ?? '').length));
        const barX = Math.round(Math.min(Math.max(180, 76 + maxLen * 30 * 0.56 + 24), w * 0.45));
        const labelSize = Math.min(30, (barX - 76 - 20) / (maxLen * 0.56));
        const barMaxW = w - barX - 160;
        return shown.map((o, i) => {
          const pi = prog(t, cueAt(t, Math.min(i + 1, Math.max(0, t.cues.length - 1))), 22);
          const y = 272 + i * 116;
          const prob = clamp01(Number(o.probability ?? o.prob ?? 0));
          const col = prob > 0.7 ? MC.green : prob > 0.1 ? MC.cyan : MC.dim;
          return (
            <g key={i} opacity={p0}>
              <T x={76} y={y + 42} size={labelSize} math weight={700} color={MC.text}>{o.label}</T>
              <rect x={barX} y={y + 8} width={barMaxW} height={48} rx={12} fill={MC.bg2} stroke={MC.panelEdge} strokeWidth={1.5} />
              <rect x={barX} y={y + 8} width={Math.max(6, barMaxW * prob * pi)} height={48} rx={12} fill={col} opacity={0.85} />
              <T x={barX + barMaxW + 18} y={y + 42} size={26} weight={700} color={col}>{`${Math.round(prob * 100)}%`}</T>
            </g>
          );
        });
      })()}

      {scene.caption && w > 900 && (
        <g opacity={prog(t, cueAt(t, Math.max(0, t.cues.length - 1)), 18)}>
          <Card x={56} y={h - 122} w={w - 112} h={72} color={MC.green} fill={0.08} edge={1.2} r={12} />
          <T x={w / 2} y={h - 78} size={fitSize(scene.caption, 23, w - 160, false, 600)} anchor="middle" color={MC.green} weight={600}>{scene.caption}</T>
        </g>
      )}
    </g>
  );
};

// ═══ B7 Specific: Bell States & CHSH Inequality Stage ═════════════════════════════════════════════════════
export const BellChshStage: React.FC<StageProps> = ({ t, w, h, scene, spec }) => {
  const p0 = prog(t, t.start, 18);
  const p1 = prog(t, cueAt(t, 1), 22);
  const p2 = prog(t, cueAt(t, 2), 24);
  const variant = spec?.variant ?? 'bell_states';

  if (variant === 'chsh') {
    const gaugeW = w - 160;
    const clFrac = 2.0 / 3.0;
    const qFrac = 2.828 / 3.0;
    return (
      <g>
        <T x={56} y={88} size={TYPE_MC.subtitle} weight={600} color={MC.cyan} opacity={p0}>{scene.heading ?? 'CHSH Bell Test: Classical vs Quantum'}</T>
        <T x={56} y={128} size={22} color={MC.muted} opacity={p0}>S = E(a,b) − E(a,b′) + E(a′,b) + E(a′,b′)</T>

        <g opacity={p1}>
          <T x={80} y={240} size={fitSize('Classical Local Hidden Variables:  |S| ≤ 2.00', 25, w - 130, false, 600)} weight={600} color={MC.amber}>Classical Local Hidden Variables:  |S| ≤ 2.00</T>
          <rect x={80} y={266} width={gaugeW} height={52} rx={12} fill={MC.bg2} stroke={MC.panelEdge} strokeWidth={1.5} />
          <rect x={80} y={266} width={gaugeW * clFrac * p1} height={52} rx={12} fill={MC.amber} opacity={0.85} />
          <T x={80 + gaugeW * clFrac + 16} y={301} size={24} weight={700} color={MC.amber}>2.00</T>
        </g>

        <g opacity={p2}>
          <T x={80} y={400} size={fitSize('Quantum Bell State |Φ⁺⟩ (Tsirelson):  |S| = 2√2 ≈ 2.828', 25, w - 130, false, 600)} weight={600} color={MC.green}>Quantum Bell State |Φ⁺⟩ (Tsirelson):  |S| = 2√2 ≈ 2.828</T>
          <rect x={80} y={426} width={gaugeW} height={52} rx={12} fill={MC.bg2} stroke={MC.panelEdge} strokeWidth={1.5} />
          <rect x={80} y={426} width={gaugeW * qFrac * p2} height={52} rx={12} fill={MC.green} opacity={0.88} />
          <T x={Math.min(w - 95, 80 + gaugeW * qFrac + 14)} y={461} size={22} weight={700} color={MC.green}>2.828</T>
        </g>

        <g opacity={p2}>
          <Card x={80} y={540} w={w - 160} h={160} color={MC.cyan} fill={0.08} edge={1.4} r={16} />
          <T x={110} y={590} size={24} weight={700} color={MC.cyan}>Experimental Verdict:</T>
          <T x={110} y={632} size={21} color={MC.text}>Any measured |S| &gt; 2 rules out local hidden variables</T>
          <T x={110} y={666} size={21} color={MC.green} weight={600}>and certifies genuine quantum entanglement.</T>
        </g>
      </g>
    );
  }

  const bells = [
    { ket: '|Φ⁺⟩ = (|00⟩ + |11⟩)/√2', tag: 'Same bits · Phase +', col: MC.cyan },
    { ket: '|Φ⁻⟩ = (|00⟩ − |11⟩)/√2', tag: 'Same bits · Phase −', col: MC.blue },
    { ket: '|Ψ⁺⟩ = (|01⟩ + |10⟩)/√2', tag: 'Opposite bits · Phase +', col: MC.violet },
    { ket: '|Ψ⁻⟩ = (|01⟩ − |10⟩)/√2', tag: 'Opposite bits · Phase −', col: MC.green },
  ];
  return (
    <g>
      <T x={56} y={88} size={TYPE_MC.subtitle} weight={600} color={MC.cyan} opacity={p0}>{scene.heading ?? 'The Four Bell States'}</T>
      <T x={56} y={128} size={22} color={MC.muted} opacity={p0}>Maximally entangled 2-qubit basis</T>
      {bells.map((b, i) => {
        const pi = prog(t, cueAt(t, Math.min(i, Math.max(0, t.cues.length - 1))), 18);
        const y = 180 + i * 136;
        return (
          <g key={i} opacity={pi} transform={`translate(0 ${(1 - pi) * 12})`}>
            <Card x={56} y={y} w={w - 112} h={112} color={b.col} fill={0.08} edge={1.4} r={16} />
            <T x={88} y={y + 52} size={28} math weight={700} color={MC.text}>{b.ket}</T>
            <T x={88} y={y + 88} size={21} weight={600} color={b.col}>{b.tag}</T>
          </g>
        );
      })}
    </g>
  );
};

// ═══ B8 Specific: Toffoli & Phase Kickback Stage ══════════════════════════════════════════════════════════
export const PhaseKickbackStage: React.FC<StageProps> = ({ t, w, h, scene, spec }) => {
  const p0 = prog(t, t.start, 18);
  const p1 = prog(t, cueAt(t, 1), 22);
  const p2 = prog(t, cueAt(t, 2), 24);
  const variant = spec?.variant ?? 'kickback';

  if (variant === 'toffoli') {
    const rows = [
      ['0', '0', '0', '0'],
      ['0', '1', '0', '0'],
      ['1', '0', '0', '0'],
      ['1', '1', '0', '1 (FLIP!)'],
    ];
    return (
      <g>
        <T x={56} y={88} size={TYPE_MC.subtitle} weight={600} color={MC.cyan} opacity={p0}>{scene.heading ?? 'Toffoli Gate (CCNOT): Reversible AND'}</T>
        <T x={56} y={128} size={22} color={MC.muted} opacity={p0}>|a, b, c⟩ → |a, b, c ⊕ (a · b)⟩</T>
        <g opacity={p1}>
          <Card x={56} y={180} w={w - 112} h={420} color={MC.violet} fill={0.06} edge={1.3} r={18} />
          <T x={110} y={230} size={24} weight={700} color={MC.cyan}>a</T>
          <T x={210} y={230} size={24} weight={700} color={MC.cyan}>b</T>
          <T x={310} y={230} size={24} weight={700} color={MC.muted}>c_in</T>
          <T x={440} y={230} size={24} weight={700} color={MC.green}>c_out = c ⊕ (a·b)</T>
          {rows.map((r, i) => {
            const y = 295 + i * 72;
            const hi = i === 3;
            return (
              <g key={i} opacity={hi ? p2 : p1}>
                {hi && <rect x={76} y={y - 34} width={w - 152} height={54} rx={10} fill={MC.green} opacity={0.16} />}
                <T x={110} y={y} size={26} math color={hi ? MC.green : MC.text}>{r[0]}</T>
                <T x={210} y={y} size={26} math color={hi ? MC.green : MC.text}>{r[1]}</T>
                <T x={310} y={y} size={26} math color={MC.muted}>{r[2]}</T>
                <T x={440} y={y} size={26} math weight={hi ? 700 : 400} color={hi ? MC.green : MC.text}>{r[3]}</T>
              </g>
            );
          })}
        </g>
      </g>
    );
  }

  return (
    <g>
      <T x={56} y={88} size={TYPE_MC.subtitle} weight={600} color={MC.cyan} opacity={p0}>{scene.heading ?? 'Phase Kickback Mechanism'}</T>
      <T x={56} y={128} size={22} color={MC.muted} opacity={p0}>Target eigenstate |u⟩ kicks e^(iφ) back onto the control qubit</T>
      <g opacity={p1}>
        <Card x={56} y={190} w={w - 112} h={160} color={MC.cyan} fill={0.07} edge={1.3} r={16} />
        <T x={84} y={248} size={fitSize('1. Control in |+⟩ = (|0⟩ + |1⟩)/√2,  Target in |u⟩ with U|u⟩ = e^(iφ)|u⟩', 23, w - 168, false, 700)} weight={700} color={MC.cyan}>1. Control in |+⟩ = (|0⟩ + |1⟩)/√2,  Target in |u⟩ with U|u⟩ = e^(iφ)|u⟩</T>
        <T x={84} y={306} size={28} math color={MC.text}>(|0⟩|u⟩ + |1⟩ U|u⟩) / √2</T>
      </g>
      <g opacity={p2}>
        <Card x={56} y={390} w={w - 112} h={180} color={MC.green} fill={0.09} edge={1.5} r={16} />
        <T x={90} y={450} size={24} weight={700} color={MC.green}>2. Eigenvalue e^(iφ) factors onto |1⟩ of the Control:</T>
        <T x={90} y={512} size={30} math weight={700} color={MC.green}>((|0⟩ + e^(iφ)|1⟩)/√2) ⊗ |u⟩</T>
      </g>
    </g>
  );
};

// ═══ B9 Specific: Universal Gate Sets & T-Gate Decomposition ══════════════════════════════════════════════
export const GateDecompStage: React.FC<StageProps> = ({ t, w, h, scene }) => {
  const p0 = prog(t, t.start, 18);
  const p1 = prog(t, cueAt(t, 1), 22);
  const p2 = prog(t, cueAt(t, 2), 24);
  return (
    <g>
      <T x={56} y={88} size={TYPE_MC.subtitle} weight={600} color={MC.cyan} opacity={p0}>{scene.heading ?? 'Universal Gate Set: Clifford + T'}</T>
      <T x={56} y={128} size={22} color={MC.muted} opacity={p0}>Any n-qubit unitary U can be approximated to precision ε</T>
      <g opacity={p1}>
        <Card x={56} y={190} w={(w - 136) / 2} h={270} color={MC.amber} fill={0.07} edge={1.3} r={16} />
        <T x={84} y={244} size={26} weight={700} color={MC.amber}>Clifford Only</T>
        <T x={84} y={292} size={24} math color={MC.text}>{`{ H, S, CNOT }`}</T>
        <T x={84} y={348} size={21} color={MC.muted}>• Creates Bell entanglement</T>
        <T x={84} y={388} size={21} color={MC.muted}>• Gottesman-Knill: efficient</T>
        <T x={84} y={424} size={21} color={MC.amber}>  classical simulation!</T>
      </g>
      <g opacity={p2}>
        <Card x={80 + (w - 136) / 2} y={190} w={(w - 136) / 2} h={270} color={MC.green} fill={0.09} edge={1.5} r={16} />
        <T x={108 + (w - 136) / 2} y={244} size={26} weight={700} color={MC.green}>Clifford + T (Universal)</T>
        <T x={108 + (w - 136) / 2} y={292} size={24} math color={MC.text}>{`{ H, S, T, CNOT }`}</T>
        <T x={108 + (w - 136) / 2} y={348} size={21} color={MC.text}>• Non-Clifford T = Rz(π/4)</T>
        <T x={108 + (w - 136) / 2} y={388} size={21} color={MC.green}>• Approximates any U:</T>
        <T x={108 + (w - 136) / 2} y={424} size={21} math color={MC.green}>  ‖C − U‖ &lt; ε,  T ≈ 3 log₂(1/ε)</T>
      </g>
    </g>
  );
};

// ═══ D · energy levels: each state sits at its energy; the lowest level is the ground (answer) level ═══════════
// spec.states: [{ ket, energy, cue }] copied from the scene's own table (values never computed or invented here).
export const EnergyLevelsStage: React.FC<StageProps> = ({ t, w, h, scene, spec }) => {
  const states: Array<{ ket: string; energy: number; cue?: number }> = spec.states ?? [];
  const energies = [...new Set(states.map((s) => s.energy))].sort((a, b) => a - b);
  const lo = energies[0] ?? 0, hi = energies[energies.length - 1] ?? 1;
  const top = 220, bottom = h - 150, axisX = 150;
  const yOf = (e: number) => (hi === lo ? (top + bottom) / 2 : bottom - ((e - lo) / (hi - lo)) * (bottom - top));
  const p0 = prog(t, t.start, 20);
  const pGround = prog(t, cueAt(t, spec.groundCue ?? t.cues.length - 1), 24);
  const maxOnLevel = Math.max(1, ...energies.map((e) => states.filter((s) => s.energy === e).length));
  const hasGroundCard = w >= 900;
  const slotW = Math.min(210, Math.max(115, (w - axisX - (hasGroundCard ? 300 : 120)) / Math.max(2, maxOnLevel)));
  return (
    <g>
      {/* the side card carries the heading; the board shows a short kicker */}
      {spec.subtitle && <T x={56} y={88} size={fitSize(spec.subtitle, TYPE_MC.subtitle, w - 112, true, 600)} math weight={600} color={MC.muted} opacity={p0}>{spec.subtitle}</T>}
      <g opacity={p0}>
        <Arrow x1={axisX} y1={bottom + 40} x2={axisX} y2={top - 50} color={MC.axis} width={3} head={14} />
        <T x={axisX - 20} y={top - 66} size={TYPE_MC.small} color={MC.muted} anchor="middle">{spec.axisLabel ?? 'energy'}</T>
      </g>
      {energies.map((e, li) => {
        const y = yOf(e);
        const onLevel = states.filter((s) => s.energy === e);
        const ground = e === lo;
        const isLeakage = onLevel.some((s) => /leakage|\|2⟩/i.test(s.ket));
        const pl = prog(t, cueAt(t, Math.min(...onLevel.map((s) => s.cue ?? 0))), 20);
        const col = ground ? MC.green : isLeakage ? MC.amber : spec.hideTicks ? MC.cyan : MC.violet;
        const tickLabel = spec.hideTicks ? `E_${li}` : (e > 0 ? '+' : e < 0 ? '−' : '') + String(Math.abs(e));
        const x0 = axisX + 60, x1 = x0 + Math.max(2, onLevel.length) * slotW + 40;
        return (
          <g key={li}>
            <line x1={x0} y1={y} x2={lerp(x0, x1, pl)} y2={y} stroke={col} strokeWidth={ground ? 6 : 4} strokeLinecap="round" opacity={0.9} />
            <T x={axisX - 22} y={y + 10} size={TYPE_MC.label} math anchor="end" color={col} opacity={pl}>{tickLabel}</T>
            {onLevel.map((s, k) => {
              const ps = prog(t, cueAt(t, s.cue ?? 0), 20);
              return (
                <g key={k} opacity={ps} transform={`translate(0 ${(1 - ps) * -14})`}>
                  <T x={x0 + 40 + k * slotW + slotW / 2} y={y - 22} size={TYPE_MC.eq} math weight={600} anchor="middle" color={MC.text}>{s.ket}</T>
                </g>
              );
            })}
            {ground && hasGroundCard && (
              <g opacity={pGround}>
                <Card x={x1 + 24} y={y - 44} w={Math.max(160, w - x1 - 64)} h={76} color={MC.green} fill={0.12} edge={1.4} r={14} />
                <T x={x1 + 24 + Math.max(160, w - x1 - 64) / 2} y={y + 6} size={fitSize(spec.groundLabel ?? 'ground states', TYPE_MC.label, Math.max(120, w - x1 - 104), false, 700)} weight={700} anchor="middle" color={MC.green}>{spec.groundLabel ?? 'ground states'}</T>
              </g>
            )}
          </g>
        );
      })}
      {spec.caption && <T x={w / 2} y={h - 70} size={fitSize(spec.caption, TYPE_MC.note, w - 120, true)} math anchor="middle" color={MC.muted} opacity={pGround}>{spec.caption}</T>}
    </g>
  );
};

// ═══ D · gap comparison: two schematic level pairs (ground + first excited) with the gap Δ marked ═══════════════
// Schematic only: the source gives no numbers, so the drawing says so and shows no scale.
export const GapPairStage: React.FC<StageProps> = ({ t, w, h, scene, spec }) => {
  const panels: Array<[string, string[], number, string]> = [
    [scene.leftTitle ?? '', scene.leftPoints ?? [], 0.62, MC.cyan],
    [scene.rightTitle ?? '', scene.rightPoints ?? [], 0.06, MC.violet],
  ];
  const gw = 40, pw = (w - 112 - gw) / 2, p0 = prog(t, t.start, 20);
  const boxTop = 150, diagTop = 250, diagH = 300;
  return (
    <g>
      {/* the side card carries the heading; only an explicit kicker is repeated on the board */}
      {spec.kicker && <T x={56} y={88} size={TYPE_MC.subtitle} weight={600} color={MC.muted} opacity={p0}>{spec.kicker}</T>}
      {panels.map(([title, pts, gap, col], i) => {
        const x = 56 + i * (pw + gw);
        const pp = prog(t, t.start + i * 24, 20);
        const yG = diagTop + diagH - 30, yE = yG - gap * (diagH - 60) - 6;
        const lx0 = x + (w < 1000 ? 100 : 90), lx1 = x + pw - (w < 1000 ? 70 : 150);
        const ax = lx1 + 50;
        return (
          <g key={i} opacity={pp}>
            <Card x={x} y={boxTop} w={pw} h={h - boxTop - 40} color={col} fill={0.06} edge={1.2} r={18} />
            <T x={x + 32} y={boxTop + 56} size={fitSize(title, 36, pw - 64, false, 700)} weight={700} color={col}>{title}</T>
            <line x1={lx0} y1={yE} x2={lx1} y2={yE} stroke={MC.muted} strokeWidth={4} strokeLinecap="round" />
            {/* when the levels nearly touch, lift the label so "excited" and "ground" never collide */}
            <T x={lx0 - 14} y={Math.min(yE + 8, yG - 34)} size={TYPE_MC.small} anchor="end" color={MC.muted}>excited</T>
            <line x1={lx0} y1={yG} x2={lx1} y2={yG} stroke={MC.green} strokeWidth={6} strokeLinecap="round" />
            <T x={lx0 - 14} y={yG + 8} size={TYPE_MC.small} anchor="end" color={MC.green}>ground</T>
            <line x1={ax} y1={yE} x2={ax} y2={yG} stroke={MC.amber} strokeWidth={3} />
            <line x1={ax - 12} y1={yE} x2={ax + 12} y2={yE} stroke={MC.amber} strokeWidth={3} />
            <line x1={ax - 12} y1={yG} x2={ax + 12} y2={yG} stroke={MC.amber} strokeWidth={3} />
            <T x={ax + 22} y={(yE + yG) / 2 + 12} size={TYPE_MC.label} math weight={700} color={MC.amber}>Δ</T>
            {(() => {
              // each point starts below the previous one's last wrapped line (they overlapped when a point wrapped)
              const fsz = w < 1000 ? 24 : 30, lh = fsz * 1.2;
              let yy = diagTop + diagH + 70;
              return pts.map((s, k) => {
                const pr = prog(t, cueAt(t, Math.min(k, t.cues.length - 1)) + i * 30, 20);
                const ls = wrapText(s, fsz, pw - 80);
                const y0 = yy; yy += ls.length * lh + fsz * 0.6;
                return ls.map((l, li) => (
                  <T key={`${k}-${li}`} x={x + (w < 1000 ? 24 : 64)} y={y0 + li * lh} size={fsz} opacity={pr}>{(li ? '   ' : '•  ') + l}</T>
                ));
              });
            })()}
          </g>
        );
      })}
      <T x={w - 56} y={h - 10} size={18} anchor="end" color={MC.dim} opacity={p0}>schematic, not to scale</T>
    </g>
  );
};

// ═══ D · Stern–Gerlach sequence: one apparatus per measurement axis, two output beams each (two results only) ══
// spec.axes: ['z','x','z']; outcome text under each apparatus = the scene's own steps.
export const SternGerlachChainStage: React.FC<StageProps> = ({ t, w, h, scene, spec }) => {
  const axes: string[] = spec.axes ?? [];
  const steps: string[] = spec.notes ?? scene.steps ?? [];
  const sc: number[] = spec.cues ?? axes.map((_, i) => i);
  const n = Math.max(1, axes.length);
  const p0 = prog(t, t.start, 20);
  // the side card already carries the heading: the board shows only a short kicker and the centred diagram
  const slot = (w - 140) / n;
  const boxW = Math.min(190, slot - 44), boxH = 150, beamY = Math.round(h * 0.42);
  const narrowSg = w < 1000;
  return (
    <g>
      {spec.subtitle && <T x={56} y={88} size={TYPE_MC.subtitle} weight={600} color={MC.muted} opacity={p0}>{spec.subtitle}</T>}
      <g opacity={p0}>
        <line x1={40} y1={beamY} x2={70 + slot * 0.5 - boxW / 2} y2={beamY} stroke={MC.cyan} strokeWidth={4} />
        <T x={40} y={narrowSg ? beamY - boxH / 2 - 24 : beamY - 18} size={TYPE_MC.small} color={MC.muted}>spin beam</T>
      </g>
      {axes.map((ax, i) => {
        const cx = 70 + slot * (i + 0.5);
        const p = prog(t, cueAt(t, sc[i] ?? i), 24);
        const outLen = slot / 2 - boxW / 2 - 10;
        const last = i === n - 1;
        return (
          <g key={i} opacity={0.2 + 0.8 * p}>
            <Card x={cx - boxW / 2} y={beamY - boxH / 2} w={boxW} h={boxH} color={MC.violet} fill={0.14} edge={1.6} r={14} />
            <T x={cx} y={beamY - 16} size={fitSize('Stern–Gerlach', 24, boxW - 16, false, 700)} weight={700} anchor="middle" color={MC.muted}>Stern–Gerlach</T>
            <T x={cx} y={beamY + 38} size={44} math weight={700} anchor="middle" color={MC.violet}>{ax}</T>
            {last ? (
              // the final measurement: exactly two results, up or down
              <g>
                <line x1={cx + boxW / 2} y1={beamY - 30} x2={cx + boxW / 2 + outLen * p} y2={beamY - 30 - 50 * p} stroke={MC.cyan} strokeWidth={4} />
                <line x1={cx + boxW / 2} y1={beamY + 30} x2={cx + boxW / 2 + outLen * p} y2={beamY + 30 + 50 * p} stroke={MC.cyan} strokeWidth={4} />
                <T x={cx + boxW / 2 + outLen - 4} y={beamY - 94} size={TYPE_MC.small} anchor="end" color={MC.text} opacity={p}>up</T>
                <T x={cx + boxW / 2 + outLen - 4} y={beamY + 114} size={TYPE_MC.small} anchor="end" color={MC.text} opacity={p}>down</T>
              </g>
            ) : (
              // the result of this measurement goes on to the next apparatus
              <Arrow x1={cx + boxW / 2} y1={beamY} x2={cx + boxW / 2 + (slot - boxW) * p} y2={beamY} color={MC.cyan} width={4} head={14} />
            )}
            {wrapText(steps[i] ?? '', 28, slot - 30).map((l, li) => (
              <T key={li} x={cx} y={beamY + boxH / 2 + 110 + li * 38} size={28} anchor="middle" color={i === 0 ? MC.text : MC.amber} opacity={p}>{l}</T>
            ))}
          </g>
        );
      })}
      {spec.caption && <T x={w / 2} y={h - 60} size={fitSize(spec.caption, TYPE_MC.note, w - 120, true)} math anchor="middle" color={MC.green} opacity={prog(t, cueAt(t, t.cues.length - 1), 24)}>{spec.caption}</T>}
    </g>
  );
};

export const STAGES: Record<string, React.FC<any>> = {
  levels: EnergyLevelsStage,
  gapPair: GapPairStage,
  sgChain: SternGerlachChainStage,
  title: TitleStage,
  scalarToVector: ScalarToVectorStage,
  cards: CardsStage,
  columnOps: ColumnOpsStage,
  geometry: GeometryStage,
  ketNames: KetNamesStage,
  ketCombine: KetCombineStage,
  probability: ProbabilityStage,
  basis: BasisStage,
  dependent: DependentStage,
  doubling: DoublingStage,
  innerProduct: InnerProductStage,
  matrixAction: MatrixActionStage,
  commutation: CommutationStage,
  daggerOps: DaggerOpsStage,
  unitaryTest: UnitaryTestStage,
  passFail: PassFailStage,
  hermitianOps: HermitianOpsStage,
  circuit: CircuitStage,
  bloch: BlochStage,
  matrixDisplay: MatrixDisplayStage,
  outro: OutroStage,
  bars: BarsStage,
  rows: MathRowsStage,
  mathFormula: MathFormulaStage,
  codeCard: CodeCardStage,
  measurement: MeasurementStage,
  bellChsh: BellChshStage,
  phaseKickback: PhaseKickbackStage,
  gateDecomp: GateDecompStage,
  probabilityToolkit: ProbabilityToolkitStage,
  sternGerlach: SternGerlachStage,
  photonPolarization: PhotonPolarizationStage,
  adiabaticGap: AdiabaticGapStage,
};
