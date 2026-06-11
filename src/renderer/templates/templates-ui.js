// src/renderer/templates/templates-ui.js
const { ipcRenderer } = require('electron');

const searchInput = document.getElementById('search-input');
const categoryTabs = document.getElementById('category-tabs');
const cardsGrid = document.getElementById('cards-grid');
const statusCount = document.getElementById('status-count');
const statusFilter = document.getElementById('status-filter');

// Modal elements
const modalOverlay = document.getElementById('modal-overlay');
const modalCategory = document.getElementById('modal-header').querySelector('span');
const modalTitle = document.getElementById('modal-title');
const modalText = document.getElementById('modal-text');
const modalTextarea = document.getElementById('modal-textarea');
const modalUse = document.getElementById('modal-use');
const modalCopy = document.getElementById('modal-copy');
const modalEdit = document.getElementById('modal-edit');
const modalSave = document.getElementById('modal-save');
const modalCancelEdit = document.getElementById('modal-cancel-edit');

let allTemplates = [];
let categories = [];
let favoriteIds = [];
let currentCategory = '全部';
let currentModalTpl = null;
let isEditing = false;

// 分类颜色映射
const CAT_COLORS = {
  '职场办公': '#cba6f7', '内容创作': '#f38ba8', '编程开发': '#89b4fa',
  '学习成长': '#a6e3a1', '创意设计': '#f9e2af', '商业营销': '#fab387',
  '思维工具': '#94e2d5', '角色扮演': '#b4befe'
};
const CAT_ICONS = {
  '职场办公': '🏢', '内容创作': '✍️', '编程开发': '💻',
  '学习成长': '📚', '创意设计': '🎨', '商业营销': '💼',
  '思维工具': '🧠', '角色扮演': '🎭'
};

async function loadData() {
  allTemplates = await ipcRenderer.invoke('templates:list');
  categories = await ipcRenderer.invoke('templates:getCategories');
  favoriteIds = await ipcRenderer.invoke('templates:getFavorites');
  // 合入收藏状态
  allTemplates.forEach(t => { t.isFavorite = favoriteIds.includes(t.id); });
  renderCategoryTabs();
  renderCards();
}

function renderCategoryTabs() {
  const tabs = [{ id: '全部', icon: '📋' }];
  categories.forEach(c => tabs.push(c));
  tabs.push({ id: '收藏', icon: '⭐' });

  categoryTabs.innerHTML = tabs.map(tab => {
    const isActive = currentCategory === tab.id;
    const cls = `cat-tab${isActive ? ' active' : ''}${tab.id === '收藏' ? ' fav-tab' : ''}`;
    return `<span class="${cls}" data-cat="${tab.id}">${tab.icon || ''} ${tab.id}</span>`;
  }).join('');

  categoryTabs.querySelectorAll('.cat-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      currentCategory = tab.dataset.cat;
      renderCategoryTabs();
      renderCards();
    });
  });
}

function renderCards() {
  const query = searchInput.value.toLowerCase();
  let filtered = allTemplates;

  // 分类过滤
  if (currentCategory === '收藏') {
    filtered = filtered.filter(t => favoriteIds.includes(t.id));
  } else if (currentCategory !== '全部') {
    filtered = filtered.filter(t => t.category === currentCategory);
  }

  // 搜索过滤
  if (query) {
    filtered = filtered.filter(t =>
      t.title.toLowerCase().includes(query) ||
      t.text.toLowerCase().includes(query) ||
      (t.tags && t.tags.some(tag => tag.toLowerCase().includes(query)))
    );
  }

  if (filtered.length === 0) {
    cardsGrid.innerHTML = '<div class="empty-state">没有匹配的模板<br><small>试试其他关键词或分类</small></div>';
  } else {
    cardsGrid.innerHTML = filtered.map(tpl => {
      const displayText = tpl.customText || tpl.text;
      const catColor = CAT_COLORS[tpl.category] || '#cba6f7';
      const catIcon = CAT_ICONS[tpl.category] || '';
      const isFav = favoriteIds.includes(tpl.id);
      const edited = tpl.customText ? ' ✏️' : '';

      return `
        <div class="card" data-id="${tpl.id}">
          <div class="card-header">
            <span class="card-category" style="background:${catColor}">${catIcon} ${tpl.category}</span>
            <button class="card-fav${isFav ? ' active' : ''}" data-id="${tpl.id}" title="收藏">${isFav ? '⭐' : '☆'}</button>
          </div>
          <div class="card-title">${escapeHtml(tpl.title)}${edited}</div>
          <div class="card-preview">${escapeHtml(displayText)}</div>
          <div class="card-actions">
            <button class="btn btn-use use-btn" data-id="${tpl.id}">🤖 使用</button>
            <button class="btn btn-icon copy-btn" data-id="${tpl.id}" title="复制">📋</button>
            <button class="btn btn-icon preview-btn" data-id="${tpl.id}" title="预览">👁</button>
            <button class="btn btn-icon edit-btn" data-id="${tpl.id}" title="编辑">✏️</button>
            <span class="spacer"></span>
            <button class="btn btn-icon export-btn" data-id="${tpl.id}" title="导出">📤</button>
          </div>
        </div>
      `;
    }).join('');

    bindCardEvents();
  }

  statusCount.textContent = `共 ${filtered.length} 条模板`;
  statusFilter.textContent = currentCategory === '全部' ? '' : `当前：${currentCategory}`;
}

function bindCardEvents() {
  cardsGrid.querySelectorAll('.card-fav').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      toggleFavorite(btn.dataset.id);
    });
  });
  cardsGrid.querySelectorAll('.use-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      useTemplate(btn.dataset.id);
    });
  });
  cardsGrid.querySelectorAll('.copy-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      copyTemplate(btn.dataset.id);
    });
  });
  cardsGrid.querySelectorAll('.preview-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      openPreview(btn.dataset.id);
    });
  });
  cardsGrid.querySelectorAll('.edit-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      openPreview(btn.dataset.id, true);
    });
  });
  cardsGrid.querySelectorAll('.export-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      exportTemplate(btn.dataset.id);
    });
  });
}

async function toggleFavorite(id) {
  const isNowFav = await ipcRenderer.invoke('templates:toggleFavorite', id);
  if (isNowFav) {
    favoriteIds.push(id);
  } else {
    favoriteIds = favoriteIds.filter(fid => fid !== id);
  }
  allTemplates.forEach(t => { t.isFavorite = favoriteIds.includes(t.id); });
  renderCards();
}

function useTemplate(id) {
  const tpl = allTemplates.find(t => t.id === id);
  if (tpl) {
    const text = tpl.customText || tpl.text;
    ipcRenderer.send('chat:openWithPrompt', { text: text, targetPlatform: 'deepseek' });
  }
}

function copyTemplate(id) {
  const tpl = allTemplates.find(t => t.id === id);
  if (tpl) {
    const text = tpl.customText || tpl.text;
    navigator.clipboard.writeText(text);
  }
}

function openPreview(id, editMode = false) {
  const tpl = allTemplates.find(t => t.id === id);
  if (!tpl) return;

  currentModalTpl = tpl;
  isEditing = editMode;
  const catColor = CAT_COLORS[tpl.category] || '#cba6f7';
  const catIcon = CAT_ICONS[tpl.category] || '';

  modalCategory.textContent = `${catIcon} ${tpl.category}`;
  modalCategory.style.background = catColor;
  modalTitle.textContent = tpl.title;

  const displayText = tpl.customText || tpl.text;
  modalText.textContent = displayText;
  modalTextarea.value = displayText;

  updateModalMode();
  modalOverlay.classList.remove('hidden');
  if (editMode) modalTextarea.focus();
}

function updateModalMode() {
  if (isEditing) {
    modalText.classList.add('hidden');
    modalTextarea.classList.remove('hidden');
    modalUse.classList.add('hidden');
    modalCopy.classList.add('hidden');
    modalEdit.classList.add('hidden');
    modalSave.classList.remove('hidden');
    modalCancelEdit.classList.remove('hidden');
  } else {
    modalText.classList.remove('hidden');
    modalTextarea.classList.add('hidden');
    modalUse.classList.remove('hidden');
    modalCopy.classList.remove('hidden');
    modalEdit.classList.remove('hidden');
    modalSave.classList.add('hidden');
    modalCancelEdit.classList.add('hidden');
  }
}

function closeModal() {
  modalOverlay.classList.add('hidden');
  currentModalTpl = null;
  isEditing = false;
}

async function saveEdit() {
  if (!currentModalTpl) return;
  const newText = modalTextarea.value.trim();
  if (!newText) return;

  await ipcRenderer.invoke('templates:update', currentModalTpl.id, newText);
  const tpl = allTemplates.find(t => t.id === currentModalTpl.id);
  if (tpl) tpl.customText = newText;

  isEditing = false;
  updateModalMode();
  renderCards();
}

// 弹窗事件
modalUse.addEventListener('click', () => {
  if (currentModalTpl) useTemplate(currentModalTpl.id);
  closeModal();
});
modalCopy.addEventListener('click', () => {
  if (currentModalTpl) copyTemplate(currentModalTpl.id);
});
modalEdit.addEventListener('click', () => {
  isEditing = true;
  updateModalMode();
  modalTextarea.focus();
});
modalSave.addEventListener('click', saveEdit);
modalCancelEdit.addEventListener('click', () => {
  isEditing = false;
  updateModalMode();
});
document.getElementById('modal-close').addEventListener('click', closeModal);
document.getElementById('modal-close-btn').addEventListener('click', closeModal);
modalOverlay.addEventListener('click', (e) => {
  if (e.target === modalOverlay) closeModal();
});

// 搜索
searchInput.addEventListener('input', () => renderCards());

// 快捷键
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !modalOverlay.classList.contains('hidden')) {
    closeModal();
  }
  if (e.key === 'f' && e.ctrlKey) {
    e.preventDefault();
    searchInput.focus();
  }
});

function exportTemplate(id) {
  const tpl = allTemplates.find(t => t.id === id);
  if (tpl) {
    const data = JSON.stringify(tpl, null, 2);
    ipcRenderer.invoke('templates:export', data);
  }
}

function escapeHtml(str) {
  if (!str) return '';
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

loadData();
