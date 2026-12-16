import { useEffect, useState } from 'react';
import { continueRender, delayRender } from 'remotion';
import { FONT_FACES } from '../brand/fontData';

/**
 * Locally bundled fonts (assets/fonts → src/remotion/brand/fontData.ts, built by scripts/fonts/build_fonts.py).
 * Rendering never fetches fonts from the network (the old Google Fonts @import timed out in validation runs and
 * silently fell back to Arial). Every composition calls useLocalFonts() once; the first frame waits for the fonts.
 */
export const FONT = {
  ui: "'QN Jost', 'Jost', 'Segoe UI', Arial, sans-serif",
  math: "'QN Math', 'STIX Two Math', 'Cambria Math', 'Times New Roman', serif",
  code: "'QN Code', 'Fira Code', Consolas, monospace",
  hand: "'NoteHand', 'QN Math', 'Segoe Print', cursive",
} as const;

let loading: Promise<void> | null = null;
const loadAll = () => {
  if (!loading) {
    loading = Promise.all(
      FONT_FACES.map((f) =>
        new FontFace(f.family, `url(${f.src})`, { weight: f.weight }).load().then((ff) => {
          (document as any).fonts.add(ff);
        }),
      ),
    ).then(() => undefined);
  }
  return loading;
};

export const useLocalFonts = (): boolean => {
  const [handle] = useState(() => delayRender('local fonts'));
  const [ready, setReady] = useState(false);
  useEffect(() => {
    loadAll()
      .catch((e) => console.error('local font failed to load', e))
      .finally(() => {
        setReady(true);
        requestAnimationFrame(() => continueRender(handle));
      });
  }, [handle]);
  return ready;
};
