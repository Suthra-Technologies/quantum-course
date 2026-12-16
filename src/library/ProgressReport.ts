import fs from 'fs';
import path from 'path';
import { ROOT_DIR } from '../utils/paths.js';
import { readJson } from '../utils/jsonStore.js';
import { CHECKPOINTS_DIR } from '../engine/checkpointEngine.js';
import { JobQueueEngine } from '../engine/jobQueue.js';
import { COURSE_FILE, CourseFile } from '../agentic/CourseBuilder.js';
import { REVIEW_DIR } from '../agentic/ClassProducer.js';
import { VideoLibrary } from './VideoLibrary.js';

export const PROGRESS_FILE = path.resolve(ROOT_DIR, 'PROGRESS.md');

type ClassStatus = 'published' | 'rendering' | 'queued' | 'scripting' | 'needs_review' | 'failed' | 'not_started';

const ICON: Record<ClassStatus, string> = {
  published: '✅',
  rendering: '🎬',
  queued: '📦',
  scripting: '✍️',
  needs_review: '⚠️',
  failed: '❌',
  not_started: '·',
};

/**
 * Writes PROGRESS.md at the project root: a resumable snapshot of the whole course for humans
 * and for an LLM assistant picking the project up in a new session. Regenerated from disk state
 * (curriculum, checkpoints, queue, library), so it is always safe to rebuild.
 */
export function writeProgressReport(minQuality = 85): string {
  const course = readJson<CourseFile | null>(COURSE_FILE, null);
  const library = new VideoLibrary();
  const queue = new JobQueueEngine();
  const jobs = new Map(queue.listJobs().map((j) => [j.classId, j]));
  const lines: string[] = [];

  if (!course) {
    fs.writeFileSync(PROGRESS_FILE, '# Quantum Course — Progress\n\nCourse not built yet. Run `npx tsx src/lectures-cli.ts --build-course`.\n', 'utf-8');
    return PROGRESS_FILE;
  }

  const rows: Array<{ moduleId: string; classId: string; title: string; status: ClassStatus; detail: string; target: number }> = [];
  for (const moduleId of course.sequence) {
    const mod = course.modules[moduleId];
    for (const cls of mod.classes) {
      const target = cls.targetDurationSeconds || 600;
      const entry = library.get(cls.classId);
      const job = jobs.get(cls.classId);
      const dir = path.join(CHECKPOINTS_DIR, cls.classId);
      const state = readJson<any>(path.join(dir, 'state.json'), null);
      const plan = readJson<any>(path.join(dir, 'lesson_plan.json'), null);
      const segDir = path.join(dir, 'segments');
      const segsDone = fs.existsSync(segDir)
        ? fs.readdirSync(segDir).filter((f) => readJson<any>(path.join(segDir, f), {})?.accepted).length
        : 0;

      let status: ClassStatus = 'not_started';
      let detail = '';
      if (entry && entry.status === 'published' && library.isPublished(cls.classId, minQuality, 0.8 * target)) {
        status = 'published';
        detail = `q ${entry.quality.qualityScore}, ${Math.round(entry.video.durationSeconds / 6) / 10} min${entry.quality.videoReview && !entry.quality.videoReview.error ? `, video ${entry.quality.videoReview.score}` : ''}`;
      } else if (job?.status === 'PROCESSING') {
        status = 'rendering';
        detail = `worker ${job.workerId}`;
      } else if (job?.status === 'PENDING') {
        status = 'queued';
        detail = `q ${job.qualityScore ?? '—'}${job.retryCount ? `, retry ${job.retryCount}` : ''}`;
      } else if (job?.status === 'FAILED') {
        status = 'failed';
        detail = String(job.errorTrace || '').slice(0, 80);
      } else if (state?.stage === 'NEEDS_REVIEW' || entry?.status === 'needs_review') {
        status = 'needs_review';
        detail = (state?.consensus?.reasons || [(entry as any)?.statusNote || 'see review file']).slice(0, 2).join('; ').slice(0, 90);
      } else if (plan) {
        status = 'scripting';
        detail = `${segsDone}/${plan.segments?.length ?? '?'} segments accepted`;
      } else if (entry) {
        status = 'needs_review';
        detail = `old ${Math.round(entry.video.durationSeconds)}s clip (below ${Math.round(0.8 * target)}s target)`;
      }
      rows.push({ moduleId, classId: cls.classId, title: cls.title, status, detail, target });
    }
  }

  const count = (s: ClassStatus) => rows.filter((r) => r.status === s).length;
  const published = library.list({ status: 'published' }).filter((e) => rows.some((r) => r.classId === e.classId && r.status === 'published'));
  const minutes = Math.round(published.reduce((a, e) => a + e.video.durationSeconds, 0) / 6) / 10;
  const next = rows.find((r) => r.status === 'scripting') || rows.find((r) => r.status !== 'published' && r.status !== 'queued' && r.status !== 'rendering');
  const qs = queue.getQueueStats();

  lines.push('# Quantum Course — Production Progress');
  lines.push('');
  lines.push(`_Auto-generated ${new Date().toISOString()} from pipeline state. Do not edit; rebuild with \`npx tsx src/lectures-cli.ts --progress\`._`);
  lines.push('');
  lines.push('## Summary');
  lines.push('');
  lines.push(`- **Published:** ${count('published')} / ${rows.length} classes (${minutes} min of video)`);
  lines.push(`- **In flight:** ${count('scripting')} scripting · ${count('queued')} queued · ${count('rendering')} rendering`);
  lines.push(`- **Attention:** ${count('needs_review')} needs review · ${count('failed')} failed`);
  lines.push(`- **Render queue:** pending ${qs.pending} · processing ${qs.processing} · completed ${qs.completed} · failed ${qs.failed}`);
  lines.push(`- **Next up:** ${next ? `${next.classId} — ${next.title} (${next.status.replace('_', ' ')}${next.detail ? `: ${next.detail}` : ''})` : 'nothing — course complete'}`);
  lines.push('');
  lines.push('## Resume');
  lines.push('');
  lines.push('```powershell');
  lines.push('$env:JUDGE_CONCURRENCY = "1"');
  lines.push('npm run lectures:master -- --daemon --workers=1   # continues from the last saved step');
  lines.push('```');
  lines.push('Safe to stop at any time (Ctrl+C). Accepted segments, plans, voice clips and finished renders are reused.');
  lines.push('');
  lines.push('## Modules');
  lines.push('');
  lines.push('| Module | Done | Status |');
  lines.push('| --- | ---: | --- |');
  for (const moduleId of course.sequence) {
    const r = rows.filter((x) => x.moduleId === moduleId);
    const done = r.filter((x) => x.status === 'published').length;
    lines.push(`| ${moduleId} ${course.modules[moduleId].moduleTitle} | ${done}/${r.length} | ${r.map((x) => ICON[x.status]).join(' ')} |`);
  }
  lines.push('');
  lines.push(`Legend: ${Object.entries(ICON).map(([k, v]) => `${v} ${k.replace('_', ' ')}`).join(' · ')}`);
  lines.push('');

  const active = rows.filter((r) => r.status !== 'not_started');
  if (active.length) {
    lines.push('## Classes in progress or done');
    lines.push('');
    lines.push('| Class | Title | Status | Detail |');
    lines.push('| --- | --- | --- | --- |');
    for (const r of active) lines.push(`| ${r.classId} | ${r.title} | ${ICON[r.status]} ${r.status.replace('_', ' ')} | ${r.detail.replace(/\|/g, '/')} |`);
    lines.push('');
  }

  const reviews = fs.existsSync(REVIEW_DIR) ? fs.readdirSync(REVIEW_DIR).filter((f) => f.endsWith('.json')) : [];
  if (reviews.length) {
    lines.push('## Held for review');
    lines.push('');
    for (const f of reviews) {
      const r = readJson<any>(path.join(REVIEW_DIR, f), {});
      lines.push(`- **${r.classId}** (quality ${r.qualityScore}, confidence ${r.confidence}): ${(r.reasons || []).slice(0, 3).join('; ')} — \`lectures_workspace/review/${f}\``);
    }
    lines.push('');
  }

  lines.push('## Where things live');
  lines.push('');
  lines.push('- Course plan: `lectures_workspace/course/curriculum.json`');
  lines.push('- Per class: `lectures_workspace/checkpoints/<class>/` (`lesson_plan.json`, `segments/`, `loop_trace.json`, `state.json`)');
  lines.push('- Render jobs: `lectures_workspace/jobs/{pending,processing,completed,failed}/`');
  lines.push('- Videos: `output/<class>_master_lecture.mp4`; catalog: `lectures_workspace/library/library.json` + `INDEX.md`');
  lines.push('');

  fs.writeFileSync(PROGRESS_FILE, lines.join('\n'), 'utf-8');
  return PROGRESS_FILE;
}
