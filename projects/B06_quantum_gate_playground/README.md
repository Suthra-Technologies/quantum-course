# B6 — Quantum Gate Playground

- **Module / ID:** `B06`
- **Difficulty:** Beginner
- **Estimated Time:** 50 minutes
- **Prerequisites:** B1–B6
- **Coding Unlock Note:** Unlocked directly in B6.

## Learning Objectives
- Apply Pauli X, Y, Z, H, S, T and rotation gates Rx, Ry, Rz
- Compute Bloch vector `(x, y, z)`
- Verify global vs relative phase invariance

## 12-Step Beginner Learning Flow
1. **Problem:** Single-qubit gates are rotations on the Bloch sphere.
2. **Why It Matters:** Every multi-qubit circuit is built from single-qubit rotations plus entangling gates.
3. **Required Concepts:** B1–B6
4. **Visual Intuition:** Run `python solution.py` to inspect step-by-step console & numerical output.
5. **Mathematical Reasoning:** x = 2·Re(α*β), y = 2·Im(α*β), z = |α|² − |β|².
6. **Step-by-Step Build:** Complete the `# TODO` functions in `starter.py` without looking at `solution.py`.
7. **Execute Code:** `python starter.py` (or `python solution.py` to inspect the reference run).
8. **Interpret Output:** Compare your numerical values against exact analytical expectations.
9. **Guided Exercise:** Implement `rx(theta)`, `ry(theta)`, `rz(theta)`, and `bloch_vector(state)`.
10. **Independent Challenge:** Verify `H |0⟩` sits at `(+1, 0, 0)` and `Rz(π/2) |+⟩` rotates along the equator.
11. **Automated Verification:** `pytest -v test_project.py`
12. **Summary:** You simulated single-qubit Pauli/rotation gates and Bloch-vector trajectories.

## Debugging Exercise
Fix `ry(theta)` where `sin(theta/2)` sign was flipped.

## Assessment Rubric (100 Points)
- Scientific & mathematical accuracy: 25 pts
- Beginner clarity & setup reproducibility: 20 pts
- Automated `pytest` pass rate: 25 pts
- Guided + independent challenge completion: 20 pts
- Code readability & docstrings: 10 pts


