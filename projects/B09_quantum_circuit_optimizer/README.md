# B9 — Quantum Circuit Optimizer

- **Module / ID:** `B09`
- **Difficulty:** Beginner–Intermediate
- **Estimated Time:** 50 minutes
- **Prerequisites:** B1–B9
- **Coding Unlock Note:** Unlocked directly in B9.

## Learning Objectives
- Cancel adjacent self-inverse gates (`HH = I`, `XX = I`, `CX·CX = I`)
- Compute circuit depth before and after optimization
- Verify unitary equivalence

## 12-Step Beginner Learning Flow
1. **Problem:** Extra gates increase circuit depth and hardware error.
2. **Why It Matters:** Quantum advantage relies on interference and shallow circuits, not brute-force parallelism.
3. **Required Concepts:** B1–B9
4. **Visual Intuition:** Run `python solution.py` to inspect step-by-step console & numerical output.
5. **Mathematical Reasoning:** H² = X² = Z² = I; HZH = X.
6. **Step-by-Step Build:** Complete the `# TODO` functions in `starter.py` without looking at `solution.py`.
7. **Execute Code:** `python starter.py` (or `python solution.py` to inspect the reference run).
8. **Interpret Output:** Compare your numerical values against exact analytical expectations.
9. **Guided Exercise:** Implement `cancel_adjacent_inverses(gates)` and `circuit_depth(gates)`.
10. **Independent Challenge:** Reduce `[('H',0), ('H',0), ('X',0), ('Z',0), ('Z',0)]` to `[('X',0)]` and verify equivalence.
11. **Automated Verification:** `pytest -v test_project.py`
12. **Summary:** You built a peephole quantum circuit optimizer preserving exact unitary semantics.

## Debugging Exercise
Fix an optimizer that wrongly cancels `('H',0)` followed by `('X',0)` (not inverses!).

## Assessment Rubric (100 Points)
- Scientific & mathematical accuracy: 25 pts
- Beginner clarity & setup reproducibility: 20 pts
- Automated `pytest` pass rate: 25 pts
- Guided + independent challenge completion: 20 pts
- Code readability & docstrings: 10 pts


