import test from 'node:test';
import assert from 'node:assert/strict';
import { buildGeminiGenerationConfig } from '../services/aiService.js';

test('Gemini 3.x requests omit deprecated sampling parameters', () => {
  const config = buildGeminiGenerationConfig('gemini-3.6-flash', {
    temperature: 0.85,
    max_tokens: 3000
  });

  assert.deepEqual(config, { maxOutputTokens: 3000 });
});

test('older Gemini models retain supported temperature configuration', () => {
  const config = buildGeminiGenerationConfig('gemini-2.5-flash', {
    temperature: 0.5,
    max_tokens: 1500
  });

  assert.deepEqual(config, { maxOutputTokens: 1500, temperature: 0.5 });
});
