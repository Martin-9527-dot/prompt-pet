# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## 项目概述

提示词宠物 — 一个 Electron 桌面宠物应用，兼 AI 提示词优化助手。宠物常驻桌面，点击打开对话窗口，用大白话描述需求，AI 会将其优化为高质量提示词，针对 DeepSeek / 豆包 / ChatGPT / Claude 等平台。

## 常用命令

```bash
# 开发运行（完整 Electron 应用）
npm start

# 浏览器开发模式（脱离 Electron，仅前端 UI，API 已 Mock）
npm run dev
# 然后访问 http://localhost:3000

# 运行所有测试
npm test

# 打包（目录输出）
npm run pack

# 打包分发（NSIS 安装包）
npm run dist
```

## 技术栈

- **运行时**: Electron 32，纯 JavaScript，无 TypeScript，无构建工具（无 Webpack/Vite）
- **API 调用**: Node.js 原生 `https` 模块直连 DeepSeek / Claude API，无第三方 HTTP 库
- **存储**: JSON 文件读写，存放在 `app.getPath('userData')/prompt-pet/` 目录
- **测试**: Node.js 原生 test runner (`node --test`)
- **打包**: electron-builder，Windows NSIS 安装包

## 架构

```
src/
├── main/                     # Electron 主进程
│   ├── index.js              # 入口：单实例锁、生命周期
│   ├── window-manager.js     # 4 个 BrowserWindow 的创建与管理
│   ├── ipc-handlers.js       # 所有 IPC 通信处理（config/history/prompt/api/templates）
│   ├── storage.js            # JSON 文件读写 + 默认值
│   ├── api-client.js         # DeepSeek/Claude API 调用（含代理支持）
│   ├── templates.js          # 分类提示词模板
│   └── tray.js               # 系统托盘菜单
├── renderer/                 # 渲染进程（4 个独立窗口，各自 HTML/CSS/JS）
│   ├── pet/                  # 桌面宠物窗口（透明、置顶、无边框）
│   │   ├── index.html        # Canvas 画布 + 气泡 DOM
│   │   ├── sprite-engine.js  # 像素精灵渲染引擎（7 种皮肤，纯 Canvas 2D 逐像素绘制）
│   │   ├── state-machine.js  # 状态机：idle/walk/think/sleep/celebrate 切换
│   │   └── behavior-scheduler.js  # 定时气泡推荐提示词模板
│   ├── chat/                 # 对话窗口（简单模式/引导模式）
│   ├── settings/             # 设置窗口（API 配置、宠物、行为、数据管理等 Tab）
│   └── history/              # 历史记录窗口（搜索、查看详情、收藏、删除）
scripts/
└── dev-server.js             # 浏览器开发服务器，Mock 全部 Electron API
tests/                        # Node.js 原生测试
```

### 核心设计

**窗口管理的 4 个窗口**：`window-manager.js` 维护单例窗口引用（`petWindow`, `chatWindow`, `settingsWindow`, `historyWindow`），重复打开同一窗口时聚焦已有实例而非创建新的。宠物窗口特殊处理：`transparent: true`, `alwaysOnTop: true`, `frame: false`, `skipTaskbar: true`。

**所有窗口 `contextIsolation: false`**：渲染进程可直接 `require('electron')` 使用 `ipcRenderer`，无需 preload 脚本。但打开外部页面会有安全风险——目前仅加载本地 HTML 文件。

**主进程 ↔ 渲染进程通信**：通过 Electron IPC。渲染进程用 `ipcRenderer.invoke('channel', ...args)` 发起请求，主进程在 `ipc-handlers.js` 中用 `ipcMain.handle('channel', ...)` 处理并返回。主进程主动推消息用 `win.webContents.send('channel', data)`，渲染进程用 `ipcRenderer.on('channel', callback)` 监听。

**IPC 通道清单**：
| 通道 | 方向 | 用途 |
|------|------|------|
| `config:get` / `config:set` | Renderer→Main | 配置读写 |
| `config:updated` | Main→Renderer | 配置变更通知 |
| `history:list` / `history:add` / `history:delete` / `history:clear` / `history:toggleFavorite` | Renderer→Main | 历史记录 CRUD |
| `prompt:optimize` | Renderer→Main | 调用 AI 优化提示词 |
| `prompt:guidedStep` | Renderer→Main | 引导模式的 AI 提问环节 |
| `api:test` | Renderer→Main | 测试 API 连接 |
| `templates:list` | Renderer→Main | 获取提示词模板列表 |
| `window:openChat` / `window:openSettings` / `window:openHistory` / `window:minimizeChat` | Renderer→Main | 窗口操作 |
| `window:movePet` | Renderer→Main | 拖拽移动宠物窗口 |
| `pet:stateChange` | 双向 | 宠物状态变化通知 |
| `system:wakeUp` | Main→Renderer | 系统休眠唤醒通知 |
| `dialog:saveFile` | Renderer→Main | 保存文件对话框 |

**精灵引擎的像素绘制模式**：每种宠物皮肤在 `sprite-engine.js` 中有一个独立的绘制函数（如 `drawGhostPixels`, `drawCatPixels`），生成 48×48 的像素颜色数组，再由统一的 `drawFrame` 函数渲染到 Canvas。状态影响面部特征（眼睛开/闭、嘴巴形状、思考气泡/ZZZ），帧索引驱动动画（弹跳、翅膀扇动、波浪边）。

**存储的默认值机制**：`storage.js` 中 `DEFAULTS` 对象定义了每种 JSON 文件的默认值。读取时如果文件不存在或损坏，返回默认值而非报错。

**API 调用的两种引擎**：`api-client.js` 中 `callAI()` 根据 `config.api.engine` 分发到 `callDeepSeek()` 或 `callClaude()`。Claude 支持 HTTP 代理（通过 `claudeProxy` 配置），使用 HTTP CONNECT 隧道方式。返回格式差异在 `callAI` 中统一：DeepSeek 取 `choices[0].message.content`，Claude 取 `content[0].text`。

**两种优化模式**：
- **简单模式**：用户输入 → 一次性调用 AI → 返回优化后的提示词
- **引导模式**：用户输入 → AI 反问 2-4 个问题 → 用户回答 → 可能再问 → 信息足够后生成最终提示词

## 文件注意事项

- 所有渲染进程代码通过 `<script src="./xxx.js"></script>` 直接加载，没有模块打包。`require()` 可用的模块是 Electron/Node.js 内置模块（`electron`、`fs`、`path` 等）以及 `src/renderer/pet/` 下的本地 JS 文件。
- 测试文件 `tests/*.test.js` 独立于 Electron，可直接用 `node --test tests/` 运行。但测试 `api-client.test.js` 只验证参数校验层，不发起真实网络请求。
- `dev-server.js` 注入的 `BROWSER_SHIM` Mock 了完整的 Electron IPC，新增 IPC 通道时需要同步更新 Shim 中的 mock 数据。
