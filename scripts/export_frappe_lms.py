"""
Export all 38 Quantum Nova classes (B1_01..B12_04) into a Frappe LMS import bundle:
  - 1 LMS Course (with Certificate enabled)
  - 12 Course Chapters (Modules B1..B12)
  - 38 Course Lessons (Video + SRT + formatted Markdown/KaTeX notes)
  - 38 LMS Quizzes (auto-extracted from pause_question & Quick Check scenes)
  - 38 Practice Assignments (auto-extracted from outro callToAction)
  - 12 Module-End Hands-On Projects

Zero-dollar ($0.00) local script — reads only existing lectures_workspace/notepad/*_scenes.json.
Usage:
  python scripts/export_frappe_lms.py
"""
import glob
import json
import os
import re

MODULE_TITLES = {
    'B1': 'Module B1: Foundations, Complex Numbers, Vectors & Matrices',
    'B2': 'Module B2: Probability, Bayes Theorem & Sampling',
    'B3': 'Module B3: Classical Bits, Logic & Reversible Computing',
    'B4': 'Module B4: Qubits, Superposition & Measurement',
    'B5': 'Module B5: Boolean Logic, Gradients & Quantum Tools',
    'B6': 'Module B6: Single-Qubit Gates, Bloch Sphere & Measurement Bases',
    'B7': 'Module B7: Multi-Qubit States, Entanglement & Bell Tests',
    'B8': 'Module B8: Quantum Circuits, Interference & Phase Kickback',
    'B9': 'Module B9: Quantum Algorithms (Deutsch-Jozsa, Bernstein-Vazirani, Simon)',
    'B10': 'Module B10: Quantum Fourier Transform & Phase Estimation',
    'B11': 'Module B11: Grover Search & Amplitude Amplification',
    'B12': 'Module B12: Noise, Error Correction & Quantum Protocols',
}

MODULE_PROJECTS = {
    'B1': {
        'title': 'Python Unitary & Hermitian Gate Verifier',
        'description': 'Write a Python/NumPy function that checks U†U = I and A† = A for 2×2 matrices (X, Y, Z, H, S) and flags non-unitary matrices.',
        'simulator_stack': 'NumPy (local CPU, zero quantum hardware)',
        'github_reference': 'numpy-quantum-gates-verifier (from-scratch linear algebra)',
        'kaggle_reference': 'Quantum Gate Matrix Verification Notebook (Python/NumPy)',
    },
    'B2': {
        'title': 'Monte Carlo Quantum Measurement Simulator',
        'description': 'Simulate 1,000 measurement shots on a weighted superposition and compare empirical mean & variance against theoretical E[X] and Var(X).',
        'simulator_stack': 'NumPy + Matplotlib (local CPU)',
        'github_reference': 'born-rule-monte-carlo-sim',
        'kaggle_reference': 'Quantum Shot Sampling & Convergence Notebook',
    },
    'B3': {
        'title': 'Reversible Toffoli & Fredkin Truth-Table Simulator',
        'description': 'Implement reversible 3-bit Toffoli and Fredkin gates in Python and verify bijective input-output mapping.',
        'simulator_stack': 'Python + NumPy (local CPU)',
        'github_reference': 'reversible-logic-simulator-py',
        'kaggle_reference': 'Reversible Gates Truth Table & Bijection Lab',
    },
    'B4': {
        'title': 'Single-Qubit Statevector & Born-Rule Calculator',
        'description': 'Build a Python script that normalizes arbitrary complex 2-vectors and computes Z-basis measurement probabilities, cross-checked against Qiskit Statevector.',
        'simulator_stack': 'NumPy + Qiskit Aer Statevector (local CPU)',
        'github_reference': 'from-scratch-statevector-sim',
        'kaggle_reference': 'Single-Qubit Superposition & Born Rule Simulator',
    },
    'B5': {
        'title': 'Parameter-Shift Gradient Optimizer',
        'description': 'Implement the parameter-shift rule for a 1-qubit rotation gate R_y(θ) to minimize ⟨Z⟩ on a local simulator.',
        'simulator_stack': 'NumPy + Qiskit Statevector (local CPU)',
        'github_reference': 'vqe-parameter-shift-1qubit',
        'kaggle_reference': 'Variational 1-Qubit Gradient Descent Lab',
    },
    'B6': {
        'title': 'Bloch Sphere & Arbitrary-Axis Measurement Simulator',
        'description': 'Compute Bloch coordinates (x, y, z) for |0⟩, |1⟩, |+⟩, |−⟩, |+i⟩ and simulate measurement along X, Y, and Z axes.',
        'simulator_stack': 'NumPy + Qiskit plot_bloch_vector (local CPU)',
        'github_reference': 'bloch-sphere-measurement-lab',
        'kaggle_reference': 'Interactive Bloch Sphere & X/Y/Z Basis Measurement',
    },
    'B7': {
        'title': 'Bell State & CHSH Inequality Tester',
        'description': 'Construct all four Bell states in Python/Qiskit Aer and verify CHSH correlation S = 2√2 > 2.',
        'simulator_stack': 'Qiskit Aer qasm_simulator (local CPU)',
        'github_reference': 'bell-chsh-simulator-qiskit',
        'kaggle_reference': 'Quantum Entanglement & CHSH Violation Lab',
    },
    'B8': {
        'title': 'Phase Kickback & Controlled-Gate Circuit Lab',
        'description': 'Build a 2-qubit phase kickback circuit demonstrating how target eigenvalues kick back onto the control qubit.',
        'simulator_stack': 'Qiskit Aer Statevector (local CPU)',
        'github_reference': 'phase-kickback-circuit-lab',
        'kaggle_reference': 'Interference & Phase Kickback Simulator',
    },
    'B9': {
        'title': 'Deutsch-Jozsa & Bernstein-Vazirani Oracle Lab',
        'description': 'Implement balanced vs. constant oracles and recover a hidden bitstring s in a single query on Qiskit Aer.',
        'simulator_stack': 'Qiskit Aer (local CPU)',
        'github_reference': 'qiskit-deutsch-jozsa-bv-lab',
        'kaggle_reference': 'Quantum Oracle Algorithms on Local Simulator',
    },
    'B10': {
        'title': '3-Qubit Quantum Fourier Transform (QFT)',
        'description': 'Implement QFT and inverse QFT on a 3-qubit register and verify round-trip state recovery.',
        'simulator_stack': 'NumPy + Qiskit Aer Statevector (local CPU)',
        'github_reference': 'qft-3qubit-simulator',
        'kaggle_reference': 'Quantum Fourier Transform & Phase Estimation Lab',
    },
    'B11': {
        'title': '2-Qubit & 3-Qubit Grover Search Lab',
        'description': 'Implement Grover diffusion + phase oracle and plot target probability across iterations.',
        'simulator_stack': 'Qiskit Aer + Matplotlib (local CPU)',
        'github_reference': 'grover-amplitude-amplification-sim',
        'kaggle_reference': 'Grover Search Unstructured Database Simulator',
    },
    'B12': {
        'title': '3-Qubit Bit-Flip Error Correction & Teleportation Capstone',
        'description': 'Simulate quantum state teleportation and 3-qubit bit-flip syndrome detection + recovery locally.',
        'simulator_stack': 'Qiskit Aer (local CPU, no hardware needed)',
        'github_reference': 'quantum-teleportation-qec-capstone',
        'kaggle_reference': 'Quantum Teleportation & 3-Qubit QEC Capstone',
    },
}

REGIONAL_PRICING_AND_GATEWAYS = {
    'deployment_mode': 'local_quantum_simulator_only',
    'edtech_benchmarks': {
        'Udemy': '$79.99-$199.99 list ($10.99-$19.99 sale)',
        'Brilliant': '$27.99/mo or ~$160-$200/yr',
        'Coursera': '$39-$79/mo or $399-$499/yr',
        'MIT_xPRO': '$1,500-$2,500 executive cohort',
    },
    'regions': {
        'India': {'currency': 'INR', 'launch_price': 4999, 'list_price': 7999, 'gst_percent': 18, 'primary_gateway': 'Razorpay', 'fallback_gateways': ['Stripe', 'PayPal']},
        'United States': {'currency': 'USD', 'launch_price': 79, 'list_price': 129, 'primary_gateway': 'Stripe', 'fallback_gateways': ['PayPal', 'Wise']},
        'United Kingdom': {'currency': 'GBP', 'launch_price': 65, 'list_price': 99, 'primary_gateway': 'Wise', 'fallback_gateways': ['Stripe', 'GoCardless', 'PayPal']},
        'European Union': {'currency': 'EUR', 'launch_price': 75, 'list_price': 119, 'primary_gateway': 'Wise', 'fallback_gateways': ['Stripe', 'GoCardless', 'PayPal']},
        'Africa': {'currency': 'USD', 'launch_price': 39, 'list_price': 79, 'primary_gateway': 'Paystack / Flutterwave / Mpesa', 'fallback_gateways': ['Stripe', 'PayPal']},
        'Rest of World': {'currency': 'USD', 'launch_price': 79, 'list_price': 129, 'primary_gateway': 'Stripe', 'fallback_gateways': ['PayPal', 'Wise']},
    },
}


def natural_key(path: str):
    name = os.path.basename(path)
    m = re.match(r'B(\d+)_(\d+)', name)
    return (int(m.group(1)), int(m.group(2))) if m else (999, 999)


def scene_to_markdown(s: dict) -> str:
    heading = s.get('heading') or s.get('title') or s.get('headline') or ''
    lines = []
    if heading:
        lines.append(f'### {heading}')
    if s.get('formula'):
        lines.append(f"\n`{s['formula']}`\n")
    if s.get('explanation'):
        lines.append(s['explanation'])
    if s.get('subheading'):
        lines.append(f"**{s['subheading']}**")
    for pt in s.get('points', []) or s.get('steps', []):
        lines.append(f'- {pt}')
    if s.get('leftTitle') or s.get('rightTitle'):
        lines.append(f"\n**{s.get('leftTitle', '')}**")
        for pt in s.get('leftPoints', []):
            lines.append(f'- {pt}')
        lines.append(f"\n**{s.get('rightTitle', '')}**")
        for pt in s.get('rightPoints', []):
            lines.append(f'- {pt}')
    return '\n'.join(lines)


def main():
    files = sorted(glob.glob('lectures_workspace/notepad/B*_scenes.json'), key=natural_key)
    chapters = {}
    lessons = []
    quizzes = []
    assignments = []

    for f in files:
        cid = os.path.basename(f).replace('_scenes.json', '')
        mod = cid.split('_')[0]
        data = json.load(open(f, encoding='utf-8'))
        scenes = data.get('scenes', [])
        if not scenes:
            continue

        title_scene = scenes[0]
        lesson_title = title_scene.get('title') or title_scene.get('heading') or cid

        if mod not in chapters:
            chapters[mod] = {
                'doctype': 'Course Chapter',
                'module_id': mod,
                'title': MODULE_TITLES.get(mod, f'Module {mod}'),
                'lessons': [],
            }

        # Lesson Markdown Notes (for text learners)
        md_parts = [f"# {cid}: {lesson_title}\n"]
        quiz_questions = []
        practice_task = None

        for idx, s in enumerate(scenes):
            stype = s.get('type', '')
            if stype not in ('title', 'outro'):
                md_parts.append(scene_to_markdown(s))
            if stype in ('pause_question', 'pause_check') or (s.get('heading') == 'Quick Check'):
                q_text = s.get('subheading') or s.get('heading') or 'Concept Check'
                steps = s.get('steps') or s.get('points') or []
                quiz_questions.append({
                    'question': q_text,
                    'type': 'Open Ended' if not steps else 'Choices',
                    'explanation': ' | '.join(steps),
                    'correct_answer': steps[-1] if steps else (s.get('explanation') or ''),
                    'scene_number': idx + 1,
                })
            if stype == 'outro' and s.get('callToAction'):
                practice_task = s['callToAction'].replace('Practise:', '').replace('Practice:', '').strip()

        lesson_obj = {
            'doctype': 'Course Lesson',
            'class_id': cid,
            'chapter': mod,
            'title': f'{cid}: {lesson_title}',
            'video_file': f'output/{cid}_masterclass.mp4',
            'subtitle_file': f'output/{cid}_masterclass.srt',
            'body_markdown': '\n\n'.join(p for p in md_parts if p.strip()),
            'quiz_id': f'{cid}_QUIZ' if quiz_questions else None,
            'assignment_id': f'{cid}_ASSIGNMENT' if practice_task else None,
        }
        lessons.append(lesson_obj)
        chapters[mod]['lessons'].append(cid)

        if quiz_questions:
            quizzes.append({
                'doctype': 'LMS Quiz',
                'name': f'{cid}_QUIZ',
                'title': f'{cid} Knowledge Check Quiz',
                'passing_percentage': 70,
                'max_attempts': 3,
                'questions': quiz_questions,
            })

        if practice_task:
            assignments.append({
                'doctype': 'LMS Assignment',
                'name': f'{cid}_ASSIGNMENT',
                'title': f'{cid} Practice Assignment',
                'type': 'Text',
                'question': practice_task,
            })

    # Add 12 Module-End Hands-On Projects
    projects = []
    for mod, proj in MODULE_PROJECTS.items():
        if mod in chapters:
            projects.append({
                'doctype': 'LMS Assignment',
                'name': f'{mod}_HANDS_ON_PROJECT',
                'title': f"{mod} Hands-On Project: {proj['title']}",
                'type': 'URL',
                'question': (
                    f"{proj['description']}\n\n"
                    f"**Simulator Stack:** {proj['simulator_stack']}\n"
                    f"**GitHub Reference Pattern:** `{proj['github_reference']}`\n"
                    f"**Kaggle Notebook Template:** {proj['kaggle_reference']}\n"
                    f"**Submission:** Submit your GitHub repo or Kaggle Notebook URL."
                ),
                'simulator_stack': proj['simulator_stack'],
                'github_reference': proj['github_reference'],
                'kaggle_reference': proj['kaggle_reference'],
                'chapter': mod,
            })

    bundle = {
        'course': {
            'doctype': 'LMS Course',
            'title': 'Quantum Nova — Professional Quantum Computing (Beginner)',
            'short_introduction': '38-class structured quantum computing curriculum from complex amplitudes to quantum algorithms (100% local quantum simulator labs).',
            'published': 1,
            'paid_course': 1,
            'course_price': 4999,
            'currency': 'INR',
            'amount_usd': 79,
            'enable_certification': 1,
            'paid_certificate': 0,
            'certificate_template': 'Quantum Nova Labs Verified Certificate',
            'disable_self_learning': 0,
        },
        'pricing_and_gateways': REGIONAL_PRICING_AND_GATEWAYS,
        'chapters': list(chapters.values()),
        'lessons': lessons,
        'quizzes': quizzes,
        'assignments': assignments,
        'hands_on_projects': projects,
    }

    out_dir = os.path.join('output', 'frappe_lms_bundle')
    os.makedirs(out_dir, exist_ok=True)
    out_path = os.path.join(out_dir, 'qnova_course_bundle.json')
    with open(out_path, 'w', encoding='utf-8') as f:
        json.dump(bundle, f, indent=2, ensure_ascii=False)

    total_q = sum(len(q['questions']) for q in quizzes)
    print(f'Exported Frappe LMS bundle to: {out_path}')
    print(f'  Chapters: {len(chapters)} | Lessons: {len(lessons)} | Quizzes: {len(quizzes)} ({total_q} questions) | Assignments: {len(assignments)} | Hands-On Projects: {len(projects)}')


if __name__ == '__main__':
    main()
