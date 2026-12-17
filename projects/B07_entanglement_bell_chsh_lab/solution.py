"""Reference Solution: B07 Quantum Entanglement and Bell Test Lab."""
import numpy as np

def is_separable(state_2q: np.ndarray, tol: float = 1e-8) -> bool:
    a, b, c, d = state_2q
    return bool(abs(a * d - b * c) < tol)

def bell_phi_plus() -> np.ndarray:
    return np.array([1.0, 0.0, 0.0, 1.0], dtype=complex) / np.sqrt(2)

def correlator_phi_plus(theta_a: float, theta_b: float) -> float:
    return float(np.cos(theta_a - theta_b))

def chsh_ideal_s() -> float:
    a, ap = 0.0, np.pi / 2
    b, bp = np.pi / 4, -np.pi / 4
    return correlator_phi_plus(a, b) + correlator_phi_plus(a, bp) + correlator_phi_plus(ap, b) - correlator_phi_plus(ap, bp)

if __name__ == "__main__":
    print("|Phi+> separable:", is_separable(bell_phi_plus()))
    print("Ideal CHSH S (2*sqrt(2)):", round(chsh_ideal_s(), 5))
