# B11 — Quantum Teleportation Simulator

- **Module / ID:** `B11`
- **Difficulty:** Intermediate
- **Estimated Time:** 60 minutes
- **Prerequisites:** B1–B11
- **Coding Unlock Note:** Unlocked directly in B11.

## Learning Objectives
- Prepare |ψ⟩ on q0 and Bell pair on (q1, q2)
- Perform Alice's Bell measurement `(m0, m1)`
- Apply Bob's `X^m1 Z^m0` correction and verify fidelity `F = 1.0`

## 12-Step Beginner Learning Flow
1. **Problem:** Bob cannot read |ψ⟩ directly without classical bits `(m0, m1)` from Alice.
2. **Why It Matters:** No faster-than-light communication occurs: Bob's state looks maximally mixed until classical bits arrive.
3. **Required Concepts:** B1–B11
4. **Visual Intuition:** Run `python solution.py` to inspect step-by-step console & numerical output.
5. **Mathematical Reasoning:** |ψ⟩_0 |Φ+⟩_{12} → CNOT(0,1), H(0) → measure (m0, m1) → Bob applies X^m1 Z^m0.
6. **Step-by-Step Build:** Complete the `# TODO` functions in `starter.py` without looking at `solution.py`.
7. **Execute Code:** `python starter.py` (or `python solution.py` to inspect the reference run).
8. **Interpret Output:** Compare your numerical values against exact analytical expectations.
9. **Guided Exercise:** Implement `bob_recover_state(psi, m0, m1)` in `starter.py`.
10. **Independent Challenge:** Teleport `0.6|0⟩ + 0.8j|1⟩` across all 4 measurement branches and verify `F = 1.0`.
11. **Automated Verification:** `pytest -v test_project.py`
12. **Summary:** You simulated exact quantum teleportation across all 4 classical branches with fidelity 1.0.

## Debugging Exercise
Fix swapped `m0` and `m1` corrections (`Z^m1 X^m0` fails on `(0,1)` and `(1,0)`!).

## Assessment Rubric (100 Points)
- Scientific & mathematical accuracy: 25 pts
- Beginner clarity & setup reproducibility: 20 pts
- Automated `pytest` pass rate: 25 pts
- Guided + independent challenge completion: 20 pts
- Code readability & docstrings: 10 pts


