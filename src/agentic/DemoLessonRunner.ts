import fs from 'fs';
import path from 'path';
import { OUTPUT_DIR, ROOT_DIR } from '../utils/paths.js';
import { readJson, writeJsonAtomic } from '../utils/jsonStore.js';
import { JobQueueEngine } from '../engine/jobQueue.js';
import { WorkerPool } from '../workers/WorkerPool.js';
import { LectureProducer } from './LectureProducer.js';
import { stripBranding } from './branding.js';
import { ClassBrief, DEFAULT_LOOP_CONFIG, LessonPlan, LoopConfig } from './types.js';

/**
 * Runs one demo lesson defined in demos/lessons/<name>.json:
 *   brief from the lesson's verbatim source excerpts (no other knowledge) →
 *   plan → segment write/judge loops → coherence review → (only if accepted) render →
 *   output/<outputFile>, plus storyboard.md / script.md / generation.json in demos/<id>/.
 */
export interface DemoLesson {
  id: string;
  outputFile: string;
  level: string;
  moduleId: string;
  moduleTitle: string;
  title: string;
  learningObjective: string;
  targetDurationSeconds: number;
  requiredPriorKnowledge: string[];
  include: string[];
  excludeTerms: string[];
  requirements: string[];
  sources: Array<{ label: string; reference: string; text: string }>;
}

export function loadLesson(file: string): DemoLesson {
  const abs = path.isAbsolute(file) ? file : path.resolve(ROOT_DIR, file);
  if (!fs.existsSync(abs)) throw new Error(`Lesson file not found: ${abs}`);
  const lesson = JSON.parse(fs.readFileSync(abs, 'utf-8')) as DemoLesson;
  const missing = ['id', 'outputFile', 'level', 'title', 'learningObjective', 'targetDurationSeconds', 'include', 'sources'].filter(
    (k) => !(lesson as any)[k] || (Array.isArray((lesson as any)[k]) && !(lesson as any)[k].length)
  );
  if (missing.length) throw new Error(`Lesson ${abs} is missing: ${missing.join(', ')}`);
  if (lesson.sources.some((s) => !/^Slide \d+$/.test(s.label))) throw new Error('Every source label must look like "Slide N"');
  return lesson;
}

export function lessonBrief(lesson: DemoLesson): ClassBrief {
  return {
    moduleId: lesson.moduleId,
    moduleTitle: lesson.moduleTitle,
    level: lesson.level,
    classId: lesson.id,
    classTitle: lesson.title,
    targetDurationSeconds: lesson.targetDurationSeconds,
    // Only the lesson's excerpts: citations can only point at these slides.
    knowledgeContent: stripBranding(lesson.sources.map((s) => `[${s.label}]: ${s.text}`).join('\n\n')),
    diagramAssets: [],
    priorClasses: [],
    scope: `${lesson.title} — ${lesson.sources.map((s) => s.reference).join('; ')}`,
    lesson: {
      objective: lesson.learningObjective,
      priorKnowledge: lesson.requiredPriorKnowledge || [],
      include: lesson.include,
      requirements: lesson.requirements || [],
    },
    excludedTerms: lesson.excludeTerms || [],
  };
}

function exportDocs(lesson: DemoLesson, dir: string, outcome: any, plan: LessonPlan | null) {
  const data = outcome.best?.data;
  if (!data) return;
  const c = outcome.best.consensus;
  const lines: string[] = [
    `# Storyboard — ${lesson.title}`,
    '',
    `- **Level:** ${lesson.level}`,
    `- **Learning objective:** ${lesson.learningObjective}`,
    `- **Sources:** ${lesson.sources.map((s) => s.reference).join('; ')}`,
    `- **Review:** ${outcome.accepted ? 'ACCEPTED' : 'NOT ACCEPTED'} — quality ${c.qualityScore}, confidence ${c.confidence}`,
    '',
  ];
  if (plan) {
    lines.push('## Lesson plan', '', `Objectives: ${plan.learningObjectives.join(' · ')}`, '');
    if (plan.checkQuestions?.length) lines.push('Check questions: ' + plan.checkQuestions.map((q) => `**${q.q}** → ${q.a}`).join(' · '), '');
  }
  lines.push('## Scenes', '', '| # | Section | Beat | Visual | On-screen | Narration | Sources |', '|---|---|---|---|---|---|---|');
  data.scenes.forEach((s: any, i: number) => {
    const onScreen = [
      s.title || s.heading || s.headline,
      s.subheading || s.subtitle || s.subtext,
      s.formula,
      s.explanation,
      ...(s.points || []),
      ...(s.steps || []),
      ...(s.leftPoints || []).map((p: string) => `L: ${p}`),
      ...(s.rightPoints || []).map((p: string) => `R: ${p}`),
      ...(s.bars || []).map((b: any) => `${b.label} = ${b.value}`),
      ...(s.plotPoints || []).map((p: any) => `${p.label} at (${p.re}, ${p.im})`),
      s.caption,
    ]
      .filter(Boolean)
      .join(' · ')
      .replace(/\|/g, '∣');
    lines.push(
      `| ${i + 1} | ${s.section || ''} | ${s.beat || ''} | ${s.type} | ${onScreen} | ${String(s.narration || '').replace(/\|/g, '∣')} | ${(s.sources || []).join(', ')} |`
    );
  });
  fs.writeFileSync(path.join(dir, 'storyboard.md'), lines.join('\n') + '\n', 'utf-8');
  const script = data.scenes.map((s: any, i: number) => `${i + 1}. [${s.type}] ${s.narration || ''}`).join('\n\n');
  fs.writeFileSync(path.join(dir, 'script.md'), `# Narration script — ${lesson.title}\n\n${script}\n`, 'utf-8');
}

export async function runDemoLesson(file: string, options: { force?: boolean; render?: boolean; loop?: Partial<LoopConfig> } = {}) {
  const lesson = loadLesson(file);
  const dir = path.resolve(ROOT_DIR, 'demos', lesson.id);
  fs.mkdirSync(dir, { recursive: true });
  const brief = lessonBrief(lesson);
  console.log(`\n🎓 Demo lesson ${lesson.id}: "${lesson.title}" (${lesson.level}, ${lesson.targetDurationSeconds}s)`);
  console.log(`   Sources: ${lesson.sources.map((s) => s.label).join(', ')} | excluded terms: ${lesson.excludeTerms.length}`);

  const config: LoopConfig = { ...DEFAULT_LOOP_CONFIG, maxIterations: 4, ...options.loop };
  const outcome = await new LectureProducer(config, path.join(dir, 'checkpoint'), options.force).run(brief);
  if (outcome.llmUnavailable) {
    console.warn(`⏸️  ${outcome.stopReason} — nothing rendered. Start Ollama / check models and run again.`);
    return { accepted: false, video: null };
  }
  const plan = readJson<LessonPlan | null>(path.join(dir, 'checkpoint', 'lesson_plan.json'), null);
  exportDocs(lesson, dir, outcome, plan);
  writeJsonAtomic(path.join(dir, 'generation.json'), {
    lessonFile: file,
    accepted: outcome.accepted,
    stopReason: outcome.stopReason,
    consensus: outcome.best?.consensus && {
      qualityScore: outcome.best.consensus.qualityScore,
      confidence: outcome.best.consensus.confidence,
      reasons: outcome.best.consensus.reasons,
      judges: outcome.best.consensus.reports.map((r: any) => ({ judge: r.judge, score: r.score, confidence: r.confidence })),
    },
    generatedAt: new Date().toISOString(),
  });
  if (!outcome.accepted) {
    console.warn(`⛔ ${lesson.id} not accepted: ${outcome.stopReason}. No video rendered (see demos/${lesson.id}/).`);
    return { accepted: false, video: null };
  }
  console.log(`✅ ${lesson.id} accepted — quality ${outcome.best.consensus.qualityScore}. Storyboard: demos/${lesson.id}/storyboard.md`);
  if (options.render === false) return { accepted: true, video: null };

  const queue = new JobQueueEngine();
  queue.enqueueJob(
    {
      jobId: `job_${lesson.id}`,
      moduleId: lesson.moduleId,
      moduleTitle: lesson.moduleTitle,
      level: lesson.level,
      classId: lesson.id,
      classTitle: lesson.title,
      targetDurationSeconds: lesson.targetDurationSeconds,
      confidenceScore: Math.round(outcome.best.consensus.confidence * 100),
      qualityScore: outcome.best.consensus.qualityScore,
      maxRetries: 3,
      visualData: outcome.best.data,
      ttsConfig: { provider: 'microsoft-neural', voice: 'en-US-ChristopherNeural', rate: '+0%', pitch: '+0Hz' },
      renderConfig: { width: 1920, height: 1080, fps: 30 },
    },
    true
  );
  await new WorkerPool().run({ concurrency: 1, maxJobs: 1 });
  const master = path.join(OUTPUT_DIR, `${lesson.id}_master_lecture.mp4`);
  if (!fs.existsSync(master)) {
    console.warn(`⛔ Render for ${lesson.id} did not produce a video (see the run log).`);
    return { accepted: true, video: null };
  }
  const out = path.join(OUTPUT_DIR, lesson.outputFile);
  fs.renameSync(master, out);
  const raw = path.join(OUTPUT_DIR, `${lesson.id}_raw.mp4`);
  if (fs.existsSync(raw)) fs.unlinkSync(raw);
  console.log(`🎬 ${path.relative(ROOT_DIR, out)}`);
  return { accepted: true, video: out };
}
