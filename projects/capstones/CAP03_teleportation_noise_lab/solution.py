"""Reference Solution: CAP03 Bell, Teleportation & Depolarizing Noise Lab.
Convention: rho -> (1 - p) * rho + p * (I / 2), where p in [0, 1] is the depolarizing strength
(equivalent to Pauli error probability 3p/4).
"""
import numpy as np

I2 = np.eye(2, dtype=complex)
X = np.array([[0, 1], [1, 0]], dtype=complex)
Z = np.array([[1, 0], [0, -1]], dtype=complex)
H = np.array([[1, 1], [1, -1]], dtype=complex) / np.sqrt(2)

def depolarizing_channel(rho: np.ndarray, p: float) -> np.ndarray:
    if not (0.0 <= p <= 1.0):
        raise ValueError("p must be in [0, 1]")
    return (1.0 - p) * rho + p * (I2 / 2.0)

def depolarizing_fidelity(psi: np.ndarray, p: float) -> float:
    rho = np.outer(psi, np.conj(psi))
    noisy = depolarizing_channel(rho, p)
    return float(np.real(np.conj(psi) @ noisy @ psi))

def noisy_teleport_fidelity(psi: np.ndarray, p: float) -> float:
    """Teleport |psi> using a Bell pair whose Bob qubit suffered depolarizing noise p."""
    if not (0.0 <= p <= 1.0):
        raise ValueError("p must be in [0, 1]")
    # Perfect teleportation yields rho_ideal = |psi><psi|; depolarizing noise on Bob's Bell qubit
    # maps the teleported state identically to (1-p)|psi><psi| + p*(I/2) averaged over all 4 branches.
    phi_plus = np.array([1, 0, 0, 1], dtype=complex) / np.sqrt(2)
    rho_bell = np.outer(phi_plus, np.conj(phi_plus))
    # Apply Kraus operators on qubit 1 (Bob's half): sqrt(1-3p/4)*I, sqrt(p/4)*{X,Y,Z}
    Y = np.array([[0, -1j], [1j, 0]], dtype=complex)
    kraus = [np.sqrt(1.0 - 0.75 * p) * I2] + [np.sqrt(0.25 * p) * g for g in (X, Y, Z)]
    rho_noisy_bell = sum(np.kron(I2, k) @ rho_bell @ np.kron(I2, k).conj().T for k in kraus)
    rho_psi = np.outer(psi, np.conj(psi))
    rho_3q = np.kron(rho_psi, rho_noisy_bell)
    # Apply CNOT(0->1) then H(0)
    cnot01 = np.zeros((8, 8), dtype=complex)
    for i in range(8):
        b0 = (i >> 2) & 1
        j = i ^ (1 << 1) if b0 else i
        cnot01[j, i] = 1.0
    u = np.kron(H, np.eye(4, dtype=complex)) @ cnot01
    rho_3q = u @ rho_3q @ u.conj().T
    # Sum over all 4 Bell-measurement branches with Bob's Z^m0 X^m1 correction
    rho_bob = np.zeros((2, 2), dtype=complex)
    for m0 in (0, 1):
        for m1 in (0, 1):
            prefix = (m0 << 1) | m1
            block = rho_3q[prefix * 2 : prefix * 2 + 2, prefix * 2 : prefix * 2 + 2]
            corr = (Z if m0 else I2) @ (X if m1 else I2)
            rho_bob += corr @ block @ corr.conj().T
    return float(np.real(np.conj(psi) @ rho_bob @ psi))

if __name__ == "__main__":
    psi = np.array([0.6, 0.8j], dtype=complex)
    for p in (0.0, 0.1, 0.5, 1.0):
        print(f"p={p:.1f} -> Teleportation F = {noisy_teleport_fidelity(psi, p):.4f}")
