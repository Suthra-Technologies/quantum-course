"""Reference Solution: CAP05 Max-Cut QAOA (p=1)."""
import numpy as np

EDGES = [(0, 1), (1, 2), (0, 2)]

def _cut_value(bitstring: int) -> int:
    val = 0
    for i, j in EDGES:
        bi = (bitstring >> i) & 1
        bj = (bitstring >> j) & 1
        if bi != bj:
            val += 1
    return val

CUTS = np.array([_cut_value(x) for x in range(8)], dtype=float)

def _rx(theta: float) -> np.ndarray:
    c, s = np.cos(theta / 2), -1j * np.sin(theta / 2)
    return np.array([[c, s], [s, c]], dtype=complex)

def qaoa_expected_cut(gamma: float, beta: float) -> float:
    state = np.ones(8, dtype=complex) / np.sqrt(8)
    # Cost unitary e^{-i gamma C} (diagonal in computational basis)
    state = np.exp(-1j * gamma * CUTS) * state
    # Mixer unitary Rx(2*beta)^{x3}
    rx1 = _rx(2.0 * beta)
    mixer = np.kron(rx1, np.kron(rx1, rx1))
    state = mixer @ state
    probs = np.abs(state) ** 2
    return float(np.sum(probs * CUTS))

def qaoa_triangle_best_cut(grid: int = 25) -> tuple[float, float, float]:
    best = (0.0, 0.0, -1.0)
    for g in np.linspace(0, np.pi, grid):
        for b in np.linspace(0, np.pi / 2, grid):
            val = qaoa_expected_cut(float(g), float(b))
            if val > best[2]:
                best = (float(g), float(b), val)
    return best

if __name__ == "__main__":
    print("Note: Trivially small 3-node graph (p=1); no quantum advantage is claimed.")
    print("Brute-force max cut (triangle):", int(np.max(CUTS)))
    print("QAOA p=1 (gamma, beta, E[C]):", [round(x, 4) for x in qaoa_triangle_best_cut()])
