import importlib, os
_mod = importlib.import_module(os.getenv('PROJECT_MODULE', 'solution'))
quantum_half_adder = _mod.quantum_half_adder

def test_all_four_inputs():
    assert quantum_half_adder(0, 0) == (0, 0)
    assert quantum_half_adder(0, 1) == (1, 0)
    assert quantum_half_adder(1, 0) == (1, 0)
    assert quantum_half_adder(1, 1) == (0, 1)
