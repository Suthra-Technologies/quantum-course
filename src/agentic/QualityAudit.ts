import fs from 'fs';
import path from 'path';
import { readJson } from '../utils/jsonStore.js';
import { CheckpointManager, CHECKPOINTS_DIR } from '../engine/checkpointEngine.js';
import { VideoLibrary } from '../library/VideoLibrary.js';
import { CourseMemory } from './CourseMemory.js';
import { isTemplateStoryboard } from './judges/SchemaValidator.js';

/**
 * Finds published videos built from the offline template storyboard (made during an LLM
 * outage) and demotes them: library → needs_review, checkpoint → not accepted, removed
 * from course memory. The conveyor then regenerates them like any unfinished class.
 */
export function auditTemplateVideos(library = new VideoLibrary()): string[] {
  const demoted: string[] = [];
  for (const e of library.list({ status: 'published' })) {
    const visualPath = path.join(CHECKPOINTS_DIR, e.classId, 'visual_concentration.json');
    if (!fs.existsSync(visualPath)) continue;
    const data = readJson<any>(visualPath, {});
    if (!isTemplateStoryboard(data)) continue;

    library.setStatus(e.classId, 'needs_review', 'audit: template storyboard published during LLM outage');
    const checkpoint = new CheckpointManager(e.classId);
    const state = checkpoint.loadState();
    checkpoint.saveState({
      stage: 'NEEDS_REVIEW',
      ...(state?.consensus && { consensus: { ...state.consensus, accepted: false, reasons: ['audit: template storyboard'] } }),
    });
    new CourseMemory(e.moduleId).forget(e.classId);
    demoted.push(e.classId);
  }
  return demoted;
}
