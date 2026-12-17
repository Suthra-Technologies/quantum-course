**Verdict:** the mapping is mostly sound, but fix the items below before Gemini writes any code. I checked it against `course_content/PROGRESSION.md` and `progression.json`. Those two files only list B6–B12 at module level, so I couldn't check the class titles for B6–B12 one by one.

## 1. Core projects B1–B12: mostly accurate, no prerequisites invented
- There are 38 classes in total (4+2+3+4+3+3+3+3+3+3+3+4), which matches.
- The prerequisites are cumulative ("everything before this module"). That's more than each project needs, but nothing is made up.
- **The project order breaks the course's own rules.** Python is first taught in B5_03, and B1–B3 must not use code or circuits. Yet the B1–B4 projects and their mini-exercises (`np.kron`, `U†U` check, Born sampling) are all Python. Pick one fix:
  - unlock the B01–B04 packages only after B5_03, as "revisit" projects, or
  - make B1–B4 pen-and-paper exercises and keep the code for later.
- **The class anchors don't match `progression.json`:**
  - Bell states are first taught in **B7_01** (the mapping files them under B7_02).
  - CHSH and no-cloning are taught in **B7_02**, but the mapping and CAP01 both say no-cloning is in B7_03.
  - GHZ/W states are in **B8_01**, not B8_02.
  - Universality is first taught in **B6_02**, not only B9_01.
- **B12_04 (Quantum Landscape) has no mini-exercise.**
- **B3_03 Malus's law (`cos²θ`) must be checked against the slides.** The grounding rule says no fact may appear unless the slides contain it.

## 2. Capstones: gated, but two "missing topic" claims are wrong
- **CAP01 (BB84):** QKD and catching eavesdroppers are already taught in **B3_03**, so the bridge only needs to cover sifting and QBER. Keep two numbers apart: an intercept-resend attacker causes **25% QBER** on the sifted key, while the security threshold is **about 11%**. Don't merge them into one "threshold". The project also needs a clear statement that error correction and privacy amplification aren't implemented.
- **CAP02 (Grover):** the gate is correct, and the phase oracle relies on B8_03 phase kickback, which comes before it. The bridge should:
  - require N ≥ 4, because with N = 2 Grover only reaches 50%, no better than guessing;
  - give the iteration count as `≈ π/4·√(N/M)` for M marked items;
  - show that running too many iterations makes the success rate drop again.
- **CAP03 (noise):** the claim "density matrices not in B1–B11" is **inaccurate**. B4_03 teaches mixed states, B4_02 teaches outer products and projectors, and B10_02 introduces noise models. The bridge should build on those lessons. Two more points:
  - Fix one meaning for the depolarizing parameter p: `ρ → (1−p)ρ + p·I/2` and the `4p/3` version are different, and mixing them gives wrong fidelity numbers.
  - Use the fidelity formula `F = ⟨ψ|ρ|ψ⟩` for a pure target state.
- **CAP04 (studio):** it doesn't really need a bridge lesson. Allow Qiskit only after B10, and keep Streamlit optional.
- **CAP05 (QAOA):** the gate is correct. "B5_02" is redundant because it's already inside B1–B9; listing B8_02 (`Z⊗Z`) instead would help. The bridge needs:
  - how to turn a diagonal Hamiltonian into a gate (`e^{-iγZZ}` = CNOT–Rz–CNOT);
  - the cost function `C = Σ(1 − ZᵢZⱼ)/2`, maximised;
  - p = 1 only;
  - a check of the answer against brute force, with **no claim of quantum advantage** at this size.

## 3. Scientific and teaching risks to fix in the brief to Gemini
1. **B04 QRNG:** a NumPy simulation produces pseudo-random numbers. The project must say so plainly, and passing statistical tests doesn't prove randomness.
2. **B07 CHSH:** with a finite number of shots, S can come out slightly above 2√2. Explain this with the B2_02 standard error. Also make clear that a simulation only computes what quantum theory predicts. It does not show real nonlocality.
3. **B08 half-adder:** apply the Toffoli (carry) **before** the CNOTs change the inputs, or the carry comes out wrong. Test all 4 inputs.
4. **B09_03:** prevent the misconception that "parallelism tries all answers at once". The speed-up comes from interference.
5. **B10_03:** limit the OpenQASM 3 parser to a small, stated subset. Also fix how Qiskit orders bits (little-endian) consistently across B10–B12 histograms.
6. **B11 teleportation:** define which measured bit is m0 and which is m1. "X^m1 Z^m0" in a different order differs only by a global phase, but the labels must stay the same across lesson, code and tests.
7. **B12:**
   - Simon's algorithm needs to solve equations mod 2 (GF(2) elimination), which the course doesn't teach. Add a mini-bridge or use brute force for n ≤ 3, and handle the case s = 0.
   - Deutsch–Jozsa oracle generators must guarantee every function is either constant or balanced.
8. **Every package:** fix the random seeds in tests, compare results within a tolerance rather than exactly, and include at least one known-answer test per project. Only use numbers that are in the slides, so a reviewer can trace every fact.
