"""Reference Solution: B05 Intelligent Optimization Playground."""
import numpy as np

def gradient_descent(grad_fn, theta0: float, lr: float = 0.1, steps: int = 20) -> list[float]:
    traj = [float(theta0)]
    theta = float(theta0)
    for _ in range(steps):
        theta = theta - lr * float(grad_fn(theta))
        traj.append(theta)
    return traj

def parameter_shift_grad(f, theta: float) -> float:
    return float((f(theta + np.pi / 2) - f(theta - np.pi / 2)) / 2.0)

if __name__ == "__main__":
    f = lambda t: 1.0 - np.cos(t)
    traj = gradient_descent(lambda t: parameter_shift_grad(f, t), 2.0, lr=0.2, steps=25)
    print("Final theta:", round(traj[-1], 5), "Final cost:", round(f(traj[-1]), 6))
