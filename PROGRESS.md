# Quantum Course — Production Progress

_Auto-generated 2026-11-12T06:26:43.230Z from pipeline state. Do not edit; rebuild with `npx tsx src/lectures-cli.ts --progress`._

## Summary

- **Published:** 1 / 101 classes (15.4 min of video)
- **In flight:** 0 scripting · 0 queued · 0 rendering
- **Attention:** 10 needs review · 3 failed
- **Render queue:** pending 0 · processing 0 · completed 2 · failed 4
- **Next up:** B1_01 — Complex Numbers: The Basics (failed: FFmpeg execution failed: ffmpeg exited with code 3221225794)

## Resume

```powershell
$env:JUDGE_CONCURRENCY = "1"
npm run lectures:master -- --daemon --workers=1   # continues from the last saved step
```
Safe to stop at any time (Ctrl+C). Accepted segments, plans, voice clips and finished renders are reused.

## Modules

| Module | Done | Status |
| --- | ---: | --- |
| B1 Mathematical Foundations | 1/4 | ❌ ✅ · · |
| B2 Probability & Statistics for Quantum Computing | 0/2 | ❌ ❌ |
| B3 Basics of Quantum Physics | 0/3 | ⚠️ ⚠️ ⚠️ |
| B4 Qubits & Superposition | 0/4 | ⚠️ ⚠️ ⚠️ ⚠️ |
| B5 Computing Toolkit: Logic, Optimization & Python | 0/3 | ⚠️ ⚠️ ⚠️ |
| B6 Single-Qubit Gates & Measurements | 0/3 | · · · |
| B7 Two-Qubit States & Entanglement | 0/3 | · · · |
| B8 Two-Qubit Gates, Observables & Multi-Qubit States | 0/3 | · · · |
| B9 Universal Gates & the Quantum Circuit Model | 0/3 | · · · |
| B10 Quantum Programming with Qiskit & Cloud Platforms | 0/3 | · · · |
| B11 Quantum Protocols | 0/3 | · · · |
| B12 First Quantum Algorithms & the Quantum Landscape | 0/4 | · · · · |
| I1 Quantum Algorithms & Transform Architectures | 0/2 | · · |
| I2 Quantum Factoring: Shor's Algorithm | 0/3 | · · · |
| I3 Quantum Search: Grover's Algorithm | 0/3 | · · · |
| I4 Advanced Qiskit: Primitives & Transpilation | 0/3 | · · · |
| I5 NISQ Devices & Noise Models | 0/3 | · · · |
| I6 Quantum Error Mitigation | 0/3 | · · · |
| I7 Variational Algorithms & VQE | 0/3 | · · · |
| I8 VQE in Practice | 0/3 | · · · |
| I9 Quantum Optimization: QAOA | 0/3 | · · · |
| I10 Quantum Machine Learning | 0/3 | · · · |
| I11 Multi-Framework Development | 0/3 | · · · |
| I12 Quantum Communication & Key Distribution | 0/3 | · · · |
| A1 Advanced Quantum Information Theory | 0/3 | · · · |
| A2 Quantum Error Correction & Fault Tolerance | 0/1 | · |
| A3 Advanced Quantum Algorithms | 0/3 | · · · |
| A4 Quantum Compilation & Resource Estimation | 0/3 | · · · |
| A5 Quantum Simulation for Materials | 0/3 | · · · |
| A6 Advanced Quantum AI | 0/3 | · · · |
| A7 Post-Quantum Cryptography (PQC) | 0/3 | · · · |
| A8 Hardware: Superconducting Qubits | 0/3 | · · · |
| A9 Trapped Ions, Silicon & Photonics | 0/3 | · · · |
| A10 Enterprise Quantum Applications | 0/3 | · · · |

Legend: ✅ published · 🎬 rendering · 📦 queued · ✍️ scripting · ⚠️ needs review · ❌ failed · · not started

## Classes in progress or done

| Class | Title | Status | Detail |
| --- | --- | --- | --- |
| B1_01 | Complex Numbers: The Basics | ❌ failed | FFmpeg execution failed: ffmpeg exited with code 3221225794 |
| B1_02 | Vectors, Inner Products & Orthogonality | ✅ published | q 99.1, 15.4 min, video 86 |
| B2_01 | Probability, Expectation & Variance | ❌ failed | Remotion render failed: Failed to launch the browser process!
Troubleshooting: h |
| B2_02 | Bayes' Theorem, Sampling & Shots | ❌ failed | Remotion render failed: Failed to launch the browser process!
Troubleshooting: h |
| B3_01 | From Classical Physics to Wave–Particle Duality | ⚠️ needs review | seg_01 not accepted (quality 76.3); seg_02 not accepted (quality 83.3) |
| B3_02 | The Postulates & the Schrödinger Equation | ⚠️ needs review | seg_01 not accepted (quality 73.2); seg_03 not accepted (quality 84.6) |
| B3_03 | Measurement, Uncertainty & Two-Level Systems | ⚠️ needs review | seg_01 not accepted (quality 77.7); seg_05 not accepted (quality 85) |
| B4_01 | Classical Bits vs Qubits | ⚠️ needs review | seg_01 not accepted (quality 70.6); seg_02 not accepted (quality 76) |
| B4_02 | Dirac Notation, Superposition & Measurement Bases | ⚠️ needs review | seg_01 not accepted (quality 83.5); seg_03 not accepted (quality 77.8) |
| B4_03 | Global vs Relative Phase & the Bloch Sphere | ⚠️ needs review | seg_01 not accepted (quality 81.5); seg_03 not accepted (quality 64.3) |
| B4_04 | Measurement & the Born Rule | ⚠️ needs review | seg_01 not accepted (quality 75.6); seg_03 not accepted (quality 85) |
| B5_01 | Boolean Logic & Reversible Computing | ⚠️ needs review | seg_01 not accepted (quality 78.4); seg_03 not accepted (quality 83.6) |
| B5_02 | Calculus, Gradients & Optimization | ⚠️ needs review | seg_01 not accepted (quality 65.2); seg_02 not accepted (quality 84.1) |
| B5_03 | Algorithms, Complexity & Python Tools | ⚠️ needs review | seg_01 not accepted (quality 79.6); seg_04 not accepted (quality 78.2) |

## Held for review

- **B3_01** (quality 80.6, confidence 0.82): seg_01 not accepted (quality 76.3); seg_02 not accepted (quality 83.3); seg_03 not accepted (quality 83.4) — `lectures_workspace/review/B3_01.json`
- **B3_02** (quality 81.7, confidence 0.82): seg_01 not accepted (quality 73.2); seg_03 not accepted (quality 84.6); seg_04 not accepted (quality 82.3) — `lectures_workspace/review/B3_02.json`
- **B3_03** (quality 77.7, confidence 0.81): seg_01 not accepted (quality 77.7); seg_05 not accepted (quality 85); seg_06 not accepted (quality 83.2) — `lectures_workspace/review/B3_03.json`
- **B4_01** (quality 73.3, confidence 0.87): seg_01 not accepted (quality 70.6); seg_02 not accepted (quality 76); seg_04 not accepted (quality 74.1) — `lectures_workspace/review/B4_01.json`
- **B4_02** (quality 82.8, confidence 0.84): seg_01 not accepted (quality 83.5); seg_03 not accepted (quality 77.8); seg_07 not accepted (quality 77) — `lectures_workspace/review/B4_02.json`
- **B4_03** (quality 78.6, confidence 0.83): seg_01 not accepted (quality 81.5); seg_03 not accepted (quality 64.3); seg_04 not accepted (quality 80.8) — `lectures_workspace/review/B4_03.json`
- **B4_04** (quality 81.1, confidence 0.85): seg_01 not accepted (quality 75.6); seg_03 not accepted (quality 85); seg_05 not accepted (quality 81.8) — `lectures_workspace/review/B4_04.json`
- **B5_01** (quality 82.6, confidence 0.83): seg_01 not accepted (quality 78.4); seg_03 not accepted (quality 83.6); seg_04 not accepted (quality 70.8) — `lectures_workspace/review/B5_01.json`
- **B5_02** (quality 82.5, confidence 0.84): seg_01 not accepted (quality 65.2); seg_02 not accepted (quality 84.1); seg_06 not accepted (quality 78) — `lectures_workspace/review/B5_02.json`
- **B5_03** (quality 81.9, confidence 0.83): seg_01 not accepted (quality 79.6); seg_04 not accepted (quality 78.2); seg_07 not accepted (quality 74) — `lectures_workspace/review/B5_03.json`

## Where things live

- Course plan: `lectures_workspace/course/curriculum.json`
- Per class: `lectures_workspace/checkpoints/<class>/` (`lesson_plan.json`, `segments/`, `loop_trace.json`, `state.json`)
- Render jobs: `lectures_workspace/jobs/{pending,processing,completed,failed}/`
- Videos: `output/<class>_master_lecture.mp4`; catalog: `lectures_workspace/library/library.json` + `INDEX.md`
