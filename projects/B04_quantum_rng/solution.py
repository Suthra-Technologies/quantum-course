"""Reference Solution: B04 Quantum Random Number Generator."""
import numpy as np

H = np.array([[1.0, 1.0], [1.0, -1.0]], dtype=complex) / np.sqrt(2)

def is_normalized(state: np.ndarray, tol: float = 1e-9) -> bool:
    return bool(np.isclose(np.sum(np.abs(state) ** 2), 1.0, atol=tol))

def simulate_qrng_bits(n_bits: int, rng: np.random.Generator) -> list[int]:
    ket0 = np.array([1.0, 0.0], dtype=complex)
    plus = H @ ket0
    probs = np.abs(plus) ** 2
    return [int(x) for x in rng.choice([0, 1], size=n_bits, p=probs)]

if __name__ == "__main__":
    rng = np.random.default_rng(42)
    bits = simulate_qrng_bits(2000, rng)
    print("Note: NumPy simulation uses deterministic PRNG, not physical quantum hardware.")
    print("2000 simulated QRNG bits -> fraction of 1s:", round(float(np.mean(bits)), 4))
