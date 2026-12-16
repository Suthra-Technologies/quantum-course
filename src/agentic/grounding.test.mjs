import test from 'node:test';
import assert from 'node:assert/strict';
import { focusedKnowledge, citableLabels } from './grounding.ts';

const brief = {
  classTitle: 'Quantum Fourier Transform',
  knowledgeContent: [
    '[Slide 10]: Introductory algebra and arithmetic review.',
    '[Slide 11]: Quantum Fourier Transform uses controlled phase rotations and Hadamard gates.',
    '[Slide 12]: Advanced error correction and surface code thresholds.'
  ].join('\n\n'),
  segment: { plan: { title: 'QFT controlled phase rotations', objective: 'Trace the circuit', keyPoints: [], newTerms: [] } }
};

test('focused knowledge selects relevant blocks instead of arbitrary first blocks', () => {
  const context = focusedKnowledge(brief, 5000);
  assert.match(context, /<<Slide 11>>/);
  assert.doesNotMatch(context, /<<Slide 10>>/);
  assert.doesNotMatch(context, /<<Slide 12>>/);
});

test('citation allow-list is limited to the context actually shown to the writer', () => {
  const context = focusedKnowledge(brief, 5000);
  const allowed = citableLabels(context);
  assert.equal(allowed.has('slide 11'), true);
  assert.equal(allowed.has('slide 10'), false);
});

test('no keyword overlap returns no source context rather than unrelated content', () => {
  const empty = focusedKnowledge({
    classTitle: 'Quantum Fourier Transform',
    knowledgeContent: '[Slide 1]: Classical algebra exercises.',
    segment: { plan: { title: 'Quantum Fourier Transform controlled rotations', objective: 'Calculate', keyPoints: [], newTerms: [] } }
  }, 1000);
  assert.equal(empty, '');
});
