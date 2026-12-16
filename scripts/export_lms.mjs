// Arranges published lecture videos for LMS upload, one folder per level and module, plus a manifest:
//   node scripts/export_lms.mjs [B I ...]      (module prefixes; default B)
// Output: output/LMS/<Level>/<Module title>/<ClassId - title>.mp4 and output/LMS/manifest.csv.
// Files are hard links to output/<class>_master_lecture.mp4 (no extra disk space); falls back to a copy.
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const prefixes = process.argv.slice(2).length ? process.argv.slice(2) : ['B'];
const curriculum = JSON.parse(fs.readFileSync(path.join(ROOT, 'lectures_workspace/course/curriculum.json'), 'utf8'));
const libraryFile = path.join(ROOT, 'lectures_workspace/library/library.json');
const episodes = fs.existsSync(libraryFile) ? JSON.parse(fs.readFileSync(libraryFile, 'utf8')).episodes || {} : {};
const LMS = path.join(ROOT, 'output', 'LMS');

const safe = (s) => s.replace(/[\\/:*?"<>|]/g, '').replace(/\s+/g, ' ').trim();
const levelName = (level) => safe(String(level).replace(/\s*\(.*\)$/, ''));

const rows = [['level', 'module', 'module_title', 'class_id', 'class_title', 'duration_min', 'file']];
const missing = [];
for (const moduleId of curriculum.sequence) {
  if (!prefixes.some((p) => moduleId.startsWith(p))) continue;
  const mod = curriculum.modules[moduleId];
  const dir = path.join(LMS, levelName(mod.level), safe(`${moduleId} ${mod.moduleTitle}`));
  for (const cls of mod.classes) {
    const src = path.join(ROOT, 'output', `${cls.classId}_master_lecture.mp4`);
    if (episodes[cls.classId]?.status !== 'published' || !fs.existsSync(src)) {
      missing.push(cls.classId);
      continue;
    }
    fs.mkdirSync(dir, { recursive: true });
    const dest = path.join(dir, safe(`${cls.classId} - ${cls.title}`) + '.mp4');
    if (fs.existsSync(dest)) fs.unlinkSync(dest);
    try {
      fs.linkSync(src, dest);
    } catch {
      fs.copyFileSync(src, dest);
    }
    const seconds = episodes[cls.classId]?.video?.durationSeconds;
    rows.push([mod.level, moduleId, mod.moduleTitle, cls.classId, cls.title, seconds ? (seconds / 60).toFixed(1) : '', path.relative(LMS, dest)]);
  }
}

const csv = rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
fs.mkdirSync(LMS, { recursive: true });
fs.writeFileSync(path.join(LMS, 'manifest.csv'), csv + '\n');
console.log(`📦 ${rows.length - 1} videos in ${LMS}`);
if (missing.length) console.log(`⏳ Not yet published: ${missing.join(', ')}`);
