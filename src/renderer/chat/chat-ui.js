// src/renderer/chat/chat-ui.js
const { ipcRenderer } = require('electron');
const { getPhrase, getPersonality } = require('../pet/personalities.js');
const { playOptimizeDone, playLevelUp, playAchievement, playXpGain } = require('../sounds.js');
const { applyTheme } = require('../themes.js');

// ===== 免费/付费状态 =====
let licenseStatus = null;

async function loadLicenseStatus() {
  try {
    licenseStatus = await ipcRenderer.invoke('license:status');
    updateLimitBar();
  } catch {
    licenseStatus = null;
    updateLimitBar();
  }
}

function updateLimitBar() {
  const bar = document.getElementById('limit-bar');
  const text = document.getElementById('limit-text');
  const upgrade = document.getElementById('limit-upgrade');

  if (!licenseStatus) {
    bar.className = 'limit-bar';
    text.textContent = '💬 加载中...';
    upgrade.style.display = 'none';
    return;
  }

  if (licenseStatus.activated) {
    // 已激活付费版
    bar.className = 'limit-bar paid';
    text.innerHTML = '💎 <strong>已激活</strong> · 无限使用';
    upgrade.style.display = 'none';
  } else if (licenseStatus.isTrial) {
    // 首日试用
    bar.className = 'limit-bar trial';
    text.innerHTML = '🎁 <strong>首日免费试用</strong> · 无限提问';
    upgrade.style.display = 'none';
  } else {
    // 免费版
    const remaining = licenseStatus.dailyRemaining;
    if (remaining > 0) {
      bar.className = 'limit-bar free';
      text.innerHTML = `💬 今日剩余 <strong>${remaining}</strong> 次免费提问`;
      upgrade.style.display = 'inline';
    } else {
      bar.className = 'limit-bar exhausted';
      text.innerHTML = '⏰ 今日免费次数已用完（5/5）· 明天自动重置';
      upgrade.style.display = 'inline';
    }
  }
}

// 升级按钮点击
document.getElementById('limit-upgrade').addEventListener('click', () => {
  ipcRenderer.send('settings:switchTab', { tab: 'api' });
  ipcRenderer.send('window:openSettings');
});

// 主题初始化
ipcRenderer.invoke('config:get').then(config => {
  applyTheme(config.pet?.theme || 'purple');
});
ipcRenderer.on('theme:change', (event, themeId) => applyTheme(themeId));

// ===== 首次设置向导 =====
let wizardStep = 1;
const wizard = document.getElementById('setup-wizard');

ipcRenderer.invoke('config:get').then(config => {
  const engine = config.api?.engine || 'deepseek';
  const key = engine === 'deepseek' ? config.api?.deepseekKey : config.api?.claudeKey;
  if (!key) wizard.classList.remove('hidden');
});

wizard.addEventListener('click', async (e) => {
  const action = e.target.dataset.action;
  if (!action) return;

  if (action === 'next') {
    document.querySelector('.wiz-step[data-step="1"]').classList.remove('active');
    document.querySelector('.wiz-step[data-step="2"]').classList.add('active');
    wizardStep = 2;
  } else if (action === 'prev') {
    document.querySelector('.wiz-step.active').classList.remove('active');
    document.querySelector('.wiz-step[data-step="1"]').classList.add('active');
    wizardStep = 1;
  } else if (action === 'test') {
    const engine = document.getElementById('wiz-engine').value;
    const key = document.getElementById('wiz-key').value.trim();
    const status = document.getElementById('wiz-test-status');
    if (!key) { status.textContent = '❌ 请输入 API Key'; status.style.color = '#f38ba8'; return; }
    status.textContent = '⏳ 测试中...'; status.style.color = '#f9e2af';
    try {
      const config = await ipcRenderer.invoke('config:get');
      config.api.engine = engine;
      if (engine === 'deepseek') config.api.deepseekKey = key;
      else config.api.claudeKey = key;
      await ipcRenderer.invoke('config:set', config);
      const result = await ipcRenderer.invoke('api:test', config);
      if (result.ok) {
        status.textContent = '✅ 连接成功！';
        status.style.color = '#a6e3a1';
        document.getElementById('wiz-done-text').textContent =
          (engine === 'deepseek' ? 'DeepSeek' : 'Claude') + ' 连接成功 ✅';
        document.querySelector('.wiz-step.active').classList.remove('active');
        document.querySelector('.wiz-step[data-step="3"]').classList.add('active');
      } else {
        status.textContent = `❌ ${result.error}`;
        status.style.color = '#f38ba8';
      }
    } catch (err) {
      status.textContent = `❌ ${err.message}`;
      status.style.color = '#f38ba8';
    }
  } else if (action === 'finish') {
    wizard.classList.add('hidden');
    addMessage('pet', '🎉 一切就绪！告诉我你想让 AI 做什么吧~ huhu~');
  }
});

const messagesEl = document.getElementById('messages');
const userInput = document.getElementById('user-input');
const btnOptimize = document.getElementById('btn-optimize');
const targetPlatform = document.getElementById('target-platform');
const optimizeStrategy = document.getElementById('optimize-strategy');
const chatMode = document.getElementById('chat-mode');
const guidedConv = document.getElementById('guided-conversation');

let currentMode = 'simple';
let guidedMessages = [];
let guidedState = null;
let currentPersonalityId = 'warm';
let lastOriginalInput = '';

// 加载性格
async function loadPersonality() {
  try {
    const config = await ipcRenderer.invoke('config:get');
    currentPersonalityId = config.pet?.personality || 'warm';
  } catch {
    currentPersonalityId = 'warm';
  }
}
loadPersonality();
loadLicenseStatus();

// 监听配置更新
ipcRenderer.on('config:updated', () => {
  loadPersonality();
});

// 窗口控制
document.getElementById('btn-close').addEventListener('click', () => {
  window.close();
});

document.getElementById('btn-minimize').addEventListener('click', () => {
  ipcRenderer.send('window:minimizeChat');
});

// 等级条点击打开修仙之路
document.getElementById('cultivation-bar').addEventListener('click', () => {
  ipcRenderer.send('window:openCultivation');
});
document.getElementById('cultivation-bar').style.cursor = 'pointer';

// ===== 修炼等级条 =====
function updateCultivationBar(progress) {
  if (!progress) return;
  const icon = progress.levelIcon || '🧑';
  const name = progress.levelName || '凡人';
  const lvl = progress.level || 1;
  const xp = progress.xp || 0;
  const LEVEL_THRESHOLDS = [0, 50, 150, 300, 500, 800, 1200, 1800, 2500, 3500, 5000];
  const currentLvlXp = LEVEL_THRESHOLDS[Math.min(lvl - 1, 10)] || 0;
  const nextLvlXp = LEVEL_THRESHOLDS[Math.min(lvl, 10)] || 5000;
  const pct = Math.min(100, Math.round((xp - currentLvlXp) / (nextLvlXp - currentLvlXp) * 100));

  document.getElementById('cult-icon').textContent = icon;
  document.getElementById('cult-name').textContent = name;
  document.getElementById('cult-lvl').textContent = `Lv.${lvl}`;
  document.getElementById('cult-xp-fill').style.width = pct + '%';
  document.getElementById('cult-xp-text').textContent = `${xp}/${nextLvlXp} XP`;
}

function showXpFloat(xpAmount) {
  const float = document.createElement('div');
  float.className = 'xp-float';
  float.textContent = `+${xpAmount}XP`;
  const container = document.getElementById('chat-container');
  container.appendChild(float);
  setTimeout(() => float.remove(), 1300);
}

// 初始加载
ipcRenderer.invoke('progress:get').then(p => updateCultivationBar(p));

// ===== 首次启动 Pixiu 起源故事 =====
ipcRenderer.invoke('config:get').then(config => {
  if (!config.pet?.introShown) {
    const story = [
      "☄️ <b>嗨！我是 Pixiu</b> — 一个像素陨石人。",
      "我诞生于一个代码编译崩溃的夜晚…",
      "一名开发者的 Prompt 配置错误，爆发巨大能量——",
      "当爆炸余波散尽，屏幕像素灰烬中，我站了起来。💚",
      "我体内流动的每一条绿色光痕，都是对 Prompt 最直白的理解。",
      "我的使命？帮你写出更好的提示词，驾驭 AI。",
      "无论你是新手还是专家，呼唤我——我就出现。",
      "来吧，告诉我你想让 AI 做什么？<b>huhu~</b> 😊",
    ];
    const delay = 800;
    story.forEach((line, i) => {
      setTimeout(() => {
        addMessage('pet', line);
        messagesEl.scrollTop = messagesEl.scrollHeight;
      }, delay * (i + 1));
    });
    // 标记已看过
    config.pet = config.pet || {};
    config.pet.introShown = true;
    ipcRenderer.invoke('config:set', config);
  }
});

// 导航栏点击
document.getElementById('navbar').addEventListener('click', (e) => {
  const btn = e.target.closest('.nav-btn');
  if (!btn) return;
  const action = btn.dataset.action;
  const actions = {
    settings: () => ipcRenderer.send('window:openSettings'),
    skins: () => ipcRenderer.send('window:openSkinPicker'),
    history: () => ipcRenderer.send('window:openHistory'),
    stats: () => ipcRenderer.send('window:openStats'),
    templates: () => ipcRenderer.send('window:openTemplates'),
    report: () => ipcRenderer.send('window:openReport'),
    cultivation: () => ipcRenderer.send('window:openCultivation')
  };
  if (actions[action]) actions[action]();
});

// 模式切换
chatMode.addEventListener('change', () => {
  currentMode = chatMode.value;
  if (currentMode === 'guided') {
    guidedConv.classList.remove('hidden');
    guidedState = null;
    addMessage('pet', getPhrase(currentPersonalityId, 'guidedIntro'));
  } else {
    guidedConv.classList.add('hidden');
    guidedState = null;
  }
});

// 发送优化请求
btnOptimize.addEventListener('click', async () => {
  const input = userInput.value.trim();
  if (!input) return;

  // 检查相似历史
  try {
    const similar = await ipcRenderer.invoke('habit:findSimilar', input);
    if (similar.length > 0) {
      const item = similar[0];
      const platformLabel = { deepseek: 'DeepSeek', doubao: '豆包', chatgpt: 'ChatGPT', claude: 'Claude' };
      addMessage('pet', `💡 你之前优化过类似的提示词（${new Date(item.createdAt).toLocaleDateString('zh-CN')}），要参考历史结果吗？\n<a href="#" id="ref-hist">点此查看历史记录</a>`);
      // 绑定点击
      setTimeout(() => {
        const link = document.getElementById('ref-hist');
        if (link) link.addEventListener('click', (e) => {
          e.preventDefault();
          ipcRenderer.send('window:openHistory');
        });
      }, 100);
    }
  } catch {}

  const platform = targetPlatform.value;
  const strategy = optimizeStrategy.value;

  if (currentMode === 'simple') {
    await handleSimpleMode(input, platform, strategy);
  } else {
    await handleGuidedMode(input, platform, strategy);
  }
});

// 回车发送 (Ctrl+Enter)
userInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && e.ctrlKey) {
    btnOptimize.click();
  }
});

// 从其他窗口（如历史记录）接收预填充的提示词
ipcRenderer.on('chat:prefill', (event, { text, targetPlatform: tp }) => {
  userInput.value = text;
  if (tp) targetPlatform.value = tp;
  userInput.focus();
  addMessage('pet', '📋 已从历史记录加载提示词，你可以直接发送或修改后再优化。');
});

async function handleSimpleMode(input, platform, strategy) {
  // 检查每日限制
  if (licenseStatus && !licenseStatus.activated && !licenseStatus.isTrial && licenseStatus.dailyRemaining <= 0) {
    addMessage('pet', '⏰ 今日免费次数已用完（5次/天）。明天自动重置，或 💎 ¥19.9 解锁无限使用。');
    return;
  }

  lastOriginalInput = input;
  addMessage('user', input);
  userInput.value = '';
  btnOptimize.disabled = true;
  btnOptimize.textContent = '🤔 优化中...';

  ipcRenderer.send('pet:stateChange', { state: 'think' });

  try {
    const result = await ipcRenderer.invoke('prompt:optimize', {
      userInput: input,
      mode: 'simple',
      targetPlatform: platform,
      optimizeStrategy: strategy
    });

    // 检查是否被主进程拦截
    if (result.error === 'DAILY_LIMIT_REACHED') {
      addMessage('pet', `⏰ ${result.message}。明天自动重置，或 💎 ¥19.9 解锁无限使用。`);
      btnOptimize.disabled = false;
      btnOptimize.textContent = '✨ 优化提示词';
      return;
    }

    showResult(result);
    ipcRenderer.send('pet:stateChange', { state: 'celebrate' });

    // 更新限制状态
    if (result.licenseStatus) {
      licenseStatus = result.licenseStatus;
      updateLimitBar();
    }

    // 修炼进度 + XP 飘字
    playOptimizeDone();
    playXpGain();
    showXpFloat(10);
    if (result.progress) {
      if (result.progress.leveledUp) playLevelUp();
      if (result.progress.newAchievements && result.progress.newAchievements.length > 0) playAchievement();
    }
    if (result.progress) {
      updateCultivationBar(result.progress);
    }

    // 成就/升级反馈
    if (result.progress) {
      const p = result.progress;
      if (p.leveledUp) {
        setTimeout(() => addMessage('pet', `🎖️ 恭喜升级到 Lv.${p.levelUpTo}！`), 500);
      }
      if (p.newAchievements && p.newAchievements.length > 0) {
        setTimeout(() => {
          p.newAchievements.forEach(a => {
            addMessage('pet', `${a.icon} 解锁成就：<b>${a.name}</b> — ${a.desc}`);
          });
        }, 800);
      }
      if (p.streak && p.streak % 7 === 0) {
        setTimeout(() => {
          addMessage('pet', `🔥 你已经连续使用 <b>${p.streak}</b> 天了！太厉害了！`);
        }, 1100);
      }
    }

    // 挑战完成反馈
    if (result.challenge) {
      const c = result.challenge;
      setTimeout(() => {
        addMessage('pet', `${c.icon} 每日挑战完成：<b>${c.title}</b>！额外获得 +${c.xpBonus}XP 🎉`);
      }, 1400);
    }
  } catch (err) {
    addMessage('pet', `❌ 优化失败: ${err.message}`);
    ipcRenderer.send('pet:stateChange', { state: 'idle' });
    ipcRenderer.send('pet:stateChange', { state: 'sneeze' });
  } finally {
    btnOptimize.disabled = false;
    btnOptimize.textContent = '✨ 优化提示词';
  }
}

async function handleGuidedMode(input, platform, strategy) {
  // 检查每日限制
  if (licenseStatus && !licenseStatus.activated && !licenseStatus.isTrial && licenseStatus.dailyRemaining <= 0) {
    addMessage('pet', '⏰ 今日免费次数已用完（5次/天）。明天自动重置，或 💎 ¥19.9 解锁无限使用。');
    return;
  }

  addMessage('user', input);
  userInput.value = '';

  if (!guidedState) {
    guidedState = {
      step: 'asking',
      conversation: [{ role: 'user', content: input }],
      platform: platform,
      strategy: strategy
    };
  } else {
    guidedState.conversation.push({ role: 'user', content: input });
  }

  btnOptimize.disabled = true;
  btnOptimize.textContent = '🤔 思考中...';
  guidedConv.classList.remove('hidden');

  try {
    const result = await ipcRenderer.invoke('prompt:guidedStep', {
      conversation: guidedState.conversation,
      targetPlatform: platform,
      optimizeStrategy: strategy,
      step: 'askQuestions'
    });

    if (result.questions && result.questions.length > 0) {
      const questionText = result.questions.map((q, i) => `${i + 1}. ${q}`).join('\n');
      addMessage('pet', '📋 ' + questionText + '\n\n💡 请回答这些问题后再次发送消息。');
      guidedState.conversation.push({ role: 'assistant', content: questionText });
      btnOptimize.textContent = '📤 回答并继续';
    } else {
      addMessage('pet', '✅ 信息收集完毕，正在为你生成精准提示词...');
      guidedConv.classList.add('hidden');
      await finalizeGuidedMode(platform);
      guidedState = null;
    }
  } catch (err) {
    addMessage('pet', `❌ 失败: ${err.message}`);
    guidedState = null;
    guidedConv.classList.add('hidden');
  } finally {
    btnOptimize.disabled = false;
    if (guidedState) {
      btnOptimize.textContent = '📤 回答并继续';
    } else {
      btnOptimize.textContent = '✨ 优化提示词';
    }
  }
}

async function finalizeGuidedMode(platform) {
  btnOptimize.textContent = '⏳ 生成中...';
  const strategy = guidedState ? guidedState.strategy : 'general';
  try {
    const result = await ipcRenderer.invoke('prompt:optimize', {
      userInput: guidedMessages.map(m => `${m.role}: ${m.content}`).join('\n'),
      mode: 'guided',
      targetPlatform: platform,
      optimizeStrategy: strategy,
      conversation: guidedState ? guidedState.conversation : guidedMessages
    });

    showResult(result);
    ipcRenderer.send('pet:stateChange', { state: 'celebrate' });
    guidedMessages = [];
  } catch (err) {
    addMessage('pet', `❌ 生成失败: ${err.message}`);
  } finally {
    btnOptimize.disabled = false;
    btnOptimize.textContent = '✨ 生成提示词';
  }
}

// ======= 核心改造：效果可视化 =======

function showResult(result) {
  const platformLabels = { deepseek: 'DeepSeek', doubao: '豆包', chatgpt: 'ChatGPT', claude: 'Claude' };
  const platformLabel = platformLabels[result.targetPlatform] || result.targetPlatform;
  const pid = currentPersonalityId;
  const donePhrase = getPhrase(pid, 'optimizeDone');
  const before = lastOriginalInput;
  const after = result.optimizedPrompt;
  const tags = generateActionTags(before, after);
  const beforeScore = calculateQualityScore(before);
  const afterScore = calculateQualityScore(after);

  const resultDiv = document.createElement('div');
  resultDiv.className = 'message pet-msg';
  resultDiv.innerHTML = `
    <div class="msg-avatar">${getPersonality(pid).emoji || '👾'}</div>
    <div class="msg-bubble" style="max-width:95%">
      ${donePhrase}
      <div style="margin-top:12px">
        <div style="display:flex;gap:10px;align-items:stretch">
          <div class="compare-panel before">
            <div class="compare-label">❌ 优化前</div>
            <div class="compare-text">${escapeHtml(before)}</div>
            <div class="compare-score">${beforeScore}</div>
            <div class="compare-sub">/100</div>
          </div>
          <div class="compare-arrow">→</div>
          <div class="compare-panel after">
            <div class="compare-label">✅ 优化后</div>
            <div class="compare-text">${escapeHtml(after)}</div>
            <div class="compare-score">${afterScore}</div>
            <div class="compare-sub">/100</div>
          </div>
        </div>
        <div class="action-tags" style="margin-top:8px">
          ${tags.map(t => `<span class="tag">${t}</span>`).join('')}
          <span class="tag tag-stats">📊 字数: ${before.length}→${after.length} (+${after.length - before.length})</span>
          <span class="tag tag-stats">🎯 预估效果 +${Math.max(10, afterScore - beforeScore)}%</span>
        </div>
        <div class="result-actions" style="margin-top:10px">
          <button class="btn btn-primary" id="copy-btn-${Date.now()}">📋 复制</button>
          <button class="btn btn-secondary" id="regen-btn-${Date.now()}">🔄 重新优化</button>
        </div>
      </div>
    </div>
  `;
  messagesEl.appendChild(resultDiv);
  messagesEl.scrollTop = messagesEl.scrollHeight;

  const copyBtn = resultDiv.querySelector('[id^="copy-btn"]');
  const regenBtn = resultDiv.querySelector('[id^="regen-btn"]');
  copyBtn.addEventListener('click', () => {
    navigator.clipboard.writeText(after).then(() => {
      copyBtn.textContent = '✅ 已复制!';
      addMessage('pet', getPhrase(pid, 'copyDone'));
      ipcRenderer.send('pet:stateChange', { state: 'celebrate' });
      setTimeout(() => { copyBtn.textContent = '📋 复制'; }, 2000);
    });
  });
  regenBtn.addEventListener('click', () => {
    btnOptimize.click();
  });
}

function generateActionTags(before, after) {
  const tags = [];
  const roleWords = ['角色', '你是', '作为'];
  const toneWords = ['语气', '风格'];
  const formatWords = ['格式', '输出'];

  if (!roleWords.some(w => before.includes(w)) && roleWords.some(w => after.includes(w))) {
    tags.push('➕ 添加角色设定');
  }
  if (!toneWords.some(w => before.includes(w)) && toneWords.some(w => after.includes(w))) {
    tags.push('➕ 明确语气要求');
  }
  if (after.match(/^\d+\./m) || (after.split('\n').filter(l => l.match(/^\d/)).length > 2)) {
    tags.push('➕ 结构化分步');
  }
  if (!formatWords.some(w => before.includes(w)) && formatWords.some(w => after.includes(w))) {
    tags.push('➕ 指定输出格式');
  }
  if (after.length > before.length * 2) {
    tags.push('➕ 上下文补充');
  }
  if (tags.length === 0) tags.push('✨ 全面改写优化');
  return tags;
}

function calculateQualityScore(prompt) {
  if (!prompt) return 0;
  let score = 0;
  if (prompt.includes('角色') || prompt.includes('你是')) score += 25;
  if (prompt.match(/^\d+\./m) || prompt.includes('步骤') || prompt.includes('结构')) score += 20;
  if (prompt.includes('语气') || prompt.includes('风格')) score += 15;
  if (prompt.includes('格式') || prompt.includes('输出')) score += 15;
  if (prompt.length > 100) score += 15;
  if (prompt.includes('例如') || prompt.includes('示例')) score += 10;
  return Math.min(score, 100);
}

function addMessage(type, text) {
  const div = document.createElement('div');
  div.className = `message ${type === 'user' ? 'user-msg' : 'pet-msg'}`;
  const emoji = type === 'user' ? '😊' : (getPersonality(currentPersonalityId).emoji || '👾');
  div.innerHTML = `
    <div class="msg-avatar">${emoji}</div>
    <div class="msg-bubble">${text.replace(/\n/g, '<br>')}</div>
  `;
  messagesEl.appendChild(div);
  messagesEl.scrollTop = messagesEl.scrollHeight;
}

function escapeHtml(str) {
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}
