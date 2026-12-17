import importlib, os
_mod = importlib.import_module(os.getenv('PROJECT_MODULE', 'solution'))
import numpy as np
gradient_descent = _mod.gradient_descent
parameter_shift_grad = _mod.parameter_shift_grad

def test_parameter_shift_exact():
    f = lambda t: 1.0 - np.cos(t)
    assert np.isclose(parameter_shift_grad(f, 0.7), np.sin(0.7))

def test_gradient_descent_converges():
    traj = gradient_descent(lambda t: 2.0 * t, 3.0, lr=0.1, steps=3)
    assert np.isclose(traj[-1], 1.536)
