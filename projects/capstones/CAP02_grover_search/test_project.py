import importlib, os
_mod = importlib.import_module(os.getenv('PROJECT_MODULE', 'solution'))
grover_success_prob = _mod.grover_success_prob

def test_grover_optimal_and_overrotation():
    p1 = grover_success_prob(2, 3, 1)
    assert abs(p1 - 1.0) < 1e-9
    p2 = grover_success_prob(3, 5, 2)
    p4 = grover_success_prob(3, 5, 4)
    assert p2 > 0.90 and p4 < p2
