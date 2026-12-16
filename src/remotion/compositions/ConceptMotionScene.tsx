import React from 'react';
import { Easing, interpolate } from 'remotion';
import { MathText } from './VisualScenes';
import { Arrow, arcPath, clamp01, fmt, K, MATH_FONT, MotionShell, Plane, SVG_H, SVG_W, useStageClock } from './MotionKit';

/**
 * Animated complex-number diagrams. Each scene is staged by the narration: stage j begins when
 * sentence j is spoken (see useStageClock), so the picture is built in the order it is explained.
 */
type Common = { heading: string; subheading?: string; durationInFrames: number; theme?: string };

const RightText: React.FC<{ show: number; children: React.ReactNode; size?: number; color?: string; style?: React.CSSProperties }> = ({ show, children, size = 40, color = K.text, style }) => (
  <div style={{ opacity: show, transform: `translateX(${(1 - show) * 26}px)`, fontSize: size, color, fontFamily: MATH_FONT, lineHeight: 1.25, ...style }}>{children}</div>
);

/** Dark outline so labels stay readable where they cross the axes. */
const halo: React.CSSProperties = { paintOrder: 'stroke', stroke: 'rgba(8,10,30,0.85)', strokeWidth: 6, strokeLinejoin: 'round' };
/** Plane labels are plain SVG text: show only the value after "=" ("e^(iπ) = −1" → "−1"). */
const svgLabel = (l?: string) => (l && l.includes('=') ? l.split('=').pop()!.trim() : l ?? '');

const par = (x: number) => (x < 0 ? `(${x})` : `${x}`);

/* ─────────────────────────── complex number as a vector ─────────────────────────── */

export const ComplexVectorScene: React.FC<Common & { real?: number; imaginary?: number; label?: string; explanation?: string }> = (props) => {
  const a = props.real ?? 3;
  const b = props.imaginary ?? 2;
  const { ease, prog, frame } = useStageClock(4, props.durationInFrames);
  const axes = ease(2, 26);
  const cx = 540;
  const cy = 340;
  const scale = Math.min(150, 470 / (Math.abs(a) + 1), 270 / (Math.abs(b) + 1));
  const xe = 500 / scale;
  const ye = 290 / scale;
  const sx = (x: number) => cx + x * scale;
  const sy = (y: number) => cy - y * scale;
  const r = Math.hypot(a, b);
  const theta = (Math.atan2(b, a) * 180) / Math.PI;
  const pReal = prog(0, 26);
  const pImag = prog(1, 26);
  const pVec = prog(2, 30);
  const pPolar = prog(3, 26);
  const px = sx(a);
  const py = sy(b);
  const pulse = 1 + 0.18 * Math.sin(frame / 5) * pVec;

  return (
    <MotionShell heading={props.heading} subheading={props.subheading} renderMath={(s) => <MathText text={s} />}>
      <svg width={SVG_W} height={SVG_H} viewBox={`0 0 ${SVG_W} ${SVG_H}`} style={{ flex: `0 0 ${SVG_W}px`, overflow: 'visible' }}>
        <Plane cx={cx} cy={cy} scale={scale} xe={xe} ye={ye} axes={axes} />
        {/* 1 · real component along the real axis */}
        <line x1={cx} y1={cy} x2={cx + (px - cx) * pReal} y2={cy} stroke={K.real} strokeWidth={9} strokeLinecap="round" />
        <text x={(cx + px) / 2} y={cy + (b >= 0 ? 62 : -40)} fill={K.real} fontSize={30} fontWeight={800} textAnchor="middle" opacity={pReal}>a = {fmt(a, 0)}</text>
        {/* 2 · imaginary component, parallel to the imaginary axis */}
        <line x1={px} y1={cy} x2={px} y2={cy + (py - cy) * pImag} stroke={K.imag} strokeWidth={9} strokeLinecap="round" />
        <line x1={px} y1={py} x2={cx} y2={py} stroke={K.imag} strokeWidth={2} strokeDasharray="8 8" opacity={0.5 * pImag} />
        <text x={px + (a >= 0 ? 24 : -24)} y={(cy + py) / 2 + 10} fill={K.imag} fontSize={30} fontWeight={800} textAnchor={a >= 0 ? 'start' : 'end'} opacity={pImag}>b = {fmt(b, 0)}</text>
        {/* 3 · the vector itself */}
        <Arrow x0={cx} y0={cy} x1={px} y1={py} p={pVec} color={K.vec} width={9} />
        <circle cx={px} cy={py} r={13 * pulse} fill={K.text} stroke={K.vec} strokeWidth={6} opacity={pVec > 0.9 ? 1 : 0} />
        <text x={px + (a >= 0 ? 24 : -24)} y={py - 22} fill={K.text} fontSize={30} fontWeight={800} textAnchor={a >= 0 ? 'start' : 'end'} opacity={pVec}>{props.label || 'z'}</text>
        {/* 4 · magnitude and angle */}
        <path d={arcPath(cx, cy, 70, 0, theta * pPolar)} fill="none" stroke={K.accent} strokeWidth={5} />
        <text x={cx + 92} y={cy - 16 - (theta > 0 ? 18 : -34)} fill={K.accent} fontSize={28} fontWeight={800} opacity={pPolar}>θ ≈ {fmt(theta, 0)}°</text>
        <text x={(cx + px) / 2 - 26} y={(cy + py) / 2 - 22} fill={K.vec} fontSize={28} fontWeight={800} textAnchor="end" opacity={pPolar}>|z| ≈ {fmt(r, 2)}</text>
      </svg>

      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 26, minWidth: 0 }}>
        <RightText show={pReal} size={62}>
          z = <span style={{ color: K.real }}>{fmt(a, 0)}</span>
          <span style={{ opacity: pImag }}> + <span style={{ color: K.imag }}>{fmt(b, 0)}i</span></span>
        </RightText>
        <RightText show={pVec} size={28} color={K.muted} style={{ fontFamily: 'Inter, Arial, sans-serif' }}>
          The arrow from the origin to the point is the complex number.
        </RightText>
        <RightText show={pPolar} size={40} color={K.vec}>|z| = √({par(a)}² + {par(b)}²) ≈ {fmt(r, 2)}</RightText>
        <RightText show={pPolar} size={40} color={K.accent}>θ ≈ {fmt(theta, 0)}°</RightText>
        {props.explanation && <RightText show={pPolar} size={25} color={K.muted} style={{ fontFamily: 'Inter, Arial, sans-serif' }}>{props.explanation}</RightText>}
      </div>
    </MotionShell>
  );
};

/* ───────────────────────── unit circle: Euler's formula, rotations, key values ───────────────────────── */

export const UnitCircleScene: React.FC<
  Common & {
    variant?: string; // 'euler' (continuous sweep) | 'stops' (jump from stop to stop)
    angleStartDeg?: number;
    angleEndDeg?: number;
    angleStops?: number[]; // rotation of each stop relative to the starting vector
    stopLabels?: string[];
    real?: number; // starting vector (default 1 + 0i)
    imaginary?: number;
    multiplier?: string; // e.g. "i": each hop is shown as "× i"
    explanation?: string;
  }
> = (props) => {
  const euler = props.variant === 'euler' || props.variant === 'cossin'; // continuous sweep with cos/sin projections
  const cossin = props.variant === 'cossin';
  const stops = props.angleStops && props.angleStops.length ? props.angleStops : [props.angleStartDeg ?? 0, props.angleEndDeg ?? 90];
  const nStages = euler ? (cossin ? 4 : 5) : stops.length + 1; // stops, then one stage for the closing remark
  const { ease, prog, at, stage, frame } = useStageClock(nStages, props.durationInFrames);
  const cx = 540;
  const cy = 340;
  const scale = 215;
  const sx = (x: number) => cx + x * scale;
  const sy = (y: number) => cy - y * scale;
  const re0 = props.real ?? 1;
  const im0 = props.imaginary ?? 0;
  const r0 = Math.hypot(re0, im0) || 1;
  const base = (Math.atan2(im0, re0) * 180) / Math.PI;
  const axes = ease(2, 22);

  // current rotation (relative) and the hop being drawn
  let rel = stops[0];
  let hopFrom = stops[0];
  let hopP = 0;
  if (euler) {
    rel = interpolate(frame, [12, Math.max(14, props.durationInFrames - 30)], [props.angleStartDeg ?? 0, props.angleEndDeg ?? 300], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.quad) });
  } else {
    for (let j = 1; j < stops.length; j++) {
      if (frame >= at(j)) {
        const p = ease(at(j), 36);
        rel = stops[j - 1] + (stops[j] - stops[j - 1]) * p;
        hopFrom = stops[j - 1];
        hopP = p;
      }
    }
  }
  const ang = base + rel;
  const rad = (ang * Math.PI) / 180;
  const cosA = r0 * Math.cos(rad);
  const sinA = r0 * Math.sin(rad);
  const px = sx(cosA);
  const py = sy(sinA);
  const angDisp = ((Math.round(ang) % 360) + 360) % 360;

  /** Where a label for a point on the circle goes: radially outward, but turned 28° into the free
   *  quadrant when the point sits on an axis, so it never lands on the axis title or the 1 / i / −1 / −i ticks. */
  const labelAt = (deg: number, x: number, y: number, dist = 64) => {
    const d = ((deg % 360) + 360) % 360;
    const near = (t: number) => Math.min(Math.abs(d - t), 360 - Math.abs(d - t)) < 20;
    const turn = near(0) || near(90) ? 28 : near(180) || near(270) ? -28 : 0;
    const a = ((d + turn) * Math.PI) / 180;
    const c = Math.cos(a);
    return { x: x + c * dist, y: y - Math.sin(a) * dist + 11, anchor: (c > 0.3 ? 'start' : c < -0.3 ? 'end' : 'middle') as 'start' | 'end' | 'middle' };
  };

  return (
    <MotionShell heading={props.heading} subheading={props.subheading} renderMath={(s) => <MathText text={s} />}>
      <svg width={SVG_W} height={SVG_H} viewBox={`0 0 ${SVG_W} ${SVG_H}`} style={{ flex: `0 0 ${SVG_W}px`, overflow: 'visible' }}>
        <Plane cx={cx} cy={cy} scale={scale} xe={500 / scale} ye={290 / scale} axes={axes} ticks={false} />
        <circle cx={cx} cy={cy} r={scale * r0} fill="none" stroke={K.imag} strokeWidth={4} strokeDasharray="12 10" opacity={0.85 * axes} />
        {/* tick labels for 1, i, −1, −i */}
        <g fill={K.muted} fontSize={28} opacity={axes * 0.9}>
          <text x={sx(1) + 10} y={cy + 28}>1</text>
          <text x={sx(-1) - 30} y={cy + 28}>−1</text>
          <text x={cx + 14} y={sy(1) - 8}>i</text>
          <text x={cx + 14} y={sy(-1) + 26}>−i</text>
        </g>

        {euler ? (
          <>
            {/* horizontal coordinate = cos θ, vertical coordinate = sin θ */}
            <line x1={px} y1={py} x2={px} y2={cy} stroke={K.real} strokeWidth={2.5} strokeDasharray="8 8" opacity={0.8} />
            <line x1={px} y1={py} x2={cx} y2={py} stroke={K.imag} strokeWidth={2.5} strokeDasharray="8 8" opacity={0.8} />
            <line x1={cx} y1={cy} x2={px} y2={cy} stroke={K.real} strokeWidth={stage === 1 ? 14 : 8} strokeLinecap="round" opacity={stage >= 1 ? 1 : 0.35} />
            <line x1={cx} y1={cy} x2={cx} y2={py} stroke={K.imag} strokeWidth={stage === 2 ? 14 : 8} strokeLinecap="round" opacity={stage >= 2 ? 1 : 0.35} />
            <text x={(cx + px) / 2} y={cy + (sinA >= 0 ? 44 : -26)} fill={K.real} fontSize={30} fontWeight={800} textAnchor="middle" opacity={stage >= 1 ? 1 : 0.5}>cos θ</text>
            <text x={cx + (cosA >= 0 ? -18 : 18)} y={(cy + py) / 2 + 9} fill={K.imag} fontSize={30} fontWeight={800} textAnchor={cosA >= 0 ? 'end' : 'start'} opacity={stage >= 2 ? 1 : 0.5}>sin θ</text>
          </>
        ) : (
          <>
            {/* earlier stops stay on the circle as small dots with their labels */}
            {stops.slice(0, Math.max(0, stage)).map((s, j) => {
              const a = ((base + s) * Math.PI) / 180;
              const x = sx(r0 * Math.cos(a));
              const y = sy(r0 * Math.sin(a));
              const L = labelAt(base + s, x, y, 40);
              return (
                <g key={j} opacity={0.9}>
                  <circle cx={x} cy={y} r={10} fill={K.accent} />
                  <text x={L.x} y={L.y} fill={K.accent} fontSize={32} fontWeight={800} textAnchor={L.anchor} style={halo}>{svgLabel(props.stopLabels?.[j])}</text>
                </g>
              );
            })}
            {/* the rotation just performed */}
            {hopP > 0 && (
              <>
                <path d={arcPath(cx, cy, 108, base + hopFrom, base + rel)} fill="none" stroke={K.real} strokeWidth={9} strokeLinecap="round" />
                <text
                  x={cx + 150 * Math.cos(((base + (hopFrom + rel) / 2) * Math.PI) / 180)}
                  y={cy - 150 * Math.sin(((base + (hopFrom + rel) / 2) * Math.PI) / 180) + 9}
                  fill={K.real}
                  fontSize={34}
                  fontWeight={800}
                  textAnchor="middle"
                >
                  {props.multiplier ? `× ${props.multiplier}` : `${rel - hopFrom >= 0 ? '+' : '−'}${Math.abs(Math.round(rel - hopFrom))}°`}
                </text>
              </>
            )}
          </>
        )}

        {/* the rotating vector and its tip */}
        <path d={arcPath(cx, cy, euler ? 30 : 58, 0, rel + base)} fill="none" stroke={K.accent} strokeWidth={4} opacity={Math.abs(rel + base) > 0.5 ? 0.95 : 0} />
        <Arrow x0={cx} y0={cy} x1={px} y1={py} color={K.vec} width={9} />
        <circle cx={px} cy={py} r={14} fill={K.text} stroke={K.vec} strokeWidth={6} />
        {!euler && (
          <text x={labelAt(ang, px, py, 44).x} y={labelAt(ang, px, py, 44).y} fill={K.text} fontSize={34} fontWeight={800} textAnchor={labelAt(ang, px, py, 44).anchor} style={halo}>
            {svgLabel(props.stopLabels?.[Math.max(0, stage)])}
          </text>
        )}
      </svg>

      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 22, minWidth: 0 }}>
        {euler ? (
          <>
            {cossin ? (
              <>
                <RightText show={prog(0)} size={58}>(<span style={{ color: K.real }}>cos θ</span>, <span style={{ color: K.imag }}>sin θ</span>)</RightText>
                <RightText show={prog(1)} size={40} color={K.real}>cos θ: how far across</RightText>
                <RightText show={prog(2)} size={40} color={K.imag}>sin θ: how far up</RightText>
                <RightText show={prog(3)} size={36} color={K.vec}>cos²θ + sin²θ = 1</RightText>
              </>
            ) : (
              <>
                <RightText show={prog(0)} size={68}>e<sup style={{ fontSize: '0.6em' }}>iθ</sup></RightText>
                <RightText show={prog(1)} size={56} color={K.real}>= cos θ</RightText>
                <RightText show={prog(2)} size={56} color={K.imag}>+ i sin θ</RightText>
                <RightText show={prog(3)} size={34} color={K.vec}>size² = cos²θ + sin²θ = 1</RightText>
                <RightText show={prog(4)} size={36} color={K.accent}>× e<sup style={{ fontSize: '0.6em' }}>iθ</sup> = rotate by θ</RightText>
              </>
            )}
            <div style={{ marginTop: 10, fontFamily: 'Inter, Arial, sans-serif', fontSize: 30, color: K.muted, lineHeight: 1.6, opacity: ease(6) }}>
              <div>θ = <b style={{ color: K.accent }}>{angDisp}°</b></div>
              <div>point = (<b style={{ color: K.real }}>{fmt(cosA)}</b>, <b style={{ color: K.imag }}>{fmt(sinA)}</b>)</div>
            </div>
          </>
        ) : (
          <>
            {stops.map((s, j) => {
              const p = prog(j, 22);
              const colors = [K.vec, K.real, K.imag, K.conj];
              const absA = ((Math.round(base + s) % 360) + 360) % 360;
              return (
                <RightText key={j} show={j === 0 ? 1 : p} size={48} color={colors[j % colors.length]}>
                  <MathText text={props.stopLabels?.[j] ?? ''} />
                  {!(props.stopLabels?.[j] ?? '').includes('°') && <span style={{ fontFamily: 'Inter, Arial, sans-serif', fontSize: 28, color: K.muted }}>{'   '}angle {absA}°</span>}
                </RightText>
              );
            })}
            {props.explanation && <RightText show={prog(nStages - 1, 30)} size={27} color={K.accent} style={{ fontFamily: 'Inter, Arial, sans-serif', marginTop: 8 }}>{props.explanation}</RightText>}
          </>
        )}
      </div>
    </MotionShell>
  );
};

/* ─────────────────────────────── complex conjugate ─────────────────────────────── */

export const ConjugateScene: React.FC<Common & { real?: number; imaginary?: number; explanation?: string }> = (props) => {
  const a = props.real ?? 0.6;
  const b = Math.abs(props.imaginary ?? 0.8);
  const { ease, prog } = useStageClock(3, props.durationInFrames);
  const cx = 540;
  const cy = 340;
  const scale = Math.min(215, 290 / (b + 0.35), 470 / (Math.abs(a) + 0.5));
  const sx = (x: number) => cx + x * scale;
  const sy = (y: number) => cy - y * scale;
  const axes = ease(2, 22);
  const pShow = prog(0, 26);
  const pFlip = prog(1, 44);
  const pSame = prog(2, 30);
  const size = Math.hypot(a, b);
  const flipY = b * Math.cos(Math.PI * pFlip); // +b → −b while crossing the real axis
  const zx = sx(a);
  const zy = sy(b);
  const cyy = sy(flipY);

  return (
    <MotionShell heading={props.heading} subheading={props.subheading} renderMath={(s) => <MathText text={s} />}>
      <svg width={SVG_W} height={SVG_H} viewBox={`0 0 ${SVG_W} ${SVG_H}`} style={{ flex: `0 0 ${SVG_W}px`, overflow: 'visible' }}>
        <Plane cx={cx} cy={cy} scale={scale} xe={500 / scale} ye={290 / scale} axes={axes} ticks={false} />
        {/* equal-size circle appears at the end */}
        <circle cx={cx} cy={cy} r={scale * size} fill="none" stroke={K.accent} strokeWidth={3} strokeDasharray="10 10" opacity={0.8 * pSame} />
        {/* mirror link between z and its conjugate */}
        <line x1={zx} y1={zy} x2={zx} y2={cyy} stroke={K.text} strokeWidth={2.5} strokeDasharray="7 7" opacity={0.7 * clamp01(pFlip * 2)} />
        {/* the original number stays put */}
        <Arrow x0={cx} y0={cy} x1={zx} y1={zy} p={pShow} color={K.vec} width={8} />
        <circle cx={zx} cy={zy} r={13} fill={K.text} stroke={K.vec} strokeWidth={6} opacity={pShow > 0.9 ? 1 : 0} />
        <text x={zx + 24} y={zy - 18} fill={K.vec} fontSize={30} fontWeight={800} opacity={pShow}>z = {fmt(a, 1)} + {fmt(b, 1)}i</text>
        {/* the conjugate swings across the real axis */}
        {pFlip > 0.02 && (
          <>
            <Arrow x0={cx} y0={cy} x1={zx} y1={cyy} color={K.conj} width={8} />
            <circle cx={zx} cy={cyy} r={13} fill={K.text} stroke={K.conj} strokeWidth={6} />
          </>
        )}
        {pFlip > 0.98 && <text x={zx + 24} y={cyy + 38} fill={K.conj} fontSize={30} fontWeight={800}>z* = {fmt(a, 1)} − {fmt(b, 1)}i</text>}
        <text x={cx + 500 - 6} y={cy + 66} fill={K.accent} fontSize={28} fontWeight={700} textAnchor="end" opacity={pSame}>mirror line: the real axis</text>
      </svg>

      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 18, minWidth: 0 }}>
        <RightText show={pShow} size={46} color={K.vec}>z = <span style={{ color: K.real }}>{fmt(a, 1)}</span> + <span style={{ color: K.imag }}>{fmt(b, 1)}i</span></RightText>
        <RightText show={pFlip} size={46} color={K.conj}>z* = <span style={{ color: K.real }}>{fmt(a, 1)}</span> <span style={{ color: K.imag }}>− {fmt(b, 1)}i</span></RightText>
        <div style={{ opacity: pSame, marginTop: 12, fontFamily: 'Inter, Arial, sans-serif', fontSize: 28 }}>
          <div style={{ display: 'grid', gridTemplateColumns: '170px 130px 130px', rowGap: 12, alignItems: 'center' }}>
            <div />
            <div style={{ color: K.vec, fontWeight: 800 }}>z</div>
            <div style={{ color: K.conj, fontWeight: 800 }}>z*</div>
            <div style={{ color: K.muted }}>Real part</div>
            <div style={{ color: K.real }}>{fmt(a, 1)}</div>
            <div style={{ color: K.real }}>{fmt(a, 1)}</div>
            <div style={{ color: K.muted }}>Imaginary</div>
            <div style={{ color: K.imag }}>{fmt(b, 1)}</div>
            <div style={{ color: K.imag }}>{fmt(-b, 1)}</div>
            <div style={{ color: K.muted }}>Size |z|</div>
            <div style={{ color: K.accent }}>{fmt(size, 1)}</div>
            <div style={{ color: K.accent }}>{fmt(size, 1)}</div>
          </div>
          <div style={{ marginTop: 18, color: K.muted, fontSize: 28 }}>{props.explanation || 'Only the sign of the imaginary part changes.'}</div>
        </div>
      </div>
    </MotionShell>
  );
};

/* ─────────────────────────── from a number line to the plane ─────────────────────────── */

export const LineToPlaneScene: React.FC<Common & { real?: number; imaginary?: number; explanation?: string }> = (props) => {
  const a = props.real ?? 3;
  const b = props.imaginary ?? 2;
  const { ease, at, prog } = useStageClock(5, props.durationInFrames);
  const cx = 540;
  const cy = 360;
  const scale = 125;
  const sx = (x: number) => cx + x * scale;
  const sy = (y: number) => cy - y * scale;
  const pLine = ease(4, 26);
  const pPlane = ease(at(1), 34); // sentence 2: the line becomes a plane, the point lifts off it
  const pSign = ease(at(3), 26); // sentence 4: "only a size and a sign"
  const pAngle = ease(at(4), 30); // sentence 5: "also an angle"
  const lift = b * pPlane;
  const px = sx(a);
  const py = sy(lift);
  const r = Math.hypot(a, lift);
  const theta = (Math.atan2(lift, a) * 180) / Math.PI;

  return (
    <MotionShell heading={props.heading} subheading={props.subheading} renderMath={(s) => <MathText text={s} />}>
      <svg width={SVG_W} height={SVG_H} viewBox={`0 0 ${SVG_W} ${SVG_H}`} style={{ flex: `0 0 ${SVG_W}px`, overflow: 'visible' }}>
        {/* the plane grid fades in only when the line becomes a plane */}
        {Array.from({ length: 9 }, (_, i) => i - 4).map((v) => <line key={`gv${v}`} x1={sx(v)} x2={sx(v)} y1={sy(-2.2)} y2={sy(2.9)} stroke={K.grid} strokeWidth={1.5} opacity={pPlane} />)}
        {Array.from({ length: 6 }, (_, i) => i - 2).map((v) => <line key={`gh${v}`} x1={sx(-4.2)} x2={sx(4.2)} y1={sy(v)} y2={sy(v)} stroke={K.grid} strokeWidth={1.5} opacity={pPlane} />)}
        {/* number line = real axis */}
        <line x1={sx(-4.2 * pLine)} x2={sx(4.2 * pLine)} y1={cy} y2={cy} stroke={K.axis} strokeWidth={4} strokeLinecap="round" />
        {Array.from({ length: 9 }, (_, i) => i - 4).map((v) => (
          <g key={`t${v}`} opacity={pLine}>
            <line x1={sx(v)} x2={sx(v)} y1={cy - 9} y2={cy + 9} stroke={K.axis} strokeWidth={3} />
            <text x={sx(v)} y={cy + 38} fill={K.muted} fontSize={28} textAnchor="middle">{v}</text>
          </g>
        ))}
        {/* imaginary axis */}
        <line x1={cx} x2={cx} y1={sy(-2.2 * pPlane)} y2={sy(2.9 * pPlane)} stroke={K.axis} strokeWidth={4} strokeLinecap="round" />
        <text x={cx + 14} y={sy(2.9) + 22} fill={K.imag} fontSize={28} fontWeight={700} opacity={pPlane}>Imaginary</text>
        <text x={sx(4.2) - 6} y={cy - 18} fill={K.real} fontSize={28} fontWeight={700} textAnchor="end" opacity={pLine}>Real</text>
        {/* size and sign on the line */}
        <line x1={cx} y1={cy} x2={cx + (px - cx) * pSign} y2={cy} stroke={K.real} strokeWidth={12} strokeLinecap="round" />
        <text x={(cx + px) / 2} y={cy + 76} fill={K.real} fontSize={28} fontWeight={800} textAnchor="middle" opacity={pSign}>size {fmt(Math.abs(a), 0)}, sign {a >= 0 ? '+' : '−'}</text>
        {/* the number itself */}
        <line x1={px} y1={cy} x2={px} y2={py} stroke={K.imag} strokeWidth={4} strokeDasharray="8 8" opacity={0.8 * pPlane} />
        {pAngle > 0 && <Arrow x0={cx} y0={cy} x1={px} y1={py} p={pAngle} color={K.vec} width={8} />}
        <circle cx={px} cy={py} r={14} fill={K.text} stroke={K.vec} strokeWidth={6} />
        <path d={arcPath(cx, cy, 80, 0, theta * pAngle)} fill="none" stroke={K.accent} strokeWidth={5} />
        <text x={cx + 104} y={cy - 22} fill={K.accent} fontSize={28} fontWeight={800} opacity={pAngle}>angle</text>
        <text x={(cx + px) / 2 - 22} y={(cy + py) / 2 - 20} fill={K.vec} fontSize={28} fontWeight={800} textAnchor="end" opacity={pAngle}>size {fmt(r, 1)}</text>
      </svg>

      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 30, minWidth: 0 }}>
        <RightText show={pLine} size={34} color={K.real} style={{ fontFamily: 'Inter, Arial, sans-serif' }}>
          <b>Ordinary number</b>
          <div style={{ fontSize: 28, color: K.muted, marginTop: 6 }}>a point on a line · size and sign</div>
        </RightText>
        <RightText show={pPlane} size={34} color={K.vec} style={{ fontFamily: 'Inter, Arial, sans-serif' }}>
          <b>Complex number</b>
          <div style={{ fontSize: 28, color: K.muted, marginTop: 6 }}>a point on a plane · size and angle</div>
        </RightText>
        <RightText show={prog(4, 30) * pAngle} size={26} color={K.accent} style={{ fontFamily: 'Inter, Arial, sans-serif' }}>{props.explanation || ''}</RightText>
      </div>
    </MotionShell>
  );
};
