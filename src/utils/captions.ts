import fs from 'fs';
import path from 'path';

interface SceneLike {
  durationInSeconds: number;
  section?: string;
  cues?: Array<{ start: number; end: number; text: string }>;
  narration?: string;
}

const ts = (sec: number, comma: boolean) => {
  const ms = Math.max(0, Math.round(sec * 1000));
  const h = Math.floor(ms / 3600000);
  const m = Math.floor((ms % 3600000) / 60000);
  const s = Math.floor((ms % 60000) / 1000);
  const r = ms % 1000;
  const p = (n: number, w = 2) => String(n).padStart(w, '0');
  return `${p(h)}:${p(m)}:${p(s)}${comma ? ',' : '.'}${p(r, 3)}`;
};

/** Greedy wrap into lines of <= 42 characters. */
function wrap(text: string): string[] {
  const lines: string[] = [];
  let cur = '';
  for (const w of text.split(/\s+/).filter(Boolean)) {
    if (cur && (cur + ' ' + w).length > 42) {
      lines.push(cur);
      cur = w;
    } else cur = cur ? cur + ' ' + w : w;
  }
  if (cur) lines.push(cur);
  return lines;
}

/** Captions: max 2 lines, <= 42 characters per line, timed to the speech of each sentence. */
export function writeCaptionFiles(outDir: string, classId: string, scenes: SceneLike[]): { srt: string; vtt: string } {
  const entries: Array<{ start: number; end: number; lines: string[] }> = [];
  let t0 = 0;
  for (const sc of scenes) {
    const cues = sc.cues?.length ? sc.cues : sc.narration ? [{ start: 0, end: sc.durationInSeconds, text: sc.narration }] : [];
    for (const c of cues) {
      const lines = wrap(c.text);
      const nChunks = Math.ceil(lines.length / 2);
      for (let k = 0; k < nChunks; k++) {
        const a = c.start + ((c.end - c.start) * k) / nChunks;
        const b = c.start + ((c.end - c.start) * (k + 1)) / nChunks;
        entries.push({ start: t0 + a, end: t0 + b, lines: lines.slice(k * 2, k * 2 + 2) });
      }
    }
    t0 += sc.durationInSeconds;
  }
  const srt = entries.map((e, i) => `${i + 1}\n${ts(e.start, true)} --> ${ts(e.end, true)}\n${e.lines.join('\n')}\n`).join('\n');
  const vtt = 'WEBVTT\n\n' + entries.map((e) => `${ts(e.start, false)} --> ${ts(e.end, false)}\n${e.lines.join('\n')}\n`).join('\n');
  const srtPath = path.join(outDir, `${classId}_captions.srt`);
  const vttPath = path.join(outDir, `${classId}_captions.vtt`);
  fs.writeFileSync(srtPath, srt, 'utf-8');
  fs.writeFileSync(vttPath, vtt, 'utf-8');
  return { srt: srtPath, vtt: vttPath };
}

/** Chapter markers (YouTube description format): the first scene of every new section. */
export function writeChapters(outDir: string, classId: string, scenes: SceneLike[]): string {
  const lines: string[] = [];
  let t0 = 0;
  let last = '';
  scenes.forEach((sc, i) => {
    const title = (sc.section || (i === 0 ? 'Introduction' : '')).trim();
    if (title && title !== last) {
      const m = Math.floor(t0 / 60);
      const s = Math.floor(t0 % 60);
      lines.push(`${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')} ${title}`);
      last = title;
    }
    t0 += sc.durationInSeconds;
  });
  const p = path.join(outDir, `${classId}_chapters.txt`);
  fs.writeFileSync(p, lines.join('\n') + '\n', 'utf-8');
  return p;
}
