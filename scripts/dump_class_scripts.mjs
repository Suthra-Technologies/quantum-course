import fs from 'fs';
import path from 'path';

function summarizeClass(id) {
  const dir = path.join('course_content', id.split('_')[0], id);
  const plan = JSON.parse(fs.readFileSync(path.join(dir, 'plan.json'), 'utf8'));
  const files = fs.readdirSync(dir).filter(f => f.startsWith('seg_') && f.endsWith('.json')).sort();
  
  const segments = [];
  for (const f of files) {
    const segId = f.replace('.json', '');
    const segPlan = plan.segments.find(s => s.id === segId) || {};
    const data = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
    
    segments.push({
      segId,
      title: segPlan.title || '',
      scenes: data.scenes.map((s, i) => ({
        index: i + 1,
        type: s.type,
        beat: s.beat,
        heading: s.heading || s.title || '',
        subheading: s.subheading || s.subtitle || '',
        narration: s.narration
      }))
    });
  }
  return { id, objectives: plan.learningObjectives, segments };
}

const b101 = summarizeClass('B1_01');
const b102 = summarizeClass('B1_02');

fs.writeFileSync('scripts/b1_01_summary.json', JSON.stringify(b101, null, 2));
fs.writeFileSync('scripts/b1_02_summary.json', JSON.stringify(b102, null, 2));

console.log(`B1_01: ${b101.segments.length} segments, ${b101.segments.reduce((acc, s) => acc + s.scenes.length, 0)} scenes`);
console.log(`B1_02: ${b102.segments.length} segments, ${b102.segments.reduce((acc, s) => acc + s.scenes.length, 0)} scenes`);
