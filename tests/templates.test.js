// tests/templates.test.js
const { test } = require('node:test');
const assert = require('node:assert');

test('templates module exports getTemplates function', () => {
  // 用 proxyquire 或直接验证模块结构
  const templates = require('../src/main/templates.js');
  assert.strictEqual(typeof templates.getTemplates, 'function');
});
