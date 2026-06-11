// src/main/logger.js — 持久化错误日志
const fs = require('fs');
const path = require('path');
const { app } = require('electron');

const LOG_DIR = path.join(app.getPath('userData'), 'prompt-pet', 'logs');
const MAX_LOGS = 50;

function ensureLogDir() {
  if (!fs.existsSync(LOG_DIR)) fs.mkdirSync(LOG_DIR, { recursive: true });
}

function logError(source, err) {
  ensureLogDir();
  const ts = new Date().toISOString();
  const msg = err instanceof Error ? (err.stack || err.message) : String(err);
  const line = `[${ts}] [${source}] ${msg}\n`;

  const logFile = path.join(LOG_DIR, 'error.log');
  fs.appendFileSync(logFile, line);

  // 保留最近50条
  try {
    const content = fs.readFileSync(logFile, 'utf-8');
    const lines = content.split('\n').filter(l => l.trim());
    if (lines.length > MAX_LOGS) {
      fs.writeFileSync(logFile, lines.slice(-MAX_LOGS).join('\n') + '\n');
    }
  } catch {}
}

function getRecentLogs(count = 20) {
  ensureLogDir();
  const logFile = path.join(LOG_DIR, 'error.log');
  try {
    const content = fs.readFileSync(logFile, 'utf-8');
    return content.split('\n').filter(l => l.trim()).slice(-count);
  } catch {
    return [];
  }
}

module.exports = { logError, getRecentLogs };
