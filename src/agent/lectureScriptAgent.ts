import { getLLM } from './videoAgent.js';
import { LECTURE_SCRIPT_DIRECTOR_PROMPT } from './lecturePrompts.js';

export interface VisualConcentrationData {
  classId: string;
  classTitle: string;
  moduleId: string;
  level: string;
  targetDurationSeconds: number;
  theme: string;
  teacherVoice: string;
  narrationScript: string;
  /** 'template' = offline fallback written without an LLM; never publishable. 'authored' = course_content/ (see authored.ts). */
  provenance?: 'llm' | 'authored' | 'template';
  scenes: Array<{
    id: string;
    type:
      | 'title'
      | 'slide'
      | 'outro'
      | 'math_formula'
      | 'diagram_presentation'
      | 'code_snippet'
      | 'circuit'
      | 'bloch'
      | 'bar_chart'
      | 'matrix'
      | 'comparison'
      | 'steps'
      | 'complex_plane'
      | 'measurement';
    /** What the teacher says while this scene is on screen (lecture mode). */
    narration?: string;
    /** Sentence timings (seconds from scene start), filled in by the voiceover step. */
    cues?: Array<{ start: number; end: number; text: string }>;
    /** Lecture section (segment title) shown in the on-screen header. */
    section?: string;
    /** Teaching purpose of the scene: hook | define | intuition | formal | example | check | recap. */
    beat?: string;
    /** Knowledge-base blocks this scene's facts come from, e.g. ["Slide 241", "Notes p16"]. */
    sources?: string[];
    durationInSeconds: number;
    theme?: string;
    title?: string;
    subtitle?: string;
    badge?: string;
    heading?: string;
    subheading?: string;
    points?: string[];
    metricNumber?: string;
    metricLabel?: string;
    formula?: string;
    explanation?: string;
    assetPath?: string;
    caption?: string;
    code?: string;
    language?: string;
    headline?: string;
    subtext?: string;
    callToAction?: string;
    // programmatic visuals
    qubits?: number;
    gates?: Array<{ gate: string; target: number; control?: number; step?: number }>;
    thetaDeg?: number;
    phiDeg?: number;
    fromThetaDeg?: number;
    fromPhiDeg?: number;
    stateLabel?: string;
    bars?: Array<{ label: string; value: number }>;
    yLabel?: string;
    name?: string;
    rows?: string[][];
    leftTitle?: string;
    leftPoints?: string[];
    rightTitle?: string;
    /** measurement: outcome probabilities (sum to 1) and the number of runs to quote. */
    outcomes?: Array<{ label: string; probability: number }>;
    shots?: number;
    rightPoints?: string[];
    steps?: string[];
    plotPoints?: Array<{ label: string; re: number; im: number }>;
  }>;
}

export async function generateLectureScriptAndVisuals(params: {
  moduleId: string;
  classId: string;
  classTitle: string;
  knowledgeContent: string;
  extractedImages?: string[];
  targetDurationSeconds?: number;
  repairInstructions?: string;
}): Promise<VisualConcentrationData> {
  const targetDuration = params.targetDurationSeconds || 45;

  const userPrompt = `
Generate the complete Class Lecture Script and Visual Concentration JSON for:
- Module: ${params.moduleId}
- Class ID: ${params.classId}
- Class Title: ${params.classTitle}
- Target Video Duration: ${targetDuration} seconds

AVAILABLE KNOWLEDGE BASE CONTEXT (From PPTX Slides & Lecture Notes):
${params.knowledgeContent.slice(0, 3000)}

AVAILABLE EXTRACTED DIAGRAM ASSETS:
${(params.extractedImages || []).slice(0, 5).join('\n') || 'None'}

${
  params.repairInstructions
    ? `⚠️ PEER REVIEW REPAIR INSTRUCTIONS (Must fix the following defects from the previous attempt):\n${params.repairInstructions}\n`
    : ''
}

Remember:
- Create 4 to 6 diverse, engaging scenes (including math formulas and extracted diagrams if available).
- Keep bullet points to concise, high-contrast chips (3-5 words each). Never use paragraphs in slides.
- Write fast-paced, natural teacher narration (~170 wpm).
- Return ONLY valid JSON matching the Visual Concentration schema.
`.trim();

  let maxAttempts = 3;
  let lastError: any = null;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      console.log(`[Script Agent] Generating visual concentration & script for ${params.classId} (Attempt ${attempt}/${maxAttempts})...`);
      const llm = getLLM();

      const response = await llm.invoke([
        { role: 'system', content: LECTURE_SCRIPT_DIRECTOR_PROMPT },
        { role: 'user', content: userPrompt },
      ]);

      if (!response || !response.content) {
        throw new Error('Empty response from LLM provider.');
      }

      let rawContent = typeof response.content === 'string' ? response.content.trim() : JSON.stringify(response.content);

      if (rawContent.startsWith('```')) {
        rawContent = rawContent.replace(/^```(json)?\n?/, '').replace(/\n?```$/, '').trim();
      }

      const data: VisualConcentrationData = JSON.parse(rawContent);

      // Normalize scene durations to ensure numbers
      data.scenes = (data.scenes || []).map((s: any) => ({
        ...s,
        durationInSeconds: Number(s.durationInSeconds) || Number(s.duration) || 6,
      }));

      if (!data.narrationScript || data.scenes.length === 0) {
        throw new Error('Incomplete visual concentration schema.');
      }

      return data;
    } catch (err: any) {
      lastError = err;
      console.warn(`[Script Agent Retry] LLM invocation blip on ${params.classId}: ${err?.message || err}. Retrying in ${attempt * 2}s...`);
      if (attempt < maxAttempts) {
        await new Promise((r) => setTimeout(r, attempt * 2000));
      }
    }
  }

  // Fallback template generator if API provider is temporarily down
  console.warn(`[Script Agent Fallback] Provider failed after ${maxAttempts} attempts. Synthesizing structured fallback visual concentration for ${params.classId}...`);
  return generateFallbackVisualData(params);
}

function generateFallbackVisualData(params: {
  moduleId: string;
  classId: string;
  classTitle: string;
  knowledgeContent: string;
  extractedImages?: string[];
  targetDurationSeconds?: number;
}): VisualConcentrationData {
  const targetDuration = params.targetDurationSeconds || 45;
  const diagramAsset = params.extractedImages?.[0] || 'assets/extracted/B1/images/diagram_slide_241_0.png';

  return {
    classId: params.classId,
    classTitle: params.classTitle,
    moduleId: params.moduleId,
    level: 'Foundations',
    targetDurationSeconds: targetDuration,
    theme: 'quantum_dark',
    teacherVoice: 'en-US-ChristopherNeural',
    narrationScript: `Welcome to this masterclass on ${params.classTitle}. In this lesson, we explore the essential mathematical structures and quantum mechanics principles that govern physical systems. Notice how superposition, probability amplitudes, and unitary transformations provide computational power that classical computers cannot replicate. Keep these fundamental laws in mind as we analyze the circuit diagram on screen. Excellent work mastering this core quantum concept!`,
    scenes: [
      {
        id: 'scene_1',
        type: 'title',
        durationInSeconds: 6,
        title: params.classTitle,
        subtitle: `Module ${params.moduleId}: Core Architecture`,
        badge: 'QUANTUM MASTERCLASS',
      },
      {
        id: 'scene_2',
        type: 'slide',
        durationInSeconds: 8,
        heading: 'Foundational Principles',
        subheading: 'Core Mathematical Properties',
        points: ['State Space Structure', 'Unitary Transformation', 'Measurement Projection'],
        metricNumber: '2ⁿ',
        metricLabel: 'State Dimensionality',
      },
      {
        id: 'scene_3',
        type: 'math_formula',
        durationInSeconds: 9,
        heading: 'Formal Mathematical Definition',
        formula: '|ψ⟩ = Σ cᵢ |i⟩,  where Σ |cᵢ|² = 1',
        explanation: 'Probability normalization constraint in Hilbert space.',
        points: ['Complex Amplitude Bounds', 'Orthogonal Basis Vectors'],
      },
      {
        id: 'scene_4',
        type: 'diagram_presentation',
        durationInSeconds: 12,
        heading: 'Visualizing Quantum State Evolution',
        subheading: 'Topological and Geometric Representation',
        assetPath: diagramAsset,
        caption: 'Geometric visualization of state transformations and phase relations.',
        points: ['Continuous Unitary Rotation', 'Basis Vector Projection'],
      },
      {
        id: 'scene_5',
        type: 'outro',
        durationInSeconds: 6,
        headline: 'Concept Mastered',
        subtext: `Next Lecture: Advanced Quantum Applications`,
        callToAction: 'Review the mathematical derivations before proceeding.',
      },
    ],
  };
}
