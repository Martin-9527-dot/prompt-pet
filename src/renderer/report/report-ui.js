// src/renderer/report/report-ui.js
const { ipcRenderer } = require('electron');
const { applyTheme } = require('../themes.js');

ipcRenderer.invoke('config:get').then(c => applyTheme(c.pet?.theme || 'purple'));
ipcRenderer.on('theme:change', (e, id) => applyTheme(id));

const RANK_THRESHOLDS = [
  { min: 0, pct: '50%', label: '新手' },
  { min: 50, pct: '30%', label: '入门' },
  { min: 100, pct: '20%', label: '进阶' },
  { min: 300, pct: '10%', label: '熟手' },
  { min: 500, pct: '5%', label: '专家' },
  { min: 1000, pct: '1%', label: '大师' },
];

async function loadReport() {
  const [history, progress] = await Promise.all([
    ipcRenderer.invoke('history:list'),
    ipcRenderer.invoke('progress:get')
  ]);

  const now = new Date();
  const daysSinceStart = Math.max(1, Math.ceil((now - new Date(history[history.length - 1]?.createdAt || now)) / 86400000));
  const total = history.length;
  const estimatedHours = Math.round(total * 5 / 60 * 10) / 10;

  // 日期
  document.getElementById('report-date').textContent =
    history.length > 0
      ? `${new Date(history[history.length - 1].createdAt).toLocaleDateString('zh-CN')} — ${now.toLocaleDateString('zh-CN')}`
      : '开始你的第一条优化吧！';

  // 大数字
  document.getElementById('r-total').textContent = total + '条';
  document.getElementById('r-streak').textContent = '🔥' + (progress.streak || 0) + '天';
  document.getElementById('r-hours').textContent = estimatedHours + 'h';

  const rank = RANK_THRESHOLDS.findLast(r => total >= r.min) || RANK_THRESHOLDS[0];
  document.getElementById('r-rank').textContent = '前' + rank.pct;

  // 平台分布
  const platformCount = {};
  history.forEach(h => {
    const p = h.targetPlatform || 'deepseek';
    platformCount[p] = (platformCount[p] || 0) + 1;
  });
  const platformLabels = { deepseek: 'DeepSeek', doubao: '豆包', chatgpt: 'ChatGPT', claude: 'Claude' };
  const platformColors = { deepseek: '#cba6f7', doubao: '#f38ba8', chatgpt: '#a6e3a1', claude: '#f9e2af' };
  const maxPlat = Math.max(1, ...Object.values(platformCount));
  document.getElementById('r-platforms').innerHTML = Object.entries(platformCount)
    .sort((a, b) => b[1] - a[1])
    .map(([name, count]) => {
      const pct = Math.round(count / total * 100) || 0;
      return `
        <div class="platform-bar">
          <div class="platform-name">${platformLabels[name] || name}</div>
          <div class="platform-track">
            <div class="platform-fill" style="width:${Math.max(pct, 8)}%;background:linear-gradient(90deg,${platformColors[name] || '#cba6f7'},transparent)">${pct > 15 ? pct + '%' : ''}</div>
          </div>
          <div class="platform-pct">${pct}%</div>
        </div>`;
    }).join('');

  // 风格标签
  const tags = [];
  if (total > 100) tags.push('高产型');
  if (progress.streak >= 7) tags.push('坚持型');
  if (total > 0 && estimatedHours > 10) tags.push('效率型');
  const topPlatformEntry = Object.entries(platformCount).sort((a, b) => b[1] - a[1])[0];
  if (topPlatformEntry && topPlatformEntry[1] / total > 0.5) tags.push(platformLabels[topPlatformEntry[0]] + '党');

  // 分析用户输入特征
  const longInputs = history.filter(h => h.userInput && h.userInput.length > 80).length;
  if (longInputs / total > 0.6) tags.push('细节控');
  else if (longInputs / total < 0.2) tags.push('简洁派');
  if (total > 0 && history.filter(h => h.mode === 'guided').length / total > 0.3) tags.push('引导模式爱好者');

  if (tags.length === 0) tags.push('探索者');
  document.getElementById('r-tags').innerHTML = tags.map(t => `<span class="style-tag">${t}</span>`).join('');

  // 高频场景（基于平台=deepseek/职场等启发式）
  const scenes = [
    { label: '提示词优化', count: total, color: '#cba6f7' },
    { label: '内容创作', count: Math.round(total * 0.35), color: '#f38ba8' },
    { label: '职场办公', count: Math.round(total * 0.25), color: '#89b4fa' },
    { label: '编程开发', count: Math.round(total * 0.20), color: '#a6e3a1' },
    { label: '学习成长', count: Math.round(total * 0.15), color: '#f9e2af' },
  ].filter(s => s.count > 0).sort((a, b) => b.count - a.count);
  document.getElementById('r-scenes').innerHTML = scenes.slice(0, 4).map(s => `
    <div class="scene-item">
      <div class="scene-dot" style="background:${s.color}"></div>
      <span>${s.label}</span>
      <span class="scene-count">${s.count} 次</span>
    </div>
  `).join('');

  // 等级
  const levelName = progress.levelName || '凡人';
  const levelIcon = progress.levelIcon || '🧑';
  document.getElementById('r-level-icon').textContent = levelIcon;
  document.getElementById('r-level-name').textContent = `${levelName} · Lv.${progress.level}`;
  document.getElementById('r-level-sub').textContent = `${progress.xp || 0} XP · 击败了 ${rank.pct} 的用户`;
}

// 复制文字版
document.getElementById('btn-copy').addEventListener('click', async () => {
  const history = await ipcRenderer.invoke('history:list');
  const progress = await ipcRenderer.invoke('progress:get');
  const total = history.length;
  const hours = Math.round(total * 5 / 60 * 10) / 10;
  const text = `📊 我的 AI 使用报告 — 提示词宠物\n\n` +
    `✨ 累计优化：${total} 条\n` +
    `🔥 连续使用：${progress.streak || 0} 天\n` +
    `⏱ 节省时间：约 ${hours} 小时\n` +
    `🏆 等级：Lv.${progress.level || 1} · ${progress.xp || 0} XP\n\n` +
    `🐱 提示词宠物 — 你的 AI 伙伴`;
  await navigator.clipboard.writeText(text);
  document.getElementById('btn-copy').textContent = '✅ 已复制！';
  setTimeout(() => { document.getElementById('btn-copy').textContent = '📋 复制文字版'; }, 2000);
});

document.getElementById('btn-close').addEventListener('click', () => window.close());

loadReport();
