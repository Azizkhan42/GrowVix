import test from 'node:test';
import assert from 'node:assert/strict';
import { isCloudflareConfigured, getConfiguredTextModel, DEFAULT_TEXT_MODEL } from '../services/ai/index.js';

test('Cloudflare AI default text model is configured', () => {
  assert.equal(DEFAULT_TEXT_MODEL, '@cf/zai-org/glm-4.7-flash');
});

test('getConfiguredTextModel returns env or default', () => {
  const model = getConfiguredTextModel();
  assert.equal(model, '@cf/zai-org/glm-4.7-flash');
});

test('isCloudflareConfigured returns boolean', () => {
  assert.equal(typeof isCloudflareConfigured(), 'boolean');
});
