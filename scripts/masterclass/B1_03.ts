/**
 * B1_03 master-class plan: teaching mode, board layout and diagram per scene (1-based scene numbers).
 * Curriculum lock: B1_03 = P1.4 Matrices, Matrix Multiplication & Commutation + P1.5 Unitary & Hermitian Operators.
 * Formulas use the `rows` stage (measured layout); every row repeats what its own sentence (cue) says.
 */
import type { MasterSceneSpec } from '../../src/remotion/masterclass/MasterClass';

const nb = (mode: MasterSceneSpec['mode']): MasterSceneSpec => ({ mode, layout: 'notebook' });
const check = (after: NonNullable<MasterSceneSpec['check']>['after']): MasterSceneSpec => ({ mode: 'F', check: { after } });
const rows = (mode: MasterSceneSpec['mode'], r: unknown[], layout: 'strip' | 'stage' = 'strip', extra: Record<string, unknown> = {}): MasterSceneSpec => ({ mode, layout, stage: { kind: 'rows', rows: r, ...extra } });
const rowsCheck = (r: unknown[], extra: Record<string, unknown> = {}) => check({ layout: 'strip', stage: { kind: 'rows', rows: r, ...extra } });

const X = [['0', '1'], ['1', '0']], Z = [['1', '0'], ['0', '−1']], Y = [['0', '−i'], ['i', '0']], I2 = [['1', '0'], ['0', '1']];
const S = [['1', '0'], ['0', 'i']], Sd = [['1', '0'], ['0', '−i']], H = [['1', '1'], ['1', '−1']];
const CV = ['cyan', 'violet'];

export const B1_03_SPECS: MasterSceneSpec[] = [
  /* 1 title                   */ { mode: 'A', layout: 'stage', stage: { kind: 'title' } },
  /* 2 two roles for a matrix  */ { mode: 'A', layout: 'stage', stage: { kind: 'cards' } },
  /* 3 objectives              */ { mode: 'A', layout: 'stage', stage: { kind: 'cards', kicker: 'By the end of this class', glyphs: ['M · v', 'B · A', 'U†U = I', 'A† = A'] } },
  /* 4 matrix times vector     */ rows('B', [
    { cue: 0, items: [{ t: 'M · v =' }, { m: [['a', 'b'], ['c', 'd']], color: 'cyan' }, { c: ['x', 'y'] }] },
    { cue: 1, items: [{ t: '=' }, { c: ['ax + by', 'cx + dy'], colors: ['cyan', 'violet'], cues: [1, 2], color: 'green' }] },
    { cue: 3, text: '2 entries in, 2 entries out', size: 36, box: 'green' },
  ]),
  /* 5 worked example: X|0⟩    */ rows('E', [
    { cue: 0, items: [{ t: 'X|0⟩ =' }, { m: X, color: 'cyan' }, { c: ['1', '0'] }] },
    { cue: 1, items: [{ t: '=' }, { c: ['0·1 + 1·0', '1·1 + 0·0'], cues: [1, 2], colors: ['cyan', 'violet'] }] },
    { cue: 3, items: [{ t: '=' }, { c: ['0', '1'] }, { t: '= |1⟩' }], box: 'green' },
  ]),
  /* 6 pause: dimensions & X   */ rowsCheck([
    { cue: 1, items: [{ t: 'X|1⟩ =' }, { m: X, color: 'cyan' }, { c: ['0', '1'] }, { t: '=' }, { c: ['1', '0'], color: 'green' }, { t: '= |0⟩', color: 'green' }] },
    { cue: 3, text: '3 qubits: 2³ = 8 entries', size: 38 },
    { cue: 3, text: 'so an 8 × 8 matrix', size: 38, box: 'green' },
  ]),
  /* 7 columns show action     */ rows('C', [
    { cue: 0, items: [{ t: 'M|0⟩ =' }, { m: [['a', 'b'], ['c', 'd']], colColors: CV }, { c: ['1', '0'] }, { t: '=' }, { c: ['a', 'c'], color: 'cyan' }], note: 'the first column' },
    { cue: 1, items: [{ t: 'M|1⟩ =' }, { m: [['a', 'b'], ['c', 'd']], colColors: CV }, { c: ['0', '1'] }, { t: '=' }, { c: ['b', 'd'], color: 'violet' }], note: 'the second column' },
    { cue: 2, items: [{ t: 'H|0⟩ =' }, { c: ['1', '1'] }, { t: '/√2 = |+⟩' }], box: 'green' },
  ], 'strip', { size: 40 }),
  /* 8 linearity               */ rows('B', [
    { cue: 0, text: 'M(α|0⟩ + β|1⟩)', size: 50 },
    { cue: 1, items: [{ t: '=' }, { t: 'α · ', cue: 2, color: 'amber' }, { t: 'M|0⟩', color: 'cyan' }, { t: '+', cue: 3 }, { t: 'β · ', cue: 2, color: 'amber' }, { t: 'M|1⟩', color: 'violet' }], size: 50 },
  ], 'strip'),
  /* 9 pause: Hadamard action  */ rowsCheck([
    { cue: 1, items: [{ t: 'H|1⟩ = (1/√2)' }, { m: H, colColors: ['dim', 'violet'] }, { c: ['0', '1'] }], note: 'read the second column' },
    { cue: 2, items: [{ t: '= (1/√2)' }, { c: ['1', '−1'], color: 'violet' }] },
    { cue: 3, text: 'H|1⟩ = |−⟩', box: 'green' },
  ]),
  /* 10 does order matter?     */ rows('C', [
    { cue: 0, items: [{ t: 'XZ =' }, { m: X, color: 'cyan' }, { m: Z, color: 'violet' }, { t: '=' }, { m: [['0', '−1'], ['1', '0']], cues: [0, 1], color: 'green' }] },
    { cue: 0, items: [{ t: 'ZX =' }, { m: Z, color: 'violet' }, { m: X, color: 'cyan' }, { t: '=' }, { m: [['0', '1'], ['−1', '0']], cues: [0, 1], color: 'amber' }] },
    { cue: 2, text: 'XZ = −ZX: the order matters', box: 'green' },
  ], 'stage', { size: 54, gap: 50 }),
  /* 11 time order             */ rows('B', [
    { cue: 0, text: 'C · B · A · |ψ⟩', note: 'the first operation, A, sits next to the state' },
    { cue: 1, text: 'X·H|0⟩ = X|+⟩ = |+⟩', note: 'H then X', box: 'cyan' },
    { cue: 2, text: 'H·X|0⟩ = H|1⟩ = |−⟩', note: 'X then H', box: 'violet' },
  ]),
  /* 12 pause: diagonal gates  */ rowsCheck([
    { cue: 1, items: [{ t: 'Z =' }, { m: Z, color: 'cyan' }, { t: ' S =' }, { m: S, color: 'violet' }], note: 'both diagonal: they only scale |0⟩ and |1⟩' },
    { cue: 3, text: 'ZS = SZ: they commute', box: 'green' },
  ]),
  /* 13 conjugate transpose S† */ rows('B', [
    { cue: 0, items: [{ t: 'S =' }, { m: S, color: 'cyan' }] },
    { cue: 1, items: [{ t: '1. swap rows and columns', color: 'muted' }], size: 34 },
    { cue: 2, items: [{ t: 'S† =' }, { m: Sd, color: 'violet' }], note: '2. conjugate: i becomes −i' },
    { cue: 3, items: [{ t: 'S · S† =' }, { m: I2 }, { t: '= I' }], box: 'green' },
  ], 'strip', { size: 42, gap: 40 }),
  /* 14 undoing a sequence     */ rows('B', [
    { cue: 0, text: 'A† · A = I', note: 'for gates, the dagger undoes the gate' },
    { cue: 1, text: '(ABC)† = C† B† A†', box: 'green', size: 50 },
    { cue: 2, text: 'the order reverses', size: 36 },
  ]),
  /* 15 pause: reverse gates   */ rowsCheck([
    { cue: 1, text: 'X, then S:   S · X' },
    { cue: 2, text: '(S · X)† = X† · S†', box: 'violet' },
    { cue: 3, text: 'first S†, then X', box: 'green' },
  ]),
  /* 16 the unitary test       */ rows('B', [
    { cue: 0, text: 'U† · U = I', size: 64, box: 'cyan' },
    { cue: 1, text: 'U^(−1) = U†', note: 'its inverse is its dagger' },
    { cue: 2, text: 'orthonormal columns', size: 38, note: 'length 1 and mutually orthogonal' },
    { cue: 3, text: 'every physical change is unitary', size: 38, box: 'green' },
  ]),
  /* 17 pass or fail?          */ rows('E', [
    { cue: 0, items: [{ t: 'X† = X' }], size: 46 },
    { cue: 1, items: [{ t: 'X · X =' }, { m: X, color: 'cyan' }, { m: X, color: 'cyan' }, { t: '=' }, { m: I2, color: 'green' }, { t: '= I   ✓ unitary', color: 'green' }] },
    { cue: 1, items: [{ t: 'M†M =' }, { m: [['1', '0'], ['1', '1']], color: 'violet' }, { m: [['1', '1'], ['0', '1']], color: 'violet' }, { t: '=' }, { m: [['1', '1'], ['1', '2']], color: 'amber' }, { t: '≠ I', color: 'amber' }] },
    { cue: 2, text: 'M cannot act as a gate', box: 'amber' },
  ], 'stage', { size: 46, gap: 44 }),
  /* 18 pause: unitary columns */ rowsCheck([
    { cue: 1, items: [{ c: ['1', '1'], color: 'cyan' }, { t: '/√2' }, { t: '   and   ', color: 'muted' }, { c: ['1', '−1'], color: 'violet' }, { t: '/√2' }], note: 'the columns of H' },
    { cue: 2, text: 'lengths: (1 + 1)/2 = 1', size: 38 },
    { cue: 2, text: 'overlap: (1 − 1)/2 = 0', size: 38 },
    { cue: 3, text: 'H is unitary', box: 'green' },
  ]),
  /* 19 H on [0.6, 0.8]        */ {
    mode: 'E', layout: 'strip',
    stage: {
      kind: 'geometry',
      vmarks: [{ kind: 'unitCircle', stage: 0 }],
      arrows: [
        { label: '[0.6, 0.8]', x: 0.6, y: 0.8, color: 'real', stage: 0 },
        { label: '[0.99, −0.14]', x: 0.99, y: -0.141, color: 'vec', stage: 1 },
      ],
      cueOfStage: [0, 1],
      captions: [{ cue: 2, text: '0.98 + 0.02 = 1: same length' }],
    },
  },
  /* 20 why unitaries are safe */ nb('D'),
  /* 21 pause: information     */ check({ layout: 'notebook' }),
  /* 22 Hermitian matrix Z     */ rows('B', [
    { cue: 0, items: [{ t: 'Z =' }, { m: Z, color: 'cyan' }, { t: '= Z†' }] },
    { cue: 2, text: 'results: +1 or −1', box: 'violet' },
    { cue: 3, text: '|0⟩ : always +1', size: 40 },
    { cue: 3, text: '|1⟩ : always −1', size: 40 },
  ]),
  /* 23 what Hermitian gives   */ nb('B'),
  /* 24 pause: symmetry test   */ rowsCheck([
    { cue: 1, items: [{ t: 'S =' }, { m: S, color: 'cyan' }] },
    { cue: 2, items: [{ t: 'S† =' }, { m: Sd, color: 'violet' }] },
    { cue: 3, text: 'S† ≠ S: not Hermitian', box: 'amber' },
  ]),
  /* 25 Pauli matrix Y         */ rows('B', [
    { cue: 0, items: [{ t: 'Y =' }, { m: Y, color: 'violet' }] },
    { cue: 1, items: [{ t: 'Y† =' }, { m: Y, color: 'violet' }, { t: '= Y' }], note: 'Hermitian' },
    { cue: 2, items: [{ t: 'Y · Y =' }, { m: I2, color: 'green' }, { t: '= I' }], note: 'unitary' },
    { cue: 3, text: 'X and Z share both properties', size: 36, box: 'green' },
  ], 'strip', { size: 42, gap: 40 }),
  /* 26 two jobs for Pauli     */ { mode: 'A', layout: 'stage', stage: { kind: 'cards' } },
  /* 27 pause: Pauli basis     */ rowsCheck([
    { cue: 1, text: 'aI + bX + cY + dZ', size: 54, box: 'cyan', note: 'every 2 × 2 Hermitian matrix' },
    { cue: 2, text: 'a, b, c, d: real numbers', size: 38 },
  ]),
  /* 28 what we learned        */ { mode: 'G', layout: 'stage', stage: { kind: 'cards', kicker: 'What we learned', glyphs: ['M · v', 'B · A', 'A†', 'U†U = I', 'A = A†'], captions: ['Row × vector; columns show the action', 'A then B is the product B·A', 'Swap rows and columns, then conjugate', 'Unitary: keeps length', 'Hermitian: describes measurements'] } },
  /* 29 quick check            */ nb('F'),
  /* 30 next class / outro     */ { mode: 'G', layout: 'stage', stage: { kind: 'outro' } },
];

/** Scenes (0-based) whose notebook appears as a narrow strip at some point. */
export const narrowPages = (specs: MasterSceneSpec[]) =>
  new Set(specs.map((s, i) => ((s.layout ?? s.check?.after.layout) === 'strip' || s.check?.after.layout === 'strip' ? i : -1)).filter((i) => i >= 0));
