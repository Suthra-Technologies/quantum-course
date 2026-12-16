import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

const dateStr = new Date().toISOString().slice(0, 10);
const ARCHIVE_WORKSPACE_DIR = path.join(ROOT_DIR, 'lectures_workspace', `_archive_${dateStr}`);
const ARCHIVE_OUTPUT_DIR = path.join(ROOT_DIR, 'output', `_archive_${dateStr}`);

console.log(`📦 Archiving current progress to:\n  - ${ARCHIVE_WORKSPACE_DIR}\n  - ${ARCHIVE_OUTPUT_DIR}\n`);

// 1. Ensure target archive directories exist
fs.mkdirSync(ARCHIVE_WORKSPACE_DIR, { recursive: true });
fs.mkdirSync(ARCHIVE_OUTPUT_DIR, { recursive: true });

// 2. Move video outputs and logs
const outputDir = path.join(ROOT_DIR, 'output');
if (fs.existsSync(outputDir)) {
  const files = fs.readdirSync(outputDir);
  let count = 0;
  for (const f of files) {
    if (f.startsWith('_archive_')) continue;
    const src = path.join(outputDir, f);
    if (fs.statSync(src).isDirectory()) continue;
    const dst = path.join(ARCHIVE_OUTPUT_DIR, f);
    if (fs.existsSync(dst)) fs.unlinkSync(dst);
    fs.renameSync(src, dst);
    count++;
  }
  console.log(`✅ Archived ${count} output files into ${path.relative(ROOT_DIR, ARCHIVE_OUTPUT_DIR)}`);
}

// 2b. Move log files from lectures_workspace
const wsDir = path.join(ROOT_DIR, 'lectures_workspace');
if (fs.existsSync(wsDir)) {
  const wsFiles = fs.readdirSync(wsDir);
  let logCount = 0;
  for (const f of wsFiles) {
    if (f.endsWith('.log')) {
      const src = path.join(wsDir, f);
      const dst = path.join(ARCHIVE_WORKSPACE_DIR, f);
      if (fs.existsSync(dst)) fs.unlinkSync(dst);
      fs.renameSync(src, dst);
      logCount++;
    }
  }
  if (logCount > 0) {
    console.log(`✅ Archived ${logCount} log files into ${path.relative(ROOT_DIR, ARCHIVE_WORKSPACE_DIR)}`);
  }
}

// 3. Move pipeline directories in lectures_workspace
const foldersToArchive = ['checkpoints', 'episodes', 'jobs', 'library', 'memory', 'review'];
for (const folder of foldersToArchive) {
  const src = path.join(ROOT_DIR, 'lectures_workspace', folder);
  const dst = path.join(ARCHIVE_WORKSPACE_DIR, folder);
  if (fs.existsSync(src)) {
    // If destination already exists, remove or merge
    if (fs.existsSync(dst)) {
      fs.rmSync(dst, { recursive: true, force: true });
    }
    fs.renameSync(src, dst);
    console.log(`✅ Archived lectures_workspace/${folder} -> ${path.relative(ROOT_DIR, dst)}`);
    // Recreate empty folder for fresh run
    fs.mkdirSync(src, { recursive: true });
  }
}

// Recreate empty subfolders for jobs
const jobsDir = path.join(ROOT_DIR, 'lectures_workspace', 'jobs');
['pending', 'processing', 'completed', 'failed'].forEach(sub => {
  fs.mkdirSync(path.join(jobsDir, sub), { recursive: true });
});

console.log(`\n🎉 Archiving complete! Active workspace is fresh and ready for a new run.`);
