import fs from 'fs';
import path from 'path';

const DATA_DIR = path.resolve('frappy lms/docker/charan_lms/charan_lms/data');

// Import existing or defined modules 0, 1, 2 and append 3, 4, 5, 6, 7
const rawM0to2 = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'beginner_program_curriculum.json'), 'utf-8'));

const M3 = {
  moduleId: "M3",
  code: "M3",
  title: "Qubits and Quantum Mechanics",
  description: "Dive deep into the physical and mathematical model of a qubit: superposition, state vectors, the Bloch sphere geometry, relative phase, and measurements across diverse bases.",
  durationHours: 5,
  topics: [
    {
      topicId: "M3_01",
      title: "Classical Bits vs Qubits & Superposition",
      minutes: 25,
      objectives: [
        "Contrast discrete binary states {0, 1} with continuous state vectors in C².",
        "Formulate a general superposition |ψ⟩ = α|0⟩ + β|1⟩.",
        "Verify state vector normalization: |α|² + |β|² = 1."
      ],
      recap: [
        "A classical bit is deterministically 0 or 1; a qubit is a unit vector in C².",
        "Superposition coefficients α and β are complex amplitudes.",
        "Measurement collapses the continuous superposition into a single discrete classical bit."
      ],
      body: `<p>A classical bit is a switch that is deterministically either 0 or 1. A <strong>qubit</strong> (quantum bit) is a two-level quantum system represented as a unit vector in $\\mathbb{C}^2$:</p>
<p>$$|\\psi\\rangle = \\alpha |0\\rangle + \\beta |1\\rangle, \\quad \\alpha, \\beta \\in \\mathbb{C}$$</p>
<p>where the amplitudes satisfy the normalization condition $|\\alpha|^2 + |\\beta|^2 = 1$. When measured in the computational basis, outcome 0 occurs with probability $P(0) = |\\alpha|^2$ and outcome 1 with probability $P(1) = |\\beta|^2$.</p>`,
      quiz: [
        { q: "A qubit has state |ψ⟩ = 0.6|0⟩ + β|1⟩. What is the value of |β|?", options: ["0.4", "0.64", "0.8", "0.36"], correct: 2, why: "Normalization requires |α|² + |β|² = 1. 0.36 + |β|² = 1 ⇒ |β|² = 0.64 ⇒ |β| = 0.8." },
        { q: "How many classical bits of information can be extracted from a single projective measurement of one qubit?", options: ["Exactly 1 bit", "2 bits", "Infinitely many bits", "0 bits"], correct: 0, why: "Holevo's theorem and the Born rule dictate that one projective measurement of a single qubit yields at most 1 classical bit (0 or 1)." },
        { q: "What does the state vector (|0⟩ + |1⟩)/√2 yield when measured 1,000 times in the computational basis?", options: ["Always 0", "Always 1", "Approximately 500 zeros and 500 ones", "No results"], correct: 2, why: "P(0) = |1/√2|² = 0.5, P(1) = 0.5. Over 1,000 shots, counts cluster around 500 each." },
        { q: "Can a qubit's amplitudes α and β be complex numbers with non-zero imaginary parts?", options: ["No, only real numbers are permitted", "Yes, quantum amplitudes are inherently complex numbers", "Only when cooled below 1 Kelvin", "Only during circuit execution"], correct: 1, why: "Quantum state vectors exist in a complex Hilbert space; α and β are complex numbers." },
        { q: "What happens to the state |ψ⟩ = α|0⟩ + β|1⟩ immediately after a measurement returns 0?", options: ["It remains in superposition α|0⟩ + β|1⟩", "It collapses to |0⟩", "It resets to |1⟩", "It is destroyed completely"], correct: 1, why: "Projective measurement causes the state to collapse to the observed eigenstate |0⟩." }
      ]
    },
    {
      topicId: "M3_02",
      title: "The Bloch Sphere Geometric Representation",
      minutes: 30,
      objectives: [
        "Map a general single-qubit state to spherical coordinates (θ, ϕ) on the Bloch sphere.",
        "Identify the cardinal states |0⟩, |1⟩, |+⟩, |-⟩, |i⟩, and |-i⟩ on the sphere.",
        "Explain why antipodal (opposite) points on the Bloch sphere correspond to orthogonal quantum states."
      ],
      recap: [
        "|ψ⟩ = cos(θ/2)|0⟩ + e^{iϕ}sin(θ/2)|1⟩ represents a point on the unit sphere.",
        "North pole is |0⟩ (θ = 0), South pole is |1⟩ (θ = π).",
        "Opposite points on the Bloch sphere are orthogonal in Hilbert space: angle on sphere is 2x angle in Hilbert space."
      ],
      body: `<p>Every pure single-qubit state can be parameterized up to a global phase as:</p>
<p>$$|\\psi\\rangle = \\cos\\left(\\frac{\\theta}{2}\\right)|0\\rangle + e^{i\\phi}\\sin\\left(\\frac{\\theta}{2}\\right)|1\\rangle$$</p>
<p>where $0 \\le \\theta \\le \\pi$ is the polar angle and $0 \\le \\phi < 2\\pi$ is the azimuthal angle. This forms the unit <strong>Bloch sphere</strong>.</p>`,
      quiz: [
        { q: "Which state is located at the North pole (θ = 0) of the Bloch sphere?", options: ["|0⟩", "|1⟩", "|+⟩", "|-⟩"], correct: 0, why: "When θ = 0, cos(0) = 1 and sin(0) = 0, yielding the computational state |0⟩." },
        { q: "Which state is located at the South pole (θ = π) of the Bloch sphere?", options: ["|0⟩", "|1⟩", "|+⟩", "|-⟩"], correct: 1, why: "When θ = π, cos(π/2) = 0 and sin(π/2) = 1, yielding |1⟩." },
        { q: "What is the physical relationship between two states located at antipodal (opposite) points on the Bloch sphere?", options: ["They are identical states", "They are mutually orthogonal: ⟨u|v⟩ = 0", "They are entangled", "They have equal energy"], correct: 1, why: "Antipodal points on the Bloch sphere correspond to orthogonal state vectors in Hilbert space." },
        { q: "A state on the equator of the Bloch sphere has polar angle θ = π/2. What is the probability of measuring 0?", options: ["0.25", "0.50", "0.75", "1.00"], correct: 1, why: "P(0) = cos²(θ/2) = cos²(π/4) = (1/√2)² = 0.50." },
        { q: "What state corresponds to θ = π/2 and ϕ = 0 (positive X-axis)?", options: ["|+⟩ = (|0⟩ + |1⟩)/√2", "|-⟩ = (|0⟩ - |1⟩)/√2", "|i⟩ = (|0⟩ + i|1⟩)/√2", "|0⟩"], correct: 0, why: "cos(π/4)|0⟩ + e^{i0}sin(π/4)|1⟩ = (|0⟩ + |1⟩)/√2 = |+⟩." }
      ]
    },
    {
      topicId: "M3_03",
      title: "Global vs Relative Phase Dynamics",
      minutes: 25,
      objectives: [
        "Distinguish between physically unobservable global phase and observable relative phase.",
        "Demonstrate why e^{iγ}|ψ⟩ produces identical measurement statistics to |ψ⟩.",
        "Show how relative phase produces observable interference fringes."
      ],
      recap: [
        "Global phase e^{iγ} cancels in all probability calculations: |e^{iγ}α|² = |α|².",
        "Relative phase between |0⟩ and |1⟩ alters measurement outcomes in non-computational bases.",
        "Quantum gates manipulate relative phases to steer interference."
      ],
      body: `<p>A phase factor multiplying the entire state vector, $|\psi'\\rangle = e^{i\\gamma}|\\psi\\rangle$, is called a <strong>global phase</strong>. Since $|e^{i\\gamma}| = 1$, the expectation value of any observable $A$ satisfies:</p>
<p>$$\\langle \\psi' | A | \\psi' \\rangle = e^{-i\\gamma} \\langle \\psi | A | \\psi \\rangle e^{i\\gamma} = \\langle \\psi | A | \\psi \\rangle$$</p>`,
      quiz: [
        { q: "What happens to measurement probabilities if a state vector is multiplied by a global phase e^{iγ}?", options: ["All probabilities flip", "Nothing: all probabilities and expectation values remain completely unchanged", "The probability of 1 is halved", "The state becomes unphysical"], correct: 1, why: "Because |e^{iγ}| = 1, global phases cancel in all probability and expectation value calculations." },
        { q: "Consider |+⟩ = (|0⟩ + |1⟩)/√2 and |-⟩ = (|0⟩ - |1⟩)/√2. What is the relative phase between |0⟩ and |1⟩ in |-⟩?", options: ["0 radians", "π/2 radians (90°)", "π radians (180°)", "2π radians"], correct: 2, why: "-1 = e^{iπ}, so the relative phase is π radians (180°)." },
        { q: "Can a measurement in the computational (Z) basis distinguish between |+⟩ and |-⟩?", options: ["Yes, |+⟩ always gives 0 and |-⟩ always gives 1", "No, both give 0 and 1 with equal 50% probability in the Z basis", "Yes, |+⟩ gives no counts", "Only if measured 10,000 times"], correct: 1, why: "In the Z basis, |⟨0|+⟩|² = 0.5 and |⟨0|-⟩|² = 0.5. They are indistinguishable in Z; an X-basis measurement is required." },
        { q: "Which measurement basis perfectly distinguishes |+⟩ and |-⟩ with 100% certainty?", options: ["The Z basis", "The X basis", "The Y basis", "No measurement can distinguish them"], correct: 1, why: "|+⟩ and |-⟩ are the eigenstates of the Pauli X operator, corresponding to eigenvalues +1 and -1." },
        { q: "What quantum gate transforms the computational basis into the Hadamard (X) basis?", options: ["Pauli X", "Hadamard gate H", "Pauli Z", "Phase gate S"], correct: 1, why: "H|0⟩ = |+⟩ and H|1⟩ = |-⟩." }
      ]
    },
    {
      topicId: "M3_04",
      title: "Measurement in Computational & Non-Computational Bases",
      minutes: 25,
      objectives: [
        "Perform measurements in the Z basis, X basis, and Y basis.",
        "Construct change-of-basis circuits using single-qubit gates before measurement.",
        "Calculate expectation values ⟨X⟩, ⟨Y⟩, and ⟨Z⟩ from shot counts."
      ],
      recap: [
        "Physical quantum hardware natively measures in the computational (Z) basis.",
        "To measure in the X basis: apply Hadamard H, then measure in Z.",
        "To measure in the Y basis: apply S† followed by H, then measure in Z."
      ],
      body: `<p>Standard quantum processors measure qubits in the computational basis $\{|0\\rangle, |1\\rangle\}$. To measure in another basis, we rotate the state into the computational basis prior to readout.</p>`,
      quiz: [
        { q: "How do you measure a qubit in the X basis using hardware that only supports Z-basis readout?", options: ["Apply Pauli X before measurement", "Apply Hadamard H before measurement", "Apply Pauli Z before measurement", "Invert the classical register"], correct: 1, why: "Applying H rotates the X-basis states |+⟩ and |-⟩ into the Z-basis states |0⟩ and |1⟩." },
        { q: "In an experiment with 1,000 shots measuring in the Z basis, you observe 300 zeros and 700 ones. What is ⟨Z⟩?", options: ["+0.4", "-0.4", "+0.3", "-0.7"], correct: 1, why: "⟨Z⟩ = (counts(0) - counts(1)) / total = (300 - 700) / 1000 = -0.4." },
        { q: "What are the eigenstates of the Pauli Y matrix?", options: ["{|0⟩, |1⟩}", "{|+⟩, |-⟩}", "{|i⟩ = (|0⟩ + i|1⟩)/√2, |-i⟩ = (|0⟩ - i|1⟩)/√2}", "{[1, 1], [1, -1]}"], correct: 2, why: "Y|i⟩ = +1|i⟩ and Y|-i⟩ = -1|-i⟩." },
        { q: "If a qubit is in state |0⟩, what is its expectation value ⟨X⟩?", options: ["1", "-1", "0", "1/2"], correct: 2, why: "⟨0|X|0⟩ = ⟨0|1⟩ = 0." },
        { q: "For any pure single-qubit state, what is the value of ⟨X⟩² + ⟨Y⟩² + ⟨Z⟩²?", options: ["0", "1", "2", "3"], correct: 1, why: "For a pure state on the surface of the Bloch sphere, the Bloch vector length is exactly 1." }
      ]
    }
  ],
  assessment: [
    { q: "A qubit α|0⟩ + β|1⟩ has α = 0.6. What is |β|?", options: ["0.4", "0.64", "0.8", "0.36"], correct: 2, why: "|β|² = 1 - 0.36 = 0.64, so |β| = 0.8." },
    { q: "How many classical bits does one measurement of a single qubit yield?", options: ["One", "Two", "Infinitely many", "None"], correct: 0, why: "One projective measurement returns one classical bit (0 or 1)." },
    { q: "The state |+⟩ = (|0⟩ + |1⟩)/√2 is measured in the Z basis. What is P(1)?", options: ["0", "0.5", "1/√2", "1"], correct: 1, why: "|⟨1|+⟩|² = |1/√2|² = 0.5." },
    { q: "A Bloch-sphere state has polar angle θ = 120°. What is P(0) = cos²(θ/2)?", options: ["0.75", "0.5", "0.25", "0"], correct: 2, why: "cos²(60°) = (1/2)² = 0.25." },
    { q: "What does a global phase change about a qubit's measurement results?", options: ["It flips 0 and 1", "Nothing: every probability stays the same", "It halves the probability of 1", "It moves the state to the equator"], correct: 1, why: "|e^{iγ}| = 1, leaving all probabilities identical." },
    { q: "The state 0.8|0⟩ - 0.6i|1⟩ is measured 1,000 times. About how many results are 1?", options: ["600", "640", "360", "400"], correct: 2, why: "P(1) = |-0.6i|² = 0.36, so about 360 ones." },
    { q: "Which single gate equals the product H·X·H?", options: ["X", "Y", "Z", "H"], correct: 2, why: "Hadamard rotates the X basis to the Z basis: HXH = Z." },
    { q: "What is the result of applying Pauli X to |+⟩?", options: ["|+⟩", "|-⟩", "|0⟩", "|1⟩"], correct: 0, why: "X|+⟩ = X(|0⟩+|1⟩)/√2 = (|1⟩+|0⟩)/√2 = |+⟩." },
    { q: "What is the result of applying Pauli X to |-⟩?", options: ["|+⟩", "-|-⟩", "|-⟩", "-|+⟩"], correct: 1, why: "X|-⟩ = X(|0⟩-|1⟩)/√2 = (|1⟩-|0⟩)/√2 = -|-⟩." },
    { q: "What is the Bloch vector for the state |0⟩?", options: ["[0, 0, 1]", "[0, 0, -1]", "[1, 0, 0]", "[-1, 0, 0]"], correct: 0, why: "⟨X⟩=0, ⟨Y⟩=0, ⟨Z⟩=1." },
    { q: "What is the Bloch vector for the state |1⟩?", options: ["[0, 0, 1]", "[0, 0, -1]", "[0, 1, 0]", "[0, -1, 0]"], correct: 1, why: "⟨X⟩=0, ⟨Y⟩=0, ⟨Z⟩=-1." },
    { q: "What is the Bloch vector for the state |+⟩?", options: ["[1, 0, 0]", "[-1, 0, 0]", "[0, 1, 0]", "[0, 0, 1]"], correct: 0, why: "⟨X⟩=1, ⟨Y⟩=0, ⟨Z⟩=0." },
    { q: "What is the Bloch vector for the state |-⟩?", options: ["[1, 0, 0]", "[-1, 0, 0]", "[0, -1, 0]", "[0, 0, -1]"], correct: 1, why: "⟨X⟩=-1, ⟨Y⟩=0, ⟨Z⟩=0." },
    { q: "What is the Bloch vector for the state |i⟩ = (|0⟩ + i|1⟩)/√2?", options: ["[0, 1, 0]", "[0, -1, 0]", "[1, 0, 0]", "[0, 0, 1]"], correct: 0, why: "⟨X⟩=0, ⟨Y⟩=1, ⟨Z⟩=0." },
    { q: "Can a quantum state have a Bloch vector of length greater than 1?", options: ["Yes, for entangled states", "No, pure states have length 1 and mixed states have length < 1", "Yes, when pumped with lasers", "Only on 3-qubit systems"], correct: 1, why: "The maximum Bloch vector length is 1, representing pure quantum states." }
  ]
};

const M4 = {
  moduleId: "M4",
  code: "M4",
  title: "Quantum Gates and Circuit Fundamentals",
  description: "Construct single and multi-qubit quantum circuits. Master Pauli gates, rotations, Hadamard transformations, CNOT, entanglement generation (Bell states), and the No-Cloning theorem.",
  durationHours: 6,
  topics: [
    {
      topicId: "M4_01",
      title: "Single-Qubit Gates: Pauli, Hadamard & Rotations",
      minutes: 30,
      objectives: [
        "Apply Pauli X, Y, Z, Hadamard H, Phase S, and T gates to state vectors.",
        "Understand parameterized rotation gates Rx(θ), Ry(θ), and Rz(θ).",
        "Compose sequences of gates into composite unitary matrices."
      ],
      recap: [
        "Hadamard creates equal superpositions: H|0⟩ = |+⟩, H|1⟩ = |-⟩.",
        "S gate adds a π/2 phase (S = √Z); T gate adds a π/4 phase (T = √S).",
        "Rotations Rx, Ry, Rz correspond to rotations by angle θ around the respective Bloch sphere axes."
      ],
      body: `<p>Single-qubit quantum gates are $2 \\times 2$ unitary matrices. Fundamental gates include the Pauli gates, Hadamard $H$, Phase $S$, and continuous rotations.</p>`,
      quiz: [
        { q: "What is the matrix of the Hadamard gate H?", options: ["[ [1, 1], [1, -1] ] / √2", "[ [0, 1], [1, 0] ]", "[ [1, 0], [0, i] ]", "[ [1, 0], [0, -1] ]"], correct: 0, why: "H = 1/√2 * [1, 1; 1, -1]." },
        { q: "What is the relationship between the S gate and the Pauli Z gate?", options: ["S = Z²", "S² = Z", "S = Z†", "S = -Z"], correct: 1, why: "S = [1, 0; 0, i], so S² = Z." },
        { q: "What is the relationship between the T gate and the S gate?", options: ["T² = S", "T = S²", "T = S†", "T = 2S"], correct: 0, why: "T = [1, 0; 0, e^{iπ/4}], so T² = S." },
        { q: "If Ry(θ) acts on |0⟩, what angle θ produces the state |1⟩?", options: ["π/2", "π", "2π", "π/4"], correct: 1, why: "Ry(π)|0⟩ = [cos(π/2), -sin(π/2); sin(π/2), cos(π/2)] * [1, 0]^T = [0, 1]^T = |1⟩." },
        { q: "What is the matrix product H · H (or H²)?", options: ["I (Identity matrix)", "X", "Z", "-I"], correct: 0, why: "Hadamard is self-inverse: H² = I." }
      ]
    },
    {
      topicId: "M4_02",
      title: "Multi-Qubit Systems, Tensor Products & State Spaces",
      minutes: 25,
      objectives: [
        "Construct multi-qubit state vectors via the tensor product |ψ⟩ = |q0⟩ ⊗ |q1⟩.",
        "Understand exponential scaling: n qubits require a 2ⁿ-dimensional state vector.",
        "Represent standard computational basis states |00⟩, |01⟩, |10⟩, and |11⟩."
      ],
      recap: [
        "State space grows exponentially: 10 qubits = 1,024 amplitudes; 50 qubits ≈ 10¹⁵ amplitudes.",
        "Tensor product of state vectors: |0⟩ ⊗ |1⟩ = [0, 1, 0, 0]^T = |01⟩.",
        "Qiskit uses little-endian ordering: |qn-1 ... q1 q0⟩."
      ],
      body: `<p>Composite quantum systems live in the tensor product space $\\mathcal{H} = \\mathcal{H}_1 \\otimes \\dots \\otimes \\mathcal{H}_n$. For $n$ qubits, the state space dimension is $2^n$.</p>`,
      quiz: [
        { q: "What is the tensor product of |1⟩ and |0⟩, written as |10⟩?", options: ["[1, 0, 0, 0]^T", "[0, 1, 0, 0]^T", "[0, 0, 1, 0]^T", "[0, 0, 0, 1]^T"], correct: 2, why: "[0, 1]^T ⊗ [1, 0]^T = [0, 0, 1, 0]^T." },
        { q: "How many complex amplitudes describe the state of 30 qubits?", options: ["30", "60", "900", "2³⁰ ≈ 1.07 billion"], correct: 3, why: "The state space dimension is 2³⁰." },
        { q: "Why can classical computers not simulate large quantum computers with 100+ qubits?", options: ["Because quantum computers are made of gold", "Storing 2¹⁰⁰ amplitudes requires more memory than atoms in the observable universe", "Because Python cannot do matrix math", "Because circuits run backwards"], correct: 1, why: "Exponential state space growth (2ⁿ) exceeds classical limits." },
        { q: "What is the dimension of the operator matrix for an 8-qubit quantum circuit?", options: ["8x8", "16x16", "64x64", "256x256"], correct: 3, why: "2⁸ = 256, so the matrix is 256x256." },
        { q: "What state is formed by applying H to two qubits: (H|0⟩) ⊗ (H|0⟩)?", options: ["(|00⟩ + |11⟩)/√2", "(|00⟩ + |01⟩ + |10⟩ + |11⟩)/2", "|00⟩", "|11⟩"], correct: 1, why: "|+⟩ ⊗ |+⟩ = (|00⟩+|01⟩+|10⟩+|11⟩)/2." }
      ]
    },
    {
      topicId: "M4_03",
      title: "Quantum Entanglement & Bell State Generation",
      minutes: 30,
      objectives: [
        "Define quantum entanglement mathematically: states that cannot be factored as a product state.",
        "Generate the four maximally entangled Bell states using Hadamard and CNOT gates.",
        "Explain non-locality and contrast entanglement with classical correlation."
      ],
      recap: [
        "A state |ψ⟩ is entangled if |ψ⟩ ≠ |A⟩ ⊗ |B⟩.",
        "The canonical Bell state |Φ⁺⟩ = (|00⟩ + |11⟩)/√2 is created by H on control followed by CNOT.",
        "Measuring one entangled qubit instantaneously determines the state of the other."
      ],
      body: `<p>A multi-qubit state is <strong>entangled</strong> if it cannot be written as a product of single-qubit states.</p>`,
      quiz: [
        { q: "What circuit generates the Bell state |Φ⁺⟩ = (|00⟩ + |11⟩)/√2 from initial state |00⟩?", options: ["X on q0, then X on q1", "H on q0, followed by CNOT(0, 1)", "CNOT(0, 1), followed by H on q0", "H on both qubits"], correct: 1, why: "H on q0 creates (|00⟩+|10⟩)/√2. CNOT with control q0 produces (|00⟩+|11⟩)/√2." },
        { q: "Is the state (|00⟩ + |01⟩ + |10⟩ + |11⟩)/2 entangled or product?", options: ["Entangled", "Product state: |+⟩ ⊗ |+⟩", "Mixed state", "Invalid state"], correct: 1, why: "It factors as |+⟩ ⊗ |+⟩." },
        { q: "If you measure the first qubit of |Φ⁺⟩ and get 0, what does measuring the second qubit give?", options: ["0 with certainty", "1 with certainty", "0 or 1 with equal 50% probability", "Cannot be measured"], correct: 0, why: "Measuring 0 collapses the state to |00⟩." },
        { q: "What condition on amplitudes [a, b, c, d]^T indicates a two-qubit state is a product state?", options: ["ad = bc", "ad ≠ bc", "a + b + c + d = 0", "a = d and b = c"], correct: 0, why: "For product states, ad = bc." },
        { q: "Who famously called quantum entanglement 'spooky action at a distance'?", options: ["Albert Einstein", "Richard Feynman", "Niels Bohr", "Erwin Schrödinger"], correct: 0, why: "Albert Einstein." }
      ]
    },
    {
      topicId: "M4_04",
      title: "Two-Qubit Gates: CNOT, CZ, SWAP & Phase Kickback",
      minutes: 30,
      objectives: [
        "Construct truth tables and matrix representations for CNOT, CZ, and SWAP gates.",
        "Demonstrate the phenomenon of Phase Kickback when the target qubit is in an eigenstate.",
        "Use Toffoli (CCX) gates for reversible Boolean logic."
      ],
      recap: [
        "CNOT flips target qubit if and only if control qubit is 1.",
        "CZ applies a phase flip (-1) if and only if both qubits are 1.",
        "Phase Kickback: an eigenvalue from the target qubit is kicked back to the control qubit."
      ],
      body: `<p>Two-qubit gates are essential for creating entanglement and executing conditional logic.</p>`,
      quiz: [
        { q: "What is the output of a CNOT gate with input control = |1⟩ and target = |0⟩?", options: ["|00⟩", "|01⟩", "|10⟩", "|11⟩"], correct: 3, why: "Control is 1, so target flips to 1: |11⟩." },
        { q: "What is the output of a CNOT gate with input control = |0⟩ and target = |1⟩?", options: ["|00⟩", "|01⟩", "|10⟩", "|11⟩"], correct: 1, why: "Control is 0, target stays unchanged: |01⟩." },
        { q: "What is the action of a Controlled-Z (CZ) gate on the state |11⟩?", options: ["|11⟩", "-|11⟩", "|10⟩", "|00⟩"], correct: 1, why: "CZ applies a -1 phase factor if and only if both qubits are 1: CZ|11⟩ = -|11⟩." },
        { q: "In Phase Kickback, what state must the target qubit be in for CNOT to flip the control qubit's phase?", options: ["|0⟩", "|1⟩", "|+⟩", "|-⟩"], correct: 3, why: "X|-⟩ = -|-⟩, kicking -1 back to control." },
        { q: "How many CNOT gates are required to construct a SWAP gate between two qubits?", options: ["1", "2", "3", "4"], correct: 2, why: "Three alternating CNOT gates decompose a SWAP." }
      ]
    },
    {
      topicId: "M4_05",
      title: "The No-Cloning Theorem & Circuit Reversibility",
      minutes: 25,
      objectives: [
        "Prove the No-Cloning theorem using the linearity of unitary quantum mechanics.",
        "Explain why quantum operations are strictly reversible.",
        "Identify universal quantum gate sets (e.g., Clifford + T)."
      ],
      recap: [
        "It is impossible to create an identical copy of an arbitrary unknown quantum state.",
        "Classical fan-out / copy cannot be implemented in quantum computing.",
        "Every quantum gate has an inverse: U†U = I."
      ],
      body: `<p>The <strong>No-Cloning Theorem</strong> establishes that unknown quantum states cannot be duplicated.</p>`,
      quiz: [
        { q: "What does the No-Cloning Theorem state?", options: ["Quantum circuits cannot have loops", "An arbitrary unknown quantum state cannot be cloned identically", "Qubits cannot be copied into classical memory", "Quantum gates cannot be manufactured twice"], correct: 1, why: "Linearity forbids a unitary cloning operator." },
        { q: "Does the No-Cloning Theorem forbid copying classical orthogonal basis states |0⟩ and |1⟩?", options: ["Yes, even |0⟩ cannot be copied", "No, known orthogonal states can be copied using a CNOT gate", "Only on superconducting chips", "Only if measured first"], correct: 1, why: "CNOT copies orthogonal basis states." },
        { q: "Why must all closed quantum circuit operations be reversible?", options: ["To prevent memory leaks", "Because all quantum gates are represented by unitary operators U, which always have a unitary inverse U†", "Because qubits are expensive", "Because thermodynamics requires zero heat"], correct: 1, why: "Unitary matrices always have a well-defined inverse." },
        { q: "Which gate set constitutes a universal gate set for quantum computation?", options: ["{X, Y, Z}", "{H, CNOT, T}", "{AND, OR, NOT}", "{SWAP, CZ}"], correct: 1, why: "Clifford + T is a universal gate set." },
        { q: "Can quantum information be destroyed or deleted by a unitary gate?", options: ["Yes, by setting amplitudes to zero", "No, unitary transformations preserve information and inner products", "Yes, using RESET", "Only when decoherence occurs"], correct: 1, why: "Unitary evolution preserves information." }
      ]
    }
  ],
  assessment: [
    { q: "Apply Z and then X to |0⟩. What state do you get?", options: ["|0⟩", "-|1⟩", "|1⟩", "(|0⟩+|1⟩)/√2"], correct: 2, why: "Z|0⟩ = |0⟩, then X flips it to |1⟩." },
    { q: "Which single gate equals the product H·X·H?", options: ["X", "Y", "Z", "H"], correct: 2, why: "HXH = Z." },
    { q: "Ry(θ) on |0⟩ gives P(1) = sin²(θ/2). Which angle gives P(1) = 0.5?", options: ["π/4", "π/2", "π", "2π"], correct: 1, why: "sin²(π/4) = 0.5 ⇒ θ = π/2." },
    { q: "Is the state (|00⟩ + |01⟩ + |10⟩ - |11⟩)/2 a product state or entangled?", options: ["Product", "Entangled, because ad ≠ bc", "Mixed", "Invalid"], correct: 1, why: "ad = -1/4, bc = 1/4 ⇒ ad ≠ bc." },
    { q: "A CHSH experiment measures S = 2.4 ± 0.05. What does it show?", options: ["Nothing", "Local hidden variables fit", "No local hidden variable model fits: S exceeds classical limit of 2", "Qubits were destroyed"], correct: 2, why: "S > 2 violates classical local realism." },
    { q: "What does the No-Cloning theorem state?", options: ["No gate can copy an unknown quantum state", "No two qubits can be entangled", "Measurements cannot be repeated", "Classical bits cannot be copied"], correct: 0, why: "Unknown quantum states cannot be duplicated." },
    { q: "CNOT (control first) acts on (|0⟩ + |1⟩)/√2 ⊗ |1⟩. What is the result?", options: ["(|00⟩+|11⟩)/√2", "(|01⟩+|10⟩)/√2", "(|01⟩+|11⟩)/√2", "|11⟩"], correct: 1, why: "Result is (|01⟩+|10⟩)/√2." },
    { q: "Counts are 00: 400, 01: 100, 10: 100, 11: 400. What is ⟨Z⊗Z⟩?", options: ["0.8", "0.6", "0.2", "-0.6"], correct: 1, why: "(800 - 200)/1000 = 0.6." },
    { q: "A circuit applies X to a qubit and then H. Which matrix describes the whole circuit?", options: ["X·H", "H·X", "H + X", "X·H·X"], correct: 1, why: "H·X." },
    { q: "A circuit has 100 two-qubit gates, each failing 1% of the time. Roughly how often does the circuit run with no error?", options: ["99%", "90%", "37%", "1%"], correct: 2, why: "0.99¹⁰⁰ ≈ 0.37." },
    { q: "What is the truth table of a Toffoli gate?", options: ["Flips target bit if and only if both control bits are 1", "Flips target if either control is 1", "Flips all three bits", "Swaps control 1 and 2"], correct: 0, why: "Toffoli is CCX." },
    { q: "What is the circuit depth of a sequence of 5 single-qubit gates applied to the same qubit?", options: ["1", "5", "10", "25"], correct: 1, why: "Depth is 5." },
    { q: "What does the T gate do to the Bloch sphere?", options: ["Rotates by 45° (π/4) around Z-axis", "Rotates by 90° around X-axis", "Flips poles", "Scales radius"], correct: 0, why: "Rotates by π/4 around Z." },
    { q: "Are Bell states mutually orthogonal?", options: ["No", "Yes, all 4 Bell states form an orthonormal basis", "Only two are", "Only with noise"], correct: 1, why: "Bell states form an orthonormal basis of C⁴." },
    { q: "What gate transforms |Φ⁺⟩ into |Φ⁻⟩?", options: ["Pauli X on q0", "Pauli Z on q0", "Hadamard on q1", "SWAP"], correct: 1, why: "Z on q0 maps |Φ⁺⟩ to |Φ⁻⟩." }
  ]
};

const M5 = {
  moduleId: "M5",
  code: "M5",
  title: "Quantum Programming with IBM Qiskit",
  description: "Gain hands-on proficiency with IBM Qiskit 1.x: constructing circuits, local CPU simulation with AerSimulator, statevector inspection, measurement registers, and result analysis.",
  durationHours: 6,
  topics: [
    {
      topicId: "M5_01",
      title: "Qiskit 1.x Architecture & Circuit Construction",
      minutes: 30,
      objectives: [
        "Create quantum circuits using QuantumCircuit(n_qubits, n_clbits).",
        "Add single-qubit and multi-qubit gates: .h(), .x(), .z(), .cx(), .cz().",
        "Render ASCII and text circuit diagrams using circuit.draw('text')."
      ],
      recap: [
        "Qiskit 1.x is modular, fast, and modern.",
        "qc.h(0) applies Hadamard; qc.cx(0, 1) applies CNOT.",
        "print(qc.draw('text')) visualizes circuit layout."
      ],
      body: `<p>Qiskit 1.x is IBM's modern quantum development kit.</p>`,
      quiz: [
        { q: "How do you create a quantum circuit with 3 qubits and 3 classical bits in Qiskit?", options: ["QuantumCircuit(3)", "QuantumCircuit(3, 3)", "qc = Circuit(qubits=3)", "qiskit.build(3, 3)"], correct: 1, why: "QuantumCircuit(3, 3) initializes 3 qubits and 3 bits." },
        { q: "What method call applies a CNOT gate with control qubit 0 and target qubit 2?", options: ["qc.cnot(2, 0)", "qc.cx(0, 2)", "qc.c_x(0, 2)", "qc.apply_cx(0, 2)"], correct: 1, why: "qc.cx(control, target)." },
        { q: "What method draws the circuit as an ASCII text diagram in the terminal?", options: ["qc.show()", "qc.draw('text')", "qc.render()", "print(qc)"], correct: 1, why: "qc.draw('text')." },
        { q: "How do you add a barrier across all qubits?", options: ["qc.stop()", "qc.barrier()", "qc.pause()", "qc.freeze()"], correct: 1, why: "qc.barrier()." },
        { q: "Which Qiskit method returns the depth of a circuit?", options: ["qc.size()", "qc.depth()", "qc.length()", "qc.layers()"], correct: 1, why: "qc.depth()." }
      ]
    },
    {
      topicId: "M5_02",
      title: "Local Simulation: Statevector & AerSimulator",
      minutes: 30,
      objectives: [
        "Simulate ideal state vectors using qiskit.quantum_info.Statevector.",
        "Execute shot-based simulation locally with qiskit_aer.AerSimulator at zero cost.",
        "Configure shot counts and extract expectation values from simulated runs."
      ],
      recap: [
        "Statevector computes the exact mathematical wavefunction.",
        "AerSimulator samples discrete measurement outcomes.",
        "Local simulation is fast, reproducible, and requires no API keys."
      ],
      body: `<p>Qiskit provides exact statevector evaluation and shot-based sampling.</p>`,
      quiz: [
        { q: "Which class calculates the exact state vector without noise or sampling?", options: ["AerSimulator", "Statevector", "WaveFunction", "ExactSolver"], correct: 1, why: "Statevector.from_instruction(qc)." },
        { q: "How do you run a circuit on the local AerSimulator for 5,000 shots?", options: ["sim.execute(qc, 5000)", "sim.run(qc, shots=5000)", "sim.sample(qc, n=5000)", "qc.simulate(5000)"], correct: 1, why: "sim.run(qc, shots=5000)." },
        { q: "Does running a circuit with AerSimulator cost any money or burn API credits?", options: ["Yes, $0.01 per shot", "Yes, requires credits", "No, it executes locally on your CPU for free", "Only if >2 qubits"], correct: 2, why: "AerSimulator is free and runs locally." },
        { q: "What information does shot-based simulation provide that an exact statevector does not simulate directly?", options: ["Finite statistical sampling noise (shot noise)", "Circuit depth", "Number of gates", "Qubit labels"], correct: 0, why: "Shot noise." },
        { q: "What method on the simulation result object retrieves the counts dictionary?", options: ["result.counts()", "result.get_counts()", "result.readout()", "result.to_dict()"], correct: 1, why: "result.get_counts()." }
      ]
    },
    {
      topicId: "M5_03",
      title: "Measurement Operations & Bitstring Conventions",
      minutes: 25,
      objectives: [
        "Understand Qiskit's little-endian bitstring ordering convention.",
        "Map bitstring indices c[n-1] ... c[0] to physical qubits.",
        "Calculate empirical probabilities from counts dictionaries."
      ],
      recap: [
        "Qubit 0 is the rightmost bit: 'q2 q1 q0'.",
        "A measured bitstring '01' means q1=0 and q0=1.",
        "P(s) = counts[s] / total_shots."
      ],
      body: `<p>Master little-endian bit ordering in Qiskit.</p>`,
      quiz: [
        { q: "Qiskit prints the result '100' for a 3-qubit circuit. What is the value measured for qubit 0?", options: ["1", "0", "Undefined", "Both 0 and 1"], correct: 1, why: "Rightmost character is qubit 0 ('0')." },
        { q: "A 2-qubit circuit returns counts {'01': 800, '10': 200}. What is P('01')?", options: ["0.20", "0.80", "800", "0.40"], correct: 1, why: "800 / 1000 = 0.80." },
        { q: "If qubit 0 is |1⟩ and qubit 1 is |0⟩, what bitstring will Qiskit report?", options: ["'10'", "'01'", "'11'", "'00'"], correct: 1, why: "'q1 q0' = '01'." },
        { q: "What does qc.measure(0, 1) mean in Qiskit?", options: ["Measure qubit 0 and store in classical bit 1", "Measure qubit 1 and store in bit 0", "Measure both", "Compare them"], correct: 0, why: "Measure q0 into c1." },
        { q: "How do you plot a visual histogram of measurement counts?", options: ["qc.plot()", "plot_histogram(counts)", "qiskit_plot.bars(counts)", "counts.hist()"], correct: 1, why: "plot_histogram(counts)." }
      ]
    },
    {
      topicId: "M5_04",
      title: "Practical Circuit Design Patterns & Entanglement Labs",
      minutes: 35,
      objectives: [
        "Implement circuits that generate and verify all 4 Bell states.",
        "Construct a GHZ (Greenberger-Horne-Zeilinger) 3-qubit entangled state.",
        "Verify entanglement fidelity by checking correlated measurement counts."
      ],
      recap: [
        "GHZ state: (|000⟩ + |111⟩)/√2 created with H on q0, then CNOT(0, 1) and CNOT(1, 2).",
        "Correlated outputs: only '000' and '111' appear in ideal simulation.",
        "Design patterns modularize quantum code into reusable subcircuits."
      ],
      body: `<p>Multi-qubit entangled states are essential for quantum protocols.</p>`,
      quiz: [
        { q: "What is the 3-qubit GHZ state?", options: ["(|000⟩ + |111⟩)/√2", "(|001⟩ + |010⟩ + |100⟩)/√3", "|000⟩", "(|000⟩ - |011⟩ - |101⟩ + |110⟩)/2"], correct: 0, why: "(|000⟩ + |111⟩)/√2." },
        { q: "What measurement outcomes will an ideal GHZ circuit produce in the computational basis?", options: ["All 8 bitstrings", "Only '000' and '111', each ~50%", "Only '010' and '101'", "Always '000'"], correct: 1, why: "Only '000' and '111' have non-zero amplitude." },
        { q: "How many CNOT gates are needed to extend a Bell state to an n-qubit GHZ state?", options: ["1", "n - 1", "2n", "n²"], correct: 1, why: "n - 1 CNOT gates." },
        { q: "What is the 3-qubit W-state?", options: ["(|000⟩ + |111⟩)/√2", "(|001⟩ + |010⟩ + |100⟩)/√3", "|111⟩", "(|000⟩ - |111⟩)/√2"], correct: 1, why: "Superposition of states with one 1." },
        { q: "What happens if one qubit of a 3-qubit GHZ state is measured and traced out?", options: ["Remaining qubits stay entangled", "Remaining qubits collapse into an unentangled mixture", "Computer crashes", "Qubits invert"], correct: 1, why: "Entanglement is destroyed." }
      ]
    }
  ],
  assessment: [
    { q: "Which import statement imports the local simulator in modern Qiskit?", options: ["from qiskit import Aer", "from qiskit_aer import AerSimulator", "import qiskit.simulator", "from qiskit.providers import BasicAer"], correct: 1, why: "from qiskit_aer import AerSimulator." },
    { q: "What does the code qc.cx(0, 1) do?", options: ["Applies X to 0 and 1", "Applies CNOT with 0 as control and 1 as target", "Swaps 0 and 1", "Measures 0 and 1"], correct: 1, why: "CNOT(0, 1)." },
    { q: "Qiskit prints '110' for three qubits. What is the value of qubit q0?", options: ["1", "0", "Cannot be read", "Both 0 and 1"], correct: 1, why: "q0 is the rightmost character '0'." },
    { q: "In Qiskit, how do you set execution shots to 2048?", options: ["sim.run(qc, shots=2048)", "qc.set_shots(2048)", "sim.shots = 2048", "qc.run(shots=2048)"], correct: 0, why: "sim.run(qc, shots=2048)." },
    { q: "What does Statevector.from_instruction(qc) return?", options: ["Counts dictionary", "NumPy-backed Statevector object with exact amplitudes", "Circuit diagram", "Hardware report"], correct: 1, why: "Exact Statevector." },
    { q: "How do you add a Hadamard gate to qubit 2 of circuit qc?", options: ["qc.hadamard(2)", "qc.h(2)", "qc.add_gate('H', 2)", "qc.apply(H, 2)"], correct: 1, why: "qc.h(2)." },
    { q: "What is the default initial state of all qubits in QuantumCircuit?", options: ["|1⟩", "|0⟩", "|+⟩", "Random"], correct: 1, why: "Initialized to |0⟩." },
    { q: "What does qc.measure_all() do if classical bits have not been created?", options: ["Throws error", "Automatically creates classical register and adds measurements", "Deletes circuit", "Measures only q0"], correct: 1, why: "Automatically creates classical bits and measures all qubits." },
    { q: "If counts are {'00': 490, '11': 510}, what is total shots?", options: ["500", "1000", "490", "510"], correct: 1, why: "490 + 510 = 1000." },
    { q: "Which Qiskit method inverts an entire quantum circuit?", options: ["qc.reverse()", "qc.inverse()", "qc.transpose()", "qc.flip()"], correct: 1, why: "qc.inverse()." },
    { q: "What does qc.rz(np.pi/4, 0) do?", options: ["Rotates qubit 0 by π/4 around Z axis", "Measures q0 in Z", "Applies Z 4 times", "Resets q0"], correct: 0, why: "Rotation by π/4 around Z." },
    { q: "Can AerSimulator simulate circuits with millions of qubits on a laptop?", options: ["Yes", "No, classical RAM limits full state simulation to ~30 qubits", "Yes, on disk", "Yes, in Qiskit 1.x"], correct: 1, why: "Memory scaling limits to ~30 qubits." },
    { q: "What format does qc.draw('text') output?", options: ["PNG", "ASCII text diagram", "LaTeX", "PDF"], correct: 1, why: "ASCII text." },
    { q: "What does qc.num_qubits return?", options: ["Number of qubits", "Depth", "Gate count", "Bit count"], correct: 0, why: "Number of qubits." },
    { q: "What does a classical register in Qiskit store?", options: ["Voltages", "Classical measurement outcomes (bits: 0 or 1)", "Amplitudes", "Error parameters"], correct: 1, why: "Classical bits." }
  ]
};

const M6 = {
  moduleId: "M6",
  code: "M6",
  title: "Introduction to Quantum Algorithms",
  description: "Understand the origin of quantum computational speedups. Explore query complexity, quantum oracles, Deutsch's algorithm, Deutsch-Jozsa, Bernstein-Vazirani, and Simon's algorithm.",
  durationHours: 6,
  topics: [
    {
      topicId: "M6_01",
      title: "Quantum Advantage & The Query Model",
      minutes: 25,
      objectives: [
        "Contrast classical time complexity with quantum query complexity.",
        "Define the black-box oracle model for function evaluation.",
        "Understand how quantum parallelism evaluates a function on all inputs simultaneously."
      ],
      recap: [
        "A quantum oracle evaluates f(x) on an arbitrary superposition of inputs in a single query.",
        "Evaluating on a superposition is not enough: measurement yields only one random outcome.",
        "Interference must be applied to concentrate amplitude into the global property being queried."
      ],
      body: `<p>In the query complexity model, algorithms access data via black-box oracle calls.</p>`,
      quiz: [
        { q: "What is an oracle in theoretical quantum computer science?", options: ["A fortune teller", "A black-box subroutine that evaluates a mathematical function f(x)", "A hardware fridge", "A classical DB"], correct: 1, why: "An oracle evaluates f(x)." },
        { q: "If a quantum state is in an equal superposition of all 2ⁿ inputs, how many times is the oracle queried to evaluate all inputs?", options: ["2ⁿ times", "n times", "Exactly 1 time", "0 times"], correct: 2, why: "Linearity evaluates all inputs in 1 query." },
        { q: "Why does evaluating f(x) on an equal superposition not immediately allow reading all 2ⁿ outputs?", options: ["Measurement collapses the state, yielding only a single random outcome", "Memory limit", "Screens only show 1 number", "Imaginary amplitudes"], correct: 0, why: "Measurement collapse." },
        { q: "What is the primary metric in oracle-based algorithm analysis?", options: ["Memory bandwidth", "The number of queries to the oracle required to solve the problem", "Chip weight", "Compile time"], correct: 1, why: "Query complexity." },
        { q: "What mathematical mechanism allows quantum algorithms to extract global properties?", options: ["Destructive interference of unwanted branches and constructive interference of the target answer", "Loop unrolling", "Increasing clock speed", "Converting to bits"], correct: 0, why: "Interference." }
      ]
    },
    {
      topicId: "M6_02",
      title: "Quantum Oracles & Phase Kickback Mechanics",
      minutes: 30,
      objectives: [
        "Implement bit oracles U_f |x⟩|y⟩ = |x⟩|y ⊕ f(x)⟩.",
        "Convert bit oracles to phase oracles U_f |x⟩ = (-1)^{f(x)} |x⟩ via target state |-⟩.",
        "Explain Phase Kickback mathematically and verify it in Qiskit."
      ],
      recap: [
        "A reversible bit oracle requires an ancilla qubit: |x⟩|y⟩ → |x⟩|y ⊕ f(x)⟩.",
        "When ancilla is prepared in |-⟩ = (|0⟩ - |1⟩)/√2, the function output (-1)^{f(x)} kicks into the phase of |x⟩.",
        "Phase Kickback encodes function values directly into probability amplitudes."
      ],
      body: `<p>Phase kickback transforms bit oracles into phase oracles.</p>`,
      quiz: [
        { q: "What is the action of a bit oracle U_f on state |x⟩|y⟩?", options: ["|x⟩|y · f(x)⟩", "|x⟩|y ⊕ f(x)⟩", "|f(x)⟩|0⟩", "|x + f(x)⟩|y⟩"], correct: 1, why: "|x⟩|y ⊕ f(x)⟩." },
        { q: "What state must the ancilla qubit be prepared in to achieve phase kickback?", options: ["|0⟩", "|1⟩", "|+⟩", "|-⟩ = (|0⟩ - |1⟩)/√2"], correct: 3, why: "|-⟩ state." },
        { q: "If f(x) = 1 and target is in |-⟩, what factor does the state acquire?", options: ["+1", "-1", "i", "0"], correct: 1, why: "(-1)¹ = -1." },
        { q: "If f(x) = 0 and target is in |-⟩, what factor does the state acquire?", options: ["+1", "-1", "i", "0"], correct: 0, why: "(-1)⁰ = +1." },
        { q: "Why is an ancilla qubit necessary in a standard bit oracle?", options: ["To supply current", "To ensure the operation is reversible and unitary", "To store clock", "To cool register"], correct: 1, why: "Preserves reversibility." }
      ]
    },
    {
      topicId: "M6_03",
      title: "Deutsch's Algorithm: Evaluating Parity in One Shot",
      minutes: 30,
      objectives: [
        "State Deutsch's problem: determine whether f: {0, 1} → {0, 1} is constant or balanced.",
        "Trace Deutsch's algorithm step-by-step through every Hadamard and oracle operation.",
        "Demonstrate how a single quantum query replaces two classical evaluations."
      ],
      recap: [
        "Constant functions: f(0) = f(1). Balanced functions: f(0) ≠ f(1).",
        "Classically, determining this property requires 2 queries in the worst case.",
        "Deutsch's algorithm determines whether f is constant or balanced with exactly 1 quantum query."
      ],
      body: `<p>Deutsch's algorithm demonstrated the first quantum speedup.</p>`,
      quiz: [
        { q: "What does Deutsch's algorithm determine about f: {0, 1} → {0, 1}?", options: ["Exact value of f(0)", "Whether f is constant or balanced", "Prime factors", "Circuit depth"], correct: 1, why: "Constant vs balanced." },
        { q: "How many queries does a classical deterministic algorithm require?", options: ["1 query", "2 queries", "4 queries", "0 queries"], correct: 1, why: "2 classical queries." },
        { q: "How many queries does Deutsch's algorithm require?", options: ["Exactly 1 query", "2 queries", "4 queries", "Half a query"], correct: 0, why: "Exactly 1 query." },
        { q: "If Deutsch's algorithm measures 0 on the first qubit, what is the conclusion?", options: ["The function is constant", "The function is balanced", "Circuit failed", "Zero everywhere"], correct: 0, why: "0 indicates constant." },
        { q: "If Deutsch's algorithm measures 1 on the first qubit, what is the conclusion?", options: ["The function is constant", "The function is balanced", "Oracle disconnected", "Undefined"], correct: 1, why: "1 indicates balanced." }
      ]
    },
    {
      topicId: "M6_04",
      title: "The Deutsch–Jozsa & Bernstein–Vazirani Algorithms",
      minutes: 35,
      objectives: [
        "Generalize Deutsch's algorithm to n-bit inputs (Deutsch-Jozsa algorithm).",
        "Formulate the Bernstein-Vazirani problem: finding a hidden string s · x (mod 2).",
        "Implement Bernstein-Vazirani in Qiskit and recover the hidden string in 1 query."
      ],
      recap: [
        "Deutsch-Jozsa distinguishes constant from balanced functions in 1 query.",
        "Bernstein-Vazirani finds an n-bit hidden string s in 1 query.",
        "Both algorithms leverage an n-qubit Hadamard transform: H^{⊗n}."
      ],
      body: `<p>Scaling quantum speedup to n-qubit inputs.</p>`,
      quiz: [
        { q: "For an n-bit function promised constant or balanced, how many queries does a classical deterministic algorithm need worst case?", options: ["n queries", "2^{n-1} + 1 queries", "2ⁿ queries", "1 query"], correct: 1, why: "2^{n-1} + 1 queries." },
        { q: "How many queries does the Deutsch-Jozsa algorithm require?", options: ["1 query", "n queries", "2ⁿ queries", "n/2 queries"], correct: 0, why: "1 query." },
        { q: "In Bernstein-Vazirani with f(x) = s · x (mod 2), how many queries does a classical algorithm need to find an n-bit string s?", options: ["1 query", "n queries", "2ⁿ queries", "n² queries"], correct: 1, why: "n classical queries." },
        { q: "How many queries does Bernstein-Vazirani require?", options: ["1 query", "n queries", "2ⁿ queries", "√n queries"], correct: 0, why: "1 query." },
        { q: "In Bernstein-Vazirani, what state does the input register measure at the end?", options: ["All zeros", "The exact hidden bitstring s", "A random string", "Complement of s"], correct: 1, why: "The hidden bitstring s." }
      ]
    },
    {
      topicId: "M6_05",
      title: "Simon's Algorithm & The Path to Exponential Speedup",
      minutes: 30,
      objectives: [
        "State Simon's problem: finding a hidden period s such that f(x) = f(y) ⇔ x ⊕ y ∈ {0, s}.",
        "Explain how Simon's algorithm achieves a provable exponential speedup over any classical algorithm.",
        "Understand Simon's algorithm as the direct conceptual precursor to Shor's algorithm."
      ],
      recap: [
        "Classical query complexity for Simon's problem is Ω(2^{n/2}).",
        "Simon's quantum algorithm solves the problem in O(n) queries.",
        "Each run produces a random string y such that y · s = 0 (mod 2)."
      ],
      body: `<p>Simon's algorithm demonstrated the first provable exponential speedup.</p>`,
      quiz: [
        { q: "What is the classical query complexity for Simon's problem with an n-bit string s?", options: ["O(n)", "O(n²)", "Ω(2^{n/2}) queries", "O(1)"], correct: 2, why: "Ω(2^{n/2}) due to birthday paradox." },
        { q: "What is the quantum query complexity of Simon's algorithm?", options: ["O(n) queries", "2ⁿ queries", "O(n³)", "O(1)"], correct: 0, why: "O(n) queries." },
        { q: "In Simon's algorithm, what condition do all measured output strings y satisfy?", options: ["y = s", "y · s = 0 (mod 2)", "y · s = 1 (mod 2)", "y ⊕ s = 11...1"], correct: 1, why: "y · s = 0 (mod 2)." },
        { q: "Simon's algorithm has secret s = 110. Can y = 010 be an output?", options: ["Yes", "No, because y · s = 1, violating y · s = 0", "Yes, fewer 1s", "After 100 shots"], correct: 1, why: "010 · 110 = 1 ≠ 0." },
        { q: "Which algorithm was directly inspired by Simon's period finding?", options: ["Grover's algorithm", "Shor's factoring algorithm", "PageRank", "VQE"], correct: 1, why: "Shor's algorithm." }
      ]
    }
  ],
  assessment: [
    { q: "Deutsch's algorithm is run with f(0) = 1 and f(1) = 1. What does it output?", options: ["0, because f is constant", "1, because f is balanced", "A random bit", "Two bits"], correct: 0, why: "0 (constant)." },
    { q: "Simon's algorithm has secret s = 110. Can y = 010 be one of its outputs?", options: ["Yes", "No, because y·s = 1 and outputs must satisfy y·s = 0", "Yes, fewer 1s", "Only after two runs"], correct: 1, why: "y·s = 1 ≠ 0." },
    { q: "Is streaming video a suitable task for a quantum computer?", options: ["Yes, qubits move data faster", "Yes, superposition sends all frames at once", "No, ordinary data movement stays a classical task", "Only with error correction"], correct: 2, why: "Classical data streaming does not benefit." },
    { q: "In Deutsch-Jozsa, how is the input register prepared initially?", options: ["|0⟩^{⊗n}", "|1⟩^{⊗n}", "Equal superposition using H^{⊗n}|0⟩^{⊗n}", "GHZ state"], correct: 2, why: "H^{⊗n} creates equal superposition." },
    { q: "What does Bernstein-Vazirani find in 1 query?", options: ["Period", "The hidden binary string s in f(x) = s · x (mod 2)", "Prime factors", "List minimum"], correct: 1, why: "Hidden string s." },
    { q: "How many input qubits are needed for Bernstein-Vazirani with an 8-bit hidden string?", options: ["8 qubits (plus 1 ancilla)", "16 qubits", "64 qubits", "1 qubit"], correct: 0, why: "8 input qubits." },
    { q: "In Deutsch's algorithm, what gate is applied to the first qubit right before measurement?", options: ["Pauli X", "Hadamard H", "Pauli Z", "CNOT"], correct: 1, why: "Hadamard." },
    { q: "What is query complexity?", options: ["Lines of code", "Number of calls an algorithm makes to an oracle function", "Memory size", "Latency"], correct: 1, why: "Oracle queries." },
    { q: "Can a classical randomized algorithm solve Deutsch's problem with 100% certainty in 1 query?", options: ["Yes", "No, it requires 2 queries for certainty", "Yes, with 50% error", "Only binary inputs"], correct: 1, why: "Requires 2 queries for certainty." },
    { q: "What is Phase Kickback used for?", options: ["Cooling chip", "Transferring function evaluation values from target qubit into the phase of input state", "Clearing memory", "Correcting bit flips"], correct: 1, why: "Transfers values into phase." },
    { q: "Why was Simon's algorithm historically groundbreaking?", options: ["First provable exponential speedup over any classical randomized algorithm", "Chess engine", "First qubit", "Broke RSA in 1994"], correct: 0, why: "Provable exponential separation." },
    { q: "What classical procedure solves for s once n independent vectors y are collected in Simon's algorithm?", options: ["Gaussian elimination over GF(2)", "Gradient descent", "Fourier transform", "Bubble sort"], correct: 0, why: "Gaussian elimination over GF(2)." },
    { q: "What is the speedup of Grover's search algorithm over classical search?", options: ["Exponential speedup (2ⁿ to n)", "Quadratic speedup (N to √N)", "Linear speedup", "Logarithmic speedup"], correct: 1, why: "Quadratic speedup." },
    { q: "Does Deutsch-Jozsa provide an exponential speedup over classical randomized algorithms?", options: ["Yes, over all classical algorithms", "No, randomized classical algorithms solve it with bounded error in constant queries; advantage is over deterministic algorithms", "No speedup", "Only n > 100"], correct: 1, why: "Advantage is over deterministic algorithms." },
    { q: "What gate operation creates equal superposition over all 2ⁿ states from |0⟩^{⊗n}?", options: ["X^{⊗n}", "H^{⊗n}", "Z^{⊗n}", "CNOT^{⊗n}"], correct: 1, why: "H^{⊗n}." }
  ]
};

const M7 = {
  moduleId: "M7",
  code: "M7",
  title: "Quantum Applications and Beginner Capstone",
  description: "Apply everything learned to quantum communication protocols (Teleportation, Superdense Coding), complete your hands-on Qiskit Capstone Project, pass the Final Exam, and earn your certificate.",
  durationHours: 6,
  topics: [
    {
      topicId: "M7_01",
      title: "Quantum Protocols: Teleportation & Superdense Coding",
      minutes: 35,
      objectives: [
        "Trace the Quantum Teleportation protocol step-by-step from state preparation to Bob's recovery.",
        "Implement Superdense Coding: transmitting two classical bits using one qubit and an entangled pair.",
        "Demonstrate why teleportation does not violate the speed of light or the No-Cloning theorem."
      ],
      recap: [
        "Teleportation transfers an unknown state |ψ⟩ using 1 shared Bell pair and 2 classical bits.",
        "The original state is destroyed by Alice's measurement (respecting No-Cloning).",
        "Superdense coding does the reverse: transmits 2 classical bits using 1 transmitted qubit and 1 Bell pair."
      ],
      body: `<p><strong>Quantum Teleportation</strong> transmits an unknown state $|\psi\rangle$ from Alice to Bob using an entangled pair and 2 classical bits.</p>`,
      quiz: [
        { q: "In quantum teleportation, Alice measures m0 = 1 and m1 = 1. Which correction gates does Bob apply?", options: ["None", "Only X", "Only Z", "X, then Z"], correct: 3, why: "Both X and Z." },
        { q: "Does quantum teleportation allow faster-than-light communication?", options: ["Yes", "No, Bob cannot reconstruct the state until Alice's classical bits arrive at light speed", "Only < 1 km", "Only in vacuum"], correct: 1, why: "Bounded by light speed classical transfer." },
        { q: "Why does quantum teleportation not violate the No-Cloning theorem?", options: ["Qubit is duplicated", "Alice's measurements destroy her original state |ψ⟩ in the process", "No-Cloning only applies to PCs", "Bob gets an approximation"], correct: 1, why: "State is destroyed at source." },
        { q: "In superdense coding, Alice wants to send '10'. Which gate does she apply?", options: ["Identity I", "Pauli X", "Pauli Z", "Z · X"], correct: 2, why: "Pauli Z." },
        { q: "How many classical bits can be transmitted using 1 sent qubit in Superdense Coding with a shared Bell pair?", options: ["1 bit", "2 bits", "4 bits", "Infinite bits"], correct: 1, why: "2 classical bits." }
      ]
    },
    {
      topicId: "M7_02",
      title: "Near-Term Quantum Applications & The NISQ Reality",
      minutes: 25,
      objectives: [
        "Understand the characteristics of the NISQ (Noisy Intermediate-Scale Quantum) era.",
        "Identify promising application domains: chemistry simulation, optimization, and quantum sensing.",
        "Recognize current hardware limitations: gate errors, limited coherence times, and qubit connectivity."
      ],
      recap: [
        "NISQ systems have 50-1,000 physical qubits without full fault-tolerant error correction.",
        "Variational hybrid algorithms (VQE, QAOA) combine quantum processors with classical optimizers.",
        "Useful fault-tolerant quantum computing requires quantum error correction (QEC)."
      ],
      body: `<p>Understanding the opportunities and realistic limitations of the NISQ era.</p>`,
      quiz: [
        { q: "What does the acronym NISQ stand for?", options: ["Networked Integrated Superconducting Qubits", "Noisy Intermediate-Scale Quantum", "New Intelligent Silicon Quantum", "Non-Interfering Quantum States"], correct: 1, why: "Noisy Intermediate-Scale Quantum." },
        { q: "What is the primary obstacle preventing NISQ devices from running Shor's factoring on large RSA keys?", options: ["Lack of Python libraries", "High physical error rates and lack of fault-tolerant quantum error correction", "Classical internet latency", "Insufficient cooling power"], correct: 1, why: "Error rates and lack of fault tolerance." },
        { q: "Which hybrid algorithm is studied for molecular ground-state energies on NISQ hardware?", options: ["Variational Quantum Eigensolver (VQE)", "Deutsch-Jozsa", "Simon's algorithm", "Bubble sort"], correct: 0, why: "VQE." },
        { q: "What is quantum error mitigation in NISQ computing?", options: ["Replacing quantum chips with GPUs", "Software techniques that reduce noise effects without full error correction overhead", "Deleting faulty files", "Adding classical bits"], correct: 1, why: "Software noise reduction techniques." },
        { q: "Which scientific domain is widely anticipated to be the first to demonstrate practical quantum advantage?", options: ["Video game rendering", "Quantum chemistry and materials simulation", "Web browsing speed", "Cloud file storage"], correct: 1, why: "Chemistry and materials simulation." }
      ]
    },
    {
      topicId: "M7_03",
      title: "Beginner Capstone Project: Simulating & Verifying Quantum Teleportation in Qiskit",
      minutes: 60,
      objectives: [
        "Design, build, and simulate an end-to-end Quantum Teleportation circuit in Qiskit 1.x.",
        "Prepare an arbitrary non-trivial input state |ψ⟩ using rotation gates.",
        "Verify state fidelity on Bob's qubit across 1,000 simulation shots using local AerSimulator."
      ],
      recap: [
        "Build a 3-qubit circuit: q0 (Alice's state), q1 (Alice's Bell half), q2 (Bob's Bell half).",
        "Verify teleportation by testing multiple input states: |0⟩, |1⟩, |+⟩, and Ry(π/3)|0⟩.",
        "Submit your verified code and output analysis to complete the Capstone milestone."
      ],
      body: `<p>The <strong>Beginner Capstone Project</strong> requires you to write, simulate, and verify a complete Quantum Teleportation protocol using Qiskit 1.x locally on your machine for $0 cost.</p>
<h3>Capstone Code Template</h3>
<pre><code class="language-python">from qiskit import QuantumCircuit
from qiskit_aer import AerSimulator
import numpy as np

qc = QuantumCircuit(3, 3)

# Step 1: Prepare state to teleport on q0
theta = np.pi / 3
qc.ry(theta, 0)
qc.barrier()

# Step 2: Create shared Bell pair on q1 and q2
qc.h(1)
qc.cx(1, 2)
qc.barrier()

# Step 3: Alice measures in Bell basis
qc.cx(0, 1)
qc.h(0)
qc.barrier()
qc.measure(0, 0)
qc.measure(1, 1)
qc.barrier()

# Step 4: Bob applies conditional corrections
qc.cx(1, 2)
qc.cz(0, 2)
qc.barrier()

# Step 5: Verification (invert preparation and measure Bob's qubit)
qc.ry(-theta, 2)
qc.measure(2, 2)

sim = AerSimulator()
counts = sim.run(qc, shots=1000).result().get_counts()
print("Capstone Teleportation Verification Counts:", counts)
</code></pre>`,
      quiz: [
        { q: "In the Capstone Teleportation circuit, how many total qubits are allocated?", options: ["1 qubit", "2 qubits", "3 qubits", "5 qubits"], correct: 2, why: "3 qubits." },
        { q: "How many classical bits are required to transmit Alice's measurement outcomes to Bob?", options: ["1 bit", "2 bits", "3 bits", "0 bits"], correct: 1, why: "2 classical bits." },
        { q: "In the verification step, why do we apply Ry(-θ) to Bob's qubit before measuring it?", options: ["To delete qubit", "To invert initial preparation; if teleportation succeeded, Bob's qubit returns to |0⟩ with 100% probability", "To introduce noise", "To speed up simulator"], correct: 1, why: "Inverts initial preparation to verify |0⟩." },
        { q: "If bit 2 in the verified output bitstrings is observed to be '1' in 50% of the shots, what does this indicate?", options: ["Teleportation succeeded perfectly", "The teleportation circuit failed or Bob's correction gates were missing/incorrect", "The computer has superior performance", "The simulator is calibrated"], correct: 1, why: "Fidelity verification failure." },
        { q: "Can this Capstone Project be completed completely locally without cloud costs?", options: ["No, real cloud quantum hardware is mandatory", "Yes, Qiskit AerSimulator simulates this 3-qubit circuit locally in milliseconds at zero cost", "Yes, but requires token", "Only on Linux"], correct: 1, why: "100% local and free." }
      ]
    },
    {
      topicId: "M7_04",
      title: "Comprehensive Final Examination",
      minutes: 60,
      objectives: [
        "Demonstrate comprehensive mastery across all 8 modules of the Beginner Program.",
        "Solve 30 multiple-choice questions covering mathematics, physics, qubits, gates, Qiskit, and algorithms.",
        "Achieve at least 70% (21/30 correct) to earn your official completion certificate."
      ],
      recap: [
        "30 rigorous questions randomly shuffled across the curriculum.",
        "70% passing threshold with 3 permitted attempts.",
        "Passing immediately updates your enrollment to 100% and triggers automated certificate issuance."
      ],
      body: `<p>This is the <strong>Final Comprehensive Examination</strong> for the Beginner Quantum Computing Program.</p>`,
      quiz: [
        { q: "What is |3 + 4i|?", options: ["7", "5", "25", "√7"], correct: 1, why: "√(3² + 4²) = 5." },
        { q: "Powers of i repeat every four steps. What is i⁷?", options: ["i", "-1", "-i", "1"], correct: 2, why: "7 = 4 + 3, so i⁷ = i³ = -i." },
        { q: "Which vector is the normalised version of [1, i]?", options: ["[1, i] / 2", "[1, i] / √2", "[1, -i]", "[1, i] (already normalised)"], correct: 1, why: "Length is √2, so divide by √2." },
        { q: "What is the result of Z followed by X applied to |0⟩?", options: ["|0⟩", "-|1⟩", "|1⟩", "(|0⟩+|1⟩)/√2"], correct: 2, why: "Z|0⟩ = |0⟩, then X flips it to |1⟩." },
        { q: "Which condition defines a unitary matrix U?", options: ["U = U†", "U†U = I", "det U = 0", "U² = 0"], correct: 1, why: "Unitary means U†U = I." }
      ]
    },
    {
      topicId: "M7_05",
      title: "Course Completion & Automated Certification",
      minutes: 15,
      objectives: [
        "Verify 100% course completion in your student progress tracker.",
        "Review your verified digital certificate issued by Quantum Nova Labs.",
        "Explore recommended next steps and preview the upcoming Intermediate Program."
      ],
      recap: [
        "Congratulations on graduating from the Beginner Quantum Computing Program!",
        "Your certificate is digitally signed and accessible at any time from your profile.",
        "You now possess the verified mathematical and programming foundation for advanced quantum studies."
      ],
      body: `<p><strong>Congratulations on completing the Beginner Quantum Computing Program!</strong></p>`,
      quiz: [
        { q: "What digital credential is generated when you achieve 100% course completion?", options: ["Physical book", "An official, verifiable Quantum Nova Labs LMS Certificate", "A coupon", "A software license"], correct: 1, why: "Official verified LMS certificate." },
        { q: "Where can you always view and download your issued certificates?", options: ["Email trash", "On your LMS Student Profile page under Certificates", "Deleted after 24h", "Support ticket"], correct: 1, why: "Student Profile page under Certificates." },
        { q: "Which core skill set have you demonstrated by completing this program?", options: ["Database optimization", "Quantum linear algebra, Bloch sphere geometry, Qiskit 1.x circuit simulation, and beginner quantum algorithms", "Web design in PHP", "Mobile gaming"], correct: 1, why: "Quantum linear algebra, Bloch sphere, Qiskit, and algorithms." },
        { q: "What is the recommended next step in the Quantum Nova Labs curriculum roadmap?", options: ["Retake high school", "Advancing to the Intermediate Program covering QFT, Shor's, Grover's, and VQE", "Stop quantum computing", "Assembly language"], correct: 1, why: "Intermediate Program (QFT, Shor, Grover, VQE)." },
        { q: "How can you verify that your certificate is authentic?", options: ["By its unique cryptographic ID and public verification URL hosted on the LMS portal", "By printing it on cardboard", "Showing a friend", "Cannot be verified"], correct: 0, why: "Unique cryptographic ID and public verification URL." }
      ]
    }
  ]
};

const ALL_MODULES = [...rawM0to2, M3, M4, M5, M6, M7];

fs.writeFileSync(path.join(DATA_DIR, 'beginner_program_curriculum.json'), JSON.stringify(ALL_MODULES, null, 2));
console.log('Successfully wrote beginner_program_curriculum.json with ALL 8 modules!');
