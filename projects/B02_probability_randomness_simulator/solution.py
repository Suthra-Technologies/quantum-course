"""Reference Solution: B02 Probability and Randomness Simulator."""
import numpy as np

def expectation_and_variance(values: np.ndarray, probs: np.ndarray) -> tuple[float, float]:
    mean = float(np.sum(values * probs))
    var = float(np.sum((values ** 2) * probs) - mean ** 2)
    return mean, var

def bayes_readout_posterior(prior_one: float, accuracy: float, observed_one: bool) -> float:
    p1 = prior_one
    p0 = 1.0 - p1
    if observed_one:
        num = accuracy * p1
        den = num + (1.0 - accuracy) * p0
    else:
        num = (1.0 - accuracy) * p1
        den = num + accuracy * p0
    return float(num / den)

def standard_error(p: float, shots: int) -> float:
    return float(np.sqrt(p * (1.0 - p) / shots))

if __name__ == "__main__":
    vals = np.array([1.0, -1.0])
    probs = np.array([0.8, 0.2])
    print("Pauli-Z (E, Var):", expectation_and_variance(vals, probs))
    print("Bayes P(1|obs=1, prior=0.5, acc=0.95):", bayes_readout_posterior(0.5, 0.95, True))
    print("SE (p=0.5, N=2500):", standard_error(0.5, 2500))
