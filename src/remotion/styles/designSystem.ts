/**
 * Shared design tokens for every lecture video (1920×1080, 30 fps). Scenes take sizes, timings and
 * colours from here so all lessons look and move the same way.
 *
 * Colour meaning (never decorative):
 *   white  – main content, neutral notation
 *   cyan   – first component: real axis, the vector / number z, |0⟩
 *   pink   – second component: imaginary axis, conjugate z*, |1⟩
 *   amber  – what is being pointed at now: the question, an angle, the term being changed
 *   violet – a second basis / transformed description
 *   green  – a verified result or final answer
 */
export const COLOR = {
  // backgrounds
  bg: '#07172B', // Master primary background
  bg2: '#0B2038',
  card: '#0D233E',
  // content
  text: '#F4F7FB', // Master primary text
  muted: '#A5B9D4',
  cyan: '#00D4FF', // Master accent cyan
  pink: '#F472B6',
  violet: '#8B5CF6', // Master accent violet
  amber: '#FBBF24',
  green: '#34D399',
  axis: '#E2E8F0',
  grid: 'rgba(255,255,255,0.08)',
  gridMajor: 'rgba(0, 212, 255, 0.14)',
  /** card surfaces */
  surface: 'rgba(13, 35, 62, 0.85)',
  surfaceBorder: 'rgba(0, 212, 255, 0.25)',
  surfaceShadow: '0 20px 45px rgba(0, 0, 0, 0.60), inset 0 1px 0 rgba(255, 255, 255, 0.10)',
  glowCyan: 'rgba(0, 212, 255, 0.38)',
  glowPink: 'rgba(244, 114, 182, 0.35)',
  glowAmber: 'rgba(251, 191, 36, 0.40)',
  glowGreen: 'rgba(52, 211, 153, 0.40)',
} as const;

/** "#RRGGBB" + alpha 0..1 → rgba(), for tinted fills and glows. */
export const alpha = (hex: string, a: number) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${a})`;
};

/** Type scale in px at 1920×1080 (before the caption-band scale of ≈0.9). */
export const TYPE = {
  title: 56, // scene heading
  sectionLabel: 22, // top-left chapter label
  math: 56, // main equation line
  mathLong: 46, // main equation line when it is long
  support: 30, // supporting explanation, subheading
  note: 28, // the note under an equation line
  label: 28, // diagram labels
  meta: 20, // small metadata
  caption: 28,
} as const;

/** Animation lengths in frames at 30 fps. */
export const MOTION = {
  small: 10, // ≈330 ms: small element appears
  reveal: 15, // ≈500 ms: one equation line
  major: 20, // ≈670 ms: diagram construction step
} as const;

/** Space kept clear at the bottom of the scene layer. The caption band below the scene is reserved
 *  separately (CAPTION_BAND_PX in DynamicVideo), so scenes only need breathing room here. */
export const SCENE_PADDING = { top: 54, side: 86, bottom: 56 } as const;

/** Mathematical serif with lining figures. */
export const MATH_FONT = "'Cambria Math', Cambria, 'Times New Roman', serif";
export const UI_FONT = "'Helvetica Neue', Helvetica, 'Jost', Arial, sans-serif";
export const HEADING_FONT = "'Futura', 'Jost', 'Helvetica Neue', Arial, sans-serif";
