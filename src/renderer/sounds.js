// src/renderer/sounds.js — 8-bit 像素风音效 (Web Audio API)

let audioCtx = null;

function getCtx() {
  if (!audioCtx) {
    try { audioCtx = new (window.AudioContext || window.webkitAudioContext)(); }
    catch { return null; }
  }
  return audioCtx;
}

// 播放音调
function playTone(freq, duration, type, vol) {
  const ctx = getCtx();
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type || 'square';
  osc.frequency.value = freq;
  gain.gain.value = vol || 0.08;
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(ctx.currentTime);
  osc.stop(ctx.currentTime + duration);
}

// 音效预设
function playSkinSwitch() {
  playTone(600, 0.08, 'square', 0.06);
  setTimeout(() => playTone(800, 0.08, 'square', 0.06), 80);
}

function playLevelUp() {
  [523, 659, 784, 1047].forEach((f, i) => {
    setTimeout(() => playTone(f, 0.15, 'square', 0.07), i * 120);
  });
}

function playOptimizeDone() {
  playTone(880, 0.1, 'square', 0.06);
  setTimeout(() => playTone(1100, 0.12, 'square', 0.05), 100);
}

function playAchievement() {
  [523, 659, 784, 1047, 1319].forEach((f, i) => {
    setTimeout(() => playTone(f, 0.15, 'triangle', 0.06), i * 100);
  });
}

function playXpGain() {
  playTone(1200, 0.06, 'square', 0.04);
  setTimeout(() => playTone(1400, 0.06, 'square', 0.04), 60);
}

function playClick() {
  playTone(440, 0.04, 'square', 0.04);
}

function playFeed() {
  [300, 400, 500].forEach((f, i) => {
    setTimeout(() => playTone(f, 0.1, 'triangle', 0.05), i * 100);
  });
}

module.exports = { playSkinSwitch, playLevelUp, playOptimizeDone, playAchievement, playXpGain, playClick, playFeed };
