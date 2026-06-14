// src/main/updater.js — 自动更新
const { dialog } = require('electron');
const { logError } = require('./logger');

let autoUpdater = null;
try {
  autoUpdater = require('electron-updater').autoUpdater;
} catch (e) {
  console.log('[Updater] electron-updater not installed, auto-update disabled');
}

function setupAutoUpdater(mainWindow) {
  if (!autoUpdater) return;

  autoUpdater.autoDownload = false;
  autoUpdater.autoInstallOnAppQuit = true;

  autoUpdater.on('checking-for-update', () => {
    console.log('[Updater] Checking for updates...');
  });

  autoUpdater.on('update-available', (info) => {
    dialog.showMessageBox({
      type: 'info', title: '更新可用',
      message: `发现新版本 v${info.version}`,
      detail: '是否下载更新？',
      buttons: ['下载', '稍后']
    }).then(({ response }) => {
      if (response === 0) autoUpdater.downloadUpdate();
    });
  });

  autoUpdater.on('download-progress', (progress) => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('update:progress', { percent: Math.round(progress.percent) });
    }
  });

  autoUpdater.on('update-downloaded', () => {
    dialog.showMessageBox({
      type: 'info', title: '下载完成',
      message: '更新已下载，重启应用生效',
      buttons: ['立即重启', '稍后']
    }).then(({ response }) => {
      if (response === 0) autoUpdater.quitAndInstall();
    });
  });

  autoUpdater.on('error', (err) => {
    logError('updater', err);
  });
}

function checkForUpdates() {
  if (!autoUpdater) return Promise.resolve();
  return autoUpdater.checkForUpdates();
}

module.exports = { setupAutoUpdater, checkForUpdates };
