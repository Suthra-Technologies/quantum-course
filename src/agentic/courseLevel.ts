/**
 * Normalizes the course's human-readable level labels and numeric aliases.
 * Returns 0..3 for Prerequisite, Beginner, Intermediate and Advanced.
 */
export function courseLevelIndex(level?: string | number | null): number | undefined {
  if (level === null || level === undefined || String(level).trim() === '') return undefined;
  const value = String(level).trim().toLowerCase();

  // Prefer an explicit "Level N" marker, including labels such as "Foundations (Level 1)".
  const numeric = value.match(/\blevel\s*0*([0-3])\b/i) || value.match(/^0*([0-3])$/);
  if (numeric) return Number(numeric[1]);

  if (/\b(prerequisite|prerequisites|foundation|foundations|foundational)\b/.test(value)) return 0;
  if (/\b(beginner|beginners|introductory)\b/.test(value)) return 1;
  if (/\b(intermediate|intermediates)\b/.test(value)) return 2;
  if (/\b(advanced|expert)\b/.test(value)) return 3;

  return undefined;
}
