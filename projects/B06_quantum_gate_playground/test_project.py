import importlib, os
_mod = importlib.import_module(os.getenv('PROJECT_MODULE', 'solution'))
import numpy as np
H = _mod.H
X = _mod.X
bloch_vector = _mod.bloch_vector
rx = _mod.rx
ry = _mod.ry
rz = _mod.rz

def test_bloch_poles_and_rotations():
    k0 = np.array([1.0, 0.0], dtype=complex)
    assert np.allclose(bloch_vector(k0), (0, 0, 1))
    assert np.allclose(bloch_vector(X @ k0), (0, 0, -1))
    assert np.allclose(bloch_vector(H @ k0), (1, 0, 0))
    assert np.allclose(bloch_vector(ry(np.pi / 2) @ k0), (1, 0, 0))
    assert np.allclose(bloch_vector(rx(np.pi / 2) @ k0), (0, -1, 0))
    assert np.allclose(bloch_vector(rz(np.pi / 2) @ (H @ k0)), (0, 1, 0))
