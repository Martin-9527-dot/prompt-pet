// src/renderer/cultivation/cultivation-ui.js
const { ipcRenderer } = require('electron');

const LEVELS = [
  { lvl: 1, xp: 0, name: '凡人', icon: '🧑', desc: '踏入提示词修炼之路' },
  { lvl: 2, xp: 50, name: '练气初期', icon: '📿', desc: '开始感知灵气的存在' },
  { lvl: 3, xp: 150, name: '练气中期', icon: '📿', desc: '灵气在体内循环流转' },
  { lvl: 4, xp: 300, name: '筑基初期', icon: '🔮', desc: '打好根基方能行远' },
  { lvl: 5, xp: 500, name: '筑基中期', icon: '🔮', desc: '根基稳固，枝繁叶茂' },
  { lvl: 6, xp: 800, name: '金丹初期', icon: '💛', desc: '凝结金丹，脱胎换骨' },
  { lvl: 7, xp: 1200, name: '金丹中期', icon: '💛', desc: '金丹大成，金光内敛' },
  { lvl: 8, xp: 1800, name: '元婴初期', icon: '✨', desc: '神识初开，元婴化形' },
  { lvl: 9, xp: 2500, name: '元婴中期', icon: '✨', desc: '元婴出窍，神游太虚' },
  { lvl: 10, xp: 3500, name: '化神', icon: '🌌', desc: '化身万千，神通广大' },
  { lvl: 11, xp: 5000, name: '渡劫', icon: '⚡', desc: '历劫飞升，破碎虚空' },
];

async function init() {
  try {
    const progress = await ipcRenderer.invoke('progress:get');
    const userLevel = progress.level || 1;
    const userXp = progress.xp || 0;

    document.getElementById('cult-total-xp').textContent =
      'Lv.' + userLevel + ' · ' + userXp + ' XP · ' + (progress.levelName || '凡人') + ' · 🔥' + (progress.streak || 0) + '天';

    const path = document.getElementById('cult-path');
    path.innerHTML = '<div class="cult-path-line"></div>';

    LEVELS.forEach(function(level, i) {
      var isCompleted = userLevel > level.lvl;
      var isCurrent = userLevel === level.lvl;
      var isLocked = userLevel < level.lvl;

      var node = document.createElement('div');
      node.className = 'cult-node';
      if (isCompleted) node.classList.add('completed');
      if (isCurrent) node.classList.add('current');
      if (isLocked) node.classList.add('locked');

      var xpInfo = '';
      var rightBadge = '';
      if (isCompleted) {
        xpInfo = '✅ ' + level.xp + ' XP · 已完成';
      } else if (isCurrent) {
        var prevXp = i > 0 ? LEVELS[i - 1].xp : 0;
        var needXp = level.xp - prevXp;
        var haveXp = userXp - prevXp;
        var remain = needXp - haveXp;
        var optimizations = Math.ceil(remain / 10);
        var pct = Math.min(100, Math.round(haveXp / needXp * 100));
        xpInfo = haveXp + ' / ' + needXp + ' XP';
        rightBadge = '<div class="cult-remain">还需 ' + remain + ' XP<br><span class="cult-estimate">≈ ' + optimizations + ' 次优化</span></div>';
        node.innerHTML = node.innerHTML +
          '<div class="cult-progress-bar"><div class="cult-progress-fill" style="width:' + pct + '%"></div></div>';
      } else {
        xpInfo = '' + level.xp + ' XP';
      }

      node.innerHTML =
        '<div class="cult-badge">' + (isLocked ? '🔒' : level.icon) + '</div>' +
        '<div class="cult-info">' +
          '<div class="cult-name">' + level.name + '</div>' +
          '<div class="cult-xp-info">' + xpInfo + ' · ' + level.desc + '</div>' +
          (isCurrent ? '<div class="cult-progress-bar"><div class="cult-progress-fill" style="width:' + pct + '%"></div></div>' : '') +
        '</div>' +
        rightBadge +
        '<div class="cult-status-icon">' + (isCompleted ? '✅' : isCurrent ? '📍' : '') + '</div>';

      path.appendChild(node);
    });

    // 滚动到当前
    setTimeout(function() {
      var current = path.querySelector('.cult-node.current');
      if (current) current.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 300);
  } catch(e) {
    document.getElementById('cult-path').innerHTML =
      '<div style="text-align:center;padding:20px;color:#f38ba8">❌ 加载失败: ' + e.message + '<br><small>' + e.stack + '</small></div>';
  }
}

document.getElementById('btn-close-cult').addEventListener('click', function() { window.close(); });

init();
