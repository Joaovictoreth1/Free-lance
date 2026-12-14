import assert from 'node:assert/strict';
import test from 'node:test';
import { normalizeSteps, progressLabel, readSteps, toggleStep } from '../../assets/preparacao-model.js';

const allowed = ['scope', 'inventory', 'review'];

test('stored steps are restricted to known IDs and shown in checklist order', () => {
  assert.deepEqual(readSteps('["review","scope","scope","legacy"]', allowed), ['scope', 'review']);
  assert.deepEqual(normalizeSteps([null, {}, 'inventory'], allowed), ['inventory']);
});

test('malformed, missing and incompatible stored values start unchecked', () => {
  for (const value of [null, '', '[', '{}', '"scope"', '42']) {
    assert.deepEqual(readSteps(value, allowed), []);
  }
});

test('mark and unmark operations are immutable and idempotent', () => {
  const original = Object.freeze(['review']);
  assert.deepEqual(toggleStep(original, 'scope', true, allowed), ['scope', 'review']);
  assert.deepEqual(toggleStep(original, 'review', true, allowed), ['review']);
  assert.deepEqual(toggleStep(original, 'review', false, allowed), []);
  assert.deepEqual(toggleStep(original, 'legacy', true, allowed), original);
  assert.deepEqual(original, ['review']);
});

test('progress distinguishes incomplete and completed preparation', () => {
  assert.equal(progressLabel(0, 3), '0 de 3 etapas marcadas.');
  assert.equal(progressLabel(3, 3), 'Preparação concluída: 3 de 3 etapas.');
});
