import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { getTheme } from '../styles/theme';

export interface SlideSceneProps {
  heading: string;
  subheading?: string;
  points?: string[];
  metricNumber?: string;
  metricLabel?: string;
  theme?: string;
}

export const SlideScene: React.FC<SlideSceneProps> = ({
  heading,
  subheading,
  points = [],
  metricNumber,
  metricLabel,
  theme: themeName = 'tech-dark',
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const theme = getTheme(themeName);

  const headerSpring = spring({
    frame,
    fps,
    config: { damping: 14 },
  });

  const headerOpacity = interpolate(headerSpring, [0, 1], [0, 1]);
  const headerY = interpolate(headerSpring, [0, 1], [30, 0]);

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
      {/* Decorative ambient background orb */}
      <div
        style={{
          position: 'absolute',
          right: '-100px',
          bottom: '-100px',
          width: '500px',
          height: '500px',
          borderRadius: '50%',
          background: `radial-gradient(circle, ${theme.accentColor} 0%, transparent 70%)`,
          opacity: 0.15,
          filter: 'blur(70px)',
        }}
      />

      {/* Header section */}
      <div
        style={{
          opacity: headerOpacity,
          transform: `translateY(${headerY}px)`,
          marginBottom: '40px',
        }}
      >
        <h2
          style={{
            fontSize: '56px',
            fontWeight: 800,
            margin: '0 0 12px 0',
            color: theme.textColor,
            letterSpacing: '-1px',
          }}
        >
          {heading}
        </h2>
        {subheading && (
          <p
            style={{
              fontSize: '26px',
              color: theme.subtitleColor,
              margin: 0,
            }}
          >
            {subheading}
          </p>
        )}
      </div>

      {/* Content Area: Points or Metric Highlight */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: metricNumber ? '1.2fr 0.8fr' : '1fr',
          gap: '40px',
          alignItems: 'center',
        }}
      >
        {/* Bullet Points */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {points.map((point, idx) => {
            const pointSpring = spring({
              frame: frame - (15 + idx * 8),
              fps,
              config: { damping: 15 },
            });
            const pOpacity = interpolate(pointSpring, [0, 1], [0, 1]);
            const pX = interpolate(pointSpring, [0, 1], [-20, 0]);

            return (
              <div
                key={idx}
                style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: '18px',
                  background: theme.cardBackground,
                  backdropFilter: 'blur(12px)',
                  padding: '20px 28px',
                  borderRadius: '16px',
                  border: `1px solid rgba(255, 255, 255, 0.08)`,
                  opacity: pOpacity,
                  transform: `translateX(${pX}px)`,
                }}
              >
                <div
                  style={{
                    width: '12px',
                    height: '12px',
                    borderRadius: '50%',
                    backgroundColor: theme.accentColor,
                    marginTop: '8px',
                    flexShrink: 0,
                    boxShadow: `0 0 12px ${theme.accentColor}`,
                  }}
                />
                <span
                  style={{
                    fontSize: '34px',
                    fontWeight: 500,
                    lineHeight: 1.4,
                    color: theme.textColor,
                  }}
                >
                  {point}
                </span>
              </div>
            );
          })}
        </div>

        {/* Metric Highlight Card (if provided) */}
        {metricNumber && (
          <div
            style={{
              background: theme.cardBackground,
              backdropFilter: 'blur(16px)',
              borderRadius: '24px',
              border: `1px solid ${theme.accentColor}33`,
              padding: '40px',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: `0 20px 50px rgba(0, 0, 0, 0.3)`,
              transform: `scale(${interpolate(
                spring({ frame: frame - 25, fps, config: { damping: 12 } }),
                [0, 1],
                [0.85, 1]
              )})`,
              opacity: interpolate(
                spring({ frame: frame - 25, fps }),
                [0, 1],
                [0, 1]
              ),
            }}
          >
            <div
              style={{
                fontSize: '80px',
                fontWeight: 900,
                color: theme.accentColor,
                lineHeight: 1,
                marginBottom: '16px',
              }}
            >
              {metricNumber}
            </div>
            {metricLabel && (
              <div
                style={{
                  fontSize: '22px',
                  fontWeight: 600,
                  textAlign: 'center',
                  color: theme.subtitleColor,
                  textTransform: 'uppercase',
                  letterSpacing: '1px',
                }}
              >
                {metricLabel}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
