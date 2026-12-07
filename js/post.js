// ===== 画面增强：辉光 / 暗角 / 色彩分级 / 景深 / 前景视差层 / 自适应画质 =====
// 全部在 480×270 的逻辑分辨率内完成，不改任何玩法数值。
// 画质档：0 关 / 1 低（暗角+调色）/ 2 中（+辉光+景深+增强粒子）/ 3 高（+前景层+环境粒子+动态柔焦）
const GRADE = {
  campus: { mul: '#e6e2ff', scr: '#140a26', a: 0.34 },   // 冷夜紫
  disco: { mul: '#ffe2f6', scr: '#260a36', a: 0.38 },    // 霓虹粉紫
  army: { mul: '#eaf2da', scr: '#18120a', a: 0.32 },     // 军绿暖
  cult: { mul: '#f2dae8', scr: '#280818', a: 0.36 },     // 邪教暗红
  cult2: { mul: '#fff2d6', scr: '#261806', a: 0.34 },    // 圣光金
  lab: { mul: '#dcfff2', scr: '#04201c', a: 0.34 },      // 荧光青绿
  plaza: { mul: '#ffeada', scr: '#28140a', a: 0.32 }     // 黄昏暖
};
const AMB = { campus: 'mote', disco: 'neon', army: 'dust', cult: 'ember', cult2: 'holy', lab: 'bubble', plaza: 'petal' };
const FORE_COL = { campus: '#0b0716', disco: '#140420', army: '#0e1009', cult: '#160710', cult2: '#1c1408', lab: '#041210', plaza: '#1c100a' };
const POST = {
  mode: 'auto', q: 3, ft: 16.7, slowT: 0, pulse: 0, blur: 0, lv: null, gr: null, fore: null, theme: 'campus',
  a: null, ax: null, b: null, bx: null, c: null, cx: null, vig: null,
  NAMES: ['关', '低', '中', '高'],
  label() { return this.mode === 'auto' ? `自动（${this.NAMES[this.q]}）` : this.NAMES[this.q]; },
  init() {
    this.a = mkCanvas(W >> 2, H >> 2); this.ax = this.a.getContext('2d');
    this.b = mkCanvas(W >> 2, H >> 2); this.bx = this.b.getContext('2d');
    this.c = mkCanvas(W >> 3, H >> 3); this.cx = this.c.getContext('2d');
    for (const x of [this.ax, this.bx, this.cx]) x.imageSmoothingEnabled = true;
    // 暗角：中心透明、四周压暗（一次性预渲染）
    const v = mkCanvas(W, H), vx = v.getContext('2d');
    const rg = vx.createRadialGradient(W / 2, H / 2, H * 0.34, W / 2, H / 2, H * 0.98);
    rg.addColorStop(0, 'rgba(6,3,14,0)'); rg.addColorStop(0.6, 'rgba(6,3,14,0.26)'); rg.addColorStop(1, 'rgba(6,3,14,0.66)');
    vx.fillStyle = rg; vx.fillRect(0, 0, W, H);
    this.vig = v;
    // 读取设置：?q=0..3 强制档位，?auto=0 关闭自动降档
    let saved = null; try { saved = JSON.parse(localStorage.getItem('pmh_fx') || 'null'); } catch (e) { }
    if (saved && (saved.mode === 'auto' || (saved.mode >= 0 && saved.mode <= 3))) { this.mode = saved.mode; if (saved.mode !== 'auto') this.q = saved.mode; }
    const qs = new URLSearchParams(location.search);
    if (qs.has('q')) { this.mode = clamp(+qs.get('q') | 0, 0, 3); this.q = this.mode; }
    if (qs.get('auto') === '0') this.mode = this.mode === 'auto' ? this.q : this.mode;
  },
  save() { try { localStorage.setItem('pmh_fx', JSON.stringify({ mode: this.mode })); } catch (e) { } },
  // 循环：自动 → 高 → 中 → 低 → 关 → 自动
  cycle() {
    if (this.mode === 'auto') { this.mode = 3; this.q = 3; }
    else if (this.mode > 0) { this.mode--; this.q = this.mode; }
    else { this.mode = 'auto'; this.q = 3; }
    this.applyQ(); this.save(); return this.label();
  },
  setQ(q) { this.q = clamp(q | 0, 0, 3); this.applyQ(); },
  applyQ() {
    const b = this.lv && this.lv.bg;
    if (b && b.farRaw) { const dof = this.q >= 2; b.far = dof ? b.farB : b.farRaw; b.mid = dof ? b.midB : b.midRaw; }
    FX.rich = this.q >= 2;
    if (this.q >= 3) FX.setAmbient(AMB[this.theme] || 'mote', 46); else FX.amb.length = 0;
    if (this.q < 2) { FX.glows.length = 0; }
  },
  // 绑定关卡：生成景深模糊层、前景视差层、主题调色
  bind(lv) {
    const b = lv.bg; this.lv = lv;
    if (!b.farRaw) { b.farRaw = b.far; b.midRaw = b.mid; b.farB = blurCv(b.farRaw, 2.4); b.midB = blurCv(b.midRaw, 1.4); }
    this.theme = (lv.data && lv.data.theme) || 'campus';
    this.gr = GRADE[this.theme] || GRADE.campus;
    this.fore = mkFore(lv.len, FORE_COL[this.theme] || '#0b0716');
    this.applyQ();
  },
  // 前景层：视差系数 1.3，盖在角色之上、UI 之下（预模糊 = 假景深）
  drawFore(g, cam) {
    if (this.q < 3 || !this.fore) return;
    const off = cam * 1.3;
    for (const o of this.fore) {
      const x = Math.round(o.x - off);
      if (x < -o.w || x > W) continue;
      g.globalAlpha = o.al; g.drawImage(o.cv, x, o.y);
    }
    g.globalAlpha = 1;
  },
  // 帧时间统计：持续低于 ~42fps 就自动降一档（只降不升，避免来回抖）
  tick(ms) {
    if (ms > 250 || document.hidden || G.state !== 'play') { this.slowT = 0; return; }
    this.ft += (ms - this.ft) * 0.08;
    if (this.mode !== 'auto' || this.q === 0) return;
    if (this.ft > 24) {
      this.slowT += ms;
      if (this.slowT > 1800) { this.slowT = 0; this.ft = 16.7; this.setQ(this.q - 1); if (typeof UI !== 'undefined' && UI.fxLabel) UI.fxLabel(); }
    } else this.slowT = Math.max(0, this.slowT - ms * 0.5);
  },
  // 后处理主流程（在整帧画完之后调用）
  apply(g, dt) {
    if (this.pulse > 0) this.pulse = Math.max(0, this.pulse - dt * 1.5);
    const st = G.state, q = this.q;
    let want = 0;
    if (q >= 3) {
      if (st === 'pause' || st === 'dlg' || st === 'loadout' || st === 'shop') want = 0.9;
      else if (st === 'card') want = 0.55;
      else if (FX.slowT > 0) want = 0.38;
      want = Math.max(want, this.pulse * 0.8);
    }
    this.blur += (want - this.blur) * Math.min(1, dt * 9);
    if (q === 0) return;
    g.save(); g.imageSmoothingEnabled = true;
    if (this.blur > 0.03) { // 动态景深：整屏柔焦（暂停 / 对话 / BOSS 登场 / 慢动作）
      const a = this.a, ax = this.ax;
      ax.globalCompositeOperation = 'copy'; ax.drawImage(g.canvas, 0, 0, a.width, a.height);
      g.globalAlpha = clamp(this.blur, 0, 1); g.drawImage(a, 0, 0, W, H); g.globalAlpha = 1;
    }
    if (q >= 2) this.bloom(g);
    this.grade(g);
    if (this.vig) g.drawImage(this.vig, 0, 0);
    g.restore();
  },
  // 辉光：缩绘 → 自乘提亮阈值 → 两级放大叠加。全程 drawImage，不做像素读回
  bloom(g) {
    const a = this.a, ax = this.ax, b = this.b, bx = this.bx, c = this.c, cx = this.cx;
    ax.globalCompositeOperation = 'copy'; ax.drawImage(g.canvas, 0, 0, a.width, a.height);
    bx.globalCompositeOperation = 'copy'; bx.drawImage(a, 0, 0);
    bx.globalCompositeOperation = 'multiply'; bx.drawImage(a, 0, 0);
    cx.globalCompositeOperation = 'copy'; cx.drawImage(b, 0, 0, c.width, c.height);
    const hi = this.q >= 3;
    g.globalCompositeOperation = 'lighter';
    g.globalAlpha = hi ? 0.5 : 0.34; g.drawImage(b, 0, 0, W, H);
    g.globalAlpha = hi ? 0.42 : 0.26; g.drawImage(c, 0, 0, W, H);
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  },
  // 色彩分级：正片叠底压色调 + 滤色抬暗部（每个主题一套）
  grade(g) {
    const gr = this.gr; if (!gr) return;
    g.globalCompositeOperation = 'multiply'; g.globalAlpha = 1; g.fillStyle = gr.mul; g.fillRect(0, 0, W, H);
    g.globalCompositeOperation = 'screen'; g.globalAlpha = gr.a; g.fillStyle = gr.scr; g.fillRect(0, 0, W, H);
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  }
};
// 降采样再放大 = 便宜的高斯近似（不依赖 ctx.filter，Safari 也能用）
function blurCv(src, px) {
  const w = Math.max(8, Math.round(src.width / px)), h = Math.max(8, Math.round(src.height / px));
  const t = mkCanvas(w, h), tx = t.getContext('2d');
  tx.imageSmoothingEnabled = true; tx.drawImage(src, 0, 0, w, h);
  const o = mkCanvas(src.width, src.height), ox = o.getContext('2d');
  ox.imageSmoothingEnabled = true; ox.drawImage(t, 0, 0, src.width, src.height);
  return o;
}
// 前景遮挡物：全部是压暗的剪影，预模糊后带景深感；只放底部 / 顶部 / 细杆，不挡角色
function foreSpr(kind, seed, col) {
  const r = srnd(seed); let w, h, cv, g;
  if (kind === 'crate') {
    w = 28 + (r() * 22 | 0); h = 14 + (r() * 14 | 0); cv = mkCanvas(w, h); g = cv.getContext('2d');
    g.fillStyle = col; g.fillRect(0, 4, w, h - 4); g.fillRect(3, 0, w - 6, 4);
    g.fillStyle = 'rgba(255,255,255,.07)'; g.fillRect(0, 4, w, 2); g.fillRect(3, 0, w - 6, 1);
  } else if (kind === 'bush') {
    w = 36 + (r() * 30 | 0); h = 12 + (r() * 10 | 0); cv = mkCanvas(w, h); g = cv.getContext('2d');
    g.fillStyle = col;
    for (let x = 0; x < w; x += 3) { const bh = (h * (0.45 + r() * 0.55)) | 0; g.fillRect(x, h - bh, 2, bh); }
  } else if (kind === 'pole') {
    w = 10; h = H; cv = mkCanvas(w, h); g = cv.getContext('2d');
    g.fillStyle = col; g.fillRect(3, 0, 4, h);
    g.fillStyle = 'rgba(255,255,255,.06)'; g.fillRect(3, 0, 1, h);
  } else { // lamp：从顶部垂下的灯
    w = 26; h = 34 + (r() * 18 | 0); cv = mkCanvas(w, h); g = cv.getContext('2d');
    g.fillStyle = col; g.fillRect(12, 0, 2, h - 12); g.fillRect(4, h - 12, 18, 5); g.fillRect(8, h - 7, 10, 3);
    g.fillStyle = 'rgba(255,236,170,.5)'; g.fillRect(8, h - 4, 10, 2);
  }
  return { cv: blurCv(cv, 2), w, h };
}
function mkFore(len, col) {
  const r = srnd(len * 7 + 13), list = [], span = W + Math.max(0, len - W) * 1.3 + 140;
  let x = 60 + (r() * 140 | 0);
  while (x < span) {
    const k = r(), kind = k < 0.4 ? 'crate' : k < 0.68 ? 'bush' : k < 0.8 ? 'pole' : 'lamp';
    const s = foreSpr(kind, (r() * 1e6) | 0, col);
    const o = { x, cv: s.cv, w: s.w, y: kind === 'lamp' || kind === 'pole' ? 0 : H - s.h + 2, al: kind === 'pole' ? 0.5 : kind === 'lamp' ? 0.8 : 0.9 };
    list.push(o); x += 170 + (r() * 260 | 0);
  }
  return list;
}
