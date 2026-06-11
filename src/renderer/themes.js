// src/renderer/themes.js — 全局主题引擎

const THEMES = {
  purple: {
    name: '暗夜紫',
    icon: '🌙',
    vars: {
      '--bg': '#1e1e2e',
      '--surface': '#313244',
      '--text': '#cdd6f4',
      '--accent': '#cba6f7',
      '--border': '#45475a',
      '--danger': '#f38ba8',
      '--success': '#a6e3a1',
      '--warning': '#f9e2af',
      '--info': '#89b4fa',
      '--overlay': '#11111b',
    }
  },
  mint: {
    name: '薄荷绿',
    icon: '🌿',
    vars: {
      '--bg': '#1a2822',
      '--surface': '#2a3a32',
      '--text': '#d4e8dc',
      '--accent': '#94e2d5',
      '--border': '#3a5048',
      '--danger': '#f38ba8',
      '--success': '#a6e3a1',
      '--warning': '#f9e2af',
      '--info': '#89dceb',
      '--overlay': '#0d1815',
    }
  },
  gold: {
    name: '暖橙金',
    icon: '🌟',
    vars: {
      '--bg': '#2a1e14',
      '--surface': '#3a2e24',
      '--text': '#f4e4d4',
      '--accent': '#fab387',
      '--border': '#4a3e34',
      '--danger': '#f38ba8',
      '--success': '#a6e3a1',
      '--warning': '#f9e2af',
      '--info': '#89b4fa',
      '--overlay': '#14100a',
    }
  }
};

function applyTheme(themeId) {
  const theme = THEMES[themeId] || THEMES.purple;
  const root = document.documentElement;
  Object.entries(theme.vars).forEach(([key, value]) => {
    root.style.setProperty(key, value);
  });
  // 存储当前主题
  root.setAttribute('data-theme', themeId);
}

function getThemeList() {
  return Object.entries(THEMES).map(([id, t]) => ({ id, name: t.name, icon: t.icon }));
}

module.exports = { THEMES, applyTheme, getThemeList };
