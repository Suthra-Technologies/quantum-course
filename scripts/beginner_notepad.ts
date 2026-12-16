/**
 * Whole Beginner level as notepad lectures — option A: hand-written scripts only, NO LLM calls ($0).
 *
 *   npx tsx scripts/beginner_notepad.ts build            → storyboards + sentence lists for B1..B12 (SchemaValidator gate)
 *   npx tsx scripts/beginner_notepad.ts run [B3_01 ...]   → voice (free Edge voice) + render, resumable
 *
 * build: each class's authored script (course_content/) is assembled by LectureProducer.validateAuthored (offline
 * rule checks, the same hard gate as --enqueue-authored) → lectures_workspace/notepad/<class>_scenes.json, and its
 * narration is split into sentences (thinking pause after each knowledge-check question) → tools/voice/ceo/<class>_sentences.json.
 * run: scripts/edge_voice.ts then scripts/render_notepad.ts per class; voicing of the next class overlaps rendering.
 * Log: logs/<time>_beginner_notepad/run.txt + summary.txt.
 */
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { spawn } from 'child_process';

const ROOT = process.cwd(); // run from the project root
const NOTEPAD_DIR = path.join(ROOT, 'lectures_workspace', 'notepad');
const SENT_DIR = path.join(ROOT, 'tools', 'voice', 'ceo');
const VOICE_DIR = path.join(ROOT, 'tools', 'voice', 'woman');
const now = new Date();
const p2 = (n: number) => String(n).padStart(2, '0');
const stamp = `${now.getFullYear()}-${p2(now.getMonth() + 1)}-${p2(now.getDate())}_${p2(now.getHours())}-${p2(now.getMinutes())}-${p2(now.getSeconds())}`; // local time, like the pipeline's run logs
const LOG_DIR = path.join(ROOT, 'logs', `${stamp}_beginner_notepad`);
fs.mkdirSync(LOG_DIR, { recursive: true });
const runLog = path.join(LOG_DIR, 'run.txt');
const log = (m: string) => {
  const line = `[${new Date().toLocaleTimeString('en-GB')}] ${m}`;
  console.log(line);
  fs.appendFileSync(runLog, line + '\n');
};
const t0 = Date.now();
const summary = (status: string, lines: string[]) =>
  fs.writeFileSync(path.join(LOG_DIR, 'summary.txt'), [`Run: ${path.basename(LOG_DIR)}`, `Status: ${status}`, `Duration: ${((Date.now() - t0) / 60000).toFixed(1)} min`, 'LLM calls: 0 (option A: hand-written scripts, no LLM)', 'Cost: $0.0000', ...lines].join('\n') + '\n');

async function beginnerClasses(): Promise<Array<{ module: any; index: number; classId: string }>> {
  const cur = JSON.parse(fs.readFileSync(path.join(ROOT, 'lectures_workspace', 'course', 'curriculum.json'), 'utf8'));
  const modules: any[] = Array.isArray(cur.modules) ? cur.modules : Object.values(cur.modules ?? {});
  const out: Array<{ module: any; index: number; classId: string }> = [];
  for (const m of modules) {
    if (!/^B\d+$/.test(m.moduleId)) continue;
    m.classes.forEach((c: any, i: number) => out.push({ module: m, index: i, classId: c.classId }));
  }
  return out.sort((a, b) => a.classId.localeCompare(b.classId, undefined, { numeric: true }));
}

async function build() {
  // imported lazily: these modules read .env and the course at import time
  const { ClassProducer } = await import('../src/agentic/ClassProducer');
  const { LectureProducer } = await import('../src/agentic/LectureProducer');
  const { DEFAULT_LOOP_CONFIG } = await import('../src/agentic/types');
  const { CourseMemory } = await import('../src/agentic/CourseMemory');
  const { splitSentences } = await import('../src/tools/ttsTool');
  fs.mkdirSync(NOTEPAD_DIR, { recursive: true });
  const classes = await beginnerClasses();
  const types: Record<string, number> = {};
  const rows: string[] = [];
  let failed = 0;
  for (const c of classes) {
    const brief = await new ClassProducer().buildBrief(c.module, c.index, new CourseMemory(c.module.moduleId));
    const res = new LectureProducer(DEFAULT_LOOP_CONFIG, path.join(NOTEPAD_DIR, '_checkpoints', c.classId)).validateAuthored(brief);
    if (res.critical) {
      failed++;
      rows.push(`${c.classId}: FAILED rule checks (${res.critical} critical) — skipped`);
      log(`❌ ${c.classId}: ${res.critical} critical issue(s); not built`);
      continue;
    }
    const scenes = res.lecture.scenes;
    scenes.forEach((s: any) => (types[s.type] = (types[s.type] ?? 0) + 1));
    fs.writeFileSync(path.join(NOTEPAD_DIR, `${c.classId}_scenes.json`), JSON.stringify({ classId: c.classId, title: c.module.classes[c.index].title, moduleId: c.module.moduleId, scenes }, null, 1));
    const sentences: Array<{ text: string; pause: number; scene: number }> = [];
    scenes.forEach((s: any, i: number) => {
      const parts = splitSentences(String(s.narration ?? '').trim()).filter(Boolean);
      const check = s.type === 'pause_question' || s.type === 'pause_check';
      const q = check ? parts.findIndex((p) => p.trim().endsWith('?')) : -1;
      parts.forEach((p, k) => {
        let pause = 0.65;
        if (k === q) pause = 4.6; // thinking time after the question
        if (k === parts.length - 1) pause = Math.max(pause, 0.9);
        sentences.push({ text: p.trim(), pause, scene: i });
      });
    });
    fs.writeFileSync(path.join(SENT_DIR, `${c.classId}_sentences.json`), JSON.stringify(sentences, null, 1));
    rows.push(`${c.classId}: ${scenes.length} scenes, ${sentences.length} sentences, score ${res.score}`);
    log(`✅ ${c.classId}: ${scenes.length} scenes, ${sentences.length} sentences`);
  }
  log(`scene types: ${JSON.stringify(types)}`);
  summary(failed ? 'built with failures' : 'built', [`Classes: ${classes.length}, failed: ${failed}`, ...rows]);
}

const sh = (args: string[], env: Record<string, string> = {}) =>
  new Promise<number>((resolve) => {
    const p = spawn('npx', ['tsx', ...args], { cwd: ROOT, shell: true, env: { ...process.env, ...env } });
    const out = fs.createWriteStream(runLog, { flags: 'a' });
    p.stdout.on('data', (d) => out.write(d));
    p.stderr.on('data', (d) => out.write(d));
    p.on('close', (code) => {
      out.end();
      resolve(code ?? 1);
    });
  });

/** Text fingerprint of a class's sentence list: the voice is redone only when the words or pauses change. */
const sentHash = (id: string) => crypto.createHash('sha1').update(fs.readFileSync(path.join(SENT_DIR, `${id}_sentences.json`))).digest('hex').slice(0, 12);

async function run(only: string[]) {
  const ids = (await beginnerClasses()).map((c) => c.classId).filter((id) => fs.existsSync(path.join(NOTEPAD_DIR, `${id}_scenes.json`)) && (!only.length || only.includes(id)));
  log(`run: ${ids.length} classes: ${ids.join(' ')}`);
  const results: Record<string, string> = {};
  const voiced: Record<string, Promise<boolean>> = {};
  // voicing runs one class ahead of rendering (network vs CPU)
  const voice = async (id: string) => {
    const wav = path.join(VOICE_DIR, `${id}_woman.wav`);
    const mark = path.join(VOICE_DIR, `${id}_woman.hash`);
    const h = sentHash(id);
    if (fs.existsSync(wav) && fs.existsSync(mark) && fs.readFileSync(mark, 'utf8') === h) return true;
    log(`🎙  ${id}: voicing`);
    const code = await sh(['scripts/edge_voice.ts', id], { FORCE_VOICE: '1' });
    if (code === 0) fs.writeFileSync(mark, h);
    else log(`❌ ${id}: voicing failed (exit ${code})`);
    return code === 0;
  };
  let chain: Promise<unknown> = Promise.resolve();
  for (const id of ids) chain = voiced[id] = chain.then(() => voice(id));
  for (const id of ids) {
    if (!(await voiced[id])) {
      results[id] = 'voice failed';
      continue;
    }
    const force = process.env.FORCE_RENDER === '1';
    const out = path.join(ROOT, 'output', `${id}_masterclass.mp4`);
    const wav = path.join(VOICE_DIR, `${id}_woman.wav`);
    if (!force && fs.existsSync(out) && fs.statSync(out).mtimeMs > fs.statSync(wav).mtimeMs && fs.statSync(out).mtimeMs > fs.statSync(path.join(NOTEPAD_DIR, `${id}_scenes.json`)).mtimeMs) {
      results[id] = 'already rendered';
      log(`⏭  ${id}: already rendered`);
      continue;
    }
    log(`🎬 ${id}: rendering MasterClass`);
    const code = await sh(['scripts/render_masterclass.ts', id]);
    results[id] = code === 0 ? 'rendered' : `render failed (exit ${code})`;
    log(code === 0 ? `✅ ${id}: done` : `❌ ${id}: render failed (exit ${code})`);
    summary('running', Object.entries(results).map(([k, v]) => `${k}: ${v}`));
  }
  const bad = Object.values(results).filter((v) => v.includes('failed')).length;
  summary(bad ? 'completed with failures' : 'completed', Object.entries(results).map(([k, v]) => `${k}: ${v}`));
  log(`finished: ${ids.length - bad}/${ids.length} ok`);
}

const [cmd, ...rest] = process.argv.slice(2);
(cmd === 'build' ? build() : cmd === 'run' ? run(rest) : Promise.reject(new Error('usage: build | run [classIds]'))).catch((e) => {
  log(`ERROR ${e?.stack ?? e}`);
  summary('error', [String(e?.message ?? e)]);
  process.exit(1);
});
