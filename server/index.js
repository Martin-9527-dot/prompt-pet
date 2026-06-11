// server/index.js — 提示词宠物社区模板服务
const express = require('express');
const cors = require('cors');
const Database = require('better-sqlite3');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3456;
const DB_PATH = path.join(__dirname, 'community.db');

app.use(cors());
app.use(express.json({ limit: '1mb' }));

let db;
try {
  db = new Database(DB_PATH);
  db.pragma('journal_mode = WAL');
} catch (e) {
  console.error('Database error. Run: node init-db.js first');
  process.exit(1);
}

// ========== API Routes ==========

// 获取模板列表
app.get('/api/templates', (req, res) => {
  const { sort = 'hot', category, search, limit = 50, offset = 0 } = req.query;
  let sql = 'SELECT * FROM templates WHERE 1=1';
  const params = [];

  if (category && category !== '全部') {
    sql += ' AND category = ?';
    params.push(category);
  }
  if (search) {
    sql += ' AND (title LIKE ? OR text LIKE ? OR tags LIKE ?)';
    const q = `%${search}%`;
    params.push(q, q, q);
  }

  if (sort === 'new') sql += ' ORDER BY created_at DESC';
  else if (sort === 'stars') sql += ' ORDER BY stars DESC';
  else sql += ' ORDER BY uses DESC'; // hot

  sql += ' LIMIT ? OFFSET ?';
  params.push(parseInt(limit), parseInt(offset));

  const templates = db.prepare(sql).all(...params);
  const total = db.prepare('SELECT COUNT(*) as c FROM templates').get().c;

  res.json({ templates, total, page: Math.floor(offset / limit) + 1 });
});

// 获取单个模板
app.get('/api/templates/:id', (req, res) => {
  const t = db.prepare('SELECT * FROM templates WHERE id = ?').get(req.params.id);
  if (!t) return res.status(404).json({ error: 'Not found' });
  res.json(t);
});

// 提交模板
app.post('/api/templates', (req, res) => {
  const { title, category, text, tags, author, author_id } = req.body;
  if (!title || !category || !text) {
    return res.status(400).json({ error: 'title, category, text are required' });
  }
  const result = db.prepare(
    'INSERT INTO templates (title, category, text, tags, author, author_id) VALUES (?, ?, ?, ?, ?, ?)'
  ).run(title, category, text, tags || '', author || '匿名用户', author_id || '');
  res.json({ ok: true, id: result.lastInsertRowid });
});

// 使用计数 +1
app.post('/api/templates/:id/use', (req, res) => {
  db.prepare('UPDATE templates SET uses = uses + 1 WHERE id = ?').run(req.params.id);
  res.json({ ok: true });
});

// 收藏 +1
app.post('/api/templates/:id/star', (req, res) => {
  db.prepare('UPDATE templates SET stars = stars + 1 WHERE id = ?').run(req.params.id);
  res.json({ ok: true });
});

// 获取分类列表
app.get('/api/categories', (req, res) => {
  const cats = db.prepare('SELECT DISTINCT category, COUNT(*) as count FROM templates GROUP BY category ORDER BY count DESC').all();
  res.json(cats);
});

// 健康检查
app.get('/api/health', (req, res) => res.json({ ok: true, time: new Date().toISOString() }));

app.listen(PORT, () => {
  console.log(`🐱 提示词宠物社区服务运行在 http://localhost:${PORT}`);
  console.log(`   API: http://localhost:${PORT}/api/templates`);
});
