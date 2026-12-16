import React from 'react';
import { AbsoluteFill } from 'remotion';

/**
 * Architectural Quantum Canvas Backdrop:
 * Deep obsidian slate canvas with a crisp mathematical coordinate grid,
 * subtle major axis lines and a soft ambient top glow (no debug stamps: final videos show only teaching content).
 * Mounted once at the root of DynamicVideo so scene changes maintain a steady, seamless canvas.
 */
export const Backdrop: React.FC = () => {
  return (
    <AbsoluteFill
      style={{
        background: 'radial-gradient(ellipse at 50% 25%, #0B1728 0%, #07111F 55%, #050B15 100%)', // COLOR.bg2 → COLOR.bg
        overflow: 'hidden',
      }}
    >
      {/* SVG Architectural Canvas Grid */}
      <svg
        width="100%"
        height="100%"
        viewBox="0 0 1920 1080"
        style={{
          position: 'absolute',
          inset: 0,
          pointerEvents: 'none',
        }}
      >
        <defs>
          {/* Minor 60px grid pattern */}
          <pattern id="canvas-grid-minor" width="60" height="60" patternUnits="userSpaceOnUse">
            <path d="M 60 0 L 0 0 0 60" fill="none" stroke="rgba(255, 255, 255, 0.028)" strokeWidth="1" />
          </pattern>
          {/* Major 240px grid pattern with minor grid nested */}
          <pattern id="canvas-grid-major" width="240" height="240" patternUnits="userSpaceOnUse">
            <rect width="240" height="240" fill="url(#canvas-grid-minor)" />
            <path d="M 240 0 L 0 0 0 240" fill="none" stroke="rgba(56, 217, 255, 0.065)" strokeWidth="1.2" />
            {/* Small intersection dots at major intersections */}
            <circle cx="0" cy="0" r="2" fill="rgba(56, 217, 255, 0.22)" />
            <circle cx="240" cy="0" r="2" fill="rgba(56, 217, 255, 0.22)" />
            <circle cx="0" cy="240" r="2" fill="rgba(56, 217, 255, 0.22)" />
            <circle cx="240" cy="240" r="2" fill="rgba(56, 217, 255, 0.22)" />
          </pattern>
        </defs>

        <rect width="1920" height="1080" fill="url(#canvas-grid-major)" />

      </svg>

      {/* Subtle Ambient Radial Lighting at top-center */}
      <div
        style={{
          position: 'absolute',
          top: -120,
          left: '50%',
          transform: 'translateX(-50%)',
          width: 1300,
          height: 480,
          background: 'radial-gradient(ellipse, rgba(56, 189, 248, 0.08) 0%, rgba(99, 102, 241, 0.03) 45%, transparent 70%)',
          filter: 'blur(70px)',
          pointerEvents: 'none',
        }}
      />

      {/* Subtle Cinematic Vignette */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          boxShadow: 'inset 0 0 160px rgba(0, 0, 0, 0.65)',
          pointerEvents: 'none',
        }}
      />
    </AbsoluteFill>
  );
};
