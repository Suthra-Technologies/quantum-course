import fs from 'fs';
import path from 'path';
import { ROOT_DIR } from '../../utils/paths.js';
import { VisualConcentrationData } from '../../agent/lectureScriptAgent.js';
import { ClassBrief, JudgeIssue, JudgeReport } from '../types.js';
import { targetWordCount } from '../ScriptWriterAgent.js';
import { containsBrand } from '../branding.js';
import { citableLabels, focusedKnowledge, normalizeCitation } from '../grounding.js';
import { courseLevelIndex } from '../courseLevel.js';

const TEMPLATE_FINGERPRINT = 'we break down the foundational mathematical structures and physical mechanisms';

/** True for the offline template storyboard (tagged, or recognised by its stock narration). */
export function isTemplateStoryboard(data: Pick<VisualConcentrationData, 'provenance' | 'narrationScript'>): boolean {
  return data.provenance === 'template' || String(data.narrationScript || '').includes(TEMPLATE_FINGERPRINT);
}

const DRAWN_TYPES = new Set([
  'math_formula', 'matrix', 'circuit', 'bloch', 'bar_chart', 'comparison', 'complex_plane', 'measurement', 'code_snippet', 'diagram_presentation',
  'complex_number_motion', 'unit_circle_motion', 'conjugate_motion', 'line_to_plane', 'equation_build', 'pause_question', 'pause_check', 'protocol_flow', 'vector_plane', 'matrix_plane',
]);

/** Identity of a data visual (type + its numbers), used to stop the same chart being shown again. */
export function visualFingerprint(s: any): string | null {
  const norm = (v: unknown) => String(v ?? '').replace(/\s+/g, '').toLowerCase();
  switch (s?.type) {
    case 'bar_chart':
      return `bar_chart ${(s.bars || []).map((b: any) => `${norm(b.label)}=${Number(b.value)}`).join(', ')}`;
    case 'measurement':
      return `measurement ${(s.outcomes || []).map((o: any) => `${norm(o.label)}=${Number(o.probability)}`).join(', ')}`;
    case 'complex_plane':
      return `complex_plane ${(s.plotPoints || []).map((p: any) => norm(p.label)).sort().join(', ')}`;
    case 'complex_number_motion':
      return `complex_number_motion ${Number(s.real)}+${Number(s.imaginary)}i`;
    case 'unit_circle_motion':
      return `unit_circle_motion ${s.variant || ''} ${s.real ?? 1}+${s.imaginary ?? 0}i ${JSON.stringify(s.angleStops ?? [s.angleStartDeg ?? 0, s.angleEndDeg])}`;
    case 'matrix_plane':
      return `matrix_plane ${JSON.stringify(s.tracks || [])}`;
    case 'vector_plane':
      return `vector_plane ${JSON.stringify((s.arrows || []).map((a: any) => [a.label, a.x, a.y, a.from, a.stage]))} ${JSON.stringify((s.vmarks || []).map((m: any) => [m.kind, m.a, m.b, m.stage]))}`;
    case 'conjugate_motion':
      return `conjugate_motion ${Number(s.real)}+${Number(s.imaginary)}i`;
    case 'line_to_plane':
      return `line_to_plane ${Number(s.real)}+${Number(s.imaginary)}i`;
    case 'bloch':
      return `bloch θ=${s.thetaDeg} φ=${s.phiDeg ?? 0}`;
    case 'matrix':
      return `matrix ${norm(JSON.stringify(s.rows))}`;
    case 'circuit':
      return `circuit ${norm(JSON.stringify((s.gates || []).map((g: any) => [g.gate, g.target, g.control])))}`;
    case 'math_formula':
      return `math_formula ${norm(s.formula)}`;
    default:
      return null;
  }
}

export const VALID_TYPES = new Set([
  'title', 'slide', 'outro', 'math_formula', 'diagram_presentation', 'code_snippet',
  'circuit', 'bloch', 'bar_chart', 'matrix', 'comparison', 'steps', 'complex_plane', 'measurement',
  'complex_number_motion', 'unit_circle_motion', 'conjugate_motion', 'line_to_plane', 'equation_build', 'pause_question', 'pause_check', 'protocol_flow', 'vector_plane', 'matrix_plane',
]);
const REQUIRED_FIELDS: Record<string, string[]> = {
  title: ['title'],
  slide: ['heading', 'points'],
  outro: ['headline'],
  math_formula: ['formula'],
  diagram_presentation: ['assetPath'],
  code_snippet: ['code'],
  circuit: ['gates'],
  bloch: ['thetaDeg'],
  bar_chart: ['bars'],
  matrix: ['rows'],
  comparison: ['leftPoints', 'rightPoints'],
  steps: ['steps'],
  complex_plane: ['plotPoints'],
  measurement: ['outcomes'],
  complex_number_motion: ['real', 'imaginary'],
  unit_circle_motion: ['angleEndDeg'],
  conjugate_motion: ['real', 'imaginary'],
  line_to_plane: ['real', 'imaginary'],
  equation_build: ['steps'],
  pause_question: ['steps'],
  pause_check: ['steps'],
  protocol_flow: ['events'],
  vector_plane: ['arrows'],
  matrix_plane: ['tracks'],
};

/**
 * Rule-based judge. It is fully deterministic (confidence 1.0) and acts as a hard gate:
 * any critical issue here blocks acceptance no matter what the LLM judges say.
 */
export class SchemaValidator {
  public readonly name = 'SchemaValidator';

  public evaluate(data: VisualConcentrationData, brief: ClassBrief): JudgeReport {
    const issues: JudgeIssue[] = [];
    const fixes: string[] = [];
    const rubric = { structure: 20, timing: 20, narration: 20, assets: 20, density: 20 };
    const scenes = data.scenes || [];

    // The course is unbranded: any organisation name in narration or on screen must be removed.
    if (containsBrand(JSON.stringify(data.scenes) + ' ' + data.narrationScript)) {
      issues.push({ severity: 'critical', message: 'Mentions a brand/organisation name (e.g. "Quantum Nova Labs"); the course is unbranded.' });
      fixes.push('Remove every company, lab or brand name; refer to "this course" instead.');
      rubric.structure = Math.max(0, rubric.structure - 10);
    }

    if (isTemplateStoryboard(data)) {
      issues.push({ severity: 'critical', message: 'Offline template storyboard (no LLM wrote it); cannot be published.' });
      rubric.structure = 0;
    }

    // structure
    if (scenes.length < 3) {
      issues.push({ severity: 'critical', message: `Only ${scenes.length} scenes; need at least 3.` });
      fixes.push(brief.segment ? 'Write 3-7 scenes for this segment.' : 'Produce at least 5 scenes: title, 3+ content scenes, outro.');
      rubric.structure = 0;
    }
    for (const s of scenes) {
      for (const k of ['points', 'leftPoints', 'rightPoints', 'steps'] as const) {
        const list = (s as any)[k];
        if (Array.isArray(list) && list.some((p: unknown) => typeof p !== 'string')) {
          issues.push({ severity: 'critical', sceneId: s.id, message: `${k} must be a list of plain strings.` });
          fixes.push(`Scene ${s.id}: write every item of ${k} as a short plain-text string, not an object.`);
          rubric.structure -= 6;
          (s as any)[k] = list.map((p: unknown) => (typeof p === 'string' ? p : JSON.stringify(p)));
        }
      }
      if (!VALID_TYPES.has(s.type)) {
        issues.push({ severity: 'critical', sceneId: s.id, message: `Invalid scene type "${s.type}".` });
        fixes.push(`Scene ${s.id}: use one of ${[...VALID_TYPES].join(', ')}.`);
        rubric.structure -= 6;
        continue;
      }
      const missing = (REQUIRED_FIELDS[s.type] || []).filter((f) => !String((s as any)[f] ?? '').trim());
      if (missing.length) {
        issues.push({ severity: s.type === 'slide' && missing.includes('points') ? 'critical' : 'major', sceneId: s.id, message: `${s.type} scene missing ${missing.join(', ')}.` });
        fixes.push(`Scene ${s.id}: fill in ${missing.join(', ')}.`);
        rubric.structure -= 4;
      }
    }
    // Lecture mode validates one segment: only the first opens with a title, only the last closes with an outro.
    const seg = brief.segment;
    const isFirst = !seg || seg.index === 0;
    const isLast = !seg || seg.index === seg.total - 1;
    if (isFirst && scenes.length && scenes[0].type !== 'title') {
      issues.push({ severity: 'minor', message: 'First scene is not a title scene.' });
      fixes.push('Open with a title scene.');
      rubric.structure -= 3;
    }
    if (isLast && scenes.length && scenes[scenes.length - 1].type !== 'outro') {
      issues.push({ severity: 'minor', message: 'Last scene is not an outro scene.' });
      fixes.push('End with an outro scene that teases the next class.');
      rubric.structure -= 3;
    }
    if (seg) {
      const misplaced = scenes.filter((s, i) => (s.type === 'title' && !(isFirst && i === 0)) || (s.type === 'outro' && !(isLast && i === scenes.length - 1)));
      if (misplaced.length) {
        issues.push({ severity: 'major', message: `Title/outro scenes in the middle of the lecture: ${misplaced.map((s) => s.id).join(', ')}.` });
        fixes.push('Only the first segment may open with a title scene and only the last may close with an outro.');
        rubric.structure -= 6;
      }
      const silent = scenes.filter((s) => String(s.narration || '').split(/\s+/).filter(Boolean).length < 8);
      if (silent.length) {
        issues.push({ severity: 'major', message: `Scenes with little or no narration: ${silent.map((s) => s.id).join(', ')}.` });
        fixes.push('Give every scene 20-70 words of narration that explains what is on screen.');
        rubric.narration -= Math.min(12, silent.length * 4);
      }
      const plainRuns = scenes.filter((s, i) => i > 0 && s.type === 'slide' && scenes[i - 1].type === 'slide');
      if (plainRuns.length) {
        issues.push({ severity: 'minor', message: 'Two plain slide scenes in a row.' });
        fixes.push('Replace one of the back-to-back slides with a drawn visual (circuit, bloch, bar_chart, matrix, steps, comparison).');
        rubric.density -= 4;
      }
    }

    // Lesson exclusions: the demo spec names terms from other levels/topics; any use forces a rewrite.
    if (brief.excludedTerms?.length) {
      const visible = scenes
        .map((x) => {
          const { sources: _s, section: _sec, id: _id, beat: _b, cues: _c, ...rest } = x as any;
          return JSON.stringify(rest);
        })
        .join(' ')
        .toLowerCase();
      const hit = brief.excludedTerms.filter((term) => {
        const t = term.toLowerCase();
        return /^[a-z][a-z -]*$/.test(t) ? new RegExp(`\\b${t.replace(/[-]/g, '\\-')}`).test(visible) : visible.includes(t);
      });
      if (hit.length) {
        issues.push({ severity: 'critical', message: `Uses material excluded from this lesson's level/topic: ${hit.join(', ')}.` });
        fixes.push(`Remove every mention of: ${hit.join(', ')}. Teach only the LESSON SPEC's "MUST teach" items.`);
        rubric.structure = Math.max(0, rubric.structure - 10);
      }
    }

    // Level guard: accept both numeric and curriculum-name labels. Fail closed when a
    // segment cannot be assigned a level, because level fidelity cannot otherwise be checked.
    const parsedLevel = courseLevelIndex(brief.level);
    const levelNum = parsedLevel ?? NaN;
    if (seg && parsedLevel === undefined) {
      issues.push({
        severity: 'critical',
        message: `Course level "${brief.level || '(missing)'}" is missing or unrecognized; level fidelity cannot be verified.`,
      });
      fixes.push('Set brief.level to Prerequisites, Beginner, Intermediate, Advanced, or Level 0–3 before generating this segment.');
    }
    if (seg && (levelNum === 0 || levelNum === 1)) {
      const beyond: Record<number, string[]> = {
        0: ['hadamard', 'cnot', 'circuit', 'bloch', 'tensor', 'entangl', 'projector', 'qiskit', 'hamiltonian', 'eigen', 'interference', 'superposition', 'density matrix'],
        1: ['tensor product', 'projector', 'partial measurement', 'density matrix', 'partial trace', 'hamiltonian', 'fourier', 'grover', 'shor', 'error correction', 'stabilizer', 'variational', 'eigenvalue', 'two-qubit', 'cnot'],
      };
      const known = String(brief.knowledgeContent || '').toLowerCase();
      const said = JSON.stringify(scenes).toLowerCase();
      // Whole words (plural/possessive allowed), so "short" does not count as "shor"; "entangl" and "eigen" are stems.
      const stems = new Set(['entangl', 'eigen']);
      const used = (w: string) => new RegExp(stems.has(w) ? `\\b${w}` : `\\b${w}(e?s|'s|’s)?\\b`).test(said);
      const off = beyond[levelNum].filter((w) => used(w) && !known.includes(w));
      if (off.length) {
        issues.push({ severity: 'critical', message: `Above this class's level (not in its knowledge-base section): ${off.join(', ')}.` });
        fixes.push(`Remove ${off.join(', ')}: teach only what this class's slides cover, at Level ${levelNum}.`);
        rubric.structure = Math.max(0, rubric.structure - 10);
      }
    }

    // Grounding: every content scene must cite a real block from the supplied class context.
    // Citation existence is deterministic; semantic entailment remains the AccuracyJudge's job.
    if (seg) {
      const content = scenes.filter((x) => x.type !== 'title' && x.type !== 'outro');
      if (!String(brief.knowledgeContent || '').trim()) {
        if (content.length) {
          issues.push({ severity: 'critical', message: 'No class knowledge-base content was supplied; source grounding cannot be verified.' });
          fixes.push('Retrieve approved class-specific source material. Do not fill missing evidence from model memory.');
          rubric.assets = 0;
        }
      } else {
        const allowed = new Set([
          ...citableLabels(focusedKnowledge(brief, 14000)),
          ...(isFirst || isLast ? citableLabels(brief.knowledgeContent) : []),
        ]);
        const uncited = content.filter((x) => !(x.sources || []).length);
        const fake = content.flatMap((x) => (x.sources || []).filter((c) => !allowed.has(normalizeCitation(c))).map((c) => `${x.id}: "${c}"`));
        if (fake.length) {
          issues.push({ severity: 'critical', message: `Cites sources that are not in the knowledge base context: ${fake.slice(0, 4).join(', ')}.` });
          fixes.push('Cite only the <<labels>> shown in the KNOWLEDGE BASE CONTEXT, and only for facts those blocks contain.');
          rubric.assets = 0;
        }
        if (uncited.length) {
          issues.push({ severity: 'critical', message: `${uncited.length}/${content.length} content scenes cite no knowledge-base source: ${uncited.map((x) => x.id).join(', ')}.` });
          fixes.push('Add a valid source label to every content scene; remove any claim that cannot be supported by the supplied context.');
          rubric.assets = Math.max(0, rubric.assets - 12);
        }
      }
    }

    // Spoken-style and teaching checks (lecture segments). Cheap, deterministic, and exactly the
    // habits small models slip on: run-on sentences, no learner questions, one-note scenes.
    if (seg) {
      const text = scenes.map((s) => s.narration || '').join(' ');
      const sentences = text.split(/(?<=[.!?])\s+/).map((x) => x.trim()).filter(Boolean);
      const lengths = sentences.map((x) => x.split(/\s+/).length);
      const avg = lengths.reduce((a, b) => a + b, 0) / Math.max(1, lengths.length);
      const longOnes = sentences.filter((x) => x.split(/\s+/).length > 28);
      if (avg > 22) {
        issues.push({ severity: 'major', message: `Sentences average ${avg.toFixed(1)} words; spoken lectures need 8-20.` });
        fixes.push('Split long sentences: one idea per sentence, 8-20 words each.');
        rubric.narration -= 8;
      }
      if (longOnes.length) {
        issues.push({ severity: 'minor', message: `${longOnes.length} sentence(s) over 28 words, e.g. "${longOnes[0].slice(0, 90)}…"` });
        fixes.push(`Split this sentence in two: "${longOnes[0].slice(0, 120)}"`);
        rubric.narration -= Math.min(6, longOnes.length * 2);
      }
      const middle = !isFirst && !isLast;
      if (middle && !text.includes('?')) {
        issues.push({ severity: 'minor', message: 'No question to the learner in this segment.' });
        fixes.push('Add a "check" beat: ask the learner to predict or compute something, then answer it.');
        rubric.narration -= 4;
      }
      const narrates = /\b(here is a|this (slide|scene|chart|diagram) shows|on this slide|in this (slide|scene))\b/i;
      const flat = scenes.filter((x) => narrates.test(x.narration || ''));
      if (flat.length) {
        issues.push({ severity: 'minor', message: `Narration names the visual instead of teaching with it (${flat.map((x) => x.id).join(', ')}).` });
        fixes.push('Replace "Here is a …/This slide shows …" with what the learner should notice.');
        rubric.narration -= 3;
      }
      const beats = new Set(scenes.map((x) => x.beat).filter(Boolean));
      if (middle && scenes.length >= 4 && beats.size < 3) {
        issues.push({ severity: 'minor', message: `Only ${beats.size} teaching beat(s) used; vary hook/define/intuition/formal/example/check/recap.` });
        fixes.push('Give scenes different beats: e.g. intuition → formal → example → check.');
        rubric.structure -= 3;
      }
      const slides = scenes.filter((x) => x.type === 'slide').length;
      if (slides > 1) {
        // Small models ignore soft rules; 3+ bullet slides forces a rewrite (judges are skipped, so it is cheap).
        issues.push({ severity: slides > 2 ? 'critical' : 'major', message: `${slides} plain slide scenes; at most one per segment.` });
        fixes.push('Turn extra bullet slides into steps, comparison, matrix or bar_chart visuals.');
        rubric.density -= 4;
      }
    }

    // Visual quality: drawn scenes must carry enough content to be worth showing.
    for (const s of scenes) {
      const weak =
        (s.type === 'circuit' && (s.gates || []).length < 2 && `circuit ${s.id} has fewer than 2 operations`) ||
        (s.type === 'bar_chart' && (s.bars || []).length < 2 && `bar chart ${s.id} has fewer than 2 bars`) ||
        (s.type === 'steps' && (s.steps || []).length < 3 && `steps ${s.id} has fewer than 3 steps`) ||
        (s.type === 'bloch' && s.fromThetaDeg === undefined && !(s.points || []).length && `Bloch scene ${s.id} neither moves nor explains`) ||
        (s.type === 'math_formula' && String(s.formula || '').length > 60 && `formula in ${s.id} is too long for one line`);
      if (weak) {
        issues.push({ severity: 'minor', sceneId: s.id, message: `Thin visual: ${weak}.` });
        fixes.push(`Scene ${s.id}: give the visual real content (see VISUAL QUALITY RULES).`);
        rubric.density -= 3;
      }
    }

    // content sanity of drawn visuals
    for (const s of scenes) {
      if (s.type === 'bar_chart' && Array.isArray(s.bars) && s.bars.length) {
        const values = s.bars.map((b) => Number(b.value) || 0);
        const sum = values.reduce((a, b) => a + b, 0);
        const probabilityChart = /probabilit|likelihood/i.test(String(s.yLabel || '') + ' ' + String(s.caption || ''));
        if (probabilityChart && (values.some((v) => v < 0 || v > 1) || Math.abs(sum - 1) > 0.03)) {
          issues.push({ severity: 'critical', sceneId: s.id, message: `Probability chart ${s.id} has values outside [0,1] or sums to ${sum.toFixed(3)} instead of 1.` });
          fixes.push(`Scene ${s.id}: use valid probabilities in [0,1] that sum to 1.`);
          rubric.structure -= 10;
        }
      }
      // Bloch geometry: for α|0⟩ + …, the polar angle is θ = 2·arccos|α| (a classic slip is drawing θ/2).
      if (s.type === 'bloch' && typeof s.thetaDeg === 'number') {
        const text = `${s.narration || ''} ${s.subheading || ''} ${(s.points || []).join(' ')}`;
        const m = text.match(/(√)?\s*\(?(\d*\.?\d+)\)?\s*\|0⟩/);
        if (m) {
          const amp = m[1] ? Math.sqrt(Number(m[2])) : Number(m[2]);
          if (amp >= 0 && amp <= 1) {
            const expected = (2 * Math.acos(amp) * 180) / Math.PI;
            if (Math.abs(s.thetaDeg - expected) > 5) {
              issues.push({ severity: 'critical', sceneId: s.id, message: `Bloch angle in ${s.id} is ${s.thetaDeg}°, but amplitude ${amp.toFixed(3)} on |0⟩ gives θ = 2·arccos(${amp.toFixed(3)}) ≈ ${expected.toFixed(1)}°.` });
              fixes.push(`Scene ${s.id}: set thetaDeg to ${expected.toFixed(1)} and say the arrow is about ${Math.round(expected)} degrees from the north pole.`);
              rubric.structure -= 6;
            }
          }
        }
      }
      // Complex-plane points: the label "a + bi" must match the plotted coordinates (re = a, im = b).
      if (s.type === 'complex_plane' && Array.isArray(s.plotPoints)) {
        for (const p of s.plotPoints) {
          if (p.re === undefined && (p as any).x !== undefined) p.re = Number((p as any).x);
          if (p.im === undefined && (p as any).y !== undefined) p.im = Number((p as any).y);
          if (!Number.isFinite(Number(p.re)) || !Number.isFinite(Number(p.im))) {
            issues.push({ severity: 'critical', sceneId: s.id, message: `Point "${p.label}" has no numeric re/im coordinates.` });
            fixes.push(`Scene ${s.id}: give every plotPoint numeric "re" and "im", e.g. {"label": "3 + 2i", "re": 3, "im": 2}.`);
            rubric.structure -= 6;
            continue;
          }
          const parsed = parseComplex(String(p.label || ''));
          if (parsed && (Math.abs(parsed.re - Number(p.re)) > 1e-6 || Math.abs(parsed.im - Number(p.im)) > 1e-6)) {
            issues.push({ severity: 'critical', sceneId: s.id, message: `Point "${p.label}" is plotted at (${p.re}, ${p.im}) but means (${parsed.re}, ${parsed.im}).` });
            fixes.push(`Scene ${s.id}: plot "${p.label}" at re = ${parsed.re}, im = ${parsed.im}.`);
            rubric.structure -= 6;
          }
        }
      }
      // Measurement: outcome probabilities must form a distribution.
      if (s.type === 'measurement' && Array.isArray(s.outcomes)) {
        const sum = s.outcomes.reduce((acc, o) => acc + (Number(o.probability) || 0), 0);
        if (s.outcomes.length < 2 || s.outcomes.length > 4 || Math.abs(sum - 1) > 0.01) {
          issues.push({ severity: 'critical', sceneId: s.id, message: `Measurement ${s.id} needs 2-4 outcomes whose probabilities sum to 1 (got ${s.outcomes.length}, sum ${sum.toFixed(3)}).` });
          fixes.push(`Scene ${s.id}: give 2-4 outcomes with probabilities = |amplitude|² that sum to exactly 1.`);
          rubric.structure -= 6;
        }
      }
      // Comparison: a one-item side leaves a half-empty screen; rows must pair up.
      if (s.type === 'comparison') {
        const l = (s.leftPoints || []).filter(Boolean).length;
        const r = (s.rightPoints || []).filter(Boolean).length;
        if (l < 2 || r < 2 || Math.abs(l - r) > 1) {
          issues.push({ severity: 'critical', sceneId: s.id, message: `Comparison ${s.id} has ${l} vs ${r} points; each side needs 2-4 matching points.` });
          fixes.push(`Scene ${s.id}: give each side 2-4 short points where left point k contrasts with right point k.`);
          rubric.assets -= 4;
        }
      }
      if (s.type === 'circuit' && Array.isArray(s.gates)) {
        const n = Number(s.qubits) || 1;
        const bad = s.gates.filter((g) => g.target >= n || (g.control !== undefined && g.control >= n));
        if (bad.length) {
          issues.push({ severity: 'major', sceneId: s.id, message: `Circuit ${s.id} uses qubit indices outside 0..${n - 1}.` });
          fixes.push(`Scene ${s.id}: set qubits to cover every gate's target/control index.`);
          rubric.structure -= 5;
        }
      }
    }

    // Visual variety: no visual repeats one already shown (same type and same data), and every
    // content segment draws at least one non-text visual.
    const seen = new Set(brief.segment?.usedVisuals || []);
    for (const s of scenes) {
      const fp = visualFingerprint(s);
      if (!fp) continue;
      if (seen.has(fp)) {
        const minor = s.type === 'math_formula';
        issues.push({ severity: minor ? 'minor' : 'critical', sceneId: s.id, message: `Scene ${s.id} repeats a visual already shown: ${fp}.` });
        fixes.push(`Scene ${s.id}: do not show the same ${s.type} again; use different numbers or a different visual (measurement, comparison, steps, complex_plane, ...).`);
        rubric.assets -= minor ? 1 : 5;
      }
      seen.add(fp);
    }
    const content = scenes.filter((s) => s.type !== 'title' && s.type !== 'outro');
    if (content.length >= 2 && !content.some((s) => DRAWN_TYPES.has(s.type))) {
      issues.push({ severity: 'critical', message: 'Every content scene is text (slide/steps); the segment shows nothing visual.' });
      fixes.push('Turn one scene into a drawn visual that SHOWS the idea: measurement, comparison, bar_chart, complex_plane, math_formula, matrix, bloch or circuit (level permitting).');
      rubric.assets -= 5;
    }

    // timing
    const total = scenes.reduce((a, s) => a + (Number(s.durationInSeconds) || 0), 0);
    const target = brief.targetDurationSeconds;
    const drift = Math.abs(total - target) / Math.max(1, target);
    if (drift > 0.25) {
      issues.push({ severity: 'critical', message: `Scene durations total ${total}s vs target ${target}s (${Math.round(drift * 100)}% off).` });
      fixes.push(
        brief.segment
          ? `Scene time follows narration: write about ${targetWordCount(target)} spoken words in total for this segment (≈${target}s).`
          : `Rebalance scene durations so they sum to ${target}s (±5s).`
      );
      rubric.timing = 0;
    } else if (drift > 0.12) {
      issues.push({ severity: 'major', message: `Scene durations total ${total}s vs target ${target}s.` });
      fixes.push(
        brief.segment
          ? `Scene time follows narration: write about ${targetWordCount(target)} spoken words in total for this segment (≈${target}s).`
          : `Rebalance scene durations so they sum to ${target}s (±5s).`
      );
      rubric.timing -= 10;
    }
    // Lecture scenes last as long as their narration, so the 3-12s rule only applies to short clips.
    const badDurations = seg ? [] : scenes.filter((s) => s.durationInSeconds < 3 || s.durationInSeconds > 12);
    if (badDurations.length) {
      issues.push({ severity: 'major', message: `Scenes with durations outside 3-12s: ${badDurations.map((s) => s.id).join(', ')}.` });
      fixes.push('Keep every scene between 4 and 8 seconds.');
      rubric.timing -= Math.min(10, badDurations.length * 3);
    }

    // narration length vs target
    const words = data.narrationScript.split(/\s+/).filter(Boolean).length;
    const expected = targetWordCount(target);
    const ratio = words / Math.max(1, expected);
    if (words < 20) {
      issues.push({ severity: 'critical', message: `Narration is only ${words} words.` });
      fixes.push(`Write a full narration of about ${expected} words.`);
      rubric.narration = 0;
    } else if (ratio < 0.7 || ratio > 1.35) {
      issues.push({ severity: 'major', message: `Narration has ${words} words; ~${expected} expected for ${target}s.` });
      fixes.push(`Adjust narration to about ${expected} words (currently ${words}).`);
      rubric.narration -= 12;
    } else if (ratio < 0.85 || ratio > 1.2) {
      issues.push({ severity: 'minor', message: `Narration has ${words} words; ~${expected} is ideal.` });
      rubric.narration -= 5;
    }

    // assets
    const diagramScenes = scenes.filter((s) => s.type === 'diagram_presentation');
    for (const s of diagramScenes) {
      if (!s.assetPath) continue;
      const abs = path.isAbsolute(s.assetPath) ? s.assetPath : path.resolve(ROOT_DIR, s.assetPath);
      if (!fs.existsSync(abs)) {
        issues.push({ severity: 'critical', sceneId: s.id, message: `Asset not found: ${s.assetPath}` });
        fixes.push(`Scene ${s.id}: assetPath must be one of the provided asset paths exactly.`);
        rubric.assets -= 10;
      }
    }

    // text density
    const maxBulletWords = seg ? 12 : 8;
    const longBullets = scenes.flatMap((s) => (s.points || []).filter((p) => p.split(/\s+/).length > maxBulletWords));
    if (longBullets.length) {
      issues.push({ severity: 'minor', message: `${longBullets.length} bullet(s) longer than ${maxBulletWords} words.` });
      fixes.push(`Shorten these bullets to 3-6 words: ${longBullets.slice(0, 3).map((b) => `"${b}"`).join(', ')}.`);
      rubric.density -= Math.min(12, longBullets.length * 3);
    }
    const crowded = scenes.filter((s) => (s.points || []).length > 5);
    if (crowded.length) {
      issues.push({ severity: 'minor', message: `Scenes with more than 5 bullets: ${crowded.map((s) => s.id).join(', ')}.` });
      rubric.density -= 4;
    }

    for (const k of Object.keys(rubric) as Array<keyof typeof rubric>) rubric[k] = Math.max(0, rubric[k]);
    const score = Object.values(rubric).reduce((a, b) => a + b, 0);
    const hasCritical = issues.some((i) => i.severity === 'critical');

    return {
      judge: this.name,
      score,
      confidence: 1,
      verdict: hasCritical ? 'revise' : 'accept',
      rubric,
      issues,
      fixes,
      hardGate: true,
    };
  }
}

/** Parses labels like "3 + 2i", "−2 + i", "4", "2i", "-1 - 3i" into real/imaginary parts (null if not a plain a + bi). */
export function parseComplex(label: string): { re: number; im: number } | null {
  const s = label.replace(/−/g, '-').replace(/\s+/g, '').replace(/^z=/i, '');

  if (!s) return null;
  const full = s.match(/^([+-]?\d*\.?\d+)([+-])(\d*\.?\d*)i$/);
  if (full) return { re: Number(full[1]), im: (full[2] === '-' ? -1 : 1) * (full[3] === '' ? 1 : Number(full[3])) };
  const imOnly = s.match(/^([+-]?)(\d*\.?\d*)i$/);
  if (imOnly) return { re: 0, im: (imOnly[1] === '-' ? -1 : 1) * (imOnly[2] === '' ? 1 : Number(imOnly[2])) };
  const reOnly = s.match(/^[+-]?\d*\.?\d+$/);
  if (reOnly) return { re: Number(s), im: 0 };

  return null;
}
