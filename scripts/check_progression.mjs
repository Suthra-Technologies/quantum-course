// Checks that no Prerequisite/Beginner class uses a concept before the class that teaches it
// (course_content/progression.json). A narration sentence that flags itself as a preview is allowed.
//   node scripts/check_progression.mjs            all P and B classes
//   node scripts/check_progression.mjs B1_02 ...  only these classes
import fs from 'fs';

const contract = JSON.parse(fs.readFileSync('course_content/progression.json', 'utf8'));
const cur = JSON.parse(fs.readFileSync('lectures_workspace/course/curriculum.json', 'utf8'));
const order = cur.sequence.filter((m) => /^[PB]/.test(m)).flatMap((m) => cur.modules[m].classes.map((c) => c.classId));
const pos = Object.fromEntries(order.map((id, i) => [id, i]));
const only = process.argv.slice(2);
const preview = new RegExp(contract.previewMarkers.join('|'), 'i');
const concepts = contract.concepts.map((c) => ({ ...c, rx: new RegExp(c.re, 'i') }));

let problems = 0;
for (const id of order) {
  if (only.length && !only.includes(id)) continue;
  const dir = `course_content/${id.split('_')[0]}/${id}`;
  if (!fs.existsSync(`${dir}/plan.json`)) continue;
  const plan = JSON.parse(fs.readFileSync(`${dir}/plan.json`, 'utf8'));
  const issues = [];
  let previews = 0;
  for (const seg of plan.segments) {
    const { scenes } = JSON.parse(fs.readFileSync(`${dir}/${seg.id}.json`, 'utf8'));
    scenes.forEach((s, i) => {
      const where = `${seg.id}/s${i + 1}`;
      if (s.type === 'outro') return; // the closing teaser may name the next class's topic
      for (const r of contract.sceneRules)
        if (s.type === r.type && pos[id] < pos[r.notBefore]) issues.push(`${where} ${s.type} scene: ${r.why}`);
      const { narration = '', sources: _s, beat: _b, type: _t, badge: _g, shots: _n, cues: _c, ...screen } = s;
      const screenText = JSON.stringify(screen);
      const sentences = narration.split(/(?<=[.!?])\s+/);
      for (const c of concepts) {
        if (pos[id] >= pos[c.in] || (c.allowIn || []).includes(id)) continue;
        if (c.rx.test(screenText)) issues.push(`${where} on screen uses "${c.name}" (taught in ${c.in})`);
        for (const sent of sentences) {
          if (!c.rx.test(sent)) continue;
          if (preview.test(sent)) previews++;
          else issues.push(`${where} says "${c.name}" (taught in ${c.in}): "${sent.slice(0, 110)}"`);
        }
      }
    });
  }
  if (previews > contract.maxPreviewsPerClass) issues.push(`${previews} preview mentions (max ${contract.maxPreviewsPerClass})`);
  problems += issues.length;
  console.log(issues.length ? `❌ ${id}: ${issues.length} issue(s)` : `✅ ${id}`);
  for (const x of issues.slice(0, 12)) console.log(`     ${x}`);
}
console.log(problems ? `\n${problems} progression issue(s)` : '\nProgression OK');
process.exitCode = problems ? 1 : 0;
