import { AIMessage, BaseMessage, HumanMessage } from '@langchain/core/messages';
import type { ChatPromptTemplate } from '@langchain/core/prompts';
import { RunnableLambda, type Runnable } from '@langchain/core/runnables';
import { VisualConcentrationData } from '../agent/lectureScriptAgent.js';
import { LessonPlannerAgent, SegmentWriterAgent, narrationSeconds } from '../agentic/LectureAgents.js';
import { VALID_TYPES } from '../agentic/judges/SchemaValidator.js';
import { SPOKEN_WPM } from '../agentic/prompts.js';
import { describeBrief } from '../agentic/ScriptWriterAgent.js';
import { focusedKnowledge } from '../agentic/grounding.js';
import { ClassBrief, LessonPlan } from '../agentic/types.js';
import { goldExamples } from './goldExamples.js';
import { openRouterChat } from './openRouterModel.js';
import { PLANNER_TEMPLATE, PLAN_CRITIC_TEMPLATE, PLAN_REVISE_TEMPLATE, SEGMENT_TEMPLATE } from './templates.js';

/**
 * LangChain chains for the course pipeline: prompt template → OpenRouter model (reasoning on) → JSON → shape check.
 * Brief/context text comes from the same helpers the agentic pipeline uses, so both paths write identical JSON.
 */

type ChatModel = Runnable<BaseMessage[], BaseMessage>;
const writerModel = () => openRouterChat('writer') as unknown as ChatModel;
const judgeModel = () => openRouterChat('judge') as unknown as ChatModel;

/** Pulls the first balanced JSON object out of model output (handles <think> tags, fences and chatter). */
export function extractJson<T>(raw: string): T {
  // Strip reasoning/thinking tags emitted by models
  let text = raw.replace(/<think>[\s\S]*?<\/think>/gi, '').trim();

  // If wrapped in markdown code fence, extract fence content
  const fenceMatch = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenceMatch) {
    text = fenceMatch[1].trim();
  } else {
    text = text.replace(/```(?:json)?/gi, '').trim();
  }

  if (text.indexOf('{') === -1) throw new Error('reply contains no JSON object');

  // Try each '{' as a start; the first balanced segment that parses wins.
  for (let start = text.indexOf('{'); start !== -1; start = text.indexOf('{', start + 1)) {
    let depth = 0;
    let inString = false;
    let escaped = false;
    for (let i = start; i < text.length; i++) {
      const ch = text[i];
      if (inString) {
        if (escaped) escaped = false;
        else if (ch === '\\') escaped = true;
        else if (ch === '"') inString = false;
        continue;
      }
      if (ch === '"') inString = true;
      else if (ch === '{') depth++;
      else if (ch === '}' && --depth === 0) {
        try {
          return JSON.parse(text.slice(start, i + 1)) as T;
        } catch {
          break;
        }
      }
    }
  }
  throw new Error('reply contains no valid JSON object');
}

function replyText(msg: BaseMessage): string {
  const c = msg.content;
  return typeof c === 'string' ? c : c.map((p: any) => (typeof p === 'string' ? p : p?.text || '')).join('');
}

type Check<T> = (value: T, vars: Record<string, unknown>) => string | null;

/**
 * template + variables → model → JSON → shape check. A reply that is not valid JSON or has the wrong shape is
 * sent back with the error so the model can repair it, before the chain fails.
 * `soft` problems (e.g. length off target) are also sent back, but once the repairs run out the reply is
 * returned anyway and the hard gate decides.
 */
export function jsonChain<T>(template: ChatPromptTemplate, model: ChatModel, check: Check<T>, repairs = 2, soft?: Check<T>) {
  return RunnableLambda.from(async (vars: Record<string, unknown>): Promise<T> => {
    const messages: BaseMessage[] = await template.formatMessages(vars);
    for (let attempt = 0; ; attempt++) {
      const text = replyText(await model.invoke(messages));
      let problem: string | null;
      let softOnly = false;
      let value: T | undefined;
      try {
        value = extractJson<T>(text);
        problem = check(value, vars);
        if (!problem && soft) softOnly = !!(problem = soft(value, vars));
      } catch (err: any) {
        problem = err?.message || String(err);
      }
      if (!problem) return value as T;
      if (attempt >= repairs) {
        if (softOnly) return value as T;
        throw new Error(`invalid JSON reply: ${problem}`);
      }
      console.warn(`   ↩️  reply rejected (${problem}); asking for a corrected JSON`);
      messages.push(
        new AIMessage(text),
        new HumanMessage(
          `That reply is not usable: ${problem}. Return ONLY the corrected, valid JSON object starting directly with '{' and ending with '}'. Do NOT wrap in markdown or add explanations.`
        )
      );
    }
  });
}

const planShape = (p: LessonPlan) =>
  Array.isArray(p?.segments) && p.segments.length >= 4 ? null : `expected a "segments" array of 6-9 items (got ${Array.isArray(p?.segments) ? p.segments.length : 'none'})`;

interface PlanReview {
  verdict: 'accept' | 'revise';
  issues: Array<{ segmentId?: string | null; severity: string; problem: string; fix: string }>;
}

/**
 * Lesson planner with a review round: plan (writer model) → critique (judge model, different from the writer)
 * → revise once if the critic found critical/major issues. Returns the normalised plan.
 */
export function plannerChain(options: { critique?: boolean } = {}) {
  const draft = jsonChain<LessonPlan>(PLANNER_TEMPLATE, writerModel(), planShape);
  const critic = jsonChain<PlanReview>(PLAN_CRITIC_TEMPLATE, judgeModel(), (r) => (Array.isArray(r?.issues) ? null : 'expected an "issues" array'));
  const revise = jsonChain<LessonPlan>(PLAN_REVISE_TEMPLATE, writerModel(), planShape);

  return RunnableLambda.from(async (brief: ClassBrief): Promise<LessonPlan> => {
    const segmentCount = Math.min(9, Math.max(4, Math.round(brief.targetDurationSeconds / 70)));
    const vars = {
      brief: describeBrief({ ...brief, lessonPlan: undefined, segment: undefined }),
      knowledge: focusedKnowledge(brief, 14000),
      segmentCount,
      targetSeconds: brief.targetDurationSeconds,
      classId: brief.classId,
      classTitle: brief.classTitle,
    };
    console.log(`📐 [${brief.classId}] Planning (${segmentCount} segments, ${Math.round(brief.targetDurationSeconds / 60)} min)...`);
    let plan = LessonPlannerAgent.normalize(await draft.invoke(vars), brief.targetDurationSeconds);
    if (options.critique === false) return plan;

    const review = await critic.invoke({ ...vars, plan: JSON.stringify(plan, null, 1) });
    const serious = review.issues.filter((i) => i.severity === 'critical' || i.severity === 'major');
    console.log(`🧐 [${brief.classId}] Plan review: ${review.verdict} (${serious.length} critical/major, ${review.issues.length - serious.length} minor)`);
    if (!serious.length) return plan;
    serious.forEach((i) => console.log(`     [${i.severity}] ${i.segmentId || 'plan'}: ${i.problem}`));
    const issues = serious.map((i, n) => `${n + 1}. [${i.severity}] ${i.segmentId || 'whole plan'}: ${i.problem} → ${i.fix}`).join('\n');
    plan = LessonPlannerAgent.normalize(await revise.invoke({ ...vars, plan: JSON.stringify(plan, null, 1), issues }), brief.targetDurationSeconds);
    console.log(`✏️  [${brief.classId}] Plan revised`);
    return plan;
  });
}

type SegmentInput = { brief: ClassBrief; previous?: VisualConcentrationData; fixes?: string[] };

/**
 * Segment writer: one segment brief → storyboard, with published hand-written segments as references.
 * With `previous` + `fixes` it revises that draft instead, changing only what the fixes name.
 */
export function segmentChain() {
  const helper = new SegmentWriterAgent();
  const chain = jsonChain<{ scenes: any[] }>(
    SEGMENT_TEMPLATE,
    writerModel(),
    (v) => SegmentWriterAgent.validScenes(v) || sceneTypeProblem(v.scenes) || roboticPauseProblem(v.scenes),
    2,
    // Length is checked here, before the judges: a cheap repair round instead of a full gate + judge attempt.
    (v, vars) => lengthProblem(v.scenes, vars.targetSeconds as number)
  );
  return RunnableLambda.from(async ({ brief, previous, fixes }: SegmentInput): Promise<VisualConcentrationData> => {
    const task = previous
      ? `PREVIOUS DRAFT of this segment:
${JSON.stringify({ segmentId: brief.segment!.plan.id, scenes: previous.scenes }, null, 2)}

REQUIRED FIXES (apply every one; keep everything else that already works):
${(fixes || []).map((f, i) => `${i + 1}. ${f}`).join('\n')}

${helper.task(brief)}`
      : helper.task(brief);
    const raw = await chain.invoke({
      context: helper.context(brief),
      gold: goldExamples(brief.classId) || '(none available)',
      task,
      targetSeconds: brief.segment!.plan.targetSeconds,
    });
    return { ...helper.normalize(raw.scenes.map(coerceType), brief), provenance: 'llm' };
  });
}

const typeList = () => [...VALID_TYPES].join(', ');

/** Invented scene types ("check", "quiz", …) are a hard-gate failure; ask for a real one first. */
function sceneTypeProblem(scenes: any[]): string | null {
  const bad = [...new Set(scenes.map((s) => s.type).filter((t) => !VALID_TYPES.has(t)))];
  return bad.length ? `scene type(s) ${bad.map((t) => `"${t}"`).join(', ')} do not exist; "type" must be one of: ${typeList()} (a check question is a "slide" with beat "check")` : null;
}

/** Robotic pause commands degrade masterclass quality; enforce natural professor dialogue. */
function roboticPauseProblem(scenes: any[]): string | null {
  for (const s of scenes) {
    if (/\bpause\s*:/i.test(s?.narration || '') || /\bpause and predict\b/i.test(s?.narration || '') || /\bpause and think\b/i.test(s?.narration || '')) {
      return `narration contains robotic pause commands ("Pause: ..."). Replace with natural conversational dialogue ("Notice what happens when...", "Before moving ahead, consider this key question...")`;
    }
  }
  return null;
}

/** Last resort after the repair: an unknown type with points becomes a slide, so one bad label cannot sink a segment. */
function coerceType(scene: any) {
  if (VALID_TYPES.has(scene?.type)) return scene;
  return { ...scene, type: 'slide', beat: scene.beat || scene.type, points: scene.points || scene.steps || [] };
}

/** Spoken length the same way the gate measures it (per-scene narration seconds); off by more than 12% → repair. */
function lengthProblem(scenes: any[], targetSeconds: number): string | null {
  if (!targetSeconds) return null;
  const total = scenes.reduce((a, s) => a + narrationSeconds(s.narration), 0);
  const drift = (total - targetSeconds) / targetSeconds;
  if (Math.abs(drift) <= 0.12) return null;
  const words = scenes.reduce((a, s) => a + String(s.narration || '').split(/\s+/).filter(Boolean).length, 0);
  // Each scene costs about one second beyond its words, so the word budget leaves room for that.
  const budget = Math.round(((targetSeconds - scenes.length) / 60) * SPOKEN_WPM);
  return `the narration runs ${total}s but this segment has ${targetSeconds}s: you wrote ${words} words, write about ${budget} words in total (${drift > 0 ? 'cut' : 'add'} ${Math.abs(words - budget)} words; keep every scene, item and fact)`;
}
