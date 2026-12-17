# B5 — Intelligent Optimization Playground

- **Module / ID:** `B05`
- **Difficulty:** Beginner
- **Estimated Time:** 45 minutes
- **Prerequisites:** B1–B5
- **Coding Unlock Note:** Unlocked directly in B5_03.

## Learning Objectives
- Implement gradient descent on convex & trigonometric cost curves
- Compute parameter-shift gradients `[f(θ+π/2) − f(θ−π/2)]/2`
- Compare step counts across learning rates

## 12-Step Beginner Learning Flow
1. **Problem:** Variational quantum algorithms tune gate angles θ to minimize an expectation value.
2. **Why It Matters:** Parameter-shift rules let quantum circuits compute exact analytical gradients.
3. **Required Concepts:** B1–B5
4. **Visual Intuition:** Run `python solution.py` to inspect step-by-step console & numerical output.
5. **Mathematical Reasoning:** θ_{k+1} = θ_k − η·f′(θ_k); parameter shift: f′(θ) = [f(θ+π/2) − f(θ−π/2)] / 2.
6. **Step-by-Step Build:** Complete the `# TODO` functions in `starter.py` without looking at `solution.py`.
7. **Execute Code:** `python starter.py` (or `python solution.py` to inspect the reference run).
8. **Interpret Output:** Compare your numerical values against exact analytical expectations.
9. **Guided Exercise:** Implement `gradient_descent` and `parameter_shift_grad`.
10. **Independent Challenge:** Minimize `f(θ) = 1 - cos(θ)` starting from `θ = 2.0`.
11. **Automated Verification:** `pytest -v test_project.py`
12. **Summary:** You verified gradient descent and the exact parameter-shift derivative rule.

## Debugging Exercise
Fix a gradient descent loop that adds `+ η * grad` (ascending!) instead of subtracting.

## Assessment Rubric (100 Points)
- Scientific & mathematical accuracy: 25 pts
- Beginner clarity & setup reproducibility: 20 pts
- Automated `pytest` pass rate: 25 pts
- Guided + independent challenge completion: 20 pts
- Code readability & docstrings: 10 pts


