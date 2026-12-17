import importlib, os
_mod = importlib.import_module(os.getenv('PROJECT_MODULE', 'solution'))
import numpy as np
bell_phi_plus = _mod.bell_phi_plus
chsh_ideal_s = _mod.chsh_ideal_s
is_separable = _mod.is_separable

def test_separability_and_chsh():
    assert not is_separable(bell_phi_plus())
    prod = np.array([1, 1, 1, 1], dtype=complex) / 2.0
    assert is_separable(prod)
    assert np.isclose(chsh_ideal_s(), 2 * np.sqrt(2))
