/**
 * B1_01 master-class plan: teaching mode, board layout and diagram per scene (1-based scene numbers in comments).
 * Curriculum lock: B1_01 = P1.1 Complex Numbers: The Basics. Every drawing uses the numbers its own scene speaks.
 * Modes: A concept · B derivation · C geometry · D quantum application · E worked example · F check · G recap.
 */
import type { MasterSceneSpec } from '../../src/remotion/masterclass/MasterClass';

const nb = (mode: MasterSceneSpec['mode']): MasterSceneSpec => ({ mode, layout: 'notebook' });
const check = (after: NonNullable<MasterSceneSpec['check']>['after']): MasterSceneSpec => ({ mode: 'F', check: { after } });
const axes = { xName: 'real', yName: 'imaginary' };

export const B1_01_SPECS: MasterSceneSpec[] = [
  /* 1 title                           */ { mode: 'A', layout: 'stage', stage: { kind: 'title' } },
  /* 2 two kinds of number             */ {
    mode: 'A', layout: 'strip',
    stage: {
      kind: 'geometry', ...axes,
      arrows: [
        { label: '3', x: 3, y: 0, color: 'real', stage: 0 },
        { label: '2i', x: 0, y: 2, color: 'imag', stage: 1 },
        { label: '3 + 2i', x: 3, y: 2, color: 'vec', stage: 1 },
      ],
      cueOfStage: [0, 1],
      captions: [{ cue: 0, text: 'a line: one direction', color: 'cyan' }, { cue: 1, text: 'a plane: size and direction' }],
    },
  },
  /* 3 by the end of this class        */ { mode: 'A', layout: 'stage', stage: { kind: 'cards', kicker: 'By the end of this class' } },
  /* 4 the imaginary unit              */ {
    mode: 'B', layout: 'strip',
    stage: {
      kind: 'geometry', ...axes,
      arrows: [
        { label: '1', x: 1, y: 0, color: 'real', stage: 0 },
        { label: 'i', x: 0, y: 1, color: 'imag', stage: 1 },
        { label: 'i² = −1', x: -1, y: 0, color: 'vec', stage: 2 },
      ],
      cueOfStage: [0, 2, 2], stageDelay: [0, 0, 60],
    },
  },
  /* 5 powers of i repeat              */ {
    mode: 'C', layout: 'strip',
    stage: {
      kind: 'geometry', ...axes,
      vmarks: [{ kind: 'unitCircle', stage: 0 }],
      arrows: [
        { label: 'i¹ = i', x: 0, y: 1, color: 'imag', stage: 1 },
        { label: 'i² = −1', x: -1, y: 0, color: 'real', stage: 2 },
        { label: 'i³ = −i', x: 0, y: -1, color: 'imag', stage: 3 },
        { label: 'i⁴ = 1', x: 1, y: 0, color: 'vec', stage: 4 },
      ],
      cueOfStage: [0, 1, 2, 3, 4],
    },
  },
  /* 6 simplifying powers of i         */ check({ layout: 'notebook' }),
  /* 7 complex numbers on a plane      */ {
    mode: 'C', layout: 'strip',
    stage: {
      kind: 'geometry', ...axes,
      arrows: [
        { label: '3 + 2i', x: 3, y: 2, color: 'real', stage: 0 },
        { label: '−1 + i', x: -1, y: 1, color: 'imag', stage: 1 },
        { label: '2 − i', x: 2, y: -1, color: 'vec', stage: 2 },
      ],
      cueOfStage: [0, 1, 2],
    },
  },
  /* 8 reading z = a + bi              */ {
    mode: 'E', layout: 'strip',
    stage: {
      kind: 'geometry', ...axes,
      arrows: [
        { label: 'z = 3 + 2i', x: 3, y: 2, color: 'vec', stage: 0 },
        { label: 'a = 3', x: 3, y: 0, color: 'real', stage: 1 },
        { label: 'b = 2', x: 0, y: 2, color: 'imag', stage: 2 },
      ],
      cueOfStage: [0, 1, 1], stageDelay: [0, 0, 70],
    },
  },
  /* 9 locating purely imaginary       */ check({
    layout: 'strip',
    stage: {
      kind: 'geometry', ...axes,
      arrows: [
        { label: '−2i', x: 0, y: -2, color: 'imag', stage: 0 },
        { label: '2', x: 2, y: 0, color: 'real', stage: 1, hideAt: 1 },
      ],
      cueOfStage: [2, 0],
      captions: [{ cue: 1, text: 'real part 0: no movement across', color: 'cyan' }, { cue: 2, text: 'imaginary part −2: two steps down', color: 'violet' }],
    },
  }),
  /* 10 the two basic rules            */ nb('B'),
  /* 11 worked example                 */ nb('E'),
  /* 12 squaring a complex number      */ check({ layout: 'notebook' }),
  /* 13 a number and its conjugate     */ {
    mode: 'C', layout: 'strip',
    stage: {
      kind: 'geometry', ...axes,
      vmarks: [{ kind: 'unitCircle', stage: 0 }],
      arrows: [
        { label: 'z = 0.6 + 0.8i', x: 0.6, y: 0.8, color: 'vec', stage: 0 },
        { label: 'z* = 0.6 − 0.8i', x: 0.6, y: -0.8, color: 'conj', stage: 1 },
      ],
      cueOfStage: [0, 1],
    },
  },
  /* 14 size from the conjugate        */ {
    mode: 'B', layout: 'strip',
    stage: {
      kind: 'geometry', ...axes,
      vmarks: [{ kind: 'unitCircle', stage: 0 }],
      arrows: [
        { label: 'z', x: 0.6, y: 0.8, color: 'vec', stage: 0 },
        { label: '0.6', x: 0.6, y: 0, color: 'real', stage: 1 },
        { label: '0.8i', x: 0, y: 0.8, color: 'imag', stage: 1, from: [0.6, 0] },
      ],
      cueOfStage: [0, 3],
      captions: [{ cue: 2, text: 'z · z* = |z|²', color: 'text' }, { cue: 3, text: '0.6² + 0.8² = 0.36 + 0.64 = 1' }],
    },
  },
  /* 15 dividing with conjugate        */ check({ layout: 'notebook' }),
  /* 16 measuring angles in radians    */ {
    mode: 'C', layout: 'strip',
    stage: {
      kind: 'geometry',
      vmarks: [{ kind: 'unitCircle', stage: 0 }],
      arrows: [
        { label: '360° = 2π', x: 1, y: 0, color: 'real', stage: 0 },
        { label: '180° = π', x: -1, y: 0, color: 'imag', stage: 1 },
        { label: '90° = π/2', x: 0, y: 1, color: 'vec', stage: 2 },
      ],
      cueOfStage: [1, 1, 1], stageDelay: [0, 60, 100],
    },
  },
  /* 17 cosine and sine                */ {
    mode: 'C', layout: 'strip',
    stage: {
      kind: 'geometry',
      vmarks: [{ kind: 'unitCircle', stage: 0 }],
      arrows: [
        { label: '(cos θ, sin θ)', x: 0.8, y: 0.6, color: 'vec', stage: 0 },
        { label: 'cos θ', x: 0.8, y: 0, color: 'real', stage: 1 },
        { label: 'sin θ', x: 0, y: 0.6, color: 'imag', stage: 2 },
      ],
      cueOfStage: [0, 1, 1], stageDelay: [0, 0, 110],
      captions: [{ cue: 1, text: 'across = cos θ,   up = sin θ' }],
    },
  },
  /* 18 evaluating angles on circle    */ check({
    layout: 'strip',
    stage: {
      kind: 'geometry',
      vmarks: [{ kind: 'unitCircle', stage: 0 }],
      arrows: [{ label: '90°', x: 0, y: 1, color: 'vec', stage: 0 }],
      cueOfStage: [1],
      captions: [{ cue: 2, text: 'cos 90° = 0,   sin 90° = 1' }],
    },
  }),
  /* 19 Euler’s formula                */ {
    mode: 'B', layout: 'strip',
    stage: {
      kind: 'geometry', ...axes,
      vmarks: [{ kind: 'unitCircle', stage: 0 }],
      arrows: [
        { label: 'e^(iθ)', x: 0.8, y: 0.6, color: 'vec', stage: 0 },
        { label: 'cos θ', x: 0.8, y: 0, color: 'real', stage: 1 },
        { label: 'i·sin θ', x: 0, y: 0.6, color: 'imag', stage: 1, from: [0.8, 0] },
      ],
      cueOfStage: [0, 0], stageDelay: [0, 70],
      captions: [{ cue: 0, text: 'e^(iθ) = cos θ + i·sin θ' }],
    },
  },
  /* 20 polar form                     */ {
    mode: 'C', layout: 'strip',
    stage: {
      kind: 'geometry', ...axes,
      vmarks: [{ kind: 'angle', a: 'a', b: 'z = r · e^(iθ)', label: 'θ', stage: 1 }],
      arrows: [
        { label: 'z = r · e^(iθ)', x: 1.6, y: 1.2, color: 'vec', stage: 0 },
        { label: 'a', x: 1.6, y: 0, color: 'real', stage: 1 },
        { label: 'b', x: 0, y: 1.2, color: 'imag', stage: 1, from: [1.6, 0] },
      ],
      cueOfStage: [0, 1],
      captions: [{ cue: 2, text: 'tan θ = b/a' }],
    },
  },
  /* 21 determining polar phase angle  */ check({
    layout: 'strip',
    stage: {
      kind: 'geometry', ...axes,
      vmarks: [{ kind: 'angle', a: '1', b: '1 + i', label: '45°', stage: 1 }],
      arrows: [
        { label: '1 + i', x: 1, y: 1, color: 'vec', stage: 0 },
        { label: '1', x: 1, y: 0, color: 'real', stage: 0 },
        { label: 'i', x: 0, y: 1, color: 'imag', stage: 0, from: [1, 0] },
      ],
      cueOfStage: [1, 2],
      captions: [{ cue: 1, text: 'tan θ = 1/1 = 1', color: 'text' }, { cue: 2, text: 'θ = π/4 = 45°' }],
    },
  }),
  /* 22 multiplying adds angles        */ {
    mode: 'C', layout: 'strip',
    stage: {
      kind: 'geometry',
      vmarks: [{ kind: 'unitCircle', stage: 0 }],
      arrows: [
        { label: 'e^(iα)', x: 0.906, y: 0.423, color: 'real', stage: 0 },
        { label: 'e^(iβ)', x: 0.574, y: 0.819, color: 'imag', stage: 0 },
        { label: 'e^(i(α + β))', x: 0.174, y: 0.985, color: 'vec', stage: 1 },
      ],
      cueOfStage: [0, 0], stageDelay: [0, 80],
      captions: [{ cue: 1, text: 'same size, turned by θ' }],
    },
  },
  /* 23 turning 1 by quarter turns     */ {
    mode: 'C', layout: 'strip',
    stage: {
      kind: 'geometry', ...axes,
      vmarks: [{ kind: 'unitCircle', stage: 0 }],
      arrows: [
        { label: '1', x: 1, y: 0, color: 'real', stage: 0 },
        { label: 'i', x: 0, y: 1, color: 'imag', stage: 1 },
        { label: '−1', x: -1, y: 0, color: 'real', stage: 2 },
        { label: '−i', x: 0, y: -1, color: 'imag', stage: 3 },
      ],
      cueOfStage: [0, 1, 2, 3],
      captions: [{ cue: 1, text: 'each × i: a quarter turn' }],
    },
  },
  /* 24 geometric multiplication check */ check({
    layout: 'strip',
    stage: {
      kind: 'geometry', ...axes,
      arrows: [
        { label: '1 + i', x: 1, y: 1, color: 'real', stage: 0 },
        { label: '2i', x: 0, y: 2, color: 'vec', stage: 1 },
      ],
      cueOfStage: [1, 2],
      captions: [{ cue: 1, text: '1 + i: size √2, angle 45°', color: 'cyan' }, { cue: 2, text: '(1 + i)² = 2i: size 2, angle 90°' }],
    },
  }),
  /* 25 what each part will do in QC   */ { mode: 'D', layout: 'stage', stage: { kind: 'cards' } },
  /* 26 cancelling amplitudes          */ {
    mode: 'D', layout: 'strip',
    stage: {
      kind: 'geometry',
      vmarks: [{ kind: 'unitCircle', stage: 0 }],
      arrows: [
        { label: '1', x: 1, y: 0, color: 'real', stage: 0 },
        { label: '−1', x: -1, y: 0, color: 'imag', stage: 0 },
      ],
      cueOfStage: [0],
      captions: [{ cue: 1, text: '1 + (−1) = 0: they cancel' }],
    },
  },
  /* 27 amplitudes vs probabilities    */ check({ layout: 'notebook' }),
  /* 28 what we learned                */ { mode: 'G', layout: 'stage', stage: { kind: 'cards', kicker: 'What we learned' } },
  /* 29 quick check                    */ check({ layout: 'notebook' }),
  /* 30 next: vectors & inner products */ { mode: 'G', layout: 'stage', stage: { kind: 'outro' } },
];

/** Scenes (0-based) whose notebook appears as a narrow strip at some point. */
export const narrowPages = (specs: MasterSceneSpec[]) =>
  new Set(specs.map((s, i) => ((s.layout ?? s.check?.after.layout) === 'strip' || s.check?.after.layout === 'strip' ? i : -1)).filter((i) => i >= 0));
