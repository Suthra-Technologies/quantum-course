"""Reference Solution: CAP02 Grover Search (N >= 4)."""
import numpy as np

def optimal_grover_iterations(n_qubits: int, num_marked: int = 1) -> int:
    """Return floor((pi/4) * sqrt(N / M))."""
    if n_qubits < 2:
        raise ValueError("Grover requires N >= 4 (n_qubits >= 2)")
    return max(1, int(np.floor((np.pi / 4.0) * np.sqrt((1 << n_qubits) / num_marked))))

def grover_success_prob(n_qubits: int, target: int, iterations: int) -> float:
    """Simulate Grover iterations on N = 2^n_qubits states."""
    if n_qubits < 2:
        raise ValueError("Grover requires N >= 4 (n_qubits >= 2)")
    n_states = 1 << n_qubits
    if not (0 <= target < n_states):
        raise ValueError(f"target {target} out of range [0, {n_states - 1}]")
    s = np.ones(n_states, dtype=float) / np.sqrt(n_states)
    state = s.copy()
    diffuser = 2.0 * np.outer(s, s) - np.eye(n_states)
    for _ in range(iterations):
        state[target] *= -1.0
        state = diffuser @ state
    return float(abs(state[target]) ** 2)

if __name__ == "__main__":
    print("Optimal k for 3 qubits (M=1):", optimal_grover_iterations(3, 1))
    for k in range(1, 5):
        print(f"3-qubit target |101> after {k} iter -> P = {grover_success_prob(3, 5, k):.4f}")
