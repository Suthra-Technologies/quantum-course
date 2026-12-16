# Topic Selection Report — Two Level-Aligned Demo Videos

Prepared before generation. Every slide number below was read from
`qnova lectures/knowledge base/Quantum_Nova_Labs_Quantum_Computing_Course_InDepth.pptx` (1646 slides).

## How course levels are defined in the knowledge base

| Evidence | Where | What it says |
|---|---|---|
| Level names | PPTX slide 1 | Four levels: 00 Prerequisites, 01 Beginner, 02 Intermediate, 03 Advanced |
| Program structure | PPTX slide 2 | Level 00 contains P1 *Essential Linear Algebra* (and P2–P4); Level 01 contains B1 *Qubits & Superposition* (and B2–B8) |
| Level boundaries | PPTX slide 4 (Course Index) | Level 00 starts at slide 4; Level 01 at slide 231; Level 02 at slide 673; Level 03 at slide 1330 |
| Prerequisite audience | PPTX slide 5 | "Everyone starting the program … with no quantum background. Prerequisites: Class 12-level mathematics …" |
| Topic placement | PPTX slides 6–7 (Prerequisite indexes) | P1.1 *Complex numbers* starts at slide 12; its concepts: 1 Arithmetic (13), 2 Conjugate & magnitude (15), 3 Euler's formula (17), 4 Multiplying by a phase (19) |
| Topic placement | PPTX slide 241 (Module B1 overview) | B1 topic 1 is *Classical bit vs. qubit* |
| Slide headers | PPTX slides 12 and 242 | "LEVEL 00 · PREREQUISITES · P1 · TOPIC 1 OF 6" and "LEVEL 01 · BEGINNER · B1 · TOPIC 1 OF 6" |
| Plan document | `qnova_lectures_plan.md`, section 2 tables | Same split: P1 under Level 00, B1 (Class 1 "The Qubit vs Classical Bit") under Level 01 |

No conflict was found between the PPTX and the plan document about these two topics' levels.

## Knowledge-base gaps (reported, not filled)

- `curcullum reference.pdf` (11 pp.) and `quantum curruculum.pdf` (6 pp.) contain **no text layer**. When viewed as images they
  are course-marketing brochures (fees, "get in touch", chapter lists of other programs). They do not define levels and
  were **not** used as sources; their images were removed from the pipeline earlier.
- `quantum computing lectures notes.pdf` (R. de Wolf, 239 pp.) is a university-level textbook with no level labels.
  It is **not** used for these two demos, to keep the depth at Prerequisite/Beginner level.
- The PPTX contains no figures (every embedded picture is the same logo). All visuals are drawn by the renderer
  from the data in each scene (complex-plane points, bar charts, step lists, comparisons).

---

## Demo 1 — Prerequisite

| Field | Value |
|---|---|
| Course level | **Prerequisites (Level 00)** — verified by slides 1, 2, 4, 6, 7, 12 |
| Exact topic | **Real and imaginary parts: writing a complex number as z = a + bi** (first part of P1.1 *Complex numbers*) |
| Source | PPTX slide 12, "WHAT IT IS", first paragraph; PPTX slide 11 (module overview, first sentence of item 1) |
| Required prior knowledge | Ordinary real numbers, the number line, plotting a point (x, y) — Class 12-level maths per slide 5 |
| Concepts included | Complex number has a real part and an imaginary part; z = a + bi; a and b are ordinary real numbers; i is the imaginary unit with i² = −1; the complex plane (a along the horizontal real axis, b up the vertical imaginary axis) |
| Concepts excluded | Polar form r·e^(iθ), magnitude/modulus \|z\|, the angle θ and phase, Euler's formula, conjugate, complex arithmetic (slides 13–20), amplitudes, qubits, gates (the T gate in slide 12's worked example), interference |
| Why it is a good easy demo | It is the very first concept of the first Prerequisite topic (slide 12), needs only school algebra, and is fully self-contained |
| Source note | Slide 12's own worked example (1/√2 + i/√2 → e^(iπ/4), T gate) uses excluded concepts, so it is **not** used. Simple numeric examples (reading a and b off numbers like 3 + 2i and plotting them) are direct applications of the slide-12 definition and are labelled as such |

## Demo 2 — Beginner

| Field | Value |
|---|---|
| Course level | **Beginner (Level 01)** — verified by slides 1, 2, 4, 241, 242 |
| Exact topic | **Classical bit vs. qubit** (B1.1, the first Beginner topic) — intro, normalisation, and why reading a qubit disturbs it |
| Source | PPTX slide 242 (intro + worked example √0.3\|0⟩ + √0.7\|1⟩, 1000 shots ≈ 300/700); slides 243–244 (normalisation, examples 1/√2 & i/√2 valid, 0.8 & 0.8 invalid = 1.28); slides 249–250 (reading disturbs; example 0.6\|0⟩ + 0.8\|1⟩ → measure "1" → \|1⟩) |
| Required prior knowledge | P1.1 complex numbers (a + bi) and magnitude squared \|z\|² (P1.1 concept 2, slide 15); basic probability (probabilities add to 1) — Prerequisite level |
| Concepts included | Bit is exactly 0 or 1; qubit state α\|0⟩ + β\|1⟩ with amplitudes α, β; normalisation \|α\|² + \|β\|² = 1; measurement gives one bit: 0 with probability \|α\|², 1 with \|β\|²; repeated runs show the probabilities; reading changes the state and the amplitudes are lost |
| Concepts excluded | Bloch sphere and Holevo's theorem (slides 245–246; Bloch sphere is its own topic B1.5), n qubits → 2ⁿ amplitudes (slides 247–248, multi-qubit), interference and algorithmic speed-ups, gates and circuits (B2/B5), Dirac-notation theory (bra, inner product; topic B1.2), superposition as a named topic (B1.3), Qiskit/NumPy code ("Going deeper" parts of slides 243 and 249) |
| Why it is a good easy demo | It is the first Beginner topic (slide 241 item 1, slide 242 "TOPIC 1 OF 6"), is described by the course as "the foundation of the entire course", and every example is given on the slides themselves |
| Analogy rule | Any analogy must not suggest a hidden classical value; slide 242 explicitly warns against the myth that a qubit "stores 0 and 1 simultaneously as readable data" |

Lesson configurations with these exact excerpts, include/exclude lists and source labels:
`demos/lessons/prerequisite_complex_numbers_demo.json` and `demos/lessons/beginner_quantum_topic_demo.json`.
