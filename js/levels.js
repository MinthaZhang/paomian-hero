// ===== 关卡：主题美术、刷怪脚本、剧情 =====
function srnd(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
function gradV(g, y0, y1, cols) {
  const gr = g.createLinearGradient(0, y0, 0, y1);
  cols.forEach((c, i) => gr.addColorStop(i / (cols.length - 1), c));
  g.fillStyle = gr; g.fillRect(0, 0, W, H);
}
function paintStars(g, n, seed, maxY = 170) {
  const r = srnd(seed);
  for (let i = 0; i < n; i++) { g.fillStyle = r() < 0.2 ? '#ffd24a' : r() < 0.5 ? '#c9c2ff' : '#ffffff'; g.globalAlpha = 0.35 + r() * 0.6; g.fillRect(r() * W | 0, r() * maxY | 0, 1, 1); }
  g.globalAlpha = 1;
}
function crescent(g, cx, cy, r, col) {
  const c = mkCanvas(r * 2 + 4, r * 2 + 4), x = c.getContext('2d'), o = r + 2;
  disc(x, o, o, r, col); x.globalCompositeOperation = 'destination-out'; disc(x, o + Math.round(r * 0.55), o - Math.round(r * 0.35), r - 1, '#000');
  g.drawImage(c, cx - o, cy - o);
}
function paintSkyline(w, base, c, winC, seed, minH, maxH, winP = 0.3) {
  const cv = mkCanvas(w, H), g = cv.getContext('2d'), r = srnd(seed);
  let x = -12;
  while (x < w) {
    const bw = 18 + (r() * 40 | 0), bh = minH + (r() * (maxH - minH) | 0);
    g.fillStyle = c; g.fillRect(x, base - bh, bw, bh + 80);
    g.fillStyle = winC;
    for (let wy = base - bh + 5; wy < base - 6; wy += 8) for (let wx = x + 3; wx < x + bw - 4; wx += 6) if (r() < winP) g.fillRect(wx, wy, 2, 3);
    x += bw + (r() * 10 | 0);
  }
  return cv;
}
function paintGround(g, len, top, body, line, tile, seed) {
  const r = srnd(seed);
  g.fillStyle = body; g.fillRect(0, GROUND, len, H - GROUND);
  g.fillStyle = top; g.fillRect(0, GROUND, len, 3);
  g.fillStyle = line;
  for (let x = 0; x < len; x += tile) g.fillRect(x, GROUND + 3, 1, H - GROUND - 3);
  for (let y = GROUND + 13; y < H; y += 13) g.fillRect(0, y, len, 1);
  for (let i = 0; i < len / 6; i++) { g.fillStyle = r() < 0.5 ? line : top; g.globalAlpha = 0.25; g.fillRect(r() * len | 0, GROUND + 5 + (r() * (H - GROUND - 8) | 0), 2 + (r() * 3 | 0), 1); }
  g.globalAlpha = 1;
}
function drawPlatforms(g, plats, c1, c2, c3) {
  for (const p of plats) {
    g.fillStyle = '#0b0712'; g.fillRect(p.x - 1, p.y - 1, p.w + 2, 7);
    g.fillStyle = c1; g.fillRect(p.x, p.y, p.w, 5);
    g.fillStyle = c2; g.fillRect(p.x, p.y, p.w, 1);
    g.fillStyle = c3; g.fillRect(p.x, p.y + 4, p.w, 1);
  }
}
function sign(g, str, x, y, bg, fg = '#fff3d6', size = 11) {
  const t = pixelText(str, size, fg);
  g.fillStyle = '#0b0712'; g.fillRect(x - 1, y - 1, t.width + 1, t.height);
  g.fillStyle = bg; g.fillRect(x, y, t.width - 1, t.height - 2);
  g.drawImage(t, x, y);
}

// ---------- 主题 1：天津某高校 · 夜 ----------
const THEME = {
  campus: {
    bgm: 'campus',
    paint(len, plats) {
      const sky = mkCanvas(W, H), s = sky.getContext('2d');
      gradV(s, 0, GROUND, ['#0b0a22', '#241a4a', '#4a2a5e', '#7a3a5a']);
      paintStars(s, 90, 3);
      disc(s, 388, 42, 17, 'rgba(255,243,214,.07)'); crescent(s, 388, 42, 10, '#fff3d6');
      const far = paintSkyline(W + (len * 0.2 | 0) + 20, GROUND - 10, '#1b1538', '#6a5aa8', 5, 30, 90, 0.22);
      // 中景：校园建筑
      const mw = W + (len * 0.5 | 0) + 40, mid = mkCanvas(mw, H), g = mid.getContext('2d'), r = srnd(11);
      const signs = ['食堂', '宿舍楼', '图书馆', '快递驿站', '考研室', '热水房', '校医院', '二食堂', '充饭卡', '煎饼果子', '网吧', '澡堂', '打印店', '自习室'];
      let x = -10, i = 0;
      while (x < mw) {
        const bw = 74 + (r() * 56 | 0), bh = 62 + (r() * 62 | 0), y = GROUND - 8 - bh;
        g.fillStyle = '#1f1a3e'; g.fillRect(x, y, bw, bh + 20);
        g.fillStyle = '#2e2756'; g.fillRect(x, y, bw, 3);
        g.fillStyle = '#191434'; g.fillRect(x + bw - 3, y + 3, 3, bh);
        for (let wy = y + 20; wy < GROUND - 26; wy += 13) for (let wx = x + 6; wx < x + bw - 10; wx += 12) {
          const lit = r() < 0.42; g.fillStyle = lit ? (r() < 0.2 ? '#7af0ff' : '#ffd24a') : '#130f28'; g.fillRect(wx, wy, 7, 8);
          if (lit) { g.fillStyle = 'rgba(255,210,74,.10)'; g.fillRect(wx - 2, wy - 2, 11, 12); }
        }
        g.fillStyle = '#0e0a1e'; g.fillRect(x + bw / 2 - 8, GROUND - 26, 16, 26);
        g.fillStyle = '#ffd24a'; g.fillRect(x + bw / 2 - 8, GROUND - 26, 16, 1);
        sign(g, signs[i % signs.length], x + 4, y + 5, i % 3 === 0 ? '#e8443a' : i % 3 === 1 ? '#2f6fd0' : '#3a8f4a');
        if (r() < 0.5) { // 晾衣绳
          const ly = GROUND - 30 - r() * 30, cols = ['#ff3b5c', '#7af0ff', '#ffd24a', '#f6f3ea', '#b6ff3a'];
          g.fillStyle = '#8a84a8'; g.fillRect(x + 4, ly, bw - 8, 1);
          for (let cx = x + 8; cx < x + bw - 12; cx += 9) { g.fillStyle = cols[(cx * 7 + i) % cols.length]; g.fillRect(cx, ly + 1, 5, 6 + ((cx * 3 + i) % 5)); }
        }
        x += bw + 6 + (r() * 26 | 0); i++;
      }
      // 近景
      const near = mkCanvas(len, H), n = near.getContext('2d'), r2 = srnd(23);
      paintGround(n, len, '#7a6aa0', '#2c2648', '#221d3a', 16, 7);
      for (let lx = 60; lx < len; lx += 190 + (r2() * 60 | 0)) { // 路灯
        n.fillStyle = '#3a3458'; n.fillRect(lx, GROUND - 52, 2, 52); n.fillRect(lx - 3, GROUND - 54, 8, 2);
        n.fillStyle = '#fff3a0'; n.fillRect(lx - 2, GROUND - 52, 6, 2);
        n.fillStyle = 'rgba(255,243,160,.07)'; n.fillRect(lx - 16, GROUND - 50, 34, 50);
      }
      for (let bx = 140; bx < len; bx += 260 + (r2() * 120 | 0)) { // 垃圾桶 / 消防栓 / 自行车
        const k = (bx / 40 | 0) % 3;
        if (k === 0) { n.fillStyle = '#2f6f4a'; n.fillRect(bx, GROUND - 12, 10, 12); n.fillStyle = '#3f8f5a'; n.fillRect(bx - 1, GROUND - 14, 12, 3); }
        else if (k === 1) { n.fillStyle = '#e8443a'; n.fillRect(bx, GROUND - 9, 6, 9); n.fillStyle = '#ff7a6a'; n.fillRect(bx - 1, GROUND - 11, 8, 3); }
        else { n.fillStyle = '#9aa4b5'; n.fillRect(bx, GROUND - 10, 16, 1); n.fillRect(bx + 2, GROUND - 13, 6, 1); n.fillStyle = '#140c1c'; n.fillRect(bx, GROUND - 6, 5, 5); n.fillRect(bx + 11, GROUND - 6, 5, 5); n.fillStyle = '#e8443a'; n.fillRect(bx + 12, GROUND - 14, 6, 3); }
      }
      drawPlatforms(n, plats, '#8a5a36', '#c98a52', '#5a3a22');
      return { sky, far, mid, near, pf: 0.2, pm: 0.5 };
    }
  },
  // ---------- 主题 2：影流迪厅 · 霓虹 ----------
  disco: {
    bgm: 'disco',
    paint(len, plats) {
      const sky = mkCanvas(W, H), s = sky.getContext('2d');
      gradV(s, 0, GROUND, ['#0a0418', '#2a0a3e', '#5a1060', '#a01a6a']);
      paintStars(s, 60, 9, 120);
      disc(s, 84, 44, 21, 'rgba(255,122,208,.10)'); crescent(s, 84, 44, 13, '#ff9ad8');
      const far = paintSkyline(W + (len * 0.2 | 0) + 20, GROUND - 12, '#1c0a30', '#ff3d9a', 15, 40, 110, 0.18);
      const mw = W + (len * 0.5 | 0) + 40, mid = mkCanvas(mw, H), g = mid.getContext('2d'), r = srnd(31);
      const signs = ['黑江迪厅', '蹦迪', 'KTV', '摇', '全场五折', '舞池', '蹦迪', '夜宵', ' disco', '精酿', '算命', '按摩'];
      let x = -10, i = 0;
      while (x < mw) {
        const bw = 64 + (r() * 60 | 0), bh = 70 + (r() * 70 | 0), y = GROUND - 8 - bh;
        g.fillStyle = '#160a26'; g.fillRect(x, y, bw, bh + 20);
        g.fillStyle = i % 2 ? '#ff3d9a' : '#3df0ff'; g.fillRect(x, y, bw, 1); g.fillRect(x, y, 1, bh);
        g.fillStyle = 'rgba(255,61,154,.06)'; g.fillRect(x - 2, y - 2, bw + 4, bh + 4);
        for (let wy = y + 26; wy < GROUND - 30; wy += 15) for (let wx = x + 8; wx < x + bw - 12; wx += 14) {
          const lit = r() < 0.5; g.fillStyle = lit ? (r() < 0.5 ? '#ff3d9a' : '#3df0ff') : '#0e0618'; g.fillRect(wx, wy, 8, 9);
        }
        sign(g, signs[i % signs.length], x + 5, y + 8, i % 2 ? '#3a0f5a' : '#0f3a4a', i % 2 ? '#ff7ad0' : '#7afcff', 12);
        g.fillStyle = '#0a0412'; g.fillRect(x + bw / 2 - 10, GROUND - 28, 20, 28);
        g.fillStyle = i % 2 ? '#ff3d9a' : '#3df0ff'; g.fillRect(x + bw / 2 - 10, GROUND - 28, 20, 1);
        x += bw + 8 + (r() * 30 | 0); i++;
      }
      const near = mkCanvas(len, H), n = near.getContext('2d'), r2 = srnd(41);
      paintGround(n, len, '#c23a9a', '#1a0e2a', '#120a1e', 24, 13);
      for (let lx = 40; lx < len; lx += 150 + (r2() * 80 | 0)) { // 音箱柱
        n.fillStyle = '#0b0712'; n.fillRect(lx, GROUND - 30, 14, 30); n.fillStyle = '#2a2038'; n.fillRect(lx + 1, GROUND - 29, 12, 28);
        n.fillStyle = '#6a5a8a'; n.fillRect(lx + 4, GROUND - 25, 6, 6); n.fillRect(lx + 3, GROUND - 14, 8, 8);
        n.fillStyle = '#ff3d9a'; n.fillRect(lx + 6, GROUND - 3, 2, 1);
      }
      drawPlatforms(n, plats, '#2a2038', '#ff3d9a', '#3df0ff');
      return {
        sky, far, mid, near, pf: 0.2, pm: 0.5,
        overlay(g2, cam, t) { // 地板灯
          const off = Math.floor(cam) % 24;
          for (let x = -off; x < W; x += 24) {
            const k = (Math.floor((x + cam) / 24) + Math.floor(t * 4)) % 4;
            g2.fillStyle = ['rgba(255,61,154,.35)', 'rgba(61,240,255,.35)', 'rgba(255,210,74,.3)', 'rgba(182,255,58,.25)'][k];
            g2.fillRect(x + 1, GROUND + 1, 22, 2);
          }
        }
      };
    }
  },
  // ---------- 主题 3：军训修罗场 · 黎明 ----------
  army: {
    bgm: 'army',
    paint(len, plats) {
      const sky = mkCanvas(W, H), s = sky.getContext('2d');
      gradV(s, 0, GROUND, ['#1d3a5a', '#3a6a8a', '#c98a5a', '#ffb86a']);
      disc(s, 316, 136, 26, 'rgba(255,243,160,.16)'); disc(s, 316, 136, 16, '#fff3a0');
      const fw = W + (len * 0.2 | 0) + 20, far = mkCanvas(fw, H), f = far.getContext('2d'), rf = srnd(51);
      for (let x = 0; x < fw; x += 2) { // 远山
        const h = 40 + Math.sin(x * 0.013) * 18 + Math.sin(x * 0.037 + 1) * 10 + rf() * 2;
        f.fillStyle = '#3a4a5a'; f.fillRect(x, GROUND - 20 - h, 2, h + 40);
      }
      const mw = W + (len * 0.5 | 0) + 40, mid = mkCanvas(mw, H), g = mid.getContext('2d'), r = srnd(61);
      const banners = ['流血流汗不流泪', '掉皮掉肉不掉队', '提高警惕', '黑江黑江', '信黑江得永生', '教官最帅', '五公里', '正步走', '不许笑', '报数'];
      let x = -20, i = 0;
      while (x < mw) {
        const k = i % 3;
        if (k === 0) { // 军用帐篷
          const bw = 80 + (r() * 30 | 0);
          g.fillStyle = '#4a5a3a'; g.fillRect(x, GROUND - 46, bw, 56);
          g.fillStyle = '#3a4a2e'; g.fillRect(x, GROUND - 46, bw, 4);
          g.fillStyle = '#1a2014'; g.fillRect(x + bw / 2 - 9, GROUND - 30, 18, 40);
          g.fillStyle = '#e8443a'; g.fillRect(x + 6, GROUND - 40, bw - 12, 3);
          x += bw + 14;
        } else if (k === 1) { // 瞭望塔 + 横幅
          g.fillStyle = '#5a4632'; g.fillRect(x + 6, GROUND - 110, 3, 120); g.fillRect(x + 36, GROUND - 110, 3, 120);
          g.fillStyle = '#6a543a'; g.fillRect(x, GROUND - 120, 46, 12); g.fillRect(x + 4, GROUND - 104, 38, 3);
          g.fillStyle = '#e8443a'; g.fillRect(x + 3, GROUND - 90, 40, 16);
          sign(g, banners[i % banners.length], x + 4, GROUND - 89, '#e8443a', '#fff3d6', 10);
          x += 66;
        } else { // 坦克
          g.fillStyle = '#3f4f33'; g.fillRect(x, GROUND - 26, 62, 22); g.fillRect(x + 16, GROUND - 40, 30, 15);
          g.fillStyle = '#2f3a26'; g.fillRect(x + 44, GROUND - 36, 34, 4);
          g.fillStyle = '#1a2014'; g.fillRect(x - 2, GROUND - 8, 66, 8);
          for (let wx = x + 2; wx < x + 60; wx += 10) { g.fillStyle = '#4a5a3a'; g.fillRect(wx, GROUND - 6, 6, 4); }
          x += 80;
        }
        i++;
      }
      const near = mkCanvas(len, H), n = near.getContext('2d'), r2 = srnd(71);
      paintGround(n, len, '#b08a5a', '#5a4630', '#4a3a28', 20, 17);
      for (let lx = 80; lx < len; lx += 200 + (r2() * 100 | 0)) { // 沙袋 / 靶子
        if (((lx / 50) | 0) % 2) { n.fillStyle = '#8a7a52'; for (let k = 0; k < 3; k++) n.fillRect(lx + k % 2 * 4, GROUND - 6 - k * 5, 16, 5); n.fillStyle = '#6a5a3a'; n.fillRect(lx, GROUND - 2, 16, 1); }
        else { n.fillStyle = '#6a543a'; n.fillRect(lx + 8, GROUND - 26, 2, 26); n.fillStyle = '#f6f3ea'; n.fillRect(lx, GROUND - 42, 18, 18); n.fillStyle = '#e8443a'; n.fillRect(lx + 6, GROUND - 36, 6, 6); n.fillStyle = '#f6f3ea'; n.fillRect(lx + 8, GROUND - 34, 2, 2); }
      }
      drawPlatforms(n, plats, '#4a5a3a', '#7a8a5a', '#2f3a26');
      return { sky, far, mid, near, pf: 0.2, pm: 0.5 };
    }
  },
  // ---------- 主题 4：黑江教总坛 · 血空 ----------
  cult: {
    bgm: 'cult',
    paint(len, plats, v) {
      const sky = mkCanvas(W, H), s = sky.getContext('2d');
      gradV(s, 0, GROUND, v === 2 ? ['#0a0420', '#2a1060', '#6a1a8a', '#d48a2a'] : ['#1a0208', '#4a0a18', '#8a1420', '#d4302a']);
      const r = srnd(81);
      for (let i = 0; i < 14; i++) { s.fillStyle = 'rgba(20,0,6,.5)'; s.fillRect(r() * W | 0, 10 + (r() * 90 | 0), 40 + (r() * 80 | 0), 6 + (r() * 8 | 0)); }
      if (v === 2) { // 圣光中的巨大神圣萝卜
        s.fillStyle = 'rgba(255,243,160,.10)'; for (let k = 0; k < 7; k++) s.fillRect(198 + k * 12, 0, 6, 130);
        s.fillStyle = '#fff3d6'; s.fillRect(226, 40, 28, 70); s.fillRect(232, 110, 16, 10); s.fillRect(238, 120, 6, 6);
        s.fillStyle = '#6bff7a'; s.fillRect(220, 22, 40, 20); s.fillRect(226, 8, 10, 18); s.fillRect(238, 2, 8, 22); s.fillRect(250, 10, 8, 16);
        s.fillStyle = '#ffd24a'; s.fillRect(232, 60, 16, 3); s.fillRect(232, 74, 16, 3);
      } else {
        // 天上的邪神之眼
        s.fillStyle = '#12020a';
        for (let k = 0; k < 9; k++) s.fillRect(204 + k * 9, 78 + ((k * 7) % 5) * 4, 5, 18 + ((k * 3) % 4) * 6);
        disc(s, 240, 58, 32, '#12020a'); disc(s, 240, 58, 27, '#2a0612');
        disc(s, 240, 58, 15, '#ff2d6f'); disc(s, 240, 58, 8, '#ffd24a'); disc(s, 240, 58, 3, '#12020a');
      }
      const far = paintSkyline(W + (len * 0.2 | 0) + 20, GROUND - 6, '#22060e', '#ff2d6f', 91, 30, 120, 0.08);
      const mw = W + (len * 0.5 | 0) + 40, mid = mkCanvas(mw, H), g = mid.getContext('2d'), r2 = srnd(101);
      const banners = ['黑江黑江', '教我飞翔', '邪神降临', '世界灭亡', '进群送鸡蛋', '信黑江', '得永生', '花构教主', '千秋万代', '一统江湖'];
      let x = -10, i = 0;
      while (x < mw) {
        const bw = 20 + (r2() * 16 | 0), bh = 80 + (r2() * 70 | 0), y = GROUND - 6 - bh;
        g.fillStyle = '#1a0a14'; g.fillRect(x, y, bw, bh + 20);
        g.fillStyle = '#2a1018'; g.fillRect(x, y, 3, bh);
        g.fillStyle = '#6bff7a'; for (let k = 0; k < 4; k++) g.fillRect(x + bw / 2 - 1, y + 12 + k * 14, 2, 7);
        g.fillStyle = '#ff2d6f'; g.fillRect(x - 2, y - 4, bw + 4, 4);
        if (i % 2 === 0) { const b = pixelText(banners[i % banners.length], 11, '#ffd24a'); g.fillStyle = '#5a0a1a'; g.fillRect(x + bw + 8, GROUND - 110, b.width + 2, 96); g.drawImage(b, x + bw + 9, GROUND - 108); g.fillStyle = '#3a2a1a'; g.fillRect(x + bw + 8, GROUND - 16, 2, 16); g.fillRect(x + bw + b.width + 6, GROUND - 16, 2, 16); }
        x += bw + 30 + (r2() * 40 | 0); i++;
      }
      const near = mkCanvas(len, H), n = near.getContext('2d'), r3 = srnd(111);
      paintGround(n, len, '#a01a2a', '#1c0a12', '#12060c', 24, 19);
      for (let lx = 30; lx < len; lx += 120 + (r3() * 80 | 0)) { // 蜡烛
        n.fillStyle = '#fff3d6'; n.fillRect(lx, GROUND - 7, 3, 7); n.fillStyle = '#ffb02e'; n.fillRect(lx, GROUND - 10, 3, 3);
        n.fillStyle = 'rgba(255,176,46,.12)'; n.fillRect(lx - 6, GROUND - 14, 15, 14);
      }
      for (let lx = 90; lx < len; lx += 240) { n.fillStyle = '#6bff7a'; n.fillRect(lx, GROUND + 6, 8, 1); n.fillRect(lx + 3, GROUND + 3, 1, 8); }
      drawPlatforms(n, plats, '#3a2430', '#ff2d6f', '#1a0a14');
      return { sky, far, mid, near, pf: 0.2, pm: 0.5 };
    }
  },
  // 第二章终章：总坛 · 圣光变体
  cult2: { bgm: 'cult', paint(len, plats) { return THEME.cult.paint(len, plats, 2); } },
  // ---------- 主题 5：生化实验室 · 荧光 ----------
  lab: {
    bgm: 'lab',
    paint(len, plats) {
      const sky = mkCanvas(W, H), s = sky.getContext('2d');
      gradV(s, 0, GROUND, ['#04121a', '#0a2a30', '#0f4a44', '#1a6a50']);
      for (let i = 0; i < 10; i++) { s.fillStyle = 'rgba(122,252,255,.12)'; s.fillRect(18 + i * 48, 18, 26, 5); s.fillStyle = 'rgba(122,252,255,.05)'; s.fillRect(14 + i * 48, 23, 34, 60); }
      const far = mkCanvas(W + (len * 0.2 | 0) + 20, H), f = far.getContext('2d'), rf = srnd(141);
      for (let x = 10; x < far.width; x += 46 + (rf() * 20 | 0)) { // 标本罐
        const h = 40 + (rf() * 50 | 0);
        f.fillStyle = '#0b2a2e'; f.fillRect(x, GROUND - 12 - h, 26, h + 20);
        f.fillStyle = '#124a44'; f.fillRect(x + 2, GROUND - 10 - h, 22, h);
        f.fillStyle = rf() < 0.5 ? '#6bff7a' : '#7afcff'; f.globalAlpha = 0.5; f.fillRect(x + 4, GROUND - 8 - h * 0.6, 18, h * 0.6 - 2); f.globalAlpha = 1;
        f.fillStyle = '#d6ffb0'; f.fillRect(x + 10, GROUND - 12 - h * 0.6 - rf() * 10, 3, 5);
        f.fillStyle = '#2a6a66'; f.fillRect(x - 2, GROUND - 14 - h, 30, 4);
      }
      const mw = W + (len * 0.5 | 0) + 40, mid = mkCanvas(mw, H), g = mid.getContext('2d'), r = srnd(151);
      const boards = ['E=mc²', 'f(x)=0', '挂科率99%', '黑江教义', '实验守则', '禁止明火', '样本0417', '培养皿'];
      const cols = ['#6bff7a', '#7afcff', '#ff7a6a', '#ffd24a', '#c86bff'];
      let x = -10, i = 0;
      while (x < mw) {
        const k = i % 3;
        if (k === 0) { // 黑板
          const bw = 110 + (r() * 40 | 0);
          g.fillStyle = '#0d2a22'; g.fillRect(x, GROUND - 96, bw, 58);
          g.fillStyle = '#8a5a36'; g.fillRect(x - 2, GROUND - 98, bw + 4, 3); g.fillRect(x - 2, GROUND - 38, bw + 4, 3);
          g.drawImage(pixelText(boards[i % boards.length], 11, '#d6ffb0'), x + 6, GROUND - 88);
          g.fillStyle = '#d6ffb0'; for (let q = 0; q < 3; q++) g.fillRect(x + 8, GROUND - 66 + q * 8, 30 + r() * 50, 1);
          g.fillStyle = '#3a4a44'; g.fillRect(x + bw / 2 - 2, GROUND - 38, 4, 40);
          x += bw + 16;
        } else if (k === 1) { // 试剂柜
          const bw = 70 + (r() * 30 | 0), bh = 90 + (r() * 30 | 0), y = GROUND - 8 - bh;
          g.fillStyle = '#12343a'; g.fillRect(x, y, bw, bh + 20);
          g.fillStyle = '#1d4a50'; g.fillRect(x, y, bw, 3);
          for (let sy = y + 10; sy < GROUND - 24; sy += 22) {
            g.fillStyle = '#0b2428'; g.fillRect(x + 4, sy, bw - 8, 16);
            for (let bx = x + 7; bx < x + bw - 10; bx += 9) { g.fillStyle = cols[((bx * 3 + sy) | 0) % cols.length]; g.fillRect(bx, sy + 5, 5, 10); g.fillStyle = '#d6ffb0'; g.fillRect(bx + 1, sy + 3, 3, 2); }
          }
          x += bw + 12;
        } else { // 通风橱
          g.fillStyle = '#1a3a40'; g.fillRect(x, GROUND - 70, 60, 80); g.fillStyle = '#0a1e22'; g.fillRect(x + 6, GROUND - 62, 48, 40);
          g.fillStyle = '#6bff7a'; g.globalAlpha = 0.35; g.fillRect(x + 10, GROUND - 30, 12, 8); g.fillRect(x + 28, GROUND - 34, 10, 12); g.globalAlpha = 1;
          g.fillStyle = '#2a5a60'; g.fillRect(x, GROUND - 72, 60, 3);
          x += 74;
        }
        i++;
      }
      const near = mkCanvas(len, H), n = near.getContext('2d'), r2 = srnd(161);
      paintGround(n, len, '#3a8a80', '#0f2a2c', '#0a1e20', 20, 23);
      for (let lx = 60; lx < len; lx += 170 + (r2() * 90 | 0)) { // 烧杯 / 管道
        if (((lx / 50) | 0) % 2) { n.fillStyle = '#7afcff'; n.globalAlpha = 0.6; n.fillRect(lx, GROUND - 12, 8, 12); n.fillStyle = '#d6ffb0'; n.fillRect(lx + 1, GROUND - 9, 6, 6); n.globalAlpha = 1; n.fillStyle = '#2a5a60'; n.fillRect(lx + 9, GROUND - 20, 2, 20); n.fillRect(lx + 9, GROUND - 20, 10, 2); }
        else { n.fillStyle = '#2a5a60'; n.fillRect(lx, GROUND - 30, 3, 30); n.fillRect(lx, GROUND - 30, 14, 3); n.fillStyle = '#6bff7a'; n.fillRect(lx + 12, GROUND - 27, 2, 2); }
      }
      drawPlatforms(n, plats, '#2a5a60', '#7afcff', '#12343a');
      return {
        sky, far, mid, near, pf: 0.2, pm: 0.5,
        overlay(g2, cam, t) { // 荧光气泡
          for (let k = 0; k < 10; k++) { const bx = (k * 67 + ((t * 14) | 0)) % W, by = GROUND - ((t * 20 + k * 37) % 200); g2.fillStyle = (k % 2) ? 'rgba(107,255,122,.55)' : 'rgba(122,252,255,.55)'; g2.fillRect(bx, by, 2, 2); }
        }
      };
    }
  },
  // ---------- 主题 6：家长会 · 黄昏 ----------
  plaza: {
    bgm: 'plaza',
    paint(len, plats) {
      const sky = mkCanvas(W, H), s = sky.getContext('2d');
      gradV(s, 0, GROUND, ['#2a1a4a', '#6a2a5a', '#c9583a', '#ffb86a']);
      disc(s, 96, 122, 30, 'rgba(255,210,74,.2)'); disc(s, 96, 122, 20, '#ffd24a');
      const far = paintSkyline(W + (len * 0.2 | 0) + 20, GROUND - 10, '#3a2048', '#ffd24a', 171, 30, 100, 0.25);
      const mw = W + (len * 0.5 | 0) + 40, mid = mkCanvas(mw, H), g = mid.getContext('2d'), r = srnd(181);
      const banners = ['热烈欢迎各位家长', '为了孩子的未来', '请保持安静', '家长会', '签到处', '年级前三', '别打孩子', '多鼓励'];
      let x = -10, i = 0;
      while (x < mw) {
        const bw = 90 + (r() * 50 | 0), bh = 64 + (r() * 50 | 0), y = GROUND - 8 - bh;
        g.fillStyle = '#4a2a3a'; g.fillRect(x, y, bw, bh + 20);
        g.fillStyle = '#6a3a4a'; g.fillRect(x, y, bw, 3);
        for (let wy = y + 26; wy < GROUND - 30; wy += 14) for (let wx = x + 8; wx < x + bw - 12; wx += 14) { const lit = r() < 0.6; g.fillStyle = lit ? '#ffd24a' : '#2a1626'; g.fillRect(wx, wy, 8, 9); }
        g.fillStyle = '#2a1626'; g.fillRect(x + bw / 2 - 10, GROUND - 28, 20, 28);
        if (i % 2 === 0) { const t = pixelText(banners[i % banners.length], 11, '#fff3d6'); g.fillStyle = '#e8443a'; g.fillRect(x + 6, y + 6, t.width + 4, 16); g.drawImage(t, x + 8, y + 8); }
        for (let px = x + 6; px < x + bw - 8; px += 9) { // 家长剪影
          const ph = 12 + ((px * 7) % 8);
          g.fillStyle = ['#2a1626', '#3a2030', '#1a0e1a'][(px | 0) % 3]; g.fillRect(px, GROUND - ph, 6, ph); g.fillRect(px + 1, GROUND - ph - 4, 4, 4);
        }
        x += bw + 8 + (r() * 24 | 0); i++;
      }
      const near = mkCanvas(len, H), n = near.getContext('2d'), r2 = srnd(191);
      paintGround(n, len, '#c98a5a', '#5a3a30', '#4a2e28', 20, 29);
      for (let lx = 70; lx < len; lx += 210 + (r2() * 100 | 0)) { // 篮球架 / 音响
        if (((lx / 50) | 0) % 2) { n.fillStyle = '#8a84a8'; n.fillRect(lx, GROUND - 46, 2, 46); n.fillRect(lx - 2, GROUND - 50, 16, 2); n.fillStyle = '#f6f3ea'; n.fillRect(lx + 8, GROUND - 44, 12, 9); n.fillStyle = '#e8443a'; n.fillRect(lx + 10, GROUND - 42, 8, 5); }
        else { n.fillStyle = '#140c1c'; n.fillRect(lx, GROUND - 16, 12, 16); n.fillStyle = '#3a2a48'; n.fillRect(lx + 1, GROUND - 15, 10, 14); n.fillStyle = '#ffd24a'; n.fillRect(lx + 4, GROUND - 11, 4, 4); }
      }
      drawPlatforms(n, plats, '#8a5a36', '#ffb86a', '#5a3a22');
      return { sky, far, mid, near, pf: 0.2, pm: 0.5 };
    }
  }
};

// ---------- 关卡数据 ----------
// 触发器：[x, '类型:数量,...', 可选台词]
const LEVELS = [
  {
    num: '第一关', name: '食堂惊魂夜', sub: '天津 · 某高校 · 凌晨两点', theme: 'campus', len: 4300, boss: 'hdd',
    intro: [['旁白', '凌晨两点，天津某高校。泡面被饿醒了。'], ['泡面', '食堂应该还开着吧……弄碗泡面去。'], ['教徒', '黑江黑江，教我飞翔！邪神降临，世界灭亡！'], ['泡面', '嘛呢？！大半夜在食堂跳大神？'], ['教徒', '有人闯入祭坛！灭口！顺便把他的泡面抢了！'], ['泡面', '抢我泡面？拼了！我可是——泡面英雄！']],
    bossIntro: [['硬盘哥', '站住。你碰了我的硬盘。'], ['泡面', '一块硬盘你至于吗？'], ['硬盘哥', '这里面有 2000 个 G 的学习资料。交出泡面，留你全尸。'], ['泡面', '……我突然很想替天行道。']],
    clear: [['泡面', '硬盘里全是学习资料……呸，净化完毕。'], ['泡面', '得赶紧跑，他们的人越来越多了。']],
    trig: [[120, 'melee:3'], [330, 'melee:4,ranged:1'], [600, 'flyer:3,melee:3'], [900, 'melee:5,ranged:2,healer:1'], [1200, 'elite_pot:1,melee:2', '铁锅护法：今天这锅你背！'], [1500, 'flyer:4,ranged:3'], [1850, 'melee:8'], [2150, 'healer:1,melee:6,ranged:2'], [2450, 'elite_pre:1,ranged:2,melee:3', '传教士：信黑江，得永生，进群送鸡蛋！'], [2800, 'flyer:5,melee:6,healer:1'], [3150, 'melee:10,ranged:3'], [3450, 'elite_pot:1,flyer:3,melee:4']]
  },
  {
    num: '第二关', name: '影流迪厅', sub: '黑江迪厅 · 今晚不摇不许走', theme: 'disco', len: 4200, boss: 'diaomao',
    intro: [['旁白', '硬盘哥倒下了，但黑江教的追杀还在继续。泡面逃进了市里最乱的迪厅。'], ['教徒', '欢迎光临黑江迪厅，门票 50，送鸡蛋。'], ['泡面', '我就躲一下，不跳舞。'], ['教徒', '不跳舞？那就留下来当音响。']],
    bossIntro: [['屌毛哥', '来了？摇。'], ['泡面', '摇嘛？'], ['屌毛哥', '影流之主，绸带舞王。摇到我满意，给你留个全尸。'], ['泡面', '我四肢不协调，但是我会打。']],
    clear: [['泡面', '摇得我脑仁疼……这绸带还带电？'], ['泡面', '前面是军训基地？黑江教连这都渗透了？']],
    trig: [[150, 'melee:4,flyer:2'], [400, 'ranged:4,melee:3'], [700, 'flyer:5,healer:1'], [1000, 'elite_pre:1,melee:4'], [1300, 'melee:8,ranged:3'], [1650, 'flyer:6,ranged:3,healer:2'], [1950, 'elite_pot:1,flyer:3'], [2300, 'melee:10,healer:1,ranged:2'], [2600, 'elite_pre:1,elite_pot:1'], [2950, 'flyer:6,melee:6,ranged:3'], [3250, 'melee:12,ranged:4']]
  },
  {
    num: '第三关', name: '军训修罗场', sub: '军训基地 · 立正！向右看齐！', theme: 'army', len: 4200, boss: 'cod',
    intro: [['旁白', '军训基地。口号喊得震天响。'], ['教官', '立正！向右看齐！那个拿泡面的，出列！'], ['泡面', '报告教官，我是路过的。'], ['教官', '路过？那就顺便跑个五公里。']],
    bossIntro: [['COD', '听说你很能跑？'], ['泡面', '也就一般能跑。'], ['COD', '我滑铲的时候，没人能站着。Rush B！'], ['泡面', '嘛 B？我只知道煎饼果子。']],
    clear: [['泡面', '总坛就在前面了。'], ['泡面', '毁掉邪神祭坛，顺便……吃碗泡面。']],
    trig: [[150, 'melee:6'], [400, 'melee:5,ranged:3'], [700, 'elite_pot:1,melee:4'], [1000, 'flyer:5,melee:4'], [1300, 'ranged:5,healer:2,melee:4'], [1650, 'elite_pre:1,flyer:4'], [1950, 'melee:12'], [2300, 'elite_pot:2,ranged:3'], [2650, 'flyer:6,healer:2,melee:6'], [2950, 'elite_pre:1,elite_pot:1,melee:4'], [3250, 'melee:12,ranged:4,flyer:3']]
  },
  {
    num: '终章', name: '黑江教总坛', sub: '邪神祭坛 · 毁灭倒计时', theme: 'cult', len: 2900, boss: 'huagou',
    intro: [['旁白', '黑江教总坛。天空变成了红色。'], ['花构', '你来了，泡面。'], ['泡面', '你就是花构？'], ['花构', '叫我花构教主。世界是个巨大的草台班子，而我，要请真正的神来上班。'], ['泡面', '邪神来上班？加班费你给吗？'], ['花构', '少废话。献祭开始！']],
    bossIntro: [],
    clear: [['花构', '不可能……我明明献祭了三百个鸡蛋……'], ['泡面', '鸡蛋？我们食堂阿姨一次都打三十个。'], ['旁白', '祭坛塌了。可天上那只眼睛只是眨了眨，带着一身伤，逃走了。'], ['泡面', '……没死？'], ['旁白', '黑江教解散了三天，又重新开张。而泡面的期末考试，还没复习。'], ['泡面', '先吃完这碗面再说。']],
    trig: [[150, 'melee:6,ranged:2'], [450, 'flyer:4,healer:1,melee:4'], [750, 'elite_pot:1,elite_pre:1'], [1100, 'melee:10,flyer:4'], [1450, 'ranged:6,healer:2,melee:6'], [1800, 'elite_pot:2,flyer:4'], [2050, 'melee:12,ranged:4,healer:1']]
  },
  // ================= 第二章：邪神重伤逃走 =================
  {
    num: '第五关', chap: 2, name: '生化实验室', sub: '第二章 · 教学楼 B 座 · 凌晨三点', theme: 'lab', len: 4200, boss: 'yangpi',
    intro: [['旁白', '第二章。邪神重伤逃走，躲进了泡面最熟悉的地方——学校。'], ['泡面', '不是吧，我回学校复习都能碰上？'], ['洋屁', '同学们，今天我们讲——黑江教教义。'], ['泡面', '洋屁教授？！您老人家是卧底？'], ['洋屁', '卧底三年了。挂科率，就是我的 KPI。']],
    bossIntro: [['洋屁', '泡面同学，你旷课三十二节。'], ['泡面', '我那是拯救世界去了！'], ['洋屁', '那就补考吧。补考内容：活着走出实验室。']],
    clear: [['洋屁', '我……我居然……被一个绩点 2.1 的学生……'], ['泡面', '教授，您这 KPI 我帮您冲了。'], ['旁白', '洋屁倒下了。可邪神的气息，飘向了家长会。']],
    trig: [[120, 'melee:4,shield:1'], [380, 'ranged:3,shield:2'], [650, 'bomber:3,melee:4'], [950, 'warlock:1,shield:2,melee:3', '巫师：看脚下'], [1250, 'flyer:4,bomber:2,ranged:2'], [1550, 'elite_pot:1,shield:2,melee:3', '铁锅护法：今天这锅你背！'], [1900, 'warlock:2,bomber:4,melee:4'], [2200, 'shield:4,ranged:4,healer:1'], [2500, 'elite_pre:1,bomber:3,flyer:3', '传教士：信黑江，得永生，进群送鸡蛋！'], [2850, 'melee:10,shield:2,warlock:1'], [3150, 'bomber:5,flyer:4,ranged:3'], [3450, 'elite_pot:1,elite_pre:1,shield:2']]
  },
  {
    num: '第六关', chap: 2, name: '家长会', sub: '第二章 · 体育馆 · 座无虚席', theme: 'plaza', len: 4200, boss: 'tankmom',
    intro: [['旁白', '家长会。全校闻风丧胆的存在——坦克妈妈，也来了。'], ['坦克妈妈', '你就是泡面？我家孩子跟你一个宿舍！'], ['泡面', '阿姨好，阿姨再见。'], ['坦克妈妈', '站住！黑江教说了，打赢你，我家孩子就能保研！']],
    bossIntro: [['坦克妈妈', '你看看别人家的孩子！再看看你！'], ['泡面', '阿姨，我跟您家孩子是同学……'], ['坦克妈妈', '少废话！母爱冲撞！']],
    clear: [['坦克妈妈', '呜呜……我家孩子……终于……有出息了……'], ['泡面', '阿姨，您先从坦克上下来行吗。'], ['旁白', '邪神的气息越来越浓。终点，是黑江教的新总坛。']],
    trig: [[120, 'melee:5,shield:2'], [380, 'ranged:4,healer:2'], [650, 'bomber:4,shield:2'], [950, 'flyer:5,warlock:2,melee:3'], [1250, 'elite_pot:2,melee:4', '铁锅护法：今天这锅你背！'], [1600, 'shield:4,ranged:4,bomber:2'], [1950, 'warlock:2,healer:2,melee:6'], [2250, 'elite_pre:1,shield:3,flyer:3', '传教士：信黑江，得永生，进群送鸡蛋！'], [2600, 'bomber:6,melee:6'], [2950, 'elite_pot:1,elite_pre:1,ranged:4'], [3250, 'shield:4,warlock:2,flyer:4,melee:4']]
  },
  {
    num: '第七关', chap: 2, name: '黑江新总坛', sub: '第二章 · 终章 · 圣女降临', theme: 'cult2', len: 3000, boss: 'zhenbu',
    intro: [['旁白', '黑江教新总坛。圣坛中央，站着他们的圣女。'], ['真卜', '你来了，萝卜的持有者。'], ['泡面', '萝卜？你说这个口红？'], ['真卜', '萝卜丁、萝卜丁……那本是我神圣萝卜的碎片。'], ['泡面', '合着我一直拿的是你家的传家宝？']],
    bossIntro: [],
    clear: [['真卜', '神圣萝卜……竟然愿意跟着你……'], ['泡面', '它可能只是单纯觉得泡面好吃。'], ['旁白', '邪神被彻底打散，化作一缕香菜味的风。'], ['真卜', '我真卜明白……黑江教到底图什么。'], ['旁白', '黑江教彻底解散，改行做泡面。泡面成了全校的传说。'], ['泡面', '期末考试……算了，先吃完这碗面。']],
    trig: [[150, 'melee:6,shield:2,warlock:1'], [450, 'flyer:4,bomber:3,healer:1'], [750, 'elite_pot:1,elite_pre:1'], [1100, 'shield:4,ranged:5,melee:5'], [1450, 'warlock:2,healer:2,bomber:4'], [1800, 'elite_pot:2,flyer:4,shield:2'], [2050, 'melee:12,ranged:4,warlock:1']]
  }
];
const ARENA_W = 720;

function buildLevel(idx) {
  const d = LEVELS[idx], len = d.len, arenaX = len - ARENA_W;
  // 平台（确定性随机）
  const r = srnd(idx * 77 + 5), plats = [];
  for (let x = 260; x < arenaX - 80; x += 150 + (r() * 120 | 0)) {
    if (r() < 0.62) plats.push({ x, y: GROUND - 42 - (r() * 30 | 0), w: 44 + (r() * 28 | 0) });
  }
  plats.push({ x: arenaX + 90, y: GROUND - 56, w: 70 });
  plats.push({ x: arenaX + 380, y: GROUND - 56, w: 70 });
  plats.push({ x: arenaX + 240, y: GROUND - 100, w: 60 });
  const bg = THEME[d.theme].paint(len, plats);
  return {
    idx, data: d, len, arenaX, plats, bg, bgm: THEME[d.theme].bgm,
    trig: d.trig.map(t => ({ x: t[0], spawns: t[1].split(',').map(s => { const [k, n] = s.split(':'); return { t: k, n: +n }; }), say: t[2], done: false })),
    next: 0, bossSpawned: false, bossDead: false, cleared: false, lock: false
  };
}
function buildEndless() {
  const len = ARENA_W, plats = [{ x: 120, y: GROUND - 56, w: 70 }, { x: 420, y: GROUND - 56, w: 70 }, { x: 270, y: GROUND - 100, w: 60 }];
  const bg = THEME.campus.paint(len, plats);
  return { idx: -1, data: { num: '无尽模式', name: '无尽轮回', sub: '看看你能撑多久' }, len, arenaX: 0, plats, bg, bgm: 'endless', trig: [], next: 0, bossSpawned: false, bossDead: false, cleared: false, lock: false, endless: true };
}
function drawBG(g, lv, cam, t) {
  const b = lv.bg;
  g.drawImage(b.sky, 0, 0);
  g.drawImage(b.far, -Math.floor(cam * b.pf), 0);
  g.drawImage(b.mid, -Math.floor(cam * b.pm), 0);
  g.drawImage(b.near, -Math.floor(cam), 0);
  if (b.overlay) b.overlay(g, cam, t);
}
