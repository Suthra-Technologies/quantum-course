export interface ThemeConfig {
  background: string;
  cardBackground: string;
  textColor: string;
  subtitleColor: string;
  accentColor: string;
  badgeBackground: string;
  fontFamily: string;
  headingFontFamily: string;
  mathFontFamily: string;
  codeFontFamily: string;
  cardBorder: string;
  cardShadow: string;
  accentGlow: string;
  gridLineColor: string;
  gridMajorColor: string;
}

/** Scene backgrounds are drawn by <Backdrop> in DynamicVideo (one background for the whole video), so themes keep text, card, font and highlight styling. */
export const THEMES: Record<string, ThemeConfig> = {
  'tech-dark': {
    // Colours from styles/designSystem.ts (COLOR): background #07111F, cards #101F34, cyan #38D9FF.
    background: 'transparent',
    cardBackground: 'linear-gradient(135deg, rgba(16, 31, 52, 0.86) 0%, rgba(11, 23, 40, 0.92) 100%)',
    textColor: '#F8FAFC',
    subtitleColor: '#A9B8CC',
    accentColor: '#38D9FF',
    badgeBackground: 'rgba(56, 217, 255, 0.14)',
    fontFamily: "'Helvetica Neue', Helvetica, 'Poppins', Arial, -apple-system, sans-serif",
    headingFontFamily: "'Poppins', 'Futura', 'Jost', -apple-system, sans-serif",
    mathFontFamily: "'Fira Code', 'JetBrains Mono', 'Cambria Math', monospace",
    codeFontFamily: "'Fira Code', Consolas, Monaco, monospace",
    cardBorder: '1px solid rgba(56, 217, 255, 0.16)',
    cardShadow: '0 24px 50px rgba(0, 0, 0, 0.5), inset 0 1px 0 rgba(255, 255, 255, 0.10)',
    accentGlow: 'rgba(56, 217, 255, 0.35)',
    gridLineColor: 'rgba(255, 255, 255, 0.035)',
    gridMajorColor: 'rgba(56, 217, 255, 0.065)',
  },
  'cyberpunk': {
    background: 'transparent',
    cardBackground: 'linear-gradient(135deg, rgba(38, 0, 77, 0.75) 0%, rgba(20, 0, 45, 0.88) 100%)',
    textColor: '#ffffff',
    subtitleColor: '#ff77e9',
    accentColor: '#00f0ff',
    badgeBackground: 'rgba(0, 240, 255, 0.2)',
    fontFamily: "'Helvetica Neue', Helvetica, 'Poppins', Arial, -apple-system, sans-serif",
    headingFontFamily: "'Poppins', 'Futura', 'Jost', -apple-system, sans-serif",
    mathFontFamily: "'Fira Code', 'JetBrains Mono', monospace",
    codeFontFamily: "'Fira Code', Consolas, monospace",
    cardBorder: '1px solid rgba(0, 240, 255, 0.25)',
    cardShadow: '0 24px 50px rgba(0, 0, 0, 0.6), inset 0 1px 0 rgba(255, 119, 233, 0.2)',
    accentGlow: 'rgba(0, 240, 255, 0.4)',
    gridLineColor: 'rgba(255, 119, 233, 0.04)',
    gridMajorColor: 'rgba(0, 240, 255, 0.08)',
  },
  'sunset-gradient': {
    background: 'transparent',
    cardBackground: 'linear-gradient(135deg, rgba(45, 20, 15, 0.75) 0%, rgba(25, 10, 8, 0.88) 100%)',
    textColor: '#ffffff',
    subtitleColor: '#fed7aa',
    accentColor: '#f97316',
    badgeBackground: 'rgba(249, 115, 22, 0.25)',
    fontFamily: "'Helvetica Neue', Helvetica, 'Poppins', Arial, -apple-system, sans-serif",
    headingFontFamily: "'Poppins', 'Futura', 'Jost', -apple-system, sans-serif",
    mathFontFamily: "'Fira Code', 'JetBrains Mono', monospace",
    codeFontFamily: "'Fira Code', Consolas, monospace",
    cardBorder: '1px solid rgba(249, 115, 22, 0.25)',
    cardShadow: '0 24px 50px rgba(0, 0, 0, 0.6), inset 0 1px 0 rgba(254, 215, 170, 0.2)',
    accentGlow: 'rgba(249, 115, 22, 0.35)',
    gridLineColor: 'rgba(255, 255, 255, 0.035)',
    gridMajorColor: 'rgba(249, 115, 22, 0.07)',
  },
  'corporate-blue': {
    background: 'transparent',
    cardBackground: 'linear-gradient(135deg, rgba(15, 44, 76, 0.8) 0%, rgba(8, 26, 48, 0.9) 100%)',
    textColor: '#ffffff',
    subtitleColor: '#cbd5e1',
    accentColor: '#60a5fa',
    badgeBackground: 'rgba(96, 165, 250, 0.2)',
    fontFamily: "'Helvetica Neue', Helvetica, 'Poppins', Arial, -apple-system, sans-serif",
    headingFontFamily: "'Poppins', 'Futura', 'Jost', -apple-system, sans-serif",
    mathFontFamily: "'Fira Code', 'JetBrains Mono', monospace",
    codeFontFamily: "'Fira Code', Consolas, monospace",
    cardBorder: '1px solid rgba(96, 165, 250, 0.22)',
    cardShadow: '0 24px 50px rgba(0, 0, 0, 0.55), inset 0 1px 0 rgba(255, 255, 255, 0.15)',
    accentGlow: 'rgba(96, 165, 250, 0.35)',
    gridLineColor: 'rgba(255, 255, 255, 0.035)',
    gridMajorColor: 'rgba(96, 165, 250, 0.07)',
  },
  'emerald-clean': {
    background: 'transparent',
    cardBackground: 'linear-gradient(135deg, rgba(6, 75, 58, 0.65) 0%, rgba(4, 45, 35, 0.85) 100%)',
    textColor: '#ecfdf5',
    subtitleColor: '#a7f3d0',
    accentColor: '#34d399',
    badgeBackground: 'rgba(52, 211, 153, 0.2)',
    fontFamily: "'Helvetica Neue', Helvetica, 'Poppins', Arial, -apple-system, sans-serif",
    headingFontFamily: "'Poppins', 'Futura', 'Jost', -apple-system, sans-serif",
    mathFontFamily: "'Fira Code', 'JetBrains Mono', monospace",
    codeFontFamily: "'Fira Code', Consolas, monospace",
    cardBorder: '1px solid rgba(52, 211, 153, 0.22)',
    cardShadow: '0 24px 50px rgba(0, 0, 0, 0.55), inset 0 1px 0 rgba(255, 255, 255, 0.15)',
    accentGlow: 'rgba(52, 211, 153, 0.35)',
    gridLineColor: 'rgba(255, 255, 255, 0.035)',
    gridMajorColor: 'rgba(52, 211, 153, 0.07)',
  }
};

export function getTheme(themeName?: string): ThemeConfig {
  void themeName;
  return THEMES['tech-dark'];
}
