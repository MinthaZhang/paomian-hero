// ===== 像素美术（全部由代码生成） =====
const SPR = {};
let GCTX = null; // 主画布 ctx（由 game.js 赋值）

function mkSprite(rows, pal) {
  const h = rows.length; let w = 0;
  for (const r of rows) w = Math.max(w, r.length);
  const c = mkCanvas(w, h), g = c.getContext('2d');
  for (let y = 0; y < h; y++) {
    const row = rows[y];
    for (let x = 0; x < row.length; x++) {
      const ch = row[x]; if (ch === '.' || ch === ' ') continue;
      const col = pal[ch]; if (!col) continue;
      g.fillStyle = col; g.fillRect(x, y, 1, 1);
    }
  }
  c.w = mkWhite(c, '#ffffff');
  return c;
}
function mkWhite(c, color) {
  const o = mkCanvas(c.width, c.height), g = o.getContext('2d');
  g.drawImage(c, 0, 0); g.globalCompositeOperation = 'source-in';
  g.fillStyle = color; g.fillRect(0, 0, o.width, o.height); return o;
}
function drawSpr(g, spr, x, y, o = {}) {
  if (!spr) return;
  const ax = o.ax != null ? o.ax : spr.width / 2, ay = o.ay != null ? o.ay : spr.height;
  g.save();
  g.translate(Math.round(x), Math.round(y));
  if (o.rot) g.rotate(o.rot);
  const sx = (o.flip ? -1 : 1) * (o.sx || 1), sy = o.sy || 1;
  if (sx !== 1 || sy !== 1) g.scale(sx, sy);
  if (o.alpha != null) g.globalAlpha = o.alpha;
  g.drawImage(o.flash ? spr.w : spr, -ax, -ay);
  g.restore();
}
// 像素化文字：先画再二值化，得到硬边像素字
function pixelText(str, size, color, weight = 'bold') {
  const c = mkCanvas(Math.ceil(str.length * size * 1.05) + 4, size + 4), g = c.getContext('2d');
  g.font = `${weight} ${size}px "Microsoft YaHei","SimHei","PingFang SC",sans-serif`;
  g.textBaseline = 'top'; g.fillStyle = '#fff';
  g.fillText(str, 1, 1);
  const d = g.getImageData(0, 0, c.width, c.height), p = d.data;
  const r = parseInt(color.slice(1, 3), 16), gg = parseInt(color.slice(3, 5), 16), b = parseInt(color.slice(5, 7), 16);
  for (let i = 0; i < p.length; i += 4) {
    if (p[i + 3] > 80) { p[i] = r; p[i + 1] = gg; p[i + 2] = b; p[i + 3] = 255; } else p[i + 3] = 0;
  }
  g.putImageData(d, 0, 0); return c;
}
// 整数像素绘制工具
function R(x, y, w, h, c) { GCTX.fillStyle = c; GCTX.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }
function D(cx, cy, r, c) {
  cx = Math.round(cx); cy = Math.round(cy); GCTX.fillStyle = c;
  for (let i = -r; i <= r; i++) { const w = Math.floor(Math.sqrt(r * r - i * i + 0.3)); GCTX.fillRect(cx - w, cy + i, w * 2 + 1, 1); }
}
function ringPx(cx, cy, r, c, lw = 1) {
  cx = Math.round(cx); cy = Math.round(cy);
  for (let a = 0; a < 360; a += 360 / (Math.max(8, r * 6))) {
    const x = cx + Math.cos(a * Math.PI / 180) * r, y = cy + Math.sin(a * Math.PI / 180) * r;
    GCTX.fillStyle = c; GCTX.fillRect(Math.round(x), Math.round(y), lw, lw);
  }
}
function linePx(x1, y1, x2, y2, c, lw = 1) {
  const n = Math.ceil(Math.hypot(x2 - x1, y2 - y1));
  GCTX.fillStyle = c;
  for (let i = 0; i <= n; i++) { const t = i / (n || 1); GCTX.fillRect(Math.round(x1 + (x2 - x1) * t), Math.round(y1 + (y2 - y1) * t), lw, lw); }
}

function buildSprites() {
  // ---- 泡面（主角）----
  const heroBody = [
    '....kkkkkk......',
    '..kkhhHHhhkk....',
    '.khhhHHhhhhhk...',
    '.khhhhhhhhhhk...',
    '.khhssssshhhk...',
    '.khsssssssssk...',
    '.kksssesssesk...',
    '..kssssssssSk...',
    '..kkssssssSk....',
    '.kskwwwwwwwkk...',
    '.kskwwwwwwwk....',
    '.kkkwwwwwwwk....',
    '..kkwwwwwwkk....',
    '..kbbbbbbbbk....',
    '..kbbbbbbbbk....'];
  const heroLegs = {
    stand: ['..kbbbkkbbbk....', '..kbbk..kbbk....', '..kbbk..kbbk....', '.kkffk..kffkk...', '.kkkkk..kkkkk...'],
    a: ['..kbbbkkbbbk....', '.kbbbk..kbbbk...', '.kbbk....kbbk...', '.kffk....kffk...', '.kkkk....kkkk...'],
    b: ['..kbbbbbbbbk....', '...kbbbbbbk.....', '...kbbkkbbk.....', '...kffkkffk.....', '...kkkkkkkk.....'],
    jump: ['..kbbbkkbbbk....', '.kbbbk..kbbbk...', '.kkbbk..kbbkk...', '..kffk..kffk....', '..kkkk..kkkk....']
  };
  const hp = { k: '#140c1c', h: '#4a3020', H: '#8a5a36', s: '#f5cba0', S: '#d9a273', e: '#140c1c', w: '#f6f3ea', b: '#3d62b0', f: '#e84a4a' };
  for (const k in heroLegs) SPR['hero_' + k] = mkSprite(heroBody.concat(heroLegs[k]), hp);

  // ---- 黑江教教徒 ----
  const cultBody = [
    '....kkkkkk....',
    '..kkrrrrrrkk..',
    '.krrrRRRrrrrk.',
    '.krrkkkkkkrrk.',
    '.krkeeeeeekrk.',
    '.krkeeeeeekrk.',
    '.krrkkkkkkrrk.',
    '.krrrrrrrrrrk.',
    'krrrrrrrrrrrrk'];
  const cultChest = {
    a: ['krrrggrrggrrrk', 'krrrgrrrrggrrk', 'krrrrrrrrrrrrk'],
    h: ['krrrrrgrrrrrrk', 'krrrrggggrrrrk', 'krrrrrgrrrrrrk']
  };
  const cultLegs = {
    a: ['krrrrrrrrrrrrk', '.krrrrrrrrrrk.', '.krrrrrrrrrrk.', '.krrkrrrrkrrk.', '.krrkrrrrkrrk.', '.kkk.kkkk.kkk.'],
    b: ['krrrrrrrrrrrrk', '.krrrrrrrrrrk.', '.krrrrrrrrrrk.', '.krrkrrrrkrrk.', 'krrk.krrk.krrk', 'kkk..kkkk..kkk']
  };
  const cp = (robe, robeHi, eye, rune) => ({ k: '#0b0712', r: robe, R: robeHi, e: eye, g: rune });
  const palMelee = cp('#2a2038', '#41345a', '#ff3b4f', '#6bff7a');
  const palRanged = cp('#2e2230', '#4a3350', '#ffb02e', '#ff7a2e');
  const palHealer = cp('#24323c', '#3c5664', '#7af0ff', '#ffffff');
  const palElite = cp('#1a1424', '#33284a', '#ff2d6f', '#b6ff3a');
  for (const k of ['a', 'b']) {
    SPR['melee_' + k] = mkSprite(cultBody.concat(cultChest.a, cultLegs[k]), palMelee);
    SPR['ranged_' + k] = mkSprite(cultBody.concat(cultChest.a, cultLegs[k]), palRanged);
    SPR['healer_' + k] = mkSprite(cultBody.concat(cultChest.h, cultLegs[k]), palHealer);
  }
  // ---- 第二章新怪：盾卫 / 自爆教徒 / 巫师 ----
  const shieldBody = [
    '....kkkkkk....',
    '...kzzzzzzk...',
    '..kzzZZZZzzk..',
    '..kzkkkkkkzk..',
    '..kzkeeeeezk..',
    '..kzkeeeeezk..',
    '..kzkkkkkkzk..',
    '..kzzzzzzzzk..',
    'kzzzzzzzzzzzzk'];
  const bomberBody = [
    '....kkkkkk....',
    '...krrrrrrk...',
    '..krrRRRRrrk..',
    '..krkkkkkkrk..',
    '..krkeeeeerk..',
    '..krkeeeeerk..',
    '..krrkkkkrrk..',
    '..krrrrrrrrk..',
    'krrrrrrrrrrrrk'];
  const warlockBody = [
    '......kk......',
    '.....kggk.....',
    '....kggggk....',
    '...kggggggk...',
    '..kkkkkkkkkk..',
    '..krrrrrrrrk..',
    '..krkeeeeerk..',
    '..krkeeeeerk..',
    '..krrkkkkrrk..',
    '..krrrrrrrrk..',
    'krrrrrrrrrrrrk'];
  const palShield = { k: '#0b0712', r: '#232a3a', R: '#3d4a66', e: '#ff3b4f', g: '#c9d2e0', z: '#6c7684', Z: '#a9b4c2' };
  const palBomber = cp('#3a1a1a', '#6a2a2a', '#ffd24a', '#ff7a6a');
  const palWarlock = cp('#1a2a22', '#2f4a3a', '#6bff7a', '#b6ff3a');
  for (const k of ['a', 'b']) {
    SPR['shield_' + k] = mkSprite(shieldBody.concat(cultChest.a, cultLegs[k]), palShield);
    SPR['bomber_' + k] = mkSprite(bomberBody.concat(cultChest.a, cultLegs[k]), palBomber);
    SPR['warlock_' + k] = mkSprite(warlockBody.concat(cultChest.h, cultLegs[k]), palWarlock);
  }

  SPR.flyer = mkSprite([
    '....kkkkkk......',
    '..kkrrrrrrkk....',
    '.krrrRRRrrrrk...',
    '.krrkkkkkkrrk...',
    '.krkeeeeeekrk...',
    '.krrkkkkkkrrk...',
    '.krrrrrrrrrrk...',
    'krrrrrrrrrrrrk..',
    'krrrggrrggrrrk..',
    '.krrrrrrrrrrk...',
    '.krrrrrrrrrrk...',
    '..krrkrrkrrk....',
    '..krk.krk.krk...',
    '...k...k...k....'], cp('#2a2038', '#41345a', '#c86bff', '#ff3b8a'));

  // ---- 精英：铁锅护法 ----
  SPR.elite_pot = mkSprite([
    '......kkkkkkkk......',
    '....kkzzzzzzzzkk....',
    '...kzzzZZZZZZzzzk...',
    '..kzzzkkkkkkkkzzzk..',
    '..kzzkrrrrrrrrkzzk..',
    '..kzzkrkeeeeekrzzk..',
    '..kzzkrrrrrrrrkzzk..',
    '...kkrrrrrrrrrrkk...',
    '..krrrrrrrrrrrrrrk..',
    '.krrrAArrrrrrAArrrk.',
    'krrrrAArrrrrrAArrrrk',
    'krrrrrrrrrrrrrrrrrrk',
    'krrrrAArrrrrrAArrrrk',
    'krrrrAArrrrrrAArrrrk',
    'krrrrrrrrrrrrrrrrrrk',
    'krrrrrrrrrrrrrrrrrrk',
    '.krrrrrrrrrrrrrrrrk.',
    '.krrrrrrrrrrrrrrrrk.',
    '.krrrrkrrrrrrkrrrrk.',
    '.krrrrkrrrrrrkrrrrk.',
    '.krrrrkrrrrrrkrrrrk.',
    '.kkkkkkkkkkkkkkkkkk.'],
    { k: '#0b0712', r: '#1d162a', z: '#6c7684', Z: '#a9b4c2', e: '#ff2d6f', A: '#7a2f3a' });
  SPR.elite_pot.w = mkWhite(SPR.elite_pot, '#ffffff');

  // ---- 精英：传教士 ----
  SPR.elite_pre = mkSprite([
    '.......kk.........',
    '......krrk........',
    '.....krrrrk.......',
    '....krrrrrrk......',
    '....krkkkkkrk....',
    '....krkeeeekrk....',
    '....krrrrrrrk.....',
    '...krrrrrrrrrk....',
    '..krrrrrrrrrrrk...',
    '.krrrggrrrggrrrk..',
    '.krrrggrrrggrrrk..',
    '.krrrrrrrrrrrrrk..',
    '.krrrrrrrrrrrrrk..',
    '.krrrrrrrrrrrrrk..',
    '.krrrrrrrrrrrrrk..',
    '.krrrrrrrrrrrrrk..',
    '.krrrrrrrrrrrrrk..',
    '..krrrrrrrrrrrk...',
    '..krrrrrrrrrrrk...',
    '..krrrkrrrkkrrk...',
    '..krrrkrrrrkrrk...',
    '..kkkk.kkkk.kkk...'], palElite);
  SPR.elite_pre.w = mkWhite(SPR.elite_pre, '#ffffff');

  // ---- 召唤物 ----
  SPR.file = mkSprite([
    'kkkkkkkkkk',
    'kyyyyyyyyk',
    'kyyyyyyyyk',
    'kykkkkkkyk',
    'kyyyyyyyyk',
    'kykkkkkkyk',
    'kyyyyyyyyk',
    'kkkkkkkkkk'], { k: '#1a1020', y: '#ffd24a' });
  SPR.file.w = mkWhite(SPR.file);
  SPR.egg = mkSprite([
    '...kkk...',
    '..kwwwk..',
    '.kwwwwwk.',
    '.kwwwwwk.',
    'kwwwwwwwk',
    'kwwwwwwwk',
    '.kwwwwwk.',
    '..kkkkk..'], { k: '#1a1020', w: '#fff3d6' });

  // ---- 掉落物 ----
  SPR.coin = mkSprite([
    '..kkkk..',
    '.kYYYYk.',
    'kYYkkYYk',
    'kYkYYkYk',
    'kYkYYkYk',
    'kYYkkYYk',
    '.kYYYYk.',
    '..kkkk..'], { k: '#7a4a08', Y: '#ffd24a' });
  SPR.medkit = mkSprite([
    '.kkkkkkkk.',
    'kwwwwwwwwk',
    'kwwwwrwwwk',
    'kwwrrrrwwk',
    'kwwwwrwwwk',
    'kwwwwwwwwk',
    'kwwwwwwwwk',
    '.kkkkkkkk.'], { k: '#1a1020', w: '#f6f3ea', r: '#ff3b5c' });
  SPR.ammo = mkSprite([
    '..kkkkk..',
    '.kbbbbbk.',
    '.kbyyybk.',
    '.kbyyybk.',
    '.kbbbbbk.',
    '.kbbbbbk.',
    'kbbbbbbbk',
    'kkkkkkkkk'], { k: '#1a1020', b: '#3d62b0', y: '#ffd24a' });
  SPR.car = mkSprite([
    '..kkkkkk..',
    '.kbbwwbbk.',
    'kwwwwwwwwk',
    'kwwwwwwwwk',
    'kkkkkkkkkk',
    '.kk....kk.'], { k: '#140c1c', w: '#f2f2f2', b: '#6fb6ff' });
  SPR.heart10 = mkSprite([    '..kkk..kkk..',
    '.krrrkrrrrk.',
    'krrrrrrrrrrk',
    'krrwwrrrrrrk',
    'krrwwrrrrrrk',
    '.krrrrrrrrk.',
    '..krrrrrrk..',
    '...krrrrk...',
    '....krrk....',
    '.....kk.....'], { k: '#2a0010', r: '#ff2d6f', w: '#fff3d6' });
  // 辣条：捡到大招冷却 -3s
  SPR.snack = mkSprite([
    '.kkkkkkkk.',
    'krrrrrrrrk',
    'krYYYYYYrk',
    'krrrrrrrrk',
    'krrrrrrrrk',
    'krYYYYYYrk',
    'krrrrrrrrk',
    '.kkkkkkkk.'], { k: '#1a1020', r: '#e8443a', Y: '#ffd24a' });

  // 关卡里用到的像素字招牌（缓存）
  SPR._text = {};
}
function ptext(str, size, color) {
  const key = str + '|' + size + '|' + color;
  if (!SPR._text[key]) SPR._text[key] = pixelText(str, size, color);
  return SPR._text[key];
}

// ---- 三菱 EVO（大招专用，程序化绘制）----
function drawEvo(g, x, y, dir, t) {
  g.save(); g.translate(Math.round(x), Math.round(y)); g.scale(dir, 1);
  const bob = Math.sin(t * 40) > 0 ? 0 : 1;
  const F = (a, b, c, d, col) => { g.fillStyle = col; g.fillRect(Math.round(a), Math.round(b), Math.round(c), Math.round(d)); };
  // 尾焰
  for (let i = 0; i < 5; i++) F(-44 - i * 3 + rnd(0, 2), -8 + bob + rnd(-1, 2), 3, 2, i < 2 ? '#fff3a0' : i < 4 ? '#ffb02e' : '#ff3b2e');
  // 车身
  F(-22, -9 + bob, 44, 6, '#f4f4f4');        // 下车身
  F(-22, -4 + bob, 44, 2, '#d9d9d9');
  F(-12, -16 + bob, 24, 7, '#f4f4f4');       // 车顶
  F(-10, -15 + bob, 10, 5, '#3a5a8a');       // 后窗
  F(2, -15 + bob, 9, 5, '#6fb6ff');          // 前窗
  F(-22, -7 + bob, 44, 1, '#e8443a');        // 红色腰线
  F(-24, -18 + bob, 5, 2, '#e8443a');        // 尾翼
  F(-22, -16 + bob, 2, 7, '#e8443a');
  F(20, -8 + bob, 3, 3, '#fff3a0');          // 大灯
  F(-22, -4 + bob, 3, 3, '#ff3b2e');         // 尾灯
  F(-2, -5 + bob, 12, 1, '#1a1020');         // 进气格栅
  // 轮子
  for (const wx of [-14, 13]) {
    F(wx - 4, -5, 8, 8, '#140c1c'); F(wx - 2, -3, 4, 4, '#9aa4b5');
    const a = Math.floor(t * 30) % 2; F(wx - 1 + a, -2, 2, 2, '#140c1c');
  }
  g.restore();
}
