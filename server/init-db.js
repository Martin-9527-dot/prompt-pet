// server/init-db.js
const Database = require('better-sqlite3');
const path = require('path');

const DB_PATH = path.join(__dirname, 'community.db');

function initDB() {
  const db = new Database(DB_PATH);
  db.pragma('journal_mode = WAL');

  db.exec(`
    CREATE TABLE IF NOT EXISTS templates (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      category TEXT NOT NULL,
      text TEXT NOT NULL,
      tags TEXT DEFAULT '',
      author TEXT DEFAULT '匿名用户',
      author_id TEXT DEFAULT '',
      uses INTEGER DEFAULT 0,
      stars INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE INDEX IF NOT EXISTS idx_templates_category ON templates(category);
    CREATE INDEX IF NOT EXISTS idx_templates_uses ON templates(uses DESC);
    CREATE INDEX IF NOT EXISTS idx_templates_stars ON templates(stars DESC);
    CREATE INDEX IF NOT EXISTS idx_templates_created ON templates(created_at DESC);
  `);

  console.log('Database initialized at', DB_PATH);

  // 插入种子数据（如果表为空）
  const count = db.prepare('SELECT COUNT(*) as c FROM templates').get();
  if (count.c === 0) {
    const insert = db.prepare(
      'INSERT INTO templates (title, category, text, tags, author, uses, stars) VALUES (?, ?, ?, ?, ?, ?, ?)'
    );
    const seeds = [
      ['AI 周报生成器', '职场办公', '帮我写一份项目周报，包含本周完成的工作内容、当前进度百分比、遇到的风险和阻碍、下周工作计划。语气专业简洁，适合发送给部门经理。', '周报,项目管理,汇报', '提示词宠物官方', 1523, 89],
      ['小红书爆款文案', '内容创作', '帮我写一篇小红书种草文案。产品：[产品名]，核心卖点：[卖点]。风格要求：用"姐妹们"开头、多使用emoji、分点列出使用感受、包含before/after对比、结尾有行动号召、加上相关话题标签。', '小红书,种草,社交媒体', '运营小王', 2341, 156],
      ['代码 Review 助手', '编程开发', '请帮我 Review 以下代码。重点检查：安全漏洞、性能问题、错误处理缺失、代码风格不一致。对每个问题给出严重等级和改进建议。代码：[粘贴代码]', 'Code Review,代码质量,安全', '开发者老张', 876, 67],
      ['知识总结模板', '学习成长', '帮我总结以下文章的核心观点。要求：3-5个要点、每个要点用一句话概括、附带原文关键引用、结尾给出个人行动建议。文章：[粘贴内容]', '总结,知识,学习', '学习达人', 654, 42],
      ['邮件润色专家', '职场办公', '请帮我润色以下邮件，让它更专业但保持亲切自然的语气。修正语法错误、优化句式结构、让逻辑更清晰。保留原文的核心信息和意图。', '邮件,润色,商务写作', '职场Lisa', 1987, 112],
      ['短视频脚本生成', '内容创作', '帮我写一个15秒短视频脚本。平台：抖音/TikTok。主题：[主题]。格式：时间轴（0-3秒/3-8秒/8-15秒）、画面描述、口播文案、音效提示。开头要有"钩子"，结尾有互动引导。', '短视频,脚本,抖音', '视频创作者', 982, 73],
    ];
    const insertMany = db.transaction(() => {
      seeds.forEach(s => insert.run(...s));
    });
    insertMany();
    console.log('Seed data inserted:', seeds.length, 'templates');
  }

  db.close();
}

initDB();
