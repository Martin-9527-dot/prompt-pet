// src/renderer/settings/settings-ui.js
const { ipcRenderer } = require('electron');
const { applyTheme } = require('../themes.js');

ipcRenderer.invoke('config:get').then(c => applyTheme(c.pet?.theme || 'purple'));
ipcRenderer.on('theme:change', (e, id) => applyTheme(id));

let currentConfig = {};
let pendingTab = null;

async function loadConfig() {
  currentConfig = await ipcRenderer.invoke('config:get');
  applyConfigToUI();
  if (pendingTab) {
    switchToTab(pendingTab);
    pendingTab = null;
  }
}

function applyConfigToUI() {
  const c = currentConfig;
  document.getElementById('api-engine').value = c.api?.engine || 'deepseek';
  document.getElementById('deepseek-key').value = c.api?.deepseekKey || '';
  document.getElementById('claude-key').value = c.api?.claudeKey || '';
  document.getElementById('claude-proxy').value = c.api?.claudeProxy || '';
  document.getElementById('api-model').value = c.api?.model || 'deepseek-chat';
  document.getElementById('pet-theme').value = c.pet?.theme || 'purple';
  document.getElementById('pet-skin').value = c.pet?.skin || 'ghost';
  document.getElementById('pet-scale').value = c.pet?.scale || 2;
  document.getElementById('pet-personality').value = c.pet?.personality || 'warm';
  document.getElementById('pet-autolaunch').checked = c.pet?.autoLaunch || false;
  document.getElementById('default-target').value = c.platform?.defaultTarget || 'deepseek';
  document.getElementById('behavior-bubble').checked = c.behavior?.bubbleEnabled !== false;
  document.getElementById('behavior-interval').value = c.behavior?.bubbleInterval || 20;
  document.getElementById('behavior-sleep').checked = c.behavior?.autoSleep !== false;
  document.getElementById('behavior-shortcut').value = c.behavior?.shortcut || 'Ctrl+Alt+P';
  document.getElementById('community-server').value = c.api?.community?.serverUrl || 'http://localhost:3456';

  toggleEngineFields();
}

function toggleEngineFields() {
  const engine = document.getElementById('api-engine').value;
  document.getElementById('group-deepseek').style.display = engine === 'deepseek' ? 'block' : 'none';
  document.getElementById('group-claude').style.display = engine === 'claude' ? 'block' : 'none';
  document.getElementById('group-proxy').style.display = engine === 'claude' ? 'block' : 'none';

  const modelSelect = document.getElementById('api-model');
  modelSelect.innerHTML = engine === 'deepseek'
    ? '<option value="deepseek-chat">deepseek-chat</option><option value="deepseek-reasoner">deepseek-reasoner</option>'
    : '<option value="claude-sonnet-4-6">Claude Sonnet 4</option><option value="claude-haiku-4-5">Claude Haiku 4.5</option><option value="claude-opus-4-8">Claude Opus 4</option>';
}

document.getElementById('api-engine').addEventListener('change', toggleEngineFields);

function switchToTab(tabName) {
  document.querySelectorAll('.nav-item').forEach(i => i.classList.remove('active'));
  document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
  const navItem = document.querySelector(`.nav-item[data-tab="${tabName}"]`);
  const tabPane = document.getElementById('tab-' + tabName);
  if (navItem) navItem.classList.add('active');
  if (tabPane) tabPane.classList.add('active');
}

document.querySelectorAll('.nav-item').forEach(item => {
  item.addEventListener('click', () => switchToTab(item.dataset.tab));
});

// 从外部（如聊天窗口导航栏）接收切 Tab 指令
ipcRenderer.on('settings:switchTab', (event, data) => {
  if (!data || !data.tab) return;
  // 如果页面还没加载完，暂存 tab 名等 loadConfig 完成后切换
  if (!currentConfig || !currentConfig.api) {
    pendingTab = data.tab;
  } else {
    switchToTab(data.tab);
  }
});

document.getElementById('btn-test').addEventListener('click', async () => {
  const statusEl = document.getElementById('test-status');
  statusEl.textContent = '⏳ 测试中...';
  statusEl.style.color = '#f9e2af';

  const config = collectConfigFromUI();
  try {
    const result = await ipcRenderer.invoke('api:test', config);
    if (result.ok) {
      statusEl.textContent = '✅ 连接成功！';
      statusEl.style.color = '#a6e3a1';
    } else {
      statusEl.textContent = `❌ ${result.error}`;
      statusEl.style.color = '#f38ba8';
    }
  } catch (err) {
    statusEl.textContent = `❌ ${err.message}`;
    statusEl.style.color = '#f38ba8';
  }
});

document.getElementById('btn-save').addEventListener('click', async () => {
  const config = collectConfigFromUI();
  await ipcRenderer.invoke('config:set', config);
  ipcRenderer.send('config:updated', config);
  window.close();
});

document.getElementById('btn-cancel').addEventListener('click', () => {
  window.close();
});

document.getElementById('btn-export').addEventListener('click', async () => {
  const history = await ipcRenderer.invoke('history:list');
  const json = JSON.stringify(history, null, 2);
  const result = await ipcRenderer.invoke('dialog:saveFile', {
    defaultPath: 'prompt-history.json',
    content: json
  });
  if (result) {
    alert('✅ 历史记录已导出');
  }
});

document.getElementById('btn-open-templates').addEventListener('click', () => {
  ipcRenderer.send('window:openTemplates');
});

document.getElementById('btn-clear').addEventListener('click', async () => {
  if (confirm('确定要清除所有提示词历史吗？此操作不可恢复。')) {
    await ipcRenderer.invoke('history:clear');
    alert('✅ 历史记录已清除');
  }
});

function collectConfigFromUI() {
  return {
    api: {
      engine: document.getElementById('api-engine').value,
      deepseekKey: document.getElementById('deepseek-key').value,
      claudeKey: document.getElementById('claude-key').value,
      claudeProxy: document.getElementById('claude-proxy').value,
      model: document.getElementById('api-model').value,
      community: {
        serverUrl: document.getElementById('community-server').value,
        authorName: currentConfig.api?.community?.authorName || '匿名用户'
      }
    },
    pet: {
      theme: document.getElementById('pet-theme').value,
      skin: document.getElementById('pet-skin').value,
      scale: parseInt(document.getElementById('pet-scale').value),
      personality: document.getElementById('pet-personality').value,
      x: currentConfig.pet?.x || 100,
      y: currentConfig.pet?.y || 100,
      autoLaunch: document.getElementById('pet-autolaunch').checked
    },
    platform: {
      defaultTarget: document.getElementById('default-target').value,
      customPrefs: currentConfig.platform?.customPrefs || {}
    },
    behavior: {
      bubbleEnabled: document.getElementById('behavior-bubble').checked,
      bubbleInterval: parseInt(document.getElementById('behavior-interval').value),
      autoSleep: document.getElementById('behavior-sleep').checked,
      shortcut: document.getElementById('behavior-shortcut').value,
      quietHours: currentConfig.behavior?.quietHours || [],
      shortcutHintShown: currentConfig.behavior?.shortcutHintShown || false
    }
  };
}

// Petdex 导入
document.getElementById('btn-import-pet').addEventListener('click', async () => {
  const statusEl = document.getElementById('import-status');
  statusEl.textContent = '⏳ 请选择 pet.json 文件...';
  statusEl.style.color = '#f9e2af';
  const result = await ipcRenderer.invoke('pet:import');
  if (result.ok) {
    statusEl.textContent = `✅ 导入成功：${result.pet.name}！去皮肤选择器查看 ⭐`;
    statusEl.style.color = '#a6e3a1';
    ipcRenderer.send('config:updated', currentConfig);
  } else {
    statusEl.textContent = `❌ ${result.error}`;
    statusEl.style.color = '#f38ba8';
  }
});

// 社区服务器测试
document.getElementById('btn-test-community').addEventListener('click', async () => {
  const statusEl = document.getElementById('community-status');
  statusEl.textContent = '⏳ 测试中...';
  statusEl.style.color = '#f9e2af';
  // 先临时保存当前 URL 再测试
  const config = collectConfigFromUI();
  await ipcRenderer.invoke('config:set', config);
  const result = await ipcRenderer.invoke('community:health');
  if (result.ok) {
    statusEl.textContent = '✅ 连接成功！社区服务器运行中';
    statusEl.style.color = '#a6e3a1';
  } else {
    statusEl.textContent = `❌ ${result.error || '无法连接'}`;
    statusEl.style.color = '#f38ba8';
  }
});

// 快捷键录制
let isRecording = false;
const shortcutInput = document.getElementById('behavior-shortcut');
const shortcutBtn = document.getElementById('btn-record-shortcut');
const shortcutStatus = document.getElementById('shortcut-status');

shortcutBtn.addEventListener('click', () => {
  if (isRecording) return;
  isRecording = true;
  shortcutInput.value = '按下组合键...';
  shortcutInput.style.borderColor = '#f9e2af';
  shortcutBtn.textContent = '⏺ 录制中...';
  shortcutStatus.textContent = '';
});

shortcutInput.addEventListener('keydown', async (e) => {
  if (!isRecording) return;
  e.preventDefault();
  const keys = [];
  if (e.ctrlKey) keys.push('Ctrl');
  if (e.altKey) keys.push('Alt');
  if (e.shiftKey) keys.push('Shift');
  if (e.key && !['Control', 'Alt', 'Shift'].includes(e.key)) keys.push(e.key.toUpperCase());
  if (keys.length < 2) return;

  const shortcut = keys.join('+');
  shortcutInput.value = shortcut;
  shortcutInput.style.borderColor = '#45475a';
  shortcutBtn.textContent = '🎹 录制';
  isRecording = false;

  // 实时更新快捷键
  const result = await ipcRenderer.invoke('shortcut:update', shortcut);
  if (result.ok) {
    shortcutStatus.textContent = `✅ ${shortcut} — 已生效`;
    shortcutStatus.style.color = '#a6e3a1';
  } else {
    shortcutStatus.textContent = `❌ ${result.error}`;
    shortcutStatus.style.color = '#f38ba8';
  }
});

// 保存时也同步快捷键
const origSave = document.getElementById('btn-save');
origSave.addEventListener('click', async () => {
  const shortcut = shortcutInput.value;
  if (shortcut !== (currentConfig.behavior?.shortcut || 'Ctrl+Alt+P')) {
    await ipcRenderer.invoke('shortcut:update', shortcut);
  }
});

// 激活码
document.getElementById('btn-activate').addEventListener('click', async () => {
  const key = document.getElementById('license-key').value.trim();
  if (!key) return;
  const statusEl = document.getElementById('license-status');
  statusEl.textContent = '⏳ 验证中...';
  statusEl.style.color = '#f9e2af';
  const result = await ipcRenderer.invoke('license:activate', key);
  if (result.ok) {
    statusEl.textContent = '✅ 激活成功！请重新打开设置查看解锁功能。';
    statusEl.style.color = '#a6e3a1';
  } else {
    statusEl.textContent = `❌ ${result.error}`;
    statusEl.style.color = '#f38ba8';
  }
});

async function loadLicenseStatus() {
  const license = await ipcRenderer.invoke('license:check');
  const statusEl = document.getElementById('license-status');
  const pricingCard = document.getElementById('pricing-card');

  if (license.activated) {
    statusEl.textContent = '✅ 已激活 · 全部功能已解锁';
    statusEl.style.color = '#a6e3a1';
    document.getElementById('license-key').style.display = 'none';
    document.getElementById('btn-activate').style.display = 'none';
    if (pricingCard) {
      pricingCard.style.borderColor = '#a6e3a1';
      pricingCard.querySelector('div').textContent = '🎉 已激活';
    }
  } else if (license.isTrial) {
    statusEl.textContent = '🎁 首日免费试用中 · 全部功能可用';
    statusEl.style.color = '#f9e2af';
  } else {
    const rem = license.dailyRemaining > 0 ? license.dailyRemaining : 0;
    statusEl.textContent = `🆓 免费版 · 今日剩余 ${rem} 次提问`;
    statusEl.style.color = '#a6adc8';
  }
}
loadLicenseStatus();

loadConfig();
