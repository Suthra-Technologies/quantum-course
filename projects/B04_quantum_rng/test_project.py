import importlib, os
_mod = importlib.import_module(os.getenv('PROJECT_MODULE', 'solution'))
import numpy as np
is_normalized = _mod.is_normalized
simulate_qrng_bits = _mod.simulate_qrng_bits

def test_normalization():
    assert is_normalized(np.array([0.6, 0.8j]))
    assert not is_normalized(np.array([1.0, 1.0]))

def test_qrng_balance():
    bits = simulate_qrng_bits(2000, np.random.default_rng(42))
    assert len(bits) == 2000
    assert abs(np.mean(bits) - 0.5) < 0.05
