import dotenv from 'dotenv';
dotenv.config();

import path from 'path';
import { ASSETS_DIR, ROOT_DIR } from './utils/paths.js';
import {
  CORE_CATALOG,
  MasterCurriculumAgent,
  MASTER_CURRICULUM_CATALOG,
  MODULE_EXECUTION_SEQUENCE,
  refreshCatalog,
} from './agent/curriculumMasterAgent.js';
import { getModelChain, getProvider } from './agent/videoAgent.js';
import { COURSE_FILE, CourseBuilder } from './agentic/CourseBuilder.js';
import { auditTemplateVideos } from './agentic/QualityAudit.js';
import { loadOpenRouterKeys } from './agentic/KeyPool.js';
import { modelHealth } from './agentic/ModelHealth.js';
import { ClassProducer } from './agentic/ClassProducer.js';
import { JobQueueEngine } from './engine/jobQueue.js';
import { CHECKPOINTS_DIR, EPISODES_DIR } from './engine/checkpointEngine.js';
import { VideoLibrary } from './library/VideoLibrary.js';
import { WorkerPool } from './workers/WorkerPool.js';
import { writeProgressReport } from './library/ProgressReport.js';
import { startRunLog } from './utils/runLogger.js';

type Mode = 'master' | 'enqueue' | 'worker' | 'queue' | 'reconcile' | 'single' | 'library' | 'audit' | 'course' | 'progress' | 'lesson' | 'validate';

function parseArgs(argv: string[]) {
  const opts = {
    mode: 'master' as Mode,
    moduleId: null as string | null,
    classNum: null as number | null,
    duration: undefined as number | undefined,
    minScore: 85,
    minConfidence: undefined as number | undefined,
    maxIterations: undefined as number | undefined,
    workers: 1,
    force: false,
    daemon: false,
    bestEffort: false,
    importLegacy: false,
    render: true,
    rebuildCourse: false,
    lessonFile: '',
    enqueueAuthored: false,
    maxJobs: undefined as number | undefined,
  };
  for (const arg of argv) {
    const [key, value] = arg.split('=');
    switch (key) {
      case '--master': case '--all': case '--auto': opts.mode = 'master'; break;
      case '--enqueue': case '--orchestrate': case '--plan': opts.mode = 'enqueue'; break;
      case '--worker': opts.mode = 'worker'; break;
      case '--queue': case '--stats': opts.mode = 'queue'; break;
      case '--reconcile': opts.mode = 'reconcile'; break;
      case '--library': opts.mode = 'library'; break;
      case '--import-legacy': opts.importLegacy = true; break;
      case '--audit': opts.mode = 'audit'; break;
      case '--progress': opts.mode = 'progress'; break;
      case '--validate-authored': opts.mode = 'validate'; break;
      case '--enqueue-authored': opts.mode = 'validate'; opts.enqueueAuthored = true; break;
      case '--lesson': opts.mode = 'lesson'; opts.lessonFile = value; break;
      case '--pace': break; // read by src/agentic/pace.ts (slow | medium | fast)
      case '--build-course': opts.mode = 'course'; break;
      case '--rebuild-course': opts.rebuildCourse = true; break;
      case '--daemon': opts.daemon = true; break;
      case '--force': opts.force = true; break;
      case '--best-effort': opts.bestEffort = true; break;
      case '--no-render': opts.render = false; break;
      case '--module': opts.moduleId = value.toUpperCase(); break;
      case '--class': opts.classNum = parseInt(value, 10); if (opts.mode !== 'validate') opts.mode = 'single'; break;
      case '--duration': opts.duration = parseInt(value, 10) || undefined; break;
      case '--min-score': opts.minScore = parseInt(value, 10) || 85; break;
      case '--min-confidence': opts.minConfidence = parseFloat(value); break;
      case '--max-iter': opts.maxIterations = parseInt(value, 10) || undefined; break;
      case '--workers': opts.workers = Math.max(1, parseInt(value, 10) || 1); break;
      case '--max-jobs': case '--limit': opts.maxJobs = parseInt(value, 10); break;
      default: console.warn(`Ignoring unknown argument: ${arg}`);
    }
  }
  return opts;
}

function printLibrary(library: VideoLibrary, moduleId?: string) {
  const s = library.stats();
  console.log(`\n📚 VIDEO LIBRARY — ${s.published} published | ${s.needsReview} needs review | ${s.totalMinutes} min | avg quality ${s.avgQuality}`);
  console.log(`CLASS    | QUALITY | CONF  | STATUS       | SOURCE  | REV | TITLE`);
  for (const e of library.list({ moduleId })) {
    console.log(
      `${e.classId.padEnd(8)} | ${String(e.quality.qualityScore).padEnd(7)} | ${String(e.quality.confidence ?? '—').padEnd(5)} | ${e.status.padEnd(12)} | ${e.source.padEnd(7)} | ${String(e.revision).padEnd(3)} | ${e.classTitle}`
    );
  }
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  const logDir = startRunLog(opts.mode, process.argv.slice(2));
  console.log(`📝 Run log: ${path.relative(ROOT_DIR, logDir)}`);
  const queue = new JobQueueEngine();
  const library = new VideoLibrary();
  const master = new MasterCurriculumAgent();
  const pool = new WorkerPool();
  const planning = {
    minConfidenceScore: opts.minScore,
    minConfidence: opts.minConfidence,
    maxIterations: opts.maxIterations,
    targetDurationSeconds: opts.duration,
    forceRegenerate: opts.force,
    allowBestEffort: opts.bestEffort,
  };

  if (opts.mode === 'queue') {
    const s = queue.getQueueStats();
    console.log(`\n📊 QUEUE — pending ${s.pending} | processing ${s.processing} | completed ${s.completed} | failed ${s.failed}`);
    for (const j of queue.listJobs('PENDING')) {
      console.log(`  - [${j.jobId}] ${j.classTitle} (quality ${j.qualityScore ?? '—'}, confidence ${j.confidenceScore}%)`);
    }
    for (const j of queue.listJobs('FAILED')) {
      console.log(`  ✖ [${j.jobId}] ${j.classTitle}: ${j.errorTrace}`);
    }
    printLibrary(library);
    return;
  }

  if (opts.mode === 'reconcile') {
    const recovered = queue.reconcileStaleJobs(0);
    console.log(`✅ Reconciled ${recovered} job(s) back to PENDING.`);
    return;
  }

  if (opts.mode === 'library') {
    if (opts.importLegacy) {
      const imported = await library.importLegacyEpisodes(EPISODES_DIR, CHECKPOINTS_DIR, ASSETS_DIR);
      console.log(`Imported ${imported.length} legacy episode(s):`);
      imported.forEach((line) => console.log(`  - ${line}`));
    }
    printLibrary(library, opts.moduleId || undefined);
    console.log(`\n📝 Index written to ${path.relative(ROOT_DIR, library.exportIndex())}`);
    return;
  }

  if (opts.mode === 'worker') {
    await pool.run({ concurrency: opts.workers, daemon: opts.daemon, maxJobs: opts.maxJobs });
    library.exportIndex();
    return;
  }

  if (opts.mode === 'single' && opts.classNum !== null) {
    const moduleId = opts.moduleId || 'B1';
    const manifest = MASTER_CURRICULUM_CATALOG[moduleId];
    const classId = `${moduleId}_${String(opts.classNum).padStart(2, '0')}`;
    const index = manifest?.classes.findIndex((c) => c.classId === classId) ?? -1;
    if (index < 0) throw new Error(`Class ${classId} is not in the curriculum catalog.`);

    const module = opts.duration
      ? { ...manifest, classes: manifest.classes.map((c) => ({ ...c, targetDurationSeconds: opts.duration })) }
      : manifest;
    const result = await new ClassProducer().produce(module, index, {
      loop: {
        minQuality: opts.minScore,
        ...(opts.minConfidence !== undefined && { minConfidence: opts.minConfidence }),
        ...(opts.maxIterations !== undefined && { maxIterations: opts.maxIterations }),
      },
      force: opts.force,
      allowBestEffort: opts.bestEffort,
    });
    if (result.job && opts.render) await pool.run({ concurrency: 1 });
    library.exportIndex();
    return;
  }

  if (opts.mode === 'enqueue') {
    await master.orchestrateModuleJobs({ moduleId: opts.moduleId || 'B1', ...planning });
    return;
  }

  if (opts.mode === 'lesson') {
    const { runDemoLesson } = await import('./agentic/DemoLessonRunner.js');
    const res = await runDemoLesson(opts.lessonFile, { force: opts.force, render: opts.render, loop: opts.maxIterations ? { maxIterations: opts.maxIterations } : {} });
    if (!res.video) process.exitCode = 1;
    return;
  }

  // Hand-authored content (course_content/): offline hard-gate check, no LLM calls.
  // --enqueue-authored also assembles each passing class's storyboard and queues its render.
  if (opts.mode === 'validate') {
    const { AUTHORED_DIR, hasAuthoredContent } = await import('./agentic/authored.js');
    const { LectureProducer } = await import('./agentic/LectureProducer.js');
    const { CourseMemory } = await import('./agentic/CourseMemory.js');
    const { DEFAULT_LOOP_CONFIG } = await import('./agentic/types.js');
    let critical = 0;
    // --module=B (a bare level letter) means every module of that level: B1…B12.
    const level = opts.moduleId && /^[A-Z]$/.test(opts.moduleId) ? opts.moduleId : null;
    const moduleIds = !opts.moduleId ? MODULE_EXECUTION_SEQUENCE : level ? MODULE_EXECUTION_SEQUENCE.filter((m) => m[0] === level && /^\d+$/.test(m.slice(1))) : [opts.moduleId];
    const enqueuedJobs: import('./engine/jobQueue.js').RenderJob[] = [];
    for (const moduleId of moduleIds) {
      const manifest = MASTER_CURRICULUM_CATALOG[moduleId];
      for (const [index, cls] of (manifest?.classes || []).entries()) {
        if (opts.classNum !== null && cls.classId !== `${moduleId}_${String(opts.classNum).padStart(2, '0')}`) continue;
        if (!hasAuthoredContent(moduleId, cls.classId)) continue;
        if (opts.enqueueAuthored) {
          // Already published: leave it (re-render with --force).
          if (!opts.force && library.get(cls.classId)?.status === 'published') {
            console.log(`⏩ [${cls.classId}] already published (use --force to re-render)`);
            continue;
          }
          const job = await new ClassProducer().enqueueAuthored(manifest, index);
          if (!job) critical++;
          else enqueuedJobs.push(job);
          continue;
        }
        const brief = await new ClassProducer().buildBrief(manifest, index, new CourseMemory(moduleId));
        critical += new LectureProducer(DEFAULT_LOOP_CONFIG, path.join(CHECKPOINTS_DIR, cls.classId)).validateAuthored(brief).critical;
      }
    }
    console.log(critical ? `❌ ${critical} critical issue(s) in ${path.relative(ROOT_DIR, AUTHORED_DIR)}` : '✅ Authored content passes the hard gate');
    if (critical) process.exitCode = 1;
    if (opts.enqueueAuthored && opts.render) {
      if (enqueuedJobs.length) {
        const { VideoExportWorker } = await import('./workers/VideoExportWorker.js');
        const worker = new VideoExportWorker(`worker_${process.pid}_1`, queue, library);
        for (const j of enqueuedJobs) {
          await worker.execute(j);
        }
      } else {
        await pool.run({ concurrency: opts.workers });
      }
    }
    library.exportIndex();
    return;
  }

  if (opts.mode === 'progress') {
    console.log(`📝 ${path.relative(ROOT_DIR, writeProgressReport(opts.minScore))} updated`);
    return;
  }

  // AUDIT ONLY
  if (opts.mode === 'audit') {
    const demoted = auditTemplateVideos(library);
    console.log(`🔎 Audit: ${demoted.length ? `demoted ${demoted.join(', ')} (template storyboards)` : 'no template videos found'}`);
    library.exportIndex();
    return;
  }

  // ===========================================================================
  // MASTER: fully autonomous pipeline
  //   Phase 0  audit      — demote fake/template videos so they are redone
  //   Phase 1  course     — plan all modules + classes, extract knowledge base per module
  //   Phase 2  scripts    — agentic write → judge → revise loop per class, in order;
  //                         accepted classes feed course memory and become render jobs
  //   Phase 3  workers    — export pool renders jobs *while* Phase 2 keeps writing
  //   On LLM quota/outage: --daemon waits for the next key/model and resumes; otherwise stops cleanly.
  // ===========================================================================
  const demoted = auditTemplateVideos(library);
  if (demoted.length) console.log(`🔎 PHASE 0 — AUDIT: demoted ${demoted.length} template video(s) for regeneration: ${demoted.join(', ')}`);

  const builder = new CourseBuilder();
  let course = builder.load();
  if (!course || opts.rebuildCourse || opts.mode === 'course') {
    course = await builder.build(CORE_CATALOG, { reextract: opts.rebuildCourse });
  } else {
    console.log(`\n📚 PHASE 1 — COURSE PLAN: using ${path.relative(ROOT_DIR, COURSE_FILE)} (${course.sequence.length} modules; --rebuild-course to redo)`);
  }
  refreshCatalog(course);
  if (opts.mode === 'course') return;

  const modules = opts.moduleId ? [opts.moduleId] : MODULE_EXECUTION_SEQUENCE;
  const totalClasses = modules.reduce((a, m) => a + (MASTER_CURRICULUM_CATALOG[m]?.classes.length || 0), 0);
  console.log(`\n🤖 PHASE 2+3 — AUTONOMOUS PRODUCTION: ${modules.length} modules, ${totalClasses} classes`);
  console.log(`   Quality ≥ ${opts.minScore} | Workers ${opts.render ? opts.workers : 'off'} | ${opts.daemon ? 'Daemon: waits through quota limits' : 'Stops on quota limits (use --daemon to wait)'}`);

  let scriptingDone = false;
  const workers = opts.render
    ? pool.run({ concurrency: opts.workers, daemon: true, pollIntervalMs: 5000, until: () => scriptingDone })
    : Promise.resolve({ succeeded: 0, failed: 0 });

  let force = opts.force;
  try {
    while (true) {
      let paused = false;
      for (const moduleId of modules) {
        if (!MASTER_CURRICULUM_CATALOG[moduleId]) continue;
        const status = master.isModuleComplete(moduleId, opts.minScore);
        if (status.isComplete && !force) {
          console.log(`⏩ [${moduleId}] complete (${status.completedClasses}/${status.totalClasses}). Advancing.`);
          continue;
        }
        const result = await master.orchestrateModuleJobs({ moduleId, ...planning, forceRegenerate: force });
        if (result.paused) {
          paused = true;
          break;
        }
      }
      force = false; // --force applies to the first pass only

      if (!paused) break;
      const keyIds = getProvider() === 'ollama' ? ['ollama'] : loadOpenRouterKeys().map((k) => k.id);
      const waitMs = Math.min(6 * 3600_000, Math.max(60_000, modelHealth.msUntilAnyAvailable(keyIds.length ? keyIds : ['default'], getModelChain('writer')))) + 30_000;
      if (!opts.daemon) {
        console.warn(`\n⏸️  Paused: no LLM key/model available (quota or outage). Next likely available in ~${Math.round(waitMs / 60000)} min.`);
        console.warn(`   Re-run the same command later, or add --daemon to wait automatically. Finished work is kept.`);
        break;
      }
      console.warn(`\n⏸️  No LLM available. Sleeping ${Math.round(waitMs / 60000)} min, then resuming (workers keep rendering)...`);
      await new Promise((r) => setTimeout(r, waitMs));
    }
  } finally {
    scriptingDone = true;
    await workers;
    writeProgressReport(opts.minScore);
  }

  console.log(`\n🎓 CURRICULUM SUMMARY`);
  console.log(`MODULE | PUBLISHED | AVG QUALITY | STATUS`);
  let done = 0;
  for (const moduleId of modules) {
    const s = master.isModuleComplete(moduleId, opts.minScore);
    done += s.completedClasses;
    console.log(`${moduleId.padEnd(6)} | ${`${s.completedClasses}/${s.totalClasses}`.padEnd(9)} | ${String(s.avgConfidence).padEnd(11)} | ${s.isComplete ? '✅ COMPLETE' : '⚠️ PARTIAL'}`);
  }
  console.log(`\n📊 ${done}/${totalClasses} classes published. Library index: ${path.relative(ROOT_DIR, library.exportIndex())}`);
}

main().catch((err) => {
  console.error('\n❌ Fatal error:', err);
  process.exit(1);
});
