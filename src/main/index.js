// src/main/index.js
const { app, powerMonitor, globalShortcut } = require('electron');
const { createPetWindow, getPetWindow, createChatWindow } = require('./window-manager');
const { createTray } = require('./tray');
const { registerIpcHandlers } = require('./ipc-handlers');
const { startCcHookServer } = require('./cc-hooks');

// 单实例锁
const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
}

app.on('second-instance', () => {
  const win = getPetWindow();
  if (win) {
    if (win.isMinimized()) win.restore();
    win.focus();
  }
});

app.whenReady().then(() => {
  // 读取配置
  let config = { pet: { skin: 'pixiu', scale: 2 }, behavior: { shortcut: 'Ctrl+Alt+P' } };
  try { config = require('./storage').readJSON('config.json'); } catch(e) {}
  createPetWindow(config);
  createTray();
  registerIpcHandlers();

  // 自动更新
  setupAutoUpdater(petWindow);

  // 启动 CC Hooks 服务器
  startCcHookServer(() => getPetWindow());

  // 注册全局快捷键
  const shortcut = config.behavior?.shortcut || 'Ctrl+Alt+P';
  const registered = globalShortcut.register(shortcut, () => {
    createChatWindow();
  });
  if (registered) {
    console.log(`Global shortcut registered: ${shortcut}`);
  } else {
    console.warn(`Failed to register global shortcut: ${shortcut}`);
  }

  // 休眠/唤醒检测
  if (powerMonitor) {
    powerMonitor.on('resume', () => {
      const petWin = getPetWindow();
      if (petWin) {
        petWin.webContents.send('system:wakeUp');
      }
    });
  }
});

app.on('will-quit', () => {
  globalShortcut.unregisterAll();
});

app.on('window-all-closed', () => {
  // 宠物常驻，不退出
});

app.on('activate', () => {
  const win = getPetWindow();
  if (win) win.focus();
  else {
    let config = { pet: { skin: 'ghost', scale: 2 } };
    try { config = require('./storage').readJSON('config.json'); } catch(e) {}
    createPetWindow(config);
  }
});

// 全局错误处理 + 日志
const { logError } = require('./logger');
const { setupAutoUpdater } = require('./updater');
process.on('uncaughtException', (err) => {
  console.error('Uncaught exception:', err.message);
  logError('main:uncaught', err);
});
process.on('unhandledRejection', (reason) => {
  logError('main:unhandledRejection', reason);
});
