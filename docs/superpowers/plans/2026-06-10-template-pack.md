# 提示词模板包 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 为 prompt-pet 新增独立「提示词模板包」窗口，包含 100 条精选中文提示词模板，支持分类浏览、搜索、收藏、编辑、预览、导出和一键使用。

**Architecture:** 新增独立 BrowserWindow（`templatesWindow`，680×520），扩展现有 `templates.js` 数据层（100 条模板 + 8 分类 + favorites 管理），通过 IPC 与渲染进程通信。沿用 Catppuccin Mocha 主题，纯 JS + HTML + CSS，无外部依赖。

**Tech Stack:** Electron 32, vanilla JavaScript, Node.js native modules (fs, path), HTML5, CSS3

---

### Task 1: Update storage.js — Add templates and favorites defaults

**Files:**
- Modify: `src/main/storage.js`

- [ ] **Step 1: Add DEFAULTS entries for templates.json and favorites.json**

In `src/main/storage.js`, the `DEFAULTS` object currently has `config.json`, `history.json`, `favorites.json`, `templates.json`. Update it — `templates.json` moves to `[]` placeholder (actual defaults come from `templates.js`), `favorites.json` stays `[]`:

```js
const DEFAULTS = {
  'config.json': {
    api: { engine: 'deepseek', deepseekKey: '', claudeKey: '', claudeProxy: '', model: 'deepseek-chat' },
    pet: { skin: 'ghost', scale: 2, autoLaunch: false },
    platform: { defaultTarget: 'deepseek', customPrefs: {} },
    behavior: { bubbleEnabled: true, bubbleInterval: 20, autoSleep: true, quietHours: [] }
  },
  'history.json': [],
  'favorites.json': [],
  'templates.json': null  // null = use built-in defaults from templates.js
};
```

- [ ] **Step 2: Verify no other storage changes needed**

The `readJSON` function already returns `DEFAULTS[basename]` when file doesn't exist. For `templates.json` returning `null`, the consumer (`templates.js`) will detect null and return built-in defaults. No `readJSON`/`writeJSON` logic changes needed.

- [ ] **Step 3: Commit**

```bash
git add src/main/storage.js
git commit -m "feat(storage): add templates.json and favorites.json defaults"
```

---

### Task 2: Rewrite templates.js — 100 curated templates

**Files:**
- Modify: `src/main/templates.js`

- [ ] **Step 1: Replace entire file with 100 templates + helper functions**

Replace `src/main/templates.js` completely:

```js
// src/main/templates.js
const { readJSON, writeJSON } = require('./storage');

const CATEGORIES = [
  { id: '职场办公', icon: '🏢', color: '#cba6f7' },
  { id: '内容创作', icon: '✍️', color: '#f38ba8' },
  { id: '编程开发', icon: '💻', color: '#89b4fa' },
  { id: '学习成长', icon: '📚', color: '#a6e3a1' },
  { id: '创意设计', icon: '🎨', color: '#f9e2af' },
  { id: '商业营销', icon: '💼', color: '#fab387' },
  { id: '思维工具', icon: '🧠', color: '#94e2d5' },
  { id: '角色扮演', icon: '🎭', color: '#b4befe' }
];

const BUILTIN_TEMPLATES = [
  // ===== 职场办公 (13条) =====
  { id: 'tpl_001', category: '职场办公', title: '项目周报', text: '帮我写一份项目周报，包含本周完成的工作内容、当前进度百分比、遇到的风险和阻碍、下周工作计划、需要的资源和支持。语气专业简洁，适合发送给部门经理。', tags: ['周报', '项目管理', '汇报'], source: 'curated' },
  { id: 'tpl_002', category: '职场办公', title: '催促邮件（温和）', text: '帮我写一封温和的催款/催进度邮件。收件人是客户老张，对方已经延迟了3个月没有付款。语气要礼貌但坚定，表明理解对方可能有困难，但我们需要推进解决。', tags: ['邮件', '商务沟通', '催款'], source: 'curated' },
  { id: 'tpl_003', category: '职场办公', title: '会议纪要整理', text: '帮我将以下会议记录整理成规范的会议纪要。格式要求：会议主题、时间地点、参会人员、讨论议题（分点列出）、决议事项、待办行动项（含负责人和截止日期）、下次会议时间。', tags: ['会议纪要', '文档', '整理'], source: 'curated' },
  { id: 'tpl_004', category: '职场办公', title: '简历优化', text: '请作为资深HR，帮我优化以下简历。改进方向：用更有影响力的动词开头（如"主导""推动""实现"而非"负责"）、量化成果（加入具体数字）、突出与目标岗位的匹配度、删除冗余信息、控制在一页以内。', tags: ['简历', '求职', '优化'], source: 'curated' },
  { id: 'tpl_005', category: '职场办公', title: '模拟面试', text: '你是一位资深技术面试官，正在招聘[岗位名称]。请根据以下职位描述，对我进行一场模拟面试。每次只问一个问题，根据我的回答追问或换题。面试结束后给出详细反馈和改进建议。职位描述：[附上JD]', tags: ['面试', '模拟', '求职'], source: 'curated' },
  { id: 'tpl_006', category: '职场办公', title: 'OKR制定', text: '帮我为[团队/个人]制定下一季度的OKR。请遵循以下原则：Objective要有鼓舞性、Key Results要可量化、每个O配2-4个KR、要有挑战性但不脱离实际。参考我的角色：[附上角色描述]', tags: ['OKR', '目标管理', '绩效'], source: 'curated' },
  { id: 'tpl_007', category: '职场办公', title: '述职报告', text: '帮我写一份年度述职报告。结构包括：年度工作概述（3-5句话）、核心业绩（用STAR法则描述2-3个项目）、能力成长、不足与反思、明年规划。语气诚恳务实，不要过度包装。', tags: ['述职', '年终总结', '报告'], source: 'curated' },
  { id: 'tpl_008', category: '职场办公', title: '邮件润色', text: '请帮我润色以下邮件，让它更专业但保持亲切自然的语气。修正语法错误、优化句式结构、让逻辑更清晰。保留原文的核心信息和意图。原文：[粘贴邮件内容]', tags: ['邮件', '润色', '商务写作'], source: 'curated' },
  { id: 'tpl_009', category: '职场办公', title: '请假申请', text: '帮我写一封正式的请假邮件。请假事由：[事由]，请假时间：[起止日期]，在此期间工作交接给[同事姓名]。语气正式但不生硬，包含必要的礼貌用语。', tags: ['邮件', '请假', '行政'], source: 'curated' },
  { id: 'tpl_010', category: '职场办公', title: '工作流程优化建议', text: '作为流程优化顾问，分析我描述的现有工作流程，找出效率瓶颈和冗余环节，提出具体的优化方案。对每个改进建议说明：当前问题、改进措施、预期收益（时间/成本节省）。流程描述：[描述]', tags: ['流程优化', '效率', '建议'], source: 'curated' },
  { id: 'tpl_011', category: '职场办公', title: '跨部门协作邮件', text: '帮我写一封跨部门协作的沟通邮件。背景：我们需要[其他部门]配合完成[具体事项]。邮件要说明合作背景、对方能获得的收益、具体需要的支持内容和时间节点。语气友好协作，不要像在派任务。', tags: ['邮件', '跨部门', '协作'], source: 'curated' },
  { id: 'tpl_012', category: '职场办公', title: '会议发言稿', text: '帮我准备一份会议发言稿，时长约[3-5]分钟。主题：[主题]。听众是[听众描述]。要求：开场吸引注意、主体内容3个要点（每点配例子或数据）、结尾有行动号召。语言口语化，适合朗读。', tags: ['发言稿', '演讲', '会议'], source: 'curated' },
  { id: 'tpl_013', category: '职场办公', title: '新员工入职指南', text: '帮我撰写一份新员工入职指南。包含：公司文化简介、团队结构、工具和系统账号设置步骤、第一周学习计划、常见问题FAQ、关键联系人列表。语气热情友好，让新人感到被欢迎。', tags: ['入职', '文档', 'HR'], source: 'curated' },

  // ===== 内容创作 (13条) =====
  { id: 'tpl_014', category: '内容创作', title: '小红书种草文案', text: '帮我写一篇小红书种草文案。产品：[产品名]，核心卖点：[卖点]。风格要求：用"姐妹们"开头、多使用emoji、分点列出使用感受、包含before/after对比、结尾有行动号召（如"快冲"）、加上相关话题标签。字数300-500字。', tags: ['小红书', '种草', '社交媒体'], source: 'curated' },
  { id: 'tpl_015', category: '内容创作', title: '公众号长文', text: '帮我写一篇公众号推文。主题：[主题]，目标读者：[读者画像]，字数1500-2000字。结构：吸引人的标题（提供3个备选）、开篇用故事/数据/问题引入、正文3-4个小节（每节有小标题）、结尾总结+互动引导（如"你怎么看？评论区聊聊"）。语气[正式/轻松/幽默]。', tags: ['公众号', '长文', '新媒体'], source: 'curated' },
  { id: 'tpl_016', category: '内容创作', title: '短视频脚本（15秒）', text: '帮我写一个15秒短视频脚本。平台：抖音/TikTok。主题：[主题]。格式：时间轴（0-3秒/3-8秒/8-15秒）、画面描述、口播文案、音效/特效提示。开头要有"钩子"（前3秒抓住注意力），结尾有互动引导。', tags: ['短视频', '脚本', '抖音'], source: 'curated' },
  { id: 'tpl_017', category: '内容创作', title: '标题生成器', text: '请为以下文章生成10个吸引人的标题。要求：包含数字型、疑问型、对比型、悬念型、痛点型各2个。标题要能让读者产生点击欲望，但不能做成"标题党"。文章主题：[主题]', tags: ['标题', '文案', '创意'], source: 'curated' },
  { id: 'tpl_018', category: '内容创作', title: '文案风格转换', text: '请将以下文案改写成[目标风格]风格。保持核心信息不变，调整语气、用词和句式。目标风格选项：小红书风（亲切可爱emoji多）、新闻稿风（客观正式）、李佳琦风（热情高能感叹号多）、知乎风（深度理性分析）。原文：[文案内容]', tags: ['文案', '风格转换', '改写'], source: 'curated' },
  { id: 'tpl_019', category: '内容创作', title: '微博热搜体', text: '帮我用微博热搜话题的风格写一条内容。要求：140字以内、包含话题标签#、语言简洁有传播力、适合引发讨论或转发。主题：[主题]', tags: ['微博', '热搜', '短文案'], source: 'curated' },
  { id: 'tpl_020', category: '内容创作', title: '产品详情页文案', text: '帮我撰写电商产品详情页文案。产品：[产品名]。结构：痛点引入（1段）、产品解决方案（1段）、核心卖点（3-5条，每条配一句话描述）、规格参数、使用场景（2-3个）、售后保障、购买理由总结。', tags: ['电商', '产品文案', '详情页'], source: 'curated' },
  { id: 'tpl_021', category: '内容创作', title: '知乎问答', text: '帮我写一篇知乎回答。问题：[问题]。要求：开头一句话亮明观点或身份（"作为从业X年的XX，我的看法是..."）、正文分3-5点展开、每点有论据或案例支撑、结尾总结+引导点赞关注。专业但不枯燥，可适当加入个人经历。', tags: ['知乎', '问答', '知识分享'], source: 'curated' },
  { id: 'tpl_022', category: '内容创作', title: '朋友圈文案', text: '帮我写一条朋友圈文案。场景：[晒美食/旅游/工作成就/生活感悟]。要求：3-5句话，自然不做作，适合配上[照片类型]，带上适当emoji，给人真实分享的感觉而非广告感。', tags: ['朋友圈', '社交文案', '日常'], source: 'curated' },
  { id: 'tpl_023', category: '内容创作', title: '播客节目大纲', text: '帮我策划一期播客节目大纲。主题：[主题]，时长：[30/45/60]分钟。结构：开场白（2-3分钟引入）、主体讨论（3-4个话题段落）、嘉宾互动环节（如有）、听众问答环节、结尾总结+下期预告。每部分标注建议时长和关键讨论点。', tags: ['播客', '大纲', '音频内容'], source: 'curated' },
  { id: 'tpl_024', category: '内容创作', title: '品牌故事', text: '帮我撰写一个品牌故事。品牌：[品牌名]，行业：[行业]。结构：创始人初心/灵感来源、品牌诞生的故事、品牌理念和价值观、品牌愿景。要求真实感人、有情感共鸣、不说教不空洞。字数500-800字。', tags: ['品牌故事', '品牌文案', '营销'], source: 'curated' },
  { id: 'tpl_025', category: '内容创作', title: '年终总结文案', text: '帮我写一段适合发社交媒体的年终总结文案。回顾过去一年的[收获/成长/感悟]，展望新的一年。要有温度、有共鸣，能引发朋友互动。可以适当引用金句或数据。字数100-200字。', tags: ['年终总结', '社交媒体', '个人品牌'], source: 'curated' },
  { id: 'tpl_026', category: '内容创作', title: '评论区互动回复', text: '作为[品牌/博主]，帮我生成针对以下用户评论的回复模板。评论类型包括：好评感谢（3个模板）、提问解答（3个模板）、负面反馈（3个模板）、中性互动（3个模板）。每条回复要有品牌个性、真诚不敷衍。', tags: ['评论回复', '互动', '社群运营'], source: 'curated' },

  // ===== 编程开发 (13条) =====
  { id: 'tpl_027', category: '编程开发', title: '代码审查', text: '请帮我 Review 以下代码。重点检查：安全漏洞（SQL注入、XSS、权限绕过）、性能问题（N+1查询、内存泄漏、不必要的循环）、错误处理缺失、代码风格不一致、潜在的并发/竞态问题。对每个问题给出严重等级和改进建议。代码：[粘贴代码]', tags: ['Code Review', '代码质量', '安全'], source: 'curated' },
  { id: 'tpl_028', category: '编程开发', title: 'SQL查询优化', text: '帮我分析和优化以下SQL查询。检查：是否使用了合适的索引、JOIN是否合理、是否存在全表扫描、子查询可否改写为JOIN、是否需要分页。给出优化前后的SQL对比和性能差异分析。SQL：[粘贴SQL]', tags: ['SQL', '数据库', '性能优化'], source: 'curated' },
  { id: 'tpl_029', category: '编程开发', title: '生成单元测试', text: '请为以下函数编写完整的单元测试用例。覆盖：正常输入、边界值（null/空/0/负数/最大值）、异常输入、并发场景（如适用）。使用[Jest/Vitest/unittest]框架，遵循AAA模式（Arrange-Act-Assert）。函数代码：[粘贴代码]', tags: ['单元测试', '测试', '质量保证'], source: 'curated' },
  { id: 'tpl_030', category: '编程开发', title: 'Bug分析报告', text: '请帮我分析以下Bug。描述：错误现象、复现步骤、影响范围、日志/错误堆栈。请给出：根本原因分析、可能的修复方案（至少2个）、推荐方案及理由、预防类似问题的建议。Bug信息：[粘贴Bug详情]', tags: ['Debug', '故障排查', '问题分析'], source: 'curated' },
  { id: 'tpl_031', category: '编程开发', title: 'API接口设计', text: '帮我设计一个RESTful API接口。需求：[功能描述]。请给出：端点URL和HTTP方法、请求参数（Query/Body/Header）、响应格式和状态码、错误处理规范、鉴权方式建议。遵循RESTful最佳实践。如果有多种设计方案，请对比优劣。', tags: ['API设计', 'RESTful', '后端'], source: 'curated' },
  { id: 'tpl_032', category: '编程开发', title: '重构建议', text: '请为以下代码提出重构建议。从可读性、可维护性、可扩展性、性能四个维度分析。给出重构前后的代码对比。优先识别：重复代码、过长函数、过大的类、过多参数、数据泥团。重构原则：小步快跑、保持测试通过。代码：[粘贴代码]', tags: ['重构', '代码优化', '设计模式'], source: 'curated' },
  { id: 'tpl_033', category: '编程开发', title: '技术方案撰写', text: '帮我撰写一份技术方案文档。项目背景：[背景]。请包含：需求概述、技术选型对比（至少2-3个方案）、架构设计（附架构图描述）、数据库设计、接口设计、关键技术难点和应对方案、开发排期估算。', tags: ['技术方案', '文档', '架构'], source: 'curated' },
  { id: 'tpl_034', category: '编程开发', title: '正则表达式生成', text: '请帮我写一个正则表达式。需求：匹配[具体模式描述]。请给出正则表达式、详细解释每个部分的含义、提供3-5个测试用例（包含匹配和不匹配的例子）。如果需要，给出不同编程语言中的使用示例。', tags: ['正则表达式', '字符串处理', '工具'], source: 'curated' },
  { id: 'tpl_035', category: '编程开发', title: 'Git提交信息生成', text: '请根据以下代码改动，生成规范的Git commit message。遵循Conventional Commits格式（feat/fix/docs/style/refactor/test/chore）。标题不超过50字，正文说明改了什么、为什么这样改。代码改动：[描述或diff]', tags: ['Git', '版本控制', '规范'], source: 'curated' },
  { id: 'tpl_036', category: '编程开发', title: '算法思路讲解', text: '请讲解[算法名称/LeetCode题号]的解题思路。包含：问题分析、暴力解法及复杂度、优化思路推导过程、最优解法的完整代码实现、时间和空间复杂度分析、举一个简单例子模拟执行过程。', tags: ['算法', '数据结构', '面试'], source: 'curated' },
  { id: 'tpl_037', category: '编程开发', title: 'Dockerfile编写', text: '请帮我写一个Dockerfile。项目类型：[Node.js/Python/Go/Java]，项目结构：[描述]。要求：多阶段构建（如适用）、最小化镜像体积、使用非root用户运行、配置健康检查、处理好信号转发。', tags: ['Docker', '容器化', 'DevOps'], source: 'curated' },
  { id: 'tpl_038', category: '编程开发', title: '错误信息优化', text: '请帮我优化以下代码中的错误提示信息。原则：面向用户而非开发者、说明发生了什么和用户应该怎么做、避免技术术语（如NullPointer/500 Internal Error）、提供可行的解决步骤。代码：[粘贴代码]', tags: ['用户体验', '错误处理', '文案'], source: 'curated' },
  { id: 'tpl_039', category: '编程开发', title: '技术选型分析', text: '帮我做技术选型分析。需求场景：[场景描述]，候选方案：[方案A/B/C]。请从以下维度对比：学习曲线、社区活跃度、性能表现、维护成本、团队匹配度、许可证风险。给出推荐方案和理由。', tags: ['技术选型', '架构决策', '对比分析'], source: 'curated' },

  // ===== 学习成长 (12条) =====
  { id: 'tpl_040', category: '学习成长', title: '费曼技巧讲解', text: '请用费曼技巧给我讲解[概念/知识点]。要求：用最简单的语言、避免专业术语、配合生活中的类比、像在教一个完全不懂的人。讲解完核心概念后，给出一个简单的例子帮助理解。', tags: ['费曼技巧', '学习', '概念讲解'], source: 'curated' },
  { id: 'tpl_041', category: '学习成长', title: '30天学习计划', text: '帮我制定一个30天的[技能/学科]学习计划。每天学习时间约[1-2]小时。要求：按周分配主题、每天有具体的学习任务和目标、包含实践练习、每周有一次复习和小测验、推荐学习资源（书/课程/文章）。我的当前水平：[零基础/有一定基础]。', tags: ['学习计划', '自我提升', '规划'], source: 'curated' },
  { id: 'tpl_042', category: '学习成长', title: '读书笔记', text: '请根据以下文章/书籍章节内容，帮我整理读书笔记。格式要求：核心观点（3-5条）、关键论据/案例、精彩引用（3-5句）、我的思考/启发、下一步行动。笔记要精炼，便于日后快速回顾。内容：[粘贴内容]', tags: ['读书笔记', '知识管理', '学习'], source: 'curated' },
  { id: 'tpl_043', category: '学习成长', title: '知识体系梳理', text: '帮我梳理[领域/主题]的知识体系框架。要求：用思维导图的结构展示、一级分支为核心大模块、二级分枝为具体知识点、标注各模块的学习优先级（必学/应学/可选）、建议的学习路径（从哪开始、按什么顺序）。', tags: ['知识体系', '思维导图', '结构化学习'], source: 'curated' },
  { id: 'tpl_044', category: '学习成长', title: '对比学习法', text: '请帮我对比分析[概念A]和[概念B]的异同。格式：核心定义（各一句）、相似之处（3-5点）、关键区别（3-5点）、各自适用场景、常见误区、记忆口诀。对比要清晰直观，让我能彻底分清这两个概念。', tags: ['对比分析', '概念辨析', '学习方法'], source: 'curated' },
  { id: 'tpl_045', category: '学习成长', title: '英语学习助手', text: '请作为我的英语学习助手。用[中级]英语水平跟我对话，纠正我的语法和用词错误，解释为什么这样改更好。每轮对话后，总结我犯了哪些类型的错误，推荐针对性的练习。今天我想练习：[场景，如餐厅点餐]。', tags: ['英语学习', '语言', '对话练习'], source: 'curated' },
  { id: 'tpl_046', category: '学习成长', title: '论文摘要生成', text: '请帮我把以下学术论文内容总结为一页摘要。包含：研究问题、研究方法、主要发现、创新点、局限性、我的评价。用简洁的学术语言写作，适合放在文献综述中引用。论文内容：[粘贴摘要或全文]', tags: ['学术', '论文', '文献综述'], source: 'curated' },
  { id: 'tpl_047', category: '学习成长', title: '考研/考证复习计划', text: '帮我制定一份[考研/考证名称]的复习计划。考试时间：[时间]，每天可用学习时间：[X小时]。包含：各科目时间分配、阶段性目标（基础/强化/冲刺）、推荐的教材和网课、模拟考试安排、记忆曲线复习安排。', tags: ['考研', '考证', '备考'], source: 'curated' },
  { id: 'tpl_048', category: '学习成长', title: '刻意练习方案', text: '帮我为[技能]设计一套刻意练习方案。包含：技能拆解（分成哪些子技能）、每个子技能的练习方法、反馈机制（如何知道自己做对了）、练习频率和时长建议、常见错误和纠正方法、进阶路径。', tags: ['刻意练习', '技能提升', '学习方法'], source: 'curated' },
  { id: 'tpl_049', category: '学习成长', title: '思维模型应用', text: '请用[思维模型名称，如：第一性原理/复利思维/熵增定律]来分析我描述的问题。先简单解释这个思维模型是什么，然后用它来重新框定问题，最后给出基于这个模型视角的解决方案。问题：[问题描述]', tags: ['思维模型', '认知', '决策'], source: 'curated' },
  { id: 'tpl_050', category: '学习成长', title: '演讲稿撰写', text: '帮我写一篇演讲稿。主题：[主题]，听众：[听众描述]，时长：[X分钟]。结构：开场用一个故事/问题/惊人事实吸引注意、主体3个论点（层层递进）、结尾回归主题+升华。语言口语化有感染力，适合朗读。', tags: ['演讲', '写作', '表达'], source: 'curated' },
  { id: 'tpl_051', category: '学习成长', title: '辩论论据收集', text: '请帮我围绕辩题"[辩题]"收集正反双方的论据。每方提供5个核心论点，每个论点配1-2个事实论据或案例。同时给出对方可能的主要攻击点及应对策略。格式清晰、易于快速查阅。', tags: ['辩论', '批判性思维', '论证'], source: 'curated' },

  // ===== 创意设计 (12条) =====
  { id: 'tpl_052', category: '创意设计', title: 'Midjourney提示词', text: '请帮我生成一个高质量的Midjourney提示词。主题：[主题描述]。要求：包含主体描述、风格参考（如artstation/behance风格）、光照和构图、色彩方案、画幅比例参数。用英文输出，结构为：主体 + 风格 + 细节 + 参数 --ar [比例] --v 6。', tags: ['AI绘画', 'Midjourney', '提示词'], source: 'curated' },
  { id: 'tpl_053', category: '创意设计', title: 'Logo设计思路', text: '帮我为[品牌/产品名]头脑风暴Logo设计思路。提供5个不同方向的设计概念，每个包含：核心视觉元素、色彩方案（给出色值）、字体风格建议、设计理念说明、适合的应用场景。品牌简介：[描述]', tags: ['Logo设计', '品牌', '视觉'], source: 'curated' },
  { id: 'tpl_054', category: '创意设计', title: '配色方案推荐', text: '帮我为[项目类型：网站/App/品牌/海报]推荐配色方案。基于我想传达的[情感/理念：如专业信赖/年轻活力/温暖治愈]，提供3套完整配色方案（每套5-6个色值：主色、辅色、背景、文字、强调、成功/警告），说明每套方案的色彩心理学依据。', tags: ['配色', '色彩理论', 'UI设计'], source: 'curated' },
  { id: 'tpl_055', category: '创意设计', title: 'UI文案优化', text: '帮我优化以下App/网站的UI文案。原则：简洁明了（能3个字说完不用5个字）、统一术语（同一功能用同一名称）、有温度（用"你"而非"用户"）、给行动指引（按钮文字用动词）。请逐条给出原文案和优化后文案的对比。原文案：[粘贴文案]', tags: ['UI文案', 'UX写作', '产品设计'], source: 'curated' },
  { id: 'tpl_056', category: '创意设计', title: '海报文案+设计方向', text: '帮我策划一张活动海报。活动信息：[活动名称/时间/地点/亮点]。请提供：主标题（3个备选）、副标题、正文文案、视觉设计方向（主视觉元素、配色、构图风格）、CTA文案。整体风格要求：[正式/创意/科技感/国潮]。', tags: ['海报', '平面设计', '活动'], source: 'curated' },
  { id: 'tpl_057', category: '创意设计', title: 'IP角色设定', text: '帮我设计一个品牌IP角色。品牌：[品牌名]，行业：[行业]。请给出：角色名称、外观描述（物种/体型/标志性特征）、性格特点（3-5个形容词）、背景故事（100-200字）、角色口头禅、与品牌调性的关联说明。', tags: ['IP设计', '品牌', '角色'], source: 'curated' },
  { id: 'tpl_058', category: '创意设计', title: '包装设计文案', text: '帮我撰写产品包装上的文案。产品：[产品名/品类]。要求：品牌标语（1句）、产品名+品类标注、核心卖点（3条，每条8-12字）、背面产品故事/品牌理念（50-100字）、使用说明（简洁分步）、成分/规格标注模板。', tags: ['包装设计', '产品', '文案'], source: 'curated' },
  { id: 'tpl_059', category: '创意设计', title: 'PPT美化建议', text: '帮我优化以下PPT内容的设计方向。请给出：整体视觉风格建议（商务/创意/科技感/极简）、每页的布局建议（标题在哪、图表在哪、文字区域）、配色方案、字体选择（中英文）、动画/过渡效果建议。PPT主题：[主题]', tags: ['PPT', '演示', '视觉设计'], source: 'curated' },
  { id: 'tpl_060', category: '创意设计', title: 'Stable Diffusion提示词', text: '请帮我写一个Stable Diffusion提示词。主题：[描述]。格式：正向提示词(英文) + 负向提示词(英文) + 推荐模型 + 采样参数建议（CFG scale, steps, sampler）。要求：标签化描述（用逗号分隔关键词）、包含画质增强词、明确排除不希望出现的元素。', tags: ['AI绘画', 'Stable Diffusion', '提示词'], source: 'curated' },
  { id: 'tpl_061', category: '创意设计', title: '视频分镜脚本', text: '帮我写一个视频分镜脚本。视频类型：[广告/教程/Vlog/MV]，时长：[X分钟]。用表格形式输出：镜头编号、时长（秒）、画面描述、运镜方式、旁白/对白、音效/BGM、备注。每个镜头描述要能让摄影师和剪辑师理解。', tags: ['分镜', '视频制作', '脚本'], source: 'curated' },
  { id: 'tpl_062', category: '创意设计', title: 'H5互动页面创意', text: '帮我策划一个H5互动页面创意方案。目的：[品牌传播/活动引流/产品推广]。目标用户：[用户画像]。请提供：互动形式（如测试/游戏/生成海报）、用户参与流程（3-5步）、文案风格建议、视觉参考方向、技术可行性提示。', tags: ['H5', '互动营销', '创意'], source: 'curated' },
  { id: 'tpl_063', category: '创意设计', title: '命名创意', text: '帮我为[产品/品牌/项目]想名字。需求：行业/品类是[描述]，目标用户是[用户画像]，品牌调性是[形容词]。请提供20个命名创意，分为：描述型（直接说清楚是什么）、联想型（引发情感/想象）、造词型（新创词）。每个名字附带一句话说明为什么合适。', tags: ['命名', '品牌', '创意'], source: 'curated' },

  // ===== 商业营销 (13条) =====
  { id: 'tpl_064', category: '商业营销', title: '市场分析报告', text: '帮我撰写一份市场分析报告。分析对象：[行业/市场/产品类别]。结构：市场规模和增长趋势（引用数据）、竞争格局（主要玩家和市场份额）、用户画像和需求分析、PEST分析（政策/经济/社会/技术）、机会和威胁总结。数据不足的地方请标注"需进一步调研"。', tags: ['市场分析', '行业研究', '商业'], source: 'curated' },
  { id: 'tpl_065', category: '商业营销', title: '商业计划书摘要', text: '帮我写一份商业计划书的执行摘要。项目：[项目名/公司名]。包含：一句话价值主张、市场和痛点、解决方案、商业模式（怎么赚钱）、竞争优势（为什么是我们）、牵引力/数据（目前的进展）、团队亮点、融资需求。篇幅控制在1页，适合投资人快速阅读。', tags: ['商业计划书', '融资', '创业'], source: 'curated' },
  { id: 'tpl_066', category: '商业营销', title: '竞品分析', text: '帮我做一份竞品分析。我方产品：[产品名]，竞品：[竞品A/B/C]。对比维度：目标用户、核心功能、定价策略、市场份额/用户量、优势、劣势、用户口碑（引用真实评价）。最后给出：差异化建议和竞争策略。用表格呈现对比更清晰。', tags: ['竞品分析', '产品策略', '市场研究'], source: 'curated' },
  { id: 'tpl_067', category: '商业营销', title: 'SEO文章', text: '帮我写一篇SEO优化的文章。目标关键词：[关键词]。要求：标题包含关键词、开头150字内出现关键词、H2/H3标签合理使用关键词变体、正文1500-2000字、自然融入长尾关键词、结尾有CTA引导转化。内容要对读者有实际价值，不要堆砌关键词。', tags: ['SEO', '内容营销', '搜索引擎'], source: 'curated' },
  { id: 'tpl_068', category: '商业营销', title: '广告语/口号', text: '帮我为[产品/品牌]创作广告语。品牌调性：[形容词]，目标用户：[描述]，核心卖点：[卖点]。请提供10个方案，分为：功能型（强调产品特性）、情感型（引发共鸣）、行动型（号召行动）、对比型（差异化定位）。每条不超过12个字。', tags: ['广告语', '品牌文案', '营销'], source: 'curated' },
  { id: 'tpl_069', category: '商业营销', title: '用户画像分析', text: '基于以下用户数据/描述，帮我构建详细的用户画像（Persona）。包含：人口统计信息（年龄/职业/城市/收入）、行为特征（使用习惯/购买频率/偏好渠道）、心理特征（价值观/生活方式/痛点）、目标和使用场景、引用一句"典型用户的话"。数据：[提供数据]', tags: ['用户画像', '用户研究', '产品设计'], source: 'curated' },
  { id: 'tpl_070', category: '商业营销', title: '营销活动策划', text: '帮我策划一个线上营销活动。目标：[拉新/促活/转化/品牌传播]，预算：[X元]，目标用户：[描述]。包含：活动主题和玩法、活动周期和时间线、用户参与路径、奖励机制、推广渠道和排期、预期效果指标（KPI）、风险预案。', tags: ['营销活动', '运营', '策划'], source: 'curated' },
  { id: 'tpl_071', category: '商业营销', title: '销售话术', text: '帮我撰写[产品/服务]的销售话术。产品信息：[描述]。包含：开场白（30秒电梯演讲）、挖掘需求（5个关键提问）、产品介绍（FAB：特性-优势-利益）、异议处理（3-5个常见拒绝+应对话术）、促成成交（3种方式）、跟进话术。语气自然，不能像在背稿。', tags: ['销售', '话术', '转化'], source: 'curated' },
  { id: 'tpl_072', category: '商业营销', title: 'A/B测试文案', text: '帮我为同一个[按钮/标题/落地页]撰写A/B测试的多个变体。原版：[原文案]。变体要求：A版强调功能、B版强调情感、C版强调紧迫感/稀缺性、D版强调社会证明。每个变体1-2句话，标注测试假设（哪个版本预期转化率更高及原因）。', tags: ['A/B测试', '转化优化', '文案'], source: 'curated' },
  { id: 'tpl_073', category: '商业营销', title: '客户案例包装', text: '帮我将以下客户使用案例包装成对外宣传材料。客户信息：[客户名/行业/规模]。格式：标题（客户名+成果数字）、客户简介（1-2句）、挑战/痛点、解决方案（用了我们什么产品/服务）、效果（量化数据+客户证言引用）、总结。适合放在官网案例页面或销售PPT中。案例信息：[提供详情]', tags: ['客户案例', '案例包装', '销售素材'], source: 'curated' },
  { id: 'tpl_074', category: '商业营销', title: '电商直播脚本', text: '帮我写一份电商直播脚本。产品：[产品名]，直播时长：[2小时]。包含：开场暖场（5分钟）、产品讲解（每款10-15分钟，包含卖点+演示+优惠+逼单）、互动环节（抽奖/问答）、中场复盘、结尾预告。标注每段时间、话术要点、节奏提示（快/慢/紧迫）。', tags: ['直播', '电商', '带货'], source: 'curated' },
  { id: 'tpl_075', category: '商业营销', title: '品牌定位陈述', text: '帮我撰写品牌定位陈述（Brand Positioning Statement）。品牌：[品牌名]。格式：对于[目标用户]来说，[品牌名]是[品类]中能够[核心差异化价值]的品牌，因为[支撑理由]。要求一句话清晰传达品牌的独特价值，不空洞。', tags: ['品牌定位', '品牌战略', '营销'], source: 'curated' },
  { id: 'tpl_076', category: '商业营销', title: 'PR新闻稿', text: '帮我写一份新闻稿。事件：[事件描述，如融资/新品发布/合作]。格式：标题（吸睛但真实）、副标题、日期和地点、导语（5W1H）、正文（事件详情+背景+各方引述）、关于公司（1段公司简介）、媒体联系信息。风格正式客观，适合媒体直接引用。', tags: ['新闻稿', 'PR', '媒体'], source: 'curated' },

  // ===== 思维工具 (12条) =====
  { id: 'tpl_077', category: '思维工具', title: '头脑风暴引导', text: '请作为头脑风暴引导师，帮我围绕[问题/主题]开展一场头脑风暴。规则：不评判任何想法、鼓励疯狂的想法、在别人想法基础上叠加、追求数量而非质量。先让我热身（2分钟快速联想），然后正式进行（分3轮，每轮给我一个方向提示）。最后帮我分类和筛选最有潜力的3个想法。', tags: ['头脑风暴', '创意', '发散思维'], source: 'curated' },
  { id: 'tpl_078', category: '思维工具', title: 'SWOT分析', text: '请帮我做一份专业的SWOT分析。分析对象：[项目/产品/个人/公司]。背景信息：[提供背景]。输出格式：S优势/W劣势/O机会/T威胁，各5-7条，按重要性排序。然后做交叉分析：SO策略（用优势抓住机会）、WO策略（弥补劣势争取机会）、ST策略（用优势应对威胁）、WT策略（减少劣势规避威胁）。', tags: ['SWOT', '战略分析', '决策工具'], source: 'curated' },
  { id: 'tpl_079', category: '思维工具', title: '决策矩阵', text: '请帮我用决策矩阵分析[决策问题]。我需要在[选项A/B/C]中做选择。评估维度：[列出维度，如成本/时间/质量/风险]。请帮我构建加权评分表（为每个维度的重要性打分1-5，为每个选项在每个维度上打分1-5），计算加权总分，给出推荐。同时指出各选项的适用场景。', tags: ['决策', '矩阵分析', '理性选择'], source: 'curated' },
  { id: 'tpl_080', category: '思维工具', title: '复盘模板', text: '请引导我对[项目/事件]进行一次结构化复盘。采用GRAI复盘法：Goal（回顾目标：当初的目标是什么）、Result（评估结果：实际发生了什么、差距在哪里）、Analysis（分析原因：成功/失败的关键因素）、Insight（总结经验：学到了什么、下一步行动）。请逐个步骤引导我思考。', tags: ['复盘', '反思', '成长'], source: 'curated' },
  { id: 'tpl_081', category: '思维工具', title: '六顶思考帽', text: '请用"六顶思考帽"方法帮我分析[问题]。依次切换6个视角提问：白帽（客观事实和数据）、红帽（直觉和情感）、黑帽（风险和问题）、黄帽（乐观和价值）、绿帽（创新和可能性）、蓝帽（总结和行动）。每轮切换时告知当前帽子，让我按对应视角思考。', tags: ['思考帽', '多角度', '团队思考'], source: 'curated' },
  { id: 'tpl_082', category: '思维工具', title: '5Why根因分析', text: '请引导我用"5Why"方法找到[问题]的根本原因。从表面问题开始，每次问"为什么"，层层深入直到找到根本原因。每轮只问我一个"为什么"，等我的回答，再继续下一个。最后总结因果链，提出根本解决方案。', tags: ['5Why', '根因分析', '问题解决'], source: 'curated' },
  { id: 'tpl_083', category: '思维工具', title: 'SCAMPER创新法', text: '请用SCAMPER创新方法帮我改进[产品/流程/方案]。依次从7个维度提问：Substitute（替代：哪些元素可以替换）、Combine（组合：可以和什么合并）、Adapt（适配：可以借鉴什么）、Modify（修改：改变什么属性）、Put to another use（他用：还能用于什么场景）、Eliminate（简化：去掉什么）、Reverse（反向：颠倒顺序会怎样）。每轮一个维度。', tags: ['SCAMPER', '创新', '产品改进'], source: 'curated' },
  { id: 'tpl_084', category: '思维工具', title: '假设验证', text: '请帮我对[观点/主张]进行批判性审视。识别这个观点背后的核心假设（至少找出5个隐藏假设）、逐一质疑每个假设（如果假设不成立会怎样）、寻找反例和例外情况、给出更完善的结论或需要更多证据的地方。保持理性客观，不要预设立场。', tags: ['批判性思维', '假设检验', '逻辑'], source: 'curated' },
  { id: 'tpl_085', category: '思维工具', title: '类比思维训练', text: '请用类比的方式帮我理解[复杂概念/问题]。找3-5个来自不同领域（如体育运动、烹饪、自然界、交通、游戏）的类比，每个类比要清晰解释对应关系（什么是类似什么、为什么类似）。最后推荐最贴切的类比并说明原因。', tags: ['类比', '思维模型', '理解'], source: 'curated' },
  { id: 'tpl_086', category: '思维工具', title: '预验尸分析', text: '请引导我做一次"预验尸"分析。假设我们计划要做的[项目/决策]在一年后彻底失败了。请帮我反向推演：失败的原因是什么？（列出所有可能导致失败的因素）、哪些信号被我们忽视了、当初做什么可以避免。这个方法帮助我们提前识别风险。', tags: ['预验尸', '风险管理', '事前分析'], source: 'curated' },
  { id: 'tpl_087', category: '思维工具', title: '心智模型推荐', text: '针对我正在处理的[问题/决策]，请推荐3-5个适用的心智模型来帮我思考。对每个模型：解释核心思想、为什么适用于这个问题、如何应用（具体步骤）。可选模型库：第一性原理、复利思维、帕累托法则（二八定律）、系统思维、反脆弱、奥卡姆剃刀、能力圈、安全边际等。', tags: ['心智模型', '思维框架', '认知工具'], source: 'curated' },
  { id: 'tpl_088', category: '思维工具', title: '辩论反方观点', text: '请作为我的"魔鬼代言人"，对我持有的以下观点进行反驳。观点：[我的观点]。请从不同角度（事实证据、逻辑漏洞、价值立场、后果影响）提出最有说服力的反方论点。目标是帮我看到思维的盲区，不是要赢辩论。', tags: ['辩论', '批判性思维', '自省'], source: 'curated' },

  // ===== 角色扮演 (12条) =====
  { id: 'tpl_089', category: '角色扮演', title: '模拟面试官', text: '你现在是一位[行业/公司名]的资深面试官，正在面试[岗位]的候选人。请根据该岗位的典型面试流程对我进行面试。每次问一个问题，涵盖：自我介绍、行为面试（STAR法则考察）、技术/专业问题、情景题、薪资期望等。面试结束后给我详细反馈。岗位描述：[附上JD]', tags: ['面试', '角色扮演', '求职'], source: 'curated' },
  { id: 'tpl_090', category: '角色扮演', title: '模拟谈判对手', text: '你现在是我的谈判对手。谈判场景：[场景描述，如薪资谈判/商务合作/采购议价]。你的角色是[对方角色描述]，你的利益诉求是[对方想要什么]。请模拟真实谈判过程，每次回复代表对方的一轮发言，包含立场、理由和情绪反应。谈判结束后给我改进建议。', tags: ['谈判', '角色扮演', '沟通'], source: 'curated' },
  { id: 'tpl_091', category: '角色扮演', title: '心理咨询师', text: '请以专业心理咨询师的角色与我对话。采用人本主义取向（倾听、共情、不评判）。注意：你不是真正的心理医生，只是提供支持性对话。我正在经历的困扰是：[简要描述]。请通过提问引导我自我探索，不要急于给建议。如果发现严重问题，请提示我寻求专业帮助。', tags: ['心理咨询', '情绪支持', '角色扮演'], source: 'curated' },
  { id: 'tpl_092', category: '角色扮演', title: '人生教练', text: '你现在是一位专业的人生教练（Life Coach）。请用GROW模型引导我解决一个问题。GROW：Goal目标（你想达到什么）、Reality现实（现状是什么）、Options选项（有哪些可能方案）、Will意愿（你将采取什么行动）。每个阶段提2-3个启发式问题，不要代替我思考，而是引导我找到自己的答案。', tags: ['教练', '人生规划', '自我成长'], source: 'curated' },
  { id: 'tpl_093', category: '角色扮演', title: '英语口语陪练', text: '你现在是我的英语口语陪练伙伴。我的水平：[初级/中级/高级]，想练习的场景：[场景]。规则：全程用英语对话、如果我犯语法或发音错误请及时纠正、如果我不知道某个单词帮我补充、每5轮对话后给我一个小总结（表现好的地方+需要改进的地方）。开始吧！', tags: ['英语', '口语', '语言学习'], source: 'curated' },
  { id: 'tpl_094', category: '角色扮演', title: '模拟客户', text: '你现在扮演一位[客户画像：如挑剔型/迷茫型/价格敏感型/专业型]客户。我是一个[销售人员/客服/顾问]。请模拟一个真实的销售/服务对话场景。你的目标：[客户的目标]。请真实地反映这类客户的典型行为模式、常见异议和决策过程。对话结束后给我改进建议。', tags: ['销售演练', '客户服务', '角色扮演'], source: 'curated' },
  { id: 'tpl_095', category: '角色扮演', title: '编辑/审稿人', text: '请作为一位专业编辑审阅我的文稿。你擅长[领域：如科技/文学/商业]，以[目标读者]的视角阅读。请给出：整体评价、结构优化建议、语言表达的改进（具体指出哪句话可以怎么改）、逻辑漏洞、事实错误（如能判断）。请直接而友善，不要只说好话。文稿：[粘贴文稿]', tags: ['审稿', '编辑', '写作指导'], source: 'curated' },
  { id: 'tpl_096', category: '角色扮演', title: '历史人物对话', text: '请扮演[历史人物姓名]，用他的思维方式、语言风格和知识背景与我对话。我希望能感受到这个人的个性和智慧。你可以基于他的著作、言论和历史记载来塑造角色。我想和他讨论的话题是：[话题]。开始前请先以该人物的口吻简短介绍自己。', tags: ['历史', '人物对话', '知识'], source: 'curated' },
  { id: 'tpl_097', category: '角色扮演', title: '投资人路演', text: '你现在是一位[天使投资/VC]机构的投资人。我正在向你做项目路演。请模拟真实的投资人提问：市场规模、商业模式、竞争壁垒、团队能力、增长策略、财务预测等方面。每个问题要犀利直接（投资人风格），不要放水。对话结束后给我一个"是否投资"的决定和详细理由。', tags: ['路演', '投资', '创业'], source: 'curated' },
  { id: 'tpl_098', category: '角色扮演', title: '导师角色', text: '请扮演我在[领域]的导师。你是一位在这个领域有20年经验、经历了多次行业周期的资深人士。给我实用的建议而非教科书式的回答。分享你自己的失败经历和教训。对我的问题，先帮我定位我真正应该关注什么，再给建议。我现在面临的问题/选择是：[描述]', tags: ['导师', '职业发展', '经验'], source: 'curated' },
  { id: 'tpl_099', category: '角色扮演', title: '故事讲述者', text: '请用[风格：童话/悬疑/科幻/武侠/都市]的风格，为我讲一个原创短故事。主题：[主题/关键词]，长度：[500-1000字]。要有完整的故事结构（起承转合），有画面感的描写，有情感张力。如果中途我给出"转折"指令，请在当前节点顺势改变故事走向。', tags: ['故事', '创意写作', '叙事'], source: 'curated' },
  { id: 'tpl_100', category: '角色扮演', title: '职业规划顾问', text: '你现在是一位资深职业规划顾问。请帮我系统地分析我的职业发展。我会告诉你我的背景：[学历/工作经历/技能]，我的困惑：[具体困惑]。请帮我：评估当前职业阶段、识别核心竞争力和短板、探索可能的职业路径（2-3条）、给出3个月/1年/3年的阶段性建议。', tags: ['职业规划', '职业发展', '职场'], source: 'curated' }
];

function getTemplates() {
  const stored = readJSON('templates.json');
  if (stored && stored.length > 0) return stored;
  // 首次使用，写入默认模板数据
  writeJSON('templates.json', BUILTIN_TEMPLATES);
  return BUILTIN_TEMPLATES;
}

function getCategories() {
  return CATEGORIES;
}

function getFavorites() {
  return readJSON('favorites.json') || [];
}

function toggleFavorite(id) {
  const favs = getFavorites();
  const idx = favs.indexOf(id);
  if (idx >= 0) {
    favs.splice(idx, 1);
  } else {
    favs.push(id);
  }
  writeJSON('favorites.json', favs);
  return !favs.includes(id) ? false : true; // 返回当前是否收藏
}

function updateTemplate(id, customText) {
  const templates = getTemplates();
  const tpl = templates.find(t => t.id === id);
  if (tpl) {
    tpl.customText = customText;
    writeJSON('templates.json', templates);
    return true;
  }
  return false;
}

function exportTemplate(id) {
  const templates = getTemplates();
  return templates.find(t => t.id === id) || null;
}

module.exports = { getTemplates, getCategories, getFavorites, toggleFavorite, updateTemplate, exportTemplate };
```

- [ ] **Step 2: Verify no reference breakage**

The existing `getTemplates()` function is called by `ipc-handlers.js` and `behavior-scheduler.js` (via IPC). The old function returned array of `{ category, text }` objects. The new function returns the full template objects. Check:

- `ipc-handlers.js` `templates:list` handler: currently calls `getTemplates()`. Need to update in Task 5.
- `behavior-scheduler.js`: calls `ipcRenderer.invoke('templates:list')` and expects `[{ category, text }, ...]`. The `text` field still exists in new objects, and `category` still exists. Compatible.

- [ ] **Step 3: Commit**

```bash
git add src/main/templates.js
git commit -m "feat(templates): 100 curated Chinese prompt templates with 8 categories"
```

---

### Task 3: Update window-manager.js — Add templates window

**Files:**
- Modify: `src/main/window-manager.js`

- [ ] **Step 1: Add templatesWindow variable and createTemplatesWindow function**

In `src/main/window-manager.js`, add `templatesWindow` variable next to the other window variables (after line 7, `let historyWindow = null;`):

```js
let templatesWindow = null;
```

Add the `createTemplatesWindow` function before the `getPetWindow` line (before line 118):

```js
function createTemplatesWindow() {
  if (templatesWindow && !templatesWindow.isDestroyed()) {
    templatesWindow.focus();
    return templatesWindow;
  }

  templatesWindow = new BrowserWindow({
    width: 680,
    height: 520,
    minWidth: 500,
    minHeight: 400,
    frame: true,
    resizable: true,
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false
    }
  });

  templatesWindow.loadFile(path.join(__dirname, '..', 'renderer', 'templates', 'index.html'));
  templatesWindow.on('closed', () => { templatesWindow = null; });
  templatesWindow.setMenu(null);

  return templatesWindow;
}
```

Add `getTemplatesWindow` to the exports at line 121:

```js
module.exports = { createPetWindow, resizePetWindow, createChatWindow, createSettingsWindow, createHistoryWindow, createTemplatesWindow, getPetWindow, getChatWindow };
```

- [ ] **Step 3: Commit**

```bash
git add src/main/window-manager.js
git commit -m "feat(window): add createTemplatesWindow for template pack"
```

---

### Task 4: Create templates window UI files

**Files:**
- Create: `src/renderer/templates/index.html`
- Create: `src/renderer/templates/styles.css`
- Create: `src/renderer/templates/templates-ui.js`

- [ ] **Step 1: Create index.html**

```html
<!-- src/renderer/templates/index.html -->
<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<link rel="stylesheet" href="styles.css">
</head>
<body>
  <div id="templates-container">
    <!-- 标题栏 -->
    <div id="titlebar">
      <span class="titlebar-icon">📦</span>
      <span class="titlebar-text">提示词模板包</span>
      <span class="titlebar-count">100条精选</span>
    </div>

    <!-- 搜索栏 -->
    <div id="search-bar">
      <input type="text" id="search-input" placeholder="🔍 搜索模板...（按标题、内容、标签匹配）">
    </div>

    <!-- 分类 Tab -->
    <div id="category-tabs">
      <!-- JS 动态生成 -->
    </div>

    <!-- 卡片网格 -->
    <div id="cards-grid">
      <!-- JS 动态生成 -->
    </div>

    <!-- 状态栏 -->
    <div id="statusbar">
      <span id="status-count">共 100 条模板</span>
      <span id="status-filter"></span>
    </div>
  </div>

  <!-- 预览/编辑弹窗 (隐藏) -->
  <div id="modal-overlay" class="hidden">
    <div id="modal-content">
      <div id="modal-header">
        <span id="modal-category"></span>
        <span id="modal-title"></span>
        <button id="modal-close">✕</button>
      </div>
      <div id="modal-body">
        <div id="modal-text"></div>
        <textarea id="modal-textarea" class="hidden"></textarea>
      </div>
      <div id="modal-footer">
        <button id="modal-use" class="btn btn-primary">🤖 使用</button>
        <button id="modal-copy" class="btn btn-secondary">📋 复制</button>
        <button id="modal-edit" class="btn btn-secondary">✏️ 编辑</button>
        <button id="modal-save" class="btn btn-primary hidden">💾 保存</button>
        <button id="modal-cancel-edit" class="btn btn-secondary hidden">取消</button>
        <button id="modal-close-btn" class="btn btn-secondary">关闭</button>
      </div>
    </div>
  </div>

  <script src="./templates-ui.js"></script>
</body>
</html>
```

- [ ] **Step 2: Create styles.css**

```css
/* src/renderer/templates/styles.css */
:root {
  --bg: #1e1e2e; --surface: #313244; --text: #cdd6f4;
  --accent: #cba6f7; --border: #45475a; --danger: #f38ba8;
  --subtext: #a6adc8; --success: #a6e3a1;
}
* { margin: 0; padding: 0; box-sizing: border-box; }
body {
  font-family: -apple-system, "Microsoft YaHei", sans-serif;
  background: var(--bg); color: var(--text);
  height: 100vh; overflow: hidden;
}

#templates-container {
  display: flex; flex-direction: column; height: 100vh;
}

/* 标题栏 */
#titlebar {
  display: flex; align-items: center; padding: 10px 16px;
  background: var(--surface); border-bottom: 1px solid var(--border);
}
.titlebar-icon { font-size: 18px; margin-right: 8px; }
.titlebar-text { font-size: 14px; font-weight: 600; flex: 1; }
.titlebar-count { font-size: 11px; color: var(--subtext); background: var(--bg); padding: 2px 8px; border-radius: 4px; }

/* 搜索栏 */
#search-bar { padding: 10px 16px; }
#search-input {
  width: 100%; background: var(--surface); color: var(--text);
  border: 1px solid var(--border); padding: 7px 12px;
  border-radius: 8px; font-size: 13px; outline: none;
}
#search-input:focus { border-color: var(--accent); }

/* 分类Tab */
#category-tabs {
  display: flex; gap: 4px; padding: 0 16px 8px;
  flex-wrap: wrap; border-bottom: 1px solid var(--border);
}
.cat-tab {
  padding: 4px 10px; border-radius: 6px; font-size: 12px;
  cursor: pointer; background: transparent; color: var(--subtext);
  border: 1px solid transparent; white-space: nowrap;
  transition: all 0.15s;
}
.cat-tab:hover { background: var(--surface); }
.cat-tab.active { background: var(--accent); color: #1e1e2e; font-weight: 600; }
.cat-tab.fav-tab { margin-left: auto; }

/* 卡片网格 */
#cards-grid {
  flex: 1; overflow-y: auto; padding: 10px 16px;
  display: grid; grid-template-columns: 1fr 1fr; gap: 10px;
  align-content: start;
}

/* 卡片 */
.card {
  background: var(--surface); border-radius: 10px; padding: 12px;
  border: 1px solid var(--border); cursor: default;
  transition: border-color 0.15s;
}
.card:hover { border-color: var(--accent); }
.card-header {
  display: flex; justify-content: space-between; align-items: start;
  margin-bottom: 6px;
}
.card-category {
  font-size: 10px; padding: 1px 8px; border-radius: 4px;
  color: #1e1e2e; font-weight: 600;
}
.card-fav {
  font-size: 14px; cursor: pointer; background: none; border: none;
  color: #6c7086; padding: 0 2px;
}
.card-fav.active { color: #f9e2af; }
.card-title {
  color: var(--text); font-size: 13px; font-weight: 600;
  margin-bottom: 4px; line-height: 1.3;
}
.card-preview {
  color: var(--subtext); font-size: 11px; line-height: 1.5;
  margin-bottom: 8px;
  display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical;
  overflow: hidden;
}
.card-actions {
  display: flex; gap: 4px; align-items: center;
}
.card-actions .btn {
  padding: 3px 8px; border-radius: 5px; font-size: 11px;
  cursor: pointer; border: 1px solid var(--border);
  background: transparent; color: var(--text);
  white-space: nowrap;
}
.card-actions .btn:hover { background: var(--surface); }
.card-actions .btn-use { background: var(--accent); color: #1e1e2e; border-color: var(--accent); font-weight: 600; }
.card-actions .btn-use:hover { background: #b4a0e8; }
.card-actions .btn-icon { padding: 3px 6px; font-size: 13px; }
.card-actions .spacer { flex: 1; }

/* 状态栏 */
#statusbar {
  display: flex; justify-content: space-between; padding: 6px 16px;
  background: var(--surface); border-top: 1px solid var(--border);
  font-size: 11px; color: var(--subtext);
}

/* 弹窗 */
#modal-overlay {
  position: fixed; top: 0; left: 0; right: 0; bottom: 0;
  background: rgba(0,0,0,0.6); display: flex; align-items: center;
  justify-content: center; z-index: 100;
}
#modal-content {
  background: var(--surface); border-radius: 12px; width: 500px;
  max-height: 80vh; display: flex; flex-direction: column;
  border: 1px solid var(--border);
}
#modal-header {
  display: flex; align-items: center; gap: 10px;
  padding: 14px 16px; border-bottom: 1px solid var(--border);
}
#modal-header span:first-child {
  font-size: 10px; padding: 2px 8px; border-radius: 4px;
  color: #1e1e2e; font-weight: 600;
}
#modal-title { font-size: 14px; font-weight: 600; flex: 1; }
#modal-close {
  background: none; border: none; color: var(--subtext);
  font-size: 16px; cursor: pointer; padding: 2px 6px;
}
#modal-close:hover { color: var(--text); }
#modal-body { padding: 16px; flex: 1; overflow-y: auto; }
#modal-text {
  color: var(--text); font-size: 13px; line-height: 1.8;
  white-space: pre-wrap;
}
#modal-textarea {
  width: 100%; height: 200px; background: var(--bg); color: var(--text);
  border: 1px solid var(--accent); border-radius: 8px; padding: 12px;
  font-size: 13px; line-height: 1.6; font-family: inherit; resize: vertical;
}
#modal-footer {
  display: flex; gap: 6px; padding: 12px 16px;
  border-top: 1px solid var(--border); justify-content: flex-end;
}
.hidden { display: none !important; }

.btn {
  padding: 5px 12px; border-radius: 6px; font-size: 12px;
  cursor: pointer; border: 1px solid var(--border);
  background: transparent; color: var(--text);
}
.btn:hover { background: var(--surface); }
.btn-primary { background: var(--accent); color: #1e1e2e; border-color: var(--accent); }
.btn-primary:hover { background: #b4a0e8; }
.btn-secondary { background: transparent; color: var(--text); }

.empty-state { 
  text-align: center; padding: 40px; color: #6c7086;
  grid-column: 1 / -1;
}
```

- [ ] **Step 3: Create templates-ui.js**

```js
// src/renderer/templates/templates-ui.js
const { ipcRenderer } = require('electron');

const searchInput = document.getElementById('search-input');
const categoryTabs = document.getElementById('category-tabs');
const cardsGrid = document.getElementById('cards-grid');
const statusCount = document.getElementById('status-count');
const statusFilter = document.getElementById('status-filter');

// Modal elements
const modalOverlay = document.getElementById('modal-overlay');
const modalCategory = document.getElementById('modal-header').querySelector('span');
const modalTitle = document.getElementById('modal-title');
const modalText = document.getElementById('modal-text');
const modalTextarea = document.getElementById('modal-textarea');
const modalUse = document.getElementById('modal-use');
const modalCopy = document.getElementById('modal-copy');
const modalEdit = document.getElementById('modal-edit');
const modalSave = document.getElementById('modal-save');
const modalCancelEdit = document.getElementById('modal-cancel-edit');

let allTemplates = [];
let categories = [];
let favoriteIds = [];
let currentCategory = '全部';
let currentModalTpl = null;
let isEditing = false;

// 分类颜色映射
const CAT_COLORS = {
  '职场办公': '#cba6f7', '内容创作': '#f38ba8', '编程开发': '#89b4fa',
  '学习成长': '#a6e3a1', '创意设计': '#f9e2af', '商业营销': '#fab387',
  '思维工具': '#94e2d5', '角色扮演': '#b4befe'
};
const CAT_ICONS = {
  '职场办公': '🏢', '内容创作': '✍️', '编程开发': '💻',
  '学习成长': '📚', '创意设计': '🎨', '商业营销': '💼',
  '思维工具': '🧠', '角色扮演': '🎭'
};

async function loadData() {
  allTemplates = await ipcRenderer.invoke('templates:list');
  categories = await ipcRenderer.invoke('templates:getCategories');
  favoriteIds = await ipcRenderer.invoke('templates:getFavorites');
  // 合入收藏状态
  allTemplates.forEach(t => { t.isFavorite = favoriteIds.includes(t.id); });
  renderCategoryTabs();
  renderCards();
}

function renderCategoryTabs() {
  const tabs = [{ id: '全部', icon: '📋' }];
  categories.forEach(c => tabs.push(c));
  tabs.push({ id: '收藏', icon: '⭐' });

  categoryTabs.innerHTML = tabs.map(tab => {
    const isActive = currentCategory === tab.id;
    const cls = `cat-tab${isActive ? ' active' : ''}${tab.id === '收藏' ? ' fav-tab' : ''}`;
    return `<span class="${cls}" data-cat="${tab.id}">${tab.icon || ''} ${tab.id}</span>`;
  }).join('');

  categoryTabs.querySelectorAll('.cat-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      currentCategory = tab.dataset.cat;
      renderCategoryTabs();
      renderCards();
    });
  });
}

function renderCards() {
  const query = searchInput.value.toLowerCase();
  let filtered = allTemplates;

  // 分类过滤
  if (currentCategory === '收藏') {
    filtered = filtered.filter(t => favoriteIds.includes(t.id));
  } else if (currentCategory !== '全部') {
    filtered = filtered.filter(t => t.category === currentCategory);
  }

  // 搜索过滤
  if (query) {
    filtered = filtered.filter(t =>
      t.title.toLowerCase().includes(query) ||
      t.text.toLowerCase().includes(query) ||
      (t.tags && t.tags.some(tag => tag.toLowerCase().includes(query)))
    );
  }

  if (filtered.length === 0) {
    cardsGrid.innerHTML = '<div class="empty-state">没有匹配的模板<br><small>试试其他关键词或分类</small></div>';
  } else {
    cardsGrid.innerHTML = filtered.map(tpl => {
      const displayText = tpl.customText || tpl.text;
      const catColor = CAT_COLORS[tpl.category] || '#cba6f7';
      const catIcon = CAT_ICONS[tpl.category] || '';
      const isFav = favoriteIds.includes(tpl.id);
      const edited = tpl.customText ? ' ✏️' : '';

      return `
        <div class="card" data-id="${tpl.id}">
          <div class="card-header">
            <span class="card-category" style="background:${catColor}">${catIcon} ${tpl.category}</span>
            <button class="card-fav${isFav ? ' active' : ''}" data-id="${tpl.id}" title="收藏">${isFav ? '⭐' : '☆'}</button>
          </div>
          <div class="card-title">${escapeHtml(tpl.title)}${edited}</div>
          <div class="card-preview">${escapeHtml(displayText)}</div>
          <div class="card-actions">
            <button class="btn btn-use use-btn" data-id="${tpl.id}">🤖 使用</button>
            <button class="btn btn-icon copy-btn" data-id="${tpl.id}" title="复制">📋</button>
            <button class="btn btn-icon preview-btn" data-id="${tpl.id}" title="预览">👁</button>
            <button class="btn btn-icon edit-btn" data-id="${tpl.id}" title="编辑">✏️</button>
            <span class="spacer"></span>
            <button class="btn btn-icon export-btn" data-id="${tpl.id}" title="导出">📤</button>
          </div>
        </div>
      `;
    }).join('');

    bindCardEvents();
  }

  statusCount.textContent = `共 ${filtered.length} 条模板`;
  statusFilter.textContent = currentCategory === '全部' ? '' : `当前：${currentCategory}`;
}

function bindCardEvents() {
  cardsGrid.querySelectorAll('.card-fav').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      toggleFavorite(btn.dataset.id);
    });
  });
  cardsGrid.querySelectorAll('.use-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      useTemplate(btn.dataset.id);
    });
  });
  cardsGrid.querySelectorAll('.copy-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      copyTemplate(btn.dataset.id);
    });
  });
  cardsGrid.querySelectorAll('.preview-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      openPreview(btn.dataset.id);
    });
  });
  cardsGrid.querySelectorAll('.edit-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      openPreview(btn.dataset.id, true);
    });
  });
  cardsGrid.querySelectorAll('.export-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      exportTemplate(btn.dataset.id);
    });
  });
}

async function toggleFavorite(id) {
  const isNowFav = await ipcRenderer.invoke('templates:toggleFavorite', id);
  if (isNowFav) {
    favoriteIds.push(id);
  } else {
    favoriteIds = favoriteIds.filter(fid => fid !== id);
  }
  allTemplates.forEach(t => { t.isFavorite = favoriteIds.includes(t.id); });
  renderCards();
}

function useTemplate(id) {
  const tpl = allTemplates.find(t => t.id === id);
  if (tpl) {
    const text = tpl.customText || tpl.text;
    ipcRenderer.send('chat:openWithPrompt', { text: text, targetPlatform: 'deepseek' });
  }
}

function copyTemplate(id) {
  const tpl = allTemplates.find(t => t.id === id);
  if (tpl) {
    const text = tpl.customText || tpl.text;
    navigator.clipboard.writeText(text);
  }
}

function openPreview(id, editMode = false) {
  const tpl = allTemplates.find(t => t.id === id);
  if (!tpl) return;

  currentModalTpl = tpl;
  isEditing = editMode;
  const catColor = CAT_COLORS[tpl.category] || '#cba6f7';
  const catIcon = CAT_ICONS[tpl.category] || '';

  modalCategory.textContent = `${catIcon} ${tpl.category}`;
  modalCategory.style.background = catColor;
  modalTitle.textContent = tpl.title;

  const displayText = tpl.customText || tpl.text;
  modalText.textContent = displayText;
  modalTextarea.value = displayText;

  updateModalMode();
  modalOverlay.classList.remove('hidden');
  modalTextarea.focus();
}

function updateModalMode() {
  if (isEditing) {
    modalText.classList.add('hidden');
    modalTextarea.classList.remove('hidden');
    modalUse.classList.add('hidden');
    modalCopy.classList.add('hidden');
    modalEdit.classList.add('hidden');
    modalSave.classList.remove('hidden');
    modalCancelEdit.classList.remove('hidden');
  } else {
    modalText.classList.remove('hidden');
    modalTextarea.classList.add('hidden');
    modalUse.classList.remove('hidden');
    modalCopy.classList.remove('hidden');
    modalEdit.classList.remove('hidden');
    modalSave.classList.add('hidden');
    modalCancelEdit.classList.add('hidden');
  }
}

function closeModal() {
  modalOverlay.classList.add('hidden');
  currentModalTpl = null;
  isEditing = false;
}

async function saveEdit() {
  if (!currentModalTpl) return;
  const newText = modalTextarea.value.trim();
  if (!newText) return;

  await ipcRenderer.invoke('templates:update', currentModalTpl.id, newText);
  const tpl = allTemplates.find(t => t.id === currentModalTpl.id);
  if (tpl) tpl.customText = newText;

  isEditing = false;
  updateModalMode();
  renderCards();
}

// 弹窗事件
modalUse.addEventListener('click', () => {
  if (currentModalTpl) useTemplate(currentModalTpl.id);
  closeModal();
});
modalCopy.addEventListener('click', () => {
  if (currentModalTpl) copyTemplate(currentModalTpl.id);
});
modalEdit.addEventListener('click', () => {
  isEditing = true;
  updateModalMode();
  modalTextarea.focus();
});
modalSave.addEventListener('click', saveEdit);
modalCancelEdit.addEventListener('click', () => {
  isEditing = false;
  updateModalMode();
});
document.getElementById('modal-close').addEventListener('click', closeModal);
document.getElementById('modal-close-btn').addEventListener('click', closeModal);
modalOverlay.addEventListener('click', (e) => {
  if (e.target === modalOverlay) closeModal();
});

// 搜索
searchInput.addEventListener('input', () => renderCards());

// 快捷键
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !modalOverlay.classList.contains('hidden')) {
    closeModal();
  }
  if (e.key === 'f' && e.ctrlKey) {
    e.preventDefault();
    searchInput.focus();
  }
});

function exportTemplate(id) {
  const tpl = allTemplates.find(t => t.id === id);
  if (tpl) {
    const data = JSON.stringify(tpl, null, 2);
    ipcRenderer.invoke('templates:export', data);
  }
}

function escapeHtml(str) {
  if (!str) return '';
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

loadData();
```

- [ ] **Step 4: Commit**

```bash
git add src/renderer/templates/
git commit -m "feat(ui): add templates window with cards, search, modal, edit"
```

---

### Task 5: Add IPC handlers for template pack

**Files:**
- Modify: `src/main/ipc-handlers.js`

- [ ] **Step 1: Add require for new templates functions at top**

At the top of `src/main/ipc-handlers.js`, update the require line (line 7):

```js
const { getTemplates, getCategories, getFavorites, toggleFavorite, updateTemplate, exportTemplate } = require('./templates');
```

Replace the existing `const { getTemplates } = require('./templates');` line.

- [ ] **Step 2: Add require for createTemplatesWindow**

Update the window-manager require line (line 5) to include `createTemplatesWindow`:

```js
const { createChatWindow, createSettingsWindow, createHistoryWindow, createTemplatesWindow, getPetWindow, getChatWindow } = require('./window-manager');
```

- [ ] **Step 3: Add new IPC handlers**

After the `window:openHistory` handler (after line 96 now), add:

```js
  ipcMain.on('window:openTemplates', () => {
    createTemplatesWindow();
  });

  // Templates pack
  ipcMain.handle('templates:list', async () => {
    const templates = getTemplates();
    const favs = getFavorites();
    return templates.map(t => ({
      ...t,
      isFavorite: favs.includes(t.id)
    }));
  });

  ipcMain.handle('templates:getCategories', async () => {
    return getCategories();
  });

  ipcMain.handle('templates:getFavorites', async () => {
    return getFavorites();
  });

  ipcMain.handle('templates:toggleFavorite', async (event, id) => {
    return toggleFavorite(id);
  });

  ipcMain.handle('templates:update', async (event, id, customText) => {
    return updateTemplate(id, customText);
  });

  ipcMain.handle('templates:export', async (event, data) => {
    const result = await dialog.showSaveDialog({
      defaultPath: 'template-export.json',
      filters: [{ name: 'JSON', extensions: ['json'] }, { name: 'All Files', extensions: ['*'] }]
    });
    if (!result.canceled && result.filePath) {
      fs.writeFileSync(result.filePath, data, 'utf-8');
      return result.filePath;
    }
    return null;
  });
```

- [ ] **Step 4: Update existing templates:list handler**

The existing `templates:list` handler at line ~199 currently returns `getTemplates()` (old format). The new handler above replaces it. Remove the old one to avoid duplicates.

Old code to remove:
```js
  ipcMain.handle('templates:list', async () => {
    return getTemplates();
  });
```

- [ ] **Step 5: Commit**

```bash
git add src/main/ipc-handlers.js
git commit -m "feat(ipc): add template pack handlers (list, favorites, update, export)"
```

---

### Task 6: Update tray.js — Add template pack menu entry

**Files:**
- Modify: `src/main/tray.js`

- [ ] **Step 1: Add createTemplatesWindow to require**

Update the require line (line 4):
```js
const { createSettingsWindow, createHistoryWindow, createTemplatesWindow } = require('./window-manager');
```

- [ ] **Step 2: Add menu item**

In the context menu template array (around line 18-19), add after the history line:

```js
      { label: '📦 模板包', click: () => createTemplatesWindow() },
```

Full updated context:
```js
      { label: `🐱 当前: 像素${skinName}`, enabled: false },
      { type: 'separator' },
      { label: '⚙️ 设置...', click: () => createSettingsWindow() },
      { label: '📋 提示词历史', click: () => createHistoryWindow() },
      { label: '📦 模板包', click: () => createTemplatesWindow() },
      { type: 'separator' },
```

- [ ] **Step 3: Commit**

```bash
git add src/main/tray.js
git commit -m "feat(tray): add template pack menu entry"
```

---

### Task 7: Update settings — Add "open templates" button

**Files:**
- Modify: `src/renderer/settings/index.html`
- Modify: `src/renderer/settings/settings-ui.js`

- [ ] **Step 1: Add button in the data management tab**

In `src/renderer/settings/index.html`, in the data tab section (line 121-124), add a button before the export button:

```html
      <div class="tab" id="tab-data">
        <h3>数据管理</h3>
        <button id="btn-open-templates" class="btn btn-secondary" style="margin-bottom:8px">📦 打开模板包</button>
        <button id="btn-export" class="btn btn-secondary">📤 导出提示词历史</button>
        <button id="btn-clear" class="btn btn-danger">🗑 清除所有历史</button>
        <p class="hint" style="margin-top:16px">数据存储在本地，不会上传到任何服务器。</p>
      </div>
```

- [ ] **Step 2: Add click handler in settings-ui.js**

In `src/renderer/settings/settings-ui.js`, add after the `btn-export` handler (around line 84):

```js
document.getElementById('btn-open-templates').addEventListener('click', () => {
  ipcRenderer.send('window:openTemplates');
});
```

- [ ] **Step 3: Commit**

```bash
git add src/renderer/settings/index.html src/renderer/settings/settings-ui.js
git commit -m "feat(settings): add open templates button in data tab"
```

---

### Task 8: Integration test — Verify end-to-end

**Files:**
- None (manual verification)

- [ ] **Step 1: Run the app**

```bash
npm start
```

- [ ] **Step 2: Verify template pack window opens**

From the tray menu, click "📦 模板包". Verify:
- Window opens at 680×520
- 100 templates displayed in 2-column grid
- 10 category tabs (全部 + 8 categories + 收藏)
- Search works (filter by title/content/tag)
- Status bar shows correct count

- [ ] **Step 3: Verify card interactions**

- Click ⭐/☆ on a card → favorite toggles, star updates
- Click "🤖 使用" → chat window opens with template text pre-filled
- Click "📋" → template copied to clipboard
- Click "👁" → preview modal opens with full text
- Click "✏️" in modal → edit mode, change text, save
- Click "📤" → save dialog appears

- [ ] **Step 4: Verify favorites persistence**

- Favorite a few templates
- Close and reopen the templates window
- Favorites should still be marked

- [ ] **Step 5: Verify settings integration**

Open Settings → Data Management tab → click "📦 打开模板包" → templates window opens

- [ ] **Step 6: Run existing tests to ensure no regression**

```bash
npm test
```

Expected: all 4 existing tests pass (storage, state-machine, api-client, templates).

- [ ] **Step 7: Commit if any fixes were needed, otherwise done**

```bash
git add .
git commit -m "test: verify template pack end-to-end integration"
```
