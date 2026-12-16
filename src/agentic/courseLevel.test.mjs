import test from 'node:test';
import assert from 'node:assert/strict';
import { courseLevelIndex } from './courseLevel.ts';

test('maps named course levels', () => {
  assert.equal(courseLevelIndex('Prerequisites'), 0);
  assert.equal(courseLevelIndex('Beginner'), 1);
  assert.equal(courseLevelIndex('Intermediate'), 2);
  assert.equal(courseLevelIndex('Advanced'), 3);
});

test('maps numeric and mixed curriculum labels', () => {
  assert.equal(courseLevelIndex('Level 00 · Prerequisites'), 0);
  assert.equal(courseLevelIndex('Level 02: Intermediate'), 2);
  assert.equal(courseLevelIndex('Foundations (Level 1)'), 1);
  assert.equal(courseLevelIndex('3'), 3);
});

test('does not infer a level from unrelated digits', () => {
  assert.equal(courseLevelIndex('B1_01'), undefined);
  assert.equal(courseLevelIndex('Quantum Computing'), undefined);
  assert.equal(courseLevelIndex(undefined), undefined);
});
