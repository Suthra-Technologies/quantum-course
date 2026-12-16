import React from 'react';
import { MathText } from './VisualScenes';
import { clamp01, K, MotionShell, useStageClock } from './MotionKit';

/**
 * Two-party protocol diagram (swim lanes): who does what, in order. One event appears per spoken
 * sentence. Events:  link = a shared (entangled) pair between the two lanes,  op = an operation done
 * by one party,  send = a message from one party to the other (dashed = classical channel).
 */
export interface ProtocolEvent {
  kind: 'link' | 'op' | 'send';
  /** lane index (0 or 1) that performs an `op`, or the sender of a `send` */
  lane?: number;
  label: string;
  /** `send`: what the receiver does with it (drawn as an op in the other lane) */
  detail?: string;
}

type Props = {
  heading: string;
  subheading?: string;
  durationInFrames: number;
  lanes: string[];
  events: ProtocolEvent[];
  captions?: string[];
  stageCues?: number[];
  theme?: string;
};

const W = 1700;
const LANE_X = [330, 1370];
const TOP = 70;
const ROW = 124;
const COLORS = [K.vec, K.conj];

export const ProtocolFlowScene: React.FC<Props> = (props) => {
  const lanes = props.lanes.length >= 2 ? props.lanes : ['Alice', 'Bob'];
  const n = props.events.length;
  const { prog, stage } = useStageClock(n, props.durationInFrames, props.stageCues);
  const H = TOP + n * ROW + 110;

  const box = (x: number, y: number, label: string, color: string, p: number, active: boolean) => (
    <g opacity={p} transform={`translate(0 ${(1 - p) * 14})`}>
      <rect x={x - 250} y={y - 38} width={500} height={76} rx={14} fill="rgba(8,10,30,0.55)" stroke={active ? K.accent : color} strokeWidth={active ? 5 : 3} />
      <text x={x} y={y + 11} fill={K.text} fontSize={30} fontWeight={700} textAnchor="middle" style={{ fontFamily: "'Cambria Math', Cambria, serif" }}>{label}</text>
    </g>
  );

  return (
    <MotionShell heading={props.heading} subheading={props.subheading} renderMath={(s) => <MathText text={s} />}>
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ flex: `0 0 ${W}px`, overflow: 'visible', maxWidth: '100%' }}>
        {/* lanes */}
        {lanes.slice(0, 2).map((name, i) => (
          <g key={name}>
            <text x={LANE_X[i]} y={34} fill={COLORS[i]} fontSize={38} fontWeight={800} textAnchor="middle">{name}</text>
            <line x1={LANE_X[i]} x2={LANE_X[i]} y1={52} y2={H - 10} stroke={COLORS[i]} strokeWidth={3} strokeDasharray="4 10" opacity={0.55} />
          </g>
        ))}

        {props.events.map((e, j) => {
          const p = prog(j, 24);
          const y = TOP + j * ROW + 40;
          const active = stage === j;
          const mid = (LANE_X[0] + LANE_X[1]) / 2;
          if (e.kind === 'link') {
            const wave = Array.from({ length: 41 }, (_, k) => {
              const x = LANE_X[0] + 40 + ((LANE_X[1] - LANE_X[0] - 80) * k) / 40;
              return `${k === 0 ? 'M' : 'L'} ${x} ${y + Math.sin(k * 0.9) * 9}`;
            }).join(' ');
            return (
              <g key={j} opacity={p}>
                <path d={wave} fill="none" stroke={K.imag} strokeWidth={active ? 7 : 5} strokeLinecap="round" strokeDasharray={1400} strokeDashoffset={1400 * (1 - clamp01(p))} />
                <circle cx={LANE_X[0]} cy={y} r={13} fill={K.imag} />
                <circle cx={LANE_X[1]} cy={y} r={13} fill={K.imag} />
                <rect x={mid - 210} y={y - 62} width={420} height={42} rx={10} fill="rgba(8,10,30,0.6)" />
                <text x={mid} y={y - 32} fill={K.imag} fontSize={28} fontWeight={800} textAnchor="middle">{e.label}</text>
              </g>
            );
          }
          if (e.kind === 'send') {
            const from = e.lane ?? 0;
            const to = 1 - from;
            const x0 = LANE_X[from] + (from === 0 ? 30 : -30);
            const x1 = LANE_X[to] + (to === 0 ? 30 : -30);
            const xe = x0 + (x1 - x0) * p;
            const dir = Math.sign(x1 - x0);
            return (
              <g key={j}>
                <line x1={x0} y1={y} x2={xe - dir * 22} y2={y} stroke={K.accent} strokeWidth={6} strokeDasharray="16 10" strokeLinecap="round" />
                <polygon points={`${xe},${y} ${xe - dir * 30},${y - 15} ${xe - dir * 30},${y + 15}`} fill={K.accent} opacity={p > 0.05 ? 1 : 0} />
                <text x={mid} y={y - 18} fill={K.accent} fontSize={28} fontWeight={800} textAnchor="middle" opacity={p}>{e.label}</text>
                {e.detail && box(LANE_X[to], y + 56, e.detail, COLORS[to], clamp01((p - 0.6) / 0.4), active)}
              </g>
            );
          }
          const lane = e.lane ?? 0;
          return <g key={j}>{box(LANE_X[lane], y, e.label, COLORS[lane], p, active)}</g>;
        })}
      </svg>
    </MotionShell>
  );
};
