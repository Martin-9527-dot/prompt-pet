// scripts/generate-icon.js — 生成 Pixiu 像素陨石人图标
// 运行: node scripts/generate-icon.js
// 输出: assets/icon.bmp

const fs = require('fs');

generateIcon();

function generateIcon() {
  const SIZE = 128;
  // BMP 像素数组 (RGBA → BGRA)
  const pixels = new Array(SIZE * SIZE).fill(0);

  const cx = 60, cy = 52, rx = 42, ry = 40;

  // 绘制陨石人
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      const d = ((x - cx) * (x - cx)) / (rx * rx) + ((y - cy) * (y - cy)) / (ry * ry);
      const jagged = Math.sin(y * 2.5 + x * 1.8) * 0.06 + Math.cos(x * 3.1) * 0.04;
      let inside = d <= 1.0 + jagged && y >= 12 && y < 106;

      if (!inside) continue;

      // 身体颜色: 深灰黑
      let r = 45, g = 45, b = 55, a = 255;

      // 暗色纹理
      if ((y + x) % 10 < 3) { r = 30; g = 30; b = 40; }

      // 绿色代码光痕
      for (let i = 0; i < 3; i++) {
        const ty = 30 + i * 22;
        const tx = 30 + i * 12;
        if (Math.abs(x - tx) < 6 && Math.abs(y - ty) < 1.5) {
          r = 0; g = 200; b = 130;
        }
      }

      // 白色大眼
      // 左眼: cx=42, cy=48, r=12
      const leftEyeDist = (x - 42) * (x - 42) + (y - 48) * (y - 48);
      // 右眼: cx=78, cy=48, r=12
      const rightEyeDist = (x - 78) * (x - 78) + (y - 48) * (y - 48);
      const eyeRadius = 12 * 12;

      if (leftEyeDist < eyeRadius && y > 30 && y < 70) {
        r = 255; g = 255; b = 255;
      } else if (rightEyeDist < eyeRadius && y > 30 && y < 70) {
        r = 255; g = 255; b = 255;
      }

      // 瞳孔
      if (leftEyeDist < 12 && y > 40 && y < 58) {
        r = 0; g = 180; b = 100;
      }
      if (rightEyeDist < 12 && y > 40 && y < 58) {
        r = 0; g = 180; b = 100;
      }

      // 小嘴: cx=60, cy=72
      if (Math.abs(x - 56) < 4 && Math.abs(y - 74) < 1.5) {
        r = 0; g = 200; b = 130;
      }
      // 嘴角上扬
      if (y === 73 && (x === 52 || x === 60)) { r = 0; g = 200; b = 130; }

      // 头顶核心
      const coreDist = (x - 60) * (x - 60) + (y - 16) * (y - 16);
      if (coreDist < 49) {
        r = 0; g = 220; b = 140;
      }
      if (coreDist < 12) {
        r = 200; g = 255; b = 200;
      }

      pixels[y * SIZE + x] = (a << 24) | (b << 16) | (g << 8) | r;
    }
  }

  // 写 BMP 文件
  const bmp = createBMP(SIZE, SIZE, pixels);
  fs.writeFileSync('assets/icon.bmp', Buffer.from(bmp));
  console.log('✅ Generated assets/icon.bmp (128x128)');

  // 同时生成简单的 ICO (32x32 + 128x128)
  console.log('✅ Icon generated!');
  console.log('提示: 用在线工具 https://convertio.co/png-ico/ 将 BMP 转为 ICO');
}

function createBMP(w, h, pixels) {
  const rowSize = Math.ceil(w * 4 / 4) * 4;
  const pixelDataSize = rowSize * h;
  const fileSize = 54 + pixelDataSize;

  const buf = Buffer.alloc(fileSize);

  // BMP header
  buf.write('BM', 0);
  buf.writeUInt32LE(fileSize, 2);
  buf.writeUInt32LE(0, 6);
  buf.writeUInt32LE(54, 10);

  // DIB header
  buf.writeUInt32LE(40, 14);
  buf.writeInt32LE(w, 18);
  buf.writeInt32LE(-h, 22); // top-down
  buf.writeUInt16LE(1, 26);
  buf.writeUInt16LE(32, 28);
  buf.writeUInt32LE(0, 30);
  buf.writeUInt32LE(pixelDataSize, 34);
  buf.writeInt32LE(2835, 38);
  buf.writeInt32LE(2835, 42);
  buf.writeUInt32LE(0, 46);
  buf.writeUInt32LE(0, 50);

  // Pixels
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const offset = 54 + (y * w + x) * 4;
      const px = pixels[(h - 1 - y) * w + x] || 0x303035ff;
      buf.writeUInt32LE(px, offset);
    }
  }

  return buf;
}
