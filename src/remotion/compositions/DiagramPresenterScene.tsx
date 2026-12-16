import React from 'react';
import { Img, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { getTheme } from '../styles/theme';

export interface DiagramPresenterSceneProps {
  heading: string;
  subheading?: string;
  assetPath?: string;
  caption?: string;
  points?: string[];
  theme?: string;
}

export const DiagramPresenterScene: React.FC<DiagramPresenterSceneProps> = ({
  heading,
  subheading,
  assetPath,
  caption,
  points = [],
  theme: themeName = 'tech-dark',
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const theme = getTheme(themeName);

  const entrance = spring({ frame, fps, config: { damping: 14 } });
  const opacity = interpolate(entrance, [0, 1], [0, 1]);
  const scale = interpolate(entrance, [0, 1], [0.95, 1]);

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
      {/* Header */}
      <div style={{ opacity, marginBottom: '28px' }}>
        <h2 style={{ fontSize: '52px', fontWeight: 800, fontFamily: theme.headingFontFamily, letterSpacing: '-0.8px', margin: '0 0 8px 0', color: theme.textColor }}>
          {heading}
        </h2>
        {subheading && (
          <p style={{ fontSize: '24px', color: theme.subtitleColor, margin: 0 }}>
            {subheading}
          </p>
        )}
      </div>

      {/* Two Column Layout: Diagram on left, Notes/Bullets on right */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: assetPath ? (points.length ? '1.5fr 0.8fr' : '1fr') : '1fr',
          gap: '40px',
          alignItems: 'center',
          flex: 1,
        }}
      >
        {/* Diagram Card */}
        {assetPath && (
          <div
            style={{
              background: 'rgba(15, 23, 42, 0.75)',
              backdropFilter: 'blur(16px)',
              border: `1px solid ${theme.accentColor}44`,
              borderRadius: '20px',
              padding: '24px',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 20px 40px rgba(0, 0, 0, 0.4)',
              opacity,
              transform: `scale(${scale})`,
              maxHeight: '780px',
            }}
          >
            <Img
              src={assetPath}
              style={{
                maxWidth: '100%',
                maxHeight: '680px',
                objectFit: 'contain',
                borderRadius: '12px',
              }}
            />
            {caption && (
              <div
                style={{
                  fontSize: '18px',
                  color: theme.subtitleColor,
                  textAlign: 'center',
                  marginTop: '16px',
                  fontStyle: 'italic',
                }}
              >
                {caption}
              </div>
            )}
          </div>
        )}

        {/* Bullet Points / Teaching Notes */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {points.map((pt, idx) => {
            const pSpring = spring({ frame: frame - (15 + idx * 8), fps, config: { damping: 15 } });
            return (
              <div
                key={idx}
                style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: '16px',
                  background: theme.cardBackground,
                  backdropFilter: 'blur(12px)',
                  padding: '20px 24px',
                  borderRadius: '16px',
                  border: '1px solid rgba(255, 255, 255, 0.08)',
                  opacity: interpolate(pSpring, [0, 1], [0, 1]),
                  transform: `translateX(${interpolate(pSpring, [0, 1], [20, 0])}px)`,
                }}
              >
                <div
                  style={{
                    width: '12px',
                    height: '12px',
                    borderRadius: '50%',
                    backgroundColor: theme.accentColor,
                    marginTop: '6px',
                    flexShrink: 0,
                    boxShadow: `0 0 10px ${theme.accentColor}`,
                  }}
                />
                <span style={{ fontSize: '30px', color: theme.textColor, lineHeight: 1.4, fontWeight: 500 }}>
                  {pt}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
