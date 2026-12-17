import importlib, os
_mod = importlib.import_module(os.getenv('PROJECT_MODULE', 'solution'))
import numpy as np
bayes_readout_posterior = _mod.bayes_readout_posterior
expectation_and_variance = _mod.expectation_and_variance
standard_error = _mod.standard_error

def test_pauli_z_moments():
    mean, var = expectation_and_variance(np.array([1.0, -1.0]), np.array([0.8, 0.2]))
    assert np.isclose(mean, 0.6)
    assert np.isclose(var, 0.64)

def test_bayes_and_se():
    assert np.isclose(bayes_readout_posterior(0.5, 0.95, True), 0.95)
    assert np.isclose(standard_error(0.5, 2500), 0.01)
