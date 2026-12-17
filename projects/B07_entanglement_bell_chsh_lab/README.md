# B7 — Quantum Entanglement and Bell Test Lab

- **Module / ID:** `B07`
- **Difficulty:** Beginner–Intermediate
- **Estimated Time:** 55 minutes
- **Prerequisites:** B1–B7
- **Coding Unlock Note:** Unlocked directly in B7.

## Learning Objectives
- Construct all 4 Bell states
- Test pure-state separability `ad = bc`
- Compute exact and shot-sampled CHSH parameter `S`

## 12-Step Beginner Learning Flow
1. **Problem:** Classical local hidden-variable theories satisfy |S| ≤ 2, while quantum mechanics reaches 2√2 ≈ 2.828.
2. **Why It Matters:** Entanglement enables teleportation, QKD, and multi-qubit quantum algorithms.
3. **Required Concepts:** B1–B7
4. **Visual Intuition:** Run `python solution.py` to inspect step-by-step console & numerical output.
5. **Mathematical Reasoning:** S = E(a,b) − E(a,b′) + E(a′,b) + E(a′,b′) = 2√2 for optimal angles. Finite-shot S fluctuates with SE ≈ σ/√N (B2_02), and CPU simulation models theory rather than physical nonlocality.
6. **Step-by-Step Build:** Complete the `# TODO` functions in `starter.py` without looking at `solution.py`.
7. **Execute Code:** `python starter.py` (or `python solution.py` to inspect the reference run).
8. **Interpret Output:** Compare your numerical values against exact analytical expectations.
9. **Guided Exercise:** Implement `bell_phi_plus()` and `chsh_expectation(theta_a, theta_b)`.
10. **Independent Challenge:** Simulate 4,096 shots per setting and compare S ± SE against 2√2.
11. **Automated Verification:** `pytest -v test_project.py`
12. **Summary:** You built Bell states, tested separability, and simulated CHSH correlations.

## Debugging Exercise
Fix the CHSH sign error where all 4 correlators were added instead of subtracting E(a, b′).

## Assessment Rubric (100 Points)
- Scientific & mathematical accuracy: 25 pts
- Beginner clarity & setup reproducibility: 20 pts
- Automated `pytest` pass rate: 25 pts
- Guided + independent challenge completion: 20 pts
- Code readability & docstrings: 10 pts


