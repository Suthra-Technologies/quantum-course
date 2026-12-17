import importlib, os
_mod = importlib.import_module(os.getenv('PROJECT_MODULE', 'solution'))
bernstein_vazirani_recover = _mod.bernstein_vazirani_recover
deutsch_jozsa_is_constant = _mod.deutsch_jozsa_is_constant
solve_simon_candidates = _mod.solve_simon_candidates

def test_dj_bv_simon():
    assert deutsch_jozsa_is_constant([1, 1, 1, 1]) is True
    assert deutsch_jozsa_is_constant([0, 1, 0, 1]) is False
    assert bernstein_vazirani_recover("1011") == "1011"
    assert solve_simon_candidates(["010", "101"], 3) == ["101"]
