import fs from 'fs';
import path from 'path';

// Mapping for all 67 pause scenes across Batch 1 (Modules B1, B2, B3)
const ELEVATIONS = {
  // === B1/B1_02 ===
  "B1/B1_02/seg_02.json": {
    heading: "Scaling with the Imaginary Unit",
    lead: "Now, let's see what happens when we scale by the imaginary unit i. What is i times the vector one, i?"
  },
  "B1/B1_02/seg_03.json": {
    heading: "Expressing Vectors in Ket Notation",
    lead: "Now, let's test our understanding: how would you write the column vector zero point eight, minus zero point six using kets?"
  },
  "B1/B1_02/seg_04.json": {
    heading: "The Nature of Quantum Superposition",
    lead: "Before moving ahead, consider this key conceptual question: is superposition mysterious mathematics?"
  },
  "B1/B1_02/seg_05.json": {
    heading: "Testing Linear Independence",
    lead: "Here is a crucial check: are the vectors one, one and two, two truly independent?"
  },
  "B1/B1_02/seg_06.json": {
    heading: "Counting Multi-Qubit Basis States",
    lead: "Notice how quickly dimension grows: what are the basis labels for three qubits?"
  },
  "B1/B1_02/seg_07.json": {
    heading: "Conjugate Symmetry of the Inner Product",
    lead: "Now, notice what happens when we reverse the order and compute the inner product of b with a."
  },
  "B1/B1_02/seg_08.json": {
    heading: "Normalising to Unit Length",
    lead: "Let's apply this directly: how would you normalise the vector three, four to unit length?"
  },
  "B1/B1_02/seg_09.json": {
    heading: "Non-Orthogonal States in Cryptography",
    lead: "Consider the physical consequence: why would quantum cryptography deliberately use overlapping states?"
  },
  "B1/B1_02/seg_10.json": {
    heading: "Measuring in an Alternative Basis",
    lead: "Now, predict what happens if we measure ket plus in the basis of ket plus and ket minus instead."
  },

  // === B1/B1_03 ===
  "B1/B1_03/seg_02.json": {
    heading: "Matrix Dimensions and Pauli X Action",
    lead: "Now, check what happens when Pauli X acts on ket one, and how large is a matrix acting on three qubits?"
  },
  "B1/B1_03/seg_03.json": {
    heading: "Action of the Hadamard Gate",
    lead: "Look closely at the matrix: what does the Hadamard gate H do when applied to ket one?"
  },
  "B1/B1_03/seg_04.json": {
    heading: "Commutation of Diagonal Gates",
    lead: "Consider the sequence of operations: does it matter whether we apply Z before S, or after?"
  },
  "B1/B1_03/seg_05.json": {
    heading: "Reversing a Sequence of Gates",
    lead: "Now, how would you undo the combined sequence of applying X followed by S?"
  },
  "B1/B1_03/seg_06.json": {
    heading: "Verifying Unitary Columns",
    lead: "Let's verify this together by eye: is the Hadamard matrix H truly unitary?"
  },
  "B1/B1_03/seg_07.json": {
    heading: "Information Preservation in Unitary Evolution",
    lead: "Think about this fundamental principle: could a unitary operation ever erase a bit of quantum information?"
  },
  "B1/B1_03/seg_08.json": {
    heading: "Testing for Hermitian Symmetry",
    lead: "Now, let's test another matrix: is the phase gate S Hermitian?"
  },
  "B1/B1_03/seg_09.json": {
    heading: "The Pauli Basis for One-Qubit Observables",
    lead: "Why are these specific four matrices so foundational across all of quantum computing?"
  },

  // === B1/B1_04 ===
  "B1/B1_04/seg_02.json": {
    heading: "Eigenstate Verification for Pauli Z",
    lead: "Now, let's test our understanding: is the state ket plus an eigenvector of Pauli Z?"
  },
  "B1/B1_04/seg_03.json": {
    heading: "Solving the Characteristic Equation",
    lead: "Can you find the eigenvalues of Pauli Z using the exact same characteristic determinant method?"
  },
  "B1/B1_04/seg_04.json": {
    heading: "The Physical Need for Normalisation",
    lead: "Why is it essential that we divide eigenvectors by their total geometric length?"
  },
  "B1/B1_04/seg_05.json": {
    heading: "Measuring Pauli X on Ket Plus",
    lead: "Now, anticipate the experimental result: what happens if we measure observable X on the state ket plus?"
  },
  "B1/B1_04/seg_06.json": {
    heading: "Indexing Multi-Qubit Tensor Products",
    lead: "Notice the binary order: which two-qubit state combination does the third vector entry represent?"
  },
  "B1/B1_04/seg_07.json": {
    heading: "Factoring a Tensor Product State",
    lead: "Can we factor this state: is the vector with four equal entries of one half a separable product?"
  },
  "B1/B1_04/seg_08.json": {
    heading: "Exponential Scaling of Joint State Spaces",
    lead: "Consider the scale of Hilbert space: how many matrix entries are needed to describe just ten qubits?"
  },

  // === B2/B2_01 ===
  "B2/B2_01/seg_02.json": {
    heading: "Calculating Event Probabilities",
    lead: "Now, let's calculate a foundational check: what is the probability of rolling an even number on a fair die?"
  },
  "B2/B2_01/seg_03.json": {
    heading: "Complementary Outcomes in Superposition",
    lead: "Notice the key question: for the product state ket plus ket plus, what is the chance of observing at least one one?"
  },
  "B2/B2_01/seg_04.json": {
    heading: "Detecting Normalisation Violations",
    lead: "Suppose an experimental run yields amplitudes of zero point six, zero point six, zero point four, and zero point two. Is this a valid state?"
  },
  "B2/B2_01/seg_05.json": {
    heading: "Distinguishing Classical Correlation from Quantum Links",
    lead: "Notice this subtle question: do correlated hardware readings by themselves prove a quantum link?"
  },
  "B2/B2_01/seg_06.json": {
    heading: "Conditional Independence in Product States",
    lead: "Now, compare that with a separable product state: what is the conditional probability for ket plus ket plus?"
  },
  "B2/B2_01/seg_07.json": {
    heading: "Parity Assignment of Two-Qubit States",
    lead: "Notice the assigned parity value: what value does the bitstring one-one receive?"
  },
  "B2/B2_01/seg_08.json": {
    heading: "Calculating Expectation Values",
    lead: "Here is a concrete check: what is the true expectation value of rolling a fair six-sided die?"
  },
  "B2/B2_01/seg_09.json": {
    heading: "Statistical Scaling with Sample Size",
    lead: "Predict how precision improves: what happens to our statistical uncertainty when we collect four times as many runs?"
  },
  "B2/B2_01/seg_10.json": {
    heading: "Incompatibility of Non-Commuting Observables",
    lead: "Can observables Z and X ever be measured simultaneously in the exact same physical run?"
  },

  // === B2/B2_02 ===
  "B2/B2_02/seg_02.json": {
    heading: "Weight of Prior versus New Evidence",
    lead: "Consider how Bayesian updating behaves: does every measurement outcome change our belief by the same amount?"
  },
  "B2/B2_02/seg_03.json": {
    heading: "Calculating the Posterior Probability",
    lead: "Now, let's compute the posterior: what is the chance the qubit was truly one, given that the readout registered one?"
  },
  "B2/B2_02/seg_04.json": {
    heading: "Avoiding the Base-Rate Fallacy",
    lead: "Notice what happens when the prior is tiny: what if the true state prior were only one percent?"
  },
  "B2/B2_02/seg_05.json": {
    heading: "Sequential Bayesian Belief Updating",
    lead: "Suppose after our first reading our updated belief is zero point six eight, and the device reads one again. What is our new posterior?"
  },
  "B2/B2_02/seg_06.json": {
    heading: "Evaluating Small-Sample Shot Noise",
    lead: "Suppose we observe seven zeros in ten shots. Should we conclude the true underlying probability is zero point seven?"
  },
  "B2/B2_02/seg_07.json": {
    heading: "Correcting Systematic Readout Bias",
    lead: "Which specific kind of physical hardware error does Bayes-style readout error mitigation target?"
  },
  "B2/B2_02/seg_08.json": {
    heading: "Interpreting Statistical Confidence Intervals",
    lead: "Look at the computed confidence interval: could the true underlying physical parameter be zero point five five?"
  },
  "B2/B2_02/seg_09.json": {
    heading: "Shot Budgeting for Error Reduction",
    lead: "Now, calculate the shot requirement: how many more shots does it take to cut our error bar in half?"
  },
  "B2/B2_02/seg_10.json": {
    heading: "Optimizing Hardware Shot Allocation",
    lead: "Why is it so critical to plan our shot budget carefully before running jobs on real quantum hardware?"
  },

  // === B3/B3_01 ===
  "B3/B3_01/seg_02.json": {
    heading: "Energy Scaling in Planck's Relation",
    lead: "Now, apply Planck's relation: if we double the frequency of electromagnetic radiation, what happens to the energy of each quantum?"
  },
  "B3/B3_01/seg_03.json": {
    heading: "Threshold Frequency in Photoelectric Emission",
    lead: "Suppose blue light is above a metal's threshold frequency and red light is below it. Which one ejects electrons: dim blue or intense red?"
  },
  "B3/B3_01/seg_04.json": {
    heading: "Resonant Driving of Quantum Transitions",
    lead: "Why must microwave control pulses be tuned so precisely to the qubit's transition frequency?"
  },
  "B3/B3_01/seg_05.json": {
    heading: "Which-Way Measurement and Decoherence",
    lead: "Anticipate the physical outcome: what happens if detectors record exactly which slit each particle passes through?"
  },
  "B3/B3_01/seg_06.json": {
    heading: "Superposition versus Classical Ignorance",
    lead: "Suppose someone claims that a qubit in superposition is really zero or one and we simply don't know yet. Is that claim correct?"
  },
  "B3/B3_01/seg_07.json": {
    heading: "Quantum Amplitudes versus Classical Probabilities",
    lead: "Notice the stark contrast: what would ordinary classical probabilities predict for these two paths?"
  },
  "B3/B3_01/seg_08.json": {
    heading: "The Hadamard Gate as an Interferometer",
    lead: "In what precise physical sense does the Hadamard gate act just like a double-slit interferometer?"
  },
  "B3/B3_01/seg_09.json": {
    heading: "Amplifying Success Through Repetition",
    lead: "Suppose an algorithm yields the correct output with probability two thirds. Is that single result useful?"
  },

  // === B3/B3_02 ===
  "B3/B3_02/seg_02.json": {
    heading: "Verifying State Normalisation with Complex Amplitudes",
    lead: "Now, test this state vector: is the column zero point six, zero point eight i a valid quantum state?"
  },
  "B3/B3_02/seg_03.json": {
    heading: "Reversibility of Unitary Transformations",
    lead: "Why is it mathematically impossible for any unitary operation to delete or erase information?"
  },
  "B3/B3_02/seg_04.json": {
    heading: "Post-Measurement State Collapse",
    lead: "Suppose we measure a state and obtain outcome one. What happens if we measure the qubit again immediately?"
  },
  "B3/B3_02/seg_05.json": {
    heading: "Dimension of Composite Hilbert Spaces",
    lead: "Now, calculate the joint Hilbert space dimension: what is the total dimension of three combined qubits?"
  },
  "B3/B3_02/seg_06.json": {
    heading: "Deterministic Evolution in Closed Systems",
    lead: "What information is fundamentally required to predict the exact future state of any closed quantum system?"
  },
  "B3/B3_02/seg_07.json": {
    heading: "Eigenvalues as Measurable Energy Levels",
    lead: "If we measure this physical qubit's energy, what discrete numerical results can our detector observe?"
  },
  "B3/B3_02/seg_08.json": {
    heading: "The Core Challenge of Quantum Engineering",
    lead: "What is much of quantum engineering and hardware design really fighting to accomplish?"
  },
  "B3/B3_02/seg_09.json": {
    heading: "Pulse Timing and Over-Rotation Errors",
    lead: "Predict the systematic error: what happens to our quantum gate if a microwave control pulse lasts five percent too long?"
  },
  "B3/B3_02/seg_10.json": {
    heading: "Stationary States Under Free Evolution",
    lead: "Suppose a qubit in state ket zero sits idle in the processor for an interval. What will we measure afterwards?"
  },

  // === B3/B3_03 ===
  "B3/B3_03/seg_02.json": {
    heading: "Consecutive Measurements in the Same Basis",
    lead: "Suppose ket plus was measured and yielded outcome one. What does an immediate second measurement in the same basis produce?"
  },
  "B3/B3_03/seg_03.json": {
    heading: "The Uncertainty Principle and Incompatible Observables",
    lead: "Can a qubit ever possess simultaneously definite values for both Pauli X and Pauli Z observables?"
  },
  "B3/B3_03/seg_04.json": {
    heading: "State Vector Length and Observable Bounds",
    lead: "If the Z expectation value is zero point six and the Y expectation value is zero, how large can the X expectation value be?"
  },
  "B3/B3_03/seg_05.json": {
    heading: "Error Detection Rates in Quantum Key Distribution",
    lead: "Why is the eavesdropping error rate in BB84 about twenty-five percent, rather than fifty percent?"
  },
  "B3/B3_03/seg_06.json": {
    heading: "The DiVincenzo Criteria for Physical Qubits",
    lead: "What fundamental physical capabilities does a system require to function as a viable quantum processor qubit?"
  },
  "B3/B3_03/seg_07.json": {
    heading: "Sequential Stern-Gerlach State Preparation",
    lead: "Predict the sequence: if we measure spin along z, then along x, and then along z again, what happens to the state?"
  },
  "B3/B3_03/seg_08.json": {
    heading: "Qubit Selection for Quantum Networking",
    lead: "Which physical qubit implementation would you select to transmit quantum information across cities?"
  },
  "B3/B3_03/seg_09.json": {
    heading: "Leakage Errors Beyond the Computational Subspace",
    lead: "Why does qubit leakage beyond the computational subspace cause such severe concern for hardware error correction teams?"
  }
};

let elevatedCount = 0;

for (const [key, mapping] of Object.entries(ELEVATIONS)) {
  const filePath = path.join('course_content', key);
  if (!fs.existsSync(filePath)) {
    console.warn(`File not found: ${filePath}`);
    continue;
  }
  const data = JSON.parse(fs.readFileSync(filePath, 'utf-8'));
  let changed = false;

  data.scenes.forEach((scene) => {
    const isPause = /pause/i.test(scene.heading || '') || /pause/i.test(scene.narration || '') || scene.type === 'pause_question';
    if (isPause) {
      // 1. Update heading
      scene.heading = mapping.heading;

      // 2. Update narration: strip the leading "Pause: ... ?" or "Pause and compute: ... ?" and replace with natural lead
      let narrative = scene.narration;
      // Extract the rest of the narration after the first question
      const match = narrative.match(/^pause(?:\s+and\s+\w+)?:\s*([^?]+?\?)\s*([\s\S]+)$/i) ||
                    narrative.match(/^(?:notice the key question|notice the question|notice the check):\s*([^?]+?\?)\s*([\s\S]+)$/i);
      
      if (match) {
        const question = match[1].trim();
        const remainder = match[2].trim();
        scene.narration = `${mapping.lead} ${remainder}`;
      } else {
        // Fallback replacement of "Pause: "
        scene.narration = scene.narration.replace(/^pause(?:\s+and\s+\w+)?:\s*/i, `${mapping.lead} `);
      }

      changed = true;
      elevatedCount++;
    }
  });

  if (changed) {
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2) + '\n', 'utf-8');
    console.log(`✨ Elevated: ${key} -> "${mapping.heading}"`);
  }
}

console.log(`\n🎉 Successfully elevated ${elevatedCount} scenes across Batch 1 classes!`);
