import { BaseAgent } from './BaseAgent.js';
import { LECTURE_SCRIPT_DIRECTOR_PROMPT } from '../agent/lecturePrompts.js';
import { VisualConcentrationData } from '../agent/lectureScriptAgent.js';
import { ClassBrief } from './types.js';
import { currentPace } from './pace.js';
import { levelGuide } from './prompts.js';

/** Words per minute for the current LECTURE_PACE; keeps script length matched to the spoken pace. */
export const NARRATION_WORDS_PER_MINUTE = currentPace().wpm;

export function targetWordCount(durationSeconds: number): number {
  return Math.round((durationSeconds / 60) * NARRATION_WORDS_PER_MINUTE);
}

function describeLecture(brief: ClassBrief): string {
  const plan = brief.lessonPlan;
  if (!plan) return '';
  const outline = plan.segments.map((s, i) => `  ${i + 1}. [${s.id}] ${s.title} (${s.targetSeconds}s) — ${s.objective}`).join('\n');
  let text = `
LESSON PLAN
- Learning objectives: ${plan.learningObjectives.join(' | ')}
- Misconceptions to correct: ${(plan.misconceptions || []).join(' | ') || 'none listed'}
- Outline:
${outline}`;
  const seg = brief.segment;
  if (seg) {
    const lastPrior = brief.priorClasses?.[brief.priorClasses.length - 1];
    const openingBridge = lastPrior
      ? `(opening segment — open with a warm-up connecting to [${lastPrior.classId} ${lastPrior.classTitle}]${lastPrior.nextTeaser ? `, which left off with: "${lastPrior.nextTeaser}"` : ''}, then state the new challenge)`
      : '(opening segment of the module — hook with a compelling quantum mystery or question, then state the challenge)';

    text += `

CURRENT SEGMENT ${seg.index + 1} of ${seg.total}: [${seg.plan.id}] ${seg.plan.title}
- Target length: ${seg.plan.targetSeconds}s (≈ ${targetWordCount(seg.plan.targetSeconds)} spoken words)
- Objective: ${seg.plan.objective}
- Key points to cover: ${seg.plan.keyPoints.map((k) => `\n    • ${k}`).join('')}
- New terms to define in plain words: ${(seg.plan.newTerms || []).map((t) => `${t.term} = ${t.definition}`).join(' | ') || 'none'}
- Worked example: ${seg.plan.workedExample || 'none'}
- Visual plan: ${(seg.plan.visualPlan || []).join(' | ') || 'writer decides'}
- Previous segment ended with: ${seg.previousTail ? `"${seg.previousTail}"` : openingBridge}
- ALREADY COVERED in earlier segments (do NOT repeat, re-introduce or re-hook; build on it):
${seg.alreadyCovered || '    (nothing yet)'}
- ${seg.index === 0 ? 'FIRST segment: begin with a title scene, warm up from earlier classes / homework, state the new challenge, and roadmap objectives.' : seg.index === seg.total - 1 ? `LAST segment: cover the synthesis recap (${(plan.recap || []).join('; ')}), ask the check questions (${(plan.checkQuestions || []).map((c) => c.q).join(' / ')}), then end with an outro scene with teaser/homework for: ${plan.nextClassHook || brief.nextClassTitle || 'the next class'}.` : 'Middle segment: no title or outro scene. Catch the baton from the previous segment, motivate WHY this concept is needed before defining it, and end on a natural forward bridge.'}`;
  }
  return text + '\n';
}

export function describeBrief(brief: ClassBrief): string {
  const priorList = brief.priorClasses || [];
  const prior = priorList.length
    ? priorList
        .map(
          (p) =>
            `- [${p.classId}] ${p.classTitle}: concepts = ${(p.keyConcepts || []).join(', ') || 'n/a'}; formulas = ${(p.formulas || []).join(' ; ') || 'none'}${p.nextTeaser ? `; teased next: "${p.nextTeaser}"` : ''}`
        )
        .join('\n')
    : '- (this is the first class in the module)';

  return `
CLASS BRIEF
- Module: ${brief.moduleId}${brief.moduleTitle ? ` — ${brief.moduleTitle}` : ''}${brief.level ? ` (${brief.level})` : ''}
- Class ID: ${brief.classId}
- Class Title: ${brief.classTitle}
- Chapter: ${brief.chapterTitle || 'n/a'} / ${brief.subchapterTitle || 'n/a'}
- Target Duration: ${brief.targetDurationSeconds}s (narration ≈ ${targetWordCount(brief.targetDurationSeconds)} words)
- Next Class: ${brief.nextClassTitle || 'end of module'}

ALREADY TAUGHT IN THIS MODULE (build on it, do not re-teach it):
${prior}

${brief.scope ? `SCOPE (strict): this class teaches ONLY "${brief.scope}". Teach exactly the concepts in those slides,\nat their level. Do not add topics from elsewhere in the course (no extra gates, algorithms, multi-qubit material,\ninterference demos, etc.) unless those slides mention them, and then only as they mention them.\n\n` : ''}${brief.lesson ? `LESSON SPEC (strict — this overrides everything else):\n- Learning objective: ${brief.lesson.objective}\n- Learner already knows: ${brief.lesson.priorKnowledge.join('; ')}\n- MUST teach (and only this): ${brief.lesson.include.map((x) => `\n    • ${x}`).join('')}\n- MUST NOT mention (other levels/topics): ${(brief.excludedTerms || []).join(', ')}\n- Requirements: ${brief.lesson.requirements.map((x) => `\n    • ${x}`).join('')}\n\n` : ''}LEVEL GUIDE
${levelGuide(brief.level)}
- Learners may use without definition: ${[...priorList.flatMap((p) => p.keyConcepts || []).slice(0, 12), ...(brief.lessonPlan?.prerequisites || [])].join('; ') || 'only the prerequisites of this level'}.
  Anything else must be defined in one plain sentence the first time it is used.
${describeLecture(brief)}`.trim();
}

export class ScriptWriterAgent extends BaseAgent {
  constructor() {
    super('ScriptWriter', { role: 'writer', temperature: 0.7, maxTokens: 4000 });
  }

  public async draft(brief: ClassBrief): Promise<VisualConcentrationData> {
    const userPrompt = `
${describeBrief(brief)}

KNOWLEDGE BASE CONTEXT (PPTX slides & lecture notes — the source of truth for facts):
${brief.knowledgeContent.slice(0, 4000)}

AVAILABLE EXTRACTED DIAGRAM ASSETS (use exact paths only):
${brief.diagramAssets.slice(0, 10).join('\n') || '(none)'}

Write the Visual Concentration JSON for this class. Return ONLY the JSON object.
`.trim();

    console.log(`[ScriptWriter] Drafting ${brief.classId}...`);
    try {
      const data = await this.invokeJson<VisualConcentrationData>(LECTURE_SCRIPT_DIRECTOR_PROMPT, userPrompt);
      return { ...this.normalize(data, brief), provenance: 'llm' };
    } catch (err: any) {
      console.warn(`[ScriptWriter Fallback] LLM drafting failed (${err.message}). Synthesizing knowledge-grounded storyboard for ${brief.classId}...`);
      return this.synthesizeFallback(brief);
    }
  }

  /** Revises the best draft so far instead of starting over, so good parts are kept. */
  public async revise(
    brief: ClassBrief,
    previous: VisualConcentrationData,
    repairPlan: string[]
  ): Promise<VisualConcentrationData> {
    const userPrompt = `
${describeBrief(brief)}

KNOWLEDGE BASE CONTEXT (source of truth):
${brief.knowledgeContent.slice(0, 3000)}

AVAILABLE EXTRACTED DIAGRAM ASSETS (use exact paths only):
${brief.diagramAssets.slice(0, 10).join('\n') || '(none)'}

CURRENT DRAFT:
${JSON.stringify(previous, null, 2)}

REVIEW PANEL REPAIR PLAN (apply every item; keep everything the panel did not criticise):
${repairPlan.map((f, i) => `${i + 1}. ${f}`).join('\n')}

Return the complete revised Visual Concentration JSON object only.
`.trim();

    console.log(`[ScriptWriter] Revising ${brief.classId} with ${repairPlan.length} fixes...`);
    try {
      const data = await this.invokeJson<VisualConcentrationData>(LECTURE_SCRIPT_DIRECTOR_PROMPT, userPrompt);
      return { ...this.normalize(data, brief), provenance: 'llm' };
    } catch (err: any) {
      console.warn(`[ScriptWriter Fallback] LLM revise failed (${err.message}). Retaining current normalized draft...`);
      return this.normalize(previous, brief);
    }
  }

  private synthesizeFallback(brief: ClassBrief): VisualConcentrationData {
    const duration = brief.targetDurationSeconds || 45;
    const diagram = brief.diagramAssets?.[0] || 'assets/extracted/B1/images/diagram_slide_241_0.png';

    return {
      provenance: 'template',
      classId: brief.classId,
      classTitle: brief.classTitle,
      moduleId: brief.moduleId,
      level: brief.level || 'Foundations',
      targetDurationSeconds: duration,
      theme: 'quantum_dark',
      teacherVoice: 'en-US-ChristopherNeural',
      narrationScript: `Welcome to this quantum lecture on ${brief.classTitle}. In this lesson, we break down the foundational mathematical structures and physical mechanisms that govern quantum systems. Notice how superposition, unitary operators, and measurement projections create state spaces far richer than classical registers. Study the transformation shown on screen as we analyze this core quantum phenomenon. Keep exploring quantum computing!`,
      scenes: [
        {
          id: 'scene_1',
          type: 'title',
          durationInSeconds: 6,
          title: brief.classTitle,
          subtitle: `Module ${brief.moduleId}: Core Architecture`,
          badge: 'QUANTUM MASTERCLASS',
        },
        {
          id: 'scene_2',
          type: 'slide',
          durationInSeconds: 8,
          heading: 'Core Concept Overview',
          subheading: 'Physical & Mathematical Basis',
          points: ['Hilbert Space Structure', 'Unitary Transformation', 'Measurement Projection'],
          metricNumber: '2ⁿ',
          metricLabel: 'State Dimensionality',
        },
        {
          id: 'scene_3',
          type: 'math_formula',
          durationInSeconds: 10,
          heading: 'Mathematical Formulation',
          formula: '|ψ⟩ = Σ cᵢ |i⟩,  with Σ |cᵢ|² = 1',
          explanation: 'State vector probability conservation in complex vector space.',
          points: ['Complex Amplitude Bounds', 'Orthogonal Basis Vectors'],
        },
        {
          id: 'scene_4',
          type: 'diagram_presentation',
          durationInSeconds: 15,
          heading: 'State Evolution Architecture',
          subheading: 'Geometric & Topological Transformation',
          assetPath: diagram,
          caption: 'Visualizing state vectors, operator rotations, and quantum phase relations.',
          points: ['Continuous Unitary Rotation', 'Basis Vector Projection'],
        },
        {
          id: 'scene_5',
          type: 'outro',
          durationInSeconds: 6,
          headline: 'Lecture Complete',
          subtext: `Next: Advancing to ${brief.nextClassTitle || 'Next Chapter'}`,
          callToAction: 'Review state vector mathematics before proceeding to the next class.',
        },
      ],
    };
  }

  private normalize(data: VisualConcentrationData, brief: ClassBrief): VisualConcentrationData {
    return {
      ...data,
      // Identity fields come from the curriculum, not the model.
      classId: brief.classId,
      classTitle: brief.classTitle,
      moduleId: brief.moduleId,
      targetDurationSeconds: brief.targetDurationSeconds,
      theme: data.theme || 'tech-dark',
      teacherVoice: data.teacherVoice || 'en-US-ChristopherNeural',
      narrationScript: String(data.narrationScript || '').trim(),
      scenes: (data.scenes || []).map((s: any, i: number) => ({
        ...s,
        id: s.id || `scene_${i + 1}`,
        durationInSeconds: Number(s.durationInSeconds) || Number(s.duration) || 6,
      })),
    };
  }
}
