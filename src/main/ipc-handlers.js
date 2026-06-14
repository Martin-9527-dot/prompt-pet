// src/main/ipc-handlers.js
const { ipcMain, dialog } = require('electron');
const fs = require('fs');
const { readJSON, writeJSON } = require('./storage');
const { createChatWindow, createSettingsWindow, createHistoryWindow, createTemplatesWindow, createStatsWindow, createReportWindow, createSkinPickerWindow, createCultivationWindow, getPetWindow, getChatWindow } = require('./window-manager');
const { callAI } = require('./api-client');
const { getTemplates, getCategories, getFavorites, toggleFavorite, updateTemplate, exportTemplate } = require('./templates');
const { updateProgress, getAllAchievements, getLevelName, getLevelIcon } = require('./progress');
const { logError } = require('./logger');
const { analyzeHabits, findSimilarHistory } = require('./habit');
const { getDailyChallenge, completeChallenge } = require('./challenges');
const { importFromDirectory, listImportedPets, removeImportedPet } = require('./pet-importer');
const { getTemplates: getCommunityTemplates, submitTemplate, incrementUse, incrementStar, healthCheck } = require('./community-client');

// ===== 免费/付费限制逻辑 =====
const FREE_DAILY_LIMIT = 5;
const FREE_CATEGORY_LIMIT = 5;
const PAID_PRICE = '19.9';

function getToday() {
  return new Date().toISOString().slice(0, 10);
}

function isLicensed(config) {
  return !!(config.license && config.license.activated);
}

function isInTrial(config) {
  if (!config.firstUseTimestamp) return true; // 从未使用过 = 视为试用
  const elapsed = Date.now() - config.firstUseTimestamp;
  return elapsed < 24 * 60 * 60 * 1000; // 24 小时内
}

function getTodayQuestionCount(config) {
  const history = readJSON('history.json');
  const today = getToday();
  return history.filter(h => h.createdAt && h.createdAt.slice(0, 10) === today).length;
}

function getLicenseStatus(config) {
  const licensed = isLicensed(config);
  const trial = !licensed && isInTrial(config);
  const todayUsed = getTodayQuestionCount(config);
  const dailyLimit = (licensed || trial) ? Infinity : FREE_DAILY_LIMIT;
  const dailyRemaining = Math.max(0, dailyLimit - todayUsed);

  return {
    activated: licensed,
    type: config.license?.type || 'free',
    isTrial: trial,
    trialEndsAt: config.firstUseTimestamp ? new Date(config.firstUseTimestamp + 24 * 60 * 60 * 1000).toISOString() : null,
    trialRemainingMs: config.firstUseTimestamp ? Math.max(0, config.firstUseTimestamp + 24 * 60 * 60 * 1000 - Date.now()) : 0,
    dailyLimit: dailyLimit === Infinity ? -1 : dailyLimit,
    dailyUsed: todayUsed,
    dailyRemaining: dailyRemaining === Infinity ? -1 : dailyRemaining,
    categoryLimit: (licensed || trial) ? -1 : FREE_CATEGORY_LIMIT,
    usedCategories: config.usedTemplateCategories || [],
    price: PAID_PRICE
  };
}

const PLATFORM_PROMPTS = {
  deepseek: 'DeepSeek 偏好结构化的 Markdown 格式指令，步骤拆解清晰。请用中文输出，采用分步结构。',
  doubao: '豆包（字节跳动AI）偏好自然的中文对话风格，适合角色扮演式提示词。请用亲切自然的中文。',
  chatgpt: 'ChatGPT 偏好 role + context + constraints 的结构。可以用中文但保持清晰的结构化格式。',
  claude: 'Claude 偏好详细的上下文说明、分步思考和明确的边界条件。请提供充分的背景信息。'
};

const STRATEGY_PROMPTS = {
  general: '通用优化：全面提升提示词质量，涵盖角色设定、任务描述、约束条件和输出格式。',
  code: '代码生成优化：专注于生成精确的技术规格。包括：编程语言和运行环境、输入输出数据类型和边界条件、性能要求（时间/空间复杂度）、错误处理策略、测试用例要求。将模糊的功能描述转化为可执行的代码提示词。',
  writing: '写作润色优化：专注于提升文案质量。包括：目标读者画像、语气风格（正式/轻松/幽默/感人）、文章结构和篇幅、关键信息的强调方式、SEO和传播性考虑。将粗糙的想法转化为专业的写作提示词。',
  translation: '翻译优化：专注于高质量跨语言转换。包括：源语言和目标语言、专业领域术语表、文化适应性调整（直译/意译/本地化）、格式保持要求（Markdown/代码块/表格）、语气一致性。将简单的翻译请求转化为精准的翻译提示词。',
  analysis: '分析推理优化：专注于逻辑严谨的数据分析。包括：分析框架（SWOT/PEST/5Why/决策矩阵等）、数据来源和范围、假设条件和局限性说明、可视化建议（图表类型）、结论和行动建议的结构。将模糊的分析需求转化为系统的分析提示词。',
  creative: '创意生成优化：专注于丰富的创意表达。包括：风格参考（艺术家/流派/时代）、色彩方案和构图描述、情感氛围和叙事基调、负向约束（排除不希望的元素）、多样性和变化度要求。将简单的创意想法转化为详细的创意提示词。',
  presentation: '演示汇报优化：专注于清晰的演示内容。包括：受众背景和关注点、核心信息提炼（电梯演讲）、结构化大纲（开场/主体/结尾）、数据可视化和故事化表达、互动环节和Q&A准备。将杂乱的汇报内容转化为精炼的演示提示词。',
  research: '研究调研优化：专注于深度的知识探索。包括：研究范围和边界、信息源的权威性要求、多角度对比分析框架、不确定性和争议的标注、文献引用格式。将宽泛的研究问题转化为深入的研究提示词。'
};

function registerIpcHandlers() {
  // Config
  ipcMain.handle('config:get', async () => {
    return readJSON('config.json');
  });

  ipcMain.handle('config:set', async (event, config) => {
    const ok = writeJSON('config.json', config);

    // 通知所有窗口配置更新
    const { BrowserWindow } = require('electron');
    const themeId = config.pet?.theme || 'purple';
    BrowserWindow.getAllWindows().forEach(win => {
      if (!win.isDestroyed()) {
        win.webContents.send('config:updated', config);
        win.webContents.send('theme:change', themeId);
      }
    });

    // 如果 pet 窗口还在且缩放变了，调整大小
    const petWin = getPetWindow();
    if (config.pet && config.pet.scale && petWin) {
      const { resizePetWindow } = require('./window-manager');
      resizePetWindow(config.pet.scale);
    }
    return ok;
  });

  // License
  ipcMain.handle('license:check', async () => {
    const config = readJSON('config.json');
    return getLicenseStatus(config);
  });

  ipcMain.handle('license:status', async () => {
    const config = readJSON('config.json');
    return getLicenseStatus(config);
  });

  ipcMain.handle('license:activate', async (event, key) => {
    if (/^PP-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(key)) {
      const config = readJSON('config.json');
      config.license = {
        activated: true,
        type: 'personal',
        key: key,
        activatedAt: new Date().toISOString()
      };
      writeJSON('config.json', config);
      return { ok: true };
    }
    return { ok: false, error: '激活码无效' };
  });

  // Global shortcut update
  const { globalShortcut } = require('electron');
  ipcMain.handle('shortcut:update', async (event, newShortcut) => {
    const config = readJSON('config.json');
    const oldShortcut = config.behavior?.shortcut || 'Ctrl+Alt+P';
    try {
      globalShortcut.unregister(oldShortcut);
    } catch {}
    const registered = globalShortcut.register(newShortcut, () => {
      const { createChatWindow } = require('./window-manager');
      createChatWindow();
    });
    if (!registered) {
      // 恢复旧快捷键
      globalShortcut.register(oldShortcut, () => {
        const { createChatWindow } = require('./window-manager');
        createChatWindow();
      });
      return { ok: false, error: '快捷键注册失败，可能与其他软件冲突' };
    }
    config.behavior = config.behavior || {};
    config.behavior.shortcut = newShortcut;
    writeJSON('config.json', config);
    return { ok: true, shortcut: newShortcut };
  });

  // History
  ipcMain.handle('history:list', async () => {
    return readJSON('history.json');
  });

  ipcMain.handle('history:add', async (event, entry) => {
    const history = readJSON('history.json');
    history.unshift(entry);
    writeJSON('history.json', history);
    return entry;
  });

  ipcMain.handle('history:delete', async (event, id) => {
    const history = readJSON('history.json');
    const filtered = history.filter(h => h.id !== id);
    writeJSON('history.json', filtered);
    return true;
  });

  ipcMain.handle('history:clear', async () => {
    writeJSON('history.json', []);
    return true;
  });

  ipcMain.handle('history:toggleFavorite', async (event, id) => {
    const history = readJSON('history.json');
    const entry = history.find(h => h.id === id);
    if (entry) {
      entry.isFavorite = !entry.isFavorite;
      writeJSON('history.json', history);
    }
    return entry;
  });

  // Open windows
  ipcMain.on('window:openChat', () => {
    createChatWindow();
  });

  ipcMain.on('chat:openWithPrompt', (event, { text, targetPlatform }) => {
    const win = createChatWindow();
    const sendPrefill = () => {
      win.webContents.send('chat:prefill', { text, targetPlatform });
    };
    if (win.webContents.isLoading()) {
      win.webContents.once('did-finish-load', sendPrefill);
    } else {
      sendPrefill();
    }
  });

  ipcMain.on('window:openSettings', () => {
    createSettingsWindow();
  });

  ipcMain.on('window:openHistory', () => {
    createHistoryWindow();
  });

  ipcMain.on('window:openTemplates', () => {
    createTemplatesWindow();
  });

  ipcMain.on('window:openStats', () => {
    createStatsWindow();
  });

  ipcMain.on('window:openReport', () => {
    createReportWindow();
  });

  ipcMain.on('window:openSkinPicker', () => {
    createSkinPickerWindow();
  });

  ipcMain.on('window:openCultivation', () => {
    createCultivationWindow();
  });

  // Open settings and switch to a specific tab
  ipcMain.on('settings:switchTab', (event, data) => {
    const { createSettingsWindow } = require('./window-manager');
    const win = createSettingsWindow();
    const sendTab = () => win.webContents.send('settings:switchTab', data);
    if (win.webContents.isLoading()) {
      win.webContents.once('did-finish-load', sendTab);
    } else {
      sendTab();
    }
  });

  // Daily challenge
  ipcMain.handle('challenge:get', async () => {
    const config = readJSON('config.json');
    const history = readJSON('history.json');
    const today = new Date().toISOString().slice(0, 10);
    const todayCount = history.filter(h => h.createdAt && h.createdAt.slice(0, 10) === today).length;
    const context = { todayCount, streak: config.progress?.streak || 0, mode: 'simple' };
    const challenge = getDailyChallenge(config, context);
    const { getWeeklyTheme } = require('./challenges');
    return { challenge, weekly: getWeeklyTheme(config) };
  });

  // Habits
  ipcMain.handle('habit:get', async () => {
    const config = readJSON('config.json');
    const history = readJSON('history.json');
    return analyzeHabits(config, history);
  });

  ipcMain.handle('habit:findSimilar', async (event, input) => {
    const history = readJSON('history.json');
    return findSimilarHistory(input, history, 2);
  });

  // Progress (streak/xp/achievements)
  ipcMain.handle('progress:get', async () => {
    const config = readJSON('config.json');
    const all = getAllAchievements();
    const p = config.progress || {};
    const pet = config.pet || {};
    return {
      streak: p.streak || 0,
      xp: p.xp || 0,
      level: p.level || 1,
      levelName: getLevelName(p.level || 1),
      levelIcon: getLevelIcon(p.level || 1),
      achievements: p.achievements || [],
      totalOptimizations: p.totalOptimizations || 0,
      usedPlatforms: p.usedPlatforms || [],
      allAchievements: all.map(a => ({ id: a.id, name: a.name, desc: a.desc, icon: a.icon })),
      mood: pet.mood != null ? pet.mood : 80,
      hunger: pet.hunger != null ? pet.hunger : 80,
      energy: pet.energy != null ? pet.energy : 80
    };
  });

  // Stats aggregation
  ipcMain.handle('stats:get', async () => {
    const history = readJSON('history.json');
    const now = new Date();
    const weekAgo = new Date(now - 7 * 24 * 60 * 60 * 1000);
    const thisWeek = history.filter(h => new Date(h.createdAt) >= weekAgo);

    function quickScore(prompt) {
      if (!prompt) return 0;
      let s = 0;
      if (prompt.includes('角色') || prompt.includes('你是')) s += 25;
      if (/^\d+\./m.test(prompt) || prompt.includes('步骤')) s += 20;
      if (prompt.includes('语气') || prompt.includes('风格')) s += 15;
      if (prompt.includes('格式') || prompt.includes('输出')) s += 15;
      if (prompt.length > 100) s += 15;
      if (prompt.includes('例如') || prompt.includes('示例')) s += 10;
      return Math.min(s, 100);
    }

    const beforeAvg = thisWeek.length
      ? Math.round(thisWeek.reduce((sum, h) => sum + quickScore(h.userInput), 0) / thisWeek.length)
      : 0;
    const afterAvg = thisWeek.length
      ? Math.round(thisWeek.reduce((sum, h) => sum + quickScore(h.optimizedPrompt), 0) / thisWeek.length)
      : 0;
    const improvement = afterAvg - beforeAvg;
    const estimatedTimeSaved = Math.round(thisWeek.length * 5 / 60 * 10) / 10;

    const categoryCount = {};
    thisWeek.forEach(h => {
      const platform = h.targetPlatform || 'unknown';
      categoryCount[platform] = (categoryCount[platform] || 0) + 1;
    });

    const totalCount = history.length;
    let proficiency = '新手';
    if (totalCount > 500) proficiency = '大师';
    else if (totalCount > 200) proficiency = '专家';
    else if (totalCount > 50) proficiency = '进阶';
    else if (totalCount > 10) proficiency = '入门';

    return {
      thisWeek: { count: thisWeek.length, beforeAvg, afterAvg, improvement, estimatedTimeSaved },
      totalCount,
      proficiency,
      categoryCount,
      topPlatform: Object.entries(categoryCount).sort((a, b) => b[1] - a[1])[0]?.[0] || '-'
    };
  });

  // Pet import (Petdex)
  ipcMain.handle('pet:listImported', async () => {
    return listImportedPets();
  });

  ipcMain.handle('pet:import', async () => {
    const { dialog } = require('electron');
    const result = await dialog.showOpenDialog({
      properties: ['openFile'],
      filters: [{ name: 'Petdex 宠物', extensions: ['json'] }],
      title: '选择 Petdex 宠物的 pet.json 文件'
    });
    if (result.canceled || !result.filePaths.length) return { ok: false, error: '已取消' };
    // 用 pet.json 所在目录作为搜索根目录
    const dirPath = require('path').dirname(result.filePaths[0]);
    return importFromDirectory(dirPath);
  });

  ipcMain.handle('pet:removeImported', async (event, petId) => {
    return removeImportedPet(petId);
  });

  // Auto update
  const { checkForUpdates } = require('./updater');
  ipcMain.handle('app:checkUpdate', async () => {
    try { await checkForUpdates(); return { ok: true }; }
    catch (err) { return { ok: false, error: err.message }; }
  });

  // Community templates
  ipcMain.handle('community:list', async (event, opts) => {
    const config = readJSON('config.json');
    const serverUrl = config.api?.community?.serverUrl || 'http://localhost:3456';
    try {
      return await getCommunityTemplates(serverUrl, opts || {});
    } catch (err) {
      return { error: err.message, templates: [], total: 0 };
    }
  });

  ipcMain.handle('community:submit', async (event, template) => {
    const config = readJSON('config.json');
    const serverUrl = config.api?.community?.serverUrl || 'http://localhost:3456';
    const author = config.api?.community?.authorName || '匿名用户';
    try {
      return await submitTemplate(serverUrl, { ...template, author });
    } catch (err) {
      return { error: err.message };
    }
  });

  ipcMain.handle('community:use', async (event, id) => {
    const config = readJSON('config.json');
    const serverUrl = config.api?.community?.serverUrl || 'http://localhost:3456';
    try { return await incrementUse(serverUrl, id); }
    catch { return { ok: false }; }
  });

  ipcMain.handle('community:star', async (event, id) => {
    const config = readJSON('config.json');
    const serverUrl = config.api?.community?.serverUrl || 'http://localhost:3456';
    try { return await incrementStar(serverUrl, id); }
    catch { return { ok: false }; }
  });

  ipcMain.handle('community:health', async () => {
    const config = readJSON('config.json');
    const serverUrl = config.api?.community?.serverUrl || 'http://localhost:3456';
    try { return await healthCheck(serverUrl); }
    catch { return { ok: false, error: '无法连接到社区服务器' }; }
  });

  // Templates pack
  ipcMain.handle('templates:canUseCategory', async (event, category) => {
    const config = readJSON('config.json');
    const status = getLicenseStatus(config);
    if (status.categoryLimit < 0) return { ok: true }; // 无限
    const used = config.usedTemplateCategories || [];
    if (used.includes(category)) return { ok: true }; // 已用过此分类
    if (used.length >= FREE_CATEGORY_LIMIT) {
      return {
        ok: false,
        error: 'CATEGORY_LIMIT_REACHED',
        message: `免费版最多使用 ${FREE_CATEGORY_LIMIT} 个不同分类的模板`,
        licenseStatus: status
      };
    }
    return { ok: true };
  });

  ipcMain.handle('templates:markCategoryUsed', async (event, category) => {
    const config = readJSON('config.json');
    if (!config.usedTemplateCategories) config.usedTemplateCategories = [];
    if (!config.usedTemplateCategories.includes(category)) {
      config.usedTemplateCategories.push(category);
      writeJSON('config.json', config);
    }
    return { ok: true, usedCategories: config.usedTemplateCategories };
  });

  ipcMain.handle('templates:list', async () => {
    const templates = getTemplates();
    const favs = getFavorites();
    return templates.map(t => ({
      ...t,
      isFavorite: favs.includes(t.id)
    }));
  });

  ipcMain.handle('templates:getCategories', async () => {
    return getCategories();
  });

  ipcMain.handle('templates:getFavorites', async () => {
    return getFavorites();
  });

  ipcMain.handle('templates:toggleFavorite', async (event, id) => {
    return toggleFavorite(id);
  });

  ipcMain.handle('templates:update', async (event, id, customText) => {
    return updateTemplate(id, customText);
  });

  ipcMain.handle('templates:export', async (event, data) => {
    const result = await dialog.showSaveDialog({
      defaultPath: 'template-export.json',
      filters: [{ name: 'JSON', extensions: ['json'] }, { name: 'All Files', extensions: ['*'] }]
    });
    if (!result.canceled && result.filePath) {
      fs.writeFileSync(result.filePath, data, 'utf-8');
      return result.filePath;
    }
    return null;
  });

  ipcMain.on('window:minimizeChat', () => {
    const win = getChatWindow();
    if (win) win.minimize();
  });

  ipcMain.on('window:movePet', (event, { dx, dy }) => {
    const win = getPetWindow();
    if (win) {
      const [x, y] = win.getPosition();
      win.setPosition(x + dx, y + dy);
    }
  });

  // Pet state changes
  ipcMain.on('pet:stateChange', (event, { state }) => {
    const petWin = getPetWindow();
    if (petWin) {
      petWin.webContents.send('pet:stateChange', { state });
    }
  });

  // Prompt optimization
  ipcMain.handle('prompt:optimize', async (event, { userInput, mode, targetPlatform, optimizeStrategy, conversation }) => {
    const config = readJSON('config.json');

    // 每日限制检查
    const licenseStatus = getLicenseStatus(config);
    if (licenseStatus.dailyRemaining === 0 && licenseStatus.dailyLimit > 0) {
      return {
        error: 'DAILY_LIMIT_REACHED',
        message: `今日免费次数已用完（${FREE_DAILY_LIMIT}/天）`,
        licenseStatus
      };
    }

    // 首次使用，记录时间戳
    if (!config.firstUseTimestamp) {
      config.firstUseTimestamp = Date.now();
      writeJSON('config.json', config);
    }

    const platform = targetPlatform || config.platform?.defaultTarget || 'deepseek';
    const strategy = optimizeStrategy || 'general';

    const systemPrompt = `你是专业的 AI 提示词优化专家。用户会用大白话描述需求，你要把它改写成高质量、高效的提示词。

目标平台: ${platform}
平台优化策略: ${PLATFORM_PROMPTS[platform] || PLATFORM_PROMPTS.deepseek}

本次优化技能: ${STRATEGY_PROMPTS[strategy] || STRATEGY_PROMPTS.general}

优化原则：
1. 明确角色设定（role）
2. 清晰的任务描述（task）
3. 具体的约束条件（constraints）
4. 期望的输出格式（format）
5. 提供必要的上下文（context）

${mode === 'guided' && conversation ? `之前的对话记录: ${JSON.stringify(conversation)}` : ''}

请直接输出优化后的提示词，不要加额外的解释。优化后的提示词用中文。`;

    const messages = [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: `请帮我优化成更好的提示词：${userInput}` }
    ];

    try {
      const optimizedPrompt = await callAI(config, messages);

      // 保存到历史
      const history = readJSON('history.json');
      history.unshift({
        id: `h_${Date.now()}`,
        createdAt: new Date().toISOString(),
        userInput,
        mode: mode || 'simple',
        targetPlatform: platform,
        optimizedPrompt,
        conversation: conversation || [],
        tags: [],
        isFavorite: false
      });
      writeJSON('history.json', history);

      // 更新进度（连续打卡/XP/成就/等级）
      config.progress = config.progress || {};
      config.progress._pendingPlatform = platform;
      const { newAchievements, leveledUp, levelUpTo } = updateProgress(config, history);
      writeJSON('config.json', config);

      // 检测每日挑战
      const today = new Date().toISOString().slice(0, 10);
      const todayCount = history.filter(h => h.createdAt && h.createdAt.slice(0, 10) === today).length;
      const context = { todayCount, streak: config.progress?.streak || 0, mode: mode || 'simple', targetPlatform: platform };
      const challenge = getDailyChallenge(config, context);
      let challengeResult = null;
      if (!challenge.isCompleted && challenge.check(userInput, context)) {
        completeChallenge(config, challenge.xpBonus);
        writeJSON('config.json', config);
        challengeResult = { title: challenge.title, icon: challenge.icon, xpBonus: challenge.xpBonus };
      }

      return {
        optimizedPrompt,
        targetPlatform: platform,
        licenseStatus: getLicenseStatus(config),
        progress: {
          newAchievements: (newAchievements || []).map(a => ({ id: a.id, name: a.name, desc: a.desc, icon: a.icon })),
          leveledUp, levelUpTo, streak: config.progress.streak, xp: config.progress.xp, level: config.progress.level,
          levelName: getLevelName(config.progress.level || 1),
          levelIcon: getLevelIcon(config.progress.level || 1)
        },
        challenge: challengeResult
      };
    } catch (err) {
      console.error('Optimize error:', err.message);
      logError('prompt:optimize', err);
      throw err;
    }
  });

  // Guided mode: AI asks questions
  ipcMain.handle('prompt:guidedStep', async (event, { conversation, targetPlatform, step }) => {
    const config = readJSON('config.json');

    if (step === 'askQuestions') {
      const systemPrompt = `你是一个贴心的 AI 提示词助手。用户描述了需求，你需要通过提问来收集更多信息，以便生成更精准的提示词。

问 2-4 个关键问题，帮助了解：
- 具体场景和背景
- 受众/对象
- 语气和风格偏好
- 特殊要求

请以 JSON 格式返回：{"questions": ["问题1", "问题2", ...], "enough": false}

如果信息已经足够，返回：{"questions": [], "enough": true}`;

      const messages = [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: JSON.stringify(conversation) }
      ];

      try {
        const response = await callAI(config, messages);
        return JSON.parse(response);
      } catch (err) {
        return { questions: [], enough: true };
      }
    }

    return { questions: [], enough: true };
  });

  // API test
  ipcMain.handle('api:test', async (event, config) => {
    try {
      await callAI(config, [{ role: 'user', content: '回复"OK"即可，无需其他内容。' }]);
      return { ok: true };
    } catch (err) {
      return { ok: false, error: err.message };
    }
  });


  // Save file dialog for export
  ipcMain.handle('dialog:saveFile', async (event, { defaultPath, content }) => {
    const result = await dialog.showSaveDialog({
      defaultPath: defaultPath,
      filters: [{ name: 'JSON', extensions: ['json'] }, { name: 'All Files', extensions: ['*'] }]
    });
    if (!result.canceled && result.filePath) {
      fs.writeFileSync(result.filePath, content, 'utf-8');
      return result.filePath;
    }
    return null;
  });

  // Config updated notification
  ipcMain.on('config:updated', (event, config) => {
    const petWin = getPetWindow();
    if (petWin) {
      petWin.webContents.send('config:updated', config);
    }
  });
}

module.exports = { registerIpcHandlers };
