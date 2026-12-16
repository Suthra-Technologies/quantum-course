import type { MasterSceneSpec } from '../../src/remotion/masterclass/MasterClass';

export const B7_02_SPECS: MasterSceneSpec[] = [
  { mode: 'A', layout: 'stage', stage: { kind: 'title' } }, // 00 title
  { mode: 'A', layout: 'stage', stage: { kind: 'cards' } }, // 01 comparison: Two Kinds of Correlation
  { mode: 'B', layout: 'notebook' }, // 02 equation_build
  { mode: 'C', layout: 'strip', stage: { kind: 'bellChsh', variant: 'bell_states' } }, // 03 The Four Bell States
  { mode: 'B', layout: 'notebook' }, // 04 equation_build
  { mode: 'F', check: { after: { layout: 'notebook' } } }, // 05 pause_question
  { mode: 'D', layout: 'strip', stage: { kind: 'circuit' } }, // 06 circuit: Making |Φ⁻⟩ from |10⟩
  { mode: 'A', layout: 'stage', stage: { kind: 'cards' } }, // 07 comparison: Same Circuit, Four Inputs
  { mode: 'F', check: { after: { layout: 'notebook' } } }, // 08 pause_question
  { mode: 'E', layout: 'strip', stage: { kind: 'codeCard' } }, // 09 code_snippet: Bell State in NumPy
  { mode: 'D', layout: 'stage', stage: { kind: 'bars' } }, // 10 bar_chart: Ideal Bell-State Counts
  { mode: 'F', check: { after: { layout: 'notebook' } } }, // 11 pause_question
  { mode: 'B', layout: 'strip', stage: { kind: 'mathFormula' } }, // 12 math_formula: Correlations of |Φ⁺⟩
  { mode: 'A', layout: 'stage', stage: { kind: 'cards' } }, // 13 comparison: Where Classical Coins Fail
  { mode: 'F', check: { after: { layout: 'notebook' } } }, // 14 pause_question
  { mode: 'D', layout: 'strip', stage: { kind: 'circuit' } }, // 15 circuit: The Bell Measurement
  { mode: 'B', layout: 'notebook' }, // 16 equation_build
  { mode: 'F', check: { after: { layout: 'notebook' } } }, // 17 pause_question
  { mode: 'A', layout: 'stage', stage: { kind: 'cards' } }, // 18 comparison: The Classical Picture
  { mode: 'B', layout: 'notebook' }, // 19 equation_build
  { mode: 'F', check: { after: { layout: 'notebook' } } }, // 20 pause_question
  // 21 CHSH Quantity: the scene only defines S. The `bellChsh/chsh` panel showed both bounds and "certifies genuine
  // quantum entanglement" here, before the narration reaches them (scene 25) and beyond what the source says
  // (design audit 2026-12-02), so the scene shows its own formula and points.
  { mode: 'B', layout: 'strip', stage: { kind: 'mathFormula' } },
  { mode: 'B', layout: 'notebook' }, // 22 equation_build
  { mode: 'F', check: { after: { layout: 'notebook' } } }, // 23 pause_question
  // 24 bar_chart: How Large Can S Be? (bars 2 and 2.83 from the scene; the line marks the bound the narration states)
  { mode: 'D', layout: 'stage', stage: { kind: 'bars', refLine: { value: 2, label: 'local limit |S| ≤ 2', cue: 0 } } },
  { mode: 'B', layout: 'notebook' }, // 25 equation_build
  { mode: 'F', check: { after: { layout: 'notebook' } } }, // 26 pause_question
  { mode: 'D', layout: 'strip', stage: { kind: 'circuit' } }, // 27 circuit: One of the Four CHSH Circuits
  { mode: 'B', layout: 'notebook' }, // 28 equation_build
  { mode: 'F', check: { after: { layout: 'notebook' } } }, // 29 pause_question
  { mode: 'B', layout: 'notebook' }, // 30 equation_build
  { mode: 'E', layout: 'strip', stage: { kind: 'mathFormula' } }, // 31 math_formula: Quick Check
  { mode: 'G', layout: 'stage', stage: { kind: 'outro' } }, // 32 outro
];

export const narrowPages = (specs: MasterSceneSpec[]) =>
  new Set(
    specs
      .map((s, i) => ((s.layout ?? s.check?.after?.layout) === 'strip' ? i : -1))
      .filter((i) => i >= 0)
  );
