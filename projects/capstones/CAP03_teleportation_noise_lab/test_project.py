import importlib, os
import numpy as np
_mod = importlib.import_module(os.getenv("PROJECT_MODULE", "solution"))
depolarizing_fidelity = _mod.depolarizing_fidelity
noisy_teleport_fidelity = _mod.noisy_teleport_fidelity

def test_noisy_teleportation_fidelity():
    psi = np.array([0.6, 0.8j], dtype=complex)
    assert np.isclose(depolarizing_fidelity(psi, 0.2), 0.9)
    assert np.isclose(noisy_teleport_fidelity(psi, 0.0), 1.0)
    assert np.isclose(noisy_teleport_fidelity(psi, 0.2), 0.9)
    assert np.isclose(noisy_teleport_fidelity(psi, 1.0), 0.5)
