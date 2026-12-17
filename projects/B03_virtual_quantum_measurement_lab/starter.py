"""Student Starter: B03 Virtual Quantum Measurement Lab."""
import numpy as np

Z_BASIS = (np.array([1.0, 0.0], dtype=complex), np.array([0.0, 1.0], dtype=complex))
X_BASIS = (np.array([1.0, 1.0], dtype=complex) / np.sqrt(2), np.array([1.0, -1.0], dtype=complex) / np.sqrt(2))

def measure_in_basis(state: np.ndarray, basis: tuple[np.ndarray, np.ndarray], rng: np.random.Generator) -> tuple[int, np.ndarray]:
    """Return (outcome_index, collapsed_state)."""
    # TODO: compute Born probabilities, sample outcome, return collapsed basis vector
    raise NotImplementedError
