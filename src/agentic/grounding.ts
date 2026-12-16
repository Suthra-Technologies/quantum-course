import type { ClassBrief } from './types.js';

/**
 * Grounding helpers: keep every agent working from the knowledge base, not from memory.
 *
 * The class knowledge is a list of blocks like "[Slide 241]: …" and "• (Page 16): …".
 * Each segment gets the blocks most relevant to its own title and key points, and scenes must
 * cite those block labels, which SchemaValidator checks against what the writer was shown.
 */

const STOP = new Set(
  'the a an and or of to in on for with by is are be as at from that this it its we our you your into than then also can will more most such each one two'.split(' ')
);

const words = (t: string) =>
  t
    .toLowerCase()
    .replace(/[^a-z0-9|⟩⟨ψφθαβ]+/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 2 && !STOP.has(w));

export interface KnowledgeBlock {
  /** Citation label, e.g. "Slide 241" or "Notes p16". */
  label: string;
  text: string;
}

export function knowledgeBlocks(knowledge: string): KnowledgeBlock[] {
  const blocks: KnowledgeBlock[] = [];
  // Notes lines look like "• (Page 16): …", but stripBranding removes leading bullets, so also split on a bare "(Page N)".
  for (const raw of knowledge.split(/\n\s*\n|\n(?=\s*(?:•\s*)?\(Page\s+\d+\))/)) {
    // Drop a section header such as "[Ronald de Wolf Lecture Notes Excerpts]:" but keep the page text after it.
    const text = raw.replace(/^\s*\[Ronald de Wolf[^\]]*\]:?\s*/i, '').trim();
    if (!text) continue;
    const slide = text.match(/^\[Slide (\d+)\]/);
    const page = text.match(/^(?:•\s*)?\(Page (\d+)\)/);
    if (slide) blocks.push({ label: `Slide ${slide[1]}`, text });
    else if (page) blocks.push({ label: `Notes p${page[1]}`, text });
    else blocks.push({ label: 'Context', text });
  }
  return blocks;
}

/** The knowledge blocks most relevant to the current segment (or the whole class), labelled for citation. */
export function focusedKnowledge(brief: ClassBrief, maxChars: number): string {
  const blocks = knowledgeBlocks(brief.knowledgeContent);
  const seg = brief.segment?.plan;
  const query = new Set(
    words(
      [brief.classTitle, seg?.title, seg?.objective, ...(seg?.keyPoints || []), seg?.workedExample, ...(seg?.newTerms || []).map((t) => t.term)]
        .filter(Boolean)
        .join(' ')
    )
  );
  const scored = blocks
    .map((b, i) => {
      const blockWords = words(b.text);
      const overlap = blockWords.reduce((a, w) => a + (query.has(w) ? 1 : 0), 0);
      // Exact title phrases carry more signal than isolated common tokens.
      const titlePhrases = [brief.classTitle, seg?.title].filter(Boolean) as string[];
      const phraseBoost = titlePhrases.reduce((a, phrase) => {
        const normalized = phrase.toLowerCase().trim();
        return a + (normalized.length > 3 && b.text.toLowerCase().includes(normalized) ? 8 : 0);
      }, 0);
      return { b, i, score: overlap + phraseBoost };
    })
    .filter((x) => x.score > 0)
    .sort((x, y) => y.score - x.score || x.i - y.i);

  // Never fill a missing retrieval result with arbitrary first-page material.
  if (!scored.length) return '';

  const out: string[] = [];
  let used = 0;
  for (const { b } of scored) {
    const entry = `<<${b.label}>> ${b.text.replace(/^\[Slide \d+\]:\s*/, '')}`;
    if (used + entry.length > maxChars && out.length) continue;
    out.push(entry);
    used += entry.length;
    if (used >= maxChars) break;
  }
  return out.join('\n\n');
}

/** Labels a writer may cite: exactly the blocks present in the class knowledge. */
export function citableLabels(knowledge: string): Set<string> {
  const labels = new Set(knowledgeBlocks(knowledge).map((b) => b.label.toLowerCase()));
  // focusedKnowledge formats visible source labels as <<Slide N>> / <<Notes pN>>.
  for (const match of knowledge.matchAll(/<<([^>]+)>>/g)) {
    labels.add(match[1].trim().toLowerCase());
  }
  return labels;
}

export function normalizeCitation(s: string): string {
  const slide = s.match(/slide\s*(\d+)/i);
  if (slide) return `slide ${slide[1]}`;
  const page = s.match(/(?:notes?\s*)?p(?:age)?\.?\s*(\d+)/i);
  if (page) return `notes p${page[1]}`;
  return s.trim().toLowerCase();
}
