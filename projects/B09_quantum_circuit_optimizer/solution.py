"""Reference Solution: B09 Quantum Circuit Optimizer."""
import numpy as np

GATES = {
    "I": np.eye(2, dtype=complex),
    "X": np.array([[0, 1], [1, 0]], dtype=complex),
    "Y": np.array([[0, -1j], [1j, 0]], dtype=complex),
    "Z": np.array([[1, 0], [0, -1]], dtype=complex),
    "H": np.array([[1, 1], [1, -1]], dtype=complex) / np.sqrt(2),
}

def cancel_adjacent_inverses(gates: list[tuple[str, int]]) -> list[tuple[str, int]]:
    stack: list[tuple[str, int]] = []
    for g in gates:
        if stack and stack[-1] == g and g[0] in {"H", "X", "Y", "Z"}:
            stack.pop()
        else:
            stack.append(g)
    return stack

def compile_1q(gates: list[tuple[str, int]]) -> np.ndarray:
    u = np.eye(2, dtype=complex)
    for name, _ in gates:
        u = GATES[name] @ u
    return u

if __name__ == "__main__":
    orig = [("H", 0), ("H", 0), ("X", 0), ("Z", 0), ("Z", 0)]
    opt = cancel_adjacent_inverses(orig)
    print("Original:", orig, "-> Optimized:", opt)
