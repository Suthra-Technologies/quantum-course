# Quantum Nova — Curriculum-to-Project Mapping (Beginner Level, B1–B12)

> **Python Prerequisite Gate:** Python & NumPy are formally introduced in **`B5_03`**. Accordingly, **`B01`–`B04`** include pen-and-paper / visual in-class exercises during `B1`–`B4`, and their Python/NumPy coding labs unlock after **`B5_03`** as guided revisit projects.
> All 12 core projects and 5 optional capstones execute locally on CPU using **Python 3.12 + NumPy** (zero paid hardware required).

## 1. Twelve Core Module Projects & Class-Wise Integration

| Module | Real Classes in Curriculum | In-Class Mini-Exercises | Integrated Module Project | Prerequisites |
| :--- | :--- | :--- | :--- | :--- |
| **B1** | `B1_01` Complex Numbers, `B1_02` Vectors & Inner Products, `B1_03` Matrices & Unitary/Hermitian, `B1_04` Eigenvalues & Tensor Products | Pen-and-paper/visual during `B1`; Python coding lab unlocks after `B5_03` | **`B01_quantum_math_visualizer`** — Quantum Mathematics Visualizer | `B1` (coding lab after `B5_03`) |
| **B2** | `B2_01` Probability, Expectation & Variance, `B2_02` Bayes' Theorem, Sampling & Shots | Coin/die expectation & Bayes table during `B2`; Python simulator unlocks after `B5_03` | **`B02_probability_randomness_simulator`** — Probability & Randomness Simulator | `B1`–`B2` (coding lab after `B5_03`) |
| **B3** | `B3_01` Wave–Particle Duality, `B3_02` Postulates & Schrödinger Eq, `B3_03` Measurement, Uncertainty & Two-Level Systems | Z/X incompatibility & measurement disturbance during `B3`; Python lab unlocks after `B5_03` | **`B03_virtual_quantum_measurement_lab`** — Virtual Quantum Measurement Lab | `B1`–`B3` (coding lab after `B5_03`) |
| **B4** | `B4_01` Classical Bits vs Qubits, `B4_02` Dirac Notation & Bases, `B4_03` Global vs Relative Phase & Bloch Sphere, `B4_04` Measurement & Born Rule | Born-rule & Bloch vector checks during `B4`; Python QRNG unlocks after `B5_03` *(contrasts PRNG vs physical QRNG)* | **`B04_quantum_rng`** — Quantum Random Number Generator | `B1`–`B4` (coding lab after `B5_03`) |
| **B5** | `B5_01` Boolean Logic & Reversible Computing, `B5_02` Calculus, Gradients & Optimization, `B5_03` Algorithms, Complexity & Python Tools | `B5_01`: reversible XOR; `B5_02`: 1D gradient descent; `B5_03`: Python/NumPy scaling | **`B05_intelligent_optimization_playground`** — Intelligent Optimization Playground | `B1`–`B5` |
| **B6** | `B6_01` Pauli & Hadamard Gates, `B6_02` Phase & Rotation Gates (+ universality intro), `B6_03` General Single-Qubit Gate & Measuring in Other Bases | `X,Y,Z,H,Rx,Ry,Rz` Bloch trajectories & basis-rotated measurement | **`B06_quantum_gate_playground`** — Quantum Gate Playground | `B1`–`B6` |
| **B7** | `B7_01` Multi-Qubit States: Product vs Entangled (+ Bell states), `B7_02` Bell States, CHSH & No-Cloning, `B7_03` Partial Measurement | `ad − bc` separability, Bell correlations, CHSH finite-shot SE | **`B07_entanglement_bell_chsh_lab`** — Quantum Entanglement & Bell Test Lab | `B1`–`B7` |
| **B8** | `B8_01` CNOT, CZ, SWAP & GHZ/W States, `B8_02` Observables & Expectation Values, `B8_03` Toffoli Gates & Phase Kickback | CNOT/SWAP, `⟨Z⊗Z⟩`, Toffoli-before-CNOT reversible half-adder | **`B08_quantum_binary_calculator`** — Quantum Binary Calculator | `B1`–`B8` |
| **B9** | `B9_01` Circuit Model & Universal Gate Sets, `B9_02` Circuit Cost & Dynamic Circuits, `B9_03` Adiabatic, Parallelism & Interference | `HZH = X` cancellation, depth counting, interference amplification | **`B09_quantum_circuit_optimizer`** — Quantum Circuit Optimizer | `B1`–`B9` |
| **B10** | `B10_01` Building Circuits in Qiskit, `B10_02` Simulators & Cloud Hardware, `B10_03` OpenQASM & Interpreting Results | OpenQASM 3 subset parsing, little-endian histograms, shot-noise stats | **`B10_circuit_execution_results_analyzer`** — Quantum Circuit Execution & Results Analyzer | `B1`–`B10` |
| **B11** | `B11_01` Quantum Teleportation, `B11_02` Superdense Coding & Swapping, `B11_03` Protocol Simulation Lab | Bell measurement `(m0, m1)`, `Z^m0 X^m1` correction, fidelity `F = ⟨ψ\|ρ\|ψ⟩` | **`B11_quantum_teleportation_simulator`** — Quantum Teleportation Simulator | `B1`–`B11` |
| **B12** | `B12_01` Oracles & Deutsch, `B12_02` Deutsch–Jozsa & BV, `B12_03` Simon's Algorithm, `B12_04` Quantum Landscape (critique exercise) | DJ constant/balanced, BV hidden `s`, Simon GF(2) mod-2 elimination, `B12_04` landscape claim check | **`B12_quantum_hidden_code_detective`** — Quantum Hidden Code Detective | `B1`–`B12` |

## 2. Five Optional Capstone Tracks (With Bridge Notes/Lessons)

| Capstone ID | Title | Prerequisites | Bridge Scope & Guardrails |
| :--- | :--- | :--- | :--- |
| **`CAP01_bb84_qkd`** | Quantum Secure Communication Simulator (BB84) | `B1`–`B7` (`B3_03` & `B7_02`) | **Bridge:** basis sifting + QBER calculation; clearly separates **25% intercept-resend QBER** from **~11% security threshold**; states error correction & privacy amplification are omitted. |
| **`CAP02_grover_search`** | Quantum Search Demonstration (Grover's Algorithm) | `B1`–`B9`, `B8_03`, `B12_01` | **Bridge:** oracle phase-flip + diffuser `2\|s⟩⟨s\| − I`; requires `N ≥ 4`, uses `⌊(π/4)√(N/M)⌋`, and demonstrates over-rotation when exceeding optimal iterations. |
| **`CAP03_teleportation_noise_lab`** | Quantum Communication Lab (Bell + Teleportation + Noise) | `B1`–`B11` (`B4_02`, `B4_03`, `B10_02`) | **Bridge:** builds on `B4_02`/`B4_03`/`B10_02` using `ρ → (1−p)ρ + p·I/2` consistently and pure-target fidelity `F = ⟨ψ\|ρ\|ψ⟩`. |
| **`CAP04_mini_circuit_studio`** | Mini Quantum Circuit Studio (Pure Python CLI + Optional Streamlit/Qiskit) | `B1`–`B10` | Pure Python/NumPy CLI out-of-the-box; optional Streamlit/Qiskit UI wrapper documented for post-`B10` exploration. |
| **`CAP05_maxcut_qaoa`** | Small Max-Cut Optimization with QAOA (`p=1`) | `B1`–`B9`, `B5_02`, `B8_02` | **Bridge:** `C = Σ(1 − ZᵢZⱼ)/2` maximized, `e^{-iγ ZᵢZⱼ}` via CNOT–Rz–CNOT, `p = 1` compared against brute force, with **no claim of quantum advantage**. |
