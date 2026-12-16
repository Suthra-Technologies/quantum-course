// Prints the knowledge-base slides of one or more sections, without the repeated header/footer:
//   node scripts/dump_sections.mjs P1.2 P1.3
import fs from 'fs';

for (const sec of process.argv.slice(2)) {
  const mod = sec.split('.')[0];
  const k = JSON.parse(fs.readFileSync(`assets/extracted/${mod}/module_knowledge.json`, 'utf8'));
  const marker = new RegExp(`\\b${sec.replace('.', '\\.')}\\s`);
  for (const s of k.slides) {
    const t = s.text.join(' ');
    if (!marker.test(t)) continue;
    const body = t
      .replace(/^.*?Module [PBIA]\d+: .+?(—\s+the topic explained from scratch)?\s+(?=\d |WHAT)/, '')
      .replace(/Quantum Computing Program — Beginner to Advanced \d+ ↑ Back to index/, '')
      .trim();
    console.log(`\n[Slide ${s.slideNumber}] ${body}`);
  }
}
