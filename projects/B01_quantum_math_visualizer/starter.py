"""Student Starter: B01 Quantum Mathematics Visualizer (unlocks after B5_03)."""
import numpy as np

def rotate_90(z: complex) -> complex:
    """Multiply z by i to rotate +90 degrees on the Argand plane."""
    # TODO: return z rotated by 90 degrees
    raise NotImplementedError

def inner_product(u: np.ndarray, v: np.ndarray) -> complex:
    """Compute Dirac inner product <u|v> = sum(conj(u_k) * v_k)."""
    # TODO: implement conjugate dot product
    raise NotImplementedError

def is_unitary(u: np.ndarray, tol: float = 1e-9) -> bool:
    """Return True if U^dagger @ U is close to identity."""
    # TODO: check U^dagger @ U == I
    raise NotImplementedError

def tensor_product(a: np.ndarray, b: np.ndarray) -> np.ndarray:
    """Compute Kronecker product a (x) b."""
    # TODO: use np.kron
    raise NotImplementedError
