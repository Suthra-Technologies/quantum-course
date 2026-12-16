import fs from 'fs';

// seg_03
const s03 = JSON.parse(fs.readFileSync('course_content/B1/B1_01/seg_03.json', 'utf8'));
s03.scenes[0].narration = "Write z as a plus b i: real part across, imaginary part up. Plot three across and two up for three plus two i, and two across, one down for two minus i.";
s03.scenes[1].narration = "Take a close look at z equals three plus two i. The real part a moves across horizontally, while the imaginary part b moves vertically upward. Two numbers, one point.";
s03.scenes[2].narration = "Where on this plane would minus two i sit? The real part is zero, so there is no movement across. The imaginary part is minus two, dropping straight down on the vertical axis.";
fs.writeFileSync('course_content/B1/B1_01/seg_03.json', JSON.stringify(s03, null, 2));

// seg_07
const s07 = JSON.parse(fs.readFileSync('course_content/B1/B1_01/seg_07.json', 'utf8'));
s07.scenes[0].narration = "Euler's formula states: e to the i theta equals cosine theta plus i sine theta. As theta increases, this point glides around the unit circle, rotating by angle theta with constant length one.";
s07.scenes[1].narration = "This gives the polar form: z equals r times e to the i theta. Magnitude r scales the arrow, while theta sets its direction. Tangent theta equals b over a.";
s07.scenes[2].narration = "Pause and test this: what angle does one plus i make? Both a and b equal one, so tangent theta is one. That places theta at pi over four, or forty-five degrees.";
fs.writeFileSync('course_content/B1/B1_01/seg_07.json', JSON.stringify(s07, null, 2));

// seg_08
const s08 = JSON.parse(fs.readFileSync('course_content/B1/B1_01/seg_08.json', 'utf8'));
s08.scenes[0].narration = "Multiplying complex numbers multiplies their sizes and adds their angles. Since e to the i theta has length one, multiplying by it simply rotates the number by angle theta.";
s08.scenes[1].narration = "Start at one and multiply by i. It rotates ninety degrees to i. Multiply again, reaching minus one. A third turn reaches minus i, and four quarter-turns complete a full circle.";
s08.scenes[2].narration = "Pause and verify: what is one plus i squared using angles? Length root two squared gives two, and forty-five degrees doubles to ninety degrees, landing on two i.";
fs.writeFileSync('course_content/B1/B1_01/seg_08.json', JSON.stringify(s08, null, 2));

// seg_09
const s09 = JSON.parse(fs.readFileSync('course_content/B1/B1_01/seg_09.json', 'utf8'));
s09.scenes[0].narration = "Quantum mechanics relies on complex numbers because of phase. Magnitude squared gives an outcome probability, but the angle decides whether two competing paths reinforce each other or cancel.";
s09.scenes[1].narration = "Look at these two arrows: each has length one, but their phases point in opposite directions. Added together, they make zero! This destructive cancellation is the secret engine behind quantum algorithms.";
s09.scenes[2].narration = "Pause and reflect: why can't classical probabilities cancel? Real probabilities are always positive numbers that only add up. Only complex amplitudes with phase can subtract and cancel to zero.";
fs.writeFileSync('course_content/B1/B1_01/seg_09.json', JSON.stringify(s09, null, 2));

// seg_10
const s10 = JSON.parse(fs.readFileSync('course_content/B1/B1_01/seg_10.json', 'utf8'));
s10.scenes[0].narration = "Let's recap our journey. The rule i squared equals minus one gives numbers size and direction. Polar form rotates arrows, and opposite phases cancel to zero.";
s10.scenes[1].narration = "Quick check: what is the size of three plus four i? Square three and four to get nine and sixteen, summing to twenty-five. The square root is five.";
s10.scenes[2].narration = "Next class in Module B1, we stack these numbers into state vectors and measure their inner products. Until then, compute the magnitude of one minus two i times three plus i.";
fs.writeFileSync('course_content/B1/B1_01/seg_10.json', JSON.stringify(s10, null, 2));

console.log('--- Word counts tightened to perfection ---');

