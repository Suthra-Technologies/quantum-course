# B10 — Quantum Circuit Execution and Results Analyzer

- **Module / ID:** `B10`
- **Difficulty:** Intermediate
- **Estimated Time:** 55 minutes
- **Prerequisites:** B1–B10
- **Coding Unlock Note:** Unlocked directly in B10.

## Learning Objectives
- Parse a stated subset of OpenQASM 3 (`h`, `x`, `cx`, `measure`)
- Simulate multi-qubit shots in little-endian (`q0` rightmost) order
- Generate reproducible shot histograms

## 12-Step Beginner Learning Flow
1. **Problem:** Bit-order mismatches between textbooks (`|q0 q1⟩`) and Qiskit (`q1 q0`) cause subtle bugs.
2. **Why It Matters:** Portable OpenQASM workflows and consistent bitstring analysis are essential in real labs.
3. **Required Concepts:** B1–B10
4. **Visual Intuition:** Run `python solution.py` to inspect step-by-step console & numerical output.
5. **Mathematical Reasoning:** Qiskit/OpenQASM string `'10'` means `q1 = 1, q0 = 0` (little-endian).
6. **Step-by-Step Build:** Complete the `# TODO` functions in `starter.py` without looking at `solution.py`.
7. **Execute Code:** `python starter.py` (or `python solution.py` to inspect the reference run).
8. **Interpret Output:** Compare your numerical values against exact analytical expectations.
9. **Guided Exercise:** Implement `run_qasm_subset(qasm_src, shots, seed)` in `starter.py`.
10. **Independent Challenge:** Simulate a Bell circuit in OpenQASM 3 and verify only `'00'` and `'11'` appear.
11. **Automated Verification:** `pytest -v test_project.py`
12. **Summary:** You built a reproducible OpenQASM 3 subset simulator with little-endian histograms.

## Debugging Exercise
Fix bitstring formatting that reverses `q0` and `q1`.

## Assessment Rubric (100 Points)
- Scientific & mathematical accuracy: 25 pts
- Beginner clarity & setup reproducibility: 20 pts
- Automated `pytest` pass rate: 25 pts
- Guided + independent challenge completion: 20 pts
- Code readability & docstrings: 10 pts


