import React, { createContext, useContext } from 'react';
import { Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { getTheme, ThemeConfig } from '../styles/theme';
import { alpha, COLOR, SCENE_PADDING, TYPE } from '../styles/designSystem';

/**
 * Programmatic teaching visuals. The knowledge-base deck has no usable figures, so the
 * writer agent describes visuals as data and these components draw them.
 *
 * Timing: when the voiceover step supplies sentence cues, every reveal (bullet, step, gate,
 * bar, equation line) appears when the narrator reaches the matching sentence, and the item
 * being talked about is highlighted. Without cues, reveals spread over the scene.
 */

/**
 * Renders plain-text math nicely: "e^{iθ}" / "e^(iθ)" / "x^2" become superscripts and
 * "α_j" / "P_{0}" subscripts, so writers' ASCII notation looks like real notation on screen.
 */
const FRAC_RE = /(√?\([^()]+\)|√?[A-Za-z0-9.]+)\/(√?\([^()]+\)|√?[A-Za-z0-9.]+)/g;

/** Sup/subscripts only (no fractions). */
function scriptParts(text: string, keyBase: number): React.ReactNode[] {
  const parts: React.ReactNode[] = [];
  const re = /\^\{([^}]+)\}|\^\(([^)]+)\)|\^([\w.+\-−]+)|_\{([^}]+)\}|_([A-Za-z0-9]+)/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let k = keyBase;
  while ((m = re.exec(text))) {
    if (m.index > last) parts.push(text.slice(last, m.index));
    const sup = m[1] ?? m[2] ?? m[3];
    const sub = m[4] ?? m[5];
    parts.push(
      sup !== undefined ? (
        <sup key={k++} style={{ fontSize: '0.62em', lineHeight: 0 }}>{sup}</sup>
      ) : (
        <sub key={k++} style={{ fontSize: '0.62em', lineHeight: 0 }}>{sub}</sub>
      )
    );
    last = m.index + m[0].length;
  }
  if (last < text.length) parts.push(text.slice(last));
  return parts;
}

const stripParens = (t: string) => {
  const root = t.startsWith('√(') && t.endsWith(')');
  if (root) return t;
  return t.startsWith('(') && t.endsWith(')') ? t.slice(1, -1) : t;
};

/**
 * Renders plain-text math nicely: "e^{iθ}" / "e^(iθ)" / "x^2" become superscripts, "α_j" / "P_{0}" subscripts and
 * "a/b", "1/√2", "(1 − i)/2" become stacked fractions, so writers' ASCII notation looks like real notation on screen.
 */
export function MathText({ text }: { text: string }): React.ReactElement {
  const parts: React.ReactNode[] = [];
  let last = 0;
  let k = 0;
  let m: RegExpExecArray | null;
  FRAC_RE.lastIndex = 0;
  while ((m = FRAC_RE.exec(text))) {
    if (m.index > last) parts.push(...scriptParts(text.slice(last, m.index), 1000 * ++k));
    parts.push(
      <span key={`f${k++}`} style={{ display: 'inline-flex', flexDirection: 'column', alignItems: 'center', verticalAlign: 'middle', margin: '0 0.12em', lineHeight: 1.05, fontSize: '0.86em' }}>
        <span style={{ padding: '0 0.18em' }}>{scriptParts(stripParens(m[1]), 1000 * ++k)}</span>
        <span style={{ alignSelf: 'stretch', borderTop: '0.07em solid currentColor', margin: '0.08em 0' }} />
        <span style={{ padding: '0 0.18em' }}>{scriptParts(stripParens(m[2]), 1000 * ++k)}</span>
      </span>
    );
    last = m.index + m[0].length;
  }
  if (last < text.length) parts.push(...scriptParts(text.slice(last), 1000 * ++k));
  return <>{parts}</>;
}

export interface Cue {
  start: number;
  end: number;
  text: string;
}

/** Sentence timings of the current scene (seconds from scene start). */
export const CueContext = createContext<Cue[] | undefined>(undefined);

/** Frame at which item `i` of `n` should appear. */
function revealFrame(i: number, n: number, durationInFrames: number, fps: number, cues?: Cue[]) {
  if (cues && cues.length) {
    // Spread the items over the sentences: item i appears with sentence ⌊i·m/n⌋.
    const k = Math.min(cues.length - 1, Math.floor((i * cues.length) / Math.max(1, n)));
    return Math.round(cues[k].start * fps) + 4;
  }
  const gap = Math.max(6, (durationInFrames * 0.75) / Math.max(1, n));
  return 8 + i * gap;
}

/** Frame (within the scene) at which item `i` of `n` appears. */
export function useRevealStart(i: number, n: number, durationInFrames: number) {
  const { fps } = useVideoConfig();
  const cues = useContext(CueContext);
  return revealFrame(i, n, durationInFrames, fps, cues);
}

/** 0→1 entrance progress of item `i` of `n`. */
export function useReveal(i: number, n: number, durationInFrames: number) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const cues = useContext(CueContext);
  return spring({ frame: frame - revealFrame(i, n, durationInFrames, fps, cues), fps, config: { damping: 15 } });
}

/** Index of the item currently being explained (the latest one revealed), or -1. */
export function useActiveItem(n: number, durationInFrames: number) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const cues = useContext(CueContext);
  let active = -1;
  for (let i = 0; i < n; i++) if (frame >= revealFrame(i, n, durationInFrames, fps, cues)) active = i;
  return active;
}

interface FrameProps {
  heading: string;
  subheading?: string;
  theme?: string;
  children: (t: ThemeConfig) => React.ReactNode;
}

export const SceneFrame: React.FC<FrameProps> = ({ heading, subheading, theme: themeName, children }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = getTheme(themeName);
  const s = spring({ frame, fps, config: { damping: 14 } });
  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        background: t.background,
        color: t.textColor,
        fontFamily: t.fontFamily,
        // the caption band below the scene is reserved separately, so only breathing room is kept here
        padding: `84px 96px ${SCENE_PADDING.bottom + 24}px 96px`,
        boxSizing: 'border-box',
        overflow: 'hidden',
      }}
    >
      <div style={{ opacity: s, transform: `translateY(${interpolate(s, [0, 1], [24, 0])}px)`, marginBottom: 28 }}>
        <h2 style={{ fontSize: 60, fontWeight: 800, margin: 0, letterSpacing: '-0.8px', fontFamily: t.headingFontFamily, color: t.textColor }}><MathText text={heading} /></h2>
        {subheading && <p style={{ fontSize: 30, color: t.subtitleColor, margin: '10px 0 0 0', fontFamily: t.fontFamily, lineHeight: 1.35 }}><MathText text={subheading} /></p>}
      </div>
      <div style={{ flex: 1, minHeight: 0, display: 'flex' }}>{children(t)}</div>
    </div>
  );
};

export const card = (t: ThemeConfig): React.CSSProperties => ({
  background: t.cardBackground,
  backdropFilter: 'blur(20px) saturate(140%)', WebkitBackdropFilter: 'blur(20px) saturate(140%)', border: t.cardBorder, borderRadius: 20, boxShadow: t.cardShadow, position: 'relative', overflow: 'hidden',

});

export const highlight = (t: ThemeConfig, on: boolean): React.CSSProperties =>
  on ? { borderColor: t.accentColor, boxShadow: `0 0 0 2px ${t.accentColor}77, 0 16px 40px ${t.accentGlow}, inset 0 1px 0 rgba(255,255,255,0.22)`, transform: 'translateY(-2px)' } : {};

// ---------------------------------------------------------------------------
// Lecture chrome: section label + progress bar on every scene
// ---------------------------------------------------------------------------
/**
 * Section label on every scene. With a chapter index it shows "03 / 11  SECTION", and on the first scene of a
 * section it plays a short chapter transition: the chip and label slide in and a light sweeps along the top
 * edge. It stays in the strip above the heading, so it never covers content and adds no time.
 */
export const LectureChrome: React.FC<{ section?: string; classTitle?: string; theme?: string; chapter?: number; chapters?: number; chapterStart?: boolean }> = ({
  section,
  classTitle,
  theme,
  chapter,
  chapters,
  chapterStart,
}) => {
  const t = getTheme(theme);
  const frame = useCurrentFrame();
  const label = [classTitle, section].filter(Boolean).join('  ·  ');
  const intro = chapterStart ? interpolate(frame, [4, 22], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic) }) : 1;
  const sweep = chapterStart ? interpolate(frame, [2, 34], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.cubic) }) : 0;
  const sweepFade = chapterStart ? interpolate(frame, [34, 60], [1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }) : 0;
  const pad = (n: number) => String(n).padStart(2, '0');
  return (
    <>
      {chapterStart && sweepFade > 0 && (
        <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 3, zIndex: 41, opacity: sweepFade }}>
          <div style={{ width: `${sweep * 100}%`, height: '100%', background: `linear-gradient(90deg, transparent, ${COLOR.cyan}, ${COLOR.violet})`, boxShadow: `0 0 18px ${COLOR.glowCyan}` }} />
        </div>
      )}
      {label && (
        <div
          style={{
            position: 'absolute',
            top: 20,
            left: SCENE_PADDING.side + 4, // same left edge as the scene heading
            fontSize: TYPE.sectionLabel,
            letterSpacing: '2px', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 14,
            color: t.subtitleColor,
            fontFamily: t.fontFamily,
            textTransform: 'uppercase',
            zIndex: 40,
            opacity: intro,
            transform: `translateX(${(1 - intro) * -24}px)`,
          }}
        >
          {chapter !== undefined && chapters ? (
            <span style={{ fontFamily: "'Fira Code', monospace", fontSize: TYPE.meta, letterSpacing: 1, color: chapterStart ? COLOR.cyan : t.subtitleColor, border: `1px solid ${alpha(COLOR.cyan, chapterStart ? 0.6 : 0.28)}`, borderRadius: 6, padding: '2px 8px', background: alpha(COLOR.cyan, chapterStart ? 0.12 : 0.05) }}>
              {pad(chapter)} / {pad(chapters)}
            </span>
          ) : null}
          {label}
        </div>
      )}
    </>
  );
};

/** Whole-lecture progress bar; render at the top level (uses the absolute frame). */
export const ProgressBar: React.FC<{ theme?: string }> = ({ theme }) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const t = getTheme(theme);
  return (
    <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 6, background: 'rgba(255,255,255,0.08)', zIndex: 60 }}>
      <div style={{ width: `${(frame / Math.max(1, durationInFrames)) * 100}%`, height: '100%', background: t.accentColor }} />
    </div>
  );
};

// ---------------------------------------------------------------------------
// Bullet list (cue-synced, current bullet highlighted)
// ---------------------------------------------------------------------------
export const Bullets: React.FC<{ points: string[]; t: ThemeConfig; durationInFrames: number; offset?: number; total?: number; size?: number }> = ({
  points,
  t,
  durationInFrames,
  offset = 0,
  total,
  size = 36,
}) => {
  const n = total ?? points.length;
  const active = useActiveItem(n, durationInFrames);
  const fontSize = points.length <= 2 ? Math.round(size * 1.3) : size;
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 22, flex: 1, justifyContent: 'center' }}>
      {points.slice(0, 6).map((pt, i) => (
        <Bullet key={i} text={pt} i={offset + i} n={n} t={t} durationInFrames={durationInFrames} active={active === offset + i} size={fontSize} />
      ))}
    </div>
  );
};

const Bullet: React.FC<{ text: string; i: number; n: number; t: ThemeConfig; durationInFrames: number; active: boolean; size: number }> = ({
  text,
  i,
  n,
  t,
  durationInFrames,
  active,
  size,
}) => {
  const p = useReveal(i, n, durationInFrames);
  return (
    <div
      style={{
        display: 'flex',
        gap: 20,
        alignItems: 'flex-start',
        opacity: interpolate(p, [0, 1], [0, active ? 1 : 0.72]),
        transform: `translateX(${interpolate(p, [0, 1], [24, 0])}px)`,
      }}
    >
      <div style={{ width: 16, height: 16, borderRadius: 8, background: active ? t.accentColor : t.subtitleColor, marginTop: size * 0.45, flexShrink: 0 }} />
      <div style={{ fontSize: size, lineHeight: 1.4, fontWeight: active ? 700 : 500 }}><MathText text={text} /></div>
    </div>
  );
};

// ---------------------------------------------------------------------------
// Key points slide (replaces the old bullet slide): bullets + optional key-idea callout
// ---------------------------------------------------------------------------
export const KeyPointsScene: React.FC<{
  heading: string;
  subheading?: string;
  points?: string[];
  metricNumber?: string;
  metricLabel?: string;
  durationInFrames: number;
  theme?: string;
}> = ({ heading, subheading, points = [], metricNumber, metricLabel, durationInFrames, theme }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const p = spring({ frame: frame - 12, fps, config: { damping: 14 } });
  // "term – definition" / "term: definition" lists (key terms) read better as definition cards.
  const defs = points.map((pt) => pt.match(/^(.{1,40}?)\s*(?:\s[–—-]\s|:\s)\s*(.{3,})$/));
  if (points.length >= 1 && defs.every(Boolean)) {
    return (
      <SceneFrame heading={heading} subheading={subheading} theme={theme}>
        {(t) => <DefinitionCards defs={defs.map((m) => ({ term: m![1], definition: m![2] }))} t={t} durationInFrames={durationInFrames} />}
      </SceneFrame>
    );
  }
  return (
    <SceneFrame heading={heading} subheading={subheading} theme={theme}>
      {(t) => (
        <div style={{ display: 'flex', gap: 56, flex: 1, alignItems: 'center' }}>
          <Bullets points={points} t={t} durationInFrames={durationInFrames} size={40} />
          {metricNumber && (
            <div style={{ ...card(t), width: 460, padding: '48px 36px', textAlign: 'center', opacity: p, transform: `scale(${interpolate(p, [0, 1], [0.9, 1])})` }}>
              <div style={{ fontSize: 96, fontWeight: 900, color: t.accentColor, lineHeight: 1.1 }}>{metricNumber}</div>
              {metricLabel && <div style={{ fontSize: 30, color: t.subtitleColor, marginTop: 16 }}>{metricLabel}</div>}
            </div>
          )}
        </div>
      )}
    </SceneFrame>
  );
};

const DefinitionCards: React.FC<{ defs: Array<{ term: string; definition: string }>; t: ThemeConfig; durationInFrames: number }> = ({
  defs,
  t,
  durationInFrames,
}) => {
  const shown = defs.slice(0, 4);
  const active = useActiveItem(shown.length, durationInFrames);
  const cols = shown.length >= 4 ? 2 : 1;
  return (
    <div style={{ display: 'grid', gridTemplateColumns: `repeat(${cols}, 1fr)`, gap: 28, flex: 1, alignContent: 'center' }}>
      {shown.map((d, i) => (
        <DefinitionCard key={i} {...d} i={i} n={shown.length} t={t} durationInFrames={durationInFrames} active={active === i} big={shown.length <= 2} />
      ))}
    </div>
  );
};

const DefinitionCard: React.FC<{ term: string; definition: string; i: number; n: number; t: ThemeConfig; durationInFrames: number; active: boolean; big: boolean }> = ({
  term,
  definition,
  i,
  n,
  t,
  durationInFrames,
  active,
  big,
}) => {
  const p = useReveal(i, n, durationInFrames);
  return (
    <div
      style={{
        ...card(t),
        ...highlight(t, active),
        borderLeft: `8px solid ${active ? t.accentColor : t.subtitleColor}`,
        padding: big ? '38px 48px' : '28px 40px',
        opacity: interpolate(p, [0, 1], [0, active ? 1 : 0.7]),
        transform: `translateY(${interpolate(p, [0, 1], [24, 0])}px)`,
      }}
    >
      <div style={{ fontSize: big ? 54 : 44, fontWeight: 800, color: t.accentColor, lineHeight: 1.15 }}><MathText text={term} /></div>
      <div style={{ fontSize: big ? 40 : 34, lineHeight: 1.4, marginTop: 12 }}><MathText text={definition} /></div>
    </div>
  );
};

// ---------------------------------------------------------------------------
// Equation (replaces the old formula card): big centered formula + derivation lines
// ---------------------------------------------------------------------------
/**
 * Which part of a formula a spoken step is about, read from the step's own words: "conjugate" → the starred
 * term (aᵢ*), "multiply" → the product sign, "add"/"sum" → Σ. Returns [start, end) in the formula, or null.
 */
const STOP = new Set(['the', 'and', 'with', 'for', 'its', 'that', 'this', 'from', 'into', 'are', 'was', 'then', 'just']);

function operationSpan(formula: string, step: string): [number, number] | null {
  const w = step.toLowerCase();
  const find = (re: RegExp) => {
    const m = re.exec(formula);
    return m ? ([m.index, m.index + m[0].length] as [number, number]) : null;
  };
  if (/conjugat/.test(w)) return find(/[^\s=·×(]+\*/);
  if (/multipl|product of/.test(w)) return find(/[·×]/);
  if (/\b(add|sum)/.test(w)) return find(/[Σ∑]/);
  return null;
}

export const EquationScene: React.FC<{
  heading: string;
  subheading?: string;
  formula?: string;
  explanation?: string;
  points?: string[];
  durationInFrames: number;
  theme?: string;
}> = ({ heading, subheading, formula = '', explanation, points = [], durationInFrames, theme }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const p = spring({ frame: frame - 6, fps, config: { damping: 13 } });
  const size = formula.length > 48 ? 56 : formula.length > 30 ? 68 : 84;
  // Follow the sentence being spoken: the card it reads out is lit, and the part of the formula it names
  // (conjugate / multiply / add) lights up. Without cues, fall back to the reveal order.
  const cues = useContext(CueContext);
  const cue = cues?.find((c) => frame >= Math.round(c.start * fps) && frame < Math.round(c.end * fps) + 12);
  // The card read out now = the one whose content words the sentence uses most (at least 40% of them).
  const words = (x: string) => x.toLowerCase().replace(/[^a-z0-9]+/g, ' ').split(' ').filter((w) => w.length > 2 && !STOP.has(w));
  const spoken = (() => {
    if (!cue) return -1;
    const said = new Set(words(cue.text));
    let best = -1;
    let bestScore = 0.4;
    points.forEach((pt, k) => {
      const ws = words(pt);
      const score = ws.length ? ws.filter((w) => said.has(w)).length / ws.length : 0;
      if (score >= bestScore) { best = k; bestScore = score; }
    });
    return best;
  })();
  const fallback = useActiveItem(points.length + 1, durationInFrames) - 1;
  const activePoint = cues?.length ? spoken : fallback;
  const span = cue ? operationSpan(formula, cue.text) : activePoint >= 0 ? operationSpan(formula, points[activePoint]) : null;
  const glow = span ? spring({ frame: frame - (cue ? Math.round(cue.start * fps) : 0), fps, config: { damping: 16 } }) : 0;
  return (
    <SceneFrame heading={heading} subheading={subheading} theme={theme}>
      {(t) => (
        <div style={{ display: 'flex', flexDirection: 'column', flex: 1, gap: 36, justifyContent: 'center' }}>
          <div
            style={{
              ...card(t),
              padding: '56px 48px',
              textAlign: 'center',
              borderColor: `${t.accentColor}55`,
              opacity: p,
              transform: `scale(${interpolate(p, [0, 1], [0.94, 1])})`,
            }}
          >
            <div style={{ fontSize: size, fontFamily: '"Cambria Math", "STIX Two Math", Georgia, serif', color: t.accentColor, lineHeight: 1.25 }}>
              {span ? (
                <>
                  <MathText text={formula.slice(0, span[0])} />
                  <span style={{ color: COLOR.amber, textShadow: `0 0 ${24 * glow}px ${COLOR.glowAmber}`, borderBottom: `4px solid ${alpha(COLOR.amber, glow)}`, paddingBottom: 2 }}>
                    <MathText text={formula.slice(span[0], span[1])} />
                  </span>
                  <MathText text={formula.slice(span[1])} />
                </>
              ) : (
                <MathText text={formula} />
              )}
            </div>
            {explanation && <div style={{ fontSize: 32, color: t.subtitleColor, marginTop: 22 }}><MathText text={explanation} /></div>}
          </div>
          {points.length > 0 && (
            <div style={{ display: 'flex', gap: 28 }}>
              {points.slice(0, 3).map((pt, i) => (
                <EquationNote key={i} text={pt} i={i} n={points.length + 1} t={t} durationInFrames={durationInFrames} active={activePoint === i} shown={activePoint >= i} />
              ))}
            </div>
          )}
        </div>
      )}
    </SceneFrame>
  );
};

const EquationNote: React.FC<{ text: string; i: number; n: number; t: ThemeConfig; durationInFrames: number; active: boolean; shown: boolean }> = ({ text, i, n, t, durationInFrames, active, shown }) => {
  // Item 0 is the formula itself, so notes start at the second sentence; a card being read out is always visible.
  const p = Math.max(useReveal(i + 1, n, durationInFrames), shown ? 1 : 0);
  return (
    <div style={{ ...card(t), ...highlight(t, active), flex: 1, padding: '24px 28px', fontSize: 32, lineHeight: 1.35, opacity: p, transform: `translateY(${interpolate(p, [0, 1], [20, 0])}px)` }}>
      <MathText text={text} />
    </div>
  );
};

// ---------------------------------------------------------------------------
// Quantum circuit
// ---------------------------------------------------------------------------
export interface CircuitGate {
  gate: string; // H, X, Y, Z, S, T, RX(θ), CNOT, CZ, SWAP, M
  target: number;
  control?: number;
  step?: number;
}

export const CircuitScene: React.FC<{
  heading: string;
  subheading?: string;
  qubits?: number;
  gates?: CircuitGate[];
  caption?: string;
  durationInFrames: number;
  theme?: string;
}> = ({ heading, subheading, qubits = 2, gates = [], caption, durationInFrames, theme }) => {
  const n = Math.min(6, Math.max(1, qubits));
  const placed = gates.map((g, i) => ({ ...g, step: g.step ?? i }));
  const steps = Math.max(1, ...placed.map((g) => g.step + 1));
  const measured = new Set(placed.filter((g) => /^(M|MEASURE)$/i.test(g.gate)).map((g) => g.target));
  const W = 1560;
  const H = Math.min(600, 160 + n * 130);
  const left = 190;
  const right = measured.size ? 230 : 70;
  const colW = (W - left - right) / steps;
  const box = Math.min(110, Math.max(76, colW * 0.42));
  const y = (q: number) => (n === 1 ? H / 2 : 80 + q * ((H - 160) / (n - 1)));
  const x = (s: number) => left + colW * (s + 0.5);
  const active = useActiveItem(placed.length, durationInFrames);

  return (
    <SceneFrame heading={heading} subheading={subheading} theme={theme}>
      {(t) => (
        <div style={{ ...card(t), flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
          <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`}>
            {Array.from({ length: n }, (_, q) => {
              const mStep = placed.find((g) => g.target === q && /^(M|MEASURE)$/i.test(g.gate))?.step;
              const wireEnd = mStep !== undefined ? x(mStep) : W - right + 40;
              return (
                <g key={q}>
                  <text x={20} y={y(q) + 13} fill={t.subtitleColor} fontSize={34} fontFamily="monospace">{`q${q}`}</text>
                  <text x={88} y={y(q) + 13} fill={t.textColor} fontSize={38} fontFamily="monospace">|0⟩</text>
                  <line x1={left - 30} x2={wireEnd} y1={y(q)} y2={y(q)} stroke={t.subtitleColor} strokeWidth={3} />
                  {mStep !== undefined && (
                    // Classical wire (double line) after measurement, labelled with the output bit.
                    <g>
                      <line x1={x(mStep)} x2={W - 90} y1={y(q) - 4} y2={y(q) - 4} stroke={t.subtitleColor} strokeWidth={2} />
                      <line x1={x(mStep)} x2={W - 90} y1={y(q) + 4} y2={y(q) + 4} stroke={t.subtitleColor} strokeWidth={2} />
                      <text x={W - 78} y={y(q) + 12} fill={t.accentColor} fontSize={34} fontFamily="monospace">{`c${q}`}</text>
                    </g>
                  )}
                </g>
              );
            })}
            {placed.map((g, i) => (
              <GateGlyph key={i} g={g} cx={x(g.step)} y={y} t={t} box={box} index={i} total={placed.length} durationInFrames={durationInFrames} active={active === i} />
            ))}
          </svg>
          {caption && <div style={{ fontSize: 32, color: t.subtitleColor, marginTop: 20, textAlign: 'center' }}>{caption}</div>}
        </div>
      )}
    </SceneFrame>
  );
};

const GateGlyph: React.FC<{
  g: CircuitGate & { step: number };
  cx: number;
  y: (q: number) => number;
  t: ThemeConfig;
  box: number;
  index: number;
  total: number;
  durationInFrames: number;
  active: boolean;
}> = ({ g, cx, y, t, box, index, total, durationInFrames, active }) => {
  const p = useReveal(index, total, durationInFrames);
  const name = g.gate.toUpperCase();
  const ty = y(g.target);
  const stroke = active ? '#ffffff' : t.accentColor;
  const glow = active ? `drop-shadow(0 0 14px ${t.accentColor})` : 'none';
  const style = { opacity: p, transform: `scale(${interpolate(p, [0, 1], [0.6, 1])})`, transformOrigin: `${cx}px ${ty}px`, filter: glow };

  if (g.control !== undefined) {
    const cy = y(g.control);
    // Multi-qubit SWAP gate: two X crosses connected by a line
    if (name === 'SWAP') {
      const X = (yy: number) => (
        <g>
          <line x1={cx - 18} x2={cx + 18} y1={yy - 18} y2={yy + 18} stroke={stroke} strokeWidth={5} />
          <line x1={cx - 18} x2={cx + 18} y1={yy + 18} y2={yy - 18} stroke={stroke} strokeWidth={5} />
        </g>
      );
      return (
        <g style={style}>
          <line x1={cx} x2={cx} y1={cy} y2={ty} stroke={stroke} strokeWidth={5} />
          {X(cy)}
          {X(ty)}
        </g>
      );
    }
    // CNOT / CX
    if (name === 'CNOT' || name === 'CX') {
      return (
        <g style={style}>
          <line x1={cx} x2={cx} y1={cy} y2={ty} stroke={stroke} strokeWidth={5} />
          <circle cx={cx} cy={cy} r={14} fill={stroke} />
          <circle cx={cx} cy={ty} r={32} fill="#0b1220" stroke={stroke} strokeWidth={5} />
          <line x1={cx - 32} x2={cx + 32} y1={ty} y2={ty} stroke={stroke} strokeWidth={5} />
          <line x1={cx} x2={cx} y1={ty - 32} y2={ty + 32} stroke={stroke} strokeWidth={5} />
        </g>
      );
    }
    // CZ (symmetric control dots)
    if (name === 'CZ') {
      return (
        <g style={style}>
          <line x1={cx} x2={cx} y1={cy} y2={ty} stroke={stroke} strokeWidth={5} />
          <circle cx={cx} cy={cy} r={14} fill={stroke} />
          <circle cx={cx} cy={ty} r={14} fill={stroke} />
        </g>
      );
    }
    // Any other controlled gate (CP, CR, CU, etc.):
    // Vertical line connecting control qubit wire to target gate box, control dot on control wire
    const label = g.gate.length > 8 ? g.gate.slice(0, 8) : g.gate;
    const w = Math.max(box, label.length * (box * 0.32) + 24);
    // Line connects from control point to edge of target box
    const boxTopOrBottom = cy < ty ? ty - box / 2 : ty + box / 2;
    return (
      <g style={style}>
        <line x1={cx} x2={cx} y1={cy} y2={boxTopOrBottom} stroke={stroke} strokeWidth={5} />
        <circle cx={cx} cy={cy} r={14} fill={stroke} />
        <rect x={cx - w / 2} y={ty - box / 2} width={w} height={box} rx={14} fill="#0b1220" stroke={stroke} strokeWidth={5} />
        <text x={cx} y={ty + box * 0.16} textAnchor="middle" fill={t.textColor} fontSize={label.length > 3 ? box * 0.34 : box * 0.48} fontWeight={800} fontFamily="monospace">
          {label}
        </text>
      </g>
    );
  }
  const isMeasure = name === 'M' || name === 'MEASURE';
  const label = isMeasure ? '' : g.gate.length > 7 ? g.gate.slice(0, 7) : g.gate;
  const w = Math.max(box, label.length * (box * 0.34) + 24);
  return (
    <g style={style}>
      <rect x={cx - w / 2} y={ty - box / 2} width={w} height={box} rx={14} fill="#0b1220" stroke={stroke} strokeWidth={5} />
      {isMeasure ? (
        <g>
          <path d={`M ${cx - box * 0.32} ${ty + box * 0.18} A ${box * 0.34} ${box * 0.34} 0 0 1 ${cx + box * 0.32} ${ty + box * 0.18}`} fill="none" stroke={stroke} strokeWidth={5} />
          <line x1={cx} x2={cx + box * 0.26} y1={ty + box * 0.18} y2={ty - box * 0.26} stroke={stroke} strokeWidth={5} />
        </g>
      ) : (
        <text x={cx} y={ty + box * 0.18} textAnchor="middle" fill={t.textColor} fontSize={label.length > 2 ? box * 0.36 : box * 0.5} fontWeight={800} fontFamily="monospace">
          {label}
        </text>
      )}
    </g>
  );
};

// ---------------------------------------------------------------------------
// Bloch sphere
// ---------------------------------------------------------------------------
export const BlochScene: React.FC<{
  heading: string;
  subheading?: string;
  thetaDeg?: number;
  phiDeg?: number;
  fromThetaDeg?: number;
  fromPhiDeg?: number;
  stateLabel?: string;
  points?: string[];
  durationInFrames: number;
  theme?: string;
}> = ({ heading, subheading, thetaDeg = 90, phiDeg = 0, fromThetaDeg, fromPhiDeg, stateLabel = '|ψ⟩', points = [], durationInFrames, theme }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const cues = useContext(CueContext);
  // Move during the second sentence when cues exist (the first one introduces the picture).
  const moveStart = cues && cues.length > 1 ? cues[1].start * fps : durationInFrames * 0.15;
  const moveEnd = Math.min(durationInFrames * 0.9, moveStart + 2.5 * fps);
  const move = interpolate(frame, [moveStart, moveEnd], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const th0 = fromThetaDeg ?? thetaDeg;
  const ph0 = fromPhiDeg ?? phiDeg;
  const thDeg = th0 + (thetaDeg - th0) * move;
  const phDeg = ph0 + (phiDeg - ph0) * move;
  const th = (thDeg * Math.PI) / 180;
  const ph = (phDeg * Math.PI) / 180;

  const S = 820;
  const R = 300;
  const C = S / 2;
  // Oblique projection: x-axis points toward the viewer (down-left).
  const proj = (x: number, y: number, z: number) => [C + R * (y - 0.45 * x), C - R * (z - 0.3 * x)] as const;
  const vx3 = Math.sin(th) * Math.cos(ph);
  const vy3 = Math.sin(th) * Math.sin(ph);
  const vz3 = Math.cos(th);
  const [vx, vy] = proj(vx3, vy3, vz3);
  // State label sits just beyond the tip, pushed away from the centre so it never covers the axes.
  const dx = vx - C;
  const dy = vy - C;
  const len = Math.max(1, Math.hypot(dx, dy));
  const lx = vx + (dx / len) * 54;
  const ly = vy + (dy / len) * 54 + 12;

  const axisLabels: Array<[readonly [number, number], string]> = [
    [proj(0, 0, 1.2), '|0⟩'],
    [proj(0, 0, -1.26), '|1⟩'],
    [proj(1.32, 0, 0), '|+⟩'],
    [proj(0, 1.24, 0), '|+i⟩'],
  ];

  return (
    <SceneFrame heading={heading} subheading={subheading} theme={theme}>
      {(t) => (
        <div style={{ display: 'flex', gap: 48, flex: 1, alignItems: 'center' }}>
          {/* Full viewBox: the pole labels and a state label at the south pole sit outside the sphere. */}
          <svg width={720} height={720} viewBox={`0 0 ${S} ${S}`} style={{ flexShrink: 0 }}>
            <circle cx={C} cy={C} r={R} fill="rgba(56,189,248,0.06)" stroke={t.subtitleColor} strokeWidth={3} />
            <ellipse cx={C} cy={C} rx={R} ry={R * 0.3} fill="none" stroke={t.subtitleColor} strokeWidth={2} strokeDasharray="8 8" />
            {[
              [proj(0, 0, -1), proj(0, 0, 1)],
              [proj(-1, 0, 0), proj(1, 0, 0)],
              [proj(0, -1, 0), proj(0, 1, 0)],
            ].map(([[x1, y1], [x2, y2]], i) => (
              <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke={t.subtitleColor} strokeWidth={2} opacity={0.7} />
            ))}
            {axisLabels.map(([[px, py], label], i) => {
              // Hide an axis label the state label would overlap.
              const hidden = Math.hypot(px - lx, py - ly) < 70;
              return hidden ? null : (
                <text key={i} x={px} y={py + 12} textAnchor="middle" fill={t.textColor} fontSize={36} fontFamily="monospace">
                  {label}
                </text>
              );
            })}
            <line x1={C} y1={C} x2={vx} y2={vy} stroke={t.accentColor} strokeWidth={8} strokeLinecap="round" />
            <circle cx={vx} cy={vy} r={16} fill={t.accentColor} />
            <text x={lx} y={ly} textAnchor="middle" fill={t.accentColor} fontSize={40} fontWeight={800} fontFamily="monospace">
              {stateLabel}
            </text>
          </svg>
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 28 }}>
            <div style={{ ...card(t), padding: '20px 28px', fontSize: 32, fontFamily: 'monospace', color: t.accentColor }}>
              θ = {Math.round(thDeg)}°   φ = {Math.round(phDeg)}°
            </div>
            <Bullets points={points} t={t} durationInFrames={durationInFrames} size={34} />
          </div>
        </div>
      )}
    </SceneFrame>
  );
};

// ---------------------------------------------------------------------------
// Probability / measurement histogram
// ---------------------------------------------------------------------------
export const BarChartScene: React.FC<{
  heading: string;
  subheading?: string;
  bars?: Array<{ label: string; value: number }>;
  yLabel?: string;
  caption?: string;
  durationInFrames: number;
  theme?: string;
}> = ({ heading, subheading, bars = [], yLabel = 'Probability', caption, durationInFrames, theme }) => {
  const max = Math.max(1e-9, ...bars.map((b) => Number(b.value) || 0));
  const top = max <= 1 ? 1 : max;
  const shown = bars.slice(0, 10);
  const active = useActiveItem(shown.length, durationInFrames);
  return (
    <SceneFrame heading={heading} subheading={subheading} theme={theme}>
      {(t) => (
        <div style={{ ...card(t), flex: 1, display: 'flex', flexDirection: 'column', padding: '32px 56px' }}>
          <div style={{ fontSize: 28, color: t.subtitleColor, marginBottom: 12 }}>{yLabel}</div>
          <div style={{ flex: 1, display: 'flex', alignItems: 'flex-end', gap: 48, borderBottom: `3px solid ${t.subtitleColor}`, paddingBottom: 4 }}>
            {shown.map((b, i) => (
              <Bar key={i} b={b} i={i} n={shown.length} top={top} t={t} durationInFrames={durationInFrames} active={active === i} prev={i > 0 ? Number(shown[i - 1].value) : undefined} />
            ))}
          </div>
          <div style={{ display: 'flex', gap: 48, marginTop: 14 }}>
            {shown.map((b, i) => (
              <div key={i} style={{ flex: 1, textAlign: 'center', fontSize: 38, fontFamily: t.mathFontFamily || 'monospace', fontWeight: 700 }}>{b.label}</div>
            ))}
          </div>
          {caption && <div style={{ fontSize: 30, color: t.subtitleColor, marginTop: 18, textAlign: 'center' }}>{caption}</div>}
        </div>
      )}
    </SceneFrame>
  );
};

const Bar: React.FC<{ b: { label: string; value: number }; i: number; n: number; top: number; t: ThemeConfig; durationInFrames: number; active: boolean; prev?: number }> = ({
  prev,
  b,
  i,
  n,
  top,
  t,
  durationInFrames,
  active,
}) => {
  const p = useReveal(i, n, durationInFrames);
  const v = Number(b.value) || 0;
  return (
    <div style={{ flex: 1, height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', alignItems: 'center' }}>
      {/* growth from the previous bar, shown only when the data really doubles (e.g. 2 → 4 → 8 basis states) */}
      {prev !== undefined && prev > 0 && Math.abs(v - 2 * prev) < 1e-9 && (
        <div style={{ fontSize: 26, fontWeight: 800, color: COLOR.amber, border: `2px solid ${alpha(COLOR.amber, 0.6)}`, borderRadius: 10, padding: '2px 12px', marginBottom: 10, opacity: p, fontFamily: "'Fira Code', monospace" }}>×2</div>
      )}
      <div style={{ fontSize: 38, fontWeight: 800, marginBottom: 8, opacity: p }}>{top === 1 ? `${Math.round(v * 1000) / 10}%` : v}</div>
      <div
        style={{
          width: '64%',
          height: `${(v / top) * 85 * p}%`,
          background: t.accentColor,
          borderRadius: '12px 12px 0 0',
          boxShadow: active ? `0 0 40px ${t.accentColor}` : `0 0 24px ${t.accentColor}44`,
          opacity: active ? 1 : 0.8,
        }}
      />
    </div>
  );
};

// ---------------------------------------------------------------------------
// Matrix / vector
// ---------------------------------------------------------------------------
export const MatrixScene: React.FC<{
  heading: string;
  subheading?: string;
  name?: string;
  rows?: string[][];
  explanation?: string;
  points?: string[];
  durationInFrames: number;
  theme?: string;
}> = ({ heading, subheading, name, rows = [], explanation, points = [], durationInFrames, theme }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const p = spring({ frame: frame - 10, fps, config: { damping: 14 } });
  const cols = Math.max(1, ...rows.map((r) => r.length));
  const fs = cols > 3 || rows.length > 3 ? 46 : 62;
  return (
    <SceneFrame heading={heading} subheading={subheading} theme={theme}>
      {(t) => (
        <div style={{ display: 'flex', gap: 64, flex: 1, alignItems: 'center' }}>
          <div style={{ ...card(t), padding: '48px 64px', display: 'flex', alignItems: 'center', gap: 32, maxWidth: '62%', flexShrink: 1, opacity: p, transform: `scale(${interpolate(p, [0, 1], [0.9, 1])})` }}>
            {name && (
              <div style={{ fontSize: name.length > 14 ? fs - 8 : fs + 8, fontFamily: t.mathFontFamily || 'monospace', fontWeight: 800, color: t.accentColor }}>
                {/[=×]\s*$/.test(name) ? name : `${name} =`}
              </div>
            )}
            <div style={{ display: 'flex', alignItems: 'stretch' }}>
              <div style={{ width: 18, borderLeft: `4px solid ${t.textColor}`, borderTop: `4px solid ${t.textColor}`, borderBottom: `4px solid ${t.textColor}` }} />
              <div style={{ display: 'grid', gridTemplateColumns: `repeat(${cols}, auto)`, gap: '22px 52px', padding: '20px 26px' }}>
                {rows.flatMap((r, i) =>
                  Array.from({ length: cols }, (_, j) => (
                    <div key={`${i}-${j}`} style={{ fontSize: fs, fontFamily: t.mathFontFamily || 'monospace', textAlign: 'center' }}><MathText text={r[j] ?? ''} /></div>
                  ))
                )}
              </div>
              <div style={{ width: 18, borderRight: `4px solid ${t.textColor}`, borderTop: `4px solid ${t.textColor}`, borderBottom: `4px solid ${t.textColor}` }} />
            </div>
          </div>
          <div style={{ flex: 1, minWidth: 520, display: 'flex', flexDirection: 'column', gap: 24 }}>
            {explanation && <div style={{ fontSize: 36, color: t.subtitleColor, lineHeight: 1.4 }}><MathText text={explanation} /></div>}
            <Bullets points={points} t={t} durationInFrames={durationInFrames} size={34} />
          </div>
        </div>
      )}
    </SceneFrame>
  );
};

// ---------------------------------------------------------------------------
// Side-by-side comparison
// ---------------------------------------------------------------------------
export const ComparisonScene: React.FC<{
  heading: string;
  subheading?: string;
  leftTitle?: string;
  leftPoints?: string[];
  rightTitle?: string;
  rightPoints?: string[];
  durationInFrames: number;
  theme?: string;
}> = ({ heading, subheading, leftTitle = 'Classical', leftPoints = [], rightTitle = 'Quantum', rightPoints = [], durationInFrames, theme }) => {
  // Rows pair point k on the left with point k on the right; the pair being spoken glows.
  const rows = Math.min(4, Math.max(leftPoints.length, rightPoints.length));
  const total = Math.min(4, leftPoints.length) + Math.min(4, rightPoints.length);
  const active = useActiveItem(total, durationInFrames);
  const size = rows <= 2 ? 42 : 36;
  return (
    <SceneFrame heading={heading} subheading={subheading} theme={theme}>
      {(t) => (
        <div style={{ display: 'flex', flexDirection: 'column', flex: 1, justifyContent: 'center', gap: 18 }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 90px 1fr', alignItems: 'center' }}>
            <div style={{ fontSize: 50, fontWeight: 800, fontFamily: t.headingFontFamily, color: t.subtitleColor, textAlign: 'center' }}><MathText text={leftTitle} /></div>
            <div style={{ fontSize: 30, fontWeight: 900, color: t.textColor, textAlign: 'center', opacity: 0.6 }}>vs</div>
            <div style={{ fontSize: 50, fontWeight: 800, fontFamily: t.headingFontFamily, color: t.accentColor, textAlign: 'center' }}><MathText text={rightTitle} /></div>
          </div>
          {Array.from({ length: rows }, (_, k) => (
            <div key={k} style={{ display: 'grid', gridTemplateColumns: '1fr 90px 1fr', alignItems: 'stretch' }}>
              <ComparisonCell text={leftPoints[k]} i={k} n={total} color={t.subtitleColor} t={t} durationInFrames={durationInFrames} active={active === k} size={size} />
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', color: t.subtitleColor, fontSize: 34 }}>↔</div>
              <ComparisonCell
                text={rightPoints[k]}
                i={Math.min(4, leftPoints.length) + k}
                n={total}
                color={t.accentColor}
                t={t}
                durationInFrames={durationInFrames}
                active={active === Math.min(4, leftPoints.length) + k}
                size={size}
              />
            </div>
          ))}
        </div>
      )}
    </SceneFrame>
  );
};

const ComparisonCell: React.FC<{ text?: string; i: number; n: number; color: string; t: ThemeConfig; durationInFrames: number; active: boolean; size: number }> = ({
  text,
  i,
  n,
  color,
  t,
  durationInFrames,
  active,
  size,
}) => {
  const p = useReveal(i, n, durationInFrames);
  if (!text) return <div />;
  return (
    <div
      style={{
        ...card(t),
        ...highlight(t, active),
        borderLeft: `8px solid ${color}`,
        padding: '24px 32px',
        fontSize: size,
        lineHeight: 1.35,
        fontWeight: active ? 700 : 500,
        display: 'flex',
        alignItems: 'center',
        opacity: interpolate(p, [0, 1], [0, active ? 1 : 0.78]),
        transform: `translateY(${interpolate(p, [0, 1], [20, 0])}px)`,
      }}
    >
      <MathText text={text} />
    </div>
  );
};

// ---------------------------------------------------------------------------
// Measurement: a state, its outcome probabilities, and 100 simulated runs filling a grid
// (exact counts = round(100·p), shuffled deterministically) with live tallies.
// ---------------------------------------------------------------------------
export interface Outcome {
  label: string;
  probability: number;
}

const OUTCOME_COLORS = ['#38bdf8', '#f472b6', '#a3e635', '#fbbf24'];

/** Deterministic run order: exact counts per outcome, mixed by a fixed LCG shuffle. */
function sampleRuns(outcomes: Outcome[], runs: number): number[] {
  const counts = outcomes.map((o) => Math.round(Math.max(0, Number(o.probability) || 0) * runs));
  let diff = runs - counts.reduce((a, b) => a + b, 0);
  for (let k = 0; diff !== 0 && counts.length; k = (k + 1) % counts.length) {
    if (diff > 0) { counts[k]++; diff--; } else if (counts[k] > 0) { counts[k]--; diff++; }
  }
  const seq = counts.flatMap((c, k) => Array(c).fill(k) as number[]);
  let seed = 12345;
  for (let i = seq.length - 1; i > 0; i--) {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    const j = seed % (i + 1);
    [seq[i], seq[j]] = [seq[j], seq[i]];
  }
  return seq;
}

export const MeasurementScene: React.FC<{
  heading: string;
  subheading?: string;
  stateLabel?: string;
  outcomes?: Outcome[];
  shots?: number;
  caption?: string;
  durationInFrames: number;
  theme?: string;
}> = ({ heading, subheading, stateLabel, outcomes = [], shots, caption, durationInFrames, theme }) => {
  const frame = useCurrentFrame();
  const outs = outcomes.slice(0, 4);
  const RUNS = 100;
  const runs = React.useMemo(() => sampleRuns(outs, RUNS), [JSON.stringify(outs)]);
  // Item 0: the state; items 1..k: each outcome's probability; then the runs fill the grid.
  const n = outs.length + 2;
  const stateIn = useReveal(0, n, durationInFrames);
  const gridStart = useRevealStart(outs.length + 1, n, durationInFrames);
  const gridEnd = Math.max(gridStart + 30, durationInFrames - 20);
  const filled = Math.round(interpolate(frame, [gridStart, gridEnd], [0, RUNS], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }));
  const tally = outs.map((_, k) => runs.slice(0, filled).filter((r) => r === k).length);
  const active = useActiveItem(n, durationInFrames);
  return (
    <SceneFrame heading={heading} subheading={subheading} theme={theme}>
      {(t) => (
        <div style={{ display: 'flex', gap: 48, flex: 1, alignItems: 'center' }}>
          <div style={{ width: 760, display: 'flex', flexDirection: 'column', gap: 22 }}>
            {stateLabel && (
              <div style={{ ...card(t), ...highlight(t, active === 0), padding: '30px 36px', textAlign: 'center', opacity: stateIn }}>
                <div style={{ fontSize: 28, color: t.subtitleColor, marginBottom: 8 }}>Prepared state</div>
                <div style={{ fontSize: stateLabel.length > 26 ? 44 : 56, fontFamily: '"Cambria Math", "STIX Two Math", Georgia, serif', color: t.accentColor }}>
                  <MathText text={stateLabel} />
                </div>
              </div>
            )}
            {outs.map((o, k) => (
              <OutcomeRow key={k} o={o} k={k} n={n} t={t} durationInFrames={durationInFrames} active={active === k + 1} count={tally[k]} filled={filled} shots={shots} />
            ))}
          </div>
          <div style={{ ...card(t), flex: 1, padding: '28px 32px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16 }}>
            <div style={{ fontSize: 28, color: t.subtitleColor }}>{`Prepare and measure: run ${filled} of ${RUNS}`}</div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(10, 40px)', gap: 8 }}>
              {runs.map((r, i) => (
                <div
                  key={i}
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: 10,
                    background: i < filled ? OUTCOME_COLORS[r % OUTCOME_COLORS.length] : 'rgba(255,255,255,0.06)',
                    color: '#0b1220',
                    fontSize: 22,
                    fontWeight: 800,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    opacity: i < filled ? 1 : 0.6,
                  }}
                >
                  {i < filled ? outs[r]?.label.replace(/[|⟩]/g, '') : ''}
                </div>
              ))}
            </div>
            {caption && <div style={{ fontSize: 28, color: t.subtitleColor, textAlign: 'center', lineHeight: 1.35 }}><MathText text={caption} /></div>}
          </div>
        </div>
      )}
    </SceneFrame>
  );
};

const OutcomeRow: React.FC<{
  o: Outcome;
  k: number;
  n: number;
  t: ThemeConfig;
  durationInFrames: number;
  active: boolean;
  count: number;
  filled: number;
  shots?: number;
}> = ({ o, k, n, t, durationInFrames, active, count, filled, shots }) => {
  const p = useReveal(k + 1, n, durationInFrames);
  const color = OUTCOME_COLORS[k % OUTCOME_COLORS.length];
  const prob = Number(o.probability) || 0;
  return (
    <div style={{ ...card(t), ...highlight(t, active), padding: '22px 30px', display: 'flex', alignItems: 'center', gap: 24, opacity: p }}>
      <div style={{ width: 30, height: 30, borderRadius: 8, background: color, flexShrink: 0 }} />
      <div style={{ flex: 1 }}>
        <div style={{ fontSize: 38, fontWeight: 800 }}>
          <MathText text={`Outcome ${o.label.replace(/[|⟩]/g, '')}`} />
          <span style={{ color, marginLeft: 18 }}>{`P = ${Math.round(prob * 1000) / 1000}`}</span>
        </div>
        <div style={{ fontSize: 28, color: t.subtitleColor, marginTop: 4 }}>
          {filled > 0 ? `seen ${count} of ${filled} runs` : 'not measured yet'}
          {shots ? `  ·  expect ≈ ${Math.round(prob * shots)} of ${shots}` : ''}
        </div>
      </div>
    </div>
  );
};

// ---------------------------------------------------------------------------
// Numbered walkthrough (algorithms, derivations, protocols); the step being explained glows
// ---------------------------------------------------------------------------
export const StepsScene: React.FC<{
  heading: string;
  subheading?: string;
  steps?: string[];
  durationInFrames: number;
  theme?: string;
}> = ({ heading, subheading, steps = [], durationInFrames, theme }) => {
  const shown = steps.slice(0, 6);
  const active = useActiveItem(shown.length, durationInFrames);
  return (
    <SceneFrame heading={heading} subheading={subheading} theme={theme}>
      {(t) => (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20, flex: 1, justifyContent: 'center' }}>
          {shown.map((s, i) => (
            <Step key={i} text={s} i={i} n={shown.length} t={t} durationInFrames={durationInFrames} active={active === i} />
          ))}
        </div>
      )}
    </SceneFrame>
  );
};

const Step: React.FC<{ text: string; i: number; n: number; t: ThemeConfig; durationInFrames: number; active: boolean }> = ({ text, i, n, t, durationInFrames, active }) => {
  const p = useReveal(i, n, durationInFrames);
  return (
    <div
      style={{
        ...card(t),
        ...highlight(t, active),
        display: 'flex',
        alignItems: 'center',
        gap: 30,
        padding: '22px 34px',
        opacity: interpolate(p, [0, 1], [0.12, active ? 1 : 0.75]),
        transform: `translateX(${interpolate(p, [0, 1], [30, 0])}px)`,
      }}
    >
      <div
        style={{
          width: 68,
          height: 68,
          borderRadius: 34,
          background: active ? t.accentColor : t.subtitleColor,
          color: '#0b1220',
          fontSize: 36,
          fontWeight: 900,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0,
        }}
      >
        {i + 1}
      </div>
      <div style={{ fontSize: 38, lineHeight: 1.35, fontWeight: active ? 700 : 500 }}><MathText text={text} /></div>
    </div>
  );
};

// ---------------------------------------------------------------------------
// Complex plane: points z = a + bi with dashed guides to a (real axis) and b (imaginary axis)
// ---------------------------------------------------------------------------
export interface PlanePoint {
  label: string;
  re: number;
  im: number;
}

export const ComplexPlaneScene: React.FC<{
  heading: string;
  subheading?: string;
  plotPoints?: PlanePoint[];
  caption?: string;
  durationInFrames: number;
  theme?: string;
}> = ({ heading, subheading, plotPoints = [], caption, durationInFrames, theme }) => {
  // Writers sometimes emit {x, y} instead of {re, im}; accept both and drop points without numeric coordinates.
  const pts = plotPoints
    .map((p: any) => ({ label: String(p.label ?? ''), re: Number(p.re ?? p.x), im: Number(p.im ?? p.y) }))
    .filter((p) => Number.isFinite(p.re) && Number.isFinite(p.im))
    .slice(0, 8);

  // Compute maximum radius of points to choose an optimal viewing window
  const maxR = Math.max(0.1, ...pts.map((p) => Math.sqrt(p.re * p.re + p.im * p.im)));
  // If points are quantum amplitudes or on/inside unit circle (maxR <= 1.1), scale to 1.2 so phasors fill the screen.
  // Otherwise scale with a 20% margin around max coordinate.
  const isQuantumScale = maxR <= 1.05;
  const lim = isQuantumScale ? 1.2 : Math.max(1.5, Math.ceil(maxR * 1.25));

  const W = 860;
  const H = 660;
  const pad = 60;
  const sx = (x: number) => W / 2 + (x / lim) * (W / 2 - pad);
  const sy = (y: number) => H / 2 - (y / lim) * (H / 2 - pad);
  const radiusPx = (r: number) => (r / lim) * (W / 2 - pad);
  const active = useActiveItem(pts.length, durationInFrames);

  // Grid steps: 0.5 for quantum scale, 1.0 for larger scale
  const gridStep = isQuantumScale ? 0.5 : lim <= 3 ? 1 : 2;
  const ticks: number[] = [];
  for (let v = -lim + (isQuantumScale ? 0.2 : 0.5); v <= lim - 0.1; v += gridStep) {
    const val = Math.round(v * 10) / 10;
    if (Math.abs(val) > 0.05 && Math.abs(val) <= lim - 0.1) ticks.push(val);
  }

  // Check if points lie on a circle of constant radius (e.g., QFT output amplitudes 1/sqrt(N))
  const avgR = pts.length ? pts.reduce((acc, p) => acc + Math.sqrt(p.re * p.re + p.im * p.im), 0) / pts.length : 1;
  const hasConstantR = pts.length >= 2 && pts.every((p) => Math.abs(Math.sqrt(p.re * p.re + p.im * p.im) - avgR) < 0.05);

  return (
    <SceneFrame heading={heading} subheading={subheading} theme={theme}>
      {(t) => (
        <div style={{ display: 'flex', gap: 48, flex: 1, alignItems: 'center' }}>
          <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ flexShrink: 0 }}>
            <defs>
              <marker id="arrow" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                <path d="M 0 1 L 10 5 L 0 9 z" fill={t.accentColor} />
              </marker>
            </defs>

            {/* Grid lines */}
            {ticks.map((v) => (
              <g key={v}>
                <line x1={sx(v)} x2={sx(v)} y1={sy(-lim)} y2={sy(lim)} stroke="rgba(255,255,255,0.06)" strokeWidth={1.5} />
                <line x1={sx(-lim)} x2={sx(lim)} y1={sy(v)} y2={sy(v)} stroke="rgba(255,255,255,0.06)" strokeWidth={1.5} />
                <text x={sx(v)} y={sy(0) + 26} fill={t.subtitleColor} fontSize={18} textAnchor="middle">{v}</text>
                <text x={sx(0) - 10} y={sy(v) + 6} fill={t.subtitleColor} fontSize={18} textAnchor="end">{`${v}i`}</text>
              </g>
            ))}

            {/* Reference unit circle or amplitude circle */}
            {hasConstantR ? (
              <g>
                <circle cx={W / 2} cy={H / 2} r={radiusPx(avgR)} fill="none" stroke={t.accentColor} strokeWidth={2} strokeDasharray="6 6" opacity={0.4} />
                <text x={W / 2 + radiusPx(avgR) * 0.7 + 10} y={H / 2 - radiusPx(avgR) * 0.7 - 8} fill={t.accentColor} fontSize={20} opacity={0.7} fontFamily="monospace">
                  {`|z| = ${avgR < 0.99 ? avgR.toFixed(3) : '1'}`}
                </text>
              </g>
            ) : isQuantumScale ? (
              <circle cx={W / 2} cy={H / 2} r={radiusPx(1)} fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth={1.5} strokeDasharray="6 6" />
            ) : null}

            {/* Main Axes */}
            <line x1={sx(-lim)} x2={sx(lim)} y1={sy(0)} y2={sy(0)} stroke={t.textColor} strokeWidth={3} />
            <line x1={sx(0)} x2={sx(0)} y1={sy(-lim)} y2={sy(lim)} stroke={t.textColor} strokeWidth={3} />
            <text x={sx(lim) - 4} y={sy(0) - 12} fill={t.textColor} fontSize={24} textAnchor="end" fontWeight={700}>Real (Re)</text>
            <text x={sx(0) + 12} y={sy(lim) + 22} fill={t.textColor} fontSize={24} fontWeight={700}>Imaginary (Im)</text>

            {/* Points & Phasor Vectors */}
            {pts.map((p, i) => (
              <PlanePointGlyph key={i} p={p} i={i} n={pts.length} sx={sx} sy={sy} t={t} durationInFrames={durationInFrames} active={active === i} />
            ))}
          </svg>
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 16 }}>
            {pts.map((p, i) => (
              <PlaneLegend key={i} p={p} i={i} n={pts.length} t={t} durationInFrames={durationInFrames} active={active === i} />
            ))}
            {caption && <div style={{ fontSize: 28, color: t.subtitleColor, marginTop: 10, lineHeight: 1.4 }}><MathText text={caption} /></div>}
          </div>
        </div>
      )}
    </SceneFrame>
  );
};

const PlanePointGlyph: React.FC<{
  p: PlanePoint;
  i: number;
  n: number;
  sx: (x: number) => number;
  sy: (y: number) => number;
  t: ThemeConfig;
  durationInFrames: number;
  active: boolean;
}> = ({ p, i, n, sx, sy, t, durationInFrames, active }) => {
  const r = useReveal(i, n, durationInFrames);
  const ox = sx(0);
  const oy = sy(0);
  const x = sx(p.re);
  const y = sy(p.im);
  const color = active ? '#ffffff' : t.accentColor;

  // Compute angle for radial label placement
  const angle = Math.atan2(p.im, p.re);
  const labelDist = 28;
  const lx = x + Math.cos(angle) * labelDist;
  const ly = y - Math.sin(angle) * labelDist + 6;
  const textAnchor = Math.cos(angle) > 0.2 ? 'start' : Math.cos(angle) < -0.2 ? 'end' : 'middle';

  return (
    <g style={{ opacity: r }}>
      {/* Phasor vector arrow from origin to point */}
      <line x1={ox} y1={oy} x2={x} y2={y} stroke={color} strokeWidth={active ? 4.5 : 3} opacity={active ? 1 : 0.85} />
      {/* Projections to axes */}
      <line x1={x} x2={x} y1={oy} y2={y} stroke={color} strokeWidth={1.5} strokeDasharray="4 4" opacity={0.5} />
      <line x1={ox} x2={x} y1={y} y2={y} stroke={color} strokeWidth={1.5} strokeDasharray="4 4" opacity={0.5} />
      {/* Phasor Tip Circle */}
      <circle cx={x} cy={y} r={active ? 11 : 8} fill={color} filter={active ? `drop-shadow(0 0 10px ${t.accentColor})` : 'none'} />
      {/* State / Point Label with radial offset */}
      <text
        x={lx}
        y={ly}
        fill={color}
        fontSize={26}
        fontWeight={800}
        fontFamily="monospace"
        textAnchor={textAnchor}
        filter="drop-shadow(0 2px 4px rgba(0,0,0,0.9))"
      >
        {p.label}
      </text>
    </g>
  );
};

const PlaneLegend: React.FC<{ p: PlanePoint; i: number; n: number; t: ThemeConfig; durationInFrames: number; active: boolean }> = ({
  p,
  i,
  n,
  t,
  durationInFrames,
  active,
}) => {
  const r = useReveal(i, n, durationInFrames);
  const mag = Math.sqrt(p.re * p.re + p.im * p.im);
  const phaseDeg = Math.round((Math.atan2(p.im, p.re) * 180) / Math.PI);
  return (
    <div style={{ ...card(t), ...highlight(t, active), padding: '14px 22px', fontSize: 28, opacity: r, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
      <div>
        <b style={{ color: t.accentColor, fontFamily: 'monospace', fontSize: 28 }}>{p.label}</b>
        <span style={{ color: t.subtitleColor, marginLeft: 16 }}>{`Re: ${p.re >= 0 ? ' ' : ''}${p.re.toFixed(3)},  Im: ${p.im >= 0 ? ' ' : ''}${p.im.toFixed(3)}`}</span>
      </div>
      <div style={{ color: t.accentColor, fontSize: 28, opacity: 0.9, fontFamily: 'monospace' }}>
        {`r=${mag.toFixed(3)}, θ=${phaseDeg >= 0 ? `${phaseDeg}°` : `${360 + phaseDeg}°`}`}
      </div>
    </div>
  );
};
