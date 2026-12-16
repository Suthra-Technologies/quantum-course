import { RenderJob } from '../engine/jobQueue.js';
import { ClassProducer, ProduceResult } from '../agentic/ClassProducer.js';
import { LoopConfig } from '../agentic/types.js';
import { VideoLibrary } from '../library/VideoLibrary.js';
import { writeProgressReport } from '../library/ProgressReport.js';
import { CourseBuilder, CourseFile, parsePlanCatalog } from '../agentic/CourseBuilder.js';
import { SECTION_CATALOG } from './sectionCatalog.js';

export interface CurriculumClassItem {
  classId: string;
  title: string;
  chapterTitle?: string;
  subchapterTitle?: string;
  targetDurationSeconds?: number;
  /** Lock the class to knowledge-base sections, e.g. "P1.1" or "P1.2,P1.3": only those slides are used. */
  kbSection?: string;
}

export interface CurriculumModuleManifest {
  moduleId: string;
  level: string;
  moduleTitle: string;
  classes: CurriculumClassItem[];
}

/** Hand-tuned modules; they win over the plan so existing videos keep their class ids. */
export const CORE_CATALOG: Record<string, CurriculumModuleManifest> = {
  ...SECTION_CATALOG,
  I1: {
    moduleId: 'I1',
    level: 'Intermediate (Level 2)',
    moduleTitle: 'Quantum Algorithms & Transform Architectures',
    classes: [
      {
        classId: 'I1_01',
        title: 'The Discrete Fourier Transform & QFT Circuit',
        chapterTitle: 'Chapter 5: Spectral Quantum Transforms',
        subchapterTitle: '5.1 Quantum Fourier Transform Decomposition',
        targetDurationSeconds: 600,
      },
      {
        classId: 'I1_02',
        title: 'Quantum Phase Estimation (QPE) Architecture',
        chapterTitle: 'Chapter 5: Spectral Quantum Transforms',
        subchapterTitle: '5.2 Eigenvalue Extraction via QPE',
        targetDurationSeconds: 600,
      },
    ],
  },
  A2: {
    moduleId: 'A2',
    level: 'Advanced (Level 3)',
    moduleTitle: 'Quantum Error Correction & Fault Tolerance',
    classes: [
      {
        classId: 'A2_01',
        title: 'Shor 9-Qubit Code & Quantum Error Correction',
        chapterTitle: 'Chapter 6: Fault-Tolerant Architectures',
        subchapterTitle: '6.1 Bit-Flip & Phase-Flip Protection',
        targetDurationSeconds: 600,
      },
    ],
  },
};

/** Full course: curriculum.json from Phase 1 if built, else the plan + core catalog. */
export const MASTER_CURRICULUM_CATALOG: Record<string, CurriculumModuleManifest> = {};
export const MODULE_EXECUTION_SEQUENCE: string[] = [];

export function refreshCatalog(course: CourseFile | null = new CourseBuilder().load()) {
  const plan = parsePlanCatalog();
  const modules = course?.modules ?? { ...plan.modules, ...CORE_CATALOG };
  const sequence = course?.sequence ?? [...plan.sequence, ...Object.keys(CORE_CATALOG).filter((m) => !plan.sequence.includes(m))];
  for (const k of Object.keys(MASTER_CURRICULUM_CATALOG)) delete MASTER_CURRICULUM_CATALOG[k];
  Object.assign(MASTER_CURRICULUM_CATALOG, modules);
  MODULE_EXECUTION_SEQUENCE.splice(0, MODULE_EXECUTION_SEQUENCE.length, ...sequence.filter((m) => modules[m]));
}

refreshCatalog();

export interface MasterPlanningOptions {
  moduleId: string;
  minConfidenceScore?: number;
  minConfidence?: number;
  maxIterations?: number;
  targetDurationSeconds?: number;
  forceRegenerate?: boolean;
  allowBestEffort?: boolean;
}

export class MasterCurriculumAgent {
  private readonly library = new VideoLibrary();
  private readonly producer = new ClassProducer();

  public getCurriculumSequence(): string[] {
    return MODULE_EXECUTION_SEQUENCE;
  }

  /** Completion is read from the video library: published, file present, quality ≥ threshold. */
  public isModuleComplete(moduleId: string, minConfidenceScore = 85) {
    const manifest = MASTER_CURRICULUM_CATALOG[moduleId];
    if (!manifest) {
      return { isComplete: false, completedClasses: 0, totalClasses: 0, avgConfidence: 0 };
    }
    // A 45-second clip does not count as a finished 10-minute class.
    const minDuration = (id: string) => 0.8 * (manifest.classes.find((c) => c.classId === id)?.targetDurationSeconds || 0);
    return this.library.moduleStatus(moduleId, manifest.classes.map((c) => c.classId), minConfidenceScore, minDuration);
  }

  public getNextPendingModule(minConfidenceScore = 85): string | null {
    return MODULE_EXECUTION_SEQUENCE.find((m) => !this.isModuleComplete(m, minConfidenceScore).isComplete) ?? null;
  }

  /**
   * Runs the agentic loop for every class of a module, in order, so each accepted class
   * feeds the course memory used by the next one. Accepted classes become render jobs.
   */
  public async orchestrateModuleJobs(options: MasterPlanningOptions): Promise<{
    module: CurriculumModuleManifest;
    enqueuedJobs: RenderJob[];
    averageConfidence: number;
    results: ProduceResult[];
    /** True when production stopped early because no LLM was available. */
    paused: boolean;
  }> {
    const { moduleId, minConfidenceScore = 85, forceRegenerate = false } = options;
    const manifest = MASTER_CURRICULUM_CATALOG[moduleId];
    if (!manifest) {
      throw new Error(`Module ${moduleId} not found in master curriculum catalog.`);
    }
    // A CLI --duration overrides the catalog's per-class pacing.
    const module: CurriculumModuleManifest = options.targetDurationSeconds
      ? { ...manifest, classes: manifest.classes.map((c) => ({ ...c, targetDurationSeconds: options.targetDurationSeconds })) }
      : manifest;

    const loop: Partial<LoopConfig> = { minQuality: minConfidenceScore };
    if (options.minConfidence !== undefined) loop.minConfidence = options.minConfidence;
    if (options.maxIterations !== undefined) loop.maxIterations = options.maxIterations;

    console.log(`\n========================================================================`);
    console.log(`🧠 AGENTIC PRODUCER: [${moduleId}] ${module.moduleTitle} — ${module.classes.length} classes`);
    console.log(`   Gate: quality ≥ ${minConfidenceScore}, confidence ≥ ${loop.minConfidence ?? 'default'}, ≤ ${loop.maxIterations ?? 'default'} iterations`);
    console.log(`========================================================================`);

    const results: ProduceResult[] = [];
    const enqueuedJobs: RenderJob[] = [];
    let paused = false;

    for (let i = 0; i < module.classes.length; i++) {
      const cls = module.classes[i];
      console.log(`\n--- [${i + 1}/${module.classes.length}] ${cls.classId}: ${cls.title} ---`);

      if (!forceRegenerate && this.library.isPublished(cls.classId, minConfidenceScore, 0.8 * (cls.targetDurationSeconds || 0))) {
        const entry = this.library.get(cls.classId)!;
        console.log(`⏩ Already published (quality ${entry.quality.qualityScore}, ${entry.source}); skipping.`);
        continue;
      }

      try {
        const result = await this.producer.produce(module, i, {
          loop,
          force: forceRegenerate,
          allowBestEffort: options.allowBestEffort,
        });
        if (result.llmUnavailable) {
          paused = true;
          break;
        }
        results.push(result);
        if (result.job) enqueuedJobs.push(result.job);
        writeProgressReport(minConfidenceScore);
      } catch (err: any) {
        // One broken class must not stop the conveyor; it is reported and retried next run.
        console.error(`💥 [${cls.classId}] Production error: ${err?.message || err}`);
      }
    }

    const scored = results.filter((r) => r.accepted);
    const averageConfidence = scored.length
      ? Math.round((scored.reduce((a, r) => a + r.qualityScore, 0) / scored.length) * 10) / 10
      : 0;

    console.log(`\n🎯 [${moduleId}] ${scored.length}/${results.length} produced classes accepted, ${enqueuedJobs.length} job(s) enqueued, avg quality ${averageConfidence}`);
    return { module, enqueuedJobs, averageConfidence, results, paused };
  }
}
