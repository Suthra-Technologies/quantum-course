# B2 — Probability and Randomness Simulator

- **Module / ID:** `B02`
- **Difficulty:** Beginner
- **Estimated Time:** 45 minutes
- **Prerequisites:** B1–B2
- **Coding Unlock Note:** Coin/dice & Bayes tables in B2; Python simulator unlocks after B5_03.

## Learning Objectives
- Compute expectation and variance
- Apply Bayes' theorem for 95% readout accuracy
- Verify 1/√N standard-error scaling

## 12-Step Beginner Learning Flow
1. **Problem:** Quantum measurements produce random shots whose averages converge as 1/√N.
2. **Why It Matters:** Every quantum experiment reports shot counts, expectation values, and standard errors.
3. **Required Concepts:** B1–B2
4. **Visual Intuition:** Run `python solution.py` to inspect step-by-step console & numerical output.
5. **Mathematical Reasoning:** E[X] = Σ x·P(x), Var(X) = E[X²] − E[X]², SE = σ/√N.
6. **Step-by-Step Build:** Complete the `# TODO` functions in `starter.py` without looking at `solution.py`.
7. **Execute Code:** `python starter.py` (or `python solution.py` to inspect the reference run).
8. **Interpret Output:** Compare your numerical values against exact analytical expectations.
9. **Guided Exercise:** Implement `expectation_and_variance` and `bayes_readout_posterior`.
10. **Independent Challenge:** Simulate N=100 vs N=2500 shots (p=0.5) and verify SE drops by 5×.
11. **Automated Verification:** `pytest -v test_project.py`
12. **Summary:** You verified expectation, variance, Bayes readout correction, and 1/√N shot convergence.

## Debugging Exercise
Fix `standard_error` that divides by `N` (variance) instead of `sqrt(N)`!

## Assessment Rubric (100 Points)
- Scientific & mathematical accuracy: 25 pts
- Beginner clarity & setup reproducibility: 20 pts
- Automated `pytest` pass rate: 25 pts
- Guided + independent challenge completion: 20 pts
- Code readability & docstrings: 10 pts


