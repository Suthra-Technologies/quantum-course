import fs from 'fs';
import path from 'path';
import { ROOT_DIR } from '../utils/paths.js';
import { readJson, writeJsonAtomic } from '../utils/jsonStore.js';
import { MediaQA, QAReport } from '../workers/MediaQA.js';

export const LIBRARY_DIR = path.resolve(ROOT_DIR, 'lectures_workspace/library');
const LIBRARY_FILE = path.join(LIBRARY_DIR, 'library.json');

export interface LibraryEntry {
  classId: string;
  moduleId: string;
  moduleTitle?: string;
  level?: string;
  classTitle: string;
  chapterTitle?: string;
  subchapterTitle?: string;
  status: 'published' | 'needs_review';
  /** 'legacy' = imported from the old single-judge pipeline. */
  source: 'agentic' | 'legacy';
  revision: number;
  video: { masterPath: string; rawPath?: string; durationSeconds: number; sizeMB: number; resolution: string };
  audio?: { path: string; voice: string; provider: string; durationSeconds: number };
  quality: {
    qualityScore: number;
    confidence?: number;
    agreement?: number;
    judges?: Array<{ judge: string; score: number; confidence: number }>;
    mediaQA?: QAReport;
    /** Vision-model review of rendered frames. */
    videoReview?: { score: number; confidence: number; issues: string[]; error?: string };
  };
  episodeJsonPath?: string;
  renderedBy?: string;
  publishedAt: string;
}

interface LibraryFile {
  version: 1;
  updatedAt: string;
  episodes: Record<string, LibraryEntry>;
}

/** Catalog of every exported lecture video with its quality evidence. */
export class VideoLibrary {
  constructor(private readonly file = LIBRARY_FILE) {}

  private load(): LibraryFile {
    return readJson<LibraryFile>(this.file, { version: 1, updatedAt: new Date().toISOString(), episodes: {} });
  }

  private save(lib: LibraryFile) {
    lib.updatedAt = new Date().toISOString();
    writeJsonAtomic(this.file, lib);
  }

  public register(entry: Omit<LibraryEntry, 'revision' | 'publishedAt'>): LibraryEntry {
    const lib = this.load();
    const previous = lib.episodes[entry.classId];
    const full: LibraryEntry = {
      ...entry,
      revision: (previous?.revision || 0) + 1,
      publishedAt: new Date().toISOString(),
    };
    lib.episodes[entry.classId] = full;
    this.save(lib);
    return full;
  }

  /** Changes an entry's status without bumping its revision (used by the quality audit). */
  public setStatus(classId: string, status: LibraryEntry['status'], note?: string) {
    const lib = this.load();
    const e = lib.episodes[classId];
    if (!e) return;
    e.status = status;
    if (note) (e as any).statusNote = note;
    this.save(lib);
  }

  public get(classId: string): LibraryEntry | undefined {
    return this.load().episodes[classId];
  }

  public list(filter: { moduleId?: string; status?: LibraryEntry['status'] } = {}): LibraryEntry[] {
    return Object.values(this.load().episodes)
      .filter((e) => !filter.moduleId || e.moduleId === filter.moduleId)
      .filter((e) => !filter.status || e.status === filter.status)
      .sort((a, b) => a.classId.localeCompare(b.classId));
  }

  /** A class counts as done when it is published, its file exists, and it meets the quality bar. */
  public isPublished(classId: string, minQuality: number, minDurationSeconds = 0): boolean {
    const e = this.get(classId);
    return (
      !!e &&
      e.status === 'published' &&
      e.quality.qualityScore >= minQuality &&
      e.video.durationSeconds >= minDurationSeconds &&
      fs.existsSync(e.video.masterPath)
    );
  }

  /** `minDuration` lets callers treat videos far shorter than their class target as unfinished. */
  public moduleStatus(moduleId: string, classIds: string[], minQuality: number, minDuration: (classId: string) => number = () => 0) {
    const done = classIds.filter((id) => this.isPublished(id, minQuality, minDuration(id)));
    const scores = done.map((id) => this.get(id)!.quality.qualityScore);
    return {
      isComplete: classIds.length > 0 && done.length === classIds.length,
      completedClasses: done.length,
      totalClasses: classIds.length,
      avgConfidence: scores.length ? Math.round((scores.reduce((a, b) => a + b, 0) / scores.length) * 10) / 10 : 0,
    };
  }

  public stats() {
    const all = this.list();
    const published = all.filter((e) => e.status === 'published');
    return {
      total: all.length,
      published: published.length,
      needsReview: all.length - published.length,
      totalMinutes: Math.round((published.reduce((a, e) => a + e.video.durationSeconds, 0) / 60) * 10) / 10,
      avgQuality: published.length
        ? Math.round((published.reduce((a, e) => a + e.quality.qualityScore, 0) / published.length) * 10) / 10
        : 0,
    };
  }

  /**
   * Imports episodes made by the old pipeline. The score is recomputed from the stored
   * rubric breakdown, because the old judge's headline score could disagree with it, and
   * each video goes through media QA; failures are imported as needs_review.
   */
  public async importLegacyEpisodes(episodesDir: string, checkpointsDir: string, assetsDir: string): Promise<string[]> {
    const qa = new MediaQA();
    if (!fs.existsSync(episodesDir)) return [];
    const imported: string[] = [];
    for (const file of fs.readdirSync(episodesDir).filter((f) => f.endsWith('_episode.json'))) {
      const ep = readJson<any>(path.join(episodesDir, file), null);
      if (!ep?.classId || this.get(ep.classId)) continue;

      const masterPath = ep.videoPath || ep.video?.masterPath;
      if (!masterPath || !fs.existsSync(masterPath)) continue;

      const state = readJson<any>(path.join(checkpointsDir, ep.classId, 'state.json'), {});
      const breakdown = state.evaluationResult?.breakdown;
      const rubricSum = breakdown ? Object.values(breakdown as Record<string, number>).reduce((a, b) => a + Number(b), 0) : undefined;
      const qualityScore = rubricSum ?? state.evaluationResult?.score ?? ep.confidenceScore ?? 0;

      const narration = String(ep.narrationScript || ep.script || '');
      const voice = await qa.checkVoiceover(path.join(assetsDir, `${ep.classId}_voiceover.mp3`), narration);
      const master = await qa.checkMaster(masterPath, {
        audioDurationSeconds: voice.probe?.durationSeconds ?? 0,
        width: 1920,
        height: 1080,
      });
      const mediaQA: QAReport = {
        passed: voice.qa.passed && master.qa.passed,
        score: Math.round((voice.qa.score + master.qa.score) / 2),
        checks: [...voice.qa.checks, ...master.qa.checks],
      };

      this.register({
        classId: ep.classId,
        moduleId: ep.moduleId,
        classTitle: ep.title || ep.classTitle,
        chapterTitle: ep.chapterTitle,
        subchapterTitle: ep.subchapterTitle,
        status: mediaQA.passed ? 'published' : 'needs_review',
        source: 'legacy',
        video: {
          masterPath,
          durationSeconds: Number(ep.durationSeconds) || 0,
          sizeMB: Math.round((fs.statSync(masterPath).size / 1048576) * 100) / 100,
          resolution: ep.resolution || '1920x1080',
        },
        quality: { qualityScore, mediaQA },
        episodeJsonPath: path.join(episodesDir, file),
      });
      const failed = mediaQA.checks.filter((c) => !c.passed).map((c) => `${c.name}: ${c.detail}`);
      imported.push(`${ep.classId} quality ${qualityScore} ${failed.length ? `NEEDS REVIEW (${failed.join('; ')})` : 'ok'}`);
    }
    return imported;
  }

  /** Writes a human-readable INDEX.md next to library.json. */
  public exportIndex(): string {
    const out = path.join(LIBRARY_DIR, 'INDEX.md');
    const s = this.stats();
    const lines = [
      '# Quantum Course — Video Library',
      '',
      `Published: **${s.published}** · Needs review: **${s.needsReview}** · Total runtime: **${s.totalMinutes} min** · Avg quality: **${s.avgQuality}**`,
      '',
      '| Class | Title | Status | Quality | Confidence | Duration | Media QA | Rev | Source | File |',
      '| --- | --- | --- | ---: | ---: | ---: | --- | ---: | --- | --- |',
      ...this.list().map((e) =>
        [
          e.classId,
          e.classTitle,
          e.status,
          e.quality.qualityScore,
          e.quality.confidence ?? '—',
          `${Math.round(e.video.durationSeconds)}s`,
          e.quality.mediaQA ? (e.quality.mediaQA.passed ? 'pass' : 'FAIL') : '—',
          e.revision,
          e.source,
          path.relative(LIBRARY_DIR, e.video.masterPath).replace(/\\/g, '/'),
        ].join(' | ')
      ).map((row) => `| ${row} |`),
      '',
    ];
    fs.mkdirSync(LIBRARY_DIR, { recursive: true });
    fs.writeFileSync(out, lines.join('\n'), 'utf-8');
    return out;
  }
}
