"""Student Starter: B04 Quantum Random Number Generator."""
import numpy as np

H = np.array([[1.0, 1.0], [1.0, -1.0]], dtype=complex) / np.sqrt(2)

def is_normalized(state: np.ndarray, tol: float = 1e-9) -> bool:
    # TODO: check |alpha|^2 + |beta|^2 == 1
    raise NotImplementedError

def simulate_qrng_bits(n_bits: int, rng: np.random.Generator) -> list[int]:
    """Simulate H|0> followed by Z-measurement (classical CPU PRNG simulation)."""
    # TODO: compute Born probabilities of H|0> and sample n_bits
    raise NotImplementedError
