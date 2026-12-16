import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { ROOT_DIR } from '../utils/paths.js';
import { VisualConcentrationData } from '../agent/lectureScriptAgent.js';
import { narrationSeconds } from './LectureAgents.js';
import { ClassBrief, LessonPlan } from './types.js';

/**
 * Hand-authored class content: course_content/<module>/<class>/plan.json + seg_NN.json.
 *
 * When a class has authored content, LectureProducer uses its plan instead of the LessonPlanner and its
 * segments instead of the SegmentWriter. Authored segments still pass the same SchemaValidator gate and
 * LLM review; they are never rewritten by the writer model (a failed review holds the class for an edit).
 *
 *   plan.json    a LessonPlan (learningObjectives, segments[{ id, title, objective, keyPoints, newTerms, targetSeconds }], ...)
 *   seg_01.json  { "segmentId": "seg_01", "scenes": [ { "type", "beat", "sources", "narration", ...fields } ] }
 *
 * Scene ids, section, durations and the storyboard wrapper are filled in here, the same way the writer's output is.
 */
export const AUTHORED_DIR = path.join(ROOT_DIR, 'course_content');

export function authoredDir(moduleId: string, classId: string): string {
  return path.join(AUTHORED_DIR, moduleId, classId);
}

export function hasAuthoredContent(moduleId: string, classId: string): boolean {
  return fs.existsSync(path.join(authoredDir(moduleId, classId), 'plan.json'));
}

export function loadAuthoredPlan(moduleId: string, classId: string): LessonPlan | null {
  const file = path.join(authoredDir(moduleId, classId), 'plan.json');
  return fs.existsSync(file) ? (JSON.parse(fs.readFileSync(file, 'utf-8')) as LessonPlan) : null;
}

/** The authored segment as a storyboard, or null when the class has no file for it. */
export function loadAuthoredSegment(brief: ClassBrief): VisualConcentrationData | null {
  const seg = brief.segment?.plan;
  if (!seg) throw new Error('loadAuthoredSegment needs brief.segment');
  const file = path.join(authoredDir(brief.moduleId, brief.classId), `${seg.id}.json`);
  if (!fs.existsSync(file)) return null;
  const raw = JSON.parse(fs.readFileSync(file, 'utf-8')) as { scenes: VisualConcentrationData['scenes'] };
  const scenes = (raw.scenes || []).map((s, i) => ({
    ...s,
    id: `${seg.id}_s${i + 1}`,
    narration: String(s.narration || '').trim(),
    section: seg.title,
    durationInSeconds: narrationSeconds(s.narration),
  }));
  return {
    classId: brief.classId,
    classTitle: brief.classTitle,
    moduleId: brief.moduleId,
    level: brief.level || '',
    targetDurationSeconds: seg.targetSeconds,
    theme: 'tech-dark',
    teacherVoice: 'en-US-JennyNeural',
    narrationScript: scenes.map((s) => s.narration).join(' '),
    provenance: 'authored',
    scenes,
  };
}

/** Fingerprint of every authored file of a class; a change invalidates saved reviews of that class. */
export function authoredHash(moduleId: string, classId: string): string | undefined {
  const dir = authoredDir(moduleId, classId);
  if (!fs.existsSync(dir)) return undefined;
  const h = crypto.createHash('sha1');
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.json')).sort()) h.update(f).update(fs.readFileSync(path.join(dir, f)));
  return h.digest('hex').slice(0, 12);
}

/** Fingerprint of one segment's storyboard, so a saved review is reused only for the exact same content. */
export function segmentHash(data: VisualConcentrationData): string {
  return crypto.createHash('sha1').update(JSON.stringify(data.scenes)).digest('hex').slice(0, 12);
}
