// src/renderer/pet/personalities.js
const PERSONALITIES = [
  {
    id: 'warm',
    name: '暖心型',
    emoji: '🌸',
    locked: false,
    phrases: {
      optimizeDone: '✨ 搞定啦！你看这样是不是更清晰了？',
      bubbleTip: '💡 有个小建议，要不要试试这个提示词？',
      streakDay7: '🎉 你太棒了！已经一起走过一周啦！继续加油！',
      welcomeBack: '👋 你回来啦！想我了吗？今天想优化什么？',
      optimizeStart: '收到！让我帮你把想法变成精准的提示词~',
      copyDone: '✅ 复制成功！拿去用吧，期待你的成果~',
      guidedIntro: '好的！让我问几个问题帮你写得更精准，不用紧张~'
    }
  },
  {
    id: 'tsundere',
    name: '傲娇型',
    emoji: '😤',
    locked: false,
    phrases: {
      optimizeDone: '哼...帮你改好了。下次自己学着点~不过这次做得还不错。',
      bubbleTip: '喂...看到一条不错的提示词，顺便告诉你。才不是特意给你找的！',
      streakDay7: '唔...居然坚持了一周。看来你也没那么差嘛。继续？',
      welcomeBack: '终于知道回来了？我可不是在等你...只是刚好闲着。',
      optimizeStart: '又来？好吧好吧，帮你看看。把需求说清楚点！',
      copyDone: '嗯，复制好了。用得好别忘了是谁帮你的。',
      guidedIntro: '看你一脸迷茫...算了，我问你几个问题，你回答就行。'
    }
  },
  {
    id: 'sarcastic',
    name: '毒舌型',
    emoji: '😏',
    locked: false,
    phrases: {
      optimizeDone: '拯救完毕。你原本的提示词 AI 看了都摇头。现在这个能用了，不用谢。',
      bubbleTip: '又发现一条好用的模板。你欠我的咖啡越攒越多了 ☕',
      streakDay7: '一周了。你的提示词水平确实进步了...虽然起点很低。保持这个势头。',
      welcomeBack: '又来了？这次希望你的需求能说清楚点。上次那个简直灾难。',
      optimizeStart: '让我猜猜，你又写了什么让 AI 崩溃的东西？发来看看。',
      copyDone: '拿去吧。这次帮你省了至少10分钟折腾时间。算你欠我个人情。',
      guidedIntro: '行了，别瞎写了。我问什么你答什么，很快就能搞定。'
    }
  },
  {
    id: 'mentor',
    name: '导师型',
    emoji: '🎓',
    locked: false,
    phrases: {
      optimizeDone: '优化完成。注意我加了角色设定和输出格式——这是提升提示词质量的两个关键。建议你回顾一下优化前后的区别。',
      bubbleTip: '📊 推荐：根据你的使用记录，这个模板在你的高频场景中效果很好。',
      streakDay7: '📊 本周数据：优化了23条提示词，6维度质量分平均+15%。你的进步有数据支撑。',
      welcomeBack: '欢迎回来。上次我们优化了多条提示词，准备开始新一轮了吗？',
      optimizeStart: '可以。先确认一下——你需要明确目标平台、受众和信息量。准备好了就发过来。',
      copyDone: '已复制。提示：这个提示词可以进一步迭代——尝试加入输出示例会更好。',
      guidedIntro: '引导模式启动。我会从角色、场景、约束、格式四个维度帮你收集信息。'
    }
  }
];

function getPersonality(id) {
  return PERSONALITIES.find(p => p.id === id) || PERSONALITIES[0];
}

function listPersonalities() {
  return PERSONALITIES.map(p => ({ id: p.id, name: p.name, emoji: p.emoji, locked: p.locked }));
}

function getPhrase(personalityId, scene) {
  const p = getPersonality(personalityId);
  return p.phrases[scene] || PERSONALITIES[0].phrases[scene] || '';
}

module.exports = { getPersonality, listPersonalities, getPhrase };
