import importlib, os
_mod = importlib.import_module(os.getenv('PROJECT_MODULE', 'solution'))
simulate_circuit = _mod.simulate_circuit

def test_studio_ghz():
    counts = simulate_circuit(3, [("H", 0), ("CX", 0, 1), ("CX", 1, 2)], shots=1000, seed=42)
    assert set(counts.keys()) <= {"000", "111"}
    assert sum(counts.values()) == 1000
