import test from 'node:test';
import assert from 'node:assert/strict';
import { extractContentSubject } from '../controllers/contentController.js';

test('extracts the subject from a natural-language content request', () => {
  const subject = extractContentSubject(
    'provide me content about mic for my facebook audience in a way that actually makes sense.'
  );

  assert.equal(subject, 'mic');
});
