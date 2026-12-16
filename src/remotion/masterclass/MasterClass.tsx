/**
 * MasterClass composition: the presenter teaches "on camera" (left) while a teaching board (right) shows what she
 * explains. The board's layout follows each scene's teaching mode:
 *   stage    — a purpose-built animated diagram fills the board (concept, application, recap)
 *   strip    — the diagram (practical view) beside a handwritten notebook strip (theory)
 *   notebook — the notebook fills the board (derivations, worked steps)
 * Knowledge checks first show the question with a visible thinking timer, then the answer layout.
 * Between layouts the notebook glides (one easing, 22 frames); nothing else moves the "camera".
 * All timing comes from the narration's sentence cues; captions are a separate .srt (never burned in).
 */
import React, { useMemo } from 'react';
import { Easing, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import { NotepadLesson, NoteItem } from '../compositions/Notepad';
import { WATERMARK } from '../brand/watermark';
import { PRESENTER_CARD_FRAMES } from '../brand/presenter';
import { FONT, useLocalFonts } from '../styles/fonts';
import { MC, SceneTime } from './kit';
import { CheckStage, STAGES } from './stages';

export type Layout = 'stage' | 'strip' | 'notebook' | 'instructor' | 'whiteboard' | 'fullscreen';
export type Mode = 'A' | 'B' | 'C' | 'D' | 'E' | 'F' | 'G';
export interface StageSpec { kind: string; [k: string]: unknown }
export interface MasterSceneSpec {
  mode: Mode;
  layout?: Layout;
  stage?: StageSpec;
  /** knowledge check: question card until the thinking time ends, then this layout */
  check?: { after: { layout: Layout; stage?: StageSpec } };
}

const normalizeLayout = (l?: Layout): 'stage' | 'strip' | 'notebook' => {
  if (!l || l === 'instructor') return 'strip';
  if (l === 'whiteboard') return 'notebook';
  if (l === 'fullscreen') return 'stage';
  return l;
};
export interface MasterCue { text: string; start: number; end: number; scene: number; pause?: number }
export interface MasterClassProps {
  scenes: any[];
  cues: MasterCue[];
  specs: MasterSceneSpec[];
  notes: { items: NoteItem[]; pageHeaders: string[] };
  voiceLevels?: number[];
  photo?: string;
  durationInSeconds?: number;
  /** Full-screen presenter on the title and outro scenes. Off keeps the presenter in the card circle all the
   * time, so the lip-synced presenter track (face E1) covers the whole video and the title/outro boards show
   * their own content. The full-screen frames are the older face A, so they must stay off for E1 classes. */
  fullStagePresenter?: boolean;
}

const MODE: Record<Mode, { name: string; color: string }> = {
  A: { name: 'Concept', color: MC.cyan },
  B: { name: 'Derivation', color: MC.blue },
  C: { name: 'Geometric view', color: MC.cyan },
  D: { name: 'Quantum application', color: MC.violet },
  E: { name: 'Worked example', color: MC.green },
  F: { name: 'Knowledge check', color: MC.amber },
  G: { name: 'Recap', color: MC.green },
};

export const BOARD = { x: 592, y: 112, w: 1280, h: 920 };
const STRIP_W = 540;
const GAP = 24;
const CAM = { x: 48, y: 112, w: 512, h: 640 };
const INFO = { x: 48, y: 772, w: 512, h: 260 };
const TRANS = 22; // frames for a layout change

type Geo = { s: number; tx: number; ty: number; cx: number; cy: number; cw: number; ch: number; o: number };
const PAGE_X = 300, PAGE_Y = 64;
const geoOf = (layout: Layout): Geo => {
  const norm = normalizeLayout(layout);
  if (norm === 'notebook') {
    const s = 0.9;
    return { s, tx: BOARD.x + 30 - PAGE_X * s, ty: BOARD.y + 12 - PAGE_Y * s, cx: BOARD.x, cy: BOARD.y, cw: BOARD.w, ch: BOARD.h, o: 1 };
  }
  const s = 0.62;
  // Center: Notepad sits on the left half of the board (middle of 1920x1080 screen)
  const cx = BOARD.x + 14;
  const g = { s, tx: cx - PAGE_X * s, ty: BOARD.y + 20 - PAGE_Y * s, cx, cy: BOARD.y, cw: STRIP_W, ch: BOARD.h, o: 1 };
  return norm === 'strip' ? g : { ...g, o: 0 };
};
// Right side: Practical visual proof and interactive diagrams sit on the right half of the board
const stageRect = (layout: Layout) => (normalizeLayout(layout) === 'strip' ? { x: BOARD.x + STRIP_W + GAP, y: BOARD.y, w: BOARD.w - STRIP_W - GAP, h: BOARD.h } : { ...BOARD });

type Segment = { scene: number; from: number; layout: Layout; stage?: StageSpec; check?: boolean };

export const MasterClass: React.FC<MasterClassProps> = ({ scenes, cues, specs, notes, voiceLevels = [], photo, fullStagePresenter = true }) => {
  useLocalFonts();
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();

  const plan = useMemo(() => {
    const starts: number[] = [];
    const sceneCues: number[][] = [];
    const holdEnd: Array<number | undefined> = [];
    const qCue: number[] = [];
    scenes.forEach((_, i) => {
      const mine = cues.filter((c) => c.scene === i);
      starts[i] = i === 0 ? 0 : Math.round((mine[0]?.start ?? 0) * fps) - 8;
      sceneCues[i] = mine.map((c) => Math.round(c.start * fps));
      const qi = mine.findIndex((c) => (c.pause ?? 0) > 2);
      qCue[i] = Math.max(0, qi);
      holdEnd[i] = qi >= 0 ? Math.round((mine[qi].end + (mine[qi].pause ?? 0)) * fps) - 6 : undefined;
    });
    const ends = scenes.map((_, i) => (i + 1 < scenes.length ? starts[i + 1] : durationInFrames));
    const segs: Segment[] = [];
    scenes.forEach((_, i) => {
      const sp = specs[i] ?? { mode: 'B', layout: 'notebook' };
      if (sp.check && holdEnd[i] !== undefined) {
        segs.push({ scene: i, from: starts[i], layout: 'stage', check: true });
        segs.push({ scene: i, from: holdEnd[i] as number, layout: sp.check.after.layout, stage: sp.check.after.stage });
      } else segs.push({ scene: i, from: starts[i], layout: sp.layout ?? sp.check?.after.layout ?? 'notebook', stage: sp.stage ?? sp.check?.after.stage });
    });
    const sections: string[] = [];
    scenes.forEach((s) => {
      if (s.section && sections[sections.length - 1] !== s.section) sections.push(s.section);
    });
    return { starts, ends, sceneCues, holdEnd, qCue, segs, sections };
  }, [scenes, cues, specs, fps, durationInFrames]);

  let si = 0;
  while (si + 1 < plan.segs.length && plan.segs[si + 1].from <= frame) si++;
  const seg = plan.segs[si];
  const prevSeg = si > 0 ? plan.segs[si - 1] : undefined;
  const k = interpolate(frame, [seg.from, seg.from + TRANS], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.cubic) });
  const g0 = geoOf(prevSeg?.layout ?? seg.layout), g1 = geoOf(seg.layout);
  const L = (a: number, b: number) => a + (b - a) * k;
  const geo: Geo = { s: L(g0.s, g1.s), tx: L(g0.tx, g1.tx), ty: L(g0.ty, g1.ty), cx: L(g0.cx, g1.cx), cy: L(g0.cy, g1.cy), cw: L(g0.cw, g1.cw), ch: L(g0.ch, g1.ch), o: L(g0.o, g1.o) };

  const scene = scenes[seg.scene] ?? {};
  const spec = specs[seg.scene] ?? { mode: 'B' };
  const isRecapCheck = /recap/i.test(String(scene.section ?? '')) && /check|pause|question/i.test(String(scene.heading ?? scene.type ?? ''));
  const mode = MODE[isRecapCheck ? 'F' : spec.mode] ?? MODE.B;
  const timeOf = (i: number): SceneTime => ({ frame, start: plan.starts[i], end: plan.ends[i], cues: plan.sceneCues[i], holdEnd: plan.holdEnd[i] });

  const renderStage = (sg: Segment | undefined, opacity: number) => {
    if (!sg || sg.layout === 'notebook' || opacity <= 0.01) return null;
    const r = stageRect(sg.layout);
    const sc = scenes[sg.scene];
    const t = timeOf(sg.scene);
    let body: React.ReactNode = null;
    if (sg.check) body = <CheckStage t={t} w={r.w} h={r.h} scene={sc} spec={{}} qCue={plan.qCue[sg.scene]} />;
    else if (sg.stage) {
      const C = STAGES[sg.stage.kind];
      body = C ? <C t={t} w={r.w} h={r.h} scene={sc} spec={sg.stage} /> : null;
    }
    if (!body) return null;
    return (
      <svg key={`${sg.scene}-${sg.from}`} width={r.w} height={r.h} style={{ position: 'absolute', left: r.x, top: r.y, opacity, overflow: 'visible' }}>
        {body}
      </svg>
    );
  };
  const stageFade = interpolate(frame, [seg.from, seg.from + 14], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });

  // voice level (smoothed) for the camera frame and the meter
  const lvl = (f: number) => {
    let s = 0, n = 0;
    for (let d = -2; d <= 2; d++) if (voiceLevels[f + d] !== undefined) (s += voiceLevels[f + d]), n++;
    return n ? s / n : 0;
  };
  const level = lvl(frame);
  const chapter = Math.max(1, plan.sections.indexOf(scene.section) + 1);

  return (
    <div style={{ position: 'absolute', inset: 0, background: `radial-gradient(ellipse at 60% 35%, #0F2E52 0%, ${MC.bg} 58%, #030B17 100%)`, fontFamily: FONT.ui, overflow: 'hidden' }}>
      {/* faint studio grid */}
      <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0, opacity: 0.35 }}>
        {Array.from({ length: 25 }, (_, i) => <line key={`v${i}`} x1={i * 80} y1={0} x2={i * 80} y2={1080} stroke={MC.grid} strokeWidth={1} />)}
        {Array.from({ length: 14 }, (_, i) => <line key={`h${i}`} x1={0} y1={i * 80} x2={1920} y2={i * 80} stroke={MC.grid} strokeWidth={1} />)}
      </svg>

      {/* header: chapter, section, lecture progress; watermark top right */}
      <div style={{ position: 'absolute', left: 48, top: 30, display: 'flex', alignItems: 'center', gap: 18 }}>
        <div style={{ padding: '6px 14px', borderRadius: 10, border: `1.5px solid ${MC.cyan}66`, color: MC.cyan, fontSize: 20, fontWeight: 700, letterSpacing: 1.5 }}>
          {`CHAPTER ${String(chapter).padStart(2, '0')} / ${String(plan.sections.length).padStart(2, '0')}`}
        </div>
        <div style={{ color: MC.text, fontSize: 28, fontWeight: 600 }}>{scene.section ?? ''}</div>
      </div>
      <div style={{ position: 'absolute', left: 48, right: 424, top: 88, height: 4, borderRadius: 2, background: MC.panelEdge }}>
        <div style={{ width: `${(100 * frame) / durationInFrames}%`, height: '100%', borderRadius: 2, background: MC.cyan }} />
      </div>
      <img src={WATERMARK} alt="" style={{ position: 'absolute', top: 20, right: 36, width: 360, opacity: 0.98, zIndex: 60 }} />

      {/* the board */}
      <div style={{ position: 'absolute', left: BOARD.x, top: BOARD.y, width: BOARD.w, height: BOARD.h, borderRadius: 24, background: `linear-gradient(180deg, ${MC.panel} 0%, ${MC.bg2} 100%)`, border: `1.5px solid ${MC.panelEdge}`, boxShadow: '0 24px 60px rgba(0,0,0,0.45)' }} />
      {k < 0.45 && renderStage(prevSeg, Math.max(0, 1 - k / 0.45))}
      {renderStage(seg, prevSeg && prevSeg.stage ? Math.min(stageFade, Math.max(0, (k - 0.45) / 0.55)) : stageFade)}

      {/* notebook: one instance for the whole lecture, moved/clipped per layout */}
      <div style={{ position: 'absolute', inset: 0, opacity: geo.o, clipPath: `inset(${geo.cy}px ${1920 - geo.cx - geo.cw}px ${1080 - geo.cy - geo.ch}px ${geo.cx}px round 18px)` }}>
        <div style={{ position: 'absolute', left: 0, top: 0, width: 1920, height: 1080, transformOrigin: '0 0', transform: `translate(${geo.tx}px, ${geo.ty}px) scale(${geo.s})` }}>
          <NotepadLesson items={notes.items} cues={cues} pageHeaders={notes.pageHeaders} bare burnCaptions={false} headerOpacity={Math.max(0, Math.min(1, (geo.cw - STRIP_W) / (BOARD.w - STRIP_W)))} />
        </div>
      </div>

      {/* presenter "on camera" with real-time lip movement: Full-Stage at Intro/Outro, Round Circle during Lecture */}
      {(() => {
        const isFullScene = (s: number) => fullStagePresenter && (s === 0 || s === scenes.length - 1);
        const full0 = isFullScene(prevSeg?.scene ?? seg.scene) ? 1 : 0;
        const full1 = isFullScene(seg.scene) ? 1 : 0;
        const fullP = L(full0, full1);
        const M = (a: number, b: number) => a + (b - a) * fullP;

        // Lecture round circle geometry (inside CAM) vs Full-Stage Intro/Outro geometry
        const px = M(CAM.x + 34, 48);
        const py = M(CAM.y + 52, 112);
        const pw = M(444, 1824);
        const ph = M(444, 920);
        const pr = M(222, 24);

        const lipPhoto =
          level < 0.035
            ? PRESENTER_CARD_FRAMES[0]
            : (level * (0.35 + 0.65 * (Math.sin(frame * 1.6) * 0.5 + 0.5))) > 0.28
            ? PRESENTER_CARD_FRAMES[3]
            : (level * (0.35 + 0.65 * (Math.sin(frame * 1.6) * 0.5 + 0.5))) > 0.12
            ? PRESENTER_CARD_FRAMES[2]
            : PRESENTER_CARD_FRAMES[1];
        const isIntro = seg.scene === 0;
        const isOutro = seg.scene === scenes.length - 1;
        return (
          <>
            {/* Background card behind the round circle during the main lecture */}
            <div style={{ position: 'absolute', left: CAM.x, top: CAM.y, width: CAM.w, height: CAM.h, borderRadius: 24, background: `linear-gradient(180deg, ${MC.panel} 0%, ${MC.bg2} 100%)`, border: `1.5px solid ${MC.panelEdge}`, boxShadow: '0 20px 50px rgba(0,0,0,0.45)', opacity: 1 - fullP }}>
              <div style={{ position: 'absolute', left: 22, top: 18, padding: '4px 12px', borderRadius: 8, background: 'rgba(7,17,31,0.72)', color: MC.cyan, fontSize: 16, fontWeight: 700, letterSpacing: 1.6 }}>MASTER CLASS</div>
              <div style={{ position: 'absolute', left: 24, bottom: 22, color: MC.text }}>
                <div style={{ fontSize: 26, fontWeight: 700 }}>Your instructor</div>
                <div style={{ fontSize: 18, color: MC.muted, marginTop: 2 }}>Quantum Computing · Beginner</div>
              </div>
              <div style={{ position: 'absolute', right: 24, bottom: 30, display: 'flex', alignItems: 'flex-end', gap: 5, height: 34 }}>
                {[-8, -4, 0, 4, 8].map((d, i) => (
                  <div key={i} style={{ width: 6, borderRadius: 3, height: 6 + 28 * lvl(frame + d), background: MC.cyan, opacity: 0.85 }} />
                ))}
              </div>
            </div>

            {/* Morphing Avatar Frame: Round Circle during lecture ↔ Full-Stage at Intro & Outro */}
            <div style={{ position: 'absolute', left: px, top: py, width: pw, height: ph, borderRadius: pr, overflow: 'hidden', zIndex: fullP > 0.05 ? 45 : 15, border: `${M(4, 2)}px solid ${MC.cyan}${Math.round(0x66 + 0x66 * level).toString(16).padStart(2, '0')}`, boxShadow: `0 20px 50px rgba(0,0,0,0.55), 0 0 ${12 + 24 * level}px ${MC.cyan}44`, background: MC.bg2 }}>
              <img src={lipPhoto} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: `50% ${M(26, 22)}%`, transform: `scale(${M(1.12, 1.02) + 0.012 * Math.sin(frame / 160)}) translate(${2 * Math.sin(frame / 230)}px, ${1.5 * Math.sin(frame / 190)}px)`, transformOrigin: '50% 25%' }} />
              {fullP > 0.05 && (
                <div style={{ position: 'absolute', inset: 0, opacity: fullP, pointerEvents: 'none' }}>
                  <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 320, background: 'linear-gradient(180deg, rgba(7,23,43,0) 0%, rgba(7,23,43,0.92) 70%, rgba(7,23,43,0.98) 100%)' }} />
                  <div style={{ position: 'absolute', left: 48, top: 36, padding: '8px 18px', borderRadius: 10, background: 'rgba(7,23,43,0.8)', border: `1px solid ${MC.cyan}55`, color: MC.cyan, fontSize: 18, fontWeight: 700, letterSpacing: 1.8 }}>
                    {isIntro ? 'CLASS INTRODUCTION · QUANTUM NOVA' : isOutro ? 'CLASS CONCLUSION · NEXT STEPS' : 'MASTER CLASS'}
                  </div>
                  <div style={{ position: 'absolute', left: 48, right: 240, bottom: 44, color: MC.text }}>
                    <div style={{ fontSize: 52, fontWeight: 700, lineHeight: 1.15 }}>
                      {isIntro ? (scene.title ?? scene.heading ?? 'Welcome to Quantum Computing') : (scene.headline ?? 'Great work today!')}
                    </div>
                    <div style={{ fontSize: 26, color: MC.muted, marginTop: 10 }}>
                      {isIntro ? (scene.subtitle ?? 'Foundations & Mathematical Language') : (scene.subtext ?? scene.callToAction ?? '')}
                    </div>
                  </div>
                  <div style={{ position: 'absolute', right: 48, bottom: 52, display: 'flex', alignItems: 'flex-end', gap: 7, height: 46 }}>
                    {[-8, -4, 0, 4, 8].map((d, i) => (
                      <div key={i} style={{ width: 8, borderRadius: 4, height: 8 + 38 * lvl(frame + d), background: MC.cyan, opacity: 0.9 }} />
                    ))}
                  </div>
                </div>
              )}
            </div>
          </>
        );
      })()}

      {/* what she is explaining right now */}
      <div style={{ position: 'absolute', left: INFO.x, top: INFO.y, width: INFO.w, height: INFO.h, borderRadius: 22, background: MC.panel, border: `1.5px solid ${MC.panelEdge}`, padding: '22px 26px', boxSizing: 'border-box', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ color: mode.color, fontSize: 18, fontWeight: 700, letterSpacing: 1.8 }}>{`${spec.mode} · ${mode.name.toUpperCase()}`}</div>
            <div style={{ color: MC.dim, fontSize: 15, fontWeight: 600 }}>{`SCENE ${String(seg.scene + 1).padStart(2, '0')} / ${String(scenes.length).padStart(2, '0')}`}</div>
          </div>
          <div style={{ color: MC.text, fontSize: 31, fontWeight: 600, lineHeight: 1.22, marginTop: 10, fontFamily: `${FONT.ui}, ${FONT.math}` }}>
            {scene.heading ?? scene.title ?? scene.headline ?? ''}
          </div>
          {(scene.subheading ?? scene.explanation) && (
            <div style={{ color: MC.muted, fontSize: 19, lineHeight: 1.35, marginTop: 10, overflow: 'hidden', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical' }}>
              {scene.subheading ?? scene.explanation}
            </div>
          )}
        </div>
        <div style={{ display: 'flex', gap: 6 }}>
          {plan.sections.map((s, i) => (
            <div key={s} style={{ flex: 1, height: 6, borderRadius: 3, background: i + 1 < chapter ? `${MC.cyan}99` : i + 1 === chapter ? MC.cyan : MC.panelEdge }} />
          ))}
        </div>
      </div>
    </div>
  );
};
