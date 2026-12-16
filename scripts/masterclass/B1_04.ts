/**
 * B1_04 master-class plan: teaching mode, board layout and diagram per scene (1-based scene numbers).
 * B1_04 = Eigenvalues, Eigenvectors & Tensor Products. Every row or drawing repeats what its own sentence (cue) says.
 */
import type { MasterSceneSpec } from '../../src/remotion/masterclass/MasterClass';

const nb = (mode: MasterSceneSpec['mode']): MasterSceneSpec => ({ mode, layout: 'notebook' });
const check = (after: NonNullable<MasterSceneSpec['check']>['after']): MasterSceneSpec => ({ mode: 'F', check: { after } });
const rows = (mode: MasterSceneSpec['mode'], r: unknown[], extra: Record<string, unknown> = {}): MasterSceneSpec => ({ mode, layout: 'strip', stage: { kind: 'rows', rows: r, ...extra } });
const rowsCheck = (r: unknown[], extra: Record<string, unknown> = {}) => check({ layout: 'strip', stage: { kind: 'rows', rows: r, ...extra } });

const Z = [['1', '0'], ['0', '−1']];
const BITS = ['00', '01', '10', '11'];

export const B1_04_SPECS: MasterSceneSpec[] = [
  /* 1 title                    */ { mode: 'A', layout: 'stage', stage: { kind: 'title' } },
  /* 2 two tools for today      */ { mode: 'A', layout: 'stage', stage: { kind: 'cards' } },
  /* 3 objectives               */ { mode: 'A', layout: 'stage', stage: { kind: 'cards', kicker: 'By the end of this class', glyphs: ['λ', 'A·v = λ·v', '+1 or −1', 'a ⊗ b'] } },
  /* 4 eigenvalue equation      */ {
    mode: 'C', layout: 'strip',
    stage: {
      kind: 'geometry',
      arrows: [
        { label: 'v', x: 0.6, y: 0.8, color: 'conj', stage: 0 },
        { label: 'Zv: turned', x: 0.6, y: -0.8, color: 'conj', stage: 1 },
        { label: 'Z|0⟩ = |0⟩', x: 1, y: 0, color: 'real', stage: 2 },
        { label: '|1⟩', x: 0, y: 1, color: 'imag', stage: 2 },
        { label: 'Z|1⟩ = −|1⟩: flipped', x: 0, y: -1, color: 'imag', stage: 3 },
      ],
      cueOfStage: [0, 0, 1, 1], stageDelay: [0, 40, 0, 50],
      captions: [{ cue: 2, text: 'A · v = λ · v' }],
    },
  },
  /* 5 eigenvectors of Z        */ rows('E', [
    { cue: 0, items: [{ t: 'Z|0⟩ =' }, { m: Z, color: 'cyan' }, { c: ['1', '0'] }, { t: '=' }, { c: ['1', '0'], color: 'green' }], note: 'the same |0⟩, times +1' },
    { cue: 1, text: '|0⟩: eigenvalue +1', size: 38, box: 'green' },
    { cue: 2, items: [{ t: 'Z|1⟩ =' }, { m: Z, color: 'cyan' }, { c: ['0', '1'] }, { t: '=' }, { c: ['0', '−1'], color: 'amber' }] },
    { cue: 2, text: '|1⟩: eigenvalue −1', size: 38, box: 'amber' },
  ], { size: 42, gap: 40 }),
  /* 6 is |+⟩ an eigenvector?   */ check({
    layout: 'strip',
    stage: {
      kind: 'geometry',
      arrows: [
        { label: '|+⟩', x: 0.707, y: 0.707, color: 'vec', stage: 0 },
        { label: 'Z|+⟩ = |−⟩', x: 0.707, y: -0.707, color: 'conj', stage: 1 },
      ],
      cueOfStage: [1, 2],
      captions: [{ cue: 3, text: 'not a multiple: not an eigenvector', color: 'amber' }],
    },
  }),
  /* 7 characteristic equation  */ rows('B', [
    { cue: 0, items: [{ t: 'A − λI =' }, { m: [['a − λ', 'b'], ['c', 'd − λ']], color: 'cyan' }] },
    { cue: 1, text: 'det = ad − bc', note: 'for a 2 × 2 matrix [[a, b], [c, d]]' },
    { cue: 2, text: 'det(A − λI) = 0', box: 'green', size: 52, note: 'its solutions are the eigenvalues' },
  ]),
  /* 8 worked example: X        */ rows('E', [
    { cue: 0, items: [{ t: 'X − λI =' }, { m: [['−λ', '1'], ['1', '−λ']], color: 'cyan' }] },
    { cue: 1, text: 'det = (−λ)(−λ) − 1·1 = λ² − 1' },
    { cue: 2, text: 'λ = +1  or  λ = −1', box: 'green' },
  ]),
  /* 9 eigenvalues of Z         */ rowsCheck([
    { cue: 1, items: [{ t: 'Z − λI =' }, { m: [['1 − λ', '0'], ['0', '−1 − λ']], color: 'cyan' }] },
    { cue: 2, text: 'det = (1 − λ)(−1 − λ)' },
    { cue: 3, text: 'λ = 1  or  λ = −1', box: 'green' },
  ]),
  /* 10 eigenvector for +1      */ rows('E', [
    { cue: 0, items: [{ t: 'X − I =' }, { m: [['−1', '1'], ['1', '−1']], color: 'cyan' }] },
    { cue: 1, text: '−x + y = 0,  so y = x', size: 40 },
    { cue: 2, items: [{ c: ['1', '1'] }, { t: '÷ √2  =' }, { c: ['0.707', '0.707'], color: 'green' }] },
    { cue: 3, text: 'the eigenvector is |+⟩', size: 40, box: 'green' },
  ]),
  /* 11 two eigenvectors of X   */ {
    mode: 'C', layout: 'strip',
    stage: {
      kind: 'geometry',
      arrows: [
        { label: '|+⟩', x: 0.707, y: 0.707, color: 'vec', stage: 0 },
        { label: '|−⟩', x: 0.707, y: -0.707, color: 'conj', stage: 1 },
        { label: 'X|−⟩', x: -0.707, y: 0.707, color: 'conj', stage: 2, thin: true },
      ],
      cueOfStage: [0, 0, 1], stageDelay: [0, 80, 60],
      captions: [{ cue: 1, text: 'X|+⟩ = +|+⟩: unchanged' }, { cue: 1, text: 'X|−⟩ = −|−⟩: sign flipped', color: 'amber' }],
    },
  },
  /* 12 why normalise?          */ check({
    layout: 'strip',
    stage: {
      kind: 'geometry',
      vmarks: [{ kind: 'unitCircle', stage: 0 }],
      arrows: [
        { label: '[5, 5]', x: 5, y: 5, color: 'conj', stage: 0, thin: true },
        { label: '[1, 1]', x: 1, y: 1, color: 'real', stage: 0 },
        { label: '|+⟩', x: 0.707, y: 0.707, color: 'vec', stage: 1 },
      ],
      cueOfStage: [1, 2],
      captions: [
        { cue: 1, text: '[1, 1] and [5, 5] point the same way', color: 'cyan' },
        { cue: 3, text: '‖|+⟩‖ = 1: valid quantum state', color: 'green' },
      ],
    },
  }),
  /* 13 what measuring gives    */ nb('D'),
  /* 14 measuring X on |0⟩      */ { mode: 'D', layout: 'strip', stage: { kind: 'bars', title: 'measure X on |0⟩', cues: [1, 2] } },
  /* 15 measure X on |+⟩        */ check({ layout: 'strip', stage: { kind: 'bars', title: 'measure X on |+⟩', bars: [{ label: '+1', value: 1 }, { label: '−1', value: 0 }], cues: [2, 3], caption: 'P(+1) = |⟨+|+⟩|² = 1' } }),
  /* 16 tensor product          */ rows('B', [
    { cue: 0, items: [{ c: ['a', 'b'], colors: ['cyan', 'violet'] }, { t: '⊗' }, { c: ['c', 'd'] }, { t: '=' }, { c: ['ac', 'ad', 'bc', 'bd'], colors: ['cyan', 'cyan', 'violet', 'violet'], cues: [0, 0, 1, 1], color: 'green' }], note: 'in order: 00, 01, 10, 11', noteCue: 2 },
    { cue: 3, items: [{ t: '|0⟩ ⊗ |1⟩ =' }, { c: ['0', '1', '0', '0'], color: 'green', side: BITS }, { t: '= |01⟩' }] },
  ]),
  /* 17 |+⟩ ⊗ |0⟩               */ { mode: 'E', layout: 'stage', stage: { kind: 'bars', cues: [1, 2, 3, 4] } },
  /* 18 which label is third?   */ rowsCheck([
    { cue: 1, items: [{ c: ['ac', 'ad', 'bc', 'bd'], side: BITS, colors: ['text', 'text', 'green', 'text'] }] },
    { cue: 2, text: 'third entry: 10', box: 'green' },
    { cue: 3, text: 'first part on the left', size: 36 },
  ]),
  /* 19 product or not?         */ { mode: 'A', layout: 'stage', stage: { kind: 'cards' } },
  /* 20 can it be split?        */ rows('E', [
    { cue: 0, items: [{ c: ['ac', 'ad', 'bc', 'bd'] }, { t: '=' }, { c: ['0.707', '0', '0', '0.707'], color: 'cyan' }] },
    { cue: 1, text: 'ad = 0:  a = 0 or d = 0', size: 38 },
    { cue: 2, text: 'but a ≠ 0 and d ≠ 0', size: 38 },
    { cue: 3, text: 'not a product', box: 'amber' },
  ]),
  /* 21 four equal entries      */ rowsCheck([
    { cue: 1, items: [{ c: ['0.707', '0.707'], color: 'cyan' }, { t: '⊗' }, { c: ['0.707', '0.707'], color: 'violet' }] },
    { cue: 2, items: [{ t: '=' }, { c: ['0.5', '0.5', '0.5', '0.5'], side: BITS, color: 'green' }] },
    { cue: 3, text: 'yes: |+⟩ ⊗ |+⟩', box: 'green' },
  ]),
  /* 22 matrices on parts       */ rows('B', [
    { cue: 0, text: '(A ⊗ B)(|a⟩ ⊗ |b⟩) = A|a⟩ ⊗ B|b⟩', box: 'cyan' },
    { cue: 1, text: '(X ⊗ I)|00⟩ = X|0⟩ ⊗ |0⟩', note: 'X on the first part, nothing on the second' },
    { cue: 2, text: '(X ⊗ I)|00⟩ = |10⟩', box: 'green' },
    { cue: 3, text: '(I ⊗ X)|00⟩ = |01⟩', box: 'violet' },
  ], { gap: 48 }),
  /* 23 big systems             */ nb('D'),
  /* 24 10-part matrix          */ rowsCheck([
    { cue: 1, text: '2^(10) = 1024', note: 'rows, and as many columns' },
    { cue: 2, text: '1024 × 1024 ≈ 1,000,000', box: 'amber' },
  ]),
  /* 25 what we learned         */ {
    mode: 'G', layout: 'stage',
    stage: {
      kind: 'cards', kicker: 'What we learned',
      glyphs: ['A·v = λ·v', 'det(A − λI) = 0', 'result = λ', '[ac, ad, bc, bd]', '2^n × 2^n'],
      captions: ['Eigenvector: only stretched or flipped', 'Its solutions are the eigenvalues', 'Measurement gives an eigenvalue', 'Tensor product: [a, b] ⊗ [c, d]', 'Matrices for n joined parts'],
    },
  },
  /* 26 quick check             */ nb('F'),
  /* 27 next class              */ { mode: 'G', layout: 'stage', stage: { kind: 'outro' } },
];

/** Scenes (0-based) whose notebook appears as a narrow strip at some point. */
export const narrowPages = (specs: MasterSceneSpec[]) =>
  new Set(specs.map((s, i) => ((s.layout ?? s.check?.after.layout) === 'strip' || s.check?.after.layout === 'strip' ? i : -1)).filter((i) => i >= 0));
