import importlib, os
_mod = importlib.import_module(os.getenv('PROJECT_MODULE', 'solution'))
import numpy as np
cancel_adjacent_inverses = _mod.cancel_adjacent_inverses
compile_1q = _mod.compile_1q

def test_optimizer_equivalence():
    orig = [("H", 0), ("H", 0), ("X", 0), ("Z", 0), ("Z", 0)]
    opt = cancel_adjacent_inverses(orig)
    assert opt == [("X", 0)]
    assert np.allclose(compile_1q(orig), compile_1q(opt))
