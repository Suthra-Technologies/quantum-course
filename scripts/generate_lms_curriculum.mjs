import fs from 'fs';
import path from 'path';

const DATA_DIR = path.resolve('frappy lms/docker/charan_lms/charan_lms/data');

const CURRICULUM = [
  {
    moduleId: "M0",
    code: "M0",
    title: "Orientation and Prerequisite Assessment",
    description: "Welcome to Quantum Nova Labs. Discover the course architecture, quantum learning principles, local tooling setup with Qiskit 1.x, and complete your diagnostic prerequisite assessment.",
    durationHours: 3,
    topics: [
      {
        topicId: "M0_01",
        title: "Welcome & Course Roadmap",
        minutes: 20,
        objectives: [
          "Understand the 8-module learning roadmap from zero to beginner capstone.",
          "Navigate the Quantum Nova Labs LMS player, curriculum tree, and assessments.",
          "Understand graduation requirements: topic quizzes, module assessments, and capstone project."
        ],
        recap: [
          "Every lesson builds cumulatively without leaps in logic.",
          "Quizzes require 70% to unlock subsequent modules.",
          "Your certificate is automatically verified and generated upon passing the final exam."
        ],
        body: `<p>Welcome to <strong>Quantum Computing – Beginner Program</strong> at Quantum Nova Labs. This program is engineered to take you from foundational mathematics and physical principles all the way to constructing and simulating real quantum circuits using IBM Qiskit 1.x.</p>
<h3>Course Roadmap</h3>
<ul>
  <li><strong>Module 0:</strong> Orientation & Prerequisite Diagnostic</li>
  <li><strong>Module 1:</strong> Mathematics & Programming Foundations (Complex numbers, linear algebra, Python)</li>
  <li><strong>Module 2:</strong> Foundations of Quantum Science (Postulates, duality, wavefunctions)</li>
  <li><strong>Module 3:</strong> Qubits & Quantum Mechanics (Bloch sphere, state vectors, Born rule)</li>
  <li><strong>Module 4:</strong> Quantum Gates & Circuit Fundamentals (Pauli, Hadamard, CNOT, Bell states)</li>
  <li><strong>Module 5:</strong> Quantum Programming with IBM Qiskit (Qiskit 1.x circuits, local simulators)</li>
  <li><strong>Module 6:</strong> Introduction to Quantum Algorithms (Oracles, Deutsch-Jozsa, Simon's algorithm)</li>
  <li><strong>Module 7:</strong> Quantum Applications & Beginner Capstone (Teleportation, Superdense Coding, Capstone project, Final Exam)</li>
</ul>`,
        quiz: [
          {
            q: "What is the primary requirement to progress to the next lesson when strict learning access is enabled?",
            options: ["Simply click the Next button", "Complete the lesson and achieve at least 70% on the topic quiz", "Wait 24 hours between lessons", "Submit an email request to the instructor"],
            correct: 1,
            why: "Sequential progression enforces mastery by requiring learners to view the content and achieve a 70% passing score on the quiz."
          },
          {
            q: "How many modules comprise the Beginner Quantum Computing Program?",
            options: ["4 modules", "6 modules", "8 modules (Module 0 through Module 7)", "12 modules"],
            correct: 2,
            why: "The curriculum consists of 8 modules: Orientation (0), Math & Python (1), Quantum Science (2), Qubits (3), Gates (4), Qiskit (5), Algorithms (6), and Applications & Capstone (7)."
          },
          {
            q: "What programming language and primary quantum SDK are used for hands-on labs in this course?",
            options: ["C++ and OpenCL", "Python 3 and IBM Qiskit 1.x", "Java and Q#", "Julia and Cirq"],
            correct: 1,
            why: "All practical programming labs utilize Python 3 and modern IBM Qiskit 1.x."
          },
          {
            q: "What passing percentage is required on topic quizzes and module assessments?",
            options: ["50%", "60%", "70%", "90%"],
            correct: 2,
            why: "All topic quizzes, module assessments, and the final exam have a standard 70% passing threshold."
          },
          {
            q: "How many attempts are permitted per quiz attempt?",
            options: ["1 attempt only", "3 attempts", "5 attempts", "Unlimited immediate attempts"],
            correct: 1,
            why: "Quizzes are configured with a maximum of 3 attempts to encourage careful review of explanations between tries."
          }
        ]
      },
      {
        topicId: "M0_02",
        title: "The Quantum Learning Mindset",
        minutes: 25,
        objectives: [
          "Distinguish between classical deterministic intuition and quantum probabilistic reality.",
          "Identify common cognitive traps when reasoning about superposition and entanglement.",
          "Adopt the algebraic and geometric mental models used by quantum information scientists."
        ],
        recap: [
          "Superposition is a linear combination of state vectors, not a particle being in two places at once.",
          "Quantum amplitudes are complex numbers; probabilities are their absolute squares.",
          "Mathematical rigor prevents misconceptions."
        ],
        body: `<p>Quantum mechanics often defies everyday classical intuition. In our daily experience, an object has a definite position, velocity, and state independent of observation. In quantum information science, however, state vectors live in a complex Hilbert space.</p>
<h3>Core Mental Models</h3>
<ol>
  <li><strong>State as Vector:</strong> A qubit is represented as a unit vector in a 2-dimensional complex vector space $\\mathbb{C}^2$.</li>
  <li><strong>Amplitudes vs Probabilities:</strong> Amplitudes can cancel each other out (interference); classical probabilities cannot.</li>
  <li><strong>Measurement as Projection:</strong> Measuring a quantum state projects it probabilistically onto one of the measurement basis states, collapsing the superposition.</li>
</ol>`,
        quiz: [
          {
            q: "How does quantum superposition mathematically differ from classical probability distributions?",
            options: ["It does not differ at all", "Quantum states use complex amplitudes that can constructively and destructively interfere", "Superposition requires infinite energy", "Classical probabilities can be negative"],
            correct: 1,
            why: "Quantum states involve complex amplitudes whose phases allow interference, unlike classical probabilities which are strictly real and non-negative."
          },
          {
            q: "What is the physical meaning of wavefunction collapse upon projective measurement?",
            options: ["The hardware has overheated", "The quantum state vector projects onto an eigenstate corresponding to the observed eigenvalue", "All information about the qubit is permanently lost from the universe", "The qubit converts into a photon"],
            correct: 1,
            why: "Under the projection postulate, measuring an observable causes the state vector to instantaneously collapse into the corresponding eigenstate."
          },
          {
            q: "Why is it incorrect to say a qubit in superposition is 'both 0 and 1 at the same time'?",
            options: ["Because a qubit is actually 2", "A qubit is in a single definite state vector $|\\psi\\rangle = \\alpha|0\\rangle + \\beta|1\\rangle$; superposition is a linear combination of basis vectors", "Because qubits do not exist in reality", "Because classical bits also do that"],
            correct: 1,
            why: "A qubit is in one precise quantum state $|\psi\rangle$; the superposition refers to the basis representation, not indecision or dual physical presence."
          },
          {
            q: "What role does complex phase play in quantum information?",
            options: ["No role whatsoever", "Relative phase dictates how quantum states interfere when transformed by gates", "It determines the physical mass of the qubit", "It changes the execution speed of the CPU"],
            correct: 1,
            why: "Relative phases between amplitudes govern constructive and destructive interference, which is the engine of quantum algorithms."
          },
          {
            q: "What is the best strategy to master quantum computing concepts?",
            options: ["Memorizing popular science analogies", "Working through linear algebraic derivations and running verified circuit simulations", "Skipping the mathematics and jumping directly to machine learning", "Relying on classical computer architecture intuition"],
            correct: 1,
            why: "Grounding your knowledge in linear algebra and hands-on circuit simulation eliminates misconceptions and provides true operational competence."
          }
        ]
      },
      {
        topicId: "M0_03",
        title: "Development Environment Setup: Python & Qiskit",
        minutes: 30,
        objectives: [
          "Install Python 3.10+ and set up a clean virtual environment.",
          "Install IBM Qiskit 1.x and Qiskit Aer for local simulation.",
          "Verify local simulation with zero external API calls and $0 cost."
        ],
        recap: [
          "Qiskit 1.x has a streamlined architecture: `pip install qiskit qiskit-aer`.",
          "Local simulation runs entirely on your own CPU using AerSimulator.",
          "No paid cloud hardware is needed to complete the Beginner Program."
        ],
        body: `<p>To complete the exercises and Capstone Project, you need a standard local Python environment. Everything in this course runs 100% locally on your machine with <strong>zero hardware fees</strong> and <strong>$0 cloud cost</strong>.</p>
<h3>Installation Instructions</h3>
<pre><code class="language-bash"># 1. Create a virtual environment
python -m venv venv-qc

# 2. Activate virtual environment
# Windows:
venv-qc\\Scripts\\activate
# macOS/Linux:
source venv-qc/bin/activate

# 3. Install Qiskit 1.x and AerSimulator
pip install qiskit qiskit-aer numpy matplotlib
</code></pre>
<h3>Verification Script</h3>
<pre><code class="language-python">from qiskit import QuantumCircuit
from qiskit_aer import AerSimulator

# Create a Bell state circuit
qc = QuantumCircuit(2)
qc.h(0)
qc.cx(0, 1)
qc.measure_all()

# Simulate locally
simulator = AerSimulator()
result = simulator.run(qc, shots=1000).result()
counts = result.get_counts()
print("Local simulation successful! Counts:", counts)
</code></pre>`,
        quiz: [
          {
            q: "Which package provides local, high-performance circuit simulation in modern Qiskit 1.x?",
            options: ["qiskit-hardware", "qiskit-aer", "qiskit-cloud", "qiskit-enterprise"],
            correct: 1,
            why: "The `qiskit-aer` package provides the high-performance C++ simulator `AerSimulator` for local execution."
          },
          {
            q: "Is an IBM Quantum cloud account or credit card required to run circuits in this Beginner Program?",
            options: ["Yes, every run costs $5", "Yes, IBM Cloud account is mandatory", "No, all beginner circuits can be simulated locally on your CPU for free using AerSimulator", "No, but you must own a physical GPU"],
            correct: 2,
            why: "All beginner circuits can be simulated locally on standard CPU hardware using Qiskit Aer at $0 cost."
          },
          {
            q: "Which Qiskit class represents a quantum circuit in Python?",
            options: ["QuantumBoard", "QuantumCircuit", "QubitPipeline", "CircuitGraph"],
            correct: 1,
            why: "`QuantumCircuit` is the fundamental class in Qiskit for constructing and manipulating quantum operations."
          },
          {
            q: "What does the method `qc.measure_all()` perform?",
            options: ["Measures the temperature of the processor", "Adds measurement operations to all qubits and stores results in a classical register", "Deletes all gates from the circuit", "Sends the circuit to the cloud"],
            correct: 1,
            why: "`measure_all()` automatically appends measurement gates across all qubits into a new classical register."
          },
          {
            q: "Which method extracts the measurement outcome frequencies from a simulation result object?",
            options: ["result.fetch_numbers()", "result.get_counts()", "result.read_bits()", "result.to_json()"],
            correct: 1,
            why: "`result.get_counts()` returns a dictionary mapping bitstrings to observed execution frequencies."
          }
        ]
      },
      {
        topicId: "M0_04",
        title: "Prerequisite Diagnostic Assessment",
        minutes: 40,
        objectives: [
          "Assess readiness in high school algebra, complex arithmetic, and basic matrix operations.",
          "Identify specific mathematical prerequisites requiring review before Module 1.",
          "Receive customized study pointers based on diagnostic results without being locked out."
        ],
        recap: [
          "The diagnostic assessment identifies learning gaps to guide your study focus.",
          "Review recommendations are provided for complex numbers, vector spaces, and Python.",
          "You are encouraged to proceed to Module 1 regardless of score."
        ],
        body: `<p>This diagnostic assessment evaluates your baseline comfort with basic high school algebra, elementary complex numbers, and simple matrices. <strong>It will not lock you out of the course</strong>; its purpose is to highlight which topics in Module 1 you should pay extra attention to.</p>`,
        quiz: [
          {
            q: "What is the value of the imaginary unit squared, i²?",
            options: ["1", "-1", "0", "undefined"],
            correct: 1,
            why: "By definition, the imaginary unit satisfies i² = -1."
          },
          {
            q: "What is the complex conjugate of z = 3 - 4i?",
            options: ["3 + 4i", "-3 - 4i", "-3 + 4i", "4 - 3i"],
            correct: 0,
            why: "The complex conjugate z* is formed by negating the imaginary part: (3 - 4i)* = 3 + 4i."
          },
          {
            q: "What is the magnitude (modulus) of the complex number z = 1 + i?",
            options: ["1", "2", "√2", "0"],
            correct: 2,
            why: "|z| = √(re² + im²) = √(1² + 1²) = √2."
          },
          {
            q: "What is the inner product of the vectors u = [1, 0] and v = [0, 1]?",
            options: ["1", "0", "2", "-1"],
            correct: 1,
            why: "1*0 + 0*1 = 0. Because their inner product is 0, they are orthogonal."
          },
          {
            q: "If a matrix A has dimensions 2x2 and vector v has dimensions 2x1, what are the dimensions of the product Av?",
            options: ["2x2", "1x2", "2x1", "1x1"],
            correct: 2,
            why: "Multiplying a (2x2) matrix by a (2x1) vector yields a (2x1) vector."
          }
        ]
      }
    ]
  },
  {
    moduleId: "M1",
    code: "M1",
    title: "Mathematics and Programming Foundations",
    description: "Master the linear algebra and Python tools indispensable for quantum computing: complex numbers, Dirac bra-ket notation, inner products, unitary matrices, Hermitian observables, and NumPy.",
    durationHours: 6,
    topics: [
      {
        topicId: "M1_01",
        title: "Complex Numbers: Arithmetic, Polar Form & Euler's Identity",
        minutes: 25,
        objectives: [
          "Perform addition, multiplication, and division of complex numbers.",
          "Convert between Cartesian (a + bi) and Polar (r e^{iθ}) representations.",
          "Apply Euler's formula e^{iθ} = cos θ + i sin θ to calculate quantum phase rotations."
        ],
        recap: [
          "Powers of i cycle modulo 4: i, -1, -i, 1.",
          "Euler's identity links complex exponentials to trigonometry: e^{iθ} = cos θ + i sin θ.",
          "Multiplying by e^{iθ} rotates a number in the complex plane by angle θ without changing its magnitude."
        ],
        body: `<p>Complex numbers are fundamental to quantum mechanics. Unlike classical probabilities, quantum state descriptions require complex probability amplitudes whose phase allows constructive and destructive interference.</p>
<h3>Cartesian and Polar Forms</h3>
<p>A complex number $z \\in \\mathbb{C}$ is written in Cartesian form as:</p>
<p>$$z = a + bi, \\quad a, b \\in \\mathbb{R}, \\; i^2 = -1$$</p>
<p>Its magnitude is $|z| = \\sqrt{a^2 + b^2}$, and its complex conjugate is $z^* = a - bi$. Notice that $z z^* = |z|^2 = a^2 + b^2 \\ge 0$.</p>
<p>In Polar form via <strong>Euler's formula</strong>:</p>
<p>$$z = r e^{i\\theta} = r(\\cos\\theta + i\\sin\\theta)$$</p>`,
        quiz: [
          {
            q: "What is the product of (1 + i) and (1 - i)?",
            options: ["2i", "0", "2", "-2i"],
            correct: 2,
            why: "(1 + i)(1 - i) = 1 - i² = 1 - (-1) = 2."
          },
          {
            q: "According to Euler's formula, what is e^{iπ}?",
            options: ["1", "-1", "i", "-i"],
            correct: 1,
            why: "e^{iπ} = cos(π) + i sin(π) = -1 + 0 = -1."
          },
          {
            q: "What is the value of i¹⁵?",
            options: ["1", "-1", "i", "-i"],
            correct: 3,
            why: "15 = 4*3 + 3, so i¹⁵ = i³ = -i."
          },
          {
            q: "What happens geometrically when you multiply a complex number z by e^{iπ/2}?",
            options: ["It scales its magnitude by π/2", "It rotates z counterclockwise by 90° (π/2 radians)", "It reflects z across the real axis", "It reduces z to zero"],
            correct: 1,
            why: "Multiplying by e^{iθ} rotates the point in the complex plane by angle θ counterclockwise. For θ = π/2 (90°), this maps 1 to i."
          },
          {
            q: "If z = 2 e^{iπ/3}, what is its complex conjugate z*?",
            options: ["2 e^{-iπ/3}", "-2 e^{iπ/3}", "2 e^{i2π/3}", "0.5 e^{-iπ/3}"],
            correct: 0,
            why: "The complex conjugate of r e^{iθ} is r e^{-iθ}."
          }
        ]
      },
      {
        topicId: "M1_02",
        title: "Vectors, Dirac Notation & Vector Spaces",
        minutes: 30,
        objectives: [
          "Represent quantum states using Dirac ket vectors |ψ⟩ and bra vectors ⟨ψ|.",
          "Identify the standard computational basis vectors |0⟩ and |1⟩.",
          "Form linear combinations (superpositions) and calculate normalization constants."
        ],
        recap: [
          "|0⟩ = [1, 0]^T and |1⟩ = [0, 1]^T form the orthonormal computational basis.",
          "A ket |ψ⟩ is a column vector; a bra ⟨ψ| is its conjugate transpose row vector.",
          "Normalization requires ⟨ψ|ψ⟩ = 1."
        ],
        body: `<p>In quantum computing, Paul Dirac introduced the elegant <strong>bra-ket notation</strong>. State vectors live in a complex Hilbert space $\\mathcal{H}$.</p>
<h3>Computational Basis</h3>
<p>$$|0\\rangle = \\begin{bmatrix} 1 \\\\ 0 \\end{bmatrix}, \\quad |1\\rangle = \\begin{bmatrix} 0 \\\\ 1 \\end{bmatrix}$$</p>
<p>A general single-qubit state $|\psi\\rangle$ is a linear combination:</p>
<p>$$|\\psi\\rangle = \\alpha |0\\rangle + \\beta |1\\rangle = \\begin{bmatrix} \\alpha \\\\ \\beta \\end{bmatrix}, \\quad \\alpha, \\beta \\in \\mathbb{C}$$</p>
<p>The state must be normalized: $\\langle \\psi | \\psi \\rangle = |\\alpha|^2 + |\\beta|^2 = 1$.</p>`,
        quiz: [
          {
            q: "What is the column vector representation of the basis state |0⟩?",
            options: ["[0, 1]^T", "[1, 0]^T", "[1, 1]^T", "[1/√2, 1/√2]^T"],
            correct: 1,
            why: "By convention, |0⟩ = [1, 0]^T and |1⟩ = [0, 1]^T."
          },
          {
            q: "Given the ket |v⟩ = [1, i]^T, what is the corresponding bra ⟨v|?",
            options: ["[1, i]", "[1, -i]", "[-1, -i]", "[i, 1]"],
            correct: 1,
            why: "The bra ⟨v| is the conjugate transpose of |v⟩: [1, i]^† = [1*, i*] = [1, -i]."
          },
          {
            q: "Which normalization factor N makes |ψ⟩ = N (3|0⟩ + 4|1⟩) a valid quantum state?",
            options: ["1/7", "1/5", "1/25", "1/√5"],
            correct: 1,
            why: "⟨ψ|ψ⟩ = N²(3² + 4²) = 25 N² = 1 ⇒ N = 1/5."
          },
          {
            q: "What is the dimension of the state space for a single qubit?",
            options: ["1", "2", "4", "Infinite"],
            correct: 1,
            why: "A single qubit lives in a 2-dimensional complex vector space C²."
          },
          {
            q: "If |ψ⟩ = (|0⟩ + |1⟩)/√2, what is the inner product ⟨0|ψ⟩?",
            options: ["0", "1", "1/√2", "1/2"],
            correct: 2,
            why: "⟨0|ψ⟩ = ⟨0|(|0⟩ + |1⟩)/√2 = (⟨0|0⟩ + ⟨0|1⟩)/√2 = (1 + 0)/√2 = 1/√2."
          }
        ]
      },
      {
        topicId: "M1_03",
        title: "Inner Products, Norms & Orthogonality",
        minutes: 25,
        objectives: [
          "Compute inner products between state vectors: ⟨u|v⟩.",
          "Determine whether two quantum states are orthogonal.",
          "Relate inner products to transition probability amplitudes."
        ],
        recap: [
          "Two states are orthogonal if their inner product is zero: ⟨u|v⟩ = 0.",
          "Orthogonal states can be distinguished perfectly with a single measurement.",
          "The norm of vector |v⟩ is ||v|| = √⟨v|v⟩."
        ],
        body: `<p>The inner product $\\langle u | v \\rangle$ measures the overlap between two quantum states. In $\\mathbb{C}^2$, with $|u\\rangle = [u_0, u_1]^T$ and $|v\\rangle = [v_0, v_1]^T$:</p>
<p>$$\\langle u | v \\rangle = u_0^* v_0 + u_1^* v_1$$</p>
<p>If $\\langle u | v \\rangle = 0$, the states are <strong>orthogonal</strong>. Orthogonality is crucial in quantum computing because only mutually orthogonal states can be distinguished with 100% certainty in a physical measurement.</p>`,
        quiz: [
          {
            q: "Under what condition are two quantum states |u⟩ and |v⟩ orthogonal?",
            options: ["⟨u|v⟩ = 1", "⟨u|v⟩ = 0", "⟨u|v⟩ = -1", "⟨u|v⟩ is an imaginary number"],
            correct: 1,
            why: "Orthogonality means zero overlap: ⟨u|v⟩ = 0."
          },
          {
            q: "Are the Hadamard basis states |+⟩ = (|0⟩ + |1⟩)/√2 and |-⟩ = (|0⟩ - |1⟩)/√2 orthogonal?",
            options: ["Yes, ⟨+|-⟩ = 0", "No, ⟨+|-⟩ = 1/2", "No, ⟨+|-⟩ = 1", "Only when measured in the Y basis"],
            correct: 0,
            why: "⟨+|-⟩ = (⟨0|0⟩ - ⟨0|1⟩ + ⟨1|0⟩ - ⟨1|1⟩)/2 = (1 - 0 + 0 - 1)/2 = 0. They are perfectly orthogonal."
          },
          {
            q: "What is the physical significance of two quantum states being orthogonal?",
            options: ["They cannot be created in the laboratory", "They can be distinguished with 100% certainty in a single measurement", "They have identical energies", "They must both be zero"],
            correct: 1,
            why: "Orthogonal states correspond to distinct eigenstates of an observable and can be differentiated with certainty."
          },
          {
            q: "Given |u⟩ = [1/√2, i/√2]^T and |v⟩ = [1/√2, -i/√2]^T, what is ⟨u|v⟩?",
            options: ["0", "1", "i", "-i"],
            correct: 0,
            why: "⟨u|v⟩ = (1/√2)*(1/√2) + (-i/√2)*(-i/√2) = 1/2 + (-i²)/2 = 1/2 - 1/2 = 0."
          },
          {
            q: "What is the norm of the vector [3/5, 4i/5]^T?",
            options: ["1", "5", "7/5", "25"],
            correct: 0,
            why: "||v|| = √(|3/5|² + |4i/5|²) = √(9/25 + 16/25) = √1 = 1."
          }
        ]
      },
      {
        topicId: "M1_04",
        title: "Matrices, Linear Operators & Pauli Matrices",
        minutes: 35,
        objectives: [
          "Understand matrices as linear operators transforming quantum state vectors.",
          "Define unitary matrices (U†U = I) and explain why quantum gates must be unitary.",
          "Identify and manipulate the fundamental Pauli matrices X, Y, and Z."
        ],
        recap: [
          "Unitary operators preserve vector length and total probability: U†U = I.",
          "Hermitian operators equal their conjugate transpose (H† = H) and represent physical observables.",
          "Pauli X is bit-flip, Pauli Z is phase-flip, Pauli Y is both."
        ],
        body: `<p>Every valid quantum gate is represented by a <strong>unitary matrix</strong>. A matrix $U$ is unitary if:</p>
<p>$$U^\\dagger U = U U^\\dagger = I$$</p>
<p>where $U^\\dagger = (U^*)^T$ is the conjugate transpose (Hermitian adjoint). Unitary evolution guarantees that total probability is always preserved: $\\langle U\\psi | U\\psi \\rangle = \\langle \\psi | U^\\dagger U | \\psi \\rangle = \\langle \\psi | \\psi \\rangle = 1$.</p>
<h3>The Pauli Matrices</h3>
<p>$$X = \\begin{bmatrix} 0 & 1 \\\\ 1 & 0 \\end{bmatrix}, \\quad Y = \\begin{bmatrix} 0 & -i \\\\ i & 0 \\end{bmatrix}, \\quad Z = \\begin{bmatrix} 1 & 0 \\\\ 0 & -1 \\end{bmatrix}$$</p>`,
        quiz: [
          {
            q: "What mathematical property defines a unitary matrix U?",
            options: ["U = U^T", "U^† U = I", "det(U) = 0", "U² = 0"],
            correct: 1,
            why: "A matrix is unitary if its conjugate transpose is its inverse: U^† U = I."
          },
          {
            q: "Why must quantum logic gates be represented by unitary matrices?",
            options: ["Because computers only understand square matrices", "To preserve the total probability (norm of the state vector equals 1)", "Because unitary matrices are always diagonal", "To prevent qubits from radiating heat"],
            correct: 1,
            why: "Unitary evolution preserves inner products and norms, ensuring total measurement probability remains 1."
          },
          {
            q: "What is the action of the Pauli X matrix on the state |0⟩?",
            options: ["|0⟩", "|1⟩", "-|0⟩", "(|0⟩ + |1⟩)/√2"],
            correct: 1,
            why: "X|0⟩ = [0, 1; 1, 0] * [1, 0]^T = [0, 1]^T = |1⟩. Pauli X acts as a NOT (bit-flip) gate."
          },
          {
            q: "What is the action of the Pauli Z matrix on the state |1⟩?",
            options: ["|0⟩", "|1⟩", "-|1⟩", "0"],
            correct: 2,
            why: "Z|1⟩ = [1, 0; 0, -1] * [0, 1]^T = [0, -1]^T = -|1⟩. Pauli Z applies a phase flip."
          },
          {
            q: "What is the matrix product X · X (or X²)?",
            options: ["The Identity matrix I", "The Zero matrix", "Pauli Z", "-I"],
            correct: 0,
            why: "All Pauli matrices are involutory: X² = Y² = Z² = I."
          }
        ]
      },
      {
        topicId: "M1_05",
        title: "Python & Scientific Computing for Quantum",
        minutes: 30,
        objectives: [
          "Use NumPy to construct state vectors, compute inner products, and multiply matrices.",
          "Calculate eigenvalues and eigenvectors using `numpy.linalg`.",
          "Compute tensor products of matrices using `numpy.kron`."
        ],
        recap: [
          "NumPy handles complex arrays effortlessly with `dtype=complex`.",
          "Matrix multiplication uses the `@` operator.",
          "Kronecker product `np.kron` constructs composite multi-qubit operators."
        ],
        body: `<p>Scientific Python with <strong>NumPy</strong> provides an ideal foundation for verifying quantum linear algebra before running Qiskit circuits.</p>
<pre><code class="language-python">import numpy as np

# Define Pauli matrices
I = np.eye(2, dtype=complex)
X = np.array([[0, 1], [1, 0]], dtype=complex)
Z = np.array([[1, 0], [0, -1]], dtype=complex)

# Verify X^2 = I
print("X @ X == I:", np.allclose(X @ X, I))

# Two-qubit tensor product: Z (tensor) X
ZX = np.kron(Z, X)
print("Dimension of Z (x) X:", ZX.shape)  # (4, 4)
</code></pre>`,
        quiz: [
          {
            q: "Which NumPy operator performs matrix multiplication between two 2D arrays?",
            options: ["*", "@", "&", "^"],
            correct: 1,
            why: "In Python 3 and NumPy, the `@` operator denotes matrix multiplication, whereas `*` is element-wise multiplication."
          },
          {
            q: "Which NumPy function computes the Kronecker (tensor) product of two matrices?",
            options: ["np.dot", "np.kron", "np.cross", "np.tensor_prod"],
            correct: 1,
            why: "`np.kron(A, B)` computes the Kronecker product representing multi-qubit operations."
          },
          {
            q: "If vector v = np.array([1, 1j]), what expression computes its conjugate transpose in NumPy?",
            options: ["v.T", "v.conj()", "v.conj().T", "np.invert(v)"],
            correct: 2,
            why: "The Hermitian adjoint (conjugate transpose) requires both complex conjugation (`.conj()`) and transposition (`.T`)."
          },
          {
            q: "What function in NumPy checks if two floating-point or complex arrays are equal within tolerance?",
            options: ["np.equal", "np.allclose", "np.match", "np.verify"],
            correct: 1,
            why: "`np.allclose(a, b)` accounts for floating-point inaccuracies in numerical computations."
          },
          {
            q: "What are the dimensions of the Kronecker product of two 2x2 matrices?",
            options: ["2x2", "4x4", "2x4", "8x8"],
            correct: 1,
            why: "The Kronecker product of an (m x n) matrix and a (p x q) matrix has dimensions (mp x nq). (2*2) x (2*2) = 4x4."
          }
        ]
      }
    ]
  }
];

fs.writeFileSync(path.join(DATA_DIR, 'beginner_program_curriculum.json'), JSON.stringify(CURRICULUM, null, 2));
console.log('Successfully wrote beginner_program_curriculum.json!');

