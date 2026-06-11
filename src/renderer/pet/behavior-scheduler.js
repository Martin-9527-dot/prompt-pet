// src/renderer/pet/behavior-scheduler.js
const { ipcRenderer } = require('electron');
const { getPhrase } = require('./personalities.js');

class BehaviorScheduler {
  constructor() {
    this.bubbleTimer = null;
    this.isQuiet = false;
    this.templates = [];
    this.shownTemplates = new Set();
    this.personalityId = 'warm';
  }

  async start() {
    const config = await ipcRenderer.invoke('config:get');
    this.personalityId = config.pet?.personality || 'warm';
    if (config.behavior && config.behavior.bubbleEnabled) {
      this.loadTemplates();
      this.scheduleBubble(config.behavior.bubbleInterval || 20);
    }
    // 养成衰减：每5分钟心情-1，饥饿-2，精力-1
    this.decayTimer = setInterval(async () => {
      try {
        const cfg = await ipcRenderer.invoke('config:get');
        cfg.pet = cfg.pet || {};
        cfg.pet.mood = Math.max(10, (cfg.pet.mood || 80) - 1);
        cfg.pet.hunger = Math.max(10, (cfg.pet.hunger || 80) - 2);
        cfg.pet.energy = Math.max(10, (cfg.pet.energy || 80) - 1);
        await ipcRenderer.invoke('config:set', cfg);
      } catch {}
    }, 5 * 60 * 1000);

    // AI 吐槽：每15-30分钟一次
    this.chatterTimer = setInterval(async () => {
      try {
        const { getPhrase } = require('./personalities.js');
        const pid = this.personalityId || 'warm';
        const cfg = await ipcRenderer.invoke('config:get');
        if (cfg.pet && (cfg.pet.mood || 80) < 40) {
          // 心情不好时的吐槽
          const complaints = [
            '好饿...主人什么时候喂我 🍽️',
            '心情不太好...需要抱抱 😢',
            '累坏了...让我休息一下吧 💤',
          ];
          const msg = complaints[Math.floor(Math.random() * complaints.length)];
          const bubble = document.getElementById('bubble');
          if (bubble) { bubble.textContent = msg; bubble.classList.remove('hidden'); setTimeout(() => bubble.classList.add('hidden'), 4000); }
        }
      } catch {}
    }, 15 * 60 * 1000 + Math.random() * 15 * 60 * 1000);

    // 首次使用快捷键提示（只显示一次）
    if (!config.behavior?.shortcutHintShown) {
      const shortcut = config.behavior?.shortcut || 'Ctrl+Alt+P';
      setTimeout(() => {
        const bubble = document.getElementById('bubble');
        if (bubble) {
          bubble.textContent = `💡 试试按 ${shortcut}，任何界面都能快速唤出我！`;
          bubble.classList.remove('hidden');
          setTimeout(() => bubble.classList.add('hidden'), 6000);
        }
      }, 120000); // 2分钟后才提示，不打扰首次体验
      config.behavior = config.behavior || {};
      config.behavior.shortcutHintShown = true;
      ipcRenderer.invoke('config:set', config);
    }
  }

  async loadTemplates() {
    try {
      this.templates = await ipcRenderer.invoke('templates:list');
    } catch {
      this.templates = this.getDefaultTemplates();
    }
  }

  getDefaultTemplates() {
    return [
      { category: '职场办公', text: '帮我写一份项目周报，包含本周进度、风险和下周计划' },
      { category: '职场办公', text: '帮我润色这封邮件，让它更专业但不失亲切' },
      { category: '内容创作', text: '帮我写一篇小红书种草文案，产品是XX' },
      { category: '内容创作', text: '帮我把这篇文章改写成公众号风格' },
      { category: '编程开发', text: '帮我 Review 这段代码，找出潜在问题' },
      { category: '编程开发', text: '帮我写一个 SQL 查询，统计上个月的销售数据' },
      { category: '学习成长', text: '帮我总结这篇文章的核心观点' },
      { category: '学习成长', text: '帮我制定一个 30 天的学习计划' },
    ];
  }

  scheduleBubble(intervalMinutes) {
    this.clearBubble();
    const ms = intervalMinutes * 60 * 1000;
    const jitter = Math.random() * ms * 0.5;

    this.bubbleTimer = setTimeout(() => {
      this.showBubble();
      this.scheduleBubble(intervalMinutes);
    }, ms + jitter);
  }

  showBubble() {
    if (this.isQuiet) return;

    // 优先展示智能习惯建议
    this.showSmartBubble().then(shown => {
      if (shown) return;
      // 退回：展示模板推荐
      if (this.templates.length === 0) return;
      const available = this.templates.filter(t => !this.shownTemplates.has(t.text));
      if (available.length === 0) { this.shownTemplates.clear(); return; }
      const template = available[Math.floor(Math.random() * available.length)];
      this.shownTemplates.add(template.text);
      const bubble = document.getElementById('bubble');
      if (bubble) {
        const prefix = getPhrase(this.personalityId, 'bubbleTip');
        bubble.textContent = `${prefix} "${template.text}"`;
        bubble.classList.remove('hidden');
        setTimeout(() => bubble.classList.add('hidden'), 5000);
      }
    });
  }

  async showSmartBubble() {
    try {
      const habits = await ipcRenderer.invoke('habit:get');
      if (!habits || !habits.suggestion || !habits.suggestion.text) return false;

      // 只在没有模板展示过时优先展示习惯建议（每3次展示1次习惯提示）
      if (this.shownTemplates.size % 3 !== 0) return false;

      const bubble = document.getElementById('bubble');
      if (bubble) {
        bubble.textContent = habits.suggestion.text;
        bubble.classList.remove('hidden');
        setTimeout(() => bubble.classList.add('hidden'), 4000);
      }
      return true;
    } catch {
      return false;
    }
  }

  onWakeUp() {
    const bubble = document.getElementById('bubble');
    if (bubble) {
      bubble.textContent = getPhrase(this.personalityId, 'welcomeBack');
      bubble.classList.remove('hidden');
      setTimeout(() => bubble.classList.add('hidden'), 3000);
    }
  }

  setQuiet(quiet) {
    this.isQuiet = quiet;
    if (quiet) this.clearBubble();
  }

  clearBubble() {
    if (this.bubbleTimer) {
      clearTimeout(this.bubbleTimer);
      this.bubbleTimer = null;
    }
  }

  destroy() {
    this.clearBubble();
    if (this.decayTimer) clearInterval(this.decayTimer);
    if (this.chatterTimer) clearInterval(this.chatterTimer);
  }
}

module.exports = { BehaviorScheduler };
