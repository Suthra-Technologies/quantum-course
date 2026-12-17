"""Reference Solution: B11 Quantum Teleportation Simulator."""
import numpy as np

X = np.array([[0, 1], [1, 0]], dtype=complex)
Z = np.array([[1, 0], [0, -1]], dtype=complex)
H = np.array([[1, 1], [1, -1]], dtype=complex) / np.sqrt(2)

def teleport_branch(psi: np.ndarray, m0: int, m1: int) -> tuple[np.ndarray, float]:
    phi_plus = np.array([1, 0, 0, 1], dtype=complex) / np.sqrt(2)
    full = np.kron(psi, phi_plus)
    # CNOT(0 -> 1) then H(0)
    cnot01 = np.zeros((8, 8), dtype=complex)
    for i in range(8):
        b0 = (i >> 2) & 1
        j = i ^ (1 << 1) if b0 else i
        cnot01[j, i] = 1.0
    full = cnot01 @ full
    full = np.kron(H, np.eye(4, dtype=complex)) @ full
    # Project q0=m0, q1=m1 -> extract q2
    prefix = (m0 << 1) | m1
    bob = full[prefix * 2 : prefix * 2 + 2].copy()
    bob /= np.linalg.norm(bob)
    if m1 == 1:
        bob = X @ bob
    if m0 == 1:
        bob = Z @ bob
    fidelity = float(abs(np.vdot(psi, bob)) ** 2)
    return bob, fidelity

if __name__ == "__main__":
    psi = np.array([0.6, 0.8j], dtype=complex)
    for m0 in (0, 1):
        for m1 in (0, 1):
            _, fid = teleport_branch(psi, m0, m1)
            print(f"Branch m0={m0}, m1={m1} -> Fidelity = {fid:.6f}")
