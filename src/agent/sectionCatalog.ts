import type { CurriculumModuleManifest } from './curriculumMasterAgent.js';

/**
 * The Beginner level: one continuous course for a newcomer, B1 to B12. The former Prerequisite
 * modules (P1-P4) are folded in, each topic placed just before the class that first needs it
 * (course_content/PROGRESSION.md). Every class is locked to its knowledge-base sections
 * (ClassProducer.buildBrief); a section like "P4.1" still reads module P4's slides.
 * Two sections hold ~8 key concepts: about 12 minutes at the slow pace (106 wpm); one section ~8.
 */
type ClassSpec = [title: string, sections: string[]];

const LEVEL = 'Beginner (Level 1)';

function module(moduleId: string, moduleTitle: string, specs: ClassSpec[]): CurriculumModuleManifest {
  return {
    moduleId,
    level: LEVEL,
    moduleTitle,
    classes: specs.map(([title, sections], i) => ({
      classId: `${moduleId}_${String(i + 1).padStart(2, '0')}`,
      title,
      kbSection: sections.join(','),
      chapterTitle: `${moduleId}: ${moduleTitle}`,
      subchapterTitle: `${moduleId}.${i + 1} ${title}`,
      targetDurationSeconds: sections.length > 1 ? 720 : 480,
    })),
  };
}

/** The knowledge-base module whose slides hold a section: "P4.1" → "P4". */
export function sectionModule(kbSection: string): string {
  return kbSection.split(',')[0].trim().split('.')[0];
}

export const SECTION_CATALOG: Record<string, CurriculumModuleManifest> = {
  B1: module('B1', 'The Mathematics of Quantum States', [
    ['Complex Numbers', ['P1.1']],
    ['Vectors, Inner Products & Orthogonality', ['P1.2', 'P1.3']],
    ['Matrices, Unitary & Hermitian Operators', ['P1.4', 'P1.5']],
    ['Eigenvalues, Eigenvectors & Tensor Products', ['P1.6']],
  ]),
  B2: module('B2', 'Probability & Statistics for Quantum Computing', [
    ['Probability, Expectation & Variance', ['P2.1', 'P2.2']],
    ["Bayes' Theorem, Sampling & Shots", ['P2.3', 'P2.4']],
  ]),
  B3: module('B3', 'Quantum Physics for Computing', [
    ['From Classical Physics to Wave–Particle Duality', ['P3.1', 'P3.2']],
    ['The Postulates & the Schrödinger Equation', ['P3.3', 'P3.4']],
    ['Measurement, Uncertainty & Two-Level Systems', ['P3.5', 'P3.6']],
  ]),
  B4: module('B4', 'Qubits & Superposition', [
    ['Classical Bits vs Qubits', ['B1.1']],
    ['Dirac Notation, Superposition & Measurement Bases', ['B1.2', 'B1.3']],
    ['Global vs Relative Phase & the Bloch Sphere', ['B1.4', 'B1.5']],
    ['Measurement & the Born Rule', ['B1.6']],
  ]),
  B5: module('B5', 'Computing Toolkit: Logic, Optimization & Python', [
    ['Boolean Logic & Reversible Computing', ['P4.1', 'P4.2']],
    ['Calculus, Gradients & Optimization', ['P2.5', 'P2.6']],
    ['Algorithms, Complexity & Python Tools', ['P4.3', 'P4.4']],
  ]),
  B6: module('B6', 'Single-Qubit Gates & Measurements', [
    ['Pauli Gates & the Hadamard Gate', ['B2.1', 'B2.2']],
    ['Phase Gates & Rotation Gates', ['B2.3', 'B2.4']],
    ['The General Single-Qubit Gate & Measuring in Other Bases', ['B2.5', 'B2.6']],
  ]),
  B7: module('B7', 'Two-Qubit States & Entanglement', [
    ['Multi-Qubit States: Product vs Entangled', ['B3.1', 'B3.2']],
    ['Bell States & the CHSH Test', ['B3.3', 'B3.4']],
    ['No-Cloning & Partial Measurement', ['B3.5', 'B3.6']],
  ]),
  B8: module('B8', 'Two-Qubit Gates, Observables & Multi-Qubit States', [
    ['CNOT, CZ, SWAP & Controlled Gates', ['B4.1', 'B4.2']],
    ['Observables, Expectation Values & GHZ/W States', ['B4.3', 'B4.4']],
    ['Toffoli Gates & Phase Kickback', ['B4.5', 'B4.6']],
  ]),
  B9: module('B9', 'Universal Gates & the Quantum Circuit Model', [
    ['The Circuit Model & Universal Gate Sets', ['B5.1', 'B5.2']],
    ['Circuit Cost & Dynamic Circuits', ['B5.3', 'B5.4']],
    ['Adiabatic Computing, Parallelism & Interference', ['B5.5', 'B5.6']],
  ]),
  B10: module('B10', 'Quantum Programming with Qiskit & Cloud Platforms', [
    ['Setting Up and Building Circuits in Qiskit', ['B6.1', 'B6.2']],
    ['Simulators & Real Cloud Hardware', ['B6.3', 'B6.4']],
    ['OpenQASM & Interpreting Results', ['B6.5', 'B6.6']],
  ]),
  B11: module('B11', 'Quantum Protocols', [
    ['Quantum Teleportation, Step by Step', ['B7.1', 'B7.2']],
    ['Superdense Coding & Entanglement Swapping', ['B7.3', 'B7.4']],
    ['Protocol Simulation Lab', ['B7.5']],
  ]),
  B12: module('B12', 'First Quantum Algorithms & the Quantum Landscape', [
    ["Oracles, Query Complexity & Deutsch's Algorithm", ['B8.1', 'B8.2']],
    ['Deutsch–Jozsa & Bernstein–Vazirani', ['B8.3', 'B8.4']],
    ["Simon's Algorithm & What These Algorithms Teach", ['B8.5', 'B8.6']],
    ['The Quantum Landscape: What Quantum Can and Cannot Do', ['P4.5', 'P4.6']],
  ]),
};
