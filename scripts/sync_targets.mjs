// Sets each segment's targetSeconds in an authored plan.json to its spoken length at the slow pace
// (106 wpm, +1 s per scene, the same rule as narrationSeconds), and prints the class total:
//   node scripts/sync_targets.mjs P1 P1_02
import fs from 'fs';

const [moduleId, classId] = process.argv.slice(2);
const dir = `course_content/${moduleId}/${classId}/`;
const plan = JSON.parse(fs.readFileSync(dir + 'plan.json', 'utf8'));
let total = 0;
for (const seg of plan.segments) {
  const data = JSON.parse(fs.readFileSync(dir + seg.id + '.json', 'utf8'));
  seg.targetSeconds = data.scenes.reduce((a, s) => {
    const words = String(s.narration || '').split(/\s+/).filter(Boolean).length;
    return a + Math.max(3, Math.round((words / 106) * 60) + 1);
  }, 0);
  total += seg.targetSeconds;
}
fs.writeFileSync(dir + 'plan.json', JSON.stringify(plan, null, 2) + '\n');
console.log(`${classId}: ${total}s (${(total / 60).toFixed(1)} min)`);
