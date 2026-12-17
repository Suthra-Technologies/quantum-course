import importlib, os
_mod = importlib.import_module(os.getenv('PROJECT_MODULE', 'solution'))
import numpy as np
teleport_branch = _mod.teleport_branch

def test_all_four_teleportation_branches():
    psi = np.array([0.6, 0.8j], dtype=complex)
    for m0 in (0, 1):
        for m1 in (0, 1):
            _, fid = teleport_branch(psi, m0, m1)
            assert np.isclose(fid, 1.0)
