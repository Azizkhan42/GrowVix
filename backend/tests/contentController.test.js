import test from 'node:test';
import assert from 'node:assert/strict';
import { extractContentSubject, generateSmartContent } from '../controllers/contentController.js';

test('extracts the subject from a natural-language content request', () => {
  const subject = extractContentSubject(
    'provide me content about mic for my facebook audience in a way that actually makes sense.'
  );

  assert.equal(subject, 'mic');
});

test('microphone fallback variations stay relevant to the requested subject', () => {
  const result = generateSmartContent('mic', 'facebook', 'Educational', '', 'education');

  assert.equal(result.variations.length, 3);
  assert.ok(result.variations.every(variation => /mic|microphone|audio/i.test(variation.caption)));
  assert.ok(result.variations[0].caption.includes('background noise'));
  assert.ok(result.variations[0].hashtags.includes('#AudioTips'));
});
