// tests/personalities.test.js
const { test } = require('node:test');
const assert = require('node:assert');

test('personalities module exports getPersonality and listPersonalities', () => {
  const { getPersonality, listPersonalities } = require('../src/renderer/pet/personalities.js');
  assert.strictEqual(typeof getPersonality, 'function');
  assert.strictEqual(typeof listPersonalities, 'function');
});

test('listPersonalities returns 4 personalities', () => {
  const { listPersonalities } = require('../src/renderer/pet/personalities.js');
  const list = listPersonalities();
  assert.strictEqual(list.length, 4);
  assert.ok(list.find(p => p.id === 'warm'));
  assert.ok(list.find(p => p.id === 'tsundere'));
  assert.ok(list.find(p => p.id === 'sarcastic'));
  assert.ok(list.find(p => p.id === 'mentor'));
});

test('getPersonality returns correct personality by id', () => {
  const { getPersonality } = require('../src/renderer/pet/personalities.js');
  const warm = getPersonality('warm');
  assert.strictEqual(warm.name, '暖心型');
  assert.ok(warm.phrases.optimizeDone);
  assert.ok(warm.phrases.bubbleTip);
  assert.ok(warm.phrases.welcomeBack);
});

test('getPersonality with invalid id falls back to warm', () => {
  const { getPersonality } = require('../src/renderer/pet/personalities.js');
  const unknown = getPersonality('nonexistent');
  assert.strictEqual(unknown.id, 'warm');
});
