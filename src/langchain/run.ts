/**
 * LangChain + OpenRouter course pipeline (models from .env; see openRouterModel.ts).
 *
 *   npm run lectures:langchain -- --module=I1                 # every class of I1 without course_content yet
 *   npm run lectures:langchain -- --module=I1 --class=2       # one class
 *   npm run lectures:langchain -- --module=I1 --force         # rewrite classes that already have content
 *   npm run lectures:langchain -- --module=I1 --no-judges     # hard gate only (faster; not publishable per CLAUDE.md)
 *   npm run lectures:langchain -- --module=I1 --render        # then queue + render each class that passed
 *   npm run lectures:langchain -- --module=I1 --no-plan-review # skip the plan critique round
 *   npm run lectures:langchain -- --level=I --max-usd=2      # every module of a level (B | I | A), in order, stopping at $2
 *   --max-usd=N       hard dollar cap for this run (required with --level; also LANGCHAIN_MAX_USD)
 *   --max-attempts=N  write/review attempts per segment (default 3)
 *   --fresh           ignore a held run in lectures_workspace/review/langchain/<class>/ (default: resume it,
 *                     keeping its plan and passed segments and revising only the failed ones)
 *
 * .env: OPENROUTER_MODEL, OPENROUTER_FALLBACK_MODELS, JUDGE_MODEL, OPENROUTER_REASONING_EFFORT (high),
 *       JUDGE_REASONING_EFFORT (medium), OPENROUTER_MAX_TOKENS (32000), OPENROUTER_API_KEY.
 *
 * Output: course_content/<module>/<class>/ (passed) or lectures_workspace/review/langchain/<class>/ (held).
 */
import dotenv from 'dotenv';
dotenv.config();
// The LLM judges (ReviewPanel) go through BaseAgent; route them to OpenRouter as well, whatever .env says.
process.env.LLM_PROVIDER = 'openrouter';
// withFallbacks hands one AbortSignal to every (model × key) pair; each adds a listener. Not a leak.
setMaxListeners(64);

import path from 'path';
import { setMaxListeners } from 'events';
import { MASTER_CURRICULUM_CATALOG, MODULE_EXECUTION_SEQUENCE, refreshCatalog } from '../agent/curriculumMasterAgent.js';
import { ClassProducer } from '../agentic/ClassProducer.js';
import { CourseMemory } from '../agentic/CourseMemory.js';
import { hasAuthoredContent } from '../agentic/authored.js';
import { WorkerPool } from '../workers/WorkerPool.js';
import { VideoLibrary } from '../library/VideoLibrary.js';
import { ROOT_DIR } from '../utils/paths.js';
import { runCostUsd, startRunLog } from '../utils/runLogger.js';
import { runClassGraph } from './graph.js';
import { openRouterModels, overSpendCap, reasoningEffort, spendCapUsd } from './openRouterModel.js';

function arg(name: string): string | undefined {
  const hit = process.argv.find((a) => a === `--${name}` || a.startsWith(`--${name}=`));
  return hit === undefined ? undefined : hit.split('=')[1] ?? '';
}

async function main() {
  const level = arg('level')?.toUpperCase();
  if (arg('max-usd')) process.env.LANGCHAIN_MAX_USD = String(Number(arg('max-usd')) || 0);
  if (level && !spendCapUsd()) throw new Error('--level needs a spend cap: add --max-usd=N (dollars)');
  const moduleId = arg('module')?.toUpperCase();
  if (!moduleId && !level) throw new Error('Usage: --module=I1 | --level=I --max-usd=N [--class=N] [--force] [--fresh] [--no-judges] [--no-plan-review] [--render] [--max-attempts=3]');
  const classNum = arg('class') ? Number(arg('class')) : null;
  const force = arg('force') !== undefined;
  const judges = arg('no-judges') === undefined;
  const render = arg('render') !== undefined;
  const maxAttempts = Number(arg('max-attempts')) || 3;
  const critiquePlan = arg('no-plan-review') === undefined;
  const resume = arg('fresh') === undefined && !force;

  const logDir = startRunLog('langchain', process.argv.slice(2));
  console.log(`📝 Run log: ${path.relative(ROOT_DIR, logDir)}`);
  console.log(`🔗 LangChain pipeline · writer ${openRouterModels('writer').join(' → ')} (reasoning ${reasoningEffort('writer')})`);
  console.log(`   judges ${judges ? `${openRouterModels('judge').join(' → ')} (reasoning ${reasoningEffort('judge')})` : 'off (hard gate only)'}`);
  console.log(`   plan review ${critiquePlan ? 'on' : 'off'} · ${maxAttempts} attempt(s) per segment · spend cap ${spendCapUsd() ? `$${spendCapUsd().toFixed(2)}` : 'none'}`);

  refreshCatalog();
  const moduleIds = level ? MODULE_EXECUTION_SEQUENCE.filter((m) => m[0] === level && /^\d+$/.test(m.slice(1))) : [moduleId!];
  if (!moduleIds.length) throw new Error(`No modules for level ${level}`);

  const producer = new ClassProducer();
  const summary: string[] = [];
  let failures = 0;
  let stopped = false;
  for (const moduleId of moduleIds) {
  if (stopped) break;
  const manifest = MASTER_CURRICULUM_CATALOG[moduleId];
  if (!manifest) throw new Error(`Module ${moduleId} is not in the curriculum (lectures_workspace/course/curriculum.json).`);
  for (const [index, cls] of manifest.classes.entries()) {
    if (overSpendCap()) {
      console.log(`🛑 Spend cap reached ($${runCostUsd().toFixed(4)} of $${spendCapUsd().toFixed(2)}): stopping before ${cls.classId}. Re-run to continue.`);
      stopped = true;
      break;
    }
    if (classNum !== null && cls.classId !== `${moduleId}_${String(classNum).padStart(2, '0')}`) continue;
    if (!force && hasAuthoredContent(moduleId, cls.classId)) {
      console.log(`⏩ [${cls.classId}] already has course_content (use --force to rewrite)${render ? ' — queuing its render' : ''}`);
      // With --render, an already-written class still gets rendered unless its video is already in the library.
      if (render && new VideoLibrary().get(cls.classId)?.status !== 'published' && !(await producer.enqueueAuthored(manifest, index))) failures++;
      continue;
    }
    console.log(`\n════ ${cls.classId} — ${cls.title} ════`);
    const brief = await producer.buildBrief(manifest, index, new CourseMemory(moduleId));
    const before = runCostUsd();
    const res = await runClassGraph(brief, { judges, maxAttempts, critiquePlan, resume });
    summary.push(`${res.passed ? '✅' : '⛔'} ${cls.classId}  $${(runCostUsd() - before).toFixed(4)}  ${path.relative(ROOT_DIR, res.outDir)}`);
    console.log(`💵 [${cls.classId}] cost $${(runCostUsd() - before).toFixed(4)} · run total $${runCostUsd().toFixed(4)}`);
    if (!res.passed) {
      failures++;
      continue;
    }
    if (render) {
      const job = await producer.enqueueAuthored(manifest, index);
      if (!job) failures++;
    }
  }
  }

  if (render) await new WorkerPool().run({ concurrency: 1 });
  new VideoLibrary().exportIndex();
  console.log(`\n💵 Run total: $${runCostUsd().toFixed(4)}`);
  console.log(`\n🔗 LangChain run finished:\n${summary.map((s) => `   ${s}`).join('\n') || '   (nothing to do)'}`);
  if (failures) process.exitCode = 1;
}

main().catch((err) => {
  console.error(`❌ ${err?.stack || err}`);
  process.exitCode = 1;
});
