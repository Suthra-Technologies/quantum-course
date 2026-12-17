"""Reference Solution: B08 Quantum Binary Calculator."""
import numpy as np

def apply_ccx(bits: list[int], c1: int, c2: int, target: int) -> list[int]:
    out = bits.copy()
    if out[c1] == 1 and out[c2] == 1:
        out[target] ^= 1
    return out

def apply_cx(bits: list[int], ctrl: int, target: int) -> list[int]:
    out = bits.copy()
    if out[ctrl] == 1:
        out[target] ^= 1
    return out

def quantum_half_adder(a: int, b: int) -> tuple[int, int]:
    reg = [a, b, 0]
    reg = apply_ccx(reg, 0, 1, 2)  # Carry BEFORE CNOT overwrites b
    reg = apply_cx(reg, 0, 1)      # Sum = a XOR b
    return reg[1], reg[2]

if __name__ == "__main__":
    for a in (0, 1):
        for b in (0, 1):
            print(f"{a} + {b} -> sum, carry = {quantum_half_adder(a, b)}")
