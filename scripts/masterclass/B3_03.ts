/**
 * B3_03 master-class plan (1-based scene numbers in the comments).
 * Curriculum lock: B3_03 = Measurement, Uncertainty & Two-Level Systems (B3 = "Quantum Physics for Computing").
 * Design audit 2026-12-02: replaces the automatic fallback, which left 7 blank boards and 19 empty axes.
 * S21 Stern–Gerlach sequence: axes z → x → z and the outcome text come from the scene itself
 * (subheading "Measure spin along z, then x, then z"; steps). Nothing else about the apparatus is drawn.
 */
import type { MasterSceneSpec } from '../../src/remotion/masterclass/MasterClass';

const nb = (mode: MasterSceneSpec['mode']): MasterSceneSpec => ({ mode, layout: 'notebook' });
const check = (): MasterSceneSpec => ({ mode: 'F', check: { after: { layout: 'notebook' } } });
const cards = (mode: MasterSceneSpec['mode'] = 'A'): MasterSceneSpec => ({ mode, layout: 'stage', stage: { kind: 'cards' } });

export const B3_03_SPECS: MasterSceneSpec[] = [
  /* 1 title                          */ { mode: 'A', layout: 'stage', stage: { kind: 'title' } },
  /* 2 two kinds of measurement       */ cards('A'),
  /* 3 objectives                     */ nb('A'),
  /* 4 measuring |+> in Z basis       */ { mode: 'D', layout: 'strip', stage: { kind: 'measurement' } },
  /* 5 collapse saved for the end     */ nb('B'),
  /* 6 pause: same basis twice        */ check(),
  /* 7 compatible vs incompatible     */ cards('A'),
  /* 8 X and Z are incompatible       */ nb('B'),
  /* 9 pause: definite X and Z?       */ check(),
  /* 10 uncertainty relation          */ { mode: 'B', layout: 'strip', stage: { kind: 'mathFormula' } },
  /* 11 measurement sequence on |0>   */ nb('E'),
  /* 12 pause: bounds                 */ check(),
  /* 13 catching an eavesdropper      */ nb('D'),
  /* 14 with and without Eve          */ cards('D'),
  /* 15 pause: 25% error rate         */ check(),
  /* 16 two natural two-level systems */ cards('A'),
  /* 17 superpositions in real objects*/ nb('A'),
  /* 18 pause: DiVincenzo             */ check(),
  /* 19 spin along two axes           */ cards('A'),
  /* 20 Stern–Gerlach (1922)          */ nb('B'),
  /* 21 pause: z, then x, then z      */ {
    mode: 'F',
    check: {
      after: {
        layout: 'stage',
        stage: { kind: 'sgChain', axes: ['z', 'x', 'z'], cues: [1, 2, 3], subtitle: 'Measure spin along z, then x, then z' },
      },
    },
  },
  /* 22 two polarisation bases        */ cards('A'),
  /* 23 strengths and weaknesses      */ nb('A'),
  /* 24 pause: networking qubit       */ check(),
  /* 25 engineered two-level systems  */ nb('A'),
  /* 26 design goals vs hidden risk   */ cards('D'),
  /* 27 pause: leakage                */ check(),
  /* 28 what we learned               */ nb('G'),
  /* 29 quick check                   */ { mode: 'F', layout: 'strip', stage: { kind: 'mathFormula' } },
  /* 30 outro                         */ { mode: 'G', layout: 'stage', stage: { kind: 'outro' } },
];

export const narrowPages = (specs: MasterSceneSpec[]) =>
  new Set(
    specs
      .map((s, i) => ((s.layout ?? s.check?.after.layout) === 'strip' ? i : -1))
      .filter((i) => i >= 0)
  );
