// src/renderer/stats/stats-ui.js
const { ipcRenderer } = require('electron');
const { applyTheme } = require('../themes.js');

ipcRenderer.invoke('config:get').then(c => applyTheme(c.pet?.theme || 'purple'));
ipcRenderer.on('theme:change', (e, id) => applyTheme(id));

// 报告按钮
document.addEventListener('DOMContentLoaded', () => {
  const reportBtn = document.getElementById('btn-report');
  if (reportBtn) reportBtn.addEventListener('click', () => ipcRenderer.send('window:openReport'));
});

// 今日挑战
async function loadChallenge() {
  try {
    const data = await ipcRenderer.invoke('challenge:get');
    if (!data || !data.challenge) return;
    const c = data.challenge;
    const container = document.getElementById('case-list');
    if (!container) return;
    const statusIcon = c.isCompleted ? '✅' : '⏳';
    const statusText = c.isCompleted ? '已完成' : '进行中';
    const html = `<h3 style="margin-bottom:12px">🎯 今日挑战</h3>
      <div class="case-card" style="border:1px solid ${c.isCompleted ? '#a6e3a1' : '#f9e2af'}">
        <div class="case-header">
          <span class="case-avatar">${c.icon}</span>
          <span class="case-name">${c.title}</span>
          <span style="font-size:11px;color:${c.isCompleted ? '#a6e3a1' : '#f9e2af'}">${statusIcon} ${statusText}</span>
        </div>
        <div class="case-quote">${c.desc}</div>
        <div class="case-stats" style="color:#f9e2af">奖励：+${c.xpBonus} XP</div>
      </div>`;
    container.insertAdjacentHTML('afterbegin', html);
  } catch {}
}
loadChallenge();

const SUCCESS_CASES = [
  {
    id: 'case_001', name: '考研党小王', avatar: '🎓',
    quote: '用提示词宠物3个月，每天让AI总结知识点，复习效率翻倍。最终成功上岸！',
    stats: { totalOptimizations: 312, topCategory: '学习成长' }
  },
  {
    id: 'case_002', name: '运营主管李姐', avatar: '🏢',
    quote: '以前写推文要2小时，现在用提示词宠物+AI，30分钟搞定。团队4个人都在用。',
    stats: { totalOptimizations: 587, topCategory: '内容创作' }
  },
  {
    id: 'case_003', name: '独立开发者老张', avatar: '💻',
    quote: '代码Review和Bug分析的提示词模板直接拿来用，开发效率提升明显。花39元买断太值了。',
    stats: { totalOptimizations: 203, topCategory: '编程开发' }
  }
];

async function loadStats() {
  try {
    const [stats, progress] = await Promise.all([
      ipcRenderer.invoke('stats:get'),
      ipcRenderer.invoke('progress:get')
    ]);

    // 基础统计
    document.getElementById('stat-count').textContent = stats.thisWeek.count;
    document.getElementById('stat-improvement').textContent =
      stats.thisWeek.improvement > 0 ? `+${stats.thisWeek.improvement}` : stats.thisWeek.improvement;
    document.getElementById('stat-time').textContent = `${stats.thisWeek.estimatedTimeSaved}h`;
    document.getElementById('stat-proficiency').textContent = stats.proficiency;

    document.getElementById('stat-before-avg').textContent = `${stats.thisWeek.beforeAvg}/100`;
    document.getElementById('stat-after-avg').textContent = `${stats.thisWeek.afterAvg}/100`;
    document.getElementById('stat-total').textContent = `${stats.totalCount} 条`;
    document.getElementById('stat-top-platform').textContent = stats.topPlatform || '-';

    // 进度数据
    document.getElementById('stat-count').textContent = `${stats.thisWeek.count}次`;
    const xpEl = document.getElementById('stat-improvement');
    xpEl.textContent = `Lv.${progress.level}`;
    const flameSpan = progress.streak >= 3 ? ` 🔥${progress.streak}天` : '';
    document.getElementById('stat-proficiency').innerHTML = `${progress.xp}XP${flameSpan}`;

    // 成就
    renderAchievements(progress);
  } catch (err) {
    document.getElementById('stat-count').textContent = '0';
    document.getElementById('stat-improvement').textContent = '--';
    document.getElementById('stat-time').textContent = '0h';
    document.getElementById('stat-proficiency').textContent = '新手';
  }

  document.getElementById('case-list').innerHTML = SUCCESS_CASES.map(c => `
    <div class="case-card">
      <div class="case-header">
        <span class="case-avatar">${c.avatar}</span>
        <span class="case-name">${c.name}</span>
      </div>
      <div class="case-quote">"${c.quote}"</div>
      <div class="case-stats">
        使用数据：优化 ${c.stats.totalOptimizations} 条提示词 · 最常用：${c.stats.topCategory}
      </div>
    </div>
  `).join('');

  // 追加成就
  if (progress && progress.allAchievements) {
    renderAchievements(progress);
  }
}

function renderAchievements(progress) {
  const container = document.getElementById('case-list');
  if (!container) return;
  const unlockedIds = progress.achievements || [];
  const all = progress.allAchievements;
  const html = '<h3 style="margin:20px 0 12px">🏆 成就徽章</h3>' +
    all.map(a => {
      const unlocked = unlockedIds.includes(a.id);
      return `
        <div class="case-card" style="opacity:${unlocked ? '1' : '0.35'}">
          <div class="case-header">
            <span class="case-avatar">${unlocked ? a.icon : '🔒'}</span>
            <span class="case-name">${a.name}</span>
            ${unlocked ? '<span style="font-size:11px;color:#a6e3a1">✅</span>' : ''}
          </div>
          <div class="case-quote">${a.desc}</div>
        </div>`;
    }).join('');
  container.innerHTML += html;
}

loadStats();
