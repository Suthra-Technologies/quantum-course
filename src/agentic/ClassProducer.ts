import fs from 'fs';
import path from 'path';
import { ROOT_DIR } from '../utils/paths.js';
import { readJson, writeJsonAtomic } from '../utils/jsonStore.js';
import { VisualConcentrationData } from '../agent/lectureScriptAgent.js';
import type { CurriculumModuleManifest } from '../agent/curriculumMasterAgent.js';
import { CheckpointManager } from '../engine/checkpointEngine.js';
import { authoredHash } from './authored.js';
import { JobQueueEngine, RenderJob } from '../engine/jobQueue.js';
import { extractKnowledgeModuleTool } from '../tools/knowledgeExtractorTool.js';
import { pullClassKnowledgeContext } from '../tools/classContextPullerTool.js';
import { CourseMemory } from './CourseMemory.js';
import { stripBranding } from './branding.js';
import { RefinementLoop } from './RefinementLoop.js';
import { LectureProducer } from './LectureProducer.js';
import { sectionModule } from '../agent/sectionCatalog.js';

/** Classes at least this long are produced as planned multi-segment lectures. */
export const LECTURE_MODE_MIN_SECONDS = 180;
import { ClassBrief, ConsensusResult, DEFAULT_LOOP_CONFIG, LoopConfig } from './types.js';

export const REVIEW_DIR = path.resolve(ROOT_DIR, 'lectures_workspace/review');

export interface ProduceOptions {
  loop?: Partial<LoopConfig>;
  force?: boolean;
  /** Enqueue the best candidate even when the panel did not accept it (published as needs_review). */
  allowBestEffort?: boolean;
}

export interface ProduceResult {
  classId: string;
  accepted: boolean;
  qualityScore: number;
  confidence: number;
  iterations: number;
  job?: RenderJob;
  resumed: boolean;
  /** No LLM was available; nothing was saved and the class should be retried later. */
  llmUnavailable?: boolean;
}

/** Produces one class: context → autonomous refinement loop → memory → render job. */
export class ClassProducer {
  private readonly queue = new JobQueueEngine();

  public async produce(module: CurriculumModuleManifest, classIndex: number, options: ProduceOptions = {}): Promise<ProduceResult> {
    const cls = module.classes[classIndex];
    const config: LoopConfig = { ...DEFAULT_LOOP_CONFIG, ...options.loop };
    const checkpoint = new CheckpointManager(cls.classId);
    const memory = new CourseMemory(module.moduleId);
    const visualPath = path.join(checkpoint.getDirectory(), 'visual_concentration.json');
    const tracePath = path.join(checkpoint.getDirectory(), 'loop_trace.json');
    const state = checkpoint.loadState();

    // Resume: an accepted storyboard that still clears the current bar is not regenerated.
    // A storyboard made for an earlier definition of the class (title or authored files changed) is stale.
    if (
      !options.force &&
      state?.classTitle === cls.title &&
      state?.authoredHash === authoredHash(module.moduleId, cls.classId) &&
      state?.consensus?.accepted &&
      state.consensus.qualityScore >= config.minQuality &&
      fs.existsSync(visualPath)
    ) {
      console.log(`⚡ [${cls.classId}] Resuming accepted storyboard (quality ${state.consensus.qualityScore})`);
      const data = readJson<VisualConcentrationData>(visualPath, null as any);
      memory.record(data, state.consensus.qualityScore);
      const trace = readJson<any>(tracePath, null);
      const job = this.enqueue(module, classIndex, data, trace?.consensus, state.consensus.iterations, false);
      return { classId: cls.classId, accepted: true, qualityScore: state.consensus.qualityScore, confidence: state.consensus.confidence, iterations: state.consensus.iterations, job, resumed: true };
    }

    const brief = await this.buildBrief(module, classIndex, memory);
    const outcome =
      brief.targetDurationSeconds >= LECTURE_MODE_MIN_SECONDS
        ? await new LectureProducer(config, checkpoint.getDirectory(), options.force).run(brief)
        : await new RefinementLoop(undefined, undefined, config).run(brief);
    if (outcome.llmUnavailable) {
      console.warn(`⏸️  [${cls.classId}] Paused: ${outcome.stopReason}. Nothing saved; it will be retried.`);
      return { classId: cls.classId, accepted: false, qualityScore: 0, confidence: 0, iterations: outcome.history.length, resumed: false, llmUnavailable: true };
    }
    const { best } = outcome;
    const c = best.consensus;

    fs.writeFileSync(visualPath, JSON.stringify(best.data, null, 2), 'utf-8');
    fs.writeFileSync(path.join(checkpoint.getDirectory(), 'script.txt'), best.data.narrationScript, 'utf-8');
    writeJsonAtomic(tracePath, { classId: cls.classId, stopReason: outcome.stopReason, history: outcome.history, consensus: c });

    checkpoint.saveState({
      moduleId: module.moduleId,
      classTitle: cls.title,
      authoredHash: authoredHash(module.moduleId, cls.classId),
      stage: outcome.accepted ? 'EVALUATION_PASSED' : 'NEEDS_REVIEW',
      visualConcentrationPath: visualPath,
      loopTracePath: tracePath,
      consensus: {
        accepted: outcome.accepted,
        qualityScore: c.qualityScore,
        confidence: c.confidence,
        agreement: c.agreement,
        decision: c.decision,
        reasons: c.reasons,
        iterations: outcome.history.length,
        stopReason: outcome.stopReason,
      },
    });

    let job: RenderJob | undefined;
    if (outcome.accepted) {
      memory.record(best.data, c.qualityScore);
      job = this.enqueue(module, classIndex, best.data, c, outcome.history.length, true);
      console.log(`✅ [${cls.classId}] ACCEPTED — quality ${c.qualityScore}, confidence ${c.confidence} (${outcome.stopReason})`);
    } else {
      // Rejected work never feeds forward into later classes' context.
      memory.forget(cls.classId);
      writeJsonAtomic(path.join(REVIEW_DIR, `${cls.classId}.json`), {
        classId: cls.classId,
        classTitle: cls.title,
        stopReason: outcome.stopReason,
        reasons: c.reasons,
        repairPlan: c.repairPlan,
        qualityScore: c.qualityScore,
        confidence: c.confidence,
        visualConcentrationPath: visualPath,
        loopTracePath: tracePath,
      });
      console.warn(`⛔ [${cls.classId}] NOT ACCEPTED — quality ${c.qualityScore}, confidence ${c.confidence}: ${c.reasons.join('; ')}`);
      if (options.allowBestEffort) {
        job = this.enqueue(module, classIndex, best.data, c, outcome.history.length, true);
        console.warn(`   Enqueued anyway (--best-effort); it will be published as needs_review.`);
      } else {
        console.warn(`   Held for review: lectures_workspace/review/${cls.classId}.json`);
      }
    }

    return {
      classId: cls.classId,
      accepted: outcome.accepted,
      qualityScore: c.qualityScore,
      confidence: c.confidence,
      iterations: outcome.history.length,
      job,
      resumed: false,
    };
  }

  /**
   * Authored class (course_content/) → render job, gated by SchemaValidator only (no LLM judges).
   * Returns null when the class has critical issues; nothing is saved or enqueued then.
   */
  public async enqueueAuthored(module: CurriculumModuleManifest, classIndex: number): Promise<RenderJob | null> {
    const cls = module.classes[classIndex];
    const checkpoint = new CheckpointManager(cls.classId);
    const brief = await this.buildBrief(module, classIndex, new CourseMemory(module.moduleId));
    const { critical, score, lecture } = new LectureProducer(DEFAULT_LOOP_CONFIG, checkpoint.getDirectory()).validateAuthored(brief);
    if (critical) return null;

    const visualPath = path.join(checkpoint.getDirectory(), 'visual_concentration.json');
    const tracePath = path.join(checkpoint.getDirectory(), 'loop_trace.json');
    const consensus: ConsensusResult = {
      qualityScore: score,
      confidence: 1,
      agreement: 1,
      accepted: true,
      decision: 'ACCEPT',
      reasons: [],
      repairPlan: [],
      reports: [{ judge: 'SchemaValidator', score, confidence: 1, verdict: 'accept', rubric: {}, issues: [], fixes: [], hardGate: true }],
    };
    const stopReason = 'authored: hard gate passed, LLM judges not run';
    fs.writeFileSync(visualPath, JSON.stringify(lecture, null, 2), 'utf-8');
    fs.writeFileSync(path.join(checkpoint.getDirectory(), 'script.txt'), lecture.narrationScript, 'utf-8');
    writeJsonAtomic(tracePath, { classId: cls.classId, stopReason, history: [], consensus });
    checkpoint.saveState({
      moduleId: module.moduleId,
      classTitle: cls.title,
      authoredHash: authoredHash(module.moduleId, cls.classId),
      stage: 'EVALUATION_PASSED',
      visualConcentrationPath: visualPath,
      loopTracePath: tracePath,
      consensus: { accepted: true, qualityScore: score, confidence: 1, agreement: 1, decision: 'ACCEPT', reasons: [], iterations: 1, stopReason },
    });
    fs.rmSync(path.join(REVIEW_DIR, `${cls.classId}.json`), { force: true });
    console.log(`📝 [${cls.classId}] Storyboard: ${path.relative(ROOT_DIR, visualPath)} (${lecture.scenes.length} scenes, ${lecture.narrationScript.split(/\s+/).length} words)`);
    return this.enqueue(module, classIndex, lecture, consensus, 1, true);
  }

  public async buildBrief(module: CurriculumModuleManifest, classIndex: number, memory: CourseMemory): Promise<ClassBrief> {
    const cls = module.classes[classIndex];
    // Section-locked classes use exactly that section's slides, so content stays at the section's level.
    // The slides live under the section's own knowledge-base module ("P4.1" → P4), which may differ from
    // the course module the class now belongs to.
    const kbSection = (cls as { kbSection?: string }).kbSection;
    const kbModule = kbSection ? sectionModule(kbSection) : module.moduleId;
    const knowledgePath = path.resolve(ROOT_DIR, `assets/extracted/${kbModule}/module_knowledge.json`);
    if (!fs.existsSync(knowledgePath)) {
      console.log(`[${cls.classId}] Extracting knowledge base for module ${kbModule}...`);
      await extractKnowledgeModuleTool.invoke({ moduleId: kbModule });
    }

    if (kbSection) {
      const all = readJson<any>(knowledgePath, { slides: [] }).slides as Array<{ slideNumber: number; text: string[] }>;
      const sections = kbSection.split(',').map((x) => x.trim());
      const markers = sections.map((sec) => new RegExp(`\\b${sec.replace('.', '\\.')}\\s`));
      const slides = all.filter((sl) => markers.some((m) => m.test(sl.text.join(' '))));
      if (slides.length) {
        const knowledgeContent = stripBranding(slides.map((sl) => `[Slide ${sl.slideNumber}]: ${sl.text.join(' ')}`).join('\n\n'));
        const sectionTitle = sections
          .map((sec) => {
            const line = slides.flatMap((sl) => sl.text).find((t) => t.startsWith(sec)) || sec;
            return line.replace(/\s+/g, ' ').trim();
          })
          .join(' + ');
        const scope = `${sectionTitle} (slides ${slides[0].slideNumber}-${slides[slides.length - 1].slideNumber})`;
        const priorClasses = memory.priorTo(cls.classId);
        console.log(`🔒 [${cls.classId}] Locked to ${scope}: ${slides.length} slides, no other sources`);
        return {
          moduleId: module.moduleId,
          moduleTitle: module.moduleTitle,
          level: module.level,
          classId: cls.classId,
          classTitle: cls.title,
          chapterTitle: cls.chapterTitle,
          subchapterTitle: cls.subchapterTitle,
          targetDurationSeconds: cls.targetDurationSeconds || 600,
          knowledgeContent,
          diagramAssets: [],
          priorClasses,
          nextClassTitle: module.classes[classIndex + 1]?.title,
          scope,
        };
      }
      console.warn(`⚠️  [${cls.classId}] No slides found for section ${kbSection}; falling back to keyword context.`);
    }

    console.log(`🔍 [${cls.classId}] Pulling class context from PPTX + lecture notes...`);
    const ctx = await pullClassKnowledgeContext({ moduleId: module.moduleId, classId: cls.classId, classTitle: cls.title });
    // Slides carry an organisation footer; the course is published unbranded.
    const knowledgeContent = stripBranding(
      ctx.topRelevantSlides.map((s) => `[Slide ${s.slideNumber}]: ${s.text.join(' ')}`).join('\n\n') +
      (ctx.textbookExcerpts.length
        ? `\n\n[Ronald de Wolf Lecture Notes Excerpts]:\n` + ctx.textbookExcerpts.map((e) => `• (Page ${e.page}): ${e.snippet}`).join('\n')
        : '')
    );

    const priorClasses = memory.priorTo(cls.classId);
    console.log(`   ${ctx.relevantSlidesCount} slides, ${ctx.diagramAssets.length} diagrams, ${priorClasses.length} prior accepted class(es) in memory`);

    return {
      moduleId: module.moduleId,
      moduleTitle: module.moduleTitle,
      level: module.level,
      classId: cls.classId,
      classTitle: cls.title,
      chapterTitle: cls.chapterTitle,
      subchapterTitle: cls.subchapterTitle,
      targetDurationSeconds: cls.targetDurationSeconds || 600,
      knowledgeContent,
      diagramAssets: ctx.diagramAssets,
      priorClasses,
      nextClassTitle: module.classes[classIndex + 1]?.title,
    };
  }

  private enqueue(
    module: CurriculumModuleManifest,
    classIndex: number,
    data: VisualConcentrationData,
    consensus: ConsensusResult | undefined,
    iterations: number,
    overwrite: boolean
  ): RenderJob {
    const cls = module.classes[classIndex];
    const job = this.queue.enqueueJob(
      {
        jobId: `job_${cls.classId}`,
        moduleId: module.moduleId,
        moduleTitle: module.moduleTitle,
        level: module.level,
        chapterTitle: cls.chapterTitle,
        subchapterTitle: cls.subchapterTitle,
        classId: cls.classId,
        classTitle: cls.title,
        targetDurationSeconds: cls.targetDurationSeconds || 600,
        confidenceScore: Math.round((consensus?.confidence ?? 0) * 100),
        qualityScore: consensus?.qualityScore,
        review: consensus && {
          accepted: consensus.accepted,
          agreement: consensus.agreement,
          iterations,
          judges: consensus.reports.filter((r) => !r.error).map(({ judge, score, confidence }) => ({ judge, score, confidence })),
        },
        maxRetries: 3,
        visualData: data,
        ttsConfig: {
          provider: 'microsoft-neural',
          voice: data.teacherVoice || 'en-US-JennyNeural',
          // All classes use medium pace (+0% ≈ 154 wpm) — no fast rate.
          rate: '+0%',
          pitch: '+0Hz',
        },
        renderConfig: { width: 1920, height: 1080, fps: 30 },
      },
      overwrite
    );
    console.log(`📦 [${cls.classId}] Render job ${job.jobId} → ${job.status}`);
    return job;
  }
}
