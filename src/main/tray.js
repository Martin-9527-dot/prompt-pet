// src/main/tray.js
const { Tray, Menu, app } = require('electron');
const path = require('path');
const { createSettingsWindow, createHistoryWindow, createTemplatesWindow, createStatsWindow } = require('./window-manager');
const { readJSON, writeJSON } = require('./storage');

let tray = null;
let quietUntil = null;

function createTray() {
  tray = new Tray(path.join(__dirname, '..', '..', 'assets', 'icon.png'));

  const updateMenu = () => {
    const config = readJSON('config.json');
    const skinName = config.pet ? config.pet.skin : 'ghost';

    const contextMenu = Menu.buildFromTemplate([
      { label: `☄️ 当前: ${skinName === 'pixiu' ? 'Pixiu 陨石人' : '像素' + skinName}`, enabled: false },
      { type: 'separator' },
      { label: '⚙️ 设置...', click: () => createSettingsWindow() },
      { label: '📋 提示词历史', click: () => createHistoryWindow() },
      { label: '📊 使用统计', click: () => createStatsWindow() },
      { label: '📦 模板包', click: () => createTemplatesWindow() },
      { type: 'separator' },
      {
        label: quietUntil && Date.now() < quietUntil ? '🔊 取消静默' : '🔇 静默 1 小时',
        click: () => {
          if (quietUntil && Date.now() < quietUntil) {
            quietUntil = null;
          } else {
            quietUntil = Date.now() + 60 * 60 * 1000;
          }
        }
      },
      { type: 'separator' },
      { label: '🚪 退出', click: () => app.quit() }
    ]);

    tray.setContextMenu(contextMenu);
  };

  updateMenu();
  tray.setToolTip('提示词宠物');
  tray.on('right-click', updateMenu);

  return { isQuiet: () => quietUntil && Date.now() < quietUntil };
}

module.exports = { createTray };
