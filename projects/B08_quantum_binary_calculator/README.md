# B8 — Quantum Binary Calculator

- **Module / ID:** `B08`
- **Difficulty:** Beginner–Intermediate
- **Estimated Time:** 50 minutes
- **Prerequisites:** B1–B8
- **Coding Unlock Note:** Unlocked directly in B8.

## Learning Objectives
- Implement CNOT and Toffoli (CCX) gates
- Build a reversible 1-bit Quantum Half-Adder
- Verify Toffoli (carry) MUST run BEFORE CNOT (sum)

## 12-Step Beginner Learning Flow
1. **Problem:** Classical AND gates erase inputs; quantum circuits must be reversible.
2. **Why It Matters:** Quantum arithmetic (half-adders, modular arithmetic) powers algorithm oracles.
3. **Required Concepts:** B1–B8
4. **Visual Intuition:** Run `python solution.py` to inspect step-by-step console & numerical output.
5. **Mathematical Reasoning:** |a, b, 0⟩ → CCX(0,1,2) → |a, b, a∧b⟩ → CX(0,1) → |a, a⊕b, a∧b⟩.
6. **Step-by-Step Build:** Complete the `# TODO` functions in `starter.py` without looking at `solution.py`.
7. **Execute Code:** `python starter.py` (or `python solution.py` to inspect the reference run).
8. **Interpret Output:** Compare your numerical values against exact analytical expectations.
9. **Guided Exercise:** Implement `quantum_half_adder(a, b)` in `starter.py`.
10. **Independent Challenge:** Verify all 4 inputs (0,0), (0,1), (1,0), (1,1) produce exact (sum, carry).
11. **Automated Verification:** `pytest -v test_project.py`
12. **Summary:** You built and tested a reversible quantum half-adder using Toffoli + CNOT.

## Debugging Exercise
Notice what breaks if CX(0,1) runs BEFORE CCX(0,1,2): (1,1) gives carry=0 instead of 1!

## Assessment Rubric (100 Points)
- Scientific & mathematical accuracy: 25 pts
- Beginner clarity & setup reproducibility: 20 pts
- Automated `pytest` pass rate: 25 pts
- Guided + independent challenge completion: 20 pts
- Code readability & docstrings: 10 pts


