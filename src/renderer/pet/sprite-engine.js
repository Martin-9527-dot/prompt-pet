// src/renderer/pet/sprite-engine.js
// 像素精灵引擎 — 多皮肤支持

const SPRITE_SIZE = 48;
const PETS = {};

// =========== 皮肤定义 ===========

function definePet(name, config) {
  PETS[name] = config;
}

// 幽灵（默认）
// Pixiu（默认IP形象：像素陨石人）
definePet('pixiu', {
  name: 'Pixiu',
  colors: { body: '#3d3d5c', bodyDark: '#2a2a40', eye: '#ffffff', eyeLight: '#00ff88', mouth: '#00ff88', zzz: '#f9e2af', body2: '#00ff88', body3: '#1e1e30' },
  draw: 'pixiu'
});

definePet('ghost', {
  name: '幽灵',
  colors: { body: '#cba6f7', bodyDark: '#b08ae0', eye: '#1e1e2e', eyeLight: '#ffffff', mouth: '#45475a', zzz: '#f9e2af', body2: '#cba6f7' },
  draw: 'ghost'
});

// 黑猫
definePet('cat', {
  name: '黑猫',
  colors: { body: '#3b3b4d', bodyDark: '#2a2a38', eye: '#f5e56c', eyeLight: '#ffffff', mouth: '#f38ba8', zzz: '#f9e2af', body2: '#3b3b4d' },
  draw: 'cat'
});

// 柴犬
definePet('dog', {
  name: '柴犬',
  colors: { body: '#f4a852', bodyDark: '#e08a2e', eye: '#1e1e2e', eyeLight: '#ffffff', mouth: '#6b3a2a', zzz: '#f9e2af', body2: '#fce4c8' },
  draw: 'dog'
});

// 机器人
definePet('robot', {
  name: '机器人',
  colors: { body: '#8cb6d6', bodyDark: '#5a8db5', eye: '#00ff88', eyeLight: '#ccffee', mouth: '#1e1e2e', zzz: '#00ff88', body2: '#d4e8f5' },
  draw: 'robot'
});

// 小鸟
definePet('bird', {
  name: '小鸟',
  colors: { body: '#f56c6c', bodyDark: '#d94a4a', eye: '#1e1e2e', eyeLight: '#ffffff', mouth: '#ffaa00', zzz: '#f9e2af', body2: '#fcd4d4' },
  draw: 'bird'
});

// 熊猫
definePet('panda', {
  name: '熊猫',
  colors: { body: '#f0f0f0', bodyDark: '#dddddd', eye: '#1e1e2e', eyeLight: '#ffffff', mouth: '#6b3a2a', zzz: '#f9e2af', body2: '#1e1e2e' },
  draw: 'panda'
});

// 史莱姆
definePet('slime', {
  name: '史莱姆',
  colors: { body: '#80e080', bodyDark: '#50b850', eye: '#1e1e2e', eyeLight: '#ffffff', mouth: '#3a6b3a', zzz: '#f9e2af', body2: '#b8f0b8' },
  draw: 'slime'
});

// 小恐龙
definePet('dragon', {
  name: '小恐龙',
  colors: { body: '#5cb878', bodyDark: '#3a8040', eye: '#1e1e2e', eyeLight: '#ffffff', mouth: '#f9e2af', zzz: '#f9e2af', body2: '#8cdca0' },
  draw: 'dragon'
});

// 小忍者
definePet('ninja', {
  name: '小忍者',
  colors: { body: '#3b3b4d', bodyDark: '#1e1e2e', eye: '#f5e56c', eyeLight: '#ffffff', mouth: '#cba6f7', zzz: '#f9e2af', body2: '#8b0000' },
  draw: 'ninja'
});

// 小狐狸
definePet('fox', {
  name: '小狐狸',
  colors: { body: '#f08a4b', bodyDark: '#d4652a', eye: '#1e1e2e', eyeLight: '#ffffff', mouth: '#fce4c8', zzz: '#f9e2af', body2: '#fce4c8', body3: '#ffffff' },
  draw: 'fox'
});

// 小企鹅
definePet('penguin', {
  name: '小企鹅',
  colors: { body: '#3b3b4d', bodyDark: '#1e1e2e', eye: '#1e1e2e', eyeLight: '#ffffff', mouth: '#fab387', zzz: '#f9e2af', body2: '#f0f0f0', body3: '#f9e2af' },
  draw: 'penguin'
});

// =========== 各皮肤绘制函数 ===========

function drawGhostPixels(state, frameIndex, c) {
  const s = SPRITE_SIZE;
  const pixels = new Array(s * s).fill(null);
  const cx = 24, cy = 22, rx = 18, ry = 18;

  for (let y = 0; y < s; y++) {
    for (let x = 0; x < s; x++) {
      const d = ((x - cx) * (x - cx)) / (rx * rx) + ((y - cy) * (y - cy)) / (ry * ry);
      if (d <= 1.0 && y < 36) pixels[y * s + x] = y > cy + 4 ? c.bodyDark : c.body;
      if (y >= 34 && y < 44 && d <= 1.3) {
        const wave = Math.sin(x * 0.4 + frameIndex * 0.5) * 3;
        if (y < 36 + wave) pixels[y * s + x] = c.body;
      }
    }
  }
  drawCommonFeatures(pixels, state, frameIndex, c);
  return pixels;
}

function drawCatPixels(state, frameIndex, c) {
  const s = SPRITE_SIZE;
  const pixels = new Array(s * s).fill(null);
  const cx = 24, cy = 22, rx = 17, ry = 16;

  for (let y = 0; y < s; y++) {
    for (let x = 0; x < s; x++) {
      const d = ((x - cx) * (x - cx)) / (rx * rx) + ((y - cy) * (y - cy)) / (ry * ry);
      if (d <= 1.0 && y < 38) {
        const color = y > cy + 2 ? c.bodyDark : c.body;
        pixels[y * s + x] = color;
      }
      // 身体
      if (y >= 36 && y < 44 && d <= 1.3) {
        const wave = Math.sin(x * 0.35 + frameIndex * 0.5) * 2.5;
        if (y < 38 + wave) pixels[y * s + x] = c.body;
      }
    }
  }
  // 猫耳朵
  for (let y = 3; y <= 14; y++) {
    for (let x = 10; x <= 16; x++) {
      if (Math.abs(x - 13) + Math.abs(y - 7) < 8) pixels[y * s + x] = c.body;
    }
    for (let x = 32; x <= 38; x++) {
      if (Math.abs(x - 35) + Math.abs(y - 7) < 8) pixels[y * s + x] = c.body;
    }
  }
  drawCommonFeatures(pixels, state, frameIndex, c);
  return pixels;
}

function drawDogPixels(state, frameIndex, c) {
  const s = SPRITE_SIZE;
  const pixels = new Array(s * s).fill(null);
  const cx = 24, cy = 20, rx = 19, ry = 17;

  for (let y = 0; y < s; y++) {
    for (let x = 0; x < s; x++) {
      const d = ((x - cx) * (x - cx)) / (rx * rx) + ((y - cy) * (y - cy)) / (ry * ry);
      if (d <= 1.0 && y < 37) pixels[y * s + x] = y > cy + 5 ? c.bodyDark : c.body;
      if (y >= 35 && y < 44 && d <= 1.3) {
        const wave = Math.sin(x * 0.4 + frameIndex * 0.5) * 3;
        if (y < 37 + wave) pixels[y * s + x] = c.body;
      }
    }
  }
  // 耳朵（垂耳）
  for (let y = 3; y <= 13; y++) {
    for (let x = 6; x <= 14; x++) {
      if (Math.abs(x - 10) + Math.abs(y - 8) < 8) pixels[y * s + x] = c.bodyDark;
    }
    for (let x = 34; x <= 42; x++) {
      if (Math.abs(x - 38) + Math.abs(y - 8) < 8) pixels[y * s + x] = c.bodyDark;
    }
  }
  // 鼻口部（白色）
  for (let y = 24; y <= 34; y++) {
    for (let x = 16; x <= 32; x++) {
      if (((x - 24) * (x - 24)) / 60 + ((y - 29) * (y - 29)) / 22 < 1) {
        pixels[y * s + x] = c.body2;
      }
    }
  }
  drawCommonFeatures(pixels, state, frameIndex, c);
  return pixels;
}

function drawRobotPixels(state, frameIndex, c) {
  const s = SPRITE_SIZE;
  const pixels = new Array(s * s).fill(null);

  // 方形头部 + 天线
  for (let y = 4; y <= 34; y++) {
    for (let x = 8; x <= 40; x++) {
      const r = 8;
      const cx = (x < 24) ? 8 : (x > 24) ? 40 : 24;
      const cy = (y < 16) ? 4 : (y > 30) ? 34 : (y < 8) ? 4 : y;
      let inside = x >= 10 && x <= 38;
      if (y <= 12) inside = inside && (x >= 18 && x <= 30);
      if (y >= 28) inside = inside && (x >= 10 && x <= 38);
      if (inside) {
        pixels[y * s + x] = (y === 5 || y === 6) ? c.body2 : c.body;
        // 边缘高光
        if (x === 10 || x === 38 || y === 4 || (y >= 32 && y <= 34)) pixels[y * s + x] = c.bodyDark;
      }
    }
  }
  // 天线
  pixels[1 * s + 24] = c.bodyDark;
  pixels[2 * s + 24] = c.bodyDark;
  pixels[0 * s + 24] = c.zzz;
  // 身体
  for (let y = 34; y < 44; y++) {
    for (let x = 12; x <= 36; x++) {
      if (y < 36 + Math.sin(x * 0.6) * 2) pixels[y * s + x] = c.body;
    }
  }
  drawCommonFeatures(pixels, state, frameIndex, c);
  return pixels;
}

function drawBirdPixels(state, frameIndex, c) {
  const s = SPRITE_SIZE;
  const pixels = new Array(s * s).fill(null);
  const cx = 24, cy = 20, rx = 16, ry = 15;

  for (let y = 0; y < s; y++) {
    for (let x = 0; x < s; x++) {
      const d = ((x - cx) * (x - cx)) / (rx * rx) + ((y - cy) * (y - cy)) / (ry * ry);
      if (d <= 1.0 && y < 34) pixels[y * s + x] = y > cy + 3 ? c.bodyDark : c.body;
      // 身体
      if (y >= 32 && y < 44 && d <= 1.5) {
        const wave = Math.sin(x * 0.4 + frameIndex * 0.4) * 2;
        if (y < 34 + wave) pixels[y * s + x] = c.body;
      }
    }
  }
  // 鸟喙
  for (let y = 20; y <= 24; y++) {
    for (let x = 38; x <= 44; x++) {
      if (x - 38 + Math.abs(y - 22) < 4) pixels[y * s + x] = c.mouth;
    }
  }
  // 翅膀（随帧动画）
  const wingFlap = Math.sin(frameIndex * 0.6) * 4;
  for (let y = 14; y <= 26; y++) {
    for (let x = 4; x <= 12; x++) {
      if (y > 14 + wingFlap && Math.abs(x - 8) + Math.abs(y - 20) < 10) {
        pixels[y * s + x] = c.bodyDark;
      }
    }
  }
  drawCommonFeatures(pixels, state, frameIndex, c);
  return pixels;
}

function drawPandaPixels(state, frameIndex, c) {
  const s = SPRITE_SIZE;
  const pixels = new Array(s * s).fill(null);
  const cx = 24, cy = 20, rx = 19, ry = 18;

  for (let y = 0; y < s; y++) {
    for (let x = 0; x < s; x++) {
      const d = ((x - cx) * (x - cx)) / (rx * rx) + ((y - cy) * (y - cy)) / (ry * ry);
      if (d <= 1.0 && y < 36) pixels[y * s + x] = c.body;
      if (y >= 34 && y < 44 && d <= 1.3) {
        const wave = Math.sin(x * 0.4 + frameIndex * 0.5) * 2;
        if (y < 36 + wave) pixels[y * s + x] = c.body;
      }
    }
  }
  // 黑眼圈
  for (let y = 14; y <= 22; y++) {
    for (let x = 10; x <= 20; x++) {
      if (((x - 15) * (x - 15)) / 25 + ((y - 18) * (y - 18)) / 16 < 1) pixels[y * s + x] = c.body2;
    }
    for (let x = 28; x <= 38; x++) {
      if (((x - 33) * (x - 33)) / 25 + ((y - 18) * (y - 18)) / 16 < 1) pixels[y * s + x] = c.body2;
    }
  }
  // 黑耳朵
  for (let y = 2; y <= 12; y++) {
    for (let x = 8; x <= 16; x++) {
      if (Math.abs(x - 12) + Math.abs(y - 7) < 7) pixels[y * s + x] = c.body2;
    }
    for (let x = 32; x <= 40; x++) {
      if (Math.abs(x - 36) + Math.abs(y - 7) < 7) pixels[y * s + x] = c.body2;
    }
  }
  drawCommonFeatures(pixels, state, frameIndex, c);
  return pixels;
}

function drawSlimePixels(state, frameIndex, c) {
  const s = SPRITE_SIZE;
  const pixels = new Array(s * s).fill(null);

  // 半圆形（弹弹的）
  for (let y = 0; y < 44; y++) {
    for (let x = 0; x < s; x++) {
      const d = ((x - 24) * (x - 24)) / 380 + ((y - 16) * (y - 16)) / 500;
      const squish = Math.sin(frameIndex * 0.3) * 2;
      if (d < 1.0 + squish * 0.05) {
        if (y < 10) pixels[y * s + x] = c.body2;
        else if (y < 28) pixels[y * s + x] = c.body;
        else pixels[y * s + x] = c.bodyDark;
      }
    }
  }
  drawCommonFeatures(pixels, state, frameIndex, c);
  return pixels;
}

// =========== 眼神追踪 ===========
let lookDirX = 0, lookDirY = 0;

function setLookDirection(dx, dy) {
  lookDirX = Math.max(-1, Math.min(1, dx));
  lookDirY = Math.max(-1, Math.min(1, dy));
}

// =========== 通用面部特征 ===========

function drawCommonFeatures(pixels, state, frameIndex, c) {
  const s = SPRITE_SIZE;

  if (state === 'sneeze') {
    // 🤧 打喷嚏：紧闭眼 + 张嘴
    for (let x = 14; x <= 20; x++) pixels[18 * s + x] = c.eye;
    for (let x = 28; x <= 34; x++) pixels[18 * s + x] = c.eye;
    for (let y = 28; y <= 30; y++) {
      for (let x = 20; x <= 28; x++) {
        if (y === 28 || y === 30) pixels[y * s + x] = c.mouth;
      }
    }
  } else if (state === 'welcome') {
    // 👋 欢迎：大眼睛+大笑
    for (let y = 15; y <= 22; y++) {
      for (let x = 13; x <= 21; x++) pixels[y * s + x] = c.eye;
      for (let x = 27; x <= 35; x++) pixels[y * s + x] = c.eye;
    }
    pixels[16 * s + 15] = c.eyeLight; pixels[16 * s + 18] = c.eyeLight;
    pixels[16 * s + 29] = c.eyeLight; pixels[16 * s + 33] = c.eyeLight;
    for (let x = 19; x <= 29; x++) pixels[27 * s + x] = c.mouth;
    pixels[26 * s + 18] = c.mouth; pixels[26 * s + 30] = c.mouth;
    pixels[28 * s + 19] = c.mouth; pixels[28 * s + 29] = c.mouth;
  } else if (state === 'meditate') {
    // 打坐闭眼（横线）+ 灵气光环
    for (let x = 14; x <= 20; x++) pixels[19 * s + x] = c.eye;
    for (let x = 28; x <= 34; x++) pixels[19 * s + x] = c.eye;
    // 眉心光点
    pixels[8 * s + 24] = c.eyeLight;
    // 灵气光环（头顶一圈淡色像素）
    const auraAlpha = Math.sin(frameIndex * 0.3) * 0.5 + 0.5;
    const auraColor = state === 'meditate' ? c.body2 : null;
    if (auraColor) {
      for (let a = 0; a < 8; a++) {
        const ax = 24 + Math.round(Math.cos(a * Math.PI / 4 + frameIndex * 0.05) * 12);
        const ay = 10 + Math.round(Math.sin(a * Math.PI / 4 + frameIndex * 0.05) * 10);
        if (ax >= 0 && ax < s && ay >= 0 && ay < s) {
          if (!pixels[ay * s + ax]) pixels[ay * s + ax] = auraColor;
        }
      }
    }
  } else if (state === 'running') {
    // 🏃 奔跑：竖眼（坚定向前看）
    for (let y = 16; y <= 22; y++) {
      for (let x = 14; x <= 19; x++) pixels[y * s + x] = c.eye;
      for (let x = 29; x <= 34; x++) pixels[y * s + x] = c.eye;
    }
    pixels[17 * s + 15] = c.eyeLight;
    pixels[17 * s + 16] = c.eyeLight;
    pixels[17 * s + 30] = c.eyeLight;
    pixels[17 * s + 32] = c.eyeLight;
    // 张开的嘴
    for (let y = 28; y <= 30; y++) {
      for (let x = 21; x <= 27; x++) {
        if (y === 28 || y === 30) pixels[y * s + x] = c.mouth;
        if ((y === 29 && (x === 21 || x === 27))) pixels[y * s + x] = c.mouth;
      }
    }
  } else if (state === 'waving') {
    // 👋 挥手：大眼睛+笑脸
    for (let y = 15; y <= 22; y++) {
      for (let x = 13; x <= 21; x++) pixels[y * s + x] = c.eye;
      for (let x = 27; x <= 35; x++) pixels[y * s + x] = c.eye;
    }
    pixels[16 * s + 15] = c.eyeLight;
    pixels[16 * s + 16] = c.eyeLight;
    pixels[16 * s + 17] = c.eyeLight;
    pixels[16 * s + 29] = c.eyeLight;
    pixels[16 * s + 30] = c.eyeLight;
    pixels[16 * s + 32] = c.eyeLight;
    // 大笑嘴
    for (let x = 20; x <= 28; x++) pixels[28 * s + x] = c.mouth;
    pixels[27 * s + 19] = c.mouth;
    pixels[27 * s + 29] = c.mouth;
    pixels[29 * s + 20] = c.mouth;
    pixels[29 * s + 28] = c.mouth;
  } else if (state !== 'sleep') {
    // 眼睛（固定位置）
    for (let y = 16; y <= 22; y++) {
      for (let x = 14; x <= 20; x++) pixels[y * s + x] = c.eye;
      for (let x = 28; x <= 34; x++) pixels[y * s + x] = c.eye;
    }
    // 高光跟随鼠标偏移（±2像素范围）
    const ox = Math.round(lookDirX * 2);
    const oy = Math.round(lookDirY * 1.5);
    // 左眼高光
    pixels[(17 + oy) * s + (16 + ox)] = c.eyeLight;
    pixels[(17 + oy) * s + (17 + ox)] = c.eyeLight;
    // 右眼高光
    pixels[(17 + oy) * s + (30 + ox)] = c.eyeLight;
    pixels[(17 + oy) * s + (31 + ox)] = c.eyeLight;
  } else {
    for (let x = 16; x <= 20; x++) pixels[19 * s + x] = c.eye;
    for (let x = 28; x <= 32; x++) pixels[19 * s + x] = c.eye;
  }

  // 嘴巴
  if (state === 'think') {
    for (let y = 28; y <= 30; y++) {
      for (let x = 21; x <= 27; x++) {
        if (y === 28 || y === 30) pixels[y * s + x] = c.mouth;
        if ((y === 29 && x === 21) || (y === 29 && x === 27)) pixels[y * s + x] = c.mouth;
      }
    }
  } else if (state === 'celebrate') {
    for (let x = 20; x <= 28; x++) {
      pixels[28 * s + x] = c.mouth;
      if (x === 20 || x === 28) pixels[29 * s + x] = c.mouth;
    }
  } else {
    // 😊 弯弯笑嘴（乐观可爱）
    for (let x = 22; x <= 26; x++) pixels[28 * s + x] = c.mouth;
    pixels[27 * s + 21] = c.mouth;
    pixels[27 * s + 27] = c.mouth;
  }

  // 冥想平静笑容
  if (state === 'meditate') {
    for (let x = 22; x <= 26; x++) pixels[28 * s + x] = c.mouth;
    pixels[29 * s + 23] = c.mouth;
    pixels[29 * s + 25] = c.mouth;
  }

  // 思考气泡/问号
  if (state === 'think' && frameIndex % 2 === 0) {
    pixels[5 * s + 32] = c.zzz;
    pixels[5 * s + 33] = c.zzz;
    pixels[6 * s + 34] = c.zzz;
    pixels[7 * s + 33] = c.zzz;
    pixels[8 * s + 34] = c.zzz;
    pixels[9 * s + 33] = c.zzz;
  }

  // ZZZ
  if (state === 'sleep') {
    for (let y = 6; y <= 8; y++) {
      for (let x = 30; x <= 36; x++) {
        if ((y === 6 || y === 8) && x > 30 && x < 36) continue;
        pixels[y * s + x] = c.zzz;
      }
    }
  }
}

// =========== 新皮肤：小狐狸 ===========

function drawFoxPixels(state, frameIndex, c) {
  const s = SPRITE_SIZE;
  const pixels = new Array(s * s).fill(null);
  const cx = 24, cy = 20, rx = 16, ry = 15;

  // 身体
  for (let y = 0; y < s; y++) {
    for (let x = 0; x < s; x++) {
      const d = ((x - cx) * (x - cx)) / (rx * rx) + ((y - cy) * (y - cy)) / (ry * ry);
      if (d <= 1.0 && y < 36) pixels[y * s + x] = y > cy + 6 ? c.bodyDark : c.body;
      if (y >= 34 && y < 44 && d <= 1.3) {
        const wave = Math.sin(x * 0.35 + frameIndex * 0.5) * 2;
        if (y < 36 + wave) pixels[y * s + x] = c.body;
      }
    }
  }
  // 大三角耳朵
  for (let y = 1; y <= 14; y++) {
    for (let x = 8; x <= 18; x++) {
      if (Math.abs(x - 13) + y < 12) pixels[y * s + x] = c.body;
    }
    for (let x = 30; x <= 40; x++) {
      if (Math.abs(x - 35) + y < 12) pixels[y * s + x] = c.body;
    }
  }
  // 耳朵内白
  for (let y = 3; y <= 10; y++) {
    for (let x = 11; x <= 15; x++) {
      if (Math.abs(x - 13) + y < 8) pixels[y * s + x] = c.body2;
    }
    for (let x = 33; x <= 37; x++) {
      if (Math.abs(x - 35) + y < 8) pixels[y * s + x] = c.body2;
    }
  }
  // 脸下部白色
  for (let y = 22; y <= 32; y++) {
    for (let x = 14; x <= 34; x++) {
      if (((x - 24) * (x - 24)) / 55 + ((y - 27) * (y - 27)) / 18 < 1) {
        pixels[y * s + x] = c.body2;
      }
    }
  }
  // 黑色鼻头
  for (let y = 26; y <= 28; y++) {
    for (let x = 22; x <= 26; x++) {
      if (Math.abs(x - 24) + Math.abs(y - 27) < 3) pixels[y * s + x] = c.bodyDark;
    }
  }
  // 大尾巴（左侧）
  const tailAngle = Math.sin(frameIndex * 0.2) * 0.3;
  for (let y = 26; y <= 38; y++) {
    for (let x = 0; x <= 10; x++) {
      const td = Math.abs(x - 5) + Math.abs(y - 32);
      if (td < 8 + tailAngle * 5) pixels[y * s + x] = c.body;
    }
  }
  // 尾巴尖白
  for (let y = 28; y <= 34; y++) {
    for (let x = 0; x <= 5; x++) {
      if (Math.abs(x - 3) + Math.abs(y - 31) < 3) pixels[y * s + x] = c.body3;
    }
  }
  drawCommonFeatures(pixels, state, frameIndex, c);
  return pixels;
}

// =========== 新皮肤：小企鹅 ===========

function drawPenguinPixels(state, frameIndex, c) {
  const s = SPRITE_SIZE;
  const pixels = new Array(s * s).fill(null);

  // 黑色身体（椭圆）
  for (let y = 6; y < 40; y++) {
    for (let x = 8; x <= 40; x++) {
      const cx = 24, rx = 14 - (y > 30 ? (y - 30) * 2 : 0);
      const ry = 15;
      const dx = Math.abs(x - cx) / rx;
      const dy = (y - 22) / ry;
      const d = dx * dx + dy * dy;
      if (d <= 1.0 && y >= 6) {
        pixels[y * s + x] = c.body;
      }
    }
  }
  // 白色肚皮
  for (let y = 14; y <= 38; y++) {
    for (let x = 14; x <= 34; x++) {
      const d = ((x - 24) * (x - 24)) / 70 + ((y - 26) * (y - 26)) / 90;
      if (d < 1) pixels[y * s + x] = c.body2;
    }
  }
  // 橙色小嘴（三角形）
  for (let y = 18; y <= 22; y++) {
    for (let x = 20; x <= 28; x++) {
      if (Math.abs(x - 24) + Math.abs(y - 19) < 5) pixels[y * s + x] = c.mouth;
    }
  }
  // 短小翅膀（左右）
  for (let y = 18; y <= 28; y++) {
    for (let x = 2; x <= 10; x++) {
      if (Math.abs(x - 6) + Math.abs(y - 23) < 9) pixels[y * s + x] = c.bodyDark;
    }
    for (let x = 38; x <= 46; x++) {
      if (Math.abs(x - 42) + Math.abs(y - 23) < 9) pixels[y * s + x] = c.bodyDark;
    }
  }
  // 脚蹼
  for (let y = 38; y <= 44; y++) {
    for (let x = 12; x <= 20; x++) {
      if (y < 40 + Math.sin(x * 0.6) * 1.5) pixels[y * s + x] = c.mouth;
    }
    for (let x = 28; x <= 36; x++) {
      if (y < 40 + Math.sin(x * 0.6) * 1.5) pixels[y * s + x] = c.mouth;
    }
  }
  drawCommonFeatures(pixels, state, frameIndex, c);
  return pixels;
}

// =========== IP形象：Pixiu 像素陨石人 ===========

function drawPixiuPixels(state, frameIndex, c) {
  const s = SPRITE_SIZE;
  const pixels = new Array(s * s).fill(null);
  const cx = 24, cy = 22, rx = 17, ry = 16;

  // 身体（陨石椭圆 + 锯齿边缘）
  for (let y = 4; y < 40; y++) {
    for (let x = 0; x < s; x++) {
      const d = ((x - cx) * (x - cx)) / (rx * rx) + ((y - cy) * (y - cy)) / (ry * ry);
      const jagged = Math.sin(y * 2.5 + x * 1.8) * 0.08 + Math.cos(x * 3.1) * 0.06;
      if (d <= 1.0 + jagged && y >= 6 && y < 38) {
        // 身体主色
        let color = c.body;
        // 暗色纹理条纹
        if ((y + x) % 8 < 2) color = c.bodyDark;
        if (y < cy + 2) color = c.body;
        pixels[y * s + x] = color;
      }
    }
  }

  // 亮绿色像素光痕（代码流在陨石内部）
  for (let i = 0; i < 5; i++) {
    const ty = 10 + i * 6 + Math.sin(frameIndex * 0.2 + i) * 2;
    const tx = 12 + Math.cos(frameIndex * 0.15 + i) * 8;
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -2; dx <= 2; dx++) {
        if (Math.abs(dx) + Math.abs(dy) < 3) {
          const px = Math.round(tx + dx), py = Math.round(ty + dy);
          if (px >= 0 && px < s && py >= 0 && py < s && pixels[py * s + px] === c.body) {
            pixels[py * s + px] = c.body2;
          }
        }
      }
    }
  }

  // 短小手脚
  // 左手
  for (let y = 24; y <= 30; y++) {
    for (let x = 4; x <= 10; x++) {
      if (Math.abs(x - 7) + Math.abs(y - 27) < 5) pixels[y * s + x] = c.bodyDark;
    }
  }
  // 右手
  for (let y = 24; y <= 30; y++) {
    for (let x = 38; x <= 44; x++) {
      if (Math.abs(x - 41) + Math.abs(y - 27) < 5) pixels[y * s + x] = c.bodyDark;
    }
  }
  // 脚
  for (let y = 36; y <= 44; y++) {
    for (let x = 12; x <= 18; x++) {
      if (y < 38 + Math.sin(x * 0.8) * 2) pixels[y * s + x] = c.bodyDark;
    }
    for (let x = 30; x <= 36; x++) {
      if (y < 38 + Math.sin(x * 0.8) * 2) pixels[y * s + x] = c.bodyDark;
    }
  }

  // 头顶像素核心（半透明发光）
  const coreX = 24, coreY = 4 + Math.sin(frameIndex * 0.3) * 1;
  for (let dy = -3; dy <= 3; dy++) {
    for (let dx = -3; dx <= 3; dx++) {
      if (dx * dx + dy * dy <= 9) {
        const px = coreX + dx, py = coreY + dy;
        if (px >= 0 && px < s && py >= 0 && py < s) {
          const alpha = (dx * dx + dy * dy) < 4 ? 1 : 0.5;
          if (alpha > 0.5) pixels[py * s + px] = c.body2;
          else if (Math.random() > 0.5) pixels[py * s + px] = c.body2;
        }
      }
    }
  }
  // 核心中心亮白
  pixels[coreY * s + coreX] = c.eyeLight;
  pixels[(coreY - 1) * s + coreX] = c.eyeLight;
  pixels[(coreY + 1) * s + coreX] = c.eyeLight;

  // 大圆白眼睛
  if (state !== 'sleep') {
    for (let y = 15; y <= 21; y++) {
      for (let x = 12; x <= 20; x++) {
        const d = (x - 16) * (x - 16) + (y - 18) * (y - 18);
        if (d < 10) pixels[y * s + x] = c.eye;
      }
      for (let x = 28; x <= 36; x++) {
        const d = (x - 32) * (x - 32) + (y - 18) * (y - 18);
        if (d < 10) pixels[y * s + x] = c.eye;
      }
    }
    // 瞳孔高光跟随鼠标
    const ox = Math.round(lookDirX * 1.5);
    const oy = Math.round(lookDirY * 1);
    pixels[(17 + oy) * s + (15 + ox)] = c.body2;
    pixels[(17 + oy) * s + (16 + ox)] = c.body2;
    pixels[(17 + oy) * s + (31 + ox)] = c.body2;
    pixels[(17 + oy) * s + (32 + ox)] = c.body2;
  } else {
    for (let x = 14; x <= 18; x++) pixels[18 * s + x] = c.eye;
    for (let x = 30; x <= 34; x++) pixels[18 * s + x] = c.eye;
  }

  // 矩形小嘴
  if (state === 'celebrate') {
    for (let x = 20; x <= 28; x++) pixels[26 * s + x] = c.mouth;
    pixels[27 * s + 20] = c.mouth;
    pixels[27 * s + 28] = c.mouth;
  } else {
    for (let x = 22; x <= 26; x++) pixels[26 * s + x] = c.mouth;
  }

  // 任务完成粒子效果
  if (state === 'celebrate') {
    for (let i = 0; i < 8; i++) {
      const angle = frameIndex * 0.5 + i * Math.PI / 4;
      const dist = 12 + Math.sin(frameIndex * 0.3 + i) * 4;
      const px = Math.round(cx + Math.cos(angle) * dist);
      const py = Math.round(cy + Math.sin(angle) * dist);
      if (px >= 0 && px < s && py >= 0 && py < s && !pixels[py * s + px]) {
        pixels[py * s + px] = c.body2;
      }
    }
  }

  // 冥想状态：核心快速闪烁 + 光环
  if (state === 'meditate') {
    for (let y = 0; y < 6; y++) {
      for (let x = 18; x <= 30; x++) {
        const d = (x - 24) * (x - 24) + (y - 3) * (y - 3);
        if (d < 30 && !pixels[y * s + x]) {
          pixels[y * s + x] = (frameIndex % 8 < 4) ? c.body2 : null;
        }
      }
    }
  }

  return pixels;
}

// =========== 新皮肤：小恐龙 ===========

function drawDragonPixels(state, frameIndex, c) {
  const s = SPRITE_SIZE;
  const pixels = new Array(s * s).fill(null);
  const cx = 24, cy = 20, rx = 16, ry = 14;

  // 身体
  for (let y = 0; y < s; y++) {
    for (let x = 0; x < s; x++) {
      const d = ((x - cx) * (x - cx)) / (rx * rx) + ((y - cy) * (y - cy)) / (ry * ry);
      if (d <= 1.0 && y < 34) pixels[y * s + x] = y > cy + 6 ? c.bodyDark : c.body;
      if (y >= 32 && y < 44 && d <= 1.4) {
        const wave = Math.sin(x * 0.35 + frameIndex * 0.4) * 2;
        if (y < 34 + wave) pixels[y * s + x] = c.body;
      }
    }
  }
  // 背脊刺（三角锯齿）
  for (let i = 0; i < 4; i++) {
    const sx = 12 + i * 8;
    const sy = 4 + Math.sin(i + frameIndex * 0.3) * 1;
    for (let dy = 0; dy < 7; dy++) {
      for (let dx = -3; dx <= 3; dx++) {
        if (Math.abs(dx) + dy < 5) {
          const px = sx + dx, py = sy + dy;
          if (px >= 0 && px < s && py >= 0 && py < s) pixels[py * s + px] = c.bodyDark;
        }
      }
    }
  }
  // 肚皮（浅色）
  for (let y = 24; y <= 32; y++) {
    for (let x = 16; x <= 32; x++) {
      if (((x - 24) * (x - 24)) / 40 + ((y - 28) * (y - 28)) / 12 < 1) {
        pixels[y * s + x] = c.body2;
      }
    }
  }
  drawCommonFeatures(pixels, state, frameIndex, c);
  return pixels;
}

// =========== 新皮肤：小忍者 ===========

function drawNinjaPixels(state, frameIndex, c) {
  const s = SPRITE_SIZE;
  const pixels = new Array(s * s).fill(null);

  // 身体（包裹在黑衣里）
  for (let y = 8; y < 38; y++) {
    for (let x = 10; x <= 38; x++) {
      const cx = 24, rx = (y < 24) ? 8 + (y - 8) * 0.5 : 14;
      const dx = Math.abs(x - 24);
      if (dx < rx) pixels[y * s + x] = c.body;
    }
  }
  // 蒙面区域（只露眼睛）
  for (let y = 8; y <= 28; y++) {
    for (let x = 10; x <= 38; x++) {
      const cx = 24, ry = (x > 16 && x < 32) ? 10 : 8;
      const inMask = Math.abs(x - 24) < 14 && y < 28;
      if (inMask && y > 8) {
        if (pixels[y * s + x] === c.body) pixels[y * s + x] = c.bodyDark;
      }
    }
  }
  // 眼洞（露出眼睛的白色区域）
  for (let y = 14; y <= 20; y++) {
    for (let x = 10; x <= 20; x++) {
      const d = (x - 15) * (x - 15) + (y - 17) * (y - 17);
      if (d < 12) pixels[y * s + x] = '#2a2a38';
    }
    for (let x = 28; x <= 38; x++) {
      const d = (x - 33) * (x - 33) + (y - 17) * (y - 17);
      if (d < 12) pixels[y * s + x] = '#2a2a38';
    }
  }
  // 眼睛
  if (state !== 'sleep') {
    for (let y = 15; y <= 19; y++) {
      for (let x = 13; x <= 17; x++) pixels[y * s + x] = c.eye;
      for (let x = 31; x <= 35; x++) pixels[y * s + x] = c.eye;
    }
    pixels[16 * s + 14] = c.eyeLight;
    pixels[16 * s + 15] = c.eyeLight;
    pixels[16 * s + 32] = c.eyeLight;
    pixels[16 * s + 33] = c.eyeLight;
  }
  // 红色头带
  for (let y = 11; y <= 13; y++) {
    for (let x = 10; x <= 38; x++) {
      if (Math.abs(x - 24) < 14) pixels[y * s + x] = c.body2;
    }
  }
  // 头带飘带
  for (let y = 8; y <= 12; y++) {
    const fx = 38 + Math.sin(frameIndex * 0.5) * 2;
    for (let x = 36; x <= Math.min(44, fx + 4); x++) {
      if (x >= 0 && x < s && y >= 0 && y < s) pixels[y * s + x] = c.body2;
    }
  }
  // 身体底部
  for (let y = 36; y < 44; y++) {
    for (let x = 10; x <= 38; x++) {
      const wave = Math.sin(x * 0.4 + frameIndex * 0.5) * 2;
      if (Math.abs(x - 24) < 12 && y < 38 + wave) pixels[y * s + x] = c.body;
    }
  }
  // 小嘴
  if (state === 'celebrate') {
    for (let x = 20; x <= 28; x++) pixels[21 * s + x] = c.mouth;
  } else {
    for (let x = 21; x <= 27; x++) pixels[20 * s + x] = c.mouth;
  }
  return pixels;
}

// =========== 绘制入口 ===========

const DRAW_FNS = {
  pixiu: drawPixiuPixels,
  ghost: drawGhostPixels,
  cat: drawCatPixels,
  dog: drawDogPixels,
  robot: drawRobotPixels,
  bird: drawBirdPixels,
  panda: drawPandaPixels,
  slime: drawSlimePixels,
  dragon: drawDragonPixels,
  ninja: drawNinjaPixels,
  fox: drawFoxPixels,
  penguin: drawPenguinPixels
};

function drawFrame(ctx, petName, frameIndex, state, scale) {
  const s = SPRITE_SIZE;
  const pet = PETS[petName] || PETS['ghost'];
  const c = pet.colors;
  const drawFn = DRAW_FNS[pet.draw] || DRAW_FNS.ghost;

  const size = s * scale;
  ctx.clearRect(0, 0, size, size);
  ctx.save();
  ctx.scale(scale, scale);

  const pixels = drawFn(state, frameIndex, c);
  const bounce = state === 'idle' ? Math.sin(frameIndex * 0.5) * 1 : 0;
  const offsetY = Math.floor(bounce);

  for (let y = 0; y < s; y++) {
    for (let x = 0; x < s; x++) {
      const color = pixels[y * s + x];
      if (color) {
        ctx.fillStyle = color;
        ctx.fillRect(x, y + offsetY, 1, 1);
      }
    }
  }

  ctx.restore();
}

// =========== Spritesheet 渲染 ===========
const CELL_W = 192, CELL_H = 208, COLS = 8;

function drawSpritesheetFrame(ctx, img, stateMap, frameIndex, state, scale) {
  const row = stateMap[state] != null ? stateMap[state] : 0;
  const col = Math.floor(frameIndex / 3) % COLS; // 每3帧换一列，循环8列
  const sx = col * CELL_W, sy = row * CELL_H;
  const size = SPRITE_SIZE * scale;

  ctx.clearRect(0, 0, size, size);
  try {
    ctx.drawImage(img, sx, sy, CELL_W, CELL_H, 0, 0, size, size);
  } catch(e) {
    // 图片未加载完成
    ctx.fillStyle = '#45475a';
    ctx.fillRect(0, 0, size, size);
  }
}

// =========== 精灵引擎类 ===========

class SpriteEngine {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.state = 'idle';
    this.petName = 'ghost';
    this.scale = 2;
    this.frameIndex = 0;
    this.frameCounts = { idle: 60, walk: 60, think: 60, sleep: 60, celebrate: 60, meditate: 120, running: 60, waving: 40, sneeze: 30, welcome: 80 };
    this.frameRates = { idle: 6, walk: 12, think: 8, sleep: 3, celebrate: 10, meditate: 4, running: 14, waving: 8, sneeze: 10, welcome: 8 };
    this.lastFrameTime = 0;
    this.animationId = null;
    this.spritesheetImg = null;  // Petdex spritesheet
    this.spritesheetStateMap = null;
  }

  // 设置 spritesheet（用于导入的 Petdex 宠物）
  setSpritesheet(img) {
    this.spritesheetImg = img;
    this.spritesheetStateMap = {
      idle: 0, walk: 1, think: 8, sleep: 5, celebrate: 3, meditate: 6, running: 7, waving: 3, sneeze: 5, welcome: 3
    };
  }

  // 是否有 spritesheet
  hasSpritesheet() {
    return !!this.spritesheetImg;
  }

  setPet(petName) {
    if (PETS[petName]) {
      this.petName = petName;
      this.frameIndex = 0;
    }
  }

  getPet() {
    return this.petName;
  }

  getPetList() {
    return Object.entries(PETS).map(([id, p]) => ({ id, name: p.name }));
  }

  setState(newState) {
    if (this.state !== newState) {
      this.state = newState;
      this.frameIndex = 0;
    }
  }

  getState() {
    return this.state;
  }

  setScale(scale) {
    this.scale = scale;
    const size = SPRITE_SIZE * scale;
    this.canvas.width = size;
    this.canvas.height = size;
  }

  start() {
    const fps = this.frameRates[this.state] || 6;
    const frameInterval = 1000 / fps;

    const animate = (timestamp) => {
      if (timestamp - this.lastFrameTime >= frameInterval) {
        this.frameIndex = (this.frameIndex + 1) % (this.frameCounts[this.state] || 60);
        if (this.spritesheetImg && this.spritesheetStateMap) {
          drawSpritesheetFrame(this.ctx, this.spritesheetImg, this.spritesheetStateMap, this.frameIndex, this.state, this.scale);
        } else {
          drawFrame(this.ctx, this.petName, this.frameIndex, this.state, this.scale);
        }
        this.lastFrameTime = timestamp;
      }
      this.animationId = requestAnimationFrame(animate);
    };

    this.animationId = requestAnimationFrame(animate);
  }

  stop() {
    if (this.animationId) {
      cancelAnimationFrame(this.animationId);
      this.animationId = null;
    }
  }
}

module.exports = { SpriteEngine, PETS, setLookDirection };
