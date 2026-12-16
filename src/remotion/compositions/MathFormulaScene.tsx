import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { getTheme } from '../styles/theme';

export interface MathFormulaSceneProps {
  heading: string;
  formula: string;
  explanation?: string;
  points?: string[];
  theme?: string;
}

export const MathFormulaScene: React.FC<MathFormulaSceneProps> = ({
  heading,
  formula,
  explanation,
  points = [],
  theme: themeName = 'tech-dark',
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const theme = getTheme(themeName);

  const headerSpring = spring({ frame, fps, config: { damping: 14 } });
  const formulaSpring = spring({ frame: frame - 10, fps, config: { damping: 12 } });

  const headerOpacity = interpolate(headerSpring, [0, 1], [0, 1]);
  const formulaScale = interpolate(formulaSpring, [0, 1], [0.9, 1]);
  const formulaOpacity = interpolate(formulaSpring, [0, 1], [0, 1]);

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
        padding: '50px 90px 95px 90px',
        boxSizing: 'border-box',
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      {/* Background glow */}
      <div
        style={{
          position: 'absolute',
          left: '20%',
          top: '30%',
          width: '600px',
          height: '400px',
          borderRadius: '50%',
          background: `radial-gradient(circle, ${theme.accentColor} 0%, transparent 70%)`,
          opacity: 0.12,
          filter: 'blur(90px)',
        }}
      />

      {/* Heading */}
      <div style={{ opacity: headerOpacity, marginBottom: '32px' }}>
        <div
          style={{
            display: 'inline-block',
            background: theme.badgeBackground,
            color: theme.accentColor,
            border: `1px solid ${theme.accentColor}44`,
            padding: '6px 20px',
            borderRadius: '9999px',
            fontSize: '16px',
            fontWeight: 700,
            letterSpacing: '2px',
            textTransform: 'uppercase',
            marginBottom: '16px',
          }}
        >
          MATHEMATICAL FORMULATION
        </div>
        <h2 style={{ fontSize: '54px', fontWeight: 800, fontFamily: theme.headingFontFamily, letterSpacing: '-0.8px', margin: 0, color: theme.textColor }}>
          {heading}
        </h2>
      </div>

      {/* Hero Formula Display Card */}
      <div
        style={{
          background: 'rgba(15, 23, 42, 0.85)',
          backdropFilter: 'blur(20px)',
          border: `2px solid ${theme.accentColor}55`,
          borderRadius: '24px',
          padding: '36px 48px',
          marginBottom: '36px',
          boxShadow: `0 20px 50px rgba(0, 0, 0, 0.4), 0 0 40px ${theme.accentColor}22`,
          opacity: formulaOpacity,
          transform: `scale(${formulaScale})`,
          textAlign: 'center',
        }}
      >
        <div
          style={{
            fontFamily: 'Courier New, monospace, serif',
            fontSize: '54px',
            fontWeight: 700,
            color: theme.accentColor,
            letterSpacing: '1px',
            marginBottom: explanation ? '16px' : '0',
            textShadow: `0 0 20px ${theme.accentColor}44`,
          }}
        >
          {formula}
        </div>
        {explanation && (
          <div style={{ fontSize: '30px', color: theme.subtitleColor, fontStyle: 'italic' }}>
            {explanation}
          </div>
        )}
      </div>

      {/* Detailed bullet breakdown */}
      {points.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {points.map((pt, idx) => {
            const pSpring = spring({ frame: frame - (20 + idx * 8), fps, config: { damping: 15 } });
            return (
              <div
                key={idx}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '16px',
                  background: theme.cardBackground,
                  padding: '16px 24px',
                  borderRadius: '12px',
                  border: '1px solid rgba(255, 255, 255, 0.08)',
                  opacity: interpolate(pSpring, [0, 1], [0, 1]),
                  transform: `translateX(${interpolate(pSpring, [0, 1], [-20, 0])}px)`,
                }}
              >
                <div
                  style={{
                    width: '10px',
                    height: '10px',
                    borderRadius: '50%',
                    backgroundColor: theme.accentColor,
                    flexShrink: 0,
                  }}
                />
                <span style={{ fontSize: '32px', color: theme.textColor, fontWeight: 500 }}>
                  {pt}
                </span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
