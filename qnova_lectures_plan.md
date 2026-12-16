# 🎓 Quantum Course: Autonomous Video Generation System
## Master Architecture Plan, Curriculum Blueprint & Implementation Roadmap

---

## 1. Executive Summary & Vision

The **Quantum Course video system** is an end-to-end, multi-agent AI pipeline designed to convert comprehensive quantum computing knowledge bases (`.pptx`, `.pdf`, lecture notes) into high-definition, professionally produced video lectures.

The system combines:
1. **Knowledge Extraction & Diagram Ingestion**: Automated extraction of text, mathematical formulas, and visual diagram assets from PPTX slides and lecture notes.
2. **Pedagogical Curriculum & Class Decomposition**: 4 Levels, 34 Modules, and 100+ structured class episodes with syllabus pacing.
3. **LangChain & LangGraph Multi-Agent Orchestration**: Specialized agents for scriptwriting, visual concentration schema generation, and quality evaluation.
4. **Remotion React Motion Graphics Engine**: Programmatic rendering of quantum circuits, Bloch sphere animations, mathematical equations, and slide cards.
5. **Microsoft Neural Speech & FFmpeg Mastering**: Natural teacher voiceovers with precision timestamp audio-visual synchronization.
6. **Fault-Tolerant State Machine**: Automatic checkpointing, job resumption, scene self-repair, and final Episode JSON manifest export.

---

## 2. Knowledge Base Ingestion & High-Level Curriculum Design

The system ingests the official the course knowledge base located in `d:\qnova genai\qnova lectures\knowledge base`:
- **`Quantum_Nova_Labs_Quantum_Computing_Course_InDepth.pptx`** (1,646 slides, 34 modules)
- **`quantum computing lectures notes.pdf`** (Ronald de Wolf, QuSoft/CWI, 239 pages)
- **`curcullum reference.pdf`** (Comprehensive infographic curriculum reference)

### 📚 Complete 34-Module Curriculum Breakdown

The program is structured into **4 Mastery Levels**, subdivided into **34 Modules**, each divided into **3 to 4 focused Class Episodes** (~5 to 10 minutes per video):

```mermaid
graph TD
    L1["LEVEL 01: Beginner, from scratch (12 Modules)"] --> L2["LEVEL 02: Intermediate (12 Modules)"]
    L2 --> L3["LEVEL 03: Advanced (10 Modules)"]

    subgraph "Level 01"
        L1 --> B1["B1: Mathematical Foundations"]
        L1 --> B2["B2: Probability & Statistics"]
        L1 --> B3["B3: Basics of Quantum Physics"]
        L1 --> B4["B4: Qubits & Superposition"]
        L1 --> B5["B5: Computing Toolkit"]
        L1 --> B6["B6: Single-Qubit Gates"]
        L1 --> B7["B7: Two-Qubit States & Entanglement"]
        L1 --> B8["B8: Two-Qubit Gates & Observables"]
        L1 --> B9["B9: Circuit Model & Universal Gates"]
        L1 --> B10["B10: Qiskit & Cloud Platforms"]
        L1 --> B11["B11: Quantum Protocols"]
        L1 --> B12["B12: First Algorithms & the Landscape"]
    end
```

#### Level 01: Beginner (from scratch; the former prerequisites are folded in where first needed)
Class titles and slide sections are defined in `src/agent/sectionCatalog.ts`; the learning path is in `course_content/PROGRESSION.md`.
| Module | Module Title | Estimated Hours | Class Episodes |
| :--- | :--- | :---: | :--- |
| **B1** | Mathematical Foundations | ~1 hr | Class 1: Complex Numbers<br>Class 2: Vectors & Inner Products<br>Class 3: Matrices<br>Class 4: Eigenvalues & Tensor Products |
| **B2** | Probability & Statistics for Quantum Computing | ~0.5 hr | Class 1: Probability, Expectation & Variance<br>Class 2: Bayes, Sampling & Shots |
| **B3** | Basics of Quantum Physics | ~0.7 hr | Class 1: Wave–Particle Duality<br>Class 2: Postulates & Schrödinger Equation<br>Class 3: Measurement & Two-Level Systems |
| **B4** | Qubits & Superposition | ~0.7 hr | Class 1: Bits vs Qubits<br>Class 2: Dirac Notation & Bases<br>Class 3: Phase & the Bloch Sphere<br>Class 4: Measurement & the Born Rule |
| **B5** | Computing Toolkit: Logic, Optimization & Python | ~0.6 hr | Class 1: Boolean & Reversible Logic<br>Class 2: Calculus & Optimization<br>Class 3: Complexity & Python |
| **B6** | Single-Qubit Gates & Measurements | ~0.6 hr | Class 1: Pauli & Hadamard<br>Class 2: Phase & Rotation Gates<br>Class 3: General Gate & Other Bases |
| **B7** | Two-Qubit States & Entanglement | ~0.6 hr | Class 1: Product vs Entangled<br>Class 2: Bell States & CHSH<br>Class 3: No-Cloning & Partial Measurement |
| **B8** | Two-Qubit Gates, Observables & Multi-Qubit States | ~0.6 hr | Class 1: CNOT, CZ, SWAP<br>Class 2: Observables & GHZ/W<br>Class 3: Toffoli & Phase Kickback |
| **B9** | Universal Gates & the Quantum Circuit Model | ~0.6 hr | Class 1: Circuit Model & Universality<br>Class 2: Circuit Cost & Dynamic Circuits<br>Class 3: Adiabatic Computing & Interference |
| **B10** | Quantum Programming with Qiskit & Cloud Platforms | ~0.6 hr | Class 1: Qiskit Setup & Circuits<br>Class 2: Simulators & Hardware<br>Class 3: OpenQASM & Results |
| **B11** | Quantum Protocols | ~0.5 hr | Class 1: Teleportation<br>Class 2: Superdense Coding & Swapping<br>Class 3: Protocol Lab |
| **B12** | First Quantum Algorithms & the Quantum Landscape | ~0.8 hr | Class 1: Oracles & Deutsch<br>Class 2: Deutsch–Jozsa & Bernstein–Vazirani<br>Class 3: Simon's Algorithm<br>Class 4: What Quantum Can and Cannot Do |

#### Level 02: Intermediate (Algorithms & NISQ Applications)
| Module | Module Title | Estimated Hours | Class Episodes |
| :--- | :--- | :---: | :--- |
| **I1** | Quantum Fourier Transform & Phase Estimation | ~6 hrs | Class 1: The Discrete Fourier Transform & QFT Circuit<br>Class 2: Efficient O(n²) QFT Implementation<br>Class 3: Quantum Phase Estimation (QPE) Algorithm |
| **I2** | Quantum Factoring: Shor's Algorithm | ~6 hrs | Class 1: Order-Finding as Period Finding<br>Class 2: Modular Exponentiation Circuit<br>Class 3: Continued Fractions & RSA Breaking Implications |
| **I3** | Quantum Search: Grover's Algorithm | ~6 hrs | Class 1: Unstructured Database Search Problem<br>Class 2: The Grover Diffusion Operator & Geometric Inversion<br>Class 3: Quadratic Speedup Proof & Multiple Marked Items |
| **I4** | Advanced Qiskit: Primitives & Transpilation | ~6 hrs | Class 1: Sampler and Estimator V2 Primitives<br>Class 2: Circuit Transpilation, Basis Gates & Routing<br>Class 3: Optimization Levels & Pass Managers |
| **I5** | NISQ Devices & Noise Models | ~6 hrs | Class 1: Coherence Times: T1 Relaxation & T2 Dephasing<br>Class 2: Quantum Depolarizing & Amplitude Damping Channels<br>Class 3: Gate & Readout Errors on Real Processors |
| **I6** | Quantum Error Mitigation | ~5 hrs | Class 1: Zero-Noise Extrapolation (ZNE)<br>Class 2: Readout Error Mitigation (M3)<br>Class 3: Probabilistic Error Cancellation (PEC) |
| **I7** | Variational Algorithms & VQE | ~6 hrs | Class 1: The Variational Principle of Quantum Mechanics<br>Class 2: Parameterized Quantum Circuits (Ansätze)<br>Class 3: Classical Optimizers (COBYLA, SPSA, Adam) |
| **I8** | VQE in Practice | ~6 hrs | Class 1: Mapping Molecular Hamiltonians (Jordan-Wigner)<br>Class 2: Calculating Ground State Energy of H2 & LiH<br>Class 3: Barren Plateaus & Gradient Vanishing |
| **I9** | Quantum Optimization: QAOA | ~6 hrs | Class 1: Max-Cut and Combinatorial Optimization<br>Class 2: Problem and Mixer Hamiltonians<br>Class 3: QAOA Circuit P-Layers & Quantum Annealing |
| **I10** | Quantum Machine Learning | ~8 hrs | Class 1: Quantum Feature Maps & State Encoding<br>Class 2: Quantum Support Vector Machines (QSVM)<br>Class 3: Quantum Neural Networks (QNN) & Hybrid Models |
| **I11** | Multi-Framework Development | ~5 hrs | Class 1: PennyLane for Differentiable Quantum Computing<br>Class 2: Google Cirq Fundamentals<br>Class 3: AWS Braket Cloud Orchestration |
| **I12** | Quantum Communication & Key Distribution | ~5 hrs | Class 1: BB84 Protocol with Single Photons<br>Class 2: E91 Entanglement-Based QKD<br>Class 3: Quantum Repeaters & Quantum Internet Vision |

#### Level 03: Advanced (Fault Tolerance & Frontiers)
| Module | Module Title | Estimated Hours | Class Episodes |
| :--- | :--- | :---: | :--- |
| **A1** | Advanced Quantum Information Theory | ~6 hrs | Class 1: Density Matrices & Pure vs Mixed States<br>Class 2: Partial Trace & Reduced Density Operators<br>Class 3: Quantum Fidelity, Trace Distance & Von Neumann Entropy |
| **A2** | Quantum Error Correction & Surface Codes | ~9 hrs | Class 1: Shor 9-Qubit Code & Bit/Phase Flip Codes<br>Class 2: Stabilizer Formalism & Clifford Group<br>Class 3: Surface Code Architecture, Syndrome Measurement & Defects |
| **A3** | Advanced Quantum Algorithms | ~7 hrs | Class 1: HHL Algorithm for Linear Systems of Equations<br>Class 2: Quantum Random Walks<br>Class 3: Hamiltonian Simulation via Trotterization |
| **A4** | Quantum Compilation & Resource Estimation | ~7 hrs | Class 1: T-Count and T-Depth Optimization<br>Class 2: Azure Quantum Resource Estimator<br>Class 3: Physical Qubit Overhead Calculations |
| **A5** | Quantum Simulation for Materials | ~6 hrs | Class 1: Strongly Correlated Electron Systems<br>Class 2: Nitrogenase & Carbon Capture Catalysis Modeling<br>Class 3: Battery Materials Simulation |
| **A6** | Advanced Quantum AI | ~6 hrs | Class 1: Quantum Generative Adversarial Networks (QGAN)<br>Class 2: Quantum Boltzmann Machines<br>Class 3: Quantum Transformer & Attention Models |
| **A7** | Post-Quantum Cryptography (PQC) | ~7 hrs | Class 1: NIST PQC Standardization Overview<br>Class 2: Lattice-Based Cryptography (ML-KEM / Kyber)<br>Class 3: Digital Signatures (ML-DSA / Dilithium) |
| **A8** | Hardware: Superconducting Qubits | ~6 hrs | Class 1: Josephson Junctions & Transmon Qubits<br>Class 2: Resonators, Dispersive Readout & Microwave Drives<br>Class 3: Dilution Refrigerators & Cryogenic Wiring |
| **A9** | Trapped Ions, Silicon & Photonics | ~6 hrs | Class 1: Trapped Ion Qubits & Laser Gates (Mølmer-Sørensen)<br>Class 2: Silicon Spin Qubits & Quantum Dots<br>Class 3: Photonic Quantum Computing & Measurement-Based QC |
| **A10** | Enterprise Quantum Applications | ~4 hrs | Class 1: Quantum in Finance: Portfolio Optimization & Risk<br>Class 2: Quantum Logistics: Traveling Salesperson & Routing<br>Class 3: Building a Quantum Enterprise Roadmap |

---

## 3. End-to-End Multi-Agent Architecture

```mermaid
graph TD
    KB["Knowledge Base (PPTX + PDFs)"] --> A1["Agent 1: Ingestion & Asset Extractor"]
    A1 -->|Extracted Diagrams & Slides| ASSETS[("Asset Repository: assets/extracted/")]
    A1 -->|Curriculum Manifest| MANIFEST[("curriculum_manifest.json")]
    
    MANIFEST --> A2["Agent 2: Lecture Script & Visual Storyboarder"]
    ASSETS -.-> A2
    
    A2 -->|Visual Concentration JSON + Script| STATE[("Class State File: state.json")]
    
    STATE --> A3["Agent 3: Evaluation & Consistency Auditor"]
    A3 -->|Quality Pass| A4["Agent 4: Multi-Track Media Producer"]
    A3 -->|Issues Found: Auto-Repair| A2
    
    subgraph Media Production
        A4 -->|TTS Tool| T1["Microsoft Neural TTS Engine"]
        A4 -->|Remotion Tool| T2["Remotion React Video Engine"]
        T1 --> A5["Agent 5: FFmpeg Master & Sync Engine"]
        T2 --> A5
    end
    
    A5 --> EPISODE[("Final Episode JSON + Mastered MP4")]
    EPISODE --> REGISTRY[("Course Episode Registry")]
```

### Agent Roles & Specifications

#### 1. Ingestion & Asset Extraction Agent (`knowledgeExtractorTool`)
- **Input**: Path to PPTX / PDF files in `qnova lectures/knowledge base/`.
- **Functionality**:
  - Extracts text paragraphs, bullet points, headers, and speaker notes.
  - Slices images, diagrams, equations, and circuit screenshots from `.pptx` shapes.
  - Normalizes visual assets to `assets/extracted/<module_id>/diagram_<n>.png`.
  - Produces structured metadata mapping each slide to key concepts.

#### 2. Lecture Script & Visual Concentration Agent (`lectureScriptAgent`)
- **Input**: Module ID, Class Number, Extracted Knowledge Context.
- **Functionality**:
  - Generates spoken classroom voiceover (conversational, engaging, educational).
  - Outlines visual scenes with precise duration targets (e.g. 180s - 360s).
  - Formats mathematical formulas in clean display format (LaTeX / Unicode).
  - Emits the standard **Visual Concentration JSON**.

#### 3. Evaluation & Self-Repair Agent (`evaluationLoopAgent`)
- **Input**: Generated Visual Concentration JSON and Spoken Script.
- **Auditing Criteria**:
  1. *Pedagogical Clarity*: Are complex quantum concepts explained with intuition first?
  2. *Timing Synchronization*: Does the word count match estimated speech duration (130-150 words per minute)?
  3. *Visual Balance*: Does each scene have sufficient visuals (circuits, formulas, bullets, or extracted diagrams)?
  4. *Schema Correctness*: All scene durations are positive numbers, themes are valid, asset paths exist.
- **Self-Repair**: If validation fails, automatically prompts the script agent with specific defect fixes before proceeding to rendering.

#### 4. Voiceover & Audio Synchronizer (`ttsVoiceoverTool` + `ffmpegProcessTool`)
- Synthesizes teacher voiceover using **Microsoft Neural TTS** (`en-US-ChristopherNeural`, `en-US-JennyNeural`, or `en-GB-RyanNeural`).
- Analyzes exact audio duration with `ffprobe`.
- Dynamically rescales scene durations in the Remotion props to achieve 1:1 synchronization with the voice narration!

#### 5. Remotion Video Generator (`remotionRenderTool`)
- Uses Remotion compositions:
  - `TitleScene`: Class Title, Module Badge, Level Indicator.
  - `SlideScene`: Core concepts, bullet points, highlighted metrics.
  - `QuantumCircuitScene`: Animated quantum wire circuits with gate placements.
  - `MathFormulaScene`: Large, beautifully highlighted mathematical equations.
  - `DiagramPresenterScene`: Displays high-resolution diagrams extracted from the PPTX knowledge base.
  - `OutroScene`: Class summary, homework challenge, next episode teaser.

---

## 4. Visual Concentration JSON Schema

Every lecture class produces a standardized `visual_concentration.json`:

```json
{
  "courseId": "quantum_computing_course_2026",
  "level": "level_01_beginner",
  "moduleId": "B1",
  "moduleTitle": "Qubits & Superposition",
  "classId": "B1_01",
  "classTitle": "The Qubit vs The Classical Bit",
  "targetDurationSeconds": 180,
  "theme": "tech-dark",
  "teacherVoice": "en-US-ChristopherNeural",
  "narrationScript": "Welcome to Quantum Course. Today we explore the fundamental unit of quantum information: the Qubit...",
  "scenes": [
    {
      "id": "scene_01_intro",
      "type": "title",
      "durationInSeconds": 6,
      "title": "The Qubit vs The Classical Bit",
      "subtitle": "Module B1 • Class 01",
      "badge": "QUANTUM COMPUTING CORE",
      "theme": "tech-dark"
    },
    {
      "id": "scene_02_concept_comparison",
      "type": "slide",
      "durationInSeconds": 24,
      "heading": "Classical Bit vs Quantum Qubit",
      "subheading": "Discrete states versus continuous probability amplitudes",
      "points": [
        "Classical bit is strictly mutually exclusive: 0 OR 1",
        "Qubit exists in a linear superposition: |ψ⟩ = α|0⟩ + β|1⟩",
        "Normalization constraint: |α|² + |β|² = 1",
        "Measurement collapses superposition into a deterministic basis state"
      ],
      "metricNumber": "2ⁿ",
      "metricLabel": "Simultaneous Basis States for n Qubits"
    },
    {
      "id": "scene_03_diagram_presentation",
      "type": "diagram_presentation",
      "durationInSeconds": 30,
      "heading": "Bloch Sphere Representation",
      "subheading": "Visualizing pure single-qubit states on the unit sphere",
      "assetPath": "assets/extracted/B1/bloch_sphere_vector.png",
      "caption": "The north pole represents |0⟩, south pole represents |1⟩, equator holds equal superpositions."
    },
    {
      "id": "scene_04_mathematics",
      "type": "math_formula",
      "durationInSeconds": 25,
      "heading": "The Superposition Equation",
      "formula": "|ψ⟩ = cos(θ/2)|0⟩ + e^(iφ)sin(θ/2)|1⟩",
      "explanation": "Parameters θ ∈ [0, π] and φ ∈ [0, 2π) uniquely map every state to coordinates on the Bloch sphere.",
      "points": [
        "θ controls the relative probability between |0⟩ and |1⟩",
        "φ represents the quantum relative phase angle",
        "Global phase e^(iγ) has no observable physical effect"
      ]
    },
    {
      "id": "scene_05_summary_outro",
      "type": "outro",
      "durationInSeconds": 15,
      "headline": "Class Complete: Key Takeaways",
      "subtext": "Next Up: Class 02 - Geometric Rotations on the Bloch Sphere",
      "callToAction": "Complete the practice quiz"
    }
  ]
}
```

---

## 5. Job Resumption, Checkpointing & Self-Repair Architecture

Video generation across 34 modules is computationally intensive. The system implements a robust **State Checkpoint Engine**:

```
d:\qnova genai\lectures_workspace\
├── jobs/
│   ├── job_manifest.json          # Overall batch queue status
│   └── checkpoints/
│       ├── B1_01/
│       │   ├── state.json          # Current stage: 'script_done', 'evaluated', 'rendered'
│       │   ├── script.txt          # Saved narration
│       │   ├── visual.json         # Visual concentration JSON
│       │   ├── voiceover.mp3       # Rendered TTS voiceover
│       │   ├── raw_video.mp4       # Remotion video output
│       │   └── final_master.mp4    # Synced mastered lecture
```

### Resumption States
1. `NOT_STARTED`: Enqueued for generation.
2. `KNOWLEDGE_EXTRACTED`: Context and extracted slide images available.
3. `SCRIPT_GENERATED`: Spoken script and visual JSON generated.
4. `EVALUATION_PASSED`: Audited by the evaluation agent.
5. `AUDIO_SYNTHESIZED`: Microsoft Neural voiceover generated and duration measured.
6. `REMOTION_RENDERED`: Remotion MP4 rendered with adjusted timings.
7. `MASTERED_COMPLETE`: Audio and video synchronized via FFmpeg.

If a batch job is interrupted, running `npm run lectures:generate` checks the checkpoint directory and automatically resumes from the exact uncompleted stage without re-rendering completed scenes!

---

## 6. Implementation Roadmap

| Phase | Milestone | Deliverables |
| :---: | :--- | :--- |
| **Phase 1** | **Knowledge Extraction Engine** | • Python/Node PPTX parser to extract slide text & images<br>• Asset cataloger saving diagrams to `assets/extracted/`<br>• Curriculum manifest generator (`curriculum_manifest.json`) |
| **Phase 2** | **Extended Remotion Compositions** | • `MathFormulaScene.tsx` (KaTeX / highlighted mathematical typography)<br>• `DiagramPresenterScene.tsx` (Extracted diagram display with smooth zoom & pan)<br>• `CodeSnippetScene.tsx` (Syntax highlighted Qiskit/Python code blocks) |
| **Phase 3** | **LangChain Agent Suite** | • `CurriculumPlannerAgent`: Decomposes modules into class units<br>• `LectureScriptAgent`: Generates spoken narration & visual concentration JSON<br>• `EvaluationLoopAgent`: Audits pacing, readability, and Remotion schema compliance |
| **Phase 4** | **State Machine & Batch Runner** | • Checkpointing system (`state.json` per class)<br>• CLI command `npm run lectures:generate --module=B1`<br>• Final Episode JSON exporter |
