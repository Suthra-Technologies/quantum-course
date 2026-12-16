/**
 * B1_02 master-class plan: teaching mode, board layout and diagram per scene (1-based scene numbers in comments).
 * Curriculum lock: B1_02 = P1.2 Vectors & Vector Spaces + P1.3 Inner Products, Norms & Orthogonality.
 * Diagrams use the scene's own data; the two overrides (#25, #31) draw exactly the vectors their answers name.
 * Modes: A concept · B derivation · C geometry · D quantum application · E worked example · F check · G recap.
 */
import type { MasterSceneSpec } from '../../src/remotion/masterclass/MasterClass';

const nb = (mode: MasterSceneSpec['mode']): MasterSceneSpec => ({ mode, layout: 'notebook' });
const check = (after: NonNullable<MasterSceneSpec['check']>['after']): MasterSceneSpec => ({ mode: 'F', check: { after } });

export const B1_02_SPECS: MasterSceneSpec[] = [
  /* 1 title               */ { mode: 'A', layout: 'stage', stage: { kind: 'title', tiles: [{ k: 0, n: '30 qubits', v: '16 GB' }, { k: 1, n: '50 qubits', v: '16 PB' }], column: ['α_0', 'α_1', 'α_2', '⋮'] } },
  /* 2 warm-up             */ nb('E'),
  /* 3 one number or list  */ { mode: 'A', layout: 'stage', stage: { kind: 'scalarToVector' } },
  /* 4 objectives          */ { mode: 'A', layout: 'stage', stage: { kind: 'cards', kicker: 'By the end of this class', glyphs: ['a + b', '|0⟩, |1⟩', '⟨a|b⟩', 'a ⊥ b'] } },
  /* 5 vector arithmetic   */ { mode: 'B', layout: 'strip', stage: { kind: 'columnOps' } },
  /* 6 worked example      */ { mode: 'C', layout: 'strip', stage: { kind: 'geometry' } },
  /* 7 i·[1, i]            */ check({ layout: 'notebook' }),
  /* 8 two named columns   */ { mode: 'C', layout: 'strip', stage: { kind: 'ketNames' } },
  /* 9 qubit state column  */ { mode: 'E', layout: 'strip', stage: { kind: 'ketCombine' } },
  /* 10 ket notation       */ check({ layout: 'notebook' }),
  /* 11 linear combination */ { mode: 'C', layout: 'strip', stage: { kind: 'geometry' } },
  /* 12 not only 50/50     */ { mode: 'D', layout: 'stage', stage: { kind: 'probability' } },
  /* 13 superposition?     */ check({ layout: 'notebook' }),
  /* 14 what makes a basis */ { mode: 'C', layout: 'strip', stage: { kind: 'basis' } },
  /* 15 same state 2 bases */ { mode: 'C', layout: 'strip', stage: { kind: 'geometry' } },
  /* 16 [1,1] and [2,2]    */ check({ layout: 'strip', stage: { kind: 'dependent' } }),
  /* 17 entries for n      */ { mode: 'D', layout: 'stage', stage: { kind: 'doubling' } },
  /* 18 why doubling       */ nb('D'),
  /* 19 3-qubit labels     */ check({ layout: 'stage', stage: { kind: 'doubling', only: 3 } }),
  /* 20 inner product      */ { mode: 'B', layout: 'strip', stage: { kind: 'innerProduct', variant: 'symbolic' } },
  /* 21 worked example     */ { mode: 'E', layout: 'strip', stage: { kind: 'innerProduct', variant: 'numeric' } },
  /* 22 ⟨b|a⟩              */ check({ layout: 'notebook' }),
  /* 23 length, normalise  */ nb('B'),
  /* 24 normalising [1,1]  */ { mode: 'C', layout: 'strip', stage: { kind: 'geometry' } },
  /* 25 fix [3, 4]         */ check({
    layout: 'strip',
    stage: {
      kind: 'geometry',
      arrows: [
        { label: '[3, 4]', x: 3, y: 4, color: 'conj', stage: 0 },
        { label: '[0.6, 0.8]', x: 0.6, y: 0.8, color: 'vec', stage: 1 },
      ],
      vmarks: [{ kind: 'unitCircle', stage: 1 }],
      cueOfStage: [1, 3],
    },
  }),
  /* 26 overlap?           */ { mode: 'C', layout: 'strip', stage: { kind: 'geometry' } },
  /* 27 |+⟩ and |−⟩        */ { mode: 'C', layout: 'strip', stage: { kind: 'geometry' } },
  /* 28 cryptography       */ check({ layout: 'notebook' }),
  /* 29 probabilities      */ nb('D'),
  /* 30 reading |+⟩        */ { mode: 'C', layout: 'strip', stage: { kind: 'geometry' } },
  /* 31 alternative basis  */ check({
    layout: 'strip',
    stage: {
      kind: 'geometry',
      arrows: [
        { label: '|+⟩', x: 0.707, y: 0.707, color: 'real', thin: true, stage: 0 },
        { label: '|−⟩', x: 0.707, y: -0.707, color: 'imag', thin: true, stage: 0 },
        { label: 'ψ = |+⟩', x: 0.707, y: 0.707, color: 'vec', stage: 0 },
      ],
      vmarks: [
        { kind: 'projection', a: 'ψ = |+⟩', b: '|+⟩', stage: 1, label: '⟨+|+⟩ = 1' },
        { kind: 'projection', a: 'ψ = |+⟩', b: '|−⟩', stage: 2, label: '⟨−|+⟩ = 0' },
      ],
      cueOfStage: [1, 1, 2],
      stageDelay: [0, 24, 0],
    },
  }),
  /* 32 what we learned    */ { mode: 'G', layout: 'stage', stage: { kind: 'cards', kicker: 'What we learned', glyphs: ['a + b', '|0⟩, |1⟩', 'α|0⟩ + β|1⟩', '⟨a|b⟩', '‖ψ‖ = 1'] } },
  /* 33 quick check        */ { mode: 'F', layout: 'notebook' },
  /* 34 next: matrices     */ { mode: 'G', layout: 'stage', stage: { kind: 'outro', picture: 'matrix' } },
];

/** Scenes (0-based) whose notebook appears as a narrow strip at some point. */
export const narrowPages = (specs: MasterSceneSpec[]) =>
  new Set(specs.map((s, i) => ((s.layout ?? s.check?.after.layout) === 'strip' || s.check?.after.layout === 'strip' ? i : -1)).filter((i) => i >= 0));
