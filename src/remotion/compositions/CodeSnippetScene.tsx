import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { getTheme } from '../styles/theme';

export interface CodeSnippetSceneProps {
  heading: string;
  subheading?: string;
  code: string;
  language?: string;
  explanation?: string;
  theme?: string;
}

export const CodeSnippetScene: React.FC<CodeSnippetSceneProps> = ({
  heading,
  subheading,
  code,
  language = 'python',
  explanation,
  theme: themeName = 'tech-dark',
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const theme = getTheme(themeName);

  const entrance = spring({ frame, fps, config: { damping: 14 } });
  const opacity = interpolate(entrance, [0, 1], [0, 1]);
  const translateY = interpolate(entrance, [0, 1], [30, 0]);

  return (
    <div
      style={{
        flex: 1,
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        background: theme.background,
        color: theme.textColor,
        fontFamily: theme.fontFamily,
        padding: '70px 90px',
        boxSizing: 'border-box',
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      {/* Header */}
      <div style={{ opacity, transform: `translateY(${translateY}px)`, marginBottom: '24px' }}>
        <div
          style={{
            display: 'inline-block',
            background: theme.badgeBackground,
            color: theme.accentColor,
            border: `1px solid ${theme.accentColor}44`,
            padding: '4px 16px',
            borderRadius: '9999px',
            fontSize: '14px',
            fontWeight: 700,
            letterSpacing: '2px',
            textTransform: 'uppercase',
            marginBottom: '12px',
          }}
        >
          {language === 'pseudocode' ? 'PSEUDOCODE (PLAIN STEPS)' : `${language.toUpperCase()} CODE IMPLEMENTATION`}
        </div>
        <h2 style={{ fontSize: '48px', fontWeight: 800, fontFamily: theme.headingFontFamily, letterSpacing: '-0.8px', margin: '0 0 6px 0', color: theme.textColor }}>
          {heading}
        </h2>
        {subheading && (
          <p style={{ fontSize: '22px', color: theme.subtitleColor, margin: 0 }}>
            {subheading}
          </p>
        )}
      </div>

      {/* Code Editor Window */}
      <div
        style={{
          background: '#0d1117',
          border: '1px solid rgba(255, 255, 255, 0.15)',
          borderRadius: '16px',
          overflow: 'hidden',
          boxShadow: '0 25px 60px rgba(0, 0, 0, 0.6)',
          opacity,
          transform: `translateY(${translateY}px)`,
        }}
      >
        {/* Editor Title Bar */}
        <div
          style={{
            background: '#161b22',
            padding: '12px 20px',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
          }}
        >
          <div style={{ width: '12px', height: '12px', borderRadius: '50%', background: '#ff5f56' }} />
          <div style={{ width: '12px', height: '12px', borderRadius: '50%', background: '#ffbd2e' }} />
          <div style={{ width: '12px', height: '12px', borderRadius: '50%', background: '#27c93f' }} />
          <span style={{ marginLeft: '16px', fontSize: '15px', color: '#8b949e', fontFamily: 'monospace' }}>
            {({ pseudocode: 'steps.txt', bash: 'terminal', qasm: 'circuit.qasm' } as Record<string, string>)[language] ?? 'quantum_circuit.py'}
          </span>
        </div>

        {/* Code Content */}
        <pre
          style={{
            margin: 0,
            padding: '24px 32px',
            fontFamily: theme.codeFontFamily || 'Consolas, "Fira Code", Monaco, monospace',
            fontSize: '22px',
            lineHeight: 1.5,
            color: '#e6edf3',
            overflowX: 'auto',
          }}
        >
          <code>{code}</code>
        </pre>
      </div>

      {explanation && (
        <div
          style={{
            marginTop: '20px',
            fontSize: '20px',
            color: theme.subtitleColor,
            fontStyle: 'italic',
            opacity,
          }}
        >
          💡 {explanation}
        </div>
      )}
    </div>
  );
};
