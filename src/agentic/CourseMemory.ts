import fs from 'fs';
import path from 'path';
import { ROOT_DIR } from '../utils/paths.js';
import { VisualConcentrationData } from '../agent/lectureScriptAgent.js';
import { writeJsonAtomic } from '../utils/jsonStore.js';
import { PriorClassSummary } from './types.js';

export const MEMORY_DIR = path.resolve(ROOT_DIR, 'lectures_workspace/memory');

/**
 * Forward-propagation store. Only classes accepted by the review panel are recorded,
 * and each new class is written and judged against what earlier classes already taught.
 */
export class CourseMemory {
  private readonly file: string;

  constructor(private readonly moduleId: string) {
    fs.mkdirSync(MEMORY_DIR, { recursive: true });
    this.file = path.join(MEMORY_DIR, `${moduleId}.json`);
  }

  public load(): PriorClassSummary[] {
    if (!fs.existsSync(this.file)) return [];
    try {
      return JSON.parse(fs.readFileSync(this.file, 'utf-8')).classes || [];
    } catch {
      return [];
    }
  }

  /** Summaries of accepted classes that come before `classId` in the module, in order. */
  public priorTo(classId: string, limit = 6): PriorClassSummary[] {
    return this.load()
      .filter((c) => c.classId < classId)
      .sort((a, b) => a.classId.localeCompare(b.classId))
      .slice(-limit);
  }

  public record(data: VisualConcentrationData, qualityScore: number): PriorClassSummary {
    const summary = CourseMemory.summarize(data, qualityScore);
    const classes = this.load().filter((c) => c.classId !== data.classId);
    classes.push(summary);
    classes.sort((a, b) => a.classId.localeCompare(b.classId));
    writeJsonAtomic(this.file, { moduleId: this.moduleId, updatedAt: new Date().toISOString(), classes });
    return summary;
  }

  public forget(classId: string) {
    const classes = this.load().filter((c) => c.classId !== classId);
    writeJsonAtomic(this.file, { moduleId: this.moduleId, updatedAt: new Date().toISOString(), classes });
  }

  /** Deterministic summary taken from the accepted storyboard (no extra LLM call). */
  public static summarize(data: VisualConcentrationData, qualityScore: number): PriorClassSummary {
    const keyConcepts = new Set<string>();
    const formulas: string[] = [];
    let nextTeaser: string | undefined;

    for (const s of data.scenes) {
      if (s.heading && s.type !== 'title' && s.type !== 'outro') keyConcepts.add(s.heading);
      (s.points || []).slice(0, 2).forEach((p) => keyConcepts.add(p));
      if (s.type === 'math_formula' && s.formula) formulas.push(s.formula);
      if (s.type === 'outro' && s.subtext) nextTeaser = s.subtext;
    }

    return {
      classId: data.classId,
      classTitle: data.classTitle,
      keyConcepts: [...keyConcepts].slice(0, 10),
      formulas: formulas.slice(0, 4),
      nextTeaser,
      qualityScore,
    };
  }
}
