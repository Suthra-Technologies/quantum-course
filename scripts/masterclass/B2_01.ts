/**
 * B2_01 master-class plan: teaching mode, board layout and diagram per scene (1-based scene numbers).
 * Curriculum lock: B2_01 = Probability, Expectation & Variance.
 * Eliminates blank comparison boards (S02, S05, S13, S19, S29) and empty geometry axes.
 */
import type { MasterSceneSpec } from '../../src/remotion/masterclass/MasterClass';

const nb = (mode: MasterSceneSpec['mode']): MasterSceneSpec => ({ mode, layout: 'notebook' });
const check = (after: NonNullable<MasterSceneSpec['check']>['after']): MasterSceneSpec => ({ mode: 'F', check: { after } });

export const B2_01_SPECS: MasterSceneSpec[] = [
  /* 1 title                       */ { mode: 'A', layout: 'stage', stage: { kind: 'title' } },
  /* 2 warm-up mystery             */ { mode: 'A', layout: 'stage', stage: { kind: 'cards', kicker: 'Warm-Up: The Mystery from Module B1' } },
  /* 3 objectives                  */ { mode: 'A', layout: 'stage', stage: { kind: 'cards', kicker: 'By the End of This Class', glyphs: ['Ω', 'P(A∩B)', 'E[X]', 'Var(X)'] } },
  /* 4 map of possibilities        */ nb('B'),
  /* 5 two familiar sample spaces  */ { mode: 'A', layout: 'stage', stage: { kind: 'cards', kicker: 'Two Familiar Sample Spaces' } },
  /* 6 pause: event probabilities  */ check({ layout: 'notebook' }),
  /* 7 linked pair of qubits       */ { mode: 'D', layout: 'strip', stage: { kind: 'bars', title: 'Linked Pair Probabilities' } },
  /* 8 two rules for events        */ nb('B'),
  /* 9 pause: complementary        */ check({ layout: 'notebook' }),
  /* 10 all probabilities add to 1 */ nb('B'),
  /* 11 worked example             */ nb('E'),
  /* 12 pause: normalisation       */ check({ layout: 'notebook' }),
  /* 13 testing independence       */ { mode: 'A', layout: 'stage', stage: { kind: 'cards', kicker: 'Testing Independence: P(A and B) = P(A)·P(B)' } },
  /* 14 what independence means    */ nb('A'),
  /* 15 pause: classical vs q-link */ check({ layout: 'notebook' }),
  /* 16 conditional probability    */ nb('B'),
  /* 17 the linked pair            */ nb('D'),
  /* 18 pause: cond independence   */ check({ layout: 'notebook' }),
  /* 19 assigning numbers (RV)     */ { mode: 'A', layout: 'stage', stage: { kind: 'cards', kicker: 'Assigning Numbers: The Random Variable' } },
  /* 20 parity measurement         */ nb('D'),
  /* 21 pause: parity of 11        */ check({ layout: 'notebook' }),
  /* 22 repeated runs              */ nb('E'),
  /* 23 expectation value          */ nb('B'),
  /* 24 pause: expectation calc    */ check({ layout: 'notebook' }),
  /* 25 variance                   */ nb('B'),
  /* 26 worked example: spread     */ nb('E'),
  /* 27 pause: sample size scaling */ check({ layout: 'notebook' }),
  /* 28 linearity of expectation   */ nb('B'),
  /* 29 worked example: 0.5Z+0.2X  */ { mode: 'E', layout: 'stage', stage: { kind: 'cards', kicker: 'Worked Example: 0.5·Z + 0.2·X' } },
  /* 30 pause: non-commuting obs   */ check({ layout: 'notebook' }),
  /* 31 synthesis                  */ { mode: 'G', layout: 'stage', stage: { kind: 'cards', kicker: 'Synthesis: The Probability Toolkit', glyphs: ['∑ P = 1', 'P(A)·P(B)', 'E[X]', 'Var(X)'] } },
  /* 32 quick check                */ { mode: 'F', layout: 'notebook' },
  /* 33 outro                      */ { mode: 'G', layout: 'stage', stage: { kind: 'outro' } },
];

export const narrowPages = (specs: MasterSceneSpec[]) =>
  new Set(specs.map((s, i) => ((s.layout ?? s.check?.after.layout) === 'strip' || s.check?.after.layout === 'strip' ? i : -1)).filter((i) => i >= 0));
