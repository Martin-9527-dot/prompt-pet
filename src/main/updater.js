// src/main/updater.js — 自动更新（版本检测走GitHub + 下载走国内镜像）
const { dialog, shell } = require('electron');
const { logError } = require('./logger');
const https = require('https');
const http = require('http');
const fs = require('fs');
const path = require('path');
const { app } = require('electron');

// 国内 GitHub 下载加速镜像
const MIRRORS = [
  'https://mirror.ghproxy.com/https://github.com',
  'https://ghproxy.net/https://github.com',
];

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
    console.log('[Updater] Update available:', info.version);
    const mirrorUrls = buildMirrorUrls(info);

    dialog.showMessageBox({
      type: 'info', title: '更新可用',
      message: `发现新版本 v${info.version}`,
      detail: '⚡ 镜像下载（国内加速）\n直连下载（GitHub，可能较慢）',
      buttons: ['⚡ 镜像下载', '直连下载', '稍后']
    }).then(({ response }) => {
      if (response === 0) {
        downloadViaMirror(info, mirrorUrls, mainWindow);
      } else if (response === 1) {
        autoUpdater.downloadUpdate();
      }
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

  // 延迟检查更新
  setTimeout(() => autoUpdater.checkForUpdates(), 8000);
}

function buildMirrorUrls(info) {
  if (!info.files || info.files.length === 0) return [];
  // 原始路径如: 提示词宠物 Setup 1.0.0.exe
  const filename = encodeURIComponent(info.files[0].url);
  const ghPath = `Martin-9527-dot/prompt-pet/releases/download/v${info.version}/${filename}`;
  return MIRRORS.map(m => `${m}/${ghPath}`);
}

function downloadViaMirror(info, mirrorUrls, mainWindow) {
  let mirrorIdx = 0;

  function tryNext() {
    if (mirrorIdx >= mirrorUrls.length) {
      dialog.showMessageBox({
        type: 'error', title: '下载失败',
        message: '所有镜像均下载失败，请稍后重试或使用直连下载。'
      });
      return;
    }

    const url = mirrorUrls[mirrorIdx];
    console.log(`[Updater] Trying mirror #${mirrorIdx + 1}:`, url);
    const downloadPath = path.join(app.getPath('temp'), `prompt-pet-update-${info.version}.exe`);

    const lib = url.startsWith('https') ? https : http;
    const req = lib.get(url, { timeout: 30000 }, (res) => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        // 跟随重定向
        const redirectUrl = res.headers.location;
        mirrorUrls[mirrorIdx] = redirectUrl; // 替换为实际 URL
        tryNext();
        return;
      }
      if (res.statusCode !== 200) {
        console.log(`[Updater] Mirror #${mirrorIdx + 1} returned ${res.statusCode}`);
        mirrorIdx++;
        tryNext();
        return;
      }

      const total = parseInt(res.headers['content-length'], 10);
      let downloaded = 0;
      const fileStream = fs.createWriteStream(downloadPath);

      res.on('data', (chunk) => {
        downloaded += chunk.length;
        fileStream.write(chunk);
        if (total && mainWindow && !mainWindow.isDestroyed()) {
          mainWindow.webContents.send('update:progress', {
            percent: Math.round((downloaded / total) * 100)
          });
        }
      });

      res.on('end', () => {
        fileStream.end();
        console.log('[Updater] Download complete:', downloadPath);
        // 下载完成，通知用户安装
        dialog.showMessageBox({
          type: 'info', title: '下载完成',
          message: `v${info.version} 已下载到临时目录`,
          detail: '是否立即关闭应用并运行安装程序？',
          buttons: ['立即安装', '稍后']
        }).then(({ response }) => {
          if (response === 0) {
            // 启动安装程序
            require('child_process').exec(`"${downloadPath}"`, (err) => {
              if (err) {
                // 回退：用 shell 打开
                shell.openPath(downloadPath);
              }
            });
            // 给安装程序一点时间启动，然后退出当前应用
            setTimeout(() => app.quit(), 1000);
          }
        });
      });

      res.on('error', () => {
        fileStream.close();
        try { fs.unlinkSync(downloadPath); } catch {}
        mirrorIdx++;
        tryNext();
      });
    });

    req.on('error', () => {
      mirrorIdx++;
      tryNext();
    });
    req.on('timeout', () => {
      req.destroy();
      mirrorIdx++;
      tryNext();
    });
  }

  tryNext();
}

function checkForUpdates() {
  if (!autoUpdater) return Promise.resolve();
  return autoUpdater.checkForUpdates();
}

module.exports = { setupAutoUpdater, checkForUpdates };
