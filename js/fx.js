// ===== 特效：粒子、血浆、残骸、震屏、顿帧、飘字 =====
const BLOOD = ['#b3001b', '#d4002a', '#8a0014', '#ff1f3d'];
const FX = {
  parts: [], texts: [], rings: [], beams: [], gibsOn: true,
  glows: [], amb: [], ambKind: 'mote', rich: true,
  shakeAmt: 0, flashAmt: 0, flashCol: '#fff', hitstop: 0, slowT: 0, stopGap: 0,
  decal: null, dctx: null, decalW: 0,
  reset(len) {
    this.parts.length = 0; this.texts.length = 0; this.rings.length = 0; this.beams.length = 0; this.glows.length = 0;
    this.shakeAmt = 0; this.flashAmt = 0; this.hitstop = 0; this.slowT = 0; this.stopGap = 0;
    this.decalW = Math.min(len || 0, 6400);
    if (this.decalW > 0) {
      if (!this.decal || this.decal.width !== this.decalW) { this.decal = mkCanvas(this.decalW, H); this.dctx = this.decal.getContext('2d'); }
      else this.dctx.clearRect(0, 0, this.decalW, H);
    }
  },
  add(p) { if (this.parts.length > 1400) this.parts.shift(); this.parts.push(p); return p; },
  kill(i) { const n = this.parts.length; if (i !== n - 1) this.parts[i] = this.parts[n - 1]; this.parts.pop(); },
  px(x, y, vx, vy, life, c, s = 1, g = 0) { this.add({ t: 'p', x, y, vx, vy, g, life, max: life, c, s }); },
  // ---- 增强粒子：叠加发光 / 地面尘埃 ----
  glow(x, y, r, c, life = 0.16, vx = 0, vy = 0) {
    if (!this.rich) return;
    if (this.glows.length > 260) this.glows.shift();
    this.glows.push({ x, y, r, c, life, max: life, vx, vy });
  },
  dust(x, y, n = 4, dir = 0) {
    if (!this.rich) return;
    for (let i = 0; i < n; i++) this.add({ t: 'd', x: x + rnd(-4, 4), y: y + rnd(-1, 1), vx: dir * rnd(20, 70) + rnd(-25, 25), vy: rnd(-28, -6), g: 50, life: rnd(0.25, 0.5), max: 0.5, c: '#cfc8dc', s: rndi(1, 3) });
  },
  // ---- 环境粒子（屏幕空间，随镜头带一点视差）----
  setAmbient(kind, n = 40) {
    this.ambKind = kind; this.amb.length = 0;
    for (let i = 0; i < n; i++) this.amb.push({ x: rnd(W), y: rnd(H * 0.92), z: rnd(0.3, 1), ph: rnd(6.28), sp: rnd(0.6, 1.4) });
  },
  updateAmb(dt) {
    const k = this.ambKind;
    for (const o of this.amb) {
      o.ph += dt * 2 * o.sp;
      if (k === 'mote') { o.x += Math.sin(o.ph) * 5 * dt; o.y += Math.cos(o.ph * 0.7) * 4 * dt; }
      else if (k === 'neon') { o.y -= 14 * o.sp * dt; o.x += Math.sin(o.ph) * 9 * dt; }
      else if (k === 'dust') { o.x += 34 * o.sp * dt; o.y += Math.sin(o.ph) * 5 * dt; }
      else if (k === 'ember') { o.y -= 26 * o.sp * dt; o.x += Math.sin(o.ph * 1.3) * 12 * dt; }
      else if (k === 'holy') { o.y -= 10 * o.sp * dt; o.x += Math.sin(o.ph) * 6 * dt; }
      else if (k === 'bubble') { o.y -= 18 * o.sp * dt; o.x += Math.sin(o.ph * 1.6) * 7 * dt; }
      else { o.x += 24 * o.sp * dt; o.y += 14 * o.sp * dt; }
      if (o.x < -4) o.x += W + 8; else if (o.x > W + 4) o.x -= W + 8;
      if (o.y < -4) o.y += H * 0.92 + 8; else if (o.y > H * 0.92 + 4) o.y -= H * 0.92 + 8;
    }
  },
  drawAmb(g, cam, t) {
    if (!this.amb.length) return;
    const k = this.ambKind, add = k === 'neon' || k === 'ember' || k === 'holy';
    g.save(); if (add) g.globalCompositeOperation = 'lighter';
    for (const o of this.amb) {
      const x = Math.round(((o.x - cam * o.z * 0.16) % W + W) % W), y = Math.round(o.y);
      if (k === 'mote') { g.globalAlpha = 0.18 + 0.22 * (0.5 + 0.5 * Math.sin(o.ph * 2)); g.fillStyle = '#cfd8ff'; g.fillRect(x, y, 1, 1); }
      else if (k === 'neon') { g.globalAlpha = 0.5; g.fillStyle = (o.z > 0.66 ? '#ff7ad8' : o.z > 0.33 ? '#7afcff' : '#ffd24a'); g.fillRect(x, y, 1, 1); }
      else if (k === 'dust') { g.globalAlpha = 0.22; g.fillStyle = '#d8cfa8'; g.fillRect(x, y, 2, 1); }
      else if (k === 'ember') { g.globalAlpha = 0.35 + 0.35 * (0.5 + 0.5 * Math.sin(o.ph * 3)); g.fillStyle = '#ff6b3a'; g.fillRect(x, y, o.z > 0.6 ? 2 : 1, 1); }
      else if (k === 'holy') { g.globalAlpha = 0.3 + 0.3 * (0.5 + 0.5 * Math.sin(o.ph * 2)); g.fillStyle = '#ffe9a0'; g.fillRect(x, y, 1, o.z > 0.6 ? 2 : 1); }
      else if (k === 'bubble') { g.globalAlpha = 0.3; g.fillStyle = '#7afcff'; g.fillRect(x, y - 1, 2, 1); g.fillRect(x, y + 1, 2, 1); g.fillRect(x - 1, y, 1, 2); g.fillRect(x + 2, y, 1, 2); }
      else { g.globalAlpha = 0.55; g.fillStyle = '#ffb86a'; g.fillRect(x, y, 2, 1); }
    }
    g.restore();
  },
  blood(x, y, dx, n = 8, pw = 130) {
    for (let i = 0; i < n; i++) {
      this.add({ t: 'b', x, y: y + rnd(-3, 3), vx: dx * pw * rnd(0.25, 1.1) + rnd(-55, 55), vy: rnd(-190, 30), g: 620, life: rnd(0.45, 1.0), max: 1, c: pick(BLOOD), s: rndi(1, 3) });
    }
  },
  spark(x, y, c, n = 6, spd = 130, g = 200) {
    for (let i = 0; i < n; i++) { const a = rnd(Math.PI * 2), v = rnd(spd * 0.3, spd); this.add({ t: 'p', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g, life: rnd(0.15, 0.4), max: 0.4, c, s: rndi(1, 2) }); }
    this.glow(x, y, 4, c, 0.1);
  },
  smoke(x, y, n = 6, c = '#4a4458', spread = 16) {
    for (let i = 0; i < n; i++) this.add({ t: 'm', x: x + rnd(-spread, spread), y: y + rnd(-spread, spread) * 0.5, vx: rnd(-14, 14), vy: rnd(-36, -10), g: 0, life: rnd(0.5, 1.1), max: 1.1, c, s: rndi(3, 6) });
  },
  fire(x, y, n = 4) {
    for (let i = 0; i < n; i++) this.add({ t: 'f', x: x + rnd(-5, 5), y: y + rnd(-3, 3), vx: rnd(-10, 10), vy: rnd(-60, -25), g: 0, life: rnd(0.2, 0.45), max: 0.45, c: pick(['#ffb02e', '#ff5a2e', '#fff3a0']), s: rndi(1, 3) });
  },
  shell(x, y, dir) { this.add({ t: 'e', x, y, vx: -dir * rnd(30, 80), vy: rnd(-130, -70), g: 600, life: 0.9, max: 0.9, c: '#ffd24a', s: 2, b: 0 }); },
  gib(x, y, n, dx = 0, cols = BLOOD) {
    for (let i = 0; i < n; i++) {
      this.add({ t: 'g', x, y: y + rnd(-6, 4), vx: dx * rnd(40, 190) + rnd(-90, 90), vy: rnd(-300, -90), g: 700, life: rnd(1.2, 2.2), max: 2.2, c: pick(cols), s: rndi(2, 4), rot: rnd(6), vr: rnd(-14, 14), b: 0 });
    }
  },
  splat(x, y, w = 4, c = null) {
    if (!this.dctx || x < 0 || x > this.decalW) return;
    const g = this.dctx; g.fillStyle = c || pick(BLOOD);
    g.fillRect(Math.round(x - w / 2), Math.round(y), Math.round(w), rndi(1, 2));
    if (chance(0.35)) g.fillRect(Math.round(x - w / 2 + rnd(-3, 3)), Math.round(y + rnd(1, 5)), rndi(1, 3), 1);
  },
  corpse(spr, x, y, flip, col) {
    if (!this.dctx || x < 0 || x > this.decalW) return;
    const g = this.dctx; g.save(); g.translate(Math.round(x), Math.round(y - 2)); g.scale(flip ? -1 : 1, 1);
    g.globalAlpha = 0.85; g.rotate(Math.PI / 2 * (flip ? -1 : 1)); g.drawImage(spr, -spr.width / 2, -spr.height / 2);
    g.globalAlpha = 0.55; g.fillStyle = col || '#8a0014'; g.fillRect(-spr.width / 2, -spr.height / 2, spr.width, spr.height);
    g.restore();
  },
  ring(x, y, r0, r1, life, c, lw = 2) { this.rings.push({ x, y, r0, r1, life, max: life, c, lw }); },
  beam(x1, y1, x2, y2, w, c, life = 0.3) { this.beams.push({ x1, y1, x2, y2, w, c, life, max: life }); },
  explode(x, y, r = 30, col = '#ffb02e', big = false) {
    this.ring(x, y, 2, r, 0.28, '#fff3a0', 2);
    this.ring(x, y, 2, r * 0.7, 0.4, col, 2);
    for (let i = 0; i < (big ? 26 : 14); i++) { const a = rnd(Math.PI * 2), v = rnd(30, r * 5); this.add({ t: 'p', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 150, life: rnd(0.2, 0.55), max: 0.55, c: pick(['#fff3a0', col, '#ff5a2e']), s: rndi(1, 3) }); }
    for (let i = 0; i < (big ? 10 : 5); i++) { const a = rnd(Math.PI * 2), v = rnd(10, r * 1.6); this.add({ t: 'f', x: x + Math.cos(a) * 4, y: y + Math.sin(a) * 4, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 20, g: 0, life: rnd(0.25, 0.5), max: 0.5, c: pick(['#fff3a0', col, '#ff3b2e']), s: rndi(3, 6) }); }
    this.smoke(x, y, big ? 10 : 5, '#3a3444', r * 0.4);
    this.glow(x, y, big ? 14 : 9, '#fff3a0', 0.14); this.glow(x, y, big ? 22 : 14, col, 0.22);
    this.shake(big ? 9 : 5); this.flash(big ? 0.35 : 0.15, '#fff3a0');
  },
  text(x, y, str, c = '#fff', size = 8, life = 0.8, vy = -36, world = true) {
    if (this.texts.length > 60) this.texts.shift();
    this.texts.push({ x, y, str, c, size, life, max: life, vy, world, ox: rnd(-6, 6) });
  },
  shake(a) { this.shakeAmt = Math.max(this.shakeAmt, a); },
  flash(a, c = '#fff') { if (a > this.flashAmt) { this.flashAmt = a; this.flashCol = c; } },
  // 小顿帧（暴击 / 普通击杀）做限流：霰弹枪一枪 8 枚键帽，不能每枚都顿一下
  stop(t) { if (t <= 0.03) { if (this.stopGap > 0) return; this.stopGap = 0.16; } this.hitstop = Math.max(this.hitstop, t); },
  slow(t) { this.slowT = Math.max(this.slowT, t); },

  update(dt) {
    if (this.stopGap > 0) this.stopGap -= dt;
    this.shakeAmt *= Math.exp(-dt * 9); if (this.shakeAmt < 0.2) this.shakeAmt = 0;
    this.flashAmt = Math.max(0, this.flashAmt - dt * 2.6);
    for (let i = this.parts.length - 1; i >= 0; i--) {
      const p = this.parts[i]; p.life -= dt;
      if (p.life <= 0) { this.kill(i); continue; }
      p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.rot != null) p.rot += p.vr * dt;
      if (p.t === 'b') { if (p.y >= GROUND) { this.splat(p.x, GROUND + rnd(0, 6), p.s + rndi(1, 3), p.c); this.kill(i); } }
      else if (p.t === 'g') {
        if (p.y >= GROUND && p.vy > 0) {
          if (p.b < 2 && Math.abs(p.vy) > 70) { p.vy *= -0.38; p.vx *= 0.6; p.b++; this.splat(p.x, GROUND + rnd(0, 4), 2, p.c); }
          else { this.splat(p.x, GROUND + rnd(0, 5), p.s + 1, p.c); this.kill(i); }
        }
      } else if (p.t === 'e') {
        if (p.y >= GROUND && p.vy > 0) { if (p.b < 1) { p.vy *= -0.4; p.b++; } else { p.vy = 0; p.vx = 0; p.g = 0; p.y = GROUND - 1; } }
      } else if (p.t === 'd') { p.vx *= Math.exp(-dt * 4); }
    }
    for (let i = this.glows.length - 1; i >= 0; i--) {
      const o = this.glows[i]; o.life -= dt;
      if (o.life <= 0) { this.glows[i] = this.glows[this.glows.length - 1]; this.glows.pop(); continue; }
      o.x += o.vx * dt; o.y += o.vy * dt;
    }
    if (this.amb.length) this.updateAmb(dt);
    for (let i = this.rings.length - 1; i >= 0; i--) { const r = this.rings[i]; r.life -= dt; if (r.life <= 0) this.rings.splice(i, 1); }
    for (let i = this.beams.length - 1; i >= 0; i--) { const b = this.beams[i]; b.life -= dt; if (b.life <= 0) this.beams.splice(i, 1); }
    for (let i = this.texts.length - 1; i >= 0; i--) { const t = this.texts[i]; t.life -= dt; t.y += t.vy * dt; t.vy *= 0.94; if (t.life <= 0) this.texts.splice(i, 1); }
  },
  draw(g, cam) {
    for (const p of this.parts) {
      const x = Math.round(p.x - cam), y = Math.round(p.y);
      if (x < -12 || x > W + 12) continue;
      if (p.t === 'm') { g.globalAlpha = clamp(p.life / p.max, 0, 1) * 0.55; g.fillStyle = p.c; const s = p.s + Math.round((1 - p.life / p.max) * 4); g.fillRect(x - (s >> 1), y - (s >> 1), s, s); g.globalAlpha = 1; }
      else if (p.t === 'd') { const k = clamp(p.life / p.max, 0, 1); g.globalAlpha = k * 0.5; g.fillStyle = p.c; const s = p.s + Math.round((1 - k) * 2); g.fillRect(x - (s >> 1), y - (s >> 1), s, s); g.globalAlpha = 1; }
      else if (p.t === 'g') { g.save(); g.translate(x, y); g.rotate(p.rot); g.fillStyle = p.c; g.fillRect(-p.s / 2, -p.s / 2, p.s, p.s - 1); g.restore(); }
      else { g.fillStyle = p.c; g.fillRect(x, y, p.s, p.s); }
    }
    for (const r of this.rings) {
      const k = 1 - r.life / r.max; ringPx(r.x - cam, r.y, r.r0 + (r.r1 - r.r0) * k, r.c, r.lw);
    }
    for (const b of this.beams) {
      const k = b.life / b.max, w = Math.max(1, b.w * k);
      g.save(); g.translate(b.x1 - cam, b.y1); g.rotate(Math.atan2(b.y2 - b.y1, b.x2 - b.x1));
      const len = Math.hypot(b.x2 - b.x1, b.y2 - b.y1);
      g.fillStyle = b.c; g.fillRect(0, -w / 2, len, w);
      g.fillStyle = '#fff'; g.fillRect(0, -w / 4, len, w / 2);
      g.restore();
    }
  },
  // 叠加发光（'lighter'）：像素圆 + 透明度衰减，爆炸 / 火花 / 枪口火光都走这里
  drawGlow(g, cam) {
    if (!this.glows.length) return;
    g.save(); g.globalCompositeOperation = 'lighter';
    for (const o of this.glows) {
      const x = Math.round(o.x - cam), y = Math.round(o.y);
      if (x < -24 || x > W + 24) continue;
      const k = clamp(o.life / o.max, 0, 1), r = Math.max(1, Math.round(o.r * (0.35 + 0.65 * k)));
      g.globalAlpha = k * 0.6; g.fillStyle = o.c;
      for (let i = -r; i <= r; i++) { const w = Math.floor(Math.sqrt(r * r - i * i + 0.3)); g.fillRect(x - w, y + i, w * 2 + 1, 1); }
    }
    g.restore();
  },
  // 文字层（2x 分辨率，清晰）
  drawTexts(g, cam) {
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    for (const t of this.texts) {
      const a = clamp(t.life / t.max * 2.2, 0, 1), sc = t.life > t.max - 0.08 ? 1.5 : 1;
      const x = (t.world ? t.x - cam : t.x) + t.ox, y = t.world ? t.y : t.y;
      g.globalAlpha = a; g.font = `900 ${t.size * sc}px "Microsoft YaHei","PingFang SC",sans-serif`;
      g.lineWidth = 2.6; g.strokeStyle = '#000'; g.strokeText(t.str, x, y);
      g.fillStyle = t.c; g.fillText(t.str, x, y);
    }
    g.globalAlpha = 1;
  }
};
