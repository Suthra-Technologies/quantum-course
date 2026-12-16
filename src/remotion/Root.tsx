import React from 'react';
import { Composition } from 'remotion';
import { DynamicVideo, DynamicVideoProps, SceneConfig } from './compositions/DynamicVideo';
import { NotepadLesson, NotepadProps } from './compositions/Notepad';
import { MasterClass, MasterClassProps } from './masterclass/MasterClass';

const defaultScenes: SceneConfig[] = [
  {
    type: 'title',
    title: 'AI Automated Video Creation',
    subtitle: 'Generated with LangChain Agent, Remotion & FFmpeg',
    badge: 'QUANTUM COURSE',
    theme: 'tech-dark',
    durationInSeconds: 4,
  },
  {
    type: 'slide',
    heading: 'Core Capabilities',
    subheading: 'End-to-End Orchestration via Tool Calling',
    points: [
      'Autonomous script planning & scene layout generation',
      'Dynamic React & Remotion graphic synthesis',
      'High-performance rendering with head-less Chromium',
      'FFmpeg audio integration, transitions & mastering',
    ],
    metricNumber: '10x',
    metricLabel: 'Faster Production',
    theme: 'tech-dark',
    durationInSeconds: 6,
  },
  {
    type: 'outro',
    headline: 'Ready to Transform Your Content?',
    subtext: 'Quantum Computing Course',
    callToAction: 'Get Started Today',
    theme: 'tech-dark',
    durationInSeconds: 4,
  },
];

export const RemotionRoot: React.FC = () => {
  const fps = 30;
  const calculateTotalFrames = (props?: DynamicVideoProps) => {
    const scenes = props?.scenes || defaultScenes;
    const totalSeconds = scenes.reduce((acc, s) => {
      const dur = Number(s.durationInSeconds) || Number((s as any).duration) || 4;
      return acc + dur;
    }, 0);
    return Math.max(30, Math.round(totalSeconds * fps));
  };

  return (
    <>
      <Composition
        id="DynamicVideo"
        component={DynamicVideo as any}
        durationInFrames={calculateTotalFrames()}
        fps={fps}
        width={1920}
        height={1080}
        defaultProps={{
          scenes: defaultScenes,
        }}
        calculateMetadata={({ props }) => {
          return {
            durationInFrames: calculateTotalFrames(props as DynamicVideoProps),
            fps: 30,
            width: 1920,
            height: 1080,
          };
        }}
      />
      <Composition
        id="MasterClass"
        component={MasterClass as any}
        durationInFrames={300}
        fps={fps}
        width={1920}
        height={1080}
        defaultProps={{ scenes: [], cues: [], specs: [], notes: { items: [], pageHeaders: [] } }}
        calculateMetadata={({ props }) => ({
          durationInFrames: Math.max(30, Math.round((Number((props as MasterClassProps).durationInSeconds) || 10) * fps)),
          fps: 30,
          width: 1920,
          height: 1080,
        })}
      />
      <Composition
        id="NotepadLesson"
        component={NotepadLesson as any}
        durationInFrames={300}
        fps={fps}
        width={1920}
        height={1080}
        defaultProps={{ items: [], cues: [] }}
        calculateMetadata={({ props }) => ({
          durationInFrames: Math.max(30, Math.round((Number((props as NotepadProps).durationInSeconds) || 10) * fps)),
          fps: 30,
          width: 1920,
          height: 1080,
        })}
      />
    </>
  );
};
