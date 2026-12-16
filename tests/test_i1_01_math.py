import cmath
import math
import unittest


def normalized_dft(values):
    n = len(values)
    return [
        sum(values[j] * cmath.exp(2j * math.pi * j * k / n) for j in range(n)) / math.sqrt(n)
        for k in range(n)
    ]


def apply_h(state, q, n=3):
    out = state[:]
    bit = 1 << (n - 1 - q)  # q0 is the leftmost / most-significant bit
    for i in range(2**n):
        if not (i & bit):
            j = i | bit
            a, b = state[i], state[j]
            out[i] = (a + b) / math.sqrt(2)
            out[j] = (a - b) / math.sqrt(2)
    return out


def apply_cp(state, q1, q2, theta, n=3):
    out = state[:]
    b1, b2 = 1 << (n - 1 - q1), 1 << (n - 1 - q2)
    phase = cmath.exp(1j * theta)
    for i, amplitude in enumerate(state):
        if i & b1 and i & b2:
            out[i] = amplitude * phase
    return out


def apply_swap(state, q1, q2, n=3):
    out = [0j] * len(state)
    b1, b2 = 1 << (n - 1 - q1), 1 << (n - 1 - q2)
    for i, amplitude in enumerate(state):
        j = i ^ b1 ^ b2 if bool(i & b1) != bool(i & b2) else i
        out[j] = amplitude
    return out


class I101QFTMathTests(unittest.TestCase):
    def test_four_entry_dft_example(self):
        result = normalized_dft([1, 0, 1, 0])
        expected = [1, 0, 1, 0]
        for actual, wanted in zip(result, expected):
            self.assertAlmostEqual(actual.real, wanted, places=10)
            self.assertAlmostEqual(actual.imag, 0, places=10)

    def test_eight_entry_period_two_peak_locations(self):
        result = normalized_dft([1, 0, 1, 0, 1, 0, 1, 0])
        peak_indices = [k for k, value in enumerate(result) if abs(value) > 1e-9]
        self.assertEqual(peak_indices, [0, 4])
        self.assertAlmostEqual(abs(result[0]), math.sqrt(2), places=10)
        self.assertAlmostEqual(abs(result[4]), math.sqrt(2), places=10)

    def test_three_qubit_qft_of_ket_001(self):
        state = [0j] * 8
        state[1] = 1
        state = apply_h(state, 0)
        state = apply_cp(state, 0, 1, math.pi / 2)
        state = apply_cp(state, 0, 2, math.pi / 4)
        state = apply_h(state, 1)
        state = apply_cp(state, 1, 2, math.pi / 2)
        state = apply_h(state, 2)
        state = apply_swap(state, 0, 2)

        expected = [cmath.exp(2j * math.pi * k / 8) / math.sqrt(8) for k in range(8)]
        for actual, wanted in zip(state, expected):
            self.assertAlmostEqual(actual.real, wanted.real, places=10)
            self.assertAlmostEqual(actual.imag, wanted.imag, places=10)
            self.assertAlmostEqual(abs(actual) ** 2, 1 / 8, places=10)
        self.assertAlmostEqual(sum(abs(a) ** 2 for a in state), 1, places=10)


if __name__ == "__main__":
    unittest.main()
