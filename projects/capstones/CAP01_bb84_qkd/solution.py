"""Reference Solution: CAP01 BB84 QKD Simulator."""
import numpy as np

def simulate_bb84(n_qubits: int = 1000, eve_present: bool = False, seed: int = 42) -> tuple[int, float]:
    """Simulate BB84 prepare-and-measure + basis sifting (no error correction / privacy amplification)."""
    rng = np.random.default_rng(seed)
    alice_bits = rng.integers(0, 2, size=n_qubits)
    alice_bases = rng.integers(0, 2, size=n_qubits)  # 0=Z, 1=X
    bob_bases = rng.integers(0, 2, size=n_qubits)
    bob_bits = np.empty(n_qubits, dtype=int)
    eve_bases = rng.integers(0, 2, size=n_qubits) if eve_present else None
    for i in range(n_qubits):
        sent_basis = alice_bases[i]
        sent_bit = int(alice_bits[i])
        if eve_present and eve_bases is not None and eve_bases[i] != alice_bases[i]:
            sent_basis = int(eve_bases[i])
            sent_bit = int(rng.integers(0, 2))
        if bob_bases[i] == sent_basis:
            bob_bits[i] = sent_bit
        else:
            bob_bits[i] = int(rng.integers(0, 2))
    sifted = alice_bases == bob_bases
    sifted_len = int(np.sum(sifted))
    qber = float(np.mean(alice_bits[sifted] != bob_bits[sifted])) if sifted_len else 0.0
    return sifted_len, qber

if __name__ == "__main__":
    print("No Eve (sifted, QBER):", simulate_bb84(2000, eve_present=False, seed=42))
    print("With Eve (sifted, QBER ~ 0.25; security threshold ~ 0.11):", simulate_bb84(2000, eve_present=True, seed=42))
