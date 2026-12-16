import { BaseAgent } from './BaseAgent.js';
import { VisualConcentrationData } from '../agent/lectureScriptAgent.js';
import { describeBrief, targetWordCount } from './ScriptWriterAgent.js';
import { LESSON_PLANNER_PROMPT, SEGMENT_WRITER_PROMPT, SPOKEN_WPM } from './prompts.js';
import { ClassBrief, LessonPlan, SegmentPlan } from './types.js';
import { focusedKnowledge } from './grounding.js';

type Scene = VisualConcentrationData['scenes'][number];

/** Seconds a scene stays on screen for its narration (the worker later uses real audio length). */
export function narrationSeconds(narration: string | undefined): number {
  const words = String(narration || '').split(/\s+/).filter(Boolean).length;
  return Math.max(3, Math.round((words / SPOKEN_WPM) * 60) + 1);
}

/** Designs the whole class before any script is written. */
export class LessonPlannerAgent extends BaseAgent {
  constructor() {
    super('LessonPlanner', { role: 'writer', temperature: 0.4, maxTokens: 9000 });
  }

  public async plan(brief: ClassBrief): Promise<LessonPlan> {
    const userPrompt = `
${describeBrief({ ...brief, lessonPlan: undefined, segment: undefined })}

KNOWLEDGE BASE CONTEXT (PPTX slides + lecture notes; the ONLY source of facts; labels like <<Slide 241>> are citations):
${focusedKnowledge(brief, 12000)}

YOUR TASK NOW: design class ${brief.classId} "${brief.classTitle}" for a total of ${brief.targetDurationSeconds} seconds.
Checklist: 3-5 measurable objectives; exactly ${Math.min(9, Math.max(4, Math.round(brief.targetDurationSeconds / 70)))} segments whose targetSeconds sum to ${brief.targetDurationSeconds}; segment 1 = hook + objectives;
at least two segments with fully worked numeric examples; last segment = recap + 2 check questions + next-class teaser;
every key point is a precise, correct statement drawn from the knowledge base. Return ONLY the JSON plan.
`.trim();

    console.log(`[LessonPlanner] Designing ${brief.classId} (${Math.round(brief.targetDurationSeconds / 60)} min)...`);
    const raw = await this.invokeJson<LessonPlan>(LESSON_PLANNER_PROMPT, userPrompt, [], (p) =>
      Array.isArray(p?.segments) && p.segments.length >= 4
        ? null
        : `expected an object with a "segments" array of 7-9 items (got ${Array.isArray(p?.segments) ? p.segments.length : 'none'})`
    );
    return LessonPlannerAgent.normalize(raw, brief.targetDurationSeconds);
  }

  /** Enforces ids, 5-12 segments and segment lengths that sum to the class target. */
  public static normalize(raw: LessonPlan, targetSeconds: number): LessonPlan {
    const segments = (raw.segments || [])
      .filter((s) => s && s.title)
      .slice(0, 12)
      .map((s, i) => ({
        ...s,
        id: `seg_${String(i + 1).padStart(2, '0')}`,
        objective: s.objective || s.title,
        keyPoints: (s.keyPoints || []).map(String).filter(Boolean),
        newTerms: (s.newTerms || []).filter((t) => t && t.term).map((t) => ({ term: String(t.term), definition: String(t.definition || '') })),
        targetSeconds: Math.max(30, Number(s.targetSeconds) || targetSeconds / 8),
      }));
    if (segments.length < 4) {
      throw new Error(`Lesson plan has only ${segments.length} usable segments (need at least 4)`);
    }
    const total = segments.reduce((a, s) => a + s.targetSeconds, 0);
    for (const s of segments) s.targetSeconds = Math.round((s.targetSeconds / total) * targetSeconds);
    return {
      learningObjectives: (raw.learningObjectives || []).map(String),
      prerequisites: raw.prerequisites || [],
      misconceptions: raw.misconceptions || [],
      segments,
      recap: raw.recap || [],
      checkQuestions: raw.checkQuestions || [],
      nextClassHook: raw.nextClassHook,
    };
  }
}

/** Writes one segment (scene-by-scene narration + visuals); used inside the refinement loop. */
export class SegmentWriterAgent extends BaseAgent {
  constructor() {
    super('SegmentWriter', { role: 'writer', temperature: 0.6, maxTokens: 9000 });
  }

  public context(brief: ClassBrief): string {
    return `
${describeBrief(brief)}

KNOWLEDGE BASE CONTEXT (the ONLY source of facts; cite the <<labels>>):
${focusedKnowledge(brief, 7000)}

AVAILABLE ASSETS (diagram_presentation only, exact paths):
${brief.diagramAssets.slice(0, 10).join('\n') || '(none — use drawn visuals)'}
`.trim();
  }

  public async draft(brief: ClassBrief): Promise<VisualConcentrationData> {
    const seg = this.requireSegment(brief);
    console.log(`[SegmentWriter] ${brief.classId} ${seg.id} "${seg.title}" (${seg.targetSeconds}s ≈ ${targetWordCount(seg.targetSeconds)} words)`);
    const raw = await this.invokeJson<{ scenes: Scene[] }>(
      SEGMENT_WRITER_PROMPT,
      `${this.context(brief)}\n\n${this.task(brief)}`,
      [],
      SegmentWriterAgent.validScenes
    );
    return this.normalize(raw.scenes, brief);
  }

  public async revise(brief: ClassBrief, previous: VisualConcentrationData, repairPlan: string[]): Promise<VisualConcentrationData> {
    const seg = this.requireSegment(brief);
    console.log(`[SegmentWriter] Revising ${brief.classId} ${seg.id} with ${repairPlan.length} fixes...`);
    const raw = await this.invokeJson<{ scenes: Scene[] }>(
      SEGMENT_WRITER_PROMPT,
      `${this.context(brief)}

CURRENT DRAFT OF THIS SEGMENT:
${JSON.stringify({ segmentId: seg.id, scenes: previous.scenes }, null, 2)}

REVIEW PANEL REPAIR PLAN (apply every item; keep what was not criticised):
${repairPlan.map((f, i) => `${i + 1}. ${f}`).join('\n')}

${this.task(brief)}`,
      [],
      SegmentWriterAgent.validScenes
    );
    return this.normalize(raw.scenes, brief);
  }

  /** Restates the job after the long context, as a checklist small models can follow. */
  public task(brief: ClassBrief): string {
    const seg = this.requireSegment(brief);
    const pos = brief.segment!;
    const plan = brief.lessonPlan;
    return `YOUR TASK NOW: write segment ${seg.id} "${seg.title}" (${pos.index + 1} of ${pos.total}) as an engaging episode in this masterclass series.
Checklist:
- ${targetWordCount(seg.targetSeconds)} spoken words in total (±10%), 3-7 scenes, 20-70 words of narration per scene.
- Cover every key point: ${seg.keyPoints.join(' | ')}
- Worked example: ${seg.workedExample || 'none required'}
- Define these new terms in plain words: ${(seg.newTerms || []).map((t) => t.term).join(', ') || 'none'}
- Level: ${brief.level || 'Level 1'} — follow the LEVEL GUIDE; use only concepts the learner already has or that you define.
- Every scene has a "beat"; use at least four different beats; include one question to the learner and answer it.
- Sentences 8-20 words (never over 28); narration follows the on-screen items in order.
- Every scene except title/outro has "sources": the <<labels>> of the context blocks its facts come from. State nothing the context does not support.
- ${
      pos.index === 0
        ? 'FIRST segment: begin with a title scene, warm up by linking to earlier classes / homework (or orienting in the course roadmap if this is Class 1 / Course Intro), state the new challenge, and roadmap objectives.'
        : pos.index === pos.total - 1
        ? `LAST segment: cover the synthesis recap (${(plan?.recap || []).join('; ')}), ask the check questions (${(plan?.checkQuestions || []).map((c) => c.q).join(' / ')}), and end with an outro scene with a teaser/homework for: ${plan?.nextClassHook || brief.nextClassTitle || 'the next class'}.`
        : 'Middle segment: no title or outro scene. Catch the baton from the previous segment, motivate WHY this concept is needed before defining it, and end with a forward bridge.'
    }
- CONVERSATIONAL TEACHER DELIVERY: Speak with the engaging, warm, charismatic voice of a living masterclass teacher. Use natural spoken connectives and signposts ("Now, pause right here...", "Here is the twist that surprises most people:", "Notice what happens when..."). Banish all dry, robotic text-to-speech recitations and cold dictionary lists.
- CONTINUITY & MOTIVATION: ${
      pos.previousTail ? `pick up smoothly from: "${pos.previousTail}"` : 'open the class with a story-so-far connection to prior classes'
    }. Never drop a raw dictionary definition cold—always explain what problem breaks without this tool.

STRICT JSON OUTPUT REQUIREMENTS (MANDATORY):
- Return ONLY a single valid JSON object starting with '{' and ending with '}'.
- Begin output immediately with '{' and finish with '}'.
- Do NOT output any introductory text, markdown explanations, reasoning text outside reasoning tags, or trailing commentary.
- Must follow this exact schema: { "segmentId": "${seg.id}", "scenes": [...] }.`;
  }

  static validScenes(v: { scenes: Scene[] }): string | null {
    if (!Array.isArray(v?.scenes) || v.scenes.length < 2) return 'expected an object with a "scenes" array of 3-7 scene objects';
    const bad = v.scenes.findIndex((s) => !s || typeof s.type !== 'string');
    return bad >= 0 ? `scene ${bad + 1} has no "type"` : null;
  }

  private requireSegment(brief: ClassBrief): SegmentPlan {
    if (!brief.segment) throw new Error('SegmentWriterAgent needs brief.segment');
    return brief.segment.plan;
  }

  public normalize(scenes: Scene[] | undefined, brief: ClassBrief): VisualConcentrationData {
    const seg = this.requireSegment(brief);
    // Small models over-use bullet slides and ignore the rule. Keep the first slide; show any further
    // slide with points as a numbered, narration-synced steps visual (same words, same order).
    let slidesSeen = 0;
    const laidOut = (scenes || []).map((s) => {
      if (s.type !== 'slide') return s;
      slidesSeen++;
      const points = (s.points || []).filter(Boolean);
      if (slidesSeen === 1 || points.length < 2) return s;
      return { ...s, type: 'steps' as const, steps: points, points: undefined };
    });
    const clean = laidOut.map((s, i) => ({
      ...s,
      id: `${seg.id}_s${i + 1}`,
      narration: String(s.narration || '').trim(),
      section: seg.title,
      beat: s.beat ? String(s.beat).toLowerCase() : undefined,
      durationInSeconds: narrationSeconds(s.narration),
    }));
    return {
      classId: brief.classId,
      classTitle: brief.classTitle,
      moduleId: brief.moduleId,
      level: brief.level || '',
      targetDurationSeconds: seg.targetSeconds,
      theme: 'tech-dark',
      teacherVoice: 'en-US-ChristopherNeural',
      narrationScript: clean.map((s) => s.narration).join(' '),
      provenance: 'llm',
      scenes: clean,
    };
  }
}

/** Joins accepted segments into one class storyboard. */
export function assembleLecture(brief: ClassBrief, segments: VisualConcentrationData[]): VisualConcentrationData {
  const scenes = segments.flatMap((s) => s.scenes);
  return {
    classId: brief.classId,
    classTitle: brief.classTitle,
    moduleId: brief.moduleId,
    level: brief.level || '',
    targetDurationSeconds: brief.targetDurationSeconds,
    theme: 'tech-dark',
    teacherVoice: segments[0]?.teacherVoice || 'en-US-ChristopherNeural',
    narrationScript: scenes.map((s) => s.narration || '').join(' ').trim(),
    provenance: segments.some((s) => s.provenance !== 'llm' && s.provenance !== 'authored')
      ? 'template'
      : segments.every((s) => s.provenance === 'authored') ? 'authored' : 'llm',
    scenes,
  };
}
