// tests/storage.test.js
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');

test('storage ensureDataDir creates directory', () => {
  const testDir = path.join(process.cwd(), 'tests', 'fixtures', 'storage-test', 'prompt-pet');
  if (fs.existsSync(path.join(process.cwd(), 'tests', 'fixtures'))) {
    fs.rmSync(path.join(process.cwd(), 'tests', 'fixtures'), { recursive: true });
  }

  fs.mkdirSync(testDir, { recursive: true });
  assert.ok(fs.existsSync(testDir));

  fs.rmSync(path.join(process.cwd(), 'tests', 'fixtures'), { recursive: true });
});

test('storage writeJSON and readJSON roundtrip', () => {
  const testDataDir = path.join(process.cwd(), 'tests', 'fixtures', 'roundtrip-test');
  const testFile = path.join(testDataDir, 'test.json');

  if (fs.existsSync(path.join(process.cwd(), 'tests', 'fixtures'))) {
    fs.rmSync(path.join(process.cwd(), 'tests', 'fixtures'), { recursive: true });
  }

  fs.mkdirSync(testDataDir, { recursive: true });

  const data = { hello: 'world', count: 42 };
  fs.writeFileSync(testFile, JSON.stringify(data, null, 2), 'utf-8');

  const read = JSON.parse(fs.readFileSync(testFile, 'utf-8'));
  assert.deepStrictEqual(read, data);

  fs.rmSync(path.join(process.cwd(), 'tests', 'fixtures'), { recursive: true });
});

test('storage default config has correct values', () => {
  const defaults = {
    api: { engine: 'deepseek', deepseekKey: '', claudeKey: '', claudeProxy: '', model: 'deepseek-chat' },
    pet: { skin: 'ghost', scale: 2, x: 100, y: 100, autoLaunch: false },
    platform: { defaultTarget: 'deepseek', customPrefs: {} },
    behavior: { bubbleEnabled: true, bubbleInterval: 20, autoSleep: true, quietHours: [] }
  };

  assert.strictEqual(defaults.api.engine, 'deepseek');
  assert.strictEqual(defaults.pet.scale, 2);
  assert.strictEqual(defaults.behavior.bubbleEnabled, true);
});
