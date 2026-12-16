/**
 * Renders one still per scene of a storyboard (or of the built-in sample) so layouts can be
 * checked without TTS or a full render:
 *   npx tsx scripts/preview_scenes.ts [storyboard.json] [outDir]
 * Env: PREVIEW_FRACTIONS="0.2,0.5,0.95" (several moments per scene), PREVIEW_CAPTIONS=1 (saved cues +
 * burned captions), PREVIEW_ONLY="3,7" (only those scene numbers).
 */
import fs from 'fs';
import path from 'path';
import { bundle } from '@remotion/bundler';
import { renderStill, selectComposition } from '@remotion/renderer';

const SAMPLE = [
  { type: 'slide', heading: 'Key Terms', points: ['Bit – always exactly 0 or exactly 1', 'Qubit – a state α|0⟩ + β|1⟩', 'Amplitude – a complex number weighting a basis state'], narration: 'a. b. c.', durationInSeconds: 6 },
  { type: 'comparison', heading: 'Bit versus Qubit', leftTitle: 'Classical bit', leftPoints: ['Exactly 0 or exactly 1', 'Reading it shows the value'], rightTitle: 'Qubit', rightPoints: ['Amplitudes on |0⟩ and |1⟩', 'Reading it gives 0 or 1 by chance'], narration: 'a. b. c. d.', durationInSeconds: 6 },
  { type: 'measurement', heading: 'Prepare and Measure', subheading: 'Probabilities are |amplitude|²', stateLabel: '√0.3|0⟩ + √0.7|1⟩', outcomes: [{ label: '0', probability: 0.3 }, { label: '1', probability: 0.7 }], shots: 1000, caption: 'Each run gives one bit; the mix follows the probabilities', narration: 'a. b. c. d.', durationInSeconds: 8 },
];

async function main() {
  const [file, outArg] = process.argv.slice(2);
  const scenes = file ? JSON.parse(fs.readFileSync(file, 'utf-8')).scenes : SAMPLE;
  const out = path.resolve(outArg || 'lectures_workspace/preview');
  fs.mkdirSync(out, { recursive: true });
  const serveUrl = await bundle({ entryPoint: path.resolve('src/remotion/index.ts') });
  for (let i = 0; i < scenes.length; i++) {
    // Render each scene alone, near its end, when every item has been revealed.
    // PREVIEW_CAPTIONS=1 keeps the saved sentence cues and burns captions in, so stills show the real layout.
    const withCaptions = process.env.PREVIEW_CAPTIONS === '1';
    const only = (process.env.PREVIEW_ONLY || '').split(',').map(Number).filter(Boolean);
    if (only.length && !only.includes(i + 1)) continue;
    const scene = { ...scenes[i], paletteIndex: i, cues: withCaptions ? scenes[i].cues : undefined, durationInSeconds: Number(scenes[i].durationInSeconds) || 6 };
    const inputProps = { scenes: [scene], burnCaptions: withCaptions };
    const comp = await selectComposition({ serveUrl, id: 'DynamicVideo', inputProps });
    // Default: one still near the end (everything revealed). PREVIEW_FRACTIONS="0.2,0.5,0.95" renders several moments per scene.
    const fractions = (process.env.PREVIEW_FRACTIONS || '').split(',').map(Number).filter((x) => x > 0 && x <= 1);
    const frames = fractions.length ? fractions.map((f) => Math.min(comp.durationInFrames - 1, Math.round(comp.durationInFrames * f))) : [Math.max(0, comp.durationInFrames - 25)];
    for (const frame of frames) {
      const tag = fractions.length ? `_f${String(frame).padStart(4, '0')}` : '';
      const output = path.join(out, `${String(i + 1).padStart(2, '0')}_${scene.type}${tag}.png`);
      await renderStill({ composition: comp, serveUrl, inputProps, output, frame });
      console.log(output);
    }
  }
}
main().catch((e) => { console.error(e); process.exit(1); });
