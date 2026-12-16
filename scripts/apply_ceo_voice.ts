import fs from 'fs';
import path from 'path';

function applyCeoVoice(classId: string) {
  const epPath = path.resolve('lectures_workspace/episodes', `${classId}_episode.json`);
  const cuesPath = path.resolve('tools/voice/ceo', `${classId}_ceo.cues.json`);
  const audioPath = path.resolve('assets', `${classId}_ceo_voiceover.mp3`);

  if (!fs.existsSync(epPath)) throw new Error(`Episode not found: ${epPath}`);
  if (!fs.existsSync(cuesPath)) throw new Error(`Cues not found: ${cuesPath}`);
  if (!fs.existsSync(audioPath)) throw new Error(`Audio not found: ${audioPath}`);

  const ep = JSON.parse(fs.readFileSync(epPath, 'utf8'));
  const cues: Array<{ text: string; scene: number; start: number; end: number }> = JSON.parse(fs.readFileSync(cuesPath, 'utf8'));

  const scenes = ep.scenes;
  for (let i = 0; i < scenes.length; i++) {
    const sc = scenes[i];
    const scCues = cues.filter((c) => c.scene === i);
    const nextCues = cues.filter((c) => c.scene === i + 1);

    if (scCues.length === 0) {
      console.warn(`No cues for scene ${i}`);
      continue;
    }

    const sceneStart = scCues[0].start;
    const sceneEnd = nextCues.length ? nextCues[0].start : scCues[scCues.length - 1].end + 1.2;
    sc.durationInSeconds = Math.max(2, sceneEnd - sceneStart);

    // Map cues to be relative to scene start
    sc.cues = scCues.map((c) => ({
      text: c.text,
      start: Math.max(0, c.start - sceneStart),
      end: Math.max(0.1, c.end - sceneStart),
    }));

    // If there is a thinking hold, adjust holdStartSeconds if present
    if (sc.holdSeconds && sc.holdStartSeconds !== undefined && sc.cues.length > 1) {
      sc.holdStartSeconds = sc.cues[0].end + 0.1;
    }
  }

  // Update ep voiceover info
  const lastCue = cues[cues.length - 1];
  const totalDuration = lastCue ? lastCue.end + 1.5 : 500;
  ep.voiceover = {
    audioPath,
    duration: totalDuration,
  };

  fs.writeFileSync(epPath, JSON.stringify(ep, null, 2));
  console.log(`✅ Applied CEO voice to ${classId}: ${scenes.length} scenes, duration ${totalDuration.toFixed(1)}s`);
}

const target = process.argv[2] || 'all';
if (target === 'B1_01' || target === 'all') applyCeoVoice('B1_01');
if (target === 'B1_02' || target === 'all') applyCeoVoice('B1_02');
