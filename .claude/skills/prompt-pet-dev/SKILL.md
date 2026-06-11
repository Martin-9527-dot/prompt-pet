---
name: prompt-pet-dev
description: Use this skill when working on the prompt-pet Electron desktop pet app. Handles the known Electron `require('electron')` bug (only affects dev mode, NOT packaged exe), packaging with electron-builder, file-lock workarounds, and binary download failures. Trigger when asked to build, package, fix Electron issues, or update this project.
---

# Prompt Pet 开发打包流程

## 核心原则

**Electron 的 `require('electron')` 返回路径字符串而非 API 对象的 bug 只影响开发模式（`npm start` / `electron .`），不影响打包后的 exe。** 不要在开发模式上浪费时间——直接打包验证。

## 打包并验证

```bash
cd <project-root>
npx electron-builder --dir
```

打包产物在 `dist/win-unpacked/提示词宠物.exe`，可直接运行验证。

如果提示 `dist/` 目录有文件被占用（`Access is denied`），换一个新输出目录：

```bash
rm -rf dist-fresh
npx electron-builder --dir --config.directories.output="dist-fresh"
```

## Electron 二进制下载失败

npm 的 `electron` 包通过 `postinstall` 脚本下载二进制（~100MB），国内网络可能中断。

**跳过下载 + 手动从缓存解压：**

```bash
# 1. 跳过二进制下载，只安装 npm 包（JS 文件）
ELECTRON_SKIP_BINARY_DOWNLOAD=1 npm install electron@<version> --registry=https://registry.npmmirror.com

# 2. 从 @electron/get 缓存中找到已下载的 zip
node -e "const p=require('path');const o=require('os');const f=require('fs');
const c=p.join(o.homedir(),'AppData/Local/electron/Cache');
f.readdirSync(c).filter(x=>x.endsWith('.zip')).forEach(x=>console.log(x))"

# 3. 解压到 dist 目录
mkdir -p node_modules/electron/dist
unzip -o "<cache-path>/electron-v<version>-win32-x64.zip" -d node_modules/electron/dist

# 4. 创建 path.txt（electron npm 包通过它定位二进制）
printf "electron.exe" > node_modules/electron/path.txt
```

如果缓存里没有需要的版本，用 `@electron/get` 下载（支持镜像）：

```bash
node -e "
const { downloadArtifact } = require('@electron/get');
downloadArtifact({
  version: '<version>',
  platform: 'win32', arch: 'x64',
  artifactName: 'electron',
  mirrorOptions: { mirror: 'https://npmmirror.com/mirrors/electron/' }
}).then(p => console.log('OK:', p)).catch(e => console.error('FAIL:', e.message))
"
```

## 项目文件结构

```
prompt-pet/
├── src/
│   ├── main/           # Electron 主进程
│   │   ├── index.js    # 入口、单实例锁、生命周期
│   │   ├── window-manager.js  # 4 个 BrowserWindow
│   │   ├── ipc-handlers.js    # IPC 通道
│   │   ├── storage.js         # JSON 文件存储
│   │   ├── api-client.js      # DeepSeek/Claude API
│   │   ├── templates.js       # 100 条模板数据
│   │   └── tray.js            # 系统托盘
│   └── renderer/       # 渲染进程（5 个窗口）
│       ├── pet/        # 桌面宠物（透明置顶无边框）
│       ├── chat/       # 对话窗口
│       ├── settings/   # 设置窗口
│       ├── history/    # 历史记录窗口
│       └── templates/  # 模板包窗口（新增）
├── tests/              # Node.js 原生测试
├── assets/             # 图标
└── package.json        # electron-builder 配置在 "build" 字段
```

## 打包配置

`package.json` 的 `build.files` 使用 `["src/**/*", "assets/**/*"]`，所有源码自动打入 `app.asar`。新增渲染窗口只需在 `src/renderer/` 下创建目录即可，无需修改打包配置。
