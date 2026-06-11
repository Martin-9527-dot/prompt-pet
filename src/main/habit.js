// src/main/habit.js
// 用户习惯分析引擎

const GREETING_NAMES = ['朋友', '老友', '伙伴'];

function analyzeHabits(config, history) {
  if (!history || history.length === 0) return null;

  const p = config.progress || {};
  const now = new Date();
  const hour = now.getHours();
  const today = now.toISOString().slice(0, 10);

  // 1. 最常用平台
  const platformCount = {};
  history.forEach(h => {
    const plat = h.targetPlatform || 'deepseek';
    platformCount[plat] = (platformCount[plat] || 0) + 1;
  });
  const topPlatform = Object.entries(platformCount).sort((a, b) => b[1] - a[1])[0];

  // 2. 时段偏好
  const timeBlocks = { morning: 0, afternoon: 0, evening: 0, night: 0 };
  history.forEach(h => {
    const hh = new Date(h.createdAt).getHours();
    if (hh >= 5 && hh < 12) timeBlocks.morning++;
    else if (hh >= 12 && hh < 17) timeBlocks.afternoon++;
    else if (hh >= 17 && hh < 22) timeBlocks.evening++;
    else timeBlocks.night++;
  });
  const topTimeBlock = Object.entries(timeBlocks).sort((a, b) => b[1] - a[1])[0][0];
  const timeNames = { morning: '上午', afternoon: '下午', evening: '傍晚', night: '深夜' };

  // 3. 今天已优化次数
  const todayCount = history.filter(h => h.createdAt && h.createdAt.slice(0, 10) === today).length;

  // 4. 查找相似历史（简单关键词匹配）
  function findSimilar(input, count = 1) {
    if (!input || input.length < 5) return [];
    const words = input.split(/[\s，。！？,.!?\n]+/).filter(w => w.length >= 2);
    if (words.length === 0) return [];
    return history
      .filter(h => h.userInput && h.userInput !== input)
      .map(h => {
        let score = 0;
        words.forEach(w => {
          if (h.userInput.includes(w)) score++;
        });
        return { ...h, similarity: score / words.length };
      })
      .filter(h => h.similarity > 0.4)
      .sort((a, b) => b.similarity - a.similarity)
      .slice(0, count);
  }

  // 5. 今日连续优化检测（用于休息提醒）
  const recentOptimizations = history.filter(h => {
    const d = new Date(h.createdAt);
    return (now - d) < 10 * 60 * 1000; // 10分钟内
  }).length;

  return {
    topPlatform: topPlatform ? { name: topPlatform[0], count: topPlatform[1] } : null,
    topTimeBlock,
    topTimeBlockName: timeNames[topTimeBlock] || '白天',
    todayCount,
    recentOptimizations,
    isPeakTime: hour >= parseInt({ morning: '9', afternoon: '14', evening: '20', night: '23' }[topTimeBlock] || '10'),
    streak: p.streak || 0,
    level: p.level || 1,
    xp: p.xp || 0,
    // 智能建议
    suggestion: getSuggestion(hour, todayCount, p, history)
  };
}

function getSuggestion(hour, todayCount, progress, history) {
  if (todayCount === 0) {
    if (hour < 10) return { type: 'greeting', text: '早上好！新的一天开始啦，有什么需要优化的吗？' };
    if (hour < 14) return { type: 'greeting', text: '中午好！午休时间优化一条提示词下午更高效~' };
    if (hour < 20) return { type: 'greeting', text: '傍晚好！今天还没用过提示词，试试优化一条？' };
    return { type: 'greeting', text: '夜深了，工作还在继续？让我帮你优化提示词吧。' };
  }

  if (todayCount === 1) return { type: 'encourage', text: '今天已经开张了！再优化一条，连续打卡+1 🔥' };

  if (todayCount >= 3 && todayCount < 6) {
    return { type: 'rest', text: '你今天已经优化了好几条了，休息一下眼睛？👀' };
  }

  if (todayCount >= 8) {
    return { type: 'praise', text: '天哪，你今天真是高产！已经优化了' + todayCount + '条了 🚀' };
  }

  // 建议
  const total = history.length;
  if (total < 10) return { type: 'tip', text: '💡 试试用引导模式，AI 会问几个问题帮你写出更精准的提示词' };
  if (total < 30) return { type: 'tip', text: '💡 提示词优化的关键是明确角色和约束条件' };

  return { type: 'default', text: null };
}

function findSimilarHistory(input, history, count = 2) {
  if (!input || input.length < 5 || !history) return [];
  const words = input.split(/[\s，。！？,.!?\n]+/).filter(w => w.length >= 2);
  if (words.length === 0) return [];
  return history
    .filter(h => h.userInput && h.userInput !== input)
    .map(h => {
      let score = 0;
      words.forEach(w => { if (h.userInput.includes(w)) score++; });
      return { ...h, similarity: score / words.length };
    })
    .filter(h => h.similarity > 0.35)
    .sort((a, b) => b.similarity - a.similarity)
    .slice(0, count);
}

module.exports = { analyzeHabits, findSimilarHistory };
