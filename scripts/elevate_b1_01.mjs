import fs from 'fs';

console.log('--- Elevating B1_01 to Conversational Masterclass Standard ---');

// seg_01
const s01 = {
  segmentId: "seg_01",
  scenes: [
    {
      type: "title",
      beat: "hook",
      title: "Complex Numbers: The Basics",
      subtitle: "The Master Flight Plan & 2D Amplitudes",
      badge: "Beginner · Module B1",
      narration: "Welcome to Quantum Computing! In this masterclass series, we take you from scratch to running real quantum circuits. We begin with our Foundations Bridge, exploring the mathematical language of quantum amplitudes."
    },
    {
      type: "line_to_plane",
      heading: "Two Kinds of Number",
      subheading: "A line has one direction; a plane has two",
      real: 3,
      imaginary: 2,
      explanation: "Across and up give a size and an angle.",
      beat: "intuition",
      sources: ["Slide 12"],
      narration: "An ordinary real number lives on a one-dimensional line: it can only move forward or backward. But quantum amplitudes need both size and direction: they live on a whole two-dimensional plane. Think of a single road versus an open canvas."
    },
    {
      type: "equation_build",
      variant: "recap",
      heading: "By the End of This Class",
      steps: [
        "i² = −1",
        "z = a + bi",
        "z*   and   |z|",
        "e^(iθ) = cos θ + i sin θ"
      ],
      notes: [
        "use the imaginary unit i",
        "plot and calculate with complex numbers",
        "find the conjugate and the size",
        "use angles and Euler’s formula"
      ],
      beat: "define",
      sources: ["Slide 12", "Slide 13", "Slide 15", "Slide 17"],
      narration: "In this first class, you will master the imaginary unit i, calculate across the plane, find lengths, and rotate arrows with Euler's formula. Let's build your quantum toolkit.",
      stageCues: [0, 1, 2, 3]
    }
  ]
};
fs.writeFileSync('course_content/B1/B1_01/seg_01.json', JSON.stringify(s01, null, 2));

// seg_02
const s02 = {
  segmentId: "seg_02",
  scenes: [
    {
      type: "math_formula",
      beat: "define",
      sources: ["Slide 12"],
      heading: "The Imaginary Unit",
      formula: "i² = −1",
      explanation: "No ordinary number squares to −1, so we name one that does",
      points: [
        "Ordinary squares are never negative",
        "i is a new number with i × i = −1",
        "Everything else follows from this rule"
      ],
      narration: "In everyday math, squares are never negative. But quantum mechanics needs something more. So we define a brand-new number, the imaginary unit i, where i squared equals minus one."
    },
    {
      type: "equation_build",
      heading: "Powers of i Repeat",
      subheading: "A cycle of four",
      steps: [
        "i¹ = i",
        "i² = −1",
        "i³ = i² × i = −i",
        "i⁴ = i² × i² = 1"
      ],
      notes: [
        "the first power",
        "by definition",
        "minus one times i",
        "minus one times minus one, then the cycle restarts"
      ],
      marks: ["i", "−1", "−i", "1"],
      beat: "example",
      sources: ["Slide 14"],
      narration: "Now, notice what happens as powers of i build up. The first power is i. Squaring it gives minus one. Cubing it yields minus i. And i to the fourth brings us right back to positive one, repeating every four steps.",
      stageCues: [1, 2, 3, 4]
    },
    {
      type: "pause_check",
      heading: "Pause and Simplify",
      subheading: "What is i⁷?",
      steps: [
        "7 = 4 + 3",
        "i⁷ = i³",
        "i⁷ = −i"
      ],
      notes: [
        "seven is four plus three",
        "the four-step cycle drops away",
        "i³ is minus i"
      ],
      beat: "check",
      sources: ["Slide 14"],
      narration: "Pause and simplify: what is i to the seventh power? Seven is four plus three. The four-step lap resets to one, leaving i cubed. And i cubed equals minus i."
    }
  ]
};
fs.writeFileSync('course_content/B1/B1_01/seg_02.json', JSON.stringify(s02, null, 2));

// seg_03
const s03 = {
  segmentId: "seg_03",
  scenes: [
    {
      type: "complex_plane",
      beat: "define",
      sources: ["Slide 12"],
      heading: "Complex Numbers on a Plane",
      subheading: "Real part across, imaginary part up",
      plotPoints: [
        { label: "3 + 2i", re: 3, im: 2 },
        { label: "−1 + i", re: -1, im: 1 },
        { label: "2 − i", re: 2, im: -1 }
      ],
      caption: "z = a + bi sits at the point (a, b)",
      narration: "Write z as a plus b i: real part across, imaginary part up. Three plus two i is three across, two up. Minus one plus i is one back, one up. Two minus i is two across, one down."
    },
    {
      type: "complex_number_motion",
      heading: "Reading z = a + bi",
      subheading: "Two ordinary numbers in one",
      real: 3,
      imaginary: 2,
      label: "z = 3 + 2i",
      explanation: "a is how far across, b is how far up.",
      beat: "formal",
      sources: ["Slide 12"],
      narration: "Take a close look at z equals three plus two i. The real part a tells us how far to move horizontally, while the imaginary part b drives us vertically upward. Two numbers pin down one unique position."
    },
    {
      type: "pause_check",
      heading: "Pause and Locate",
      subheading: "Where does −2i sit on the plane?",
      steps: [
        "real part = 0",
        "imaginary part = −2",
        "−2i is on the vertical axis"
      ],
      notes: [
        "no movement across",
        "two steps down",
        "below the origin"
      ],
      beat: "check",
      sources: ["Slide 12"],
      narration: "Now, pause and test yourself: where on this plane would minus two i sit? The real part is zero, so there is no horizontal movement. The imaginary part is minus two, dropping straight down on the vertical axis."
    }
  ]
};
fs.writeFileSync('course_content/B1/B1_01/seg_03.json', JSON.stringify(s03, null, 2));

// seg_04
const s04 = {
  segmentId: "seg_04",
  scenes: [
    {
      type: "equation_build",
      heading: "The Two Basic Rules",
      subheading: "Add part by part, multiply by expanding",
      steps: [
        "(a + bi) + (c + di) = (a + c) + (b + d)i",
        "(a + bi)(c + di) = (ac − bd) + (ad + bc)i"
      ],
      notes: [
        "adding: real with real, imaginary with imaginary",
        "multiplying: expand the brackets, then i² = −1"
      ],
      marks: [
        "(a + c) + (b + d)i",
        "(ac − bd) + (ad + bc)i"
      ],
      beat: "formal",
      sources: ["Slide 13", "Slide 14"],
      narration: "Adding complex numbers is intuitive: just combine like parts. To multiply, expand the brackets like ordinary algebra, and then convert every i squared into minus one."
    },
    {
      type: "equation_build",
      heading: "Worked Example",
      subheading: "(2 + 3i)(1 − i)",
      steps: [
        "2 − 2i + 3i − 3i²",
        "2 − 2i + 3i + 3",
        "(2 + 3) + (−2i + 3i)",
        "5 + i"
      ],
      notes: [
        "expand: four terms",
        "i² = −1, so −3i² = +3",
        "collect real parts and imaginary parts",
        "the result"
      ],
      marks: [
        "2 − 2i + 3i − 3i²",
        "+ 3",
        "(2 + 3) + (−2i + 3i)",
        "5 + i"
      ],
      beat: "example",
      sources: ["Slide 13"],
      narration: "Let's work through two plus three i, times one minus i. Expanding gives four terms. Since i squared is minus one, minus three i squared turns into plus three. Grouping the parts gives five plus i.",
      variant: "morph",
      stageCues: [1, 2, 3, 4]
    },
    {
      type: "pause_check",
      heading: "Pause and Compute",
      subheading: "What is (1 + i)²?",
      steps: [
        "(1 + i)(1 + i) = 1 + i + i + i²",
        "i² = −1, so 1 + i² = 0",
        "(1 + i)² = 2i"
      ],
      notes: [
        "expand",
        "the 1 and the i² cancel",
        "what is left is i + i"
      ],
      beat: "check",
      sources: ["Slide 13"],
      narration: "Pause and compute: what is one plus i squared? Expanding gives one plus i plus i plus i squared. The one and the minus one cancel out completely, leaving just two i."
    }
  ]
};
fs.writeFileSync('course_content/B1/B1_01/seg_04.json', JSON.stringify(s04, null, 2));

// seg_05
const s05 = {
  segmentId: "seg_05",
  scenes: [
    {
      type: "conjugate_motion",
      heading: "A Number and Its Conjugate",
      subheading: "z* flips the sign of the imaginary part",
      real: 0.6,
      imaginary: 0.8,
      explanation: "Mirror images across the real axis, at the same distance from the origin.",
      beat: "define",
      sources: ["Slide 15", "Slide 16"],
      narration: "Meet an indispensable tool: the complex conjugate, written z star. It simply flips the sign of the imaginary part, creating a mirror reflection across the horizontal real axis."
    },
    {
      type: "equation_build",
      heading: "Size from the Conjugate",
      subheading: "|z| is the distance from the origin",
      steps: [
        "(a + bi)(a − bi) = a² + b²",
        "a² + b² ≥ 0",
        "z · z* = |z|²",
        "0.6² + 0.8² = 0.36 + 0.64 = 1"
      ],
      notes: [
        "the imaginary terms cancel",
        "a sum of squares is never negative",
        "the squared size, or magnitude",
        "so |z|² = 1 for 0.6 + 0.8i"
      ],
      marks: ["a² + b²", "≥ 0", "|z|²", "1"],
      beat: "formal",
      sources: ["Slide 15", "Slide 16"],
      narration: "Now watch what happens when you multiply any number by its conjugate: the cross-terms vanish completely, leaving a squared plus b squared. This sum is never negative, giving the squared length, or magnitude.",
      stageCues: [1, 2, 3, 4]
    },
    {
      type: "pause_check",
      heading: "Pause and Divide",
      subheading: "What is 1 / (1 + i)?",
      steps: [
        "1 / (1 + i) = (1 − i) / ((1 + i)(1 − i))",
        "(1 + i)(1 − i) = 1 + 1 = 2",
        "1 / (1 + i) = (1 − i) / 2 = 0.5 − 0.5i"
      ],
      notes: [
        "multiply top and bottom by 1 − i",
        "the bottom becomes 1² + 1² = 2",
        "divide each part by 2"
      ],
      beat: "check",
      sources: ["Slide 13"],
      narration: "Pause and test division: what is one divided by one plus i? Multiply top and bottom by the conjugate, one minus i. The denominator turns into two, giving zero point five minus zero point five i."
    }
  ]
};
fs.writeFileSync('course_content/B1/B1_01/seg_05.json', JSON.stringify(s05, null, 2));

// seg_06
const s06 = {
  segmentId: "seg_06",
  scenes: [
    {
      type: "unit_circle_motion",
      variant: "stops",
      heading: "Measuring Angles in Radians",
      subheading: "Degrees and radians measure the same turn",
      angleStops: [359.9, 180, 90],
      angleEndDeg: 90,
      stopLabels: ["360° = 2π", "180° = π", "90° = π/2"],
      explanation: "Full turn, half turn, quarter turn.",
      beat: "define",
      sources: ["Slide 17", "Slide 18"],
      narration: "To navigate this two-dimensional canvas with precision, we measure rotations in radians. A full circle is two pi radians, a half-turn is pi, and a quarter-turn is pi over two."
    },
    {
      type: "unit_circle_motion",
      variant: "cossin",
      heading: "Cosine and Sine",
      subheading: "On a circle of radius 1 around the origin",
      angleStartDeg: 0,
      angleEndDeg: 330,
      beat: "intuition",
      sources: ["Slide 17", "Slide 18"],
      narration: "Imagine a pointer anchored at the origin, sweeping around a circle of radius one. Cosine simply tells you how far across the pointer reaches horizontally, while sine tells you how high it reaches vertically."
    },
    {
      type: "pause_check",
      heading: "Pause and Read the Circle",
      subheading: "Angle 90°: cos and sin?",
      steps: [
        "90° is a quarter turn: the top of the circle",
        "across = 0, so cos 90° = 0",
        "up = 1, so sin 90° = 1"
      ],
      notes: ["", "cosine is how far across", "sine is how far up"],
      beat: "check",
      sources: ["Slide 17"],
      narration: "Pause and test your intuition: at ninety degrees, what are cosine and sine? At a ninety-degree quarter-turn, the pointer stands straight up. Its horizontal reach is zero, so cosine is zero, and sine is one."
    }
  ]
};
fs.writeFileSync('course_content/B1/B1_01/seg_06.json', JSON.stringify(s06, null, 2));

// seg_07
const s07 = {
  segmentId: "seg_07",
  scenes: [
    {
      type: "unit_circle_motion",
      variant: "euler",
      heading: "Euler’s Formula",
      subheading: "e^(iθ) = cos θ + i·sin θ",
      angleStartDeg: 0,
      angleEndDeg: 300,
      beat: "formal",
      sources: ["Slide 17", "Slide 18"],
      narration: "Here is Euler's famous formula: e to the i theta equals cosine theta plus i sine theta. As theta increases, this point glides smoothly around the unit circle, turning through an angle while keeping its length at exactly one."
    },
    {
      type: "equation_build",
      beat: "formal",
      sources: ["Slide 17", "Slide 18"],
      heading: "Polar Form",
      subheading: "Size times a point on the unit circle",
      steps: [
        "z = r · e^(iθ)",
        "tan θ = b/a",
        "θ = atan2(b, a)"
      ],
      notes: [
        "polar form: size r, angle θ",
        "the right triangle gives the angle",
        "the signs of a and b choose the quadrant"
      ],
      marks: ["r", "b/a", "atan2"],
      stageCues: [0, 1, 2],
      narration: "This gives us polar form: z equals r times e to the i theta. The magnitude r scales the arrow, while theta sets its direction. To find the angle, tangent of theta equals b over a."
    },
    {
      type: "pause_check",
      heading: "Pause and Check Angle",
      subheading: "What angle does 1 + i make?",
      steps: [
        "z = 1 + 1i, so a = 1, b = 1",
        "tan θ = 1/1 = 1",
        "θ = 45° = π/4"
      ],
      notes: [
        "equal across and up",
        "ratio of parts",
        "quarter of a half-turn"
      ],
      beat: "check",
      sources: ["Slide 17"],
      narration: "Pause and test this: what angle does one plus i make with the positive real axis? Both a and b equal one, so tangent theta is one. That means theta is pi over four, or forty-five degrees."
    }
  ]
};
fs.writeFileSync('course_content/B1/B1_01/seg_07.json', JSON.stringify(s07, null, 2));

// seg_08
const s08 = {
  segmentId: "seg_08",
  scenes: [
    {
      type: "equation_build",
      heading: "Multiplying Adds Angles",
      subheading: "e^(iα) · e^(iβ) = e^(i(α + β))",
      steps: [
        "|z_1 · z_2| = |z_1| × |z_2|",
        "angle(z_1 · z_2) = α + β",
        "z · e^(iθ): same size, turned by θ"
      ],
      notes: [
        "sizes multiply",
        "angles add",
        "e^(iθ) has size 1, so it only turns a number"
      ],
      marks: ["×", "α + β", "turned by θ"],
      beat: "formal",
      sources: ["Slide 17", "Slide 18"],
      narration: "When you multiply two complex numbers, their lengths multiply, but their angles add together. Because e to the i theta has a length of exactly one, multiplying by it simply rotates the arrow."
    },
    {
      type: "unit_circle_motion",
      variant: "stops",
      heading: "Turning 1 by Quarter Turns",
      subheading: "Each multiplication by i turns the point 90° counter-clockwise",
      angleStops: [0, 90, 180, 270],
      angleEndDeg: 270,
      stopLabels: ["1", "i", "−1", "−i"],
      multiplier: "i",
      explanation: "Each × i is a quarter turn. The size stays 1.",
      beat: "example",
      sources: ["Slide 19", "Slide 20"],
      narration: "Now watch the geometric magic of multiplying by i. Start at positive one. Multiply by i, and you rotate ninety degrees to i. Multiply again: ninety degrees more lands on minus one. Four quarter-turns complete a full circle."
    },
    {
      type: "pause_check",
      heading: "Pause and Check with Angles",
      subheading: "(1 + i)² again, using sizes and angles",
      steps: [
        "|1 + i| = √2, angle = 45°",
        "size: (√2)² = 2",
        "angle: 45° + 45° = 90°",
        "result: size 2 at angle 90° = 2i"
      ],
      notes: [
        "polar form of 1 + i",
        "square the size",
        "double the angle",
        "matches our algebra from before"
      ],
      beat: "check",
      sources: ["Slide 17", "Slide 19"],
      narration: "Pause and verify: what happens if you square one plus i using angles? The length root two squared gives two, and the angle forty-five degrees doubles to ninety degrees. That lands directly on two i."
    }
  ]
};
fs.writeFileSync('course_content/B1/B1_01/seg_08.json', JSON.stringify(s08, null, 2));

// seg_09
const s09 = {
  segmentId: "seg_09",
  scenes: [
    {
      type: "comparison",
      beat: "intuition",
      sources: ["Slide 15", "Slide 16", "Slide 19", "Slide 20"],
      heading: "What Each Part Will Do in Quantum Computing",
      leftTitle: "Size |z|",
      leftPoints: [
        "Squared, it gives a probability",
        "|z|² is never negative"
      ],
      rightTitle: "Angle (phase)",
      rightPoints: [
        "Does not change that probability",
        "Decides how numbers add or cancel"
      ],
      narration: "Now you can see why quantum mechanics relies on complex numbers. The magnitude, squared, gives an outcome probability. But the angle, or phase, decides whether two competing computational paths reinforce each other or cancel."
    },
    {
      type: "vector_plane",
      beat: "example",
      sources: ["Slide 15", "Slide 19"],
      heading: "Cancelling Amplitudes",
      subheading: "Equal size, opposite phase",
      arrows: [
        { label: "1e^(i0°)", x: 1, y: 0, color: "real", stage: 0, dy: -22 },
        { label: "1e^(i180°)", x: -1, y: 0, color: "imag", stage: 1, dy: -22 }
      ],
      steps: [
        "1e^(i0°) = 1",
        "1e^(i180°) = −1",
        "1e^(i0°) + 1e^(i180°) = 0",
        "equal sizes, opposite phase: cancel"
      ],
      lineStages: [0, 1, 2, 2],
      narration: "Take a look at these two arrows in the plane: both have length one, but their phases differ by one hundred and eighty degrees. When they meet, they add to zero! This destructive cancellation is the secret engine behind quantum algorithms."
    },
    {
      type: "pause_check",
      heading: "Pause and Compare",
      subheading: "Why can't classical probabilities cancel?",
      steps: [
        "classical probability: real number ≥ 0",
        "adding positives only grows: 0.5 + 0.5 = 1",
        "quantum amplitudes have phase: 1 + (−1) = 0"
      ],
      notes: [
        "real probabilities",
        "no negative probabilities",
        "phase enables cancellation"
      ],
      beat: "check",
      sources: ["Slide 15", "Slide 19"],
      narration: "Pause and reflect: why can't classical probabilities do this? Classical probabilities are always non-negative real numbers; adding them only increases the sum. Only complex amplitudes, with phase, can subtract and cancel down to zero."
    }
  ]
};
fs.writeFileSync('course_content/B1/B1_01/seg_09.json', JSON.stringify(s09, null, 2));

// seg_10
const s10 = {
  segmentId: "seg_10",
  scenes: [
    {
      type: "equation_build",
      variant: "recap",
      heading: "What We Learned",
      steps: [
        "i² = −1",
        "z · z* = |z|²",
        "z = r · e^(iθ)",
        "1e^(i0°) + 1e^(i180°) = 0"
      ],
      notes: [
        "powers of i repeat every four",
        "the squared size, never negative",
        "size r, angle θ",
        "equal size, opposite phase: zero"
      ],
      beat: "recap",
      sources: ["Slide 12", "Slide 14", "Slide 16", "Slide 18", "Slide 20"],
      narration: "Let's bring our journey together. Starting from i squared equals minus one, we built a two-dimensional world where numbers have both size and direction, polar forms rotate arrows, and opposite phases cancel to zero.",
      stageCues: [1, 2, 3, 4]
    },
    {
      type: "pause_check",
      heading: "Quick Check",
      subheading: "|3 + 4i| = ?",
      steps: [
        "3² + 4² = 9 + 16 = 25",
        "|3 + 4i| = √25 = 5"
      ],
      notes: [
        "square the parts",
        "take the square root"
      ],
      beat: "check",
      sources: ["Slide 15", "Slide 16"],
      narration: "One final quick check: what is the magnitude of three plus four i? Square three and four to get nine and sixteen, summing to twenty-five. Taking the square root gives exactly five."
    },
    {
      type: "outro",
      beat: "recap",
      headline: "Next: Vectors & Inner Products",
      subtext: "Lists of complex numbers",
      callToAction: "Homework: expand (1 − 2i)(3 + i) and find its size",
      narration: "Next class in Module B1, we stack these complex numbers into state vectors and measure their overlap with inner products. Until then, try computing the magnitude of one minus two i times three plus i."
    }
  ]
};
fs.writeFileSync('course_content/B1/B1_01/seg_10.json', JSON.stringify(s10, null, 2));

console.log('--- All 10 segments of B1_01 elevated successfully ---');

