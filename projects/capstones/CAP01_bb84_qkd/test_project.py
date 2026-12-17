import importlib, os
_mod = importlib.import_module(os.getenv('PROJECT_MODULE', 'solution'))
simulate_bb84 = _mod.simulate_bb84

def test_bb84_qber():
    s0, q0 = simulate_bb84(2000, eve_present=False, seed=42)
    assert s0 > 800 and q0 == 0.0
    s1, q1 = simulate_bb84(4000, eve_present=True, seed=42)
    assert s1 > 1600 and 0.20 < q1 < 0.30
