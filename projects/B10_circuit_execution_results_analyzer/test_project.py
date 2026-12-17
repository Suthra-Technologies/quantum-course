import importlib, os
_mod = importlib.import_module(os.getenv('PROJECT_MODULE', 'solution'))
run_qasm_subset = _mod.run_qasm_subset

def test_bell_qasm_little_endian():
    qasm = "OPENQASM 3.0;\nqubit[2] q;\nh q[0];\ncx q[0], q[1];"
    counts = run_qasm_subset(qasm, shots=1000, seed=42)
    assert set(counts.keys()) <= {"00", "11"}
    assert sum(counts.values()) == 1000
