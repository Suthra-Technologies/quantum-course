/**
 * Sentence list of a published lecture for re-voicing in the presenter's own voice (tools/voice/speak.py).
 * Takes the episode's per-scene sentence cues (the same sentences the captions use) and keeps the pause after
 * each one: 0.65 s normally, the full thinking time after a Pause-and-Think question.
 *   npx tsx scripts/ceo_voice_prep.ts B1_01   → tools/voice/ceo/B1_01_sentences.json
 */
import fs from 'fs';
import path from 'path';

const classId = process.argv[2];
if (!classId) throw new Error('Usage: npx tsx scripts/ceo_voice_prep.ts <classId>');
const ep = JSON.parse(fs.readFileSync(path.resolve('lectures_workspace/episodes', `${classId}_episode.json`), 'utf8'));
const out: Array<{ text: string; pause: number; scene: number }> = [];
ep.scenes.forEach((s: any, i: number) => {
  const cues: Array<{ text: string; start: number; end: number }> = s.cues?.length ? s.cues : [{ text: s.narration, start: 0, end: 0 }];
  cues.forEach((c, k) => {
    let pause = 0.65;
    // the question sentence is the last one ending before the thinking hold
    if (s.holdSeconds && s.holdStartSeconds !== undefined) {
      const next = cues[k + 1];
      if (c.end <= s.holdStartSeconds + 0.05 && (!next || next.start >= s.holdStartSeconds)) pause = s.holdSeconds + 0.6;
    }
    if (k === cues.length - 1) pause = Math.max(pause, 0.9); // a breath between scenes
    out.push({ text: c.text.trim(), pause, scene: i });
  });
});
const file = path.resolve('tools/voice/ceo', `${classId}_sentences.json`);
fs.writeFileSync(file, JSON.stringify(out, null, 1));
console.log(file, out.length, 'sentences,', out.filter((o) => o.pause > 2).length, 'thinking pauses');
