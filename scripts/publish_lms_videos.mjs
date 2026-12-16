// Copies every published Beginner video into the Frappe LMS container and refreshes the course,
// so lessons pick up videos as they finish rendering. Safe to run repeatedly.
//   node scripts/publish_lms_videos.mjs [container] [site]
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';

const container = process.argv[2] || 'lms-frappe-1';
const site = process.argv[3] || 'lms.localhost';
const dest = `/home/frappe/frappe-bench/sites/${site}/public/files/quantum`;
const library = JSON.parse(fs.readFileSync('lectures_workspace/library/library.json', 'utf8')).episodes;

const sh = (args) => execFileSync('docker', args, { stdio: ['ignore', 'pipe', 'inherit'] }).toString();
sh(['exec', container, 'mkdir', '-p', dest]);
const present = new Set(sh(['exec', container, 'ls', dest]).split('\n').filter(Boolean));

let copied = 0;
const published = Object.values(library)
  .filter((e) => /^B\d+_\d+$/.test(e.classId) && e.status === 'published' && e.video?.masterPath)
  .sort((a, b) => a.classId.localeCompare(b.classId, 'en', { numeric: true }));
for (const e of published) {
  const name = `${e.classId}.mp4`;
  if (!fs.existsSync(e.video.masterPath)) {
    console.warn(`missing on disk: ${e.video.masterPath}`);
    continue;
  }
  if (present.has(name)) continue;
  sh(['cp', e.video.masterPath, `${container}:${dest}/${name}`]);
  copied++;
  console.log(`copied ${name}`);
}
sh(['exec', '-u', 'root', container, 'chown', '-R', 'frappe:frappe', dest]);
console.log(`${published.length} published Beginner videos, ${copied} newly copied; refreshing the course...`);
console.log(sh(['exec', container, 'bash', '-lc', `cd /home/frappe/frappe-bench && bench --site ${site} execute charan_lms.setup_course.run`]));
