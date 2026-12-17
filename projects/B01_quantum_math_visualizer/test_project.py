import importlib, os
_mod = importlib.import_module(os.getenv('PROJECT_MODULE', 'solution'))
import numpy as np
inner_product = _mod.inner_product
is_unitary = _mod.is_unitary
rotate_90 = _mod.rotate_90
tensor_product = _mod.tensor_product

def test_rotate_90():
    assert rotate_90(1 + 0j) == 1j
    assert rotate_90(rotate_90(1 + 0j)) == -1 + 0j

def test_orthogonality():
    k0 = np.array([1, 0], dtype=complex)
    k1 = np.array([0, 1], dtype=complex)
    assert np.isclose(inner_product(k0, k1), 0.0)
    assert np.isclose(inner_product(1j * k0, 1j * k0), 1.0)

def test_unitary_and_tensor():
    h = np.array([[1, 1], [1, -1]], dtype=complex) / np.sqrt(2)
    assert is_unitary(h)
    prod = tensor_product(np.array([1, 0]), np.array([1, 1]) / np.sqrt(2))
    assert np.allclose(prod, [1 / np.sqrt(2), 1 / np.sqrt(2), 0, 0])
