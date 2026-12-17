# B3 — Virtual Quantum Measurement Lab

- **Module / ID:** `B03`
- **Difficulty:** Beginner
- **Estimated Time:** 45 minutes
- **Prerequisites:** B1–B3
- **Coding Unlock Note:** Visual lab in B3; Python/NumPy simulator unlocks after B5_03.

## Learning Objectives
- Simulate Z-basis and X-basis projective measurements
- Demonstrate incompatible-observable disturbance
- Verify post-measurement collapse

## 12-Step Beginner Learning Flow
1. **Problem:** Measuring in the X basis disturbs a Z-basis eigenstate and vice versa.
2. **Why It Matters:** Measurement disturbance underlies quantum uncertainty and eavesdropper detection.
3. **Required Concepts:** B1–B3
4. **Visual Intuition:** Run `python solution.py` to inspect step-by-step console & numerical output.
5. **Mathematical Reasoning:** P(outcome k) = |⟨b_k|ψ⟩|²; post-measurement state collapses to |b_k⟩.
6. **Step-by-Step Build:** Complete the `# TODO` functions in `starter.py` without looking at `solution.py`.
7. **Execute Code:** `python starter.py` (or `python solution.py` to inspect the reference run).
8. **Interpret Output:** Compare your numerical values against exact analytical expectations.
9. **Guided Exercise:** Implement `measure_in_basis(state, basis, rng)` in `starter.py`.
10. **Independent Challenge:** Measure |0⟩ in Z vs X→Z across 1,000 trials and compare outcome splits.
11. **Automated Verification:** `pytest -v test_project.py`
12. **Summary:** You simulated projective measurement and verified Z vs X incompatibility.

## Debugging Exercise
Fix a simulator that returns the probability without collapsing the state vector.

## Assessment Rubric (100 Points)
- Scientific & mathematical accuracy: 25 pts
- Beginner clarity & setup reproducibility: 20 pts
- Automated `pytest` pass rate: 25 pts
- Guided + independent challenge completion: 20 pts
- Code readability & docstrings: 10 pts


