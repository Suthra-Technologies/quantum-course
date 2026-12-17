"""Reference Solution: B03 Virtual Quantum Measurement Lab."""
import numpy as np

Z_BASIS = (np.array([1.0, 0.0], dtype=complex), np.array([0.0, 1.0], dtype=complex))
X_BASIS = (np.array([1.0, 1.0], dtype=complex) / np.sqrt(2), np.array([1.0, -1.0], dtype=complex) / np.sqrt(2))

def measure_in_basis(state: np.ndarray, basis: tuple[np.ndarray, np.ndarray], rng: np.random.Generator) -> tuple[int, np.ndarray]:
    probs = np.array([abs(np.vdot(b, state)) ** 2 for b in basis], dtype=float)
    probs /= probs.sum()
    idx = int(rng.choice([0, 1], p=probs))
    return idx, basis[idx].copy()

if __name__ == "__main__":
    rng = np.random.default_rng(42)
    z_after_x = []
    for _ in range(1000):
        _, mid = measure_in_basis(Z_BASIS[0], X_BASIS, rng)
        out, _ = measure_in_basis(mid, Z_BASIS, rng)
        z_after_x.append(out)
    print("Z after X on |0> (fraction of 1s):", np.mean(z_after_x))
