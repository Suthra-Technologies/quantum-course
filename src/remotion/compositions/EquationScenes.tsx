import React from 'react';
import { MathText } from './VisualScenes';
import { useVideoConfig } from 'remotion';
import { clamp01, K, MATH_FONT, MotionShell, useStageClock } from './MotionKit';
import { alpha, COLOR, MOTION, TYPE, UI_FONT } from '../styles/designSystem';

/**
 * Equation-building scenes: worked examples, pause-and-think questions and recaps.
 * Lines are real equations (not prose cards) and appear one per spoken sentence; the line being
 * explained is bright, earlier lines dim, and an optional `notes[i]` names the operation
 * ("expand", "i² = −1", …). `marks[i]` is a piece of line i drawn in yellow (the term being changed).
 */
type Props = {
  heading: string;
  subheading?: string;
  durationInFrames: number;
  lines: string[];
  notes?: string[];
  marks?: string[];
  /** 'build' = worked example, 'question' = pause-and-think (first sentence is the question), 'recap' = list of results. */
  variant?: 'build' | 'question' | 'recap' | 'morph';
  /** Optional: which spoken sentence reveals each line (default: line i with sentence i). */
  stageCues?: number[];
  /** question variant: seconds of silence for the learner, starting at holdStartSeconds (countdown ring). */
  holdStartSeconds?: number;
  holdSeconds?: number;
  theme?: string;
};

const LineText: React.FC<{ text: string; mark?: string; size: number }> = ({ text, mark, size }) => {
  const i = mark ? text.indexOf(mark) : -1;
  const body =
    i < 0 ? (
      <MathText text={text} />
    ) : (
      <>
        <MathText text={text.slice(0, i)} />
        <span style={{ color: K.accent, textShadow: `0 0 18px ${K.accent}66` }}><MathText text={mark!} /></span>
        <MathText text={text.slice(i + mark!.length)} />
      </>
    );
  return <span style={{ fontFamily: MATH_FONT, fontSize: size }}>{body}</span>;
};


/** Tokens shared with the previous line stay put; removed tokens strike through and fade; new tokens slide in. */
const MorphLine: React.FC<{ prev: string; cur: string; p: number; size: number }> = ({ prev, cur, p, size }) => {
  const a = prev.split(/\s+/).filter(Boolean);
  const b = cur.split(/\s+/).filter(Boolean);
  const out: Array<{ t: string; kind: 'keep' | 'gone' | 'new' }> = [];
  let i = 0, j = 0;
  while (i < a.length || j < b.length) {
    if (i < a.length && j < b.length && a[i] === b[j]) { out.push({ t: b[j], kind: 'keep' }); i++; j++; }
    else if (i < a.length && !b.includes(a[i])) { out.push({ t: a[i], kind: 'gone' }); i++; }
    else if (j < b.length) { out.push({ t: b[j], kind: 'new' }); j++; if (i < a.length && !b.includes(a[i])) { /* handled next loop */ } }
    else i++;
  }
  const ease = p * p * (3 - 2 * p);
  return (
    <div style={{ fontFamily: MATH_FONT, fontSize: size, display: 'flex', flexWrap: 'wrap', gap: size * 0.28, alignItems: 'baseline' }}>
      {out.map((o, k) => {
        if (o.kind === 'gone') {
          const o1 = Math.max(0, 1 - ease * 1.6);
          return <span key={k} style={{ opacity: o1, color: K.accent, textDecoration: 'line-through', display: 'inline-block', maxWidth: o1 > 0 ? 400 : 0, overflow: 'hidden', transform: `translateY(${-ease * 18}px)` }}><MathText text={o.t} /></span>;
        }
        return <span key={k} style={{ opacity: o.kind === 'new' ? ease : 1, color: o.kind === 'new' ? K.ok : K.text, display: 'inline-block', transform: `translateY(${o.kind === 'new' ? (1 - ease) * 26 : 0}px)` }}><MathText text={o.t} /></span>;
      })}
    </div>
  );
};

export const EquationBuildScene: React.FC<Props> = (props) => {
  const question = props.variant === 'question';
  const recap = props.variant === 'recap';
  const n = props.lines.length;
  const offset = question ? 1 : 0; // question mode: sentence 0 is the question itself
  const clock = useStageClock(n + offset, props.durationInFrames, props.stageCues);
  const { fps: clockFps } = useVideoConfig();
  // A pause-and-think question never shows working during the learner's thinking time: no line appears
  // before the silent hold ends, even if the script's stage cues would reveal it on the restated question.
  const holdEndF =
    question && props.holdSeconds !== undefined && props.holdStartSeconds !== undefined
      ? Math.round((props.holdStartSeconds + props.holdSeconds) * clockFps)
      : -Infinity;
  const at = (j: number) => (question && j >= offset ? Math.max(clock.at(j), holdEndF) : clock.at(j));
  const prog = (j: number, len = 24) => clock.ease(at(j), len);
  const frame = clock.frame;
  let stage = -1;
  for (let j = 0; j < n + offset; j++) if (frame >= at(j)) stage = j;
  const longest = Math.max(...props.lines.map((l) => l.length));
  // Clean proportional typography with safe bottom clearance for captions
  const size = recap
    ? (longest > 44 ? 42 : longest > 30 ? 48 : 54)
    : question
    ? (longest > 40 ? 46 : 54)
    : longest > 56
    ? TYPE.mathLong
    : longest > 40
    ? 50
    : n >= 5
    ? 50
    : 58;
  const activeLine = stage - offset; // -1 while the question is being asked
  const colors = [K.vec, K.real, K.imag, K.conj, K.accent];

  // thinking ring: fills while the question is being read
  const { fps } = useVideoConfig();
  const hasHold = question && props.holdSeconds !== undefined && props.holdStartSeconds !== undefined;
  const tSec = frame / fps;
  const holdLeft = hasHold ? Math.max(0, props.holdStartSeconds! + props.holdSeconds! - tSec) : 0;
  const holdOpen = hasHold && tSec >= props.holdStartSeconds! && holdLeft > 0;
  // With a real hold the ring drains 8 -> 0 while the learner thinks; without one (previews) it fills as before.
  const answered = hasHold ? holdLeft <= 0 : clamp01((frame - 4) / Math.max(10, at(1) - 4)) >= 1;
  const ringP = !question ? 0 : hasHold ? (tSec < props.holdStartSeconds! ? 1 : clamp01(holdLeft / props.holdSeconds!)) : clamp01((frame - 4) / Math.max(10, at(1) - 4));
  const ringC = 2 * Math.PI * 40;
  const zoom = 1 + 0.03 * (frame / Math.max(1, props.durationInFrames)); // very slow push-in, barely noticed

  if (recap) {
    // Visual summary: one numbered card per takeaway, revealed as it is spoken; the card being read is lit.
    const cols = n >= 4 ? 2 : 1;
    const fs = longest > 40 ? 38 : 44;
    return (
      <MotionShell heading={props.heading} subheading={props.subheading} renderMath={(s) => <MathText text={s} />}>
        <div style={{ flex: 1, display: 'grid', gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`, gap: '24px 32px', alignContent: 'center', height: '100%' }}>
          {props.lines.map((line, i) => {
            const p = prog(i, MOTION.reveal);
            const isActive = activeLine === i;
            const c = [COLOR.cyan, COLOR.pink, COLOR.violet][i % 3]; // amber stays reserved for the card being read
            const wide = cols === 2 && i === n - 1 && n % 2 === 1; // an odd last card spans both columns
            return (
              <div
                key={i}
                style={{
                  gridColumn: wide ? '1 / -1' : undefined,
                  display: 'flex', alignItems: 'center', gap: 24, padding: '24px 30px', borderRadius: 20,
                  background: COLOR.surface,
                  border: `2px solid ${isActive ? K.accent : alpha(c, 0.35)}`,
                  boxShadow: isActive ? `0 0 30px ${alpha(K.accent, 0.25)}` : 'none',
                  opacity: p, transform: `translateY(${(1 - p) * 26}px)`,
                }}
              >
                <div style={{ flex: '0 0 56px', height: 56, borderRadius: 28, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: UI_FONT, fontWeight: 800, fontSize: 28, color: COLOR.bg, background: c }}>{i + 1}</div>
                <div style={{ fontFamily: MATH_FONT, fontSize: fs, color: K.text, lineHeight: 1.25 }}>
                  <LineText text={line} mark={isActive ? props.marks?.[i] : undefined} size={fs} />
                </div>
              </div>
            );
          })}
        </div>
      </MotionShell>
    );
  }
  if (props.variant === 'morph') {
    // `stage` is already the line index: useStageClock maps stage j to sentence stageCues[j].
    const k = Math.max(0, Math.min(n - 1, stage));
    const p = prog(k, 26);
    const mSize = Math.max(...props.lines.map((l) => l.length)) > 30 ? 60 : 78;
    return (
      <MotionShell heading={props.heading} subheading={props.subheading} renderMath={(s) => <MathText text={s} />}>
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 34, height: '100%', transform: `scale(${1 + 0.1 * (frame / Math.max(1, props.durationInFrames))})` }}>
          <MorphLine prev={k > 0 ? props.lines[k - 1] : ''} cur={props.lines[k]} p={k > 0 ? p : 1} size={mSize} />
          {props.notes?.[k] && <div style={{ fontFamily: 'Inter, Arial, sans-serif', fontSize: 34, color: K.accent }}><MathText text={props.notes[k]} /></div>}
        </div>
      </MotionShell>
    );
  }
  // Rail fill: how far the explanation has got (0 before the first line).
  const railFill = clamp01((activeLine + (activeLine >= 0 ? prog(Math.max(0, activeLine + offset), MOTION.reveal) : 0)) / Math.max(1, n));
  const railIn = prog(offset, MOTION.small); // the rail appears with the first line, never empty
  // Question stages: 1 = question asked / thinking, 2 = solution steps, 3 = result on screen.
  const lastIn = prog(n - 1 + offset, MOTION.reveal);
  const qStage = !question ? 0 : activeLine < 0 ? 1 : activeLine >= n - 1 && lastIn > 0.5 ? 3 : 2;
  // While the learner thinks, the question card is the hero: larger and centred in the frame. When the working
  // starts, the space below opens and the card glides up to make room (no empty half-screen under a small card).
  const solutionOpen = question ? prog(offset, MOTION.major) : 1;
  const heroScale = question ? 1 + 0.24 * (1 - solutionOpen) : 1;
  const solutionMax = props.lines.length * (size * 1.35 + 44 + 16) + 80;

  return (
    <MotionShell heading={props.heading} subheading={question ? undefined : props.subheading} renderMath={(s) => <MathText text={s} />}>
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', height: '100%', minWidth: 0 }}>
      {/* centred block, left-aligned inside: equations line up on one edge and the frame stays balanced */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 22, maxWidth: 1560, minWidth: question ? 980 : 0, transform: `scale(${zoom})`, transformOrigin: `50% ${(25 + 50 * railFill).toFixed(1)}%` }}>
        {question && (
          <div
            style={{
              display: 'flex', alignItems: 'center', gap: 30, marginBottom: 14, padding: '22px 40px 22px 26px', borderRadius: 22,
              background: COLOR.surface,
              transform: `scale(${heroScale})`, transformOrigin: 'center center',
              border: `2px solid ${qStage === 1 ? `${K.accent}aa` : COLOR.surfaceBorder}`,
              boxShadow: qStage === 1 ? `0 0 34px ${K.accent}22` : 'none',
            }}
          >
            <svg width={100} height={100} viewBox="0 0 100 100" style={{ flex: '0 0 100px' }}>
              <circle cx={50} cy={50} r={40} fill="none" stroke="rgba(255,255,255,0.18)" strokeWidth={9} />
              <circle cx={50} cy={50} r={40} fill="none" strokeWidth={9} strokeLinecap="round" strokeDasharray={ringC} strokeDashoffset={ringC * (1 - ringP)} stroke={answered ? K.ok : K.accent} transform="rotate(-90 50 50)" />
              <text x={50} y={66} fontSize={46} fontWeight={800} fill={answered ? K.ok : K.accent} textAnchor="middle">{answered ? '✓' : holdOpen ? Math.ceil(holdLeft) : '?'}</text>
            </svg>
            <div>
              <div style={{ fontSize: TYPE.note, letterSpacing: 3, color: K.accent, fontWeight: 800, textTransform: 'uppercase', fontFamily: UI_FONT }}>Pause and think</div>
              <div style={{ fontSize: 60, fontFamily: MATH_FONT, fontWeight: 700, marginTop: 4 }}><MathText text={props.subheading || ''} /></div>
              {holdOpen && (
                <div style={{ fontSize: TYPE.note, color: K.muted, marginTop: 6, fontFamily: UI_FONT }}>Try it yourself first. The working follows.</div>
              )}
            </div>
          </div>
        )}

        <div style={{ position: 'relative', paddingLeft: 46, maxHeight: solutionOpen >= 1 ? undefined : solutionMax * solutionOpen, overflow: solutionOpen >= 1 ? 'visible' : 'hidden' }}>
          {/* rail */}
          <div style={{ position: 'absolute', left: 13, top: 14, bottom: 14, width: 4, borderRadius: 2, background: 'rgba(255,255,255,0.14)', opacity: railIn }} />
          <div style={{ position: 'absolute', left: 13, top: 14, width: 4, borderRadius: 2, background: `linear-gradient(${K.vec}, ${K.imag})`, height: `${(railFill * 100).toFixed(1)}%`, opacity: railIn }} />
          {props.lines.map((line, i) => {
            const p = prog(i + offset, MOTION.reveal);
            const isActive = activeLine === i;
            const isLast = i === n - 1;
            const result = question && isLast; // stage 3: the answer
            const color = recap ? colors[i % colors.length] : result ? K.ok : K.text;
            return (
              <div key={i} style={{ position: 'relative', opacity: p * (isActive || result ? 1 : 0.74), transform: `translateX(${(1 - p) * 40}px)`, marginBottom: question ? 16 : 22 }}>
                <div style={{ position: 'absolute', left: -46 + 4, top: size * 0.45 + (result ? 14 : 0), width: 20, height: 20, borderRadius: 10, background: result ? K.ok : isActive ? K.accent : colors[i % colors.length], boxShadow: isActive ? `0 0 16px ${result ? K.ok : K.accent}` : 'none' }} />
                <div
                  style={{
                    color, fontWeight: !recap && isLast ? 700 : 400, display: 'inline-flex', alignItems: 'baseline', gap: 18,
                    borderBottom: !recap && isLast && !result && p > 0.5 ? `4px solid ${K.accent}` : 'none',
                    padding: result ? '12px 26px 14px' : '0 0 4px',
                    borderRadius: result ? 16 : 0,
                    background: result ? `rgba(110, 231, 160, ${0.1 * p})` : 'transparent',
                    border: result ? `2px solid rgba(110, 231, 160, ${0.55 * p})` : undefined,
                    transform: `scale(${1 + (isActive ? 0.03 + 0.05 * Math.max(0, 1 - (frame - at(i + offset)) / 18) : 0)})`, transformOrigin: 'left center',
                  }}
                >
                  <LineText text={line} mark={isActive ? props.marks?.[i] : undefined} size={!recap && isLast ? size + 4 : size} />
                  {result && <span style={{ fontFamily: UI_FONT, fontSize: TYPE.meta + 2, fontWeight: 800, color: K.ok, letterSpacing: 2 }}>✓ RESULT</span>}
                </div>
                {props.notes?.[i] && (
                  <div style={{ fontFamily: UI_FONT, fontSize: TYPE.note, color: result ? K.ok : isActive ? K.accent : K.muted, marginTop: 6, opacity: isActive || result ? 1 : 0.8, paddingLeft: result ? 26 : 0 }}>
                    <MathText text={props.notes[i]} />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
      </div>
    </MotionShell>
  );
};
