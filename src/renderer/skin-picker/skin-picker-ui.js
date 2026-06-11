// src/renderer/skin-picker/skin-picker-ui.js
const { ipcRenderer } = require('electron');
const { SpriteEngine } = require('../pet/sprite-engine.js');
const { applyTheme } = require('../themes.js');

ipcRenderer.invoke('config:get').then(c => applyTheme(c.pet?.theme || 'purple'));
ipcRenderer.on('theme:change', (e, id) => applyTheme(id));

const PET_LIST = [
  { id: 'pixiu', name: 'Pixiu', emoji: '☄️' },
  { id: 'ghost', name: '小幽灵', emoji: '👾' },
  { id: 'cat', name: '黑猫', emoji: '🐱' },
  { id: 'dog', name: '柴犬', emoji: '🐕' },
  { id: 'robot', name: '机器人', emoji: '🤖' },
  { id: 'bird', name: '小鸟', emoji: '🐦' },
  { id: 'panda', name: '熊猫', emoji: '🐼' },
  { id: 'slime', name: '史莱姆', emoji: '🟢' },
  { id: 'dragon', name: '小恐龙', emoji: '🐉' },
  { id: 'ninja', name: '小忍者', emoji: '🥷' },
  { id: 'fox', name: '小狐狸', emoji: '🦊' },
  { id: 'penguin', name: '小企鹅', emoji: '🐧' },
];

let currentSkin = 'ghost';
const engines = [];

async function init() {
  const config = await ipcRenderer.invoke('config:get');
  currentSkin = config.pet?.skin || 'pixiu';

  // 加载导入的宠物
  try {
    const imported = await ipcRenderer.invoke('pet:listImported');
    imported.forEach(p => {
      // 检查是否已在列表中
      if (!PET_LIST.find(existing => existing.id === p.id)) {
        PET_LIST.push({ id: p.id, name: p.name, emoji: '⭐', imported: true });
      }
    });
  } catch {}

  renderGrid();
}

function renderGrid() {
  const grid = document.getElementById('skin-grid');
  grid.innerHTML = '';

  PET_LIST.forEach((pet, i) => {
    const card = document.createElement('div');
    card.className = 'skin-card' + (pet.id === currentSkin ? ' active' : '');
    card.innerHTML = `
      <canvas class="skin-preview" id="preview-${pet.id}" width="64" height="64"></canvas>
      <div class="skin-name">${pet.name}</div>
      <div class="skin-emoji">${pet.emoji}</div>
    `;
    card.addEventListener('click', () => selectSkin(pet.id, card));
    grid.appendChild(card);

    // 启动预览动画
    setTimeout(() => {
      const canvas = document.getElementById('preview-' + pet.id);
      if (canvas) {
        const engine = new SpriteEngine(canvas);
        engine.setPet(pet.id);
        engine.setScale(1.3);
        engine.setState('idle');
        engine.start();
        engines.push(engine);
      }
    }, i * 60);
  });
}

async function selectSkin(petId, card) {
  if (petId === currentSkin) return;

  // 保存到配置
  const config = await ipcRenderer.invoke('config:get');
  config.pet = config.pet || {};
  config.pet.skin = petId;
  await ipcRenderer.invoke('config:set', config);
  ipcRenderer.send('config:updated', config);

  // 更新 UI
  document.querySelectorAll('.skin-card').forEach(c => c.classList.remove('active', 'just-selected'));
  card.classList.add('active', 'just-selected');
  setTimeout(() => card.classList.remove('just-selected'), 400);
  currentSkin = petId;
}

// 关闭
document.getElementById('btn-close-picker').addEventListener('click', () => {
  window.close();
});

// 点击窗口外关闭
window.addEventListener('blur', () => {
  setTimeout(() => window.close(), 100);
});

// 清理动画
window.addEventListener('beforeunload', () => {
  engines.forEach(e => e.stop());
});

init();
