"""Student Starter: B02 Probability and Randomness Simulator."""
import numpy as np

def expectation_and_variance(values: np.ndarray, probs: np.ndarray) -> tuple[float, float]:
    """Return (E[X], Var(X)) for a discrete distribution."""
    # TODO: compute mean and variance
    raise NotImplementedError

def bayes_readout_posterior(prior_one: float, accuracy: float, observed_one: bool) -> float:
    """Compute P(true=1 | observed) for symmetric readout accuracy."""
    # TODO: apply Bayes' theorem
    raise NotImplementedError

def standard_error(p: float, shots: int) -> float:
    """Compute Bernoulli standard error sqrt(p*(1-p)/shots)."""
    # TODO: return SE
    raise NotImplementedError
