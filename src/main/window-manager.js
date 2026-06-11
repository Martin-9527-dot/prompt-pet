// src/main/window-manager.js
const { BrowserWindow, screen } = require('electron');
const path = require('path');

let petWindow = null;
let chatWindow = null;
let settingsWindow = null;
let historyWindow = null;
let templatesWindow = null;
let statsWindow = null;
let reportWindow = null;
let skinPickerWindow = null;
let cultivationWindow = null;

function createPetWindow(config) {
  const { width: screenWidth, height: screenHeight } = screen.getPrimaryDisplay().workAreaSize;
  const scale = (config && config.pet && config.pet.scale) || 2;
  const winSize = 48 * scale;

  petWindow = new BrowserWindow({
    width: winSize,
    height: winSize,
    x: screenWidth - winSize - 54,
    y: screenHeight - winSize - 104,
    frame: false,
    transparent: true,
    alwaysOnTop: true,
    skipTaskbar: true,
    resizable: false,
    hasShadow: false,
    backgroundColor: '#00000000',
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false
    }
  });

  petWindow.loadFile(path.join(__dirname, '..', 'renderer', 'pet', 'index.html'));
  petWindow.setVisibleOnAllWorkspaces(true);
  petWindow.setIgnoreMouseEvents(false);

  return petWindow;
}

function resizePetWindow(scale) {
  if (!petWindow || petWindow.isDestroyed()) return;
  const winSize = 48 * scale;
  petWindow.setSize(winSize, winSize);
}

function createChatWindow() {
  if (chatWindow && !chatWindow.isDestroyed()) {
    chatWindow.focus();
    return chatWindow;
  }

  chatWindow = new BrowserWindow({
    width: 420,
    height: 560,
    frame: false,
    resizable: true,
    skipTaskbar: false,
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false
    }
  });

  chatWindow.loadFile(path.join(__dirname, '..', 'renderer', 'chat', 'index.html'));
  chatWindow.on('closed', () => { chatWindow = null; });

  return chatWindow;
}

function createSettingsWindow() {
  if (settingsWindow && !settingsWindow.isDestroyed()) {
    settingsWindow.focus();
    return settingsWindow;
  }

  settingsWindow = new BrowserWindow({
    width: 520,
    height: 480,
    frame: true,
    resizable: false,
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false
    }
  });

  settingsWindow.loadFile(path.join(__dirname, '..', 'renderer', 'settings', 'index.html'));
  settingsWindow.on('closed', () => { settingsWindow = null; });
  settingsWindow.setMenu(null);

  return settingsWindow;
}

function createHistoryWindow() {
  if (historyWindow && !historyWindow.isDestroyed()) {
    historyWindow.focus();
    return historyWindow;
  }

  historyWindow = new BrowserWindow({
    width: 520,
    height: 500,
    frame: true,
    resizable: true,
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false
    }
  });

  historyWindow.loadFile(path.join(__dirname, '..', 'renderer', 'history', 'index.html'));
  historyWindow.on('closed', () => { historyWindow = null; });
  historyWindow.setMenu(null);

  return historyWindow;
}

function createTemplatesWindow() {
  if (templatesWindow && !templatesWindow.isDestroyed()) {
    templatesWindow.focus();
    return templatesWindow;
  }

  templatesWindow = new BrowserWindow({
    width: 680,
    height: 520,
    minWidth: 500,
    minHeight: 400,
    frame: true,
    resizable: true,
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false
    }
  });

  templatesWindow.loadFile(path.join(__dirname, '..', 'renderer', 'templates', 'index.html'));
  templatesWindow.on('closed', () => { templatesWindow = null; });
  templatesWindow.setMenu(null);

  return templatesWindow;
}

function getPetWindow() { return petWindow; }
function getChatWindow() { return chatWindow; }

function createStatsWindow() {
  if (statsWindow && !statsWindow.isDestroyed()) {
    statsWindow.focus();
    return statsWindow;
  }

  statsWindow = new BrowserWindow({
    width: 580,
    height: 560,
    frame: true,
    resizable: true,
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false
    }
  });

  statsWindow.loadFile(path.join(__dirname, '..', 'renderer', 'stats', 'index.html'));
  statsWindow.on('closed', () => { statsWindow = null; });
  statsWindow.setMenu(null);

  return statsWindow;
}

function createReportWindow() {
  if (reportWindow && !reportWindow.isDestroyed()) {
    reportWindow.focus();
    return reportWindow;
  }
  reportWindow = new BrowserWindow({
    width: 500,
    height: 720,
    frame: true,
    resizable: false,
    webPreferences: { nodeIntegration: true, contextIsolation: false }
  });
  reportWindow.loadFile(path.join(__dirname, '..', 'renderer', 'report', 'index.html'));
  reportWindow.on('closed', () => { reportWindow = null; });
  reportWindow.setMenu(null);
  return reportWindow;
}

function createSkinPickerWindow() {
  if (skinPickerWindow && !skinPickerWindow.isDestroyed()) {
    skinPickerWindow.focus();
    return skinPickerWindow;
  }
  skinPickerWindow = new BrowserWindow({
    width: 316, height: 480, resizable: true,
    frame: false, transparent: false,
    resizable: false, skipTaskbar: true,
    alwaysOnTop: true,
    webPreferences: { nodeIntegration: true, contextIsolation: false }
  });
  skinPickerWindow.loadFile(path.join(__dirname, '..', 'renderer', 'skin-picker', 'index.html'));
  skinPickerWindow.on('closed', () => { skinPickerWindow = null; });
  return skinPickerWindow;
}

function createCultivationWindow() {
  if (cultivationWindow && !cultivationWindow.isDestroyed()) {
    cultivationWindow.focus();
    return cultivationWindow;
  }
  cultivationWindow = new BrowserWindow({
    width: 380, height: 640,
    frame: true, resizable: false,
    webPreferences: { nodeIntegration: true, contextIsolation: false }
  });
  cultivationWindow.loadFile(path.join(__dirname, '..', 'renderer', 'cultivation', 'index.html'));
  cultivationWindow.on('closed', () => { cultivationWindow = null; });
  cultivationWindow.setMenu(null);
  return cultivationWindow;
}

module.exports = { createPetWindow, resizePetWindow, createChatWindow, createSettingsWindow, createHistoryWindow, createTemplatesWindow, createStatsWindow, createReportWindow, createSkinPickerWindow, createCultivationWindow, getPetWindow, getChatWindow };
