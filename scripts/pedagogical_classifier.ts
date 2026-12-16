/**
 * Automatic Pedagogical Scene Classifier for Quantum Nova (Rules A-F).
 * Discovers all 38 classes in lectures_workspace/notepad/*_scenes.json,
 * classifies every scene by complexity, teaching mode, visual assets, and white-notepad justification,
 * and writes machine-readable JSON to output/qa_2026-12-15/classifications/all_38_classifications.json.
 *
 * Run standalone: npx tsx scripts/pedagogical_classifier.ts
 */
import fs from 'fs';
import path from 'path';
import { pathToFileURL } from 'url';

export type Complexity = 'SIMPLE' | 'INTERMEDIATE' | 'COMPLEX';

export type TeachingMode =
  | 'CONCEPT_EXPLANATION'
  | 'REAL_WORLD_EXAMPLE'
  | 'VISUAL_COMPARISON'
  | 'CONCEPT_ANIMATION'
  | 'SCIENTIFIC_DIAGRAM'
  | 'EXPERIMENTAL_DEMONSTRATION'
  | 'QUANTUM_CIRCUIT_EXECUTION'
  | 'BLOCH_SPHERE_VISUALIZATION'
  | 'STATISTICAL_SIMULATION'
  | 'CODE_EDITOR_LAB'
  | 'WORKED_EXAMPLE'
  | 'WHITE_NOTEPAD_DERIVATION'
  | 'VISUAL_KNOWLEDGE_CHECK'
  | 'COMPLEX_QUIZ_SOLUTION'
  | 'CONCEPT_RECAP';

export interface SceneClassification {
  module_id: string;
  class_id: string;
  scene_id: string;
  scene_index: number;
  heading: string;
  learning_objective: string;
  complexity: Complexity;
  math_reasoning_required: boolean;
  practical_demo_required: boolean;
  teaching_mode: TeachingMode;
  layout: 'stage' | 'strip' | 'notebook';
  white_notepad_justified: boolean;
  white_notepad_justification: string | null;
  required_visual_assets: string[];
  scientific_verification_required: boolean;
  claude_review_status: 'PENDING' | 'APPROVED' | 'CHALLENGED';
}

const nonEmpty = (v: unknown) =>
  Array.isArray(v) ? v.length > 0 : typeof v === 'string' ? v.trim().length > 0 : v != null;

const MULTI_STEP_MATH_RE =
  /derivat|proof|normaliz|tensor product|matrix multi|commutat|anticommut|bell state|chsh|teleportation.{0,25}(state|math|calc)|phase kickback|gaussian|modulo\s*2|mod\s*2|solve for|solving for|conditional prob|bayes|expectation|variance|eigen|inner product|born rule.{0,20}step|algebra|polar form|euler|before correcting|shared resource|bell measurement|two-to-one/i;

const WORKED_CALC_RE =
  /(\d+\s*[²³^]\s*\+|\[\s*3\s*,\s*4\s*\]|0\.6\|0⟩|m0\s*=\s*1|y\s*=\s*001|y\s*=\s*011|f\(x\)\s*=\s*f\(x|x\s*⊕\s*s|make\s*\[\s*3\s*,\s*4\s*\]\s*valid)/i;

const HISTORY_OR_OVERVIEW_RE =
  /historically|why .* matters|two skills for today|what each part does|name the skills|pause and connect|pause and identify|could alice keep a copy/i;

const CODE_RE = /\b(qiskit|openqasm|qasm|python|numpy|aer|quantumcircuit|import |def |qc\.|bit\[|qubit\[)\b/i;

const ROUTINE_RE =
  /by the end of this class|learning objective|what you already know|what we learned|recap|summary|next class|checklist|prerequisite|agenda|roadmap/i;

export function classifyScene(
  s: any,
  sceneIndex: number,
  totalScenes: number,
  moduleId: string,
  classId: string
): SceneClassification {
  const t = String(s.type || s.kind || '').toLowerCase();
  const heading = String(s.heading ?? s.title ?? s.headline ?? `Scene ${sceneIndex + 1}`);
  const sub = String(s.subheading ?? s.subtitle ?? s.explanation ?? '');
  const section = String(s.section ?? '');
  const narration = String(s.narration ?? '');
  const stepsText = Array.isArray(s.steps) ? s.steps.join(' ') : '';
  const bodyText = `${heading} ${sub} ${s.formula ?? ''} ${stepsText} ${s.answer ?? ''}`;
  const combined = `${bodyText} ${section} ${narration}`.toLowerCase();
  const hasMathSymbols = /[=⊗∑√⟨⟩|]|->|→/.test(`${s.formula ?? ''} ${stepsText} ${sub}`);
  const isWorkedCalc = WORKED_CALC_RE.test(bodyText) || WORKED_CALC_RE.test(narration);
  const isHistoryOrOverview = HISTORY_OR_OVERVIEW_RE.test(heading) || HISTORY_OR_OVERVIEW_RE.test(`${heading} ${sub}`);

  const base = {
    module_id: moduleId,
    class_id: classId,
    scene_id: String(s.id ?? `scene_${sceneIndex + 1}`),
    scene_index: sceneIndex,
    heading,
    learning_objective: sub || section || heading,
    claude_review_status: 'PENDING' as const,
  };

  // Rule E: Title, Outro, Learning Objectives, Recap
  if (t === 'title' || sceneIndex === 0) {
    return {
      ...base,
      complexity: 'SIMPLE',
      math_reasoning_required: false,
      practical_demo_required: false,
      teaching_mode: 'CONCEPT_EXPLANATION',
      layout: 'stage',
      white_notepad_justified: false,
      white_notepad_justification: null,
      required_visual_assets: ['title_card', 'instructor_circle'],
      scientific_verification_required: false,
    };
  }

  if (t === 'outro' || sceneIndex === totalScenes - 1) {
    return {
      ...base,
      complexity: 'SIMPLE',
      math_reasoning_required: false,
      practical_demo_required: false,
      teaching_mode: 'CONCEPT_RECAP',
      layout: 'stage',
      white_notepad_justified: false,
      white_notepad_justification: null,
      required_visual_assets: ['outro_card', 'next_class_preview'],
      scientific_verification_required: true,
    };
  }

  const isCheck = t.includes('pause') || t.includes('check') || t.includes('question');
  if (!isCheck && (t === 'recap' || ROUTINE_RE.test(heading) || /recap/i.test(section))) {
    return {
      ...base,
      complexity: 'SIMPLE',
      math_reasoning_required: false,
      practical_demo_required: false,
      teaching_mode: 'CONCEPT_RECAP',
      layout: 'stage',
      white_notepad_justified: false,
      white_notepad_justification: null,
      required_visual_assets: ['visual_cards_or_concept_map'],
      scientific_verification_required: false,
    };
  }

  // Rule E / B: Knowledge checks & pauses evaluated BEFORE code/math keyword matching
  if (isCheck) {
    const needsComplexSolution =
      !isHistoryOrOverview &&
      (isWorkedCalc || (MULTI_STEP_MATH_RE.test(bodyText) && (hasMathSymbols || (Array.isArray(s.steps) && s.steps.length >= 2))));
    return {
      ...base,
      complexity: needsComplexSolution ? 'COMPLEX' : 'INTERMEDIATE',
      math_reasoning_required: needsComplexSolution,
      practical_demo_required: !needsComplexSolution,
      teaching_mode: needsComplexSolution ? 'COMPLEX_QUIZ_SOLUTION' : 'VISUAL_KNOWLEDGE_CHECK',
      layout: needsComplexSolution ? 'strip' : 'stage',
      white_notepad_justified: needsComplexSolution,
      white_notepad_justification: needsComplexSolution
        ? `Worked post-pause solution for "${heading}" (${sub || 'multi-step calculation'}).`
        : null,
      required_visual_assets: needsComplexSolution
        ? ['check_card_with_timer', 'worked_solution_strip']
        : ['check_card_with_timer', 'visual_answer_stage'],
      scientific_verification_required: true,
    };
  }

  // Rule C: Programming and software practicals -> CODE_EDITOR_LAB (never white notepad for code)
  if (t === 'code_snippet' || nonEmpty(s.code)) {
    return {
      ...base,
      complexity: 'INTERMEDIATE',
      math_reasoning_required: false,
      practical_demo_required: true,
      teaching_mode: 'CODE_EDITOR_LAB',
      layout: 'stage',
      white_notepad_justified: false,
      white_notepad_justification: null,
      required_visual_assets: ['code_editor', 'terminal_output_or_histogram'],
      scientific_verification_required: true,
    };
  }

  // Rule D: Visual/experimental/circuit/Bloch/statistical demos take visual stage priority
  if (nonEmpty(s.gates) || t === 'circuit') {
    const withMath = !isHistoryOrOverview && (isWorkedCalc || (MULTI_STEP_MATH_RE.test(bodyText) && hasMathSymbols));
    return {
      ...base,
      complexity: withMath ? 'COMPLEX' : 'INTERMEDIATE',
      math_reasoning_required: withMath,
      practical_demo_required: true,
      teaching_mode: 'QUANTUM_CIRCUIT_EXECUTION',
      layout: withMath ? 'strip' : 'stage',
      white_notepad_justified: withMath,
      white_notepad_justification: withMath ? `Circuit transformation math for "${heading}" paired with circuit diagram.` : null,
      required_visual_assets: ['quantum_circuit_diagram'],
      scientific_verification_required: true,
    };
  }

  if (s.thetaDeg != null || s.fromThetaDeg != null || t === 'bloch') {
    return {
      ...base,
      complexity: 'INTERMEDIATE',
      math_reasoning_required: false,
      practical_demo_required: true,
      teaching_mode: 'BLOCH_SPHERE_VISUALIZATION',
      layout: 'stage',
      white_notepad_justified: false,
      white_notepad_justification: null,
      required_visual_assets: ['bloch_sphere_3d'],
      scientific_verification_required: true,
    };
  }

  if (nonEmpty(s.bars) || nonEmpty(s.outcomes) || t.includes('prob') || t.includes('bar_chart') || t === 'measurement') {
    const withMath = !isHistoryOrOverview && MULTI_STEP_MATH_RE.test(bodyText) && Array.isArray(s.steps) && s.steps.length >= 2;
    return {
      ...base,
      complexity: withMath ? 'COMPLEX' : 'INTERMEDIATE',
      math_reasoning_required: withMath,
      practical_demo_required: true,
      teaching_mode: 'STATISTICAL_SIMULATION',
      layout: withMath ? 'strip' : 'stage',
      white_notepad_justified: withMath,
      white_notepad_justification: withMath ? `Statistical derivation for "${heading}" paired with distribution chart.` : null,
      required_visual_assets: ['probability_bars_or_histogram'],
      scientific_verification_required: true,
    };
  }

  if (nonEmpty(s.arrows) || nonEmpty(s.vmarks)) {
    return {
      ...base,
      complexity: 'INTERMEDIATE',
      math_reasoning_required: false,
      practical_demo_required: true,
      teaching_mode: 'SCIENTIFIC_DIAGRAM',
      layout: 'stage',
      white_notepad_justified: false,
      white_notepad_justification: null,
      required_visual_assets: ['vector_geometry_plane'],
      scientific_verification_required: true,
    };
  }

  // Rule E / A: Side-by-side comparisons use VISUAL_COMPARISON on stage (no notepad)
  if (!isWorkedCalc && (t.includes('comparison') || t.includes('card') || nonEmpty(s.leftPoints) || nonEmpty(s.rightPoints))) {
    return {
      ...base,
      complexity: 'SIMPLE',
      math_reasoning_required: false,
      practical_demo_required: true,
      teaching_mode: 'VISUAL_COMPARISON',
      layout: 'stage',
      white_notepad_justified: false,
      white_notepad_justification: null,
      required_visual_assets: ['comparison_cards'],
      scientific_verification_required: false,
    };
  }

  // Rule B: Genuine complex multi-step math derivation -> WHITE_NOTEPAD_DERIVATION
  const isComplexMath =
    !isHistoryOrOverview &&
    (isWorkedCalc ||
      ((t === 'derivation' || t === 'matrix' || MULTI_STEP_MATH_RE.test(bodyText)) &&
        (hasMathSymbols || nonEmpty(s.rows) || (Array.isArray(s.steps) && s.steps.length >= 2))));

  if (isComplexMath) {
    return {
      ...base,
      complexity: 'COMPLEX',
      math_reasoning_required: true,
      practical_demo_required: false,
      teaching_mode: 'WHITE_NOTEPAD_DERIVATION',
      layout: nonEmpty(s.rows) || nonEmpty(s.formula) ? 'strip' : 'notebook',
      white_notepad_justified: true,
      white_notepad_justification: `Step-by-step mathematical derivation for "${heading}"${s.formula ? ` (${s.formula})` : ''}.`,
      required_visual_assets: ['white_notepad_derivation'],
      scientific_verification_required: true,
    };
  }

  // Rule A: Default for remaining simple theoretical / conceptual scenes -> visual stage (NO white notepad)
  return {
    ...base,
    complexity: 'SIMPLE',
    math_reasoning_required: false,
    practical_demo_required: true,
    teaching_mode: CODE_RE.test(combined) && !isHistoryOrOverview ? 'CODE_EDITOR_LAB' : 'CONCEPT_EXPLANATION',
    layout: 'stage',
    white_notepad_justified: false,
    white_notepad_justification: null,
    required_visual_assets: ['concept_visual_stage'],
    scientific_verification_required: false,
  };
}

export function classifyAllCurriculum() {
  const notepadDir = path.resolve('lectures_workspace/notepad');
  const files = fs.readdirSync(notepadDir).filter((f) => f.endsWith('_scenes.json')).sort();
  const all: Record<string, SceneClassification[]> = {};
  let totalScenes = 0;
  let notepadScenes = 0;

  for (const f of files) {
    const classId = f.replace('_scenes.json', '');
    const moduleId = classId.split('_')[0];
    const data = JSON.parse(fs.readFileSync(path.join(notepadDir, f), 'utf8'));
    const scenes: any[] = data.scenes ?? [];
    const classified = scenes.map((s, idx) => classifyScene(s, idx, scenes.length, moduleId, classId));
    all[classId] = classified;
    totalScenes += classified.length;
    notepadScenes += classified.filter((c) => c.white_notepad_justified).length;
  }

  return { filesCount: files.length, totalScenes, notepadScenes, classes: all };
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const result = classifyAllCurriculum();
  const outDir = path.resolve('output/qa_2026-12-15/classifications');
  fs.mkdirSync(outDir, { recursive: true });
  const outPath = path.join(outDir, 'all_38_classifications.json');
  fs.writeFileSync(outPath, JSON.stringify(result, null, 2), 'utf8');
  console.log(
    `CLASSIFIED ${result.filesCount} classes, ${result.totalScenes} scenes, ${result.notepadScenes} justified white-notepad scenes (${Math.round(
      (result.notepadScenes / Math.max(1, result.totalScenes)) * 100
    )}%) -> ${outPath}`
  );
  for (const pid of ['B4_01', 'B10_03', 'B11_01', 'B12_03']) {
    const rows = result.classes[pid] ?? [];
    const np = rows.filter((r) => r.white_notepad_justified);
    console.log(`PILOT ${pid}: ${rows.length} scenes | notepad=${np.length} (${np.map((x) => `s${x.scene_index + 1}`).join(',')}) | stage=${rows.length - np.length}`);
  }
}
