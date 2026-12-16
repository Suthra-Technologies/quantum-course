/**
 * B9_03 master-class plan (1-based scene numbers in the comments).
 * Curriculum lock: B9_03 = Adiabatic Computing, Parallelism & Interference.
 * Design audit 2026-12-02: replaces the automatic fallback, which left 7 blank boards and 20 empty axes.
 * Every number on a diagram is copied from the scene's own data (lectures_workspace/notepad/B9_03_scenes.json):
 *   S10 energies: |00⟩ +1, |01⟩ −1, |10⟩ −1, |11⟩ +1 (rightPoints "+1", "−1: lowest", "−1: lowest", "+1").
 *   S17 gap picture is schematic (the source gives no gap values) and is labelled so on screen.
 */
import type { MasterSceneSpec } from '../../src/remotion/masterclass/MasterClass';

const nb = (mode: MasterSceneSpec['mode']): MasterSceneSpec => ({ mode, layout: 'notebook' });
const check = (): MasterSceneSpec => ({ mode: 'F', check: { after: { layout: 'notebook' } } });
const formula = (mode: MasterSceneSpec['mode'] = 'B'): MasterSceneSpec => ({ mode, layout: 'strip', stage: { kind: 'mathFormula' } });
const cards = (mode: MasterSceneSpec['mode'] = 'A'): MasterSceneSpec => ({ mode, layout: 'stage', stage: { kind: 'cards' } });

export const B9_03_SPECS: MasterSceneSpec[] = [
  /* 1 title                          */ { mode: 'A', layout: 'stage', stage: { kind: 'title' } },
  /* 2 two models of QC               */ cards('A'),
  /* 3 objectives                     */ nb('A'),
  /* 4 from costs to energies         */ nb('B'),
  /* 5 two ways to think              */ cards('A'),
  /* 6 pause: translate               */ check(),
  /* 7 Ising Hamiltonian              */ formula('B'),
  /* 8 reading the sign of J          */ cards('B'),
  /* 9 pause: connect                 */ check(),
  /* 10 energies of H = Z1Z2          */ {
    mode: 'E',
    layout: 'stage',
    stage: {
      kind: 'levels',
      subtitle: 'Energy z₁z₂ of each state',
      axisLabel: 'energy',
      groundLabel: 'lowest energy',
      groundCue: 1,
      states: [
        { ket: '|00⟩', energy: 1, cue: 0 },
        { ket: '|01⟩', energy: -1, cue: 1 },
        { ket: '|10⟩', energy: -1, cue: 2 },
        { ket: '|11⟩', energy: 1, cue: 3 },
      ],
    },
  },
  /* 11 what the ground states mean   */ nb('B'),
  /* 12 pause: predict (−Z1Z2)        */ check(),
  /* 13 interpolating slowly          */ formula('B'),
  /* 14 the adiabatic run             */ nb('D'),
  /* 15 pause: too fast               */ check(),
  /* 16 how slow is slow enough       */ formula('B'),
  /* 17 gap and run time              */ { mode: 'D', layout: 'stage', stage: { kind: 'gapPair' } },
  /* 18 pause: gap halves             */ check(),
  /* 19 quantum parallelism           */ formula('B'),
  /* 20 worked example                */ nb('E'),
  /* 21 pause: all four answers?      */ check(),
  /* 22 measuring directly            */ { mode: 'D', layout: 'strip', stage: { kind: 'measurement' } },
  /* 23 why parallelism alone fails   */ nb('B'),
  /* 24 pause: million passwords      */ check(),
  /* 25 asking the right question     */ cards('A'),
  /* 26 global properties             */ nb('D'),
  /* 27 pause: after the oracle       */ check(),
  /* 28 algorithm = interference      */ nb('B'),
  /* 29 the myth and the model        */ cards('A'),
  /* 30 pause: evaluate               */ check(),
  /* 31 what we learned               */ nb('G'),
  /* 32 quick check                   */ formula('F'),
  /* 33 outro                         */ { mode: 'G', layout: 'stage', stage: { kind: 'outro' } },
];

export const narrowPages = (specs: MasterSceneSpec[]) =>
  new Set(specs.map((s, i) => ((s.layout ?? s.check?.after.layout) === 'strip' ? i : -1)).filter((i) => i >= 0));
