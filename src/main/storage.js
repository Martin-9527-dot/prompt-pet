// src/main/storage.js
const fs = require('fs');
const path = require('path');
const os = require('os');

let app;
try {
  app = require('electron').app;
} catch {
  app = null;
}

const DATA_DIR = app
  ? path.join(app.getPath('userData'), 'prompt-pet')
  : path.join(os.tmpdir(), 'prompt-pet-test');
const DEFAULTS = {
  'config.json': {
    api: { engine: 'deepseek', deepseekKey: '', claudeKey: '', claudeProxy: '', model: 'deepseek-chat' },
    community: { serverUrl: 'http://localhost:3456', authorName: '匿名用户' },
    pet: { theme: 'purple', skin: 'pixiu', scale: 2, autoLaunch: false, personality: 'warm', introShown: false, mood: 80, hunger: 80, energy: 80, lastFed: null },
    platform: { defaultTarget: 'deepseek', customPrefs: {} },
    behavior: { bubbleEnabled: true, bubbleInterval: 20, autoSleep: true, quietHours: [], shortcut: 'Ctrl+Alt+P', shortcutHintShown: false }
  },
  'history.json': [],
  'favorites.json': [],
  'progress.json': { streak: 0, lastActiveDate: null, xp: 0, level: 1, achievements: [], totalOptimizations: 0, usedPlatforms: [] },
  'templates.json': null  // null = use built-in defaults from templates.js
};

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function readJSON(filename) {
  ensureDataDir();
  const filePath = path.join(DATA_DIR, filename);
  try {
    if (fs.existsSync(filePath)) {
      return JSON.parse(fs.readFileSync(filePath, 'utf-8'));
    }
    return DEFAULTS[path.basename(filename)] || null;
  } catch (err) {
    console.error(`Failed to read ${filename}:`, err.message);
    return DEFAULTS[path.basename(filename)] || null;
  }
}

function writeJSON(filename, data) {
  ensureDataDir();
  const filePath = path.join(DATA_DIR, filename);
  try {
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf-8');
    return true;
  } catch (err) {
    console.error(`Failed to write ${filename}:`, err.message);
    return false;
  }
}

module.exports = { readJSON, writeJSON, DATA_DIR };
