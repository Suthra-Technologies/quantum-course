import importlib, os
_mod = importlib.import_module(os.getenv('PROJECT_MODULE', 'solution'))
CUTS = _mod.CUTS
qaoa_triangle_best_cut = _mod.qaoa_triangle_best_cut

def test_qaoa_vs_brute_force():
    assert int(CUTS.max()) == 2
    _, _, exp_cut = qaoa_triangle_best_cut()
    assert exp_cut > 1.75
