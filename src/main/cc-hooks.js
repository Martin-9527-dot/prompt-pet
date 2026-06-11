// src/main/cc-hooks.js — Claude Code Hooks 集成
// 启动本地 HTTP server 接收 CC hook 事件

const http = require('http');

let server = null;
let petCallback = null;

const CC_PORT = 18921;

const EVENT_MAP = {
  'UserPromptSubmit': { state: 'think', bubble: '收到问题...思考中' },
  'PostToolUse': { state: 'running', bubble: '执行代码中...' },
  'PreToolUse': { state: 'running', bubble: '准备操作...' },
  'PostToolUse (Bash)': { state: 'running', bubble: '🏃 运行命令...' },
  'PostToolUse (Edit)': { state: 'think', bubble: '✏️ 编辑代码...' },
  'PostToolUse (Write)': { state: 'running', bubble: '📝 写入文件...' },
  'PermissionRequest': { state: 'waving', bubble: '⏳ 等待授权...' },
  'PostCompact': { state: 'sleep', bubble: '上下文压缩...' },
  'SessionEnd': { state: 'celebrate', bubble: '🎉 任务完成！' },
  'Notification': { state: 'waving', bubble: '📬 有通知...' },
};

function startCcHookServer(petWindowGetter) {
  if (server) return;

  server = http.createServer((req, res) => {
    if (req.method === 'POST' && req.url === '/event') {
      let body = '';
      req.on('data', chunk => body += chunk);
      req.on('end', () => {
        try {
          const data = JSON.parse(body);
          const eventType = data.event || data.type || '';
          const match = EVENT_MAP[eventType];
          if (match && petWindowGetter) {
            const petWin = petWindowGetter();
            if (petWin && !petWin.isDestroyed()) {
              petWin.webContents.send('cc-event', {
                state: match.state,
                bubble: match.bubble,
                event: eventType
              });
            }
          }
        } catch {}
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ ok: true }));
      });
    } else if (req.method === 'GET' && req.url === '/health') {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: true, port: CC_PORT }));
    } else {
      res.writeHead(404);
      res.end('Not found');
    }
  });

  server.listen(CC_PORT, '127.0.0.1', () => {
    console.log('[CC Hooks] Server listening on 127.0.0.1:' + CC_PORT);
  });
}

function stopCcHookServer() {
  if (server) {
    server.close();
    server = null;
  }
}

function getCcHookScript() {
  // 返回 notify.sh 脚本内容，用户可手动安装
  return `#!/bin/bash
# Claude Code Hook — 通知 prompt-pet
# 安装到: ~/.claude/hooks/notify.sh
# chmod +x ~/.claude/hooks/notify.sh

EVENT_TYPE="$1"
curl -s -X POST http://127.0.0.1:${CC_PORT}/event \\
  -H "Content-Type: application/json" \\
  -d "{\\"event\\":\\"$EVENT_TYPE\\",\\"timestamp\\":\\"$(date -Iseconds)\\"}" &
`;
}

module.exports = { startCcHookServer, stopCcHookServer, getCcHookScript, CC_PORT };
