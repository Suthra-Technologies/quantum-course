# Quantum Nova project review

**Overall score: about 65 / 100.** The science in what I reviewed is correct. The packaging is not yet good enough for unsupervised beginners.

I only read the files; I had no way to run Python or pytest here. The correctness findings below come from reading the code and working the math by hand, so please run the tests yourself to confirm them.

## 1. Guardrails from the earlier review

| Guardrail | Status | Evidence / caveat |
|---|---|---|
| **B04: note that NumPy uses a pseudo-random generator (PRNG)** | ✅ Done | Printed in `solution.py:18`, in the starter docstring, and in README steps 2 and 12 plus the debugging note. |
| **B08: Toffoli before CNOT** | ✅ Done and tested | `solution.py:18-19`. The test case `(1,1) → (0,1)` would catch the wrong order. |
| **B11: m0/m1 consistency** | ✅ Code correct, ⚠️ notation slip | The qubit order, measurement prefix and corrections all match: X if m1, then Z if m0, which is the operator `Z^m0 X^m1`. The mapping doc (line 20) writes the correction as `X^m1 Z^m0`, which is Bob's received state, not the fix. The two differ only by a global phase, so fidelity can't show the difference, but the doc should say `Z^m0 X^m1`. |
| **CAP01: 25% intercept QBER vs ~11% security threshold** | ✅ Done | Stated clearly in the README. The test checks `0.20 < QBER < 0.30`. |
| **CAP02: N ≥ 4 and over-rotation** | ✅ Mostly | There is a guard at `solution.py:5`, and the demo shows over-rotation (N=8: P ≈ 0.78, 0.95, 0.33, 0.01). However, `k_opt = ⌊(π/4)√(N/M)⌋` appears only in the README, not in the code, and only M = 1 is supported. |
| **CAP03: depolarizing formula** | ✅ Formula correct | `(1−p)ρ + p·I/2` gives F = 1 − p/2, and the tests match. |
| **CAP05: no quantum-advantage claim** | ✅ In the README only | `solution.py` doesn't print the disclaimer. |

All seven guardrails are present. Each item below except the fourth is a mismatch between what the docs promise and what the code does, not a physics error.

## 2. Scientific gaps still open

1. **CAP03 has no Bell pair and no teleportation.** It is titled "Bell + Teleportation + Noise" but contains only a single-qubit depolarizing channel. This is the biggest gap. Suggested fix: reuse B11's `teleport_branch`, add depolarizing noise to the shared Bell pair, and plot average fidelity against p (there is a known reference value of 2/3 to compare against).
2. **CAP05 doesn't match its own mapping.** The mapping promises the cost gate built as CNOT–Rz–CNOT, but `solution.py:24` applies `e^{-iγC}` directly as a diagonal. That is equivalent up to a global phase and a rescaled, sign-flipped γ, but it never says so, and the README writes `e^{-iγZZ}`. Also, on a triangle p=1 can reach E[C] ≈ 2, which equals the brute-force maximum. Students should be told this is a trivially small graph, not evidence of advantage.
3. **B12's Simon solver is brute force,** not the "GF(2) mod-2 elimination" the mapping claims (`solution.py:27-33`). It also never simulates Simon's circuit (the y-values are hard-coded), and the B12_04 "landscape critique" exercise has no artifact.
4. **CAP01's raw bits are wrong in one case.** When Eve guesses the right basis but Bob's basis differs, Bob's bit should be random, but the code leaves it equal to Alice's bit (`solution.py:13-18`). Sifting removes these positions, so QBER is unaffected, but a student looking at the raw bits would learn the wrong physics.
5. **CAP03 never explains its p.** This p is not the "error probability" in the Pauli-channel convention (that would be 3p/4), and students will meet both conventions.
6. **CAP03's README cites `B4_03` for mixed states,** but the mapping says B4_03 teaches global/relative phase and the Bloch sphere.

## 3. Packaging and pedagogy gaps

- **Every `test_project.py` imports from `solution`, not from the student's code.** A student who runs `pytest` as told gets a pass no matter what they wrote, and B04's README awards 25 points for "pytest pass rate". This is the most important fix. I didn't check for a conftest or environment variable that swaps the import. If there isn't one, add something like `PROJECT_MODULE=starter`.
- **The capstone READMEs are 10 lines each:** no learning steps, no expected output, no challenge, no debugging task. B04's README follows the 12-step format, but even it has problems:
  - Step 4 says to run `solution.py`, while step 6 says to work without looking at it.
  - Step 7 says to run `python starter.py`, but the starter has no main block, so nothing happens.
  - Step 10's challenge uses a 3·SE limit (about 0.034), but the test allows 0.05.
  - The "Debugging Exercise" contains no bug to fix.
- **There are no visuals at all:** no matplotlib plots (Grover probability vs iterations, QBER with and without Eve, fidelity vs p, the QAOA landscape). The project videos aren't rendered yet either.
- **Small code issues:** an unused `numpy` import in B08, no docstrings in the solutions, and no input checks (target index in CAP02, p ∈ [0,1] in CAP03, the promise that DJ inputs are constant or balanced in B12).
- **Thin tests:** B11 tests only one input state, B08 is a classical bit-flip simulation with no superposition input, and CAP05's limit (E > 1.75) is loose.

## 4. Score

| Criterion | Weight | Score | Weighted |
|---|---|---|---|
| Scientific accuracy | 25% | 82 | 20.5 |
| Beginner accessibility | 20% | 62 | 12.4 |
| Hands-on | 20% | 60 | 12.0 |
| Code correctness and reproducibility | 15% | 80 | 12.0 |
| Visual teaching (videos pending) | 10% | 30 | 3.0 |
| Independent challenge | 10% | 45 | 4.5 |
| **Total** | | | **≈ 64 / 100** |

**Verdict:** The scientific guardrails were implemented faithfully, and the core physics is correct and deterministic with seeds. Five fixes would most likely lift it into the high 70s to low 80s:

1. Make the tests run against the student's own code.
2. Add the missing Bell + teleportation part to CAP03.
3. Bring the CAP05 and B12 code in line with what the mapping promises.
4. Write the capstone READMEs out to the full 12-step format.
5. Add one plot per project.

I didn't review B01–B03, B05–B07, B09, B10, CAP04, or the starters other than B04's.
