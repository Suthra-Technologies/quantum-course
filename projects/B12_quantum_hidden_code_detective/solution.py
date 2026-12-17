"""Reference Solution: B12 Quantum Hidden Code Detective."""
import numpy as np

def deutsch_jozsa_is_constant(f_values: list[int]) -> bool:
    n_states = len(f_values)
    ones = sum(f_values)
    if ones not in (0, n_states, n_states // 2):
        raise ValueError("Oracle violates Deutsch-Jozsa constant/balanced promise")
    phases = np.array([(-1) ** v for v in f_values], dtype=float)
    amp_zero = float(np.sum(phases) / n_states)
    return bool(np.isclose(abs(amp_zero) ** 2, 1.0))

def bernstein_vazirani_recover(s: str) -> str:
    n = len(s)
    s_bits = [int(c) for c in s]
    h = np.array([[1, 1], [1, -1]], dtype=float) / np.sqrt(2)
    hn = h
    for _ in range(n - 1):
        hn = np.kron(hn, h)
    state = hn[:, 0].copy()
    for x in range(1 << n):
        xb = [(x >> (n - 1 - k)) & 1 for k in range(n)]
        dot = sum(a * b for a, b in zip(xb, s_bits)) & 1
        if dot:
            state[x] *= -1
    out = hn @ state
    measured = int(np.argmax(np.abs(out) ** 2))
    return format(measured, f"0{n}b")

def gf2_nullspace(ys: list[str], n: int) -> list[str]:
    """Solve y . s = 0 (mod 2) via GF(2) Gaussian elimination; returns non-zero candidates."""
    rows = [[int(ch) for ch in y] for y in ys if len(y) == n]
    pivots: dict[int, list[int]] = {}
    for r in rows:
        cur = r.copy()
        for col in sorted(pivots.keys()):
            if cur[col] == 1:
                cur = [a ^ b for a, b in zip(cur, pivots[col])]
        if 1 in cur:
            pivots[cur.index(1)] = cur
    free_cols = [c for c in range(n) if c not in pivots]
    if not free_cols:
        return ["0" * n]
    basis = []
    for fc in free_cols:
        vec = [0] * n
        vec[fc] = 1
        for pcol in sorted(pivots.keys(), reverse=True):
            row = pivots[pcol]
            vec[pcol] = sum(row[j] * vec[j] for j in range(pcol + 1, n)) & 1
        basis.append("".join(str(b) for b in vec))
    return basis

def solve_simon_candidates(ys: list[str], n: int) -> list[str]:
    return gf2_nullspace(ys, n)

if __name__ == "__main__":
    print("DJ constant [0,0,0,0]:", deutsch_jozsa_is_constant([0, 0, 0, 0]))
    print("DJ balanced [0,1,1,0]:", deutsch_jozsa_is_constant([0, 1, 1, 0]))
    print("BV recovered s='1011':", bernstein_vazirani_recover("1011"))
    print("Simon GF(2) nullspace for y=['010','101']:", solve_simon_candidates(["010", "101"], 3))
