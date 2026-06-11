// src/main/pet-importer.js — Petdex spritesheet 导入
const fs = require('fs');
const path = require('path');
const { app } = require('electron');

const IMPORT_DIR = path.join(app.getPath('userData'), 'prompt-pet', 'imported_pets');
const CELL_W = 192, CELL_H = 208, COLS = 8;

function ensureImportDir() {
  if (!fs.existsSync(IMPORT_DIR)) fs.mkdirSync(IMPORT_DIR, { recursive: true });
}

function readJSON(filePath) {
  try { return JSON.parse(fs.readFileSync(filePath, 'utf-8')); }
  catch { return null; }
}

function findPetFiles(dirPath) {
  // 在当前目录及一级子目录中搜索 pet.json
  const candidates = [dirPath];
  try {
    const entries = fs.readdirSync(dirPath, { withFileTypes: true });
    for (const e of entries) {
      if (e.isDirectory()) candidates.push(path.join(dirPath, e.name));
    }
  } catch {}

  let bestManifest = null, bestDir = null;
  for (const d of candidates) {
    const m = readJSON(path.join(d, 'pet.json'));
    if (m && (m.id || m.slug || m.name)) {
      // 查找 spritesheet
      for (const name of ['spritesheet.webp', 'spritesheet.png', 'spritesheet.gif']) {
        if (fs.existsSync(path.join(d, name))) {
          bestManifest = m;
          bestDir = d;
          break;
        }
      }
      if (bestDir) break;
    }
  }
  return { manifest: bestManifest, dir: bestDir };
}

function importFromDirectory(dirPath) {
  ensureImportDir();
  if (!fs.existsSync(dirPath) || !fs.statSync(dirPath).isDirectory()) {
    return { ok: false, error: '目录不存在: ' + dirPath };
  }

  // 列出目录内容帮助调试
  let dirContents = '';
  try {
    dirContents = fs.readdirSync(dirPath).slice(0, 20).join(', ');
  } catch {}

  // 搜索 pet.json（当前目录+一级子目录）
  const { manifest, dir: foundDir } = findPetFiles(dirPath);
  if (!manifest) {
    return { ok: false, error: '找不到 pet.json。目录内容: ' + (dirContents || '(空)') };
  }

  const petId = manifest.id || manifest.slug || path.basename(foundDir);
  const petName = manifest.displayName || manifest.name || petId;
  const petDesc = manifest.description || '';

  // 找到 spritesheet
  let sheetFile = null;
  for (const name of ['spritesheet.webp', 'spritesheet.png', 'spritesheet.gif']) {
    const p = path.join(foundDir, name);
    if (fs.existsSync(p)) { sheetFile = p; break; }
  }
  if (!sheetFile) {
    let contents = '';
    try { contents = fs.readdirSync(foundDir).join(', '); } catch {}
    return { ok: false, error: '找不到 spritesheet。目录: ' + foundDir + ' 内容: ' + (contents || '(空)') };
  }

  // 复制到数据目录
  const targetDir = path.join(IMPORT_DIR, petId);
  if (!fs.existsSync(targetDir)) fs.mkdirSync(targetDir, { recursive: true });

  const ext = path.extname(sheetFile);
  const targetSheet = path.join(targetDir, 'spritesheet' + ext);
  fs.copyFileSync(sheetFile, targetSheet);

  // 写 manifest
  const savedManifest = {
    id: petId,
    name: petName,
    description: petDesc,
    spritesheet: 'spritesheet' + ext,
    source: 'petdex',
    importedAt: new Date().toISOString()
  };
  fs.writeFileSync(path.join(targetDir, 'manifest.json'), JSON.stringify(savedManifest, null, 2));

  return {
    ok: true,
    pet: {
      id: petId,
      name: petName,
      description: petDesc,
      spritesheetPath: targetSheet,
      importedDir: targetDir
    }
  };
}

function listImportedPets() {
  ensureImportDir();
  const pets = [];
  if (!fs.existsSync(IMPORT_DIR)) return pets;
  let dirs;
  try { dirs = fs.readdirSync(IMPORT_DIR); } catch { return pets; }
  for (const dir of dirs) {
    const manifestPath = path.join(IMPORT_DIR, dir, 'manifest.json');
    const m = readJSON(manifestPath);
    if (m) {
      const sheetFile = path.join(IMPORT_DIR, dir, m.spritesheet || 'spritesheet.webp');
      pets.push({
        id: m.id,
        name: m.name,
        description: m.description,
        source: m.source || 'petdex',
        spritesheetPath: sheetFile,
        importedDir: path.join(IMPORT_DIR, dir)
      });
    }
  }
  return pets;
}

function removeImportedPet(petId) {
  const targetDir = path.join(IMPORT_DIR, petId);
  if (fs.existsSync(targetDir)) {
    fs.rmSync(targetDir, { recursive: true, force: true });
    return true;
  }
  return false;
}

module.exports = { importFromDirectory, listImportedPets, removeImportedPet, IMPORT_DIR, CELL_W, CELL_H, COLS };
