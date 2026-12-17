# B1 — Quantum Mathematics Visualizer

- **Module / ID:** `B01`
- **Difficulty:** Beginner
- **Estimated Time:** 45 minutes
- **Prerequisites:** B1_01–B1_04
- **Coding Unlock Note:** Pen-and-paper in B1; Python/NumPy coding lab unlocks after B5_03.

## Learning Objectives
- Rotate complex numbers on the Argand plane
- Verify orthogonality via inner product
- Check unitarity `U†U = I` and build tensor products

## 12-Step Beginner Learning Flow
1. **Problem:** Quantum amplitudes are complex vectors evolved by unitary matrices.
2. **Why It Matters:** Every gate and multi-qubit state in the course relies on complex inner products and Kronecker products.
3. **Required Concepts:** B1_01–B1_04
4. **Visual Intuition:** Run `python solution.py` to inspect step-by-step console & numerical output.
5. **Mathematical Reasoning:** Inner product ⟨u|v⟩ = u†v; Unitarity U†U = I; Tensor product |a⟩ ⊗ |b⟩.
6. **Step-by-Step Build:** Complete the `# TODO` functions in `starter.py` without looking at `solution.py`.
7. **Execute Code:** `python starter.py` (or `python solution.py` to inspect the reference run).
8. **Interpret Output:** Compare your numerical values against exact analytical expectations.
9. **Guided Exercise:** Implement `rotate_90(z)` and `inner_product(u, v)` in `starter.py`.
10. **Independent Challenge:** Compute the eigenvalues of Pauli-Z and verify `np.kron(|0⟩, |+⟩)`.
11. **Automated Verification:** `pytest -v test_project.py`
12. **Summary:** You built a reusable NumPy math toolkit for complex amplitudes, unitarity, and tensor products.

## Debugging Exercise
Fix a buggy `inner_product` that forgets `np.conjugate(u)` (fails for complex vectors!).

## Assessment Rubric (100 Points)
- Scientific & mathematical accuracy: 25 pts
- Beginner clarity & setup reproducibility: 20 pts
- Automated `pytest` pass rate: 25 pts
- Guided + independent challenge completion: 20 pts
- Code readability & docstrings: 10 pts


