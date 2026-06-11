// src/renderer/history/history-ui.js
const { ipcRenderer } = require('electron');
const { applyTheme } = require('../themes.js');

ipcRenderer.invoke('config:get').then(c => applyTheme(c.pet?.theme || 'purple'));
ipcRenderer.on('theme:change', (e, id) => applyTheme(id));

const listEl = document.getElementById('history-list');
const searchInput = document.getElementById('search-input');
let allHistory = [];

async function loadHistory() {
  allHistory = await ipcRenderer.invoke('history:list');
  renderList(allHistory);
}

function renderList(items) {
  if (items.length === 0) {
    listEl.innerHTML = '<div class="empty-state">暂无历史记录<br><small>开始跟宠物对话吧！</small></div>';
    return;
  }

  listEl.innerHTML = items.map(h => `
    <div class="history-item" data-id="${h.id}">
      <div class="meta">
        <span>${new Date(h.createdAt).toLocaleString('zh-CN')}</span>
        <span class="platform">${h.targetPlatform || 'deepseek'}</span>
        <span>${h.mode === 'guided' ? '🎯 引导' : '⚡ 简单'}</span>
      </div>
      <div class="user-input">📝 ${escapeHtml(h.userInput)}</div>
      <div class="optimized">✨ ${escapeHtml(h.optimizedPrompt || '')}</div>
      <div class="actions">
        <button class="btn ask-btn" data-id="${h.id}">🤖 问AI</button>
        <button class="btn detail-btn" data-id="${h.id}">查看详情</button>
        <button class="btn copy-btn" data-id="${h.id}">📋 复制</button>
        <button class="btn btn-fav fav-btn" data-id="${h.id}">${h.isFavorite ? '⭐' : '☆'}</button>
        <button class="btn delete-btn" data-id="${h.id}">🗑</button>
      </div>
    </div>
  `).join('');

  // 绑定事件
  listEl.querySelectorAll('.ask-btn').forEach(btn => {
    btn.addEventListener('click', () => askAI(btn.dataset.id));
  });
  listEl.querySelectorAll('.detail-btn').forEach(btn => {
    btn.addEventListener('click', () => viewDetail(btn.dataset.id));
  });
  listEl.querySelectorAll('.copy-btn').forEach(btn => {
    btn.addEventListener('click', () => copyItem(btn.dataset.id));
  });
  listEl.querySelectorAll('.fav-btn').forEach(btn => {
    btn.addEventListener('click', () => toggleFav(btn.dataset.id));
  });
  listEl.querySelectorAll('.delete-btn').forEach(btn => {
    btn.addEventListener('click', () => deleteItem(btn.dataset.id));
  });
}

function escapeHtml(str) {
  if (!str) return '';
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

searchInput.addEventListener('input', () => {
  const q = searchInput.value.toLowerCase();
  const filtered = allHistory.filter(h =>
    h.userInput.toLowerCase().includes(q) ||
    (h.optimizedPrompt || '').toLowerCase().includes(q)
  );
  renderList(filtered);
});

function viewDetail(id) {
  const item = allHistory.find(h => h.id === id);
  if (!item) return;
  listEl.innerHTML = `
    <button class="btn back-btn" id="back-btn">← 返回</button>
    <div class="detail-view">
      <div class="meta">
        <span>${new Date(item.createdAt).toLocaleString('zh-CN')}</span>
        <span class="platform">${item.targetPlatform}</span>
      </div>
      <h4>📝 原始需求</h4>
      <p style="color:#a6adc8;margin:4px 0 12px">${escapeHtml(item.userInput)}</p>
      <h4>✨ 优化后提示词</h4>
      <div class="prompt-text">${escapeHtml(item.optimizedPrompt)}</div>
      <div class="actions" style="margin-top:12px">
        <button class="btn" id="detail-copy-btn">📋 复制</button>
      </div>
    </div>
  `;
  document.getElementById('back-btn').addEventListener('click', loadHistory);
  document.getElementById('detail-copy-btn').addEventListener('click', () => {
    navigator.clipboard.writeText(item.optimizedPrompt);
    document.getElementById('detail-copy-btn').textContent = '✅ 已复制!';
  });
}

function copyItem(id) {
  const item = allHistory.find(h => h.id === id);
  if (item) {
    navigator.clipboard.writeText(item.optimizedPrompt).then(() => {
      ipcRenderer.send('pet:stateChange', { state: 'celebrate' });
    });
  }
}

function askAI(id) {
  const item = allHistory.find(h => h.id === id);
  if (item && item.optimizedPrompt) {
    ipcRenderer.send('chat:openWithPrompt', { text: item.optimizedPrompt, targetPlatform: item.targetPlatform });
  }
}

async function toggleFav(id) {
  await ipcRenderer.invoke('history:toggleFavorite', id);
  loadHistory();
}

async function deleteItem(id) {
  if (confirm('删除这条记录？')) {
    await ipcRenderer.invoke('history:delete', id);
    loadHistory();
  }
}

loadHistory();
