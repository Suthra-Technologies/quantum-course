import importlib, os
_mod = importlib.import_module(os.getenv('PROJECT_MODULE', 'solution'))
import numpy as np
X_BASIS = _mod.X_BASIS
Z_BASIS = _mod.Z_BASIS
measure_in_basis = _mod.measure_in_basis

def test_z_on_zero_deterministic():
    rng = np.random.default_rng(7)
    for _ in range(50):
        out, st = measure_in_basis(Z_BASIS[0], Z_BASIS, rng)
        assert out == 0 and np.allclose(st, Z_BASIS[0])

def test_x_on_zero_is_50_50():
    rng = np.random.default_rng(42)
    outs = [measure_in_basis(Z_BASIS[0], X_BASIS, rng)[0] for _ in range(1000)]
    assert 0.43 < np.mean(outs) < 0.57
