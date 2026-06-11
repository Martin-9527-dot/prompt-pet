// src/main/progress.js
// 连续打卡 / 经验值 / 成就 / 等级系统

const ACHIEVEMENTS = [
  { id: 'first_optimize', name: '初次优化', desc: '完成第一次提示词优化', icon: '🎉', check: (p) => p.totalOptimizations >= 1 },
  { id: 'streak_3', name: '连续3天', desc: '连续3天使用提示词宠物', icon: '🔥', check: (p) => p.streak >= 3 },
  { id: 'streak_7', name: '一周不断', desc: '连续7天使用提示词宠物', icon: '⭐', check: (p) => p.streak >= 7 },
  { id: 'streak_30', name: '月度达人', desc: '连续30天使用提示词宠物', icon: '👑', check: (p) => p.streak >= 30 },
  { id: 'total_50', name: '提示词新手', desc: '累计优化50条提示词', icon: '📝', check: (p) => p.totalOptimizations >= 50 },
  { id: 'total_100', name: '提示词熟手', desc: '累计优化100条提示词', icon: '✍️', check: (p) => p.totalOptimizations >= 100 },
  { id: 'total_500', name: '提示词大师', desc: '累计优化500条提示词', icon: '🏆', check: (p) => p.totalOptimizations >= 500 },
  { id: 'all_platforms', name: '平台通吃', desc: '在全部4个平台上都优化过提示词', icon: '🌐', check: (p) => p.usedPlatforms && p.usedPlatforms.length >= 4 },
  { id: 'night_owl', name: '深夜灵感', desc: '在凌晨0-5点使用过提示词宠物', icon: '🦉', check: (p) => p.nightOwl || false },
  { id: 'level_5', name: '筑基中期', desc: '修炼至筑基中期（Lv.5）', icon: '🔮', check: (p) => p.level >= 5 },
  { id: 'level_7', name: '金丹中期', desc: '凝结金丹（Lv.7）', icon: '💛', check: (p) => p.level >= 7 },
  { id: 'level_10', name: '化神大能', desc: '踏入化神之境（Lv.10）', icon: '🌌', check: (p) => p.level >= 10 },
  { id: 'level_11', name: '渡劫飞升', desc: '渡劫期大圆满（Lv.11）', icon: '⚡', check: (p) => p.level >= 11 },
  { id: 'collector', name: '模板收藏家', desc: '收藏10个提示词模板', icon: '📚', check: (p) => p.favoritesCount >= 10 },
];

const LEVEL_THRESHOLDS = [0, 50, 150, 300, 500, 800, 1200, 1800, 2500, 3500, 5000];

const CULTIVATION_NAMES = [
  '凡人',       // Lv.1  0 XP
  '练气初期',    // Lv.2  50 XP
  '练气中期',    // Lv.3  150 XP
  '筑基初期',    // Lv.4  300 XP
  '筑基中期',    // Lv.5  500 XP
  '金丹初期',    // Lv.6  800 XP
  '金丹中期',    // Lv.7  1200 XP
  '元婴初期',    // Lv.8  1800 XP
  '元婴中期',    // Lv.9  2500 XP
  '化神',       // Lv.10 3500 XP
  '渡劫',       // Lv.11 5000 XP
];

const CULTIVATION_ICONS = ['🧑', '📿', '📿', '🔮', '🔮', '💛', '💛', '✨', '✨', '🌌', '⚡'];

function getLevelName(level) {
  return CULTIVATION_NAMES[Math.min(level, 11) - 1] || '凡人';
}

function getLevelIcon(level) {
  return CULTIVATION_ICONS[Math.min(level, 11) - 1] || '🧑';
}

function getLevel(xp) {
  let level = 1;
  for (let i = 1; i < LEVEL_THRESHOLDS.length; i++) {
    if (xp >= LEVEL_THRESHOLDS[i]) level = i + 1;
    else break;
  }
  return level;
}

function getXpToNextLevel(xp) {
  const level = getLevel(xp);
  const next = LEVEL_THRESHOLDS[level] || LEVEL_THRESHOLDS[LEVEL_THRESHOLDS.length - 1];
  return next - xp;
}

function updateProgress(config, history) {
  const now = new Date();
  const today = now.toISOString().slice(0, 10); // YYYY-MM-DD
  const hour = now.getHours();

  if (!config.progress) config.progress = {};
  const p = config.progress;
  if (p.streak == null) p.streak = 0;
  if (p.lastActiveDate == null) p.lastActiveDate = null;
  if (p.xp == null) p.xp = 0;
  if (p.level == null) p.level = 1;
  if (!p.achievements) p.achievements = [];
  if (p.totalOptimizations == null) p.totalOptimizations = 0;
  if (!p.usedPlatforms) p.usedPlatforms = [];
  if (p.favoritesCount == null) p.favoritesCount = 0;

  // 连续打卡
  if (p.lastActiveDate !== today) {
    const yesterday = new Date(now);
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayStr = yesterday.toISOString().slice(0, 10);

    if (p.lastActiveDate === yesterdayStr) {
      p.streak = (p.streak || 0) + 1;
    } else if (p.lastActiveDate !== today) {
      p.streak = 1;
    }
    p.lastActiveDate = today;
  }

  // XP（每次优化+10点）
  p.xp = (p.xp || 0) + 10;

  // 等级
  const newLevel = getLevel(p.xp);
  const leveledUp = newLevel > (p.level || 1);
  p.level = newLevel;

  // 深夜检测
  if (hour >= 0 && hour < 5) p.nightOwl = true;

  // 总数
  p.totalOptimizations = (p.totalOptimizations || 0) + 1;

  // 平台统计（调用处传入）
  if (p._pendingPlatform) {
    const platforms = p.usedPlatforms || [];
    if (!platforms.includes(p._pendingPlatform)) {
      platforms.push(p._pendingPlatform);
      p.usedPlatforms = platforms;
    }
    delete p._pendingPlatform;
  }

  // 检查新成就
  const newAchievements = [];
  for (const a of ACHIEVEMENTS) {
    if (!p.achievements.includes(a.id) && a.check(p)) {
      p.achievements.push(a.id);
      newAchievements.push(a);
    }
  }

  config.progress = p;
  return { progress: p, newAchievements, leveledUp, levelUpTo: leveledUp ? newLevel : null };
}

function getAchievementInfo(achId) {
  return ACHIEVEMENTS.find(a => a.id === achId) || null;
}

function getAllAchievements() {
  return ACHIEVEMENTS;
}

module.exports = { updateProgress, getLevel, getLevelName, getLevelIcon, getXpToNextLevel, getAchievementInfo, getAllAchievements, LEVEL_THRESHOLDS };
