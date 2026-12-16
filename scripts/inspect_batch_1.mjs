import fs from 'fs';
import path from 'path';

const classes = ['B1/B1_02', 'B1/B1_03', 'B1/B1_04', 'B2/B2_01', 'B2/B2_02', 'B3/B3_01', 'B3/B3_02', 'B3/B3_03'];
let total = 0;

for (const c of classes) {
  const dir = path.join('course_content', c);
  const files = fs.readdirSync(dir).filter(f => f.startsWith('seg_') && f.endsWith('.json')).sort();
  console.log(`\n=== ${c} ===`);
  for (const f of files) {
    const data = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf-8'));
    data.scenes.forEach((s, idx) => {
      const hasPause = /pause/i.test(s.heading || '') || /pause/i.test(s.narration || '') || s.type === 'pause_question';
      if (hasPause) {
        total++;
        console.log(`  ${f} scene ${idx}: [type: ${s.type}] "${s.heading}" -> "${s.narration.slice(0, 60)}..."`);
      }
    });
  }
}

console.log(`\nTotal pause occurrences in Batch 1: ${total}`);

