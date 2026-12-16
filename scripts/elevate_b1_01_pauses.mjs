import fs from 'fs';
import path from 'path';

const DIR = 'course_content/B1/B1_01';

const UPDATES = {
  'seg_02.json': {
    heading: 'Simplifying Higher Powers of i',
    narration: 'Now, notice what happens when we simplify higher powers: what is i to the seventh power? Seven breaks into four plus three. The four-step lap resets to one, leaving i cubed, which evaluates directly to minus i.'
  },
  'seg_03.json': {
    heading: 'Locating Purely Imaginary Numbers',
    narration: 'Where on this plane would minus two i sit? The real part is zero, so there is no movement across. The imaginary part is minus two, dropping straight down on the vertical axis.'
  },
  'seg_04.json': {
    heading: 'Squaring a Complex Number',
    narration: 'Let\'s see how multiplication works in practice: what is one plus i squared? Expanding the brackets gives one plus two i plus i squared. Since i squared is minus one, the real parts cancel out, leaving exactly two i.'
  },
  'seg_05.json': {
    heading: 'Dividing with the Complex Conjugate',
    narration: 'Now, let\'s look at division: what is one divided by one plus i? We multiply both numerator and denominator by the complex conjugate, one minus i. The denominator simplifies to two, giving zero point five minus zero point five i.'
  },
  'seg_06.json': {
    heading: 'Evaluating Angles on the Unit Circle',
    narration: 'Now, test your geometric intuition: at ninety degrees, what are cosine and sine? A ninety-degree quarter-turn points straight to the top of the unit circle. Its horizontal reach is zero, so cosine is zero, while its vertical height is one, giving sine equal to one.'
  },
  'seg_07.json': {
    heading: 'Determining the Polar Phase Angle',
    narration: 'Now, consider the phase angle: what angle does one plus i make? Both a and b equal one, so tangent theta is one. That places our angle theta at pi over four, or exactly forty-five degrees.'
  },
  'seg_08.json': {
    heading: 'Geometric Multiplication by Adding Angles',
    narration: 'Notice how elegant this is using angles: what is one plus i squared? The number has magnitude root two and angle forty-five degrees. Squaring doubles the angle to ninety degrees and squares the length to two, landing precisely on two i.'
  },
  'seg_09.json': {
    heading: 'Amplitudes versus Classical Probabilities',
    narration: "Consider this fundamental distinction: why cannot classical probabilities cancel? Real probabilities are strictly non-negative, so they only accumulate. In quantum mechanics, complex amplitudes carry phase angles, allowing opposite signs to subtract and cancel destructively to zero."
  }
};

for (const [file, mod] of Object.entries(UPDATES)) {
  const p = path.join(DIR, file);
  const data = JSON.parse(fs.readFileSync(p, 'utf-8'));
  const s = data.scenes[2]; // scene index 2
  s.heading = mod.heading;
  s.narration = mod.narration;
  fs.writeFileSync(p, JSON.stringify(data, null, 2) + '\n', 'utf-8');
  console.log(`Updated ${file} -> "${mod.heading}"`);
}
