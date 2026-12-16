import type { MasterSceneSpec } from '../../src/remotion/masterclass/MasterClass';

export const B8_03_SPECS: MasterSceneSpec[] = [
  { mode: 'A', layout: 'stage', stage: { kind: 'title' } }, // 00 title
  { mode: 'A', layout: 'stage', stage: { kind: 'cards' } }, // 01 comparison: Two Ideas for Today
  { mode: 'B', layout: 'notebook' }, // 02 equation_build
  { mode: 'A', layout: 'stage', stage: { kind: 'cards' } }, // 03 comparison: Toffoli Truth Table (the lesson's own four inputs/outputs; was a hard-coded generic table)
  { mode: 'B', layout: 'notebook' }, // 04 equation_build
  { mode: 'F', check: { after: { layout: 'notebook' } } }, // 05 pause_question
  { mode: 'B', layout: 'strip', stage: { kind: 'mathFormula' } }, // 06 math_formula: A Reversible AND
  { mode: 'B', layout: 'notebook' }, // 07 equation_build
  { mode: 'F', check: { after: { layout: 'notebook' } } }, // 08 pause_question
  { mode: 'D', layout: 'stage', stage: { kind: 'bars' } }, // 09 bar_chart: Inside One Toffoli
  { mode: 'B', layout: 'notebook' }, // 10 equation_build
  { mode: 'F', check: { after: { layout: 'notebook' } } }, // 11 pause_question
  { mode: 'B', layout: 'notebook' }, // 12 equation_build
  { mode: 'A', layout: 'stage', stage: { kind: 'cards' } }, // 13 comparison: Decomposing Multi-Controlled Gates
  { mode: 'F', check: { after: { layout: 'notebook' } } }, // 14 pause_question
  { mode: 'B', layout: 'strip', stage: { kind: 'mathFormula' } }, // 15 math_formula: Eigenstates
  { mode: 'B', layout: 'notebook' }, // 16 equation_build
  { mode: 'F', check: { after: { layout: 'notebook' } } }, // 17 pause_question
  { mode: 'B', layout: 'strip', stage: { kind: 'mathFormula' } }, // 18 math_formula: Where the Phase Goes (scene's own formula and points; was hard-coded)
  { mode: 'B', layout: 'notebook' }, // 19 equation_build
  { mode: 'F', check: { after: { layout: 'notebook' } } }, // 20 pause_question
  { mode: 'D', layout: 'strip', stage: { kind: 'circuit' } }, // 21 circuit: CNOT with Target |−⟩
  { mode: 'B', layout: 'notebook' }, // 22 equation_build
  { mode: 'F', check: { after: { layout: 'notebook' } } }, // 23 pause_question
  { mode: 'A', layout: 'stage', stage: { kind: 'cards' } }, // 24 comparison: Reading a Phase with H
  { mode: 'D', layout: 'strip', stage: { kind: 'measurement' } }, // 25 measurement: Measuring the Control
  { mode: 'F', check: { after: { layout: 'notebook' } } }, // 26 pause_question
  { mode: 'B', layout: 'notebook' }, // 27 equation_build
  { mode: 'A', layout: 'stage', stage: { kind: 'cards' } }, // 28 comparison: Two Ways to Read the Answer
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
