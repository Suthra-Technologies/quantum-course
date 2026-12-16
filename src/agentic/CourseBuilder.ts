import fs from 'fs';
import path from 'path';
import { ROOT_DIR } from '../utils/paths.js';
import { readJson, writeJsonAtomic } from '../utils/jsonStore.js';
import type { CurriculumModuleManifest } from '../agent/curriculumMasterAgent.js';
import { extractKnowledgeModuleTool } from '../tools/knowledgeExtractorTool.js';
import { sectionModule } from '../agent/sectionCatalog.js';

export const KNOWLEDGE_BASE_DIR = path.resolve(ROOT_DIR, 'qnova lectures/knowledge base');
export const COURSE_FILE = path.resolve(ROOT_DIR, 'lectures_workspace/course/curriculum.json');
const PLAN_FILE = path.resolve(ROOT_DIR, 'qnova_lectures_plan.md');

export interface CourseModule extends CurriculumModuleManifest {
  knowledge?: { manifestPath: string; slides: number; images: number; ok: boolean; error?: string };
}

export interface CourseFile {
  courseId: string;
  builtAt: string;
  knowledgeBase: string[];
  sequence: string[];
  modules: Record<string, CourseModule>;
}

/**
 * Parses the module tables in qnova_lectures_plan.md (authored from the knowledge base):
 * `| **P1** | Essential Linear Algebra | ~6 hrs | Class 1: ...<br>Class 2: ... |`
 */
export function parsePlanCatalog(planFile = PLAN_FILE): { sequence: string[]; modules: Record<string, CurriculumModuleManifest> } {
  const modules: Record<string, CurriculumModuleManifest> = {};
  const sequence: string[] = [];
  if (!fs.existsSync(planFile)) return { sequence, modules };

  let level = 'Unassigned';
  for (const line of fs.readFileSync(planFile, 'utf-8').split(/\r?\n/)) {
    const heading = line.match(/^#{2,4}\s+(Level\s+\d+:[^(]*)/i);
    if (heading) level = heading[1].trim();

    const row = line.match(/^\|\s*\*\*([A-Z]\d+)\*\*\s*\|\s*([^|]+?)\s*\|\s*[^|]*\|\s*(.+?)\s*\|\s*$/);
    if (!row) continue;
    const [, moduleId, moduleTitle, classCell] = row;
    const titles = classCell
      .split(/<br\s*\/?>/i)
      .map((c) => c.replace(/^\s*Class\s+\d+\s*:\s*/i, '').trim())
      .filter(Boolean);

    modules[moduleId] = {
      moduleId,
      level,
      moduleTitle: moduleTitle.trim(),
      classes: titles.map((title, i) => ({
        classId: `${moduleId}_${String(i + 1).padStart(2, '0')}`,
        title,
        chapterTitle: `${moduleId}: ${moduleTitle.trim()}`,
        subchapterTitle: `${moduleId}.${i + 1} ${title}`,
        targetDurationSeconds: 600,
      })),
    };
    sequence.push(moduleId);
  }
  return { sequence, modules };
}

/**
 * Phase 1 of the autonomous pipeline: plan the whole course before any script is written.
 * Merges the plan with the hand-tuned core catalog (core wins, so existing videos keep their
 * class ids), extracts every module's slides and diagrams from the knowledge base PPTX, and
 * writes lectures_workspace/course/curriculum.json.
 */
export class CourseBuilder {
  public load(): CourseFile | null {
    return readJson<CourseFile | null>(COURSE_FILE, null);
  }

  public async build(core: Record<string, CurriculumModuleManifest>, options: { reextract?: boolean } = {}): Promise<CourseFile> {
    const plan = parsePlanCatalog();
    const sequence = [...plan.sequence, ...Object.keys(core).filter((m) => !plan.sequence.includes(m))];
    const modules: Record<string, CourseModule> = {};

    console.log(`\n📚 PHASE 1 — COURSE PLAN: ${sequence.length} modules from the knowledge base`);
    for (const moduleId of sequence) {
      const manifest = core[moduleId] || plan.modules[moduleId];
      // Section-locked modules read their slides from the sections' own knowledge-base modules (P4.1 → P4).
      const sources = [...new Set(manifest.classes.map((c) => (c.kbSection ? sectionModule(c.kbSection) : moduleId)))];
      const parts = [];
      for (const source of sources) parts.push(await this.ensureKnowledge(source, options.reextract));
      const knowledge =
        parts.length === 1
          ? parts[0]
          : {
              manifestPath: parts.map((p) => p.manifestPath).join(';'),
              slides: parts.reduce((a, p) => a + p.slides, 0),
              images: parts.reduce((a, p) => a + p.images, 0),
              ok: parts.every((p) => p.ok),
              error: parts.find((p) => p.error)?.error,
            };
      modules[moduleId] = { ...manifest, knowledge };
      console.log(
        `   ${knowledge.ok ? '✅' : '⚠️ '} ${moduleId.padEnd(4)} ${manifest.moduleTitle.slice(0, 48).padEnd(48)} ${String(manifest.classes.length).padStart(2)} classes | ${knowledge.slides} slides, ${knowledge.images} diagrams${knowledge.error ? ` | ${knowledge.error}` : ''}`
      );
    }

    const course: CourseFile = {
      courseId: 'quantum_computing_course_2026',
      builtAt: new Date().toISOString(),
      knowledgeBase: fs.existsSync(KNOWLEDGE_BASE_DIR) ? fs.readdirSync(KNOWLEDGE_BASE_DIR) : [],
      sequence,
      modules,
    };
    writeJsonAtomic(COURSE_FILE, course);
    const classes = Object.values(modules).reduce((a, m) => a + m.classes.length, 0);
    console.log(`   → ${sequence.length} modules, ${classes} classes saved to ${path.relative(ROOT_DIR, COURSE_FILE)}`);
    return course;
  }

  private async ensureKnowledge(moduleId: string, reextract = false): Promise<NonNullable<CourseModule['knowledge']>> {
    const manifestPath = path.resolve(ROOT_DIR, `assets/extracted/${moduleId}/module_knowledge.json`);
    if (reextract || !fs.existsSync(manifestPath)) {
      try {
        const raw = await extractKnowledgeModuleTool.invoke({ moduleId });
        const res = JSON.parse(typeof raw === 'string' ? raw : String(raw));
        if (res.status !== 'success') throw new Error(res.message);
      } catch (err: any) {
        return { manifestPath, slides: 0, images: 0, ok: false, error: `extraction failed: ${String(err?.message || err).slice(0, 80)}` };
      }
    }
    const data = readJson<any>(manifestPath, {});
    const slides = Number(data.totalSlides ?? data.slides?.length ?? 0);
    const images = Number(data.totalImages ?? 0);
    // A module with no slides would make the writer invent content; flag it.
    return { manifestPath, slides, images, ok: slides > 0, error: slides > 0 ? undefined : 'no slides found for this module in the PPTX' };
  }
}
