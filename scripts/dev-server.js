// scripts/dev-server.js
// 脱离 Electron 的前端开发服务器
// 用法: node scripts/dev-server.js
const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = 3000;
const RENDERER_DIR = path.join(__dirname, '..', 'src', 'renderer');

// 浏览器端 Electron API Mock
const BROWSER_SHIM = `
<script>
// 自动注入: 浏览器开发模式下模拟 Electron API
if (typeof require === 'undefined') {
  window.require = function(module) {
    if (module === 'electron') {
      const ipcRenderer = {
        invoke: async function(channel, ...args) {
          console.log('[Mock IPC] invoke:', channel, args);
          const mocks = {
            'config:get': { api: { engine: 'deepseek', deepseekKey: '', model: 'deepseek-chat' }, pet: { skin: 'ghost', scale: 2 }, platform: { defaultTarget: 'deepseek' }, behavior: { bubbleEnabled: true } },
            'config:set': true,
            'history:list': [],
            'history:add': true,
            'history:delete': true,
            'history:clear': true,
            'templates:list': [{ category: '职场办公', text: '帮我写一份项目周报' },{ category: '内容创作', text: '帮我写一篇小红书种草文案' },{ category: '编程开发', text: '帮我 Review 这段代码' }],
            'prompt:optimize': { optimizedPrompt: '(Mock) 这是优化后的提示词预览', targetPlatform: 'deepseek' },
            'api:test': { ok: true }
          };
          return mocks[channel] || null;
        },
        on: function(channel, callback) { console.log('[Mock IPC] on:', channel); },
        send: function(channel, ...args) { console.log('[Mock IPC] send:', channel, args); }
      };
      // 同时暴露为全局变量（兼容直接使用 ipcRenderer 的代码）
      window.ipcRenderer = ipcRenderer;
      return { ipcRenderer };
    }
  };
  console.log('🔧 浏览器开发模式 - Electron API 已 Mock');
}
</script>
`;

// 页面路由: / -> pet, /chat, /settings, /history
const ROUTE_MAP = {
  '/': 'pet/index.html',
  '/chat': 'chat/index.html',
  '/settings': 'settings/index.html',
  '/history': 'history/index.html',
};

const CONTENT_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
};

const server = http.createServer((req, res) => {
  const url = new URL(req.url, `http://localhost:${PORT}`);
  const routeFile = ROUTE_MAP[url.pathname];

  if (!routeFile) {
    // 静态文件
    serveStatic(url.pathname, res);
    return;
  }

  const filePath = path.join(RENDERER_DIR, routeFile);
  if (!fs.existsSync(filePath)) {
    res.writeHead(404);
    res.end('Not found');
    return;
  }

  let content = fs.readFileSync(filePath, 'utf-8');
  const ext = path.extname(filePath);

  // HTML 文件注入 shim
  if (ext === '.html' && url.pathname in ROUTE_MAP) {
    content = content.replace('<head>', '<head>\n' + BROWSER_SHIM);
  }

  res.writeHead(200, { 'Content-Type': CONTENT_TYPES[ext] || 'text/plain' });
  res.end(content);
});

function serveStatic(urlPath, res) {
  // 安全检查: 防止目录遍历
  const safePath = path.normalize(urlPath).replace(/^[/\\]+/, '');
  const filePath = path.join(RENDERER_DIR, safePath);

  if (!filePath.startsWith(RENDERER_DIR)) {
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }

  if (!fs.existsSync(filePath)) {
    res.writeHead(404);
    res.end('Not found');
    return;
  }

  const ext = path.extname(filePath);
  const content = fs.readFileSync(filePath);
  res.writeHead(200, { 'Content-Type': CONTENT_TYPES[ext] || 'application/octet-stream' });
  res.end(content);
}

server.listen(PORT, () => {
  console.log('');
  console.log('  🐱 Prompt Pet — 前端开发服务器');
  console.log(`  📍 http://localhost:${PORT}       宠物窗口`);
  console.log(`  📍 http://localhost:${PORT}/chat   聊天窗口`);
  console.log(`  📍 http://localhost:${PORT}/settings 设置页面`);
  console.log(`  📍 http://localhost:${PORT}/history  历史记录`);
  console.log('');
  console.log('  所有 Electron API 已 Mock，可在浏览器中调试 UI');
  console.log('  按 Ctrl+C 停止');
  console.log('');
});
