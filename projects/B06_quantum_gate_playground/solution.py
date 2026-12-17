"""Reference Solution: B06 Quantum Gate Playground."""
import numpy as np

X = np.array([[0, 1], [1, 0]], dtype=complex)
Y = np.array([[0, -1j], [1j, 0]], dtype=complex)
Z = np.array([[1, 0], [0, -1]], dtype=complex)
H = np.array([[1, 1], [1, -1]], dtype=complex) / np.sqrt(2)

def rx(theta: float) -> np.ndarray:
    c, s = np.cos(theta / 2), -1j * np.sin(theta / 2)
    return np.array([[c, s], [s, c]], dtype=complex)

def ry(theta: float) -> np.ndarray:
    c, s = np.cos(theta / 2), np.sin(theta / 2)
    return np.array([[c, -s], [s, c]], dtype=complex)

def rz(theta: float) -> np.ndarray:
    return np.array([[np.exp(-1j * theta / 2), 0], [0, np.exp(1j * theta / 2)]], dtype=complex)

def bloch_vector(state: np.ndarray) -> tuple[float, float, float]:
    a, b = state[0], state[1]
    return (
        float(2 * np.real(np.conj(a) * b)),
        float(2 * np.imag(np.conj(a) * b)),
        float(abs(a) ** 2 - abs(b) ** 2),
    )

if __name__ == "__main__":
    k0 = np.array([1.0, 0.0], dtype=complex)
    print("Bloch(H|0>):", np.round(bloch_vector(H @ k0), 4))
    print("Bloch(Rx(pi/2)|0>):", np.round(bloch_vector(rx(np.pi / 2) @ k0), 4))
