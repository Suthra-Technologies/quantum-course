import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { getTheme } from '../styles/theme';

export interface TitleSceneProps {
  title: string;
  subtitle?: string;
  badge?: string;
  theme?: string;
}

export const TitleScene: React.FC<TitleSceneProps> = ({
  title,
  subtitle,
  badge = 'QUANTUM COMPUTING COURSE',
  theme: themeName = 'tech-dark',
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const theme = getTheme(themeName);

  const titleProgress = spring({
    frame,
    fps,
    config: { damping: 12, mass: 0.5 },
  });

  const subtitleProgress = spring({
    frame: frame - 15,
    fps,
    config: { damping: 15 },
  });

  const scale = interpolate(titleProgress, [0, 1], [0.8, 1]);
  const opacity = interpolate(titleProgress, [0, 1], [0, 1]);
  const translateY = interpolate(titleProgress, [0, 1], [40, 0]);

  const subtitleOpacity = interpolate(subtitleProgress, [0, 1], [0, 1]);
  const subtitleTranslateY = interpolate(subtitleProgress, [0, 1], [20, 0]);

  return (
    <div
      style={{
        flex: 1,
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        background: theme.background,
        color: theme.textColor,
        fontFamily: theme.fontFamily,
        letterSpacing: '-0.3px',
        padding: '60px',
        boxSizing: 'border-box',
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      {/* Decorative ambient background orb */}
      <div
        style={{
          position: 'absolute',
          width: '600px',
          height: '600px',
          borderRadius: '50%',
          background: `radial-gradient(circle, ${theme.accentColor} 0%, transparent 70%)`,
          opacity: 0.18,
          filter: 'blur(80px)',
          transform: `scale(${interpolate(frame, [0, 120], [0.9, 1.2])})`,
        }}
      />

      {/* Badge */}
      {badge && (
        <div
          style={{
            background: theme.badgeBackground,
            color: theme.accentColor,
            border: `1px solid ${theme.accentColor}44`,
            padding: '8px 24px',
            borderRadius: '9999px',
            fontSize: '18px',
            fontWeight: 700,
            letterSpacing: '3px',
            textTransform: 'uppercase',
            marginBottom: '32px',
            opacity,
            transform: `translateY(${translateY}px)`,
          }}
        >
          {badge}
        </div>
      )}

      {/* Main Title */}
      <h1
        style={{
          fontSize: '72px',
          fontWeight: 800,
          textAlign: 'center',
          maxWidth: '1200px',
          margin: '0 0 24px 0',
          lineHeight: 1.15,
          color: theme.textColor,
          opacity,
          transform: `translateY(${translateY}px) scale(${scale})`,
          textShadow: `0 4px 30px ${theme.accentColor}33`,
        }}
      >
        {title}
      </h1>

      {/* Subtitle */}
      {subtitle && (
        <p
          style={{
            fontSize: '32px',
            fontWeight: 400,
            textAlign: 'center',
            maxWidth: '900px',
            color: theme.subtitleColor,
            margin: 0,
            lineHeight: 1.4,
            opacity: subtitleOpacity,
            transform: `translateY(${subtitleTranslateY}px)`,
          }}
        >
          {subtitle}
        </p>
      )}
    </div>
  );
};
