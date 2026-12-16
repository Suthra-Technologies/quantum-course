/**
 * Master-class lecture: presenter on camera + teaching board (MasterClass composition). Free and local.
 *   STILLS=6:0.5,6:1 npx tsx scripts/render_masterclass.ts B1_02     → PNGs (scene:fraction of the scene)
 *   CLIP=1,6,7,21 npx tsx scripts/render_masterclass.ts B1_02        → sample MP4 of those scenes with voice
 *   npx tsx scripts/render_masterclass.ts B1_02                      → output/B1_02_masterclass.mp4 + .srt
 * Voice: tools/voice/woman/<class>_woman.wav + .cues.json (scripts/edge_voice.ts). Portrait: assets/brand/presenter_woman_card.jpg.
 */
import fs from 'fs';
import os from 'os';
import path from 'path';
import { spawnSync } from 'child_process';
import { bundle } from '@remotion/bundler';
import { renderMedia, renderStill, selectComposition } from '@remotion/renderer';
import ffmpegInstaller from '@ffmpeg-installer/ffmpeg';
import { voiceLevels } from '../src/utils/voiceLevels';
import { sceneNotes, SceneCue } from './notepad/sceneNotes';
import { B1_01_SPECS, narrowPages as narrowPages01 } from './masterclass/B1_01';
import { B1_02_SPECS, narrowPages as narrowPages02 } from './masterclass/B1_02';
import { B1_03_SPECS, narrowPages as narrowPages03 } from './masterclass/B1_03';
import { B1_04_SPECS, narrowPages as narrowPages04 } from './masterclass/B1_04';
import { B2_01_SPECS, narrowPages as narrowPages201 } from './masterclass/B2_01';
import { B3_03_SPECS, narrowPages as narrowPages303 } from './masterclass/B3_03';
import { B7_02_SPECS, narrowPages as narrowPages702 } from './masterclass/B7_02';
import { B8_03_SPECS, narrowPages as narrowPages803 } from './masterclass/B8_03';
import { B9_01_SPECS, narrowPages as narrowPages901 } from './masterclass/B9_01';
import { B9_03_SPECS, narrowPages as narrowPages903 } from './masterclass/B9_03';
import type { MasterSceneSpec } from '../src/remotion/masterclass/MasterClass';
import { classifyScene } from './pedagogical_classifier';

function inferPracticalStage(s: any, moduleId: string): NonNullable<MasterSceneSpec['stage']> {
  const t = String(s.type || s.kind || '').toLowerCase();
  const label = `${s.heading ?? ''} ${s.subheading ?? ''} ${s.section ?? ''} ${s.title ?? ''}`.toLowerCase();
  const hasGeo = Boolean((s.arrows && s.arrows.length > 0) || (s.vmarks && s.vmarks.length > 0));
  if (hasGeo) return { kind: 'geometry' };
  if (moduleId === 'B1') {
    if (label.includes('conjugat') || label.includes('circle') || label.includes('angle') || label.includes('rotat') || label.includes('argand') || label.includes('power')) {
      return { kind: 'geometry', xName: 'real', yName: 'imaginary' };
    }
    if (t === 'matrix' || label.includes('matrix')) return { kind: 'matrixDisplay' };
    return label.includes('equat') || label.includes('formul') || t === 'math_formula' ? { kind: 'mathFormula' } : { kind: 'cards' };
  }
  if (moduleId === 'B2') {
    if (label.includes('expect') || label.includes('mean') || label.includes('var')) return { kind: 'probabilityToolkit', variant: 'expectation' };
    if (label.includes('condit') || label.includes('sample') || label.includes('joint') || label.includes('indep')) return { kind: 'probabilityToolkit', variant: 'sample_space' };
    if (label.includes('parity') || label.includes('dist') || label.includes('prob')) return { kind: 'probability' };
    return { kind: 'bars' };
  }
  if (moduleId === 'B3') {
    if (label.includes('leakage') || label.includes('beyond the computational') || label.includes('energy') || label.includes('two-level') || label.includes('level')) {
      return {
        kind: 'levels',
        subtitle: 'Leakage beyond computational subspace (ΔE₁₂ < ΔE₀₁)',
        axisLabel: 'energy',
        hideTicks: true,
        groundLabel: 'computational {|0⟩, |1⟩}',
        states: [
          { ket: '|0⟩', energy: 0, cue: 0 },
          { ket: '|1⟩', energy: 1, cue: 0 },
          { ket: '|2⟩ (leakage)', energy: 1.72, cue: 1 },
        ],
        caption: 'Anharmonic gap ΔE₁₂ < ΔE₀₁ keeps drive pulses inside {|0⟩, |1⟩}',
      };
    }
    if (label.includes('stern') || label.includes('gerlach') || label.includes('incompat') || label.includes('sequence')) return { kind: 'sternGerlach' };
    if (label.includes('polari') || label.includes('bb84') || label.includes('eavesdrop')) return { kind: 'photonPolarization' };
    return { kind: 'bloch' };
  }
  if (moduleId === 'B4') {
    if (label.includes('doubl') || label.includes('2^n') || label.includes('dimension') || label.includes('amplitude') || label.includes('size')) return { kind: 'doubling' };
    if (label.includes('born') || label.includes('prob') || label.includes('normal')) return { kind: 'probability' };
    if (label.includes('measur') || label.includes('collaps')) return { kind: 'measurement' };
    return { kind: 'bloch' };
  }
  if (moduleId === 'B5') {
    if (label.includes('cnot') || label.includes('ancilla') || label.includes('revers') || label.includes('circuit')) return { kind: 'circuit' };
    return { kind: 'cards' };
  }
  if (moduleId === 'B6') {
    if (label.includes('hadamard') && (label.includes('amplitude') || label.includes('10') || label.includes('how many'))) return { kind: 'doubling' };
    if (label.includes('matrix') || label.includes('identit')) return { kind: 'matrixDisplay' };
    if (label.includes('circuit')) return { kind: 'circuit' };
    return { kind: 'bloch' };
  }
  if (moduleId === 'B7') {
    if (label.includes('bell') || label.includes('chsh') || label.includes('entangl')) return { kind: 'bellChsh', variant: 'chsh' };
    if (label.includes('prob') || label.includes('correlat')) return { kind: 'probability' };
    return { kind: 'circuit' };
  }
  if (moduleId === 'B8') {
    if (label.includes('matrix')) return { kind: 'matrixAction' };
    return { kind: 'circuit' };
  }
  if (moduleId === 'B9') {
    if (label.includes('adiabatic') || label.includes('spectral') || label.includes('interpolat')) return { kind: 'adiabaticGap', variant: 'adiabatic' };
    if (label.includes('interference')) return { kind: 'adiabaticGap', variant: 'interference' };
    return { kind: 'circuit' };
  }
  if (moduleId === 'B10' || moduleId === 'B11') {
    if (label.includes('code') || label.includes('aer') || label.includes('qiskit') || label.includes('protocol') || t === 'code_snippet') return { kind: 'codeCard' };
    if (label.includes('shot') || label.includes('hist') || label.includes('result') || label.includes('count')) return { kind: 'bars' };
    return { kind: 'circuit' };
  }
  if (moduleId === 'B12') {
    if (label.includes('513') || label.includes('binary') || label.includes('convert')) return { kind: 'mathFormula' };
    if (label.includes('circuit') || label.includes('oracle') || label.includes('deutsch') || label.includes('bernstein')) return { kind: 'circuit' };
    return { kind: 'bars' };
  }
  return { kind: 'cards' };
}

export function autoMasterSpecs(scenes: any[], moduleId = ''): MasterSceneSpec[] {
  return scenes.map((s, i) => {
    const t = String(s.type || s.kind || '').toLowerCase();
    const label = `${s.heading ?? ''} ${s.subheading ?? ''} ${s.section ?? ''}`.toLowerCase();
    const hasGeo = Boolean((s.arrows && s.arrows.length > 0) || (s.vmarks && s.vmarks.length > 0));
    if (t === 'title' || i === 0) return { mode: 'A', layout: 'stage', stage: { kind: 'title' } };
    if (t === 'outro' || i === scenes.length - 1) return { mode: 'G', layout: 'stage', stage: { kind: 'outro' } };
    if (t.includes('pause') || t.includes('check') || t.includes('question')) {
      return { mode: 'F', check: { after: { layout: 'stage', stage: inferPracticalStage(s, moduleId) } } };
    }
    if (moduleId === 'B2' && (label.includes('conditional') || label.includes('sample space'))) {
      return { mode: 'B', layout: 'strip', stage: { kind: 'probabilityToolkit', variant: 'sample_space' } };
    }
    if (moduleId === 'B2' && (label.includes('expectation') || label.includes('variance'))) {
      return { mode: 'B', layout: 'strip', stage: { kind: 'probabilityToolkit', variant: 'expectation' } };
    }
    if (moduleId === 'B3' && (label.includes('stern') || label.includes('gerlach'))) {
      return { mode: 'D', layout: 'stage', stage: { kind: 'sternGerlach' } };
    }
    if (moduleId === 'B3' && (label.includes('polari') || label.includes('bb84'))) {
      return { mode: 'D', layout: 'stage', stage: { kind: 'photonPolarization' } };
    }
    if (moduleId === 'B7' && (label.includes('bell') || label.includes('chsh')) && t === 'math_formula') {
      return { mode: 'D', layout: 'strip', stage: { kind: 'bellChsh', variant: 'chsh' } };
    }
    if (moduleId === 'B9' && (label.includes('adiabatic') || label.includes('spectral gap') || label.includes('interpolat'))) {
      return { mode: 'D', layout: 'strip', stage: { kind: 'adiabaticGap', variant: 'adiabatic' } };
    }
    if (moduleId === 'B9' && label.includes('interference') && !t.includes('card') && !t.includes('comparison')) {
      return { mode: 'D', layout: 'stage', stage: { kind: 'adiabaticGap', variant: 'interference' } };
    }
    if (t.includes('card') || t.includes('comparison') || t === 'recap') {
      return { mode: 'A', layout: 'stage', stage: { kind: 'cards' } };
    }
    if (moduleId === 'B3' && (label.includes('leakage') || label.includes('beyond the computational'))) {
      return { mode: 'D', layout: 'stage', stage: inferPracticalStage(s, moduleId) };
    }
    if (moduleId === 'B4' && (label.includes('doubl') || label.includes('2^n') || label.includes('dimension'))) {
      return { mode: 'D', layout: 'stage', stage: { kind: 'doubling' } };
    }
    if (t === 'circuit') return { mode: 'D', layout: 'stage', stage: { kind: 'circuit' } };
    if (t === 'bloch') return { mode: 'C', layout: 'stage', stage: { kind: 'bloch' } };
    if (t === 'code_snippet') return { mode: 'E', layout: 'stage', stage: { kind: 'codeCard' } };
    if (t === 'measurement') return { mode: 'D', layout: 'stage', stage: { kind: 'measurement' } };
    if (t === 'math_formula') return { mode: 'B', layout: 'stage', stage: { kind: 'mathFormula' } };
    if (t === 'matrix' && s.rows) return { mode: 'B', layout: 'stage', stage: { kind: 'matrixDisplay' } };
    if (t.includes('bar_chart')) return { mode: 'D', layout: 'stage', stage: { kind: 'bars' } };
    if (t.includes('prob')) {
      return { mode: 'D', layout: 'stage', stage: { kind: 'probability' } };
    }
    if (t.includes('double') || t.includes('space') || t.includes('qubit')) {
      return { mode: 'D', layout: 'stage', stage: { kind: 'doubling' } };
    }
    if (t.includes('column') || t.includes('matrix')) {
      return { mode: 'B', layout: 'strip', stage: { kind: 'columnOps' } };
    }
    if (hasGeo) return { mode: 'C', layout: 'stage', stage: { kind: 'geometry' } };
    // Keep pure derivations in notebook only when explicitly marked; otherwise default to practical stage
    if (t === 'derivation' || label.includes('derivat') || label.includes('proof')) {
      return { mode: 'B', layout: 'notebook' };
    }
    return { mode: 'A', layout: 'stage', stage: inferPracticalStage(s, moduleId) };
  });
}

/** Enforce <=20% notebook usage (>=80% practical/visual stage or strip) across any lesson spec list. */
export function enforcePracticalVisualPolicy(specs: MasterSceneSpec[], scenes: any[], moduleId: string): MasterSceneSpec[] {
  const maxNotebooks = Math.max(1, Math.floor(specs.length * 0.2));
  let keptNotebooks = 0;
  return specs.map((spec, i) => {
    const s = scenes[i] ?? {};
    if (spec.check?.after?.layout === 'notebook') {
      return {
        ...spec,
        check: { after: { layout: 'stage', stage: inferPracticalStage(s, moduleId) } },
      };
    }
    if (spec.layout === 'notebook') {
      const label = `${s.heading ?? ''} ${s.subheading ?? ''} ${s.section ?? ''}`.toLowerCase();
      const isEssentialDerivation =
        label.includes('multiplying') || label.includes('variance') || label.includes('identit') || label.includes('513') || label.includes('derivat');
      if (isEssentialDerivation && keptNotebooks < maxNotebooks) {
        keptNotebooks++;
        return spec;
      }
      return {
        ...spec,
        layout: 'stage',
        stage: spec.stage ?? inferPracticalStage(s, moduleId),
      };
    }
    return spec;
  });
}

/**
 * Data guard (2026-12-09): a stage is shown only when the scene carries the data that stage draws. Keyword-inferred
 * stages without data (empty probability chart, empty energy axis, placeholder a/b/c/d matrix, fixed illustrations)
 * fall back to the notebook page, which always writes the scene's own content. Stages from a hand plan are kept as
 * planned (the plan supplies their data); only stages added by the auto plan / visual policy are checked.
 */
const nonEmpty = (v: unknown) => Array.isArray(v) ? v.length > 0 : typeof v === 'string' ? v.trim().length > 0 : v != null;
export function stageHasSceneData(stage: MasterSceneSpec['stage'] | undefined, s: any): boolean {
  if (!stage) return true;
  switch (stage.kind) {
    case 'title': case 'outro': return true;
    // a step list alone reads better handwritten on the notebook page (as in the approved B5_02); cards need points or columns
    case 'cards': return ['leftPoints', 'rightPoints', 'points'].some((k) => nonEmpty(s[k]));
    case 'geometry': return nonEmpty(s.arrows) || nonEmpty(s.vmarks);
    case 'probability': return nonEmpty(s.bars);
    case 'bars': return nonEmpty(s.bars) || nonEmpty(s.outcomes);
    case 'circuit': return nonEmpty(s.gates); // only circuits from the lesson's own gate list (no hard-coded circuits)
    // 2026-12-14 (judge findings QJ-01…06): a drawing needs the scene's own data. A Bloch sphere needs the scene's
    // state angles (no state guessed from heading words); the fixed "leakage" energy diagram and the qubit-doubling
    // diagram appear only on scenes that are about those topics.
    case 'bloch': return s.thetaDeg != null || s.fromThetaDeg != null;
    case 'levels': {
      if (nonEmpty((stage as any).states) || nonEmpty(s.states)) return true;
      const lbl = `${s.heading ?? ''} ${s.subheading ?? ''}`.toLowerCase();
      return /leakage|computational subspace/.test(lbl);
    }
    case 'doubling': {
      const lbl = `${s.heading ?? ''} ${s.subheading ?? ''}`.toLowerCase();
      return /doubl|dimension|entries needed|basis states|description size|2\^n|2ⁿ|how many amplitudes|hadamards/.test(lbl);
    }
    case 'matrixDisplay': return nonEmpty(s.rows);
    case 'mathFormula': return ['formula', 'points', 'steps', 'explanation', 'answer'].some((k) => nonEmpty(s[k]));
    case 'codeCard': return nonEmpty(s.code);
    case 'measurement': return nonEmpty(s.outcomes);
    default: return false; // stages drawn from plan data or fixed illustrations: never inferred
  }
}
export function applyDataGuard(specs: MasterSceneSpec[], planned: MasterSceneSpec[] | null, scenes: any[], warn: (m: string) => void): MasterSceneSpec[] {
  return specs.map((spec, i) => {
    const s = scenes[i] ?? {};
    const p = planned?.[i];
    if (spec.check) {
      const st = spec.check.after?.stage;
      if (st && st !== p?.check?.after?.stage && !stageHasSceneData(st, s)) {
        warn(`scene ${i + 1}: check stage '${st.kind}' has no scene data -> notebook`);
        return { ...spec, check: { after: { layout: 'notebook' } } };
      }
      return spec;
    }
    if (spec.stage && spec.stage !== p?.stage && !stageHasSceneData(spec.stage, s)) {
      warn(`scene ${i + 1}: stage '${spec.stage.kind}' has no scene data -> notebook`);
      const { stage: _drop, ...rest } = spec;
      return { ...rest, layout: 'notebook' };
    }
    return spec;
  });
}

export function applyIntelligentNotepadPolicy(
  specs: MasterSceneSpec[],
  scenes: any[],
  moduleId: string,
  classId: string
): MasterSceneSpec[] {
  const safeVisualStage = (candidate: MasterSceneSpec['stage'] | undefined, s: any): MasterSceneSpec['stage'] => {
    if (candidate && stageHasSceneData(candidate, s)) return candidate;
    if (stageHasSceneData({ kind: 'cards' }, s)) return { kind: 'cards' };
    return { kind: 'mathFormula' };
  };
  return specs.map((spec, i) => {
    const s = scenes[i] ?? {};
    const cls = classifyScene(s, i, scenes.length, moduleId, classId);
    if (!cls.white_notepad_justified) {
      if (spec.check) {
        return { ...spec, check: { after: { layout: 'stage', stage: safeVisualStage(spec.check.after?.stage, s) } } };
      }
      if (spec.layout === 'notebook' || spec.layout === 'strip') {
        return { ...spec, layout: 'stage', stage: safeVisualStage(spec.stage, s) };
      }
      return spec;
    }
    if (spec.check) {
      const afterStage = spec.check.after?.stage;
      const hasRightStage = afterStage && stageHasSceneData(afterStage, s);
      return {
        ...spec,
        check: {
          after: {
            layout: cls.layout === 'strip' && !hasRightStage ? 'notebook' : cls.layout,
            ...(hasRightStage ? { stage: afterStage } : {}),
          },
        },
      };
    }
    const hasRightStage = spec.stage && stageHasSceneData(spec.stage, s);
    return {
      ...spec,
      layout: cls.layout === 'strip' && !hasRightStage ? 'notebook' : cls.layout,
    };
  });
}

// User's decision 2026-12-14: the notepad appears in every scene (2026-12-14 later: plain white paper, user decision).
// Text stages (comparison cards) become full notepad pages; stages that draw scene data (circuit, chart,
// Bloch sphere, code, formula, …) keep their drawing beside a narrow notepad ("strip").
// The opening title card and the closing next-class card stay as they are.
export function notepadEveryScene(specs: MasterSceneSpec[]): MasterSceneSpec[] {
  const KEEP = new Set(['title', 'outro']);
  return specs.map((spec) => {
    if (spec.check) {
      const after = spec.check.after;
      if (!after || after.layout === 'notebook' || after.layout === 'strip') return spec;
      const kind = after.stage?.kind;
      if (!kind || kind === 'cards') return { ...spec, check: { ...spec.check, after: { layout: 'notebook' } } };
      return { ...spec, check: { ...spec.check, after: { ...after, layout: 'strip' } } };
    }
    if (spec.layout !== 'stage') return spec;
    const kind = spec.stage?.kind;
    if (kind && KEEP.has(kind)) return spec;
    if (!kind || kind === 'cards') {
      const { stage: _drop, ...rest } = spec;
      return { ...rest, layout: 'notebook' };
    }
    return { ...spec, layout: 'strip' };
  });
}

export const narrowPagesAuto =(specs: MasterSceneSpec[]) =>
  new Set(specs.map((s, i) => ((s.layout ?? s.check?.after?.layout) === 'strip' || s.check?.after?.layout === 'strip' ? i : -1)).filter((i) => i >= 0));

const ff = (args: string[], cwd?: string) => {
  const r = spawnSync(ffmpegInstaller.path, ['-v', 'error', '-y', ...args], { encoding: 'utf8', cwd });
  if (r.status !== 0) throw new Error(`ffmpeg: ${r.stderr}`);
};
const srtTime = (s: number) => {
  const ms = Math.round(s * 1000);
  const p = (n: number, w = 2) => String(n).padStart(w, '0');
  return `${p(Math.floor(ms / 3600000))}:${p(Math.floor(ms / 60000) % 60)}:${p(Math.floor(ms / 1000) % 60)},${p(ms % 1000, 3)}`;
};

async function main() {
  const classId = process.argv[2] ?? 'B1_02';
  const storyboard = path.resolve('lectures_workspace/notepad', `${classId}_scenes.json`);
  const epFile = fs.existsSync(storyboard) ? storyboard : path.resolve('lectures_workspace/episodes', `${classId}_episode.json`);
  if (!fs.existsSync(epFile)) throw new Error(`Neither storyboard nor episode file found for ${classId}`);
  const ep = JSON.parse(fs.readFileSync(epFile, 'utf8'));

  const rawSpecs =
    classId === 'B1_01' ? B1_01_SPECS
    : classId === 'B1_02' ? B1_02_SPECS
    : classId === 'B1_03' ? B1_03_SPECS
    : classId === 'B1_04' ? B1_04_SPECS
    : classId === 'B2_01' ? B2_01_SPECS
    : classId === 'B3_03' ? B3_03_SPECS
    : classId === 'B7_02' ? B7_02_SPECS
    : classId === 'B8_03' ? B8_03_SPECS
    : classId === 'B9_01' ? B9_01_SPECS
    : classId === 'B9_03' ? B9_03_SPECS
    : autoMasterSpecs(ep.scenes, classId.split('_')[0]);
  const handPlan = /^(B1_0[1-4]|B2_01|B3_03|B7_02|B8_03|B9_01|B9_03)$/.test(classId);
  const guarded = applyDataGuard(enforcePracticalVisualPolicy(rawSpecs, ep.scenes, classId.split('_')[0]), handPlan ? rawSpecs : null, ep.scenes, (m) => console.warn(m));
  const specs =
    process.env.NOTEPAD_EVERY_SCENE === '1'
      ? notepadEveryScene(guarded)
      : applyIntelligentNotepadPolicy(guarded, ep.scenes, classId.split('_')[0], classId);
  if (process.env.PLAN_ONLY === '1') {
    // dry run: one line per scene with the final layout/stage, then exit (no render)
    specs.forEach((sp, i) => console.log(`${classId}	${i + 1}	${ep.scenes[i]?.type}	${sp.check ? 'check->' + (sp.check.after?.layout ?? 'stage') + ':' + (sp.check.after?.stage?.kind ?? '') : (sp.layout ?? 'stage') + ':' + (sp.stage?.kind ?? '')}`));
    return;
  }
  const audio = path.resolve('tools/voice/woman', `${classId}_woman.wav`);
  const cues: SceneCue[] = JSON.parse(fs.readFileSync(audio.replace(/\.wav$/, '.cues.json'), 'utf8'));
  const sent = JSON.parse(fs.readFileSync(path.resolve('tools/voice/ceo', `${classId}_sentences.json`), 'utf8'));
  cues.forEach((c, i) => (c.pause = sent[i]?.pause));

  // sync guard: when scene.cues exists, check alignment with voice sentences
  const epSentences = ep.scenes.flatMap((s: any, i: number) => (s.cues ?? []).map((c: any) => `${i}|${c.text.trim()}`));
  const voSentences = cues.map((c) => `${c.scene}|${c.text.trim()}`);
  if (epSentences.length > 0 && (epSentences.length !== voSentences.length || epSentences.some((s: string, i: number) => s !== voSentences[i]))) {
    console.warn(`voice/episode sentence alignment note for ${classId}`);
  }
  if (specs.length !== ep.scenes.length) throw new Error(`plan has ${specs.length} scenes, episode ${ep.scenes.length}`);

  const narrowPages = narrowPagesAuto(specs);
  const notes = sceneNotes(ep.scenes, cues, { narrowPages, warn: (m) => console.warn(m) });
  const photoFile = path.resolve('assets/brand/presenter_woman_card.jpg');
  const altFile = path.resolve('assets/brand/ava29.jpg');
  const actualPhoto = fs.existsSync(photoFile) ? photoFile : altFile;
  const photo = fs.existsSync(actualPhoto) ? `data:image/jpeg;base64,${fs.readFileSync(actualPhoto).toString('base64')}` : '';
  const fps = 30;
  const durationInSeconds = cues[cues.length - 1].end + 2;
  // Full-screen title/outro presenter uses the older face A; keep it off so face E1 stays in the circle throughout.
  const fullStagePresenter = process.env.PRESENTER_FULL_STAGE === '1';
  const inputProps = { scenes: ep.scenes, cues, specs, notes, voiceLevels: voiceLevels(audio, fps), photo, durationInSeconds, fullStagePresenter };
  const serveUrl = await bundle({ entryPoint: path.resolve('src/remotion/index.ts') });
  const composition = await selectComposition({ serveUrl, id: 'MasterClass', inputProps });
  const total = composition.durationInFrames;
  const sceneSpan = (n: number): [number, number] => {
    const first = cues.find((c) => c.scene === n - 1)!;
    const next = cues.find((c) => c.scene > n - 1);
    return [n === 1 ? 0 : Math.round(first.start * fps) - 8, next ? Math.round(next.start * fps) - 9 : total - 1];
  };
  const dir = path.resolve('output/masterclass_review');
  fs.mkdirSync(dir, { recursive: true });

  if (process.env.STILLS) {
    const picks = process.env.STILLS === 'all' ? ep.scenes.map((_: unknown, i: number) => `${i + 1}:0.97`) : process.env.STILLS.split(',');
    for (const p of picks) {
      const [n, f] = p.split(':').map(Number);
      const [a, b] = sceneSpan(n);
      const frame = Math.round(a + (b - a) * (f ?? 0.97));
      const out = path.join(dir, `${classId}_scene${String(n).padStart(2, '0')}_${Math.round((f ?? 0.97) * 100)}.png`);
      await renderStill({ composition, serveUrl, inputProps, frame, output: out });
      console.log(out);
    }
    return;
  }

  if (process.env.CLIP) {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'mc_clip_'));
    const parts: string[] = [];
    for (const n of process.env.CLIP.split(',').map(Number)) {
      const [a, b] = sceneSpan(n);
      const v = path.join(tmp, `s${n}_v.mp4`), part = path.join(tmp, `s${n}.mp4`);
      await renderMedia({ composition, serveUrl, codec: 'h264', inputProps, outputLocation: v, frameRange: [a, b], concurrency: 6, crf: 18 });
      ff(['-i', v, '-ss', (a / fps).toFixed(3), '-t', ((b - a + 1) / fps).toFixed(3), '-i', audio, '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-shortest', part]);
      parts.push(path.basename(part));
      console.log(`scene ${n}: frames ${a}-${b}`);
    }
    fs.writeFileSync(path.join(tmp, 'list.txt'), parts.map((p) => `file '${p}'`).join('\n'));
    const out = path.join(dir, `${classId}_masterclass_sample.mp4`);
    ff(['-f', 'concat', '-safe', '0', '-i', 'list.txt', '-c:v', 'libx264', '-crf', '18', '-preset', 'medium', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', out], tmp);
    console.log(out);
    return;
  }

  const outTag = process.env.OUT_TAG ? `_${process.env.OUT_TAG}` : '_masterclass';
  const outDir = process.env.OUT_DIR ? path.resolve(process.env.OUT_DIR) : path.resolve('output');
  fs.mkdirSync(outDir, { recursive: true });
  const out = path.join(outDir, `${classId}${outTag}.mp4`);
  const silent = out.replace(/\.mp4$/, '_silent.mp4');
  let last = -1;
  await renderMedia({
    composition, serveUrl, codec: 'h264', inputProps, outputLocation: silent, concurrency: Number(process.env.RENDER_CONCURRENCY) || 6, crf: 19,
    onProgress: ({ progress }) => {
      const pct = Math.floor(progress * 10) * 10;
      if (pct !== last) console.log(`render ${pct}%`), (last = pct);
    },
  });
  const presenterVid = path.resolve('output/lipsync_work/E1', `${classId}_presenter.mp4`);
  if (fs.existsSync(presenterVid) && process.env.SKIP_PRESENTER_OVERLAY !== '1') {
    // with the full-screen intro/outro off, the presenter circle is on screen for the whole video
    const tLecStart = fullStagePresenter ? (cues.find((c) => c.scene >= 1)?.start ?? 8).toFixed(3) : '0';
    const tOutroStart = fullStagePresenter ? (cues.find((c) => c.scene >= ep.scenes.length - 1)?.start ?? (durationInSeconds - 20)).toFixed(3) : String(durationInSeconds + 10);
    const filter = `[1:v]scale=420:420,format=yuva420p,geq=lum='p(X,Y)':a='if(lte((X-210)*(X-210)+(Y-210)*(Y-210),206*206),255,0)'[pres];[0:v][pres]overlay=94:148:enable='between(t,${tLecStart},${tOutroStart})'[vout]`;
    ff(['-i', silent, '-i', presenterVid, '-i', audio, '-filter_complex', filter, '-map', '[vout]', '-map', '2:a', '-c:v', 'libx264', '-crf', '18', '-preset', 'medium', '-pix_fmt', 'yuv420p', '-af', 'loudnorm=I=-16:TP=-1.5:LRA=11', '-ar', '48000', '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', out]);
  } else {
    ff(['-i', silent, '-i', audio, '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-af', 'loudnorm=I=-16:TP=-1.5:LRA=11', '-ar', '48000', '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', out]);
  }
  fs.unlinkSync(silent);
  if (!process.env.OUT_TAG && !process.env.OUT_DIR) {
    const master = path.resolve('output', `${classId}_master_lecture.mp4`);
    fs.copyFileSync(out, master);
    console.log('Updated master lecture:', master);
  }
  // captions as a switchable subtitle track (never burned over the picture)
  fs.writeFileSync(out.replace(/\.mp4$/, '.srt'), cues.map((c, i) => `${i + 1}\n${srtTime(c.start)} --> ${srtTime(c.end)}\n${c.text}\n`).join('\n'));
  console.log('Saved:', out);
}
main().catch((e) => { console.error(e); process.exit(1); });
