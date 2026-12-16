import React from 'react';
import { Easing, interpolate, Sequence, useCurrentFrame, useVideoConfig } from 'remotion';
import { TitleScene } from './TitleScene';
import { OutroScene } from './OutroScene';
import { DiagramPresenterScene } from './DiagramPresenterScene';
import { CodeSnippetScene } from './CodeSnippetScene';
import { KineticCaptionsBar } from './KineticCaptionsBar';
import { Backdrop } from './Backdrop';
import { useLocalFonts } from '../styles/fonts';
import { LOGO_LIGHT, LOGO_SIZE } from '../brand/logo';
import { Presenter, PRESENTER_CAPTION_INSET } from './Presenter';
import { ComplexVectorScene, ConjugateScene, LineToPlaneScene, UnitCircleScene } from './ConceptMotionScene';
import { EquationBuildScene } from './EquationScenes';
import { ProtocolFlowScene, ProtocolEvent } from './ProtocolScenes';
import { VectorPlaneScene, MatrixPlaneScene, VArrow, VMark, MTrack } from './VectorScenes';
import {
  BarChartScene,
  BlochScene,
  CircuitScene,
  CircuitGate,
  ComparisonScene,
  Cue,
  CueContext,
  EquationScene,
  KeyPointsScene,
  LectureChrome,
  MatrixScene,
  ProgressBar,
  StepsScene,
  ComplexPlaneScene,
  PlanePoint,
  MeasurementScene,
  Outcome,
} from './VisualScenes';

export type SceneType =
  | 'title'
  | 'slide'
  | 'outro'
  | 'math_formula'
  | 'diagram_presentation'
  | 'code_snippet'
  | 'circuit'
  | 'bloch'
  | 'bar_chart'
  | 'matrix'
  | 'comparison'
  | 'steps'
  | 'complex_plane'
  | 'measurement'
  | 'complex_number_motion'
  | 'unit_circle_motion'
  | 'conjugate_motion'
  | 'line_to_plane'
  | 'equation_build'
  | 'pause_question'
  | 'pause_check'
  | 'protocol_flow'
  | 'vector_plane'
  | 'matrix_plane';

export interface SceneConfig {
  type: SceneType;
  durationInSeconds: number;
  theme?: string;

  // Title scene props
  title?: string;
  subtitle?: string;
  badge?: string;

  // Slide & General scene props
  heading?: string;
  subheading?: string;
  points?: string[];
  metricNumber?: string;
  metricLabel?: string;

  // Math formula props
  formula?: string;
  explanation?: string;

  // Diagram presenter props
  assetPath?: string;
  caption?: string;

  // Code snippet props
  code?: string;
  language?: string;

  // Spoken narration for this scene (drives per-scene captions and audio length)
  narration?: string;
  /** Sentence timings (seconds from scene start) from the voiceover step. */
  cues?: Cue[];
  /** Section label (lecture segment title). */
  section?: string;

  // Programmatic visuals
  qubits?: number;
  gates?: CircuitGate[];
  thetaDeg?: number;
  phiDeg?: number;
  fromThetaDeg?: number;
  fromPhiDeg?: number;
  stateLabel?: string;
  bars?: Array<{ label: string; value: number }>;
  yLabel?: string;
  name?: string;
  rows?: string[][];
  leftTitle?: string;
  leftPoints?: string[];
  rightTitle?: string;
  rightPoints?: string[];
  steps?: string[];
  plotPoints?: PlanePoint[];
  outcomes?: Outcome[];
  shots?: number;

  // Concept-specific motion graphics
  real?: number;
  imaginary?: number;
  angleStartDeg?: number;
  angleEndDeg?: number;
  label?: string;
  variant?: string;
  angleStops?: number[];
  stopLabels?: string[];
  multiplier?: string;
  /** Per-line notes and highlighted terms for equation_build / pause_question (lines come from `steps`). */
  notes?: string[];
  marks?: string[];
  stageCues?: number[];
  /** pause_question: the silent thinking time (set by the voiceover step). */
  holdStartSeconds?: number;
  holdSeconds?: number;
  /** protocol_flow: the two parties and the ordered events between them. */
  lanes?: string[];
  events?: ProtocolEvent[];
  /** vector_plane: arrows and marks in the plane (marks go in `vmarks`; lines come from `steps`, per-line stage in `lineStages`). */
  arrows?: VArrow[];
  vmarks?: VMark[];
  lineStages?: number[];
  xName?: string;
  /** matrix_plane: vectors that a real 2×2 matrix acts on, step by step. */
  tracks?: MTrack[];
  unitCircle?: boolean;
  yName?: string;
  /** Forces a Backdrop palette (the still preview renders each scene alone). */
  paletteIndex?: number;

  // Outro scene props
  headline?: string;
  subtext?: string;
  callToAction?: string;
}

export interface DynamicVideoProps {
  scenes: SceneConfig[];
  narrationScript?: string;
  /** Burn captions into the picture. Off by default: captions are exported as a separate .srt/.vtt file. */
  burnCaptions?: boolean;
  /** Keep the bottom band free even without burned captions, so a player's subtitles (YouTube-style) never cover content. */
  reserveCaptionBand?: boolean;
  /** Presenter portrait in the bottom-left circle (on by default). */
  presenter?: boolean;
  /** Narration loudness per frame (0..1) from the voiceover; drives the presenter ring. */
  voiceLevels?: number[];
}

/**
 * Layout normalization. Fonts (Jost, Poppins, Fira Code, maths) are bundled locally and loaded by useLocalFonts()
 * (src/remotion/styles/fonts.ts); the old Google Fonts @import timed out in validation runs.
 */
export const GlobalCanvasStyles: React.FC = () => (
  <style
    dangerouslySetInnerHTML={{
      __html: `
        *, *::before, *::after {
          box-sizing: border-box;
          -webkit-font-smoothing: antialiased;
          -moz-osx-font-smoothing: grayscale;
          text-rendering: optimizeLegibility;
        }

        body, html {
          margin: 0;
          padding: 0;
          background: #07111F;
          color: #F1F5F9;
          font-family: 'Helvetica Neue', Helvetica, 'Jost', Arial, sans-serif;
        }
      `,
    }}
  />
);

/** 0.3 s fade-in on the shared background: scene changes never dip to black. */
const SceneFade: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const frame = useCurrentFrame();
  const o = interpolate(frame, [0, 9], [0, 1], { extrapolateRight: 'clamp', easing: Easing.inOut(Easing.cubic) });
  return <div style={{ position: 'absolute', inset: 0, opacity: o }}>{children}</div>;
};

/** Height of the bottom band kept free for burned captions: scenes are scaled to fit above it, so a caption never covers content. */
export const CAPTION_BAND_PX = 112;
/** Width of the corner logo. */
export const LOGO_WIDTH_PX = 210;

export const DynamicVideo: React.FC<DynamicVideoProps> = ({ scenes, narrationScript, burnCaptions = false, reserveCaptionBand = true, presenter = true, voiceLevels = [] }) => {
  const { fps, width, height } = useVideoConfig();
  useLocalFonts();
  const band = burnCaptions || reserveCaptionBand ? CAPTION_BAND_PX : 0;
  const sceneScale = (height - band) / height;

  // Chapters = the lecture's sections in order; the first scene of each one plays the chapter transition.
  const chapterNames: string[] = [];
  scenes.forEach((sc) => {
    if (sc.type !== 'title' && sc.type !== 'outro' && sc.section && chapterNames[chapterNames.length - 1] !== sc.section) chapterNames.push(sc.section);
  });
  let accumulatedFrames = 0;
  const captionWindows: Array<{ from: number; duration: number; text: string }> = [];

  return (
    <div style={{ flex: 1, backgroundColor: '#07111F', position: 'relative' }}>
      <GlobalCanvasStyles />
      <Backdrop />
      {scenes.map((scene, index) => {
        const durationSec = Number(scene.durationInSeconds) || Number((scene as any).duration) || 4;
        const durationInFrames = Math.max(1, Math.round(durationSec * fps));
        const fromFrame = accumulatedFrames;
        accumulatedFrames += durationInFrames;
        if (scene.cues?.length) {
          scene.cues.forEach((c) =>
            captionWindows.push({ from: fromFrame + Math.round(c.start * fps), duration: Math.max(1, Math.round((c.end - c.start) * fps)), text: c.text })
          );
        } else if (scene.narration) {
          captionWindows.push({ from: fromFrame, duration: durationInFrames, text: scene.narration });
        }
        const common = { heading: scene.heading || scene.title || '', subheading: scene.subheading, durationInFrames, theme: scene.theme };

        return (
          <Sequence
            key={index}
            from={fromFrame}
            durationInFrames={durationInFrames}
          >
            <CueContext.Provider value={scene.cues}>
            <SceneFade>
            <div style={{ position: 'absolute', top: 0, left: 0, width, height, transform: `scale(${sceneScale})`, transformOrigin: 'top center' }}>
            {scene.type === 'title' && (
              <TitleScene
                title={scene.title || 'Welcome'}
                subtitle={scene.subtitle}
                badge={scene.badge}
                theme={scene.theme}
              />
            )}
            {scene.type === 'slide' && (
              <KeyPointsScene
                {...common}
                heading={scene.heading || 'Key Ideas'}
                points={scene.points || []}
                metricNumber={scene.metricNumber}
                metricLabel={scene.metricLabel}
              />
            )}
            {scene.type === 'math_formula' && (
              <EquationScene {...common} heading={scene.heading || 'The Formula'} formula={scene.formula || ''} explanation={scene.explanation} points={scene.points || []} />
            )}
            {scene.type === 'diagram_presentation' && (
              <DiagramPresenterScene
                heading={scene.heading || 'Diagram Presentation'}
                subheading={scene.subheading}
                assetPath={scene.assetPath}
                caption={scene.caption}
                points={scene.points || []}
                theme={scene.theme}
              />
            )}
            {scene.type === 'code_snippet' && (
              <CodeSnippetScene
                heading={scene.heading || 'Code Implementation'}
                subheading={scene.subheading}
                code={scene.code || '# Quantum Circuit\nqc = QuantumCircuit(2)'}
                language={scene.language || 'python'}
                explanation={scene.explanation}
                theme={scene.theme}
              />
            )}
            {scene.type === 'circuit' && (
              <CircuitScene {...common} qubits={scene.qubits} gates={scene.gates} caption={scene.caption} />
            )}
            {scene.type === 'bloch' && (
              <BlochScene
                {...common}
                thetaDeg={scene.thetaDeg}
                phiDeg={scene.phiDeg}
                fromThetaDeg={scene.fromThetaDeg}
                fromPhiDeg={scene.fromPhiDeg}
                stateLabel={scene.stateLabel}
                points={scene.points}
              />
            )}
            {scene.type === 'bar_chart' && (
              <BarChartScene {...common} bars={scene.bars} yLabel={scene.yLabel} caption={scene.caption} />
            )}
            {scene.type === 'matrix' && (
              <MatrixScene {...common} name={scene.name} rows={scene.rows} explanation={scene.explanation} points={scene.points} />
            )}
            {scene.type === 'comparison' && (
              <ComparisonScene
                {...common}
                leftTitle={scene.leftTitle}
                leftPoints={scene.leftPoints}
                rightTitle={scene.rightTitle}
                rightPoints={scene.rightPoints}
              />
            )}
            {scene.type === 'steps' && <StepsScene {...common} steps={scene.steps} />}
            {scene.type === 'measurement' && (
              <MeasurementScene {...common} stateLabel={scene.stateLabel} outcomes={scene.outcomes} shots={scene.shots} caption={scene.caption} />
            )}
            {scene.type === 'complex_plane' && <ComplexPlaneScene {...common} plotPoints={scene.plotPoints} caption={scene.caption} />}
            {scene.type === 'complex_number_motion' && (
              <ComplexVectorScene {...common} heading={scene.heading || 'A Complex Number on the Plane'} real={scene.real} imaginary={scene.imaginary} label={scene.label} explanation={scene.explanation} />
            )}
            {scene.type === 'unit_circle_motion' && (
              <UnitCircleScene
                {...common}
                heading={scene.heading || 'The Unit Circle'}
                variant={scene.variant}
                angleStartDeg={scene.angleStartDeg}
                angleEndDeg={scene.angleEndDeg}
                angleStops={scene.angleStops}
                stopLabels={scene.stopLabels}
                real={scene.real}
                imaginary={scene.imaginary}
                multiplier={scene.multiplier}
                explanation={scene.explanation}
              />
            )}
            {scene.type === 'protocol_flow' && (
              <ProtocolFlowScene {...common} heading={scene.heading || 'The Protocol'} lanes={scene.lanes || ['Alice', 'Bob']} events={scene.events || []} stageCues={scene.stageCues} />
            )}
            {scene.type === 'matrix_plane' && (
              <MatrixPlaneScene {...common} heading={scene.heading || 'A Matrix Acting on Vectors'} tracks={scene.tracks || []} unitCircle={scene.unitCircle} lines={scene.steps || []} lineStages={scene.lineStages} />
            )}
            {scene.type === 'vector_plane' && (
              <VectorPlaneScene {...common} heading={scene.heading || 'Vectors'} arrows={scene.arrows || []} marks={scene.vmarks} lines={scene.steps || []} lineStages={scene.lineStages} xName={scene.xName} yName={scene.yName} />
            )}
            {scene.type === 'conjugate_motion' && (
              <ConjugateScene {...common} heading={scene.heading || 'The Complex Conjugate'} real={scene.real} imaginary={scene.imaginary} explanation={scene.explanation} />
            )}
            {scene.type === 'line_to_plane' && (
              <LineToPlaneScene {...common} heading={scene.heading || 'From a Line to a Plane'} real={scene.real} imaginary={scene.imaginary} explanation={scene.explanation} />
            )}
            {(scene.type === 'equation_build' || scene.type === 'pause_question' || scene.type === 'pause_check') && (
              <EquationBuildScene
                {...common}
                heading={scene.heading || 'Worked Example'}
                lines={scene.steps || []}
                notes={scene.notes}
                marks={scene.marks}
                stageCues={scene.stageCues}
                holdStartSeconds={scene.holdStartSeconds}
                holdSeconds={scene.holdSeconds}
                variant={scene.type === 'pause_question' || scene.type === 'pause_check' ? 'question' : scene.variant === 'recap' ? 'recap' : scene.variant === 'morph' ? 'morph' : 'build'}
              />
            )}
            {scene.type === 'outro' && (
              <OutroScene
                headline={scene.headline || 'Class Complete'}
                subtext={scene.subtext}
                callToAction={scene.callToAction}
                theme={scene.theme}
              />
            )}
            {scene.type !== 'title' && scene.type !== 'outro' && (
              <LectureChrome
                section={scene.section}
                theme={scene.theme}
                chapter={scene.section ? chapterNames.indexOf(scene.section) + 1 || undefined : undefined}
                chapters={chapterNames.length > 1 ? chapterNames.length : undefined}
                chapterStart={!!scene.section && scenes[index - 1]?.section !== scene.section}
              />
            )}
            </div>
            </SceneFade>
            </CueContext.Provider>
          </Sequence>
        );
      })}

      {/* Dynamic Synchronized Kinetic Captions Overlay */}
      {burnCaptions && <KineticCaptionsBar narrationScript={narrationScript} windows={captionWindows} bandHeight={band} sideInset={presenter ? PRESENTER_CAPTION_INSET : 40} />}
      <ProgressBar />
      {presenter && <Presenter levels={voiceLevels} />}
      {/* Course logo in the top-right corner of every frame (light variant for the dark background). */}
      <img
        src={LOGO_LIGHT}
        alt=""
        style={{ position: 'absolute', top: 20, right: 36, width: LOGO_WIDTH_PX, height: (LOGO_WIDTH_PX * LOGO_SIZE.height) / LOGO_SIZE.width, opacity: 0.92, zIndex: 70, pointerEvents: 'none' }}
      />
    </div>
  );
};
