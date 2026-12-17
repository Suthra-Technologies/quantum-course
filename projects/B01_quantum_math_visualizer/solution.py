"""Reference Solution: B01 Quantum Mathematics Visualizer."""
import numpy as np

def rotate_90(z: complex) -> complex:
    return z * 1j

def inner_product(u: np.ndarray, v: np.ndarray) -> complex:
    return complex(np.vdot(u, v))

def is_unitary(u: np.ndarray, tol: float = 1e-9) -> bool:
    ident = np.eye(u.shape[0], dtype=complex)
    return bool(np.allclose(u.conj().T @ u, ident, atol=tol))

def tensor_product(a: np.ndarray, b: np.ndarray) -> np.ndarray:
    return np.kron(a, b)

if __name__ == "__main__":
    ket0 = np.array([1.0, 0.0], dtype=complex)
    ket_plus = np.array([1.0, 1.0], dtype=complex) / np.sqrt(2)
    h_gate = np.array([[1, 1], [1, -1]], dtype=complex) / np.sqrt(2)
    print("rotate_90(1+0j):", rotate_90(1 + 0j))
    print("<0|+>:", inner_product(ket0, ket_plus))
    print("H unitary:", is_unitary(h_gate))
    print("|0> (x) |+>:", np.round(tensor_product(ket0, ket_plus), 4))
