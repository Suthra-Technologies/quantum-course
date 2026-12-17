"""Reference Solution: B10 Quantum Circuit Execution and Results Analyzer."""
import re
import numpy as np

H = np.array([[1, 1], [1, -1]], dtype=complex) / np.sqrt(2)
X = np.array([[0, 1], [1, 0]], dtype=complex)

def _apply_1q(state: np.ndarray, u: np.ndarray, q: int, n: int) -> np.ndarray:
    ops = [u if i == q else np.eye(2, dtype=complex) for i in reversed(range(n))]
    full = ops[0]
    for op in ops[1:]:
        full = np.kron(full, op)
    return full @ state

def _apply_cx(state: np.ndarray, c: int, t: int, n: int) -> np.ndarray:
    out = np.zeros_like(state)
    for idx, amp in enumerate(state):
        if (idx >> c) & 1:
            out[idx ^ (1 << t)] += amp
        else:
            out[idx] += amp
    return out

def run_qasm_subset(qasm_src: str, shots: int = 1000, seed: int = 42) -> dict[str, int]:
    m = re.search(r"qubit\[(\d+)\]", qasm_src)
    n = int(m.group(1)) if m else 2
    state = np.zeros(1 << n, dtype=complex)
    state[0] = 1.0
    for line in qasm_src.splitlines():
        s = line.strip().rstrip(";")
        if s.startswith("h q["):
            state = _apply_1q(state, H, int(re.findall(r"\d+", s)[0]), n)
        elif s.startswith("x q["):
            state = _apply_1q(state, X, int(re.findall(r"\d+", s)[0]), n)
        elif s.startswith("cx "):
            c, t = [int(v) for v in re.findall(r"\d+", s)]
            state = _apply_cx(state, c, t, n)
    probs = np.abs(state) ** 2
    probs /= probs.sum()
    rng = np.random.default_rng(seed)
    samples = rng.choice(1 << n, size=shots, p=probs)
    counts: dict[str, int] = {}
    for val in samples:
        key = format(int(val), f"0{n}b")
        counts[key] = counts.get(key, 0) + 1
    return counts

if __name__ == "__main__":
    qasm = "OPENQASM 3.0;\nqubit[2] q;\nh q[0];\ncx q[0], q[1];"
    print("Bell counts:", run_qasm_subset(qasm, shots=1000, seed=42))
