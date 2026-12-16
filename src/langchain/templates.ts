import { ChatPromptTemplate } from '@langchain/core/prompts';
import {
  AUTHORING_CRAFT,
  CURRICULUM_ROADMAP_CONTEXT,
  LESSON_PLANNER_PROMPT,
  PLAN_CRITIC_PROMPT,
  SEGMENT_WRITER_PROMPT,
} from '../agentic/prompts.js';

/**
 * LangChain prompt templates for the course pipeline. The rule text itself lives in src/agentic/prompts.ts
 * (one place for every agent); these templates only arrange it and mark the variable slots.
 *
 * Mustache format: the prompts contain literal JSON braces, which f-string templates would treat as variables.
 * Triple braces insert values verbatim (LangChain disables HTML escaping anyway).
 */
const mustache = { templateFormat: 'mustache' as const };

/** Variables: brief, knowledge, segmentCount, targetSeconds, classId, classTitle. */
export const PLANNER_TEMPLATE = ChatPromptTemplate.fromMessages(
  [
    ['system', `${LESSON_PLANNER_PROMPT}\n\n${CURRICULUM_ROADMAP_CONTEXT}`],
    [
      'human',
      `{{{brief}}}

KNOWLEDGE BASE CONTEXT (PPTX slides + lecture notes; the ONLY source of facts; labels like <<Slide 241>> are citations):
{{{knowledge}}}

YOUR TASK NOW: design class {{classId}} "{{{classTitle}}}" for a total of {{targetSeconds}} seconds as an episode of an unfolding masterclass series.
Think it through first: which concepts does the context teach, in what order does a learner need them, what intuitive mental models make them obvious, which worked examples does the context give, and which drawn visual shows each idea best? Then write the plan.

Checklist:
- 3-5 measurable objectives.
- Exactly {{segmentCount}} segments whose targetSeconds sum to {{targetSeconds}}.
- Series continuity & episodic flow:
  * Segment 1 = hook + warm-up connecting to earlier classes (recalling the story so far or previous homework) + learning objectives.
  * Middle segments = NO cold dictionary definitions. Every segment must motivate WHY the concept is required (the problem it solves), develop intuition before formalism, provide worked numbers, and bridge to the next segment.
  * At least two segments with fully worked numeric examples.
  * Final segment = synthesis recap of the journey + 2 check questions + teaser/homework for the next class.
- Grounding: every key point is a precise, correct statement from the context, with its citation.

MANDATORY OUTPUT REQUIREMENT:
- Return ONLY the raw JSON object starting with '{' and ending with '}'.
- Do NOT output any preamble, markdown fences, notes, or commentary.`,
    ],
  ],
  mustache
);

/** Variables: brief, knowledge, plan (JSON). */
export const PLAN_CRITIC_TEMPLATE = ChatPromptTemplate.fromMessages(
  [
    ['system', PLAN_CRITIC_PROMPT],
    [
      'human',
      `{{{brief}}}

KNOWLEDGE BASE CONTEXT:
{{{knowledge}}}

LESSON PLAN TO REVIEW:
{{{plan}}}

Review it now.
MANDATORY OUTPUT REQUIREMENT:
- Return ONLY the raw JSON verdict object { "verdict": "accept", "issues": [...] }.
- Start immediately with '{' and end with '}'. No conversational chatter or markdown fences.`,
    ],
  ],
  mustache
);

/** Variables: brief, knowledge, plan (JSON), issues (numbered list). Reuses the planner's system prompt. */
export const PLAN_REVISE_TEMPLATE = ChatPromptTemplate.fromMessages(
  [
    ['system', LESSON_PLANNER_PROMPT],
    [
      'human',
      `{{{brief}}}

KNOWLEDGE BASE CONTEXT:
{{{knowledge}}}

YOUR CURRENT PLAN:
{{{plan}}}

A curriculum reviewer found these problems. Fix every critical and major one; keep what already works.
Ensure segment 1 has a warm-up connecting to earlier classes, every middle segment explicitly motivates why the concept is needed before defining it, and the final segment provides a synthesis recap and next-class teaser:
{{{issues}}}

Keep exactly {{segmentCount}} segments summing to {{targetSeconds}} seconds.
MANDATORY OUTPUT REQUIREMENT:
- Return ONLY the corrected raw JSON plan.
- Start directly with '{' and end with '}'. No markdown code fences, notes, or chatter.`,
    ],
  ],
  mustache
);

/** Variables: context (brief + knowledge + assets), gold (reference segments), task. */
export const SEGMENT_TEMPLATE = ChatPromptTemplate.fromMessages(
  [
    ['system', `${SEGMENT_WRITER_PROMPT}\n\n${AUTHORING_CRAFT}\n\n${CURRICULUM_ROADMAP_CONTEXT}`],
    [
      'human',
      `{{{context}}}

REFERENCE SEGMENTS FROM PUBLISHED CLASSES (match their sync, pacing, spoken math and visual density; not their topic):
{{{gold}}}

{{{task}}}

Before answering, plan silently:
1. SERIES FLOW: If this is the opening segment, warm up by linking to what previous classes established (or orienting in the course roadmap for Class 1). If a middle segment, catch the baton from the previous segment's ending, state WHY this new tool is needed before defining it, and end with a bridge to the next step.
2. CONVERSATIONAL TEACHER VOICE: write with human warmth and lively masterclass delivery. Use engaging spoken connectives ("Now, look closely at this...", "Here is the twist that surprises most people:", "Notice what happens when..."). Banish stiff robot recitations, cold bullet dumps, and formulaic "Pause: ..." prompts. Speak as a thoughtful live professor guiding the student.
3. 5-STEP PEDAGOGICAL MOVE: Problem/Motivation first -> Relatable Intuition/Analogy -> Step-by-Step Formalism & Derivation -> Interactive Visual/Circuit -> Practical Reflection or Concrete Code.
4. MULTIMODAL SYNC: list on-screen items, write one spoken sentence per item in that exact order (≤ 6 words per on-screen item, conversational speech in narration).
5. ACCURACY & TIMING: recompute every number, ensure word count matches target length, and verify every claim against cited knowledge blocks.

MANDATORY OUTPUT REQUIREMENT:
- Output MUST be strictly valid raw JSON starting with '{' and ending with '}'.
- Do NOT output any introductory or concluding text, reasoning notes, markdown explanations, or commentary.
- Return ONLY { "segmentId": "...", "scenes": [...] }.`,
    ],
  ],
  mustache
);
