import fs from 'fs';
import path from 'path';

const CONTENT_DIR = path.resolve('course_content');

const modules = fs.readdirSync(CONTENT_DIR).filter(d => fs.statSync(path.join(CONTENT_DIR, d)).isDirectory());

const stats = [];

for (const mod of modules) {
  const modDir = path.join(CONTENT_DIR, mod);
  const classes = fs.readdirSync(modDir).filter(d => fs.statSync(path.join(modDir, d)).isDirectory());
  
  for (const cls of classes) {
    const clsDir = path.join(modDir, cls);
    const files = fs.readdirSync(clsDir).filter(f => f.startsWith('seg_') && f.endsWith('.json'));
    
    let totalScenes = 0;
    let totalWords = 0;
    let pauseCount = 0;
    let conversationalCount = 0;
    let codeScenes = 0;
    let mathScenes = 0;
    
    for (const f of files) {
      try {
        const seg = JSON.parse(fs.readFileSync(path.join(clsDir, f), 'utf8'));
        const scenes = seg.scenes || [];
        totalScenes += scenes.length;
        
        for (const s of scenes) {
          const narration = s.narration || '';
          const words = narration.trim().split(/\s+/).filter(Boolean);
          totalWords += words.length;
          
          if (/pause\s*:/i.test(narration)) pauseCount++;
          if (/\b(you|your|we|let's|notice|think)\b/i.test(narration)) conversationalCount++;
          if (s.type === 'code_snippet' || s.code) codeScenes++;
          if (s.type === 'equation_build' || s.type === 'math_formula' || s.formula || s.steps) mathScenes++;
        }
      } catch (err) {
        // ignore parse error
      }
    }
    
    const conversationalRatio = totalScenes > 0 ? (conversationalCount / totalScenes) : 0;
    const pauseDensity = totalScenes > 0 ? (pauseCount / totalScenes) : 0;
    
    // Assessment category based on conversational ratio, pause density, word count
    let tier = 'Polish';
    let recommendations = [];
    
    if (pauseCount > 8) {
      recommendations.push(`Reduce formulaic 'Pause:' prompts (${pauseCount} found)`);
    }
    if (conversationalRatio < 0.45) {
      recommendations.push(`Increase direct teacher addressing (currently ${(conversationalRatio * 100).toFixed(0)}%)`);
      tier = 'Refine';
    }
    if (totalWords < 800) {
      recommendations.push(`Derivations too brief (${totalWords} words) - expand step-by-step reasoning`);
      tier = 'Expand';
    }
    if (codeScenes === 0 && mod >= 'B5') {
      recommendations.push('Consider adding hands-on Qiskit / Python demonstration');
    }
    
    stats.push({
      classId: cls,
      module: mod,
      segments: files.length,
      scenes: totalScenes,
      words: totalWords,
      conversationalRatio: (conversationalRatio * 100).toFixed(1),
      pauseCount,
      codeScenes,
      mathScenes,
      tier,
      recommendations: recommendations.length ? recommendations : ['Strong baseline - ready with minor wording polish']
    });
  }
}

// Write JSON output
fs.writeFileSync('scripts/audit_39_classes_report.json', JSON.stringify(stats, null, 2));

console.log(`Audited ${stats.length} classes across ${modules.length} modules.`);
const tierCounts = stats.reduce((acc, s) => { acc[s.tier] = (acc[s.tier] || 0) + 1; return acc; }, {});
console.log('Tier Breakdown:', tierCounts);

