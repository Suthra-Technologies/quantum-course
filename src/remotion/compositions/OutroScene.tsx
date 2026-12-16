import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { getTheme } from '../styles/theme';

export interface OutroSceneProps {
  headline: string;
  subtext?: string;
  callToAction?: string;
  theme?: string;
}

export const OutroScene: React.FC<OutroSceneProps> = ({
  headline,
  subtext,
  callToAction = 'Continue to the next class',
  theme: themeName = 'tech-dark',
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const theme = getTheme(themeName);

  const springVal = spring({
    frame,
    fps,
    config: { damping: 13 },
  });

  const opacity = interpolate(springVal, [0, 1], [0, 1]);
  const scale = interpolate(springVal, [0, 1], [0.85, 1]);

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
        padding: '60px',
        boxSizing: 'border-box',
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          textAlign: 'center',
          maxWidth: '1000px',
          opacity,
          transform: `scale(${scale})`,
        }}
      >
        <h2
          style={{
            fontSize: '64px',
            fontWeight: 800,
            margin: '0 0 20px 0',
            color: theme.textColor,
            letterSpacing: '-1px',
          }}
        >
          {headline}
        </h2>

        {subtext && (
          <p
            style={{
              fontSize: '28px',
              color: theme.subtitleColor,
              margin: '0 0 40px 0',
              lineHeight: 1.4,
            }}
          >
            {subtext}
          </p>
        )}

        {callToAction && (
          <div
            style={{
              background: theme.accentColor,
              color: '#000000',
              padding: '18px 44px',
              borderRadius: '50px',
              fontSize: '24px',
              fontWeight: 700,
              boxShadow: `0 10px 30px ${theme.accentColor}66`,
              letterSpacing: '0.5px',
            }}
          >
            {callToAction}
          </div>
        )}
      </div>
    </div>
  );
};
