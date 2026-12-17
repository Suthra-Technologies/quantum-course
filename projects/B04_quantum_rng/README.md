# B4 — Quantum Random Number Generator

- **Module / ID:** `B04`
- **Difficulty:** Beginner
- **Estimated Time:** 45 minutes
- **Prerequisites:** B1–B4
- **Coding Unlock Note:** Born-rule exercises in B4; Python QRNG unlocks after B5_03.

## Learning Objectives
- Build a Hadamard + Z-measurement bitstring generator
- Verify Born-rule normalization `|α|² + |β|² = 1`
- Distinguish classical PRNG simulation from physical quantum randomness

## 12-Step Beginner Learning Flow
1. **Problem:** Classical computers only generate pseudo-random numbers from deterministic seeds.
2. **Why It Matters:** Applying H to |0⟩ yields an ideal 50/50 superposition; note that a NumPy CPU simulation still uses a deterministic PRNG under the hood.
3. **Required Concepts:** B1–B4
4. **Visual Intuition:** Run `python solution.py` to inspect step-by-step console & numerical output.
5. **Mathematical Reasoning:** H|0⟩ = (|0⟩ + |1⟩)/√2 ⇒ P(0) = P(1) = 1/2.
6. **Step-by-Step Build:** Complete the `# TODO` functions in `starter.py` without looking at `solution.py`.
7. **Execute Code:** `python starter.py` (or `python solution.py` to inspect the reference run).
8. **Interpret Output:** Compare your numerical values against exact analytical expectations.
9. **Guided Exercise:** Implement `is_normalized(state)` and `simulate_qrng_bits(n_bits, rng)`.
10. **Independent Challenge:** Generate 2,000 bits and check the empirical fraction of 1s is within 3·SE of 0.5.
11. **Automated Verification:** `pytest -v test_project.py`
12. **Summary:** You built a simulated QRNG and verified the boundary between PRNG simulation and hardware QRNG.

## Debugging Exercise
Remember: passing a frequency test on NumPy output does NOT prove physical quantum randomness!

## Assessment Rubric (100 Points)
- Scientific & mathematical accuracy: 25 pts
- Beginner clarity & setup reproducibility: 20 pts
- Automated `pytest` pass rate: 25 pts
- Guided + independent challenge completion: 20 pts
- Code readability & docstrings: 10 pts


