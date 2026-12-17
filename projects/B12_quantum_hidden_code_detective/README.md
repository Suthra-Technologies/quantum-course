# B12 — Quantum Hidden Code Detective

- **Module / ID:** `B12`
- **Difficulty:** Intermediate
- **Estimated Time:** 60 minutes
- **Prerequisites:** B1–B12
- **Coding Unlock Note:** Unlocked directly in B12.

## Learning Objectives
- Distinguish constant vs balanced Deutsch–Jozsa oracles in 1 query
- Recover Bernstein–Vazirani hidden string `s` in 1 query
- Solve Simon's mod-2 equations `y·s = 0 (mod 2)` (including `s = 0`)

## 12-Step Beginner Learning Flow
1. **Problem:** Classical queries scale linearly or exponentially for hidden-structure oracle problems.
2. **Why It Matters:** Interference cancels wrong outcomes and amplifies the hidden pattern.
3. **Required Concepts:** B1–B12
4. **Visual Intuition:** Run `python solution.py` to inspect step-by-step console & numerical output.
5. **Mathematical Reasoning:** BV: H^⊗n U_f H^⊗n |0^n⟩ = |s⟩; Simon: measured y satisfies y·s ≡ 0 (mod 2).
6. **Step-by-Step Build:** Complete the `# TODO` functions in `starter.py` without looking at `solution.py`.
7. **Execute Code:** `python starter.py` (or `python solution.py` to inspect the reference run).
8. **Interpret Output:** Compare your numerical values against exact analytical expectations.
9. **Guided Exercise:** Implement `bernstein_vazirani(s)` and `solve_simon_candidates(ys, n)`.
10. **Independent Challenge:** Recover `s = '101'` from `y ∈ {'010', '101'}` and verify `f(x) = f(x ⊕ s)`.
11. **Automated Verification:** `pytest -v test_project.py`
12. **Summary:** You implemented Deutsch–Jozsa, Bernstein–Vazirani, and Simon's mod-2 solver.

## Debugging Exercise
Handle the trivial `s = '000'` case and ensure DJ balanced oracles have equal 0/1 counts.

## Assessment Rubric (100 Points)
- Scientific & mathematical accuracy: 25 pts
- Beginner clarity & setup reproducibility: 20 pts
- Automated `pytest` pass rate: 25 pts
- Guided + independent challenge completion: 20 pts
- Code readability & docstrings: 10 pts


