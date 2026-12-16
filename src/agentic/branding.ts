/**
 * The course is published without any organisation branding. The source slides carry a
 * "Quantum Nova Labs" footer, so brand names are removed from context and blocked in output.
 */
const BRAND = /\b(?:quantum\s*nova(?:\s*labs)?|q\s*nova(?:\s*(?:labs|lectures|genai|ai))?)\b/gi;

export function containsBrand(text: string): boolean {
  BRAND.lastIndex = 0;
  return BRAND.test(text);
}

/** Removes brand names (and the separator dots they leave behind) from source text. */
export function stripBranding(text: string): string {
  return text
    .replace(BRAND, '')
    .replace(/(?:\s*[·•|]\s*){2,}/g, ' · ')
    .replace(/^\s*[·•|]\s*/gm, '')
    .replace(/[ \t]{2,}/g, ' ');
}
