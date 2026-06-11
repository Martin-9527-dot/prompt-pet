// tests/api-client.test.js
const { test } = require('node:test');
const assert = require('node:assert');

test('api client exports callAI function', () => {
  const { callAI } = require('../src/main/api-client.js');
  assert.strictEqual(typeof callAI, 'function');
});

test('api client throws on missing deepseek key', async () => {
  const { callAI } = require('../src/main/api-client.js');
  const config = { api: { engine: 'deepseek', deepseekKey: '' } };
  await assert.rejects(
    () => callAI(config, [{ role: 'user', content: 'hello' }]),
    /API Key 未设置/
  );
});

test('api client throws on missing claude key', async () => {
  const { callAI } = require('../src/main/api-client.js');
  const config = { api: { engine: 'claude', claudeKey: '' } };
  await assert.rejects(
    () => callAI(config, [{ role: 'user', content: 'hello' }]),
    /API Key 未设置/
  );
});
