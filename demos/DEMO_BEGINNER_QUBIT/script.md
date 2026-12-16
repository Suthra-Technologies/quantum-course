# Narration script — Classical Bits vs Qubits

1. [title] Welcome to the first class. We compare classical bits with quantum bits and state our four goals.

2. [comparison] A bit is the smallest classical unit, always exactly 0 or exactly 1. A qubit is its quantum analogue, written α|0⟩+β|1⟩ with amplitudes α and β. Measurement reads the qubit and yields a single bit. Probability equals the squared magnitude of an amplitude.

3. [steps] Check a state’s validity. Compute |α|², compute |β|², add them; if the sum is one, the state is normalised.

4. [bar_chart] Pause and predict: prepare √0.3|0⟩+√0.7|1⟩ and measure a thousand times. Expect about three hundred zeros and seven hundred ones.

5. [slide] Recall: a bit is fixed 0 or 1; a qubit holds amplitudes, and measurement fixes the outcome.

6. [comparison] They are 0.36 and 0.64. We will write, check, predict probabilities, and explain collapse. What does a qubit represent? Look at the table comparing a classical bit and a quantum system.

7. [slide] A bit is always exactly zero or exactly one. A qubit is a vector written α|0⟩+β|1⟩, where α and β are amplitudes. An analogy is a familiar picture that helps build intuition without changing the formal definition.

8. [comparison] Think of a spinner that can point anywhere around a circle. The hidden direction encodes the amplitudes. When we look, the spinner shows either the red sector for zero or the blue sector for one, and the original direction disappears.

9. [bar_chart] Pause and predict: with amplitudes √0.3 and √0.7, what fraction of zeros appears in a thousand measurements? The chart shows 0.3 for zero and 0.7 for one, so about three hundred zeros and seven hundred ones. A qubit provides a random bit and the amplitudes disappear after reading.

10. [slide] First we define three terms. Normalisation means |α|² + |β|² equals one. Magnitude, written |z|, is a complex number’s length. Squared magnitude |z|² is that length squared and gives the probability contribution.

11. [math_formula] Now we state the normalisation rule formally. For any qubit state α|0⟩ plus β|1⟩, the squared magnitudes must satisfy |α|² plus |β|² equals one. This guarantees probabilities add to one.

12. [steps] Example one: α equals one over root two, β equals i over root two. |α|² = 0.5, |β|² = 0.5 because |i| = 1. Sum = 1, so the state is valid.

13. [steps] Example two: α = 0.8, β = 0.8. |α|² = 0.64, |β|² = 0.64. Sum = 1.28. Does this equal one? No, it exceeds one, so the vector is not normalised.

14. [steps] Remember: a qubit state is valid only when |α|² + |β|² = 1. This ensures the two probabilities sum to one. Any non‑normalised vector must be rescaled.

15. [bar_chart] We prepared the qubit in state √0.3|0⟩ + √0.7|1⟩. What probability do we expect for outcome zero? The left bar shows 0.3, the right bar 0.7. Measurement always returns either 0 or 1.

16. [slide] A shot is one preparation of the qubit followed by a measurement. A count records how many times a particular outcome appears over many shots.

17. [steps] First, square √0.3 to get probability 0.3. Multiply by one thousand shots, giving three hundred counts. Next, square √0.7 to get probability 0.7. Multiply by one thousand, giving seven hundred counts.

18. [bar_chart] Pause and predict: after one thousand shots, how many zeros? The chart shows three hundred zeros and seven hundred ones.

19. [steps] We turned amplitudes into probabilities by squaring, then into expected counts by multiplying by the number of shots. Remember, each measurement gives a single classical bit and erases the original amplitudes.

20. [slide] We turned amplitudes into probabilities by squaring, then into expected counts by multiplying by the number of shots. Now we define terms needed for reading a qubit. Collapse means the state changes to the state observed in measurement. The observed outcome is the classical bit, either zero or one, from that measurement.

21. [steps] First write the state as 0.6|0⟩ + 0.8|1⟩. Suppose the measurement reports outcome one. Collapse then forces the qubit into the basis state |1⟩. Those amplitudes disappear after this read.

22. [comparison] Pause and predict: after measuring and getting zero, what state does the qubit occupy? The answer is |0⟩; if the outcome had been one, the state would be |1⟩.

23. [math_formula] Measuring a qubit replaces its amplitudes with the observed outcome state. Thus the amplitudes are lost, and the new state is |0⟩ or |1⟩.

24. [slide] Measuring a qubit replaces its amplitudes with the observed outcome, leaving |0⟩ or |1⟩. How does this differ from a bit?

25. [steps] A bit is only 0 or 1. A qubit is α|0⟩ + β|1⟩. Normalisation: |α|² + |β|² = 1. Measurement collapses to the observed outcome.

26. [bar_chart] Pause: for √0.3|0⟩ + √0.7|1⟩, probabilities are 0.3 for zero and 0.7 for one.

27. [outro] Next we will learn how to prepare qubit states deliberately, and why choosing amplitudes matters for experiments.
