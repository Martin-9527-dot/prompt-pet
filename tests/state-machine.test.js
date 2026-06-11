// tests/state-machine.test.js
const { test } = require('node:test');
const assert = require('node:assert');

// Mock SpriteEngine
class MockSpriteEngine {
  constructor() {
    this.state = 'idle';
  }
  setState(s) { this.state = s; }
  getState() { return this.state; }
}

test('state machine starts in idle', () => {
  const engine = new MockSpriteEngine();
  const sm = new (require('../src/renderer/pet/state-machine').StateMachine)(engine);
  sm.start();
  assert.strictEqual(engine.state, 'idle');
});

test('state machine transitions to think on interaction', () => {
  const engine = new MockSpriteEngine();
  const sm = new (require('../src/renderer/pet/state-machine').StateMachine)(engine);
  sm.start();
  sm.onUserInteraction();
  assert.strictEqual(engine.state, 'think');
});

test('state machine transitions to celebrate on optimize done, then idle', (_, done) => {
  const engine = new MockSpriteEngine();
  const sm = new (require('../src/renderer/pet/state-machine').StateMachine)(engine);
  sm.start();
  sm.onOptimizeDone();
  assert.strictEqual(engine.state, 'celebrate');
  setTimeout(() => {
    assert.strictEqual(engine.state, 'idle');
    done();
  }, 2100);
});
