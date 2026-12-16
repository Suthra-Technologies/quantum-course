import type { MasterSceneSpec } from '../../src/remotion/masterclass/MasterClass';

export const B9_01_SPECS: MasterSceneSpec[] = [
  { mode: 'A', layout: 'stage', stage: { kind: 'title' } }, // 00 title
  { mode: 'A', layout: 'stage', stage: { kind: 'cards' } }, // 01 comparison: Two Questions for Today
  { mode: 'B', layout: 'notebook' }, // 02 equation_build
  { mode: 'D', layout: 'strip', stage: { kind: 'circuit' } }, // 03 circuit: Reading a Circuit
  { mode: 'B', layout: 'notebook' }, // 04 equation_build
  { mode: 'F', check: { after: { layout: 'notebook' } } }, // 05 pause_question
  { mode: 'D', layout: 'strip', stage: { kind: 'circuit' } }, // 06 circuit: Controlled Gates on a Diagram
  { mode: 'A', layout: 'stage', stage: { kind: 'cards' } }, // 07 comparison: Symbol Dictionary
  { mode: 'F', check: { after: { layout: 'notebook' } } }, // 08 pause_question
  { mode: 'D', layout: 'strip', stage: { kind: 'circuit' } }, // 09 circuit: Measurement on a Diagram
  { mode: 'B', layout: 'notebook' }, // 10 equation_build
  { mode: 'F', check: { after: { layout: 'notebook' } } }, // 11 pause_question
  { mode: 'B', layout: 'strip', stage: { kind: 'mathFormula' } }, // 12 math_formula: Bell Circuit as One Matrix
  { mode: 'B', layout: 'notebook' }, // 13 equation_build
  { mode: 'F', check: { after: { layout: 'notebook' } } }, // 14 pause_question
  { mode: 'E', layout: 'strip', stage: { kind: 'codeCard' } }, // 15 code_snippet: Circuit as Matrix in NumPy
  { mode: 'B', layout: 'notebook' }, // 16 equation_build
  { mode: 'F', check: { after: { layout: 'notebook' } } }, // 17 pause_question
  { mode: 'B', layout: 'strip', stage: { kind: 'mathFormula' } }, // 18 math_formula: Universality
  { mode: 'B', layout: 'notebook' }, // 19 equation_build
  { mode: 'F', check: { after: { layout: 'notebook' } } }, // 20 pause_question
  { mode: 'A', layout: 'stage', stage: { kind: 'cards' } }, // 21 comparison: Clifford vs Clifford + T (scene's own columns; was hard-coded text not in the lesson)
  { mode: 'B', layout: 'notebook' }, // 22 equation_build
  { mode: 'F', check: { after: { layout: 'notebook' } } }, // 23 pause_question
  { mode: 'A', layout: 'stage', stage: { kind: 'cards' } }, // 24 comparison: Stabilizer Simulator
  { mode: 'B', layout: 'notebook' }, // 25 equation_build
  { mode: 'F', check: { after: { layout: 'notebook' } } }, // 26 pause_question
  { mode: 'B', layout: 'strip', stage: { kind: 'mathFormula' } }, // 27 math_formula: Cost of Approximating Rotation
  { mode: 'D', layout: 'stage', stage: { kind: 'bars' } }, // 28 bar_chart: T Gates for One Rz(θ)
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
