// src/main/challenges.js
// 每日挑战系统

const CHALLENGE_POOL = [
  {
    id: 'concise', title: '精简大师', icon: '✂️',
    desc: '用不超过 20 个字描述你的需求', xpBonus: 15,
    check: (input, context) => input && input.length <= 20
  },
  {
    id: 'verbose', title: '细节控', icon: '📝',
    desc: '用超过 80 个字详细描述需求（含背景、约束）', xpBonus: 15,
    check: (input, context) => input && input.length >= 80
  },
  {
    id: 'guided', title: '引导达人', icon: '🎯',
    desc: '使用引导模式完成一次优化', xpBonus: 20,
    check: (input, context) => context.mode === 'guided'
  },
  {
    id: 'platform_explore', title: '平台探险家', icon: '🌐',
    desc: '在豆包上完成一次优化', xpBonus: 20,
    targetPlatform: 'doubao',
    check: (input, context) => context.targetPlatform === 'doubao'
  },
  {
    id: 'triple', title: '连续出击', icon: '⚡',
    desc: '一天内完成 3 次优化', xpBonus: 25,
    check: (input, context) => context.todayCount >= 3
  },
  {
    id: 'night_owl_challenge', title: '夜猫子', icon: '🦉',
    desc: '在晚上 10 点后完成一次优化', xpBonus: 15,
    check: (input, context) => { const h = new Date().getHours(); return h >= 22 || h < 5; }
  },
  {
    id: 'morning_bird', title: '早起鸟', icon: '🌅',
    desc: '在早上 8 点前完成一次优化', xpBonus: 15,
    check: (input, context) => { const h = new Date().getHours(); return h >= 5 && h < 8; }
  },
  {
    id: 'streak_champion', title: '打卡勇士', icon: '🔥',
    desc: '连续打卡达到 7 天', xpBonus: 30,
    check: (input, context) => context.streak >= 7
  },
];

// 每周主题
const WEEKLY_THEMES = {
  '商务邮件周': { icon: '💼', desc: '本周完成 5 次商务类提示词优化', target: 5 },
  '内容创作周': { icon: '✍️', desc: '本周完成 5 次内容创作类优化', target: 5 },
  '编程开发周': { icon: '💻', desc: '本周完成 5 次编程类优化', target: 5 },
  '学习成长周': { icon: '📚', desc: '本周完成 5 次学习类优化', target: 5 },
};

function getTodaySeed() {
  const d = new Date();
  return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
}

function getWeekNumber() {
  const now = new Date();
  const start = new Date(now.getFullYear(), 0, 1);
  const diff = now - start;
  return Math.ceil(diff / (7 * 24 * 60 * 60 * 1000));
}

function getDailyChallenge(config, context) {
  const seed = getTodaySeed();
  const pool = CHALLENGE_POOL.filter(c => {
    // 排除与当前状态不匹配的挑战
    if (c.id === 'streak_champion' && (context?.streak || 0) < 5) return false; // 连续打卡不够不展示
    if (c.id === 'night_owl_challenge' && new Date().getHours() < 18) return false; // 白天不展示
    if (c.id === 'morning_bird' && new Date().getHours() >= 10) return false; // 过了早上不展示
    return true;
  });

  // 用日期作为种子选挑战（兜底：pool 至少保留一个）
  if (pool.length === 0) pool.push(CHALLENGE_POOL[0]);
  const challenge = pool[seed % pool.length];

  // 检查今天是否已完成
  const completed = config.challenges?.completedDates || [];
  const todayStr = new Date().toISOString().slice(0, 10);
  const isCompleted = completed.includes(todayStr);

  return {
    ...challenge,
    isCompleted,
    todayStr,
    targetPlatform: challenge.targetPlatform || null
  };
}

function getWeeklyTheme(config) {
  const weekNum = getWeekNumber();
  const themes = Object.entries(WEEKLY_THEMES);
  const themeEntry = themes[weekNum % themes.length];
  const completed = config.challenges?.weeklyCompleted || 0;

  return {
    name: themeEntry[0],
    icon: themeEntry[1].icon,
    desc: themeEntry[1].desc,
    target: themeEntry[1].target,
    completed,
    isCompleted: completed >= themeEntry[1].target
  };
}

function completeChallenge(config, xpBonus) {
  const todayStr = new Date().toISOString().slice(0, 10);
  if (!config.challenges) config.challenges = {};
  if (!config.challenges.completedDates) config.challenges.completedDates = [];
  if (config.challenges.weeklyCompleted == null) config.challenges.weeklyCompleted = 0;
  if (!config.challenges.completedDates.includes(todayStr)) {
    config.challenges.completedDates.push(todayStr);
    // 只保留最近30天的
    if (config.challenges.completedDates.length > 30) {
      config.challenges.completedDates = config.challenges.completedDates.slice(-30);
    }
  }

  // 更新周进度（简化：每次完成+1）
  config.challenges.weeklyCompleted = (config.challenges.weeklyCompleted || 0) + 1;

  // 奖励 XP
  if (xpBonus) {
    config.progress = config.progress || {};
    config.progress.xp = (config.progress.xp || 0) + xpBonus;
  }

  return config;
}

module.exports = { getDailyChallenge, getWeeklyTheme, completeChallenge, CHALLENGE_POOL };
