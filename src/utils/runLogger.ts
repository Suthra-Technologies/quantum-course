import fs from 'fs';
import path from 'path';
import util from 'util';
import { ROOT_DIR } from './paths.js';

/**
 * Per-run text logs: logs/<YYYY-MM-DD_HH-mm-ss>_<mode>/
 *   run.txt      everything printed to the console, timestamped
 *   errors.txt   warnings and errors only
 *   llm.txt      one line per LLM call (agent, model, key, latency, outcome)
 *   summary.txt  written when the run ends (or is interrupted)
 * logs/LATEST.txt holds the folder name of the most recent run.
 * Files are appended synchronously so nothing is lost on Ctrl+C or a crash.
 */
export const LOGS_DIR = path.resolve(ROOT_DIR, 'logs');

interface RunState {
  dir: string;
  mode: string;
  started: number;
  warnings: number;
  errors: number;
  llm: Record<string, number>;
  tokens: { input: number; output: number; reasoning: number; cost: number };
  finished: boolean;
}

let run: RunState | null = null;

const stamp = (d = new Date()) => {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}_${p(d.getHours())}-${p(d.getMinutes())}-${p(d.getSeconds())}`;
};
const clock = () => new Date().toTimeString().slice(0, 8);
// eslint-disable-next-line no-control-regex
const stripAnsi = (s: string) => s.replace(/\x1b\[[0-9;]*m/g, '');

function append(file: string, text: string) {
  if (!run) return;
  try {
    fs.appendFileSync(path.join(run.dir, file), text, 'utf-8');
  } catch (_) {
    // Logging must never break the pipeline.
  }
}

export function currentRunDir(): string | null {
  return run?.dir ?? null;
}

/** Starts logging for this process. Safe to call once per run; later calls return the same folder. */
export function startRunLog(mode: string, args: string[]): string {
  if (run) return run.dir;
  const dir = path.join(LOGS_DIR, `${stamp()}_${mode}`);
  fs.mkdirSync(dir, { recursive: true });
  run = { dir, mode, started: Date.now(), warnings: 0, errors: 0, llm: {}, tokens: { input: 0, output: 0, reasoning: 0, cost: 0 }, finished: false };
  fs.writeFileSync(path.join(LOGS_DIR, 'LATEST.txt'), `${path.basename(dir)}\n`, 'utf-8');

  append(
    'run.txt',
    [
      `Quantum Course run — ${new Date().toISOString()}`,
      `mode: ${mode}`,
      `args: ${args.join(' ') || '(none)'}`,
      `pid: ${process.pid} | node ${process.version} | cwd ${process.cwd()}`,
      `provider: ${process.env.LLM_PROVIDER || 'openrouter (default)'} | writer: ${process.env.LLM_PROVIDER === 'ollama' ? process.env.OLLAMA_MODEL || 'glm-5.3-flash' : process.env.OPENROUTER_MODEL || '(default)'} | judge: ${(process.env.LLM_PROVIDER === 'ollama' ? process.env.OLLAMA_JUDGE_MODEL : process.env.JUDGE_MODEL) || '(cross-model default)'}`,
      `JUDGE_CONCURRENCY=${process.env.JUDGE_CONCURRENCY || '(all)'}`,
      '='.repeat(100),
      '',
    ].join('\n')
  );
  append('llm.txt', `time     | agent            | model                                              | key          | ms     | outcome     | detail\n`);

  // Tee the console into the run files.
  const levels: Array<['log' | 'info' | 'warn' | 'error', string]> = [
    ['log', 'INFO'],
    ['info', 'INFO'],
    ['warn', 'WARN'],
    ['error', 'ERROR'],
  ];
  for (const [method, label] of levels) {
    const original = console[method].bind(console);
    console[method] = (...parts: unknown[]) => {
      original(...parts);
      const text = stripAnsi(parts.map((p) => (typeof p === 'string' ? p : util.inspect(p, { depth: 4 }))).join(' '));
      const line = text
        .split('\n')
        .map((l) => `[${clock()}] [${label.padEnd(5)}] ${l}`)
        .join('\n');
      append('run.txt', line + '\n');
      if (label === 'WARN' || label === 'ERROR') {
        if (run) label === 'WARN' ? run.warnings++ : run.errors++;
        append('errors.txt', line + '\n');
      }
    };
  }

  process.on('exit', (code) => finishRunLog(code === 0 ? 'completed' : `exited with code ${code}`));
  for (const sig of ['SIGINT', 'SIGTERM'] as const) {
    process.once(sig, () => {
      finishRunLog(`interrupted (${sig})`);
      process.exit(130);
    });
  }
  process.on('uncaughtException', (err) => {
    append('errors.txt', `[${clock()}] [FATAL] ${err?.stack || err}\n`);
    finishRunLog('crashed');
    throw err;
  });
  return dir;
}

/** Dollars spent by this run so far, as reported by OpenRouter per request (0 before any call). */
export function runCostUsd(): number {
  return run?.tokens.cost ?? 0;
}

/** One line per LLM request, used by BaseAgent. */
export function logLlmCall(entry: { agent: string; model: string; keyId: string; ms: number; outcome: string; detail?: string; usage?: { inputTokens: number; outputTokens: number; reasoningTokens: number; costUsd: number } }) {
  if (!run) return;
  run.llm[entry.outcome] = (run.llm[entry.outcome] || 0) + 1;
  const u = entry.usage;
  if (u) {
    run.tokens.input += u.inputTokens;
    run.tokens.output += u.outputTokens;
    run.tokens.reasoning += u.reasoningTokens;
    run.tokens.cost += u.costUsd;
  }
  const tok = u ? `in ${String(u.inputTokens).padStart(6)} out ${String(u.outputTokens).padStart(6)} (think ${String(u.reasoningTokens).padStart(6)}) $${u.costUsd.toFixed(5)}` : 'tokens n/a';
  append(
    'llm.txt',
    `${clock()} | ${entry.agent.padEnd(16)} | ${entry.model.padEnd(50)} | ${entry.keyId.padEnd(12)} | ${String(entry.ms).padStart(6)} | ${entry.outcome.padEnd(11)} | ${tok} | ${(entry.detail || '').replace(/\s+/g, ' ').slice(0, 160)}\n`
  );
}

export function finishRunLog(status: string) {
  if (!run || run.finished) return;
  run.finished = true;
  const mins = ((Date.now() - run.started) / 60000).toFixed(1);
  const llmTotal = Object.values(run.llm).reduce((a, b) => a + b, 0);
  append(
    'summary.txt',
    [
      `Run: ${path.basename(run.dir)}`,
      `Status: ${status}`,
      `Duration: ${mins} min`,
      `Warnings: ${run.warnings} | Errors: ${run.errors}`,
      `LLM calls: ${llmTotal} (${Object.entries(run.llm).map(([k, v]) => `${k} ${v}`).join(', ') || 'none'})`,
      `Tokens: input ${run.tokens.input} | output ${run.tokens.output} (of which reasoning ${run.tokens.reasoning}) | cost $${run.tokens.cost.toFixed(4)}`,
      `Ended: ${new Date().toISOString()}`,
      '',
    ].join('\n')
  );
  append('run.txt', `\n${'='.repeat(100)}\nRun ${status} after ${mins} min\n`);
}
