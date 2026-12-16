import fs from 'fs';
import path from 'path';
import { AUTHORED_DIR } from '../agentic/authored.js';

/**
 * Few-shot examples taken from the hand-written classes in course_content/ (plans without "generatedBy").
 * Real published segments teach a strong model the exact pacing, sync and visual density far better than a
 * synthetic sample. Picks middle segments (no title/outro) with the most varied drawn visuals.
 */
const DRAWN = new Set(['measurement', 'comparison', 'bar_chart', 'complex_plane', 'complex_number_motion', 'unit_circle_motion', 'math_formula', 'matrix', 'bloch', 'circuit', 'steps']);

interface Candidate {
  classId: string;
  segmentId: string;
  json: string;
  variety: number;
}

let cache: Candidate[] | null = null;

function candidates(): Candidate[] {
  if (cache) return cache;
  cache = [];
  if (!fs.existsSync(AUTHORED_DIR)) return cache;
  for (const mod of fs.readdirSync(AUTHORED_DIR)) {
    const modDir = path.join(AUTHORED_DIR, mod);
    if (!fs.statSync(modDir).isDirectory()) continue;
    for (const classId of fs.readdirSync(modDir)) {
      const dir = path.join(modDir, classId);
      const planFile = path.join(dir, 'plan.json');
      if (!fs.existsSync(planFile)) continue;
      const plan = JSON.parse(fs.readFileSync(planFile, 'utf-8'));
      if (plan.generatedBy) continue; // only hand-written classes are references
      const segs = (plan.segments || []) as Array<{ id: string }>;
      for (const seg of segs.slice(1, -1)) {
        const file = path.join(dir, `${seg.id}.json`);
        if (!fs.existsSync(file)) continue;
        const data = JSON.parse(fs.readFileSync(file, 'utf-8'));
        const types = (data.scenes || []).map((s: any) => s.type);
        if (types.includes('title') || types.includes('outro')) continue;
        const variety = new Set(types.filter((t: string) => DRAWN.has(t))).size;
        cache.push({ classId, segmentId: seg.id, json: JSON.stringify(data, null, 1), variety });
      }
    }
  }
  cache.sort((a, b) => b.variety - a.variety || a.json.length - b.json.length);
  return cache;
}

/** Up to `count` reference segments from other classes, as one prompt block (empty string when none exist). */
export function goldExamples(excludeClassId: string, count = 2, maxChars = 7000): string {
  const picked: Candidate[] = [];
  const usedClasses = new Set<string>([excludeClassId]);
  let chars = 0;
  for (const c of candidates()) {
    if (picked.length >= count) break;
    if (usedClasses.has(c.classId) || chars + c.json.length > maxChars) continue;
    picked.push(c);
    usedClasses.add(c.classId);
    chars += c.json.length;
  }
  return picked.map((c) => `--- ${c.classId} ${c.segmentId} (published reference: notice baton-pass opening, motivation before formulas, spoken math, and forward bridge) ---\n${c.json}`).join('\n\n');
}
