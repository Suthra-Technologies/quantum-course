"""Reference Solution: CAP04 Mini Quantum Circuit Studio."""
import numpy as np

GATES_1Q = {
    "H": np.array([[1, 1], [1, -1]], dtype=complex) / np.sqrt(2),
    "X": np.array([[0, 1], [1, 0]], dtype=complex),
    "Z": np.array([[1, 0], [0, -1]], dtype=complex),
}

def simulate_circuit(n_qubits: int, ops: list[tuple], shots: int = 1000, seed: int = 42) -> dict[str, int]:
    state = np.zeros(1 << n_qubits, dtype=complex)
    state[0] = 1.0
    for op in ops:
        if op[0] in GATES_1Q:
            u, q = GATES_1Q[op[0]], op[1]
            mats = [u if i == q else np.eye(2, dtype=complex) for i in reversed(range(n_qubits))]
            full = mats[0]
            for m in mats[1:]:
                full = np.kron(full, m)
            state = full @ state
        elif op[0] == "CX":
            c, t = op[1], op[2]
            nxt = np.zeros_like(state)
            for idx, amp in enumerate(state):
                nxt[idx ^ (1 << t) if (idx >> c) & 1 else idx] += amp
            state = nxt
    probs = np.abs(state) ** 2
    probs /= probs.sum()
    rng = np.random.default_rng(seed)
    counts: dict[str, int] = {}
    for val in rng.choice(1 << n_qubits, size=shots, p=probs):
        k = format(int(val), f"0{n_qubits}b")
        counts[k] = counts.get(k, 0) + 1
    return counts

if __name__ == "__main__":
    print("Studio GHZ(3):", simulate_circuit(3, [("H", 0), ("CX", 0, 1), ("CX", 1, 2)], shots=1000))
