import React from 'react';
import { Arrow, Card, MC, TYPE_MC, T, cueAt, fitSize, lerp, prog } from './kit';
import type { StageProps } from './stages';

/**
 * B2: Sample Space, Event Operations, Conditional Probability & Expectation/Variance.
 */
export const ProbabilityToolkitStage: React.FC<StageProps> = ({ t, w, h, scene, spec }) => {
  const variant = String(spec.variant ?? 'sample_space');
  const p0 = prog(t, t.start, 18);
  const p1 = prog(t, cueAt(t, 1), 22);
  const p2 = prog(t, cueAt(t, 2), 22);
  const p3 = prog(t, cueAt(t, 3), 22);

  if (variant === 'expectation') {
    const outcomes = [
      { x: '-1', p: 0.25, label: '|1⟩', col: MC.violet },
      { x: '0', p: 0.2, label: '|0⟩', col: MC.blue },
      { x: '+1', p: 0.55, label: '|+⟩', col: MC.cyan },
    ];
    const base = 540;
    const maxH = 260;
    const startX = 180;
    const gap = Math.min(260, (w - 360) / 2);

    return (
      <g>
        <T x={w / 2} y={88} size={fitSize(scene.heading ?? 'Expectation Value & Variance', 40, w - 120, false, 700)} weight={700} color={MC.cyan} anchor="middle" opacity={p0}>
          {scene.heading ?? 'Expectation Value & Variance'}
        </T>
        <T x={w / 2} y={132} size={24} color={MC.muted} anchor="middle" opacity={p0}>
          E[X] = Σ x · P(X = x)   |   Var(X) = E[(X − E[X])²]
        </T>

        <line x1={90} y1={base} x2={w - 90} y2={base} stroke={MC.axis} strokeWidth={2.5} opacity={p0} />

        {outcomes.map((o, i) => {
          const cx = startX + i * gap;
          const bh = o.p * maxH * p1;
          return (
            <g key={o.x} opacity={p1}>
              <rect x={cx - 48} y={base - bh} width={96} height={bh} rx={10} fill={o.col} opacity={0.85} />
              <T x={cx} y={base - bh - 16} size={26} math weight={700} color={o.col} anchor="middle">
                {String(o.p)}
              </T>
              <T x={cx} y={base + 38} size={26} math color={MC.text} anchor="middle">
                {`x = ${o.x}`}
              </T>
            </g>
          );
        })}

        {/* Center-of-mass fulcrum E[X] = +0.30 */}
        <g opacity={p2}>
          <polygon
            points={`${startX + 1.3 * gap},${base + 6} ${startX + 1.3 * gap - 18},${base + 42} ${startX + 1.3 * gap + 18},${base + 42}`}
            fill={MC.amber}
          />
          <T x={startX + 1.3 * gap} y={base + 78} size={24} math weight={700} color={MC.amber} anchor="middle">
            E[X] = +0.30 (Balance Point)
          </T>
        </g>

        {/* Variance / Spread card */}
        <g opacity={p3}>
          <Card x={32} y={670} w={w - 64} h={140} color={MC.green} fill={0.08} edge={1.4} r={16} />
          <T x={w / 2} y={722} size={fitSize('Var(X) = Σ (x − μ)² P(x)  measures spread around E[X]', 25, w - 100, true, 700)} math weight={700} color={MC.green} anchor="middle">
            Var(X) = Σ (x − μ)² P(x)  measures spread around E[X]
          </T>
          <T x={w / 2} y={768} size={fitSize('Standard error shrinks as 1 / √N when you take N measurement shots', 21, w - 100)} color={MC.muted} anchor="middle">
            Standard error shrinks as 1 / √N when you take N measurement shots
          </T>
        </g>
      </g>
    );
  }

  // Default: Sample space & Conditional Probability Venn diagram
  const boxX = 110;
  const boxY = 170;
  const boxW = w - 220;
  const boxH = 420;
  const cxA = w * 0.42;
  const cxB = w * 0.58;
  const cy = boxY + boxH / 2;
  const r = 135;

  return (
    <g>
      <T x={w / 2} y={88} size={fitSize(scene.heading ?? 'Sample Space & Conditional Probability', 40, w - 120, false, 700)} weight={700} color={MC.cyan} anchor="middle" opacity={p0}>
        {scene.heading ?? 'Sample Space & Conditional Probability'}
      </T>
      <T x={w / 2} y={132} size={24} color={MC.muted} anchor="middle" opacity={p0}>
        Ω = all possible measurement outcomes   |   Σ P(ω) = 1
      </T>

      <g opacity={p0}>
        <Card x={boxX} y={boxY} w={boxW} h={boxH} color={MC.blue} fill={0.06} edge={1.5} r={20} />
        <T x={boxX + 26} y={boxY + 40} size={28} math weight={700} color={MC.muted}>
          Ω (Sample Space)
        </T>
      </g>

      <g opacity={p1}>
        <circle cx={cxA} cy={cy} r={r} fill={MC.cyan} fillOpacity={0.18} stroke={MC.cyan} strokeWidth={2.5} />
        <T x={cxA - 65} y={cy - 10} size={30} math weight={700} color={MC.cyan} anchor="middle">
          Event A
        </T>
      </g>

      <g opacity={p2}>
        <circle cx={cxB} cy={cy} r={r} fill={MC.violet} fillOpacity={0.18} stroke={MC.violet} strokeWidth={2.5} />
        <T x={cxB + 65} y={cy - 10} size={30} math weight={700} color={MC.violet} anchor="middle">
          Event B
        </T>
        <T x={(cxA + cxB) / 2} y={cy + 8} size={26} math weight={700} color={MC.amber} anchor="middle">
          A ∩ B
        </T>
      </g>

      <g opacity={p3}>
        <Card x={110} y={630} w={w - 220} h={180} color={MC.green} fill={0.08} edge={1.4} r={16} />
        <T x={w / 2} y={685} size={28} math weight={700} color={MC.text} anchor="middle">
          P(A | B) = P(A ∩ B) / P(B)
        </T>
        <T x={w / 2} y={735} size={24} math color={MC.cyan} anchor="middle">
          Independent iff P(A ∩ B) = P(A) · P(B)   (Product states factor!)
        </T>
        <T x={w / 2} y={778} size={21} color={MC.muted} anchor="middle">
          Entangled states violate independence — knowing qubit 1 updates qubit 2
        </T>
      </g>
    </g>
  );
};

/**
 * B3: Stern-Gerlach Experiment (1922) — Spin-1/2 quantization & sequential incompatible measurement.
 */
export const SternGerlachStage: React.FC<StageProps> = ({ t, w, h, scene }) => {
  const p0 = prog(t, t.start, 18);
  const p1 = prog(t, cueAt(t, 1), 24);
  const p2 = prog(t, cueAt(t, 2), 24);
  const p3 = prog(t, cueAt(t, 3), 24);

  const ovenX = 90;
  const magX = 330;
  const detX = w - 230;
  const midY = 390;

  return (
    <g>
      <T x={w / 2} y={88} size={fitSize(scene.heading ?? 'The Stern–Gerlach Experiment (1922)', 40, w - 120, false, 700)} weight={700} color={MC.cyan} anchor="middle" opacity={p0}>
        {scene.heading ?? 'The Stern–Gerlach Experiment (1922)'}
      </T>
      <T x={w / 2} y={132} size={24} color={MC.muted} anchor="middle" opacity={p0}>
        Inhomogeneous magnetic field splits a silver-atom beam into two discrete spin outcomes
      </T>

      {/* Oven */}
      <g opacity={p0}>
        <Card x={ovenX} y={midY - 55} w={130} h={110} color={MC.amber} fill={0.14} edge={1.6} r={14} />
        <T x={ovenX + 65} y={midY + 6} size={24} weight={700} color={MC.amber} anchor="middle">
          Ag Oven
        </T>
      </g>

      {/* Incoming beam */}
      <g opacity={p1}>
        <Arrow x1={ovenX + 135} y1={midY} x2={magX - 10} y2={midY} color={MC.text} width={4} />
        <T x={(ovenX + 135 + magX) / 2} y={midY - 24} size={20} color={MC.muted} anchor="middle">
          unpolarized spin
        </T>
      </g>

      {/* Magnet N / S */}
      <g opacity={p1}>
        <Card x={magX} y={midY - 120} w={170} h={80} color={MC.pink} fill={0.15} edge={1.5} r={12} />
        <T x={magX + 85} y={midY - 72} size={28} weight={700} color={MC.pink} anchor="middle">
          N (sharp)
        </T>
        <Card x={magX} y={midY + 40} w={170} h={80} color={MC.blue} fill={0.15} edge={1.5} r={12} />
        <T x={magX + 85} y={midY + 88} size={28} weight={700} color={MC.blue} anchor="middle">
          S (flat)
        </T>
        <T x={magX + 85} y={midY + 155} size={20} color={MC.muted} anchor="middle">
          SG-Z Magnet
        </T>
      </g>

      {/* Split beams */}
      <g opacity={p2}>
        <path
          d={`M ${magX + 170} ${midY} Q ${magX + 270} ${midY - 20} ${detX - 16} ${midY - 125}`}
          fill="none"
          stroke={MC.cyan}
          strokeWidth={4}
          strokeDasharray="400"
          strokeDashoffset={400 * (1 - p2)}
        />
        <path
          d={`M ${magX + 170} ${midY} Q ${magX + 270} ${midY + 20} ${detX - 16} ${midY + 125}`}
          fill="none"
          stroke={MC.violet}
          strokeWidth={4}
          strokeDasharray="400"
          strokeDashoffset={400 * (1 - p2)}
        />
      </g>

      {/* Detector spots */}
      <g opacity={p2}>
        <Card x={detX} y={midY - 175} w={170} h={90} color={MC.cyan} fill={0.14} edge={1.5} r={14} />
        <T x={detX + 85} y={midY - 132} size={26} math weight={700} color={MC.cyan} anchor="middle">
          |+z⟩ (↑)
        </T>
        <T x={detX + 85} y={midY - 102} size={19} color={MC.muted} anchor="middle">
          50% hits
        </T>

        <Card x={detX} y={midY + 85} w={170} h={90} color={MC.violet} fill={0.14} edge={1.5} r={14} />
        <T x={detX + 85} y={midY + 128} size={26} math weight={700} color={MC.violet} anchor="middle">
          |−z⟩ (↓)
        </T>
        <T x={detX + 85} y={midY + 158} size={19} color={MC.muted} anchor="middle">
          50% hits
        </T>
      </g>

      {/* Takeaway */}
      <g opacity={p3}>
        <Card x={90} y={650} w={w - 180} h={160} color={MC.green} fill={0.08} edge={1.4} r={16} />
        <T x={w / 2} y={705} size={25} weight={700} color={MC.green} anchor="middle">
          Two Discrete Spots — Never a Continuous Smear
        </T>
        <T x={w / 2} y={752} size={22} color={MC.text} anchor="middle">
          Measuring SG-X after SG-Z erases the Z-memory: [X, Z] ≠ 0 (Incompatible Observables)
        </T>
      </g>
    </g>
  );
};

/**
 * B3: Photon Polarization Bases (+ vs x) & BB84 Eavesdropper Disturbance.
 */
export const PhotonPolarizationStage: React.FC<StageProps> = ({ t, w, scene }) => {
  const p0 = prog(t, t.start, 18);
  const p1 = prog(t, cueAt(t, 1), 22);
  const p2 = prog(t, cueAt(t, 2), 22);

  const c1x = w * 0.28;
  const c2x = w * 0.72;
  const cy = 360;

  return (
    <g>
      <T x={w / 2} y={88} size={fitSize(scene.heading ?? 'Two Polarization Bases for Photons', 40, w - 120, false, 700)} weight={700} color={MC.cyan} anchor="middle" opacity={p0}>
        {scene.heading ?? 'Two Polarization Bases for Photons'}
      </T>
      <T x={w / 2} y={132} size={24} color={MC.muted} anchor="middle" opacity={p0}>
        Rectilinear (+) vs Diagonal (×) — Malus&apos;s Law: P = cos²(Δθ)
      </T>

      {/* Basis + */}
      <g opacity={p1}>
        <Card x={80} y={190} w={w / 2 - 110} h={350} color={MC.cyan} fill={0.08} edge={1.5} r={18} />
        <T x={c1x} y={235} size={26} weight={700} color={MC.cyan} anchor="middle">
          Rectilinear Basis (+)
        </T>
        <Arrow x1={c1x - 85} y1={cy} x2={c1x + 85} y2={cy} color={MC.cyan} width={4} />
        <Arrow x1={c1x} y1={cy + 85} x2={c1x} y2={cy - 85} color={MC.violet} width={4} />
        <T x={c1x + 100} y={cy + 8} size={24} math color={MC.cyan}>
          |H⟩ (0°)
        </T>
        <T x={c1x} y={cy - 100} size={24} math color={MC.violet} anchor="middle">
          |V⟩ (90°)
        </T>
        <T x={c1x} y={505} size={20} color={MC.muted} anchor="middle">
          0° and 90° are orthogonal
        </T>
      </g>

      {/* Basis x */}
      <g opacity={p2}>
        <Card x={w / 2 + 30} y={190} w={w / 2 - 110} h={350} color={MC.green} fill={0.08} edge={1.5} r={18} />
        <T x={c2x} y={235} size={26} weight={700} color={MC.green} anchor="middle">
          Diagonal Basis (×)
        </T>
        <Arrow x1={c2x - 65} y1={cy + 65} x2={c2x + 65} y2={cy - 65} color={MC.green} width={4} />
        <Arrow x1={c2x - 65} y1={cy - 65} x2={c2x + 65} y2={cy + 65} color={MC.amber} width={4} />
        <T x={c2x + 85} y={cy - 72} size={24} math color={MC.green} anchor="middle">
          |+45°⟩
        </T>
        <T x={c2x + 85} y={cy + 85} size={24} math color={MC.amber} anchor="middle">
          |−45°⟩
        </T>
        <T x={c2x} y={505} size={20} color={MC.muted} anchor="middle">
          cos²(45°) = 50% cross-basis chance
        </T>
      </g>

      <g opacity={p2}>
        <Card x={80} y={585} w={w - 160} h={210} color={MC.amber} fill={0.08} edge={1.4} r={16} />
        <T x={w / 2} y={642} size={26} weight={700} color={MC.amber} anchor="middle">
          Why Quantum Key Distribution (BB84) Catches Eavesdroppers
        </T>
        <T x={w / 2} y={692} size={22} color={MC.text} anchor="middle">
          An eavesdropper guessing the wrong basis (+ vs ×) randomizes the photon with 50% probability,
        </T>
        <T x={w / 2} y={732} size={22} color={MC.green} anchor="middle">
          creating a ~25% bit-error signature that Alice and Bob immediately detect.
        </T>
      </g>
    </g>
  );
};

/**
 * B9: Adiabatic Evolution, Spectral Gap Δ(s), Ising Energies & Quantum Interference.
 */
export const AdiabaticGapStage: React.FC<StageProps> = ({ t, w, scene, spec }) => {
  const variant = String(spec.variant ?? 'adiabatic');
  const p0 = prog(t, t.start, 18);
  const p1 = prog(t, cueAt(t, 1), 24);
  const p2 = prog(t, cueAt(t, 2), 24);

  if (variant === 'interference') {
    return (
      <g>
        <T x={w / 2} y={88} size={fitSize(scene.heading ?? 'An Algorithm Is an Interference Experiment', 38, w - 120, false, 700)} weight={700} color={MC.cyan} anchor="middle" opacity={p0}>
          {scene.heading ?? 'An Algorithm Is an Interference Experiment'}
        </T>
        <T x={w / 2} y={132} size={24} color={MC.muted} anchor="middle" opacity={p0}>
          Parallelism creates all paths; interference cancels wrong answers and boosts the right one
        </T>

        <g opacity={p1}>
          <Card x={70} y={200} w={w - 140} h={240} color={MC.pink} fill={0.08} edge={1.5} r={16} />
          <T x={105} y={252} size={26} weight={700} color={MC.pink}>
            Wrong Answer Paths → Destructive Interference
          </T>
          <T x={105} y={310} size={28} math color={MC.cyan}>
            Path 1:  +0.50
          </T>
          <T x={365} y={310} size={28} math color={MC.pink}>
            Path 2:  −0.50
          </T>
          <Arrow x1={610} y1={300} x2={710} y2={300} color={MC.amber} width={4} />
          <T x={w - 105} y={310} size={28} math weight={700} color={MC.muted} anchor="end">
            Sum = 0.00 (Cancelled!)
          </T>
          <T x={105} y={390} size={22} color={MC.muted}>
            Opposite phases cancel out before measurement
          </T>
        </g>

        <g opacity={p2}>
          <Card x={70} y={480} w={w - 140} h={240} color={MC.green} fill={0.1} edge={1.6} r={16} />
          <T x={105} y={532} size={26} weight={700} color={MC.green}>
            Target Answer Paths → Constructive Interference
          </T>
          <T x={105} y={590} size={28} math color={MC.cyan}>
            Path 1:  +0.50
          </T>
          <T x={365} y={590} size={28} math color={MC.green}>
            Path 2:  +0.50
          </T>
          <Arrow x1={610} y1={580} x2={710} y2={580} color={MC.green} width={4} />
          <T x={w - 105} y={590} size={28} math weight={700} color={MC.green} anchor="end">
            Sum = +1.00 (Amplified!)
          </T>
          <T x={105} y={670} size={22} color={MC.text}>
            Probability |1.00|² = 100% — measurement reveals the global answer
          </T>
        </g>
      </g>
    );
  }

  // Adiabatic energy gap E0(s), E1(s)
  const gx = 90;
  const gy = 210;
  const gw = w - 150;
  const gh = 360;
  const gapX = gx + gw * 0.55;

  return (
    <g>
      <T x={w / 2} y={88} size={fitSize(scene.heading ?? 'Adiabatic Evolution & Spectral Energy Gap', 38, w - 80, false, 700)} weight={700} color={MC.cyan} anchor="middle" opacity={p0}>
        {scene.heading ?? 'Adiabatic Evolution & Spectral Energy Gap'}
      </T>
      <T x={w / 2} y={132} size={fitSize('H(s) = (1 − s) H₀ + s H_P     for  s = t / T ∈ [0, 1]', 23, w - 80, true)} math color={MC.muted} anchor="middle" opacity={p0}>
        H(s) = (1 − s) H₀ + s H_P     for  s = t / T ∈ [0, 1]
      </T>

      {/* Axes */}
      <g opacity={p0}>
        <line x1={gx} y1={gy + gh} x2={gx + gw} y2={gy + gh} stroke={MC.axis} strokeWidth={2.5} />
        <line x1={gx} y1={gy} x2={gx} y2={gy + gh} stroke={MC.axis} strokeWidth={2.5} />
        <T x={gx + gw} y={gy + gh + 38} size={21} math color={MC.muted} anchor="end">
          s = 1 (H_P)
        </T>
        <T x={gx} y={gy + gh + 38} size={21} math color={MC.muted}>
          s = 0 (H₀)
        </T>
        <T x={gx - 12} y={gy + 20} size={21} math color={MC.muted} anchor="end">
          Energy
        </T>
      </g>

      {/* E1 excited state curve */}
      <path
        d={`M ${gx} ${gy + 90} Q ${gapX} ${gy + 210} ${gx + gw} ${gy + 70}`}
        fill="none"
        stroke={MC.violet}
        strokeWidth={4.5}
        opacity={p1}
      />
      <T x={gx + gw - 10} y={gy + 52} size={24} math weight={700} color={MC.violet} anchor="end" opacity={p1}>
        E₁(s) First Excited State
      </T>

      {/* E0 ground state curve */}
      <path
        d={`M ${gx} ${gy + 290} Q ${gapX} ${gy + 255} ${gx + gw} ${gy + 310}`}
        fill="none"
        stroke={MC.cyan}
        strokeWidth={4.5}
        opacity={p1}
      />
      <T x={gx + gw - 10} y={gy + 345} size={24} math weight={700} color={MC.cyan} anchor="end" opacity={p1}>
        E₀(s) Ground State (Answer!)
      </T>

      {/* Minimum gap Δ_min */}
      <g opacity={p2}>
        <line x1={gapX} y1={gy + 158} x2={gapX} y2={gy + 265} stroke={MC.amber} strokeWidth={3.5} strokeDasharray="6 6" />
        <circle cx={gapX} cy={gy + 158} r={6} fill={MC.amber} />
        <circle cx={gapX} cy={gy + 265} r={6} fill={MC.amber} />
        <T x={gapX + 18} y={gy + 218} size={26} math weight={700} color={MC.amber}>
          Δ_min = min(E₁ − E₀)
        </T>

        <Card x={32} y={665} w={w - 64} h={135} color={MC.green} fill={0.08} edge={1.4} r={16} />
        <T x={w / 2} y={718} size={fitSize('Adiabatic Condition:  Run Time  T ≫ ℏ / Δ_min²', 25, w - 100, true, 700)} math weight={700} color={MC.green} anchor="middle">
          Adiabatic Condition:  Run Time  T ≫ ℏ / Δ_min²
        </T>
        <T x={w / 2} y={762} size={fitSize('Move slowly where Δ(s) is narrow so the system stays in the ground state E₀(s)', 20, w - 100)} color={MC.muted} anchor="middle">
          Move slowly where Δ(s) is narrow so the system stays in the ground state E₀(s)
        </T>
      </g>
    </g>
  );
};
