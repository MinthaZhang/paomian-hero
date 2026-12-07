// ===== BOSS =====
function disc(g, cx, cy, r, c) {
  cx = Math.round(cx); cy = Math.round(cy); g.fillStyle = c;
  for (let i = -r; i <= r; i++) { const w = Math.floor(Math.sqrt(r * r - i * i + 0.3)); g.fillRect(cx - w, cy + i, w * 2 + 1, 1); }
}
function segDist(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1, dy = y2 - y1, l2 = dx * dx + dy * dy;
  let t = l2 ? ((px - x1) * dx + (py - y1) * dy) / l2 : 0; t = clamp(t, 0, 1);
  return Math.hypot(px - (x1 + dx * t), py - (y1 + dy * t));
}
function go(b, st) { b.st = st; b.stT = 0; b.fired = false; b.fired2 = false; b.sub = 0; b.beamT = 0; }
function bsay(b, str, c = '#fff3d6') { UI.speech(b.x, b.y - b.h - 12, str, c); }
function bwave(b, dir, spd, dmg, c) { G.eb.push({ x: b.x + dir * 10, y: GROUND - 6, vx: dir * spd, vy: 0, r: 7, dmg, c, life: 3, type: 'wave', through: true }); }
function pushPlayer(b, pw = 240) { const p = G.p; p.vx = (p.x >= b.x ? 1 : -1) * pw; p.vy = -210; p.inv = Math.max(p.inv, 0.5); }
function bossMinion(type, x, y, b, o) { const e = spawnEnemy(type, clamp(x, b.minX, b.maxX), y, o); if (e) { e.minX = b.minX; e.maxX = b.maxX; } return e; }
function bossContact(b, dmg, w = 12, h = 26) { const p = G.p; if (!p.dead && Math.abs(p.x - b.x) < w && Math.abs(p.y - b.y) < h) hurtPlayer(dmg * G.dmgMul, b.x, 160); }
function phaseShift(b, ph, title, sub, line, col) {
  b.phase = ph; b.inv = 1.2; b.thorns = 0; b.stun = 0; b.beamT = 0; go(b, 'idle'); b.stT = -0.7;
  UI.banner(title, sub); bsay(b, line, col); AU.play('roar'); FX.shake(9); FX.flash(0.3, col);
  FX.ring(b.x, b.y - b.h / 2, 4, 150, 0.55, col, 2);
  for (let i = 0; i < 12; i++) G.pickups.push(mkPickup('coin', b.x, b.y - 20, 2));
  pushPlayer(b);
  if (G.mode === 'story') AU.music('boss');
}
const BOSSDEF = {
  hdd: { name: '硬盘哥', hp: 1400, w: 22, h: 30 },
  diaomao: { name: '屌毛哥 · 影流之主', hp: 1600, w: 16, h: 30 },
  cod: { name: 'COD · 滑铲教官', hp: 1800, w: 16, h: 28 },
  huagou: { name: '黑江教主 · 花构', hp: 2600, w: 16, h: 30 },
  yangpi: { name: '洋屁 · 卧底教授', hp: 2400, w: 16, h: 32 },
  tankmom: { name: '坦克妈妈', hp: 4200, w: 26, h: 36 },
  zhenbu: { name: '黑江圣女 · 真卜', hp: 3400, w: 16, h: 32 }
};
function mkBoss(id, x) {
  const d = BOSSDEF[id], mul = G.bossMul || 1;
  const lv = G.lv, hp = Math.round(d.hp * mul);
  return {
    boss: true, id, name: d.name, x, y: GROUND, vx: 0, vy: 0, w: d.w, h: d.h, hp, maxhp: hp, dmg: 14 * G.dmgMul,
    dir: -1, flash: 0, t: 0, st: 'idle', stT: -0.6, cd: 1, sub: 0, phase: 1, inv: 1.2, anim: 0, dead: false,
    minX: lv.arenaX + 16, maxX: lv.len - 16, float: false, onGround: true, hidden: false, chain: 0, healCD: 0, sumCD: 0, spin: 0, form: 'man', beamT: 0, ang: 0,
    thorns: 0, thornK: 0.2, stun: 0, swA: 0
  };
}

const BOSS = {
  // ================= 硬盘哥：召唤流 =================
  hdd: {
    update(b, dt) {
      const p = G.p, ph2 = b.phase >= 2, mul = G.dmgMul; b.stT += dt; b.anim += dt;
      if (!p.dead) b.dir = p.x >= b.x ? 1 : -1;
      if (b.phase === 1 && b.hp <= b.maxhp * 0.5) phaseShift(b, 2, '硬盘过热！', '坏道蔓延 · 数据恢复中', '别碰我硬盘！', '#ff5a2e');
      if (b.healCD > 0) b.healCD -= dt;
      switch (b.st) {
        case 'idle': {
          const dx = p.x - b.x; if (Math.abs(dx) > 100) b.x += Math.sign(dx) * 26 * dt;
          if (b.stT > (ph2 ? 0.8 : 1.1)) {
            let o = pick(ph2 ? ['throw', 'summon', 'bad', 'jump', 'heal', 'throw'] : ['throw', 'summon', 'jump', 'throw']);
            if (o === 'heal' && b.healCD > 0) o = 'bad';
            if (o === 'summon' && countMinions() >= 7) o = 'throw';
            go(b, o);
          }
          break;
        }
        case 'throw':
          if (!b.fired && b.stT > 0.45) {
            b.fired = true; const n = ph2 ? 3 : 1;
            for (let i = 0; i < n; i++) {
              const a = (i - (n - 1) / 2) * 0.24, sp = 300;
              G.eb.push({ x: b.x, y: b.y - 26, vx: Math.cos(a) * sp * b.dir, vy: Math.sin(a) * sp - 40, r: 8, dmg: 14 * mul, c: '#a9b4c2', life: 2.6, type: 'hdd', hom: 0, tg: b, homT: 0.55 });
            }
            AU.play('warn2'); FX.text(b.x, b.y - b.h - 10, ph2 ? ' triple 硬盘！' : '吃我硬盘！', '#a9b4c2', 8, 0.8);
          }
          if (b.stT > 0.95) go(b, 'idle');
          break;
        case 'summon':
          if (!b.fired && b.stT > 0.5) {
            b.fired = true; bsay(b, pick(['出来吧，学习资料！', '种子已种下，马上发芽', '正在解压……99%']));
            for (let i = 0; i < (ph2 ? 3 : 2); i++) bossMinion('file', b.x + rnd(-140, 140), -10, b);
            const sx = clamp(p.x + rnd(-110, 110), b.minX, b.maxX);
            G.zones.push({ t: 'tele', x: sx - 10, y: GROUND - 12, w: 20, h: 12, delay: 1.1, col: '#6bff7a', fire: z => { bossMinion('melee', z.x + 10, GROUND, b); FX.ring(z.x + 10, GROUND - 6, 2, 18, 0.3, '#6bff7a'); FX.text(z.x + 10, GROUND - 22, '发芽了！', '#6bff7a', 7, 0.7); } });
            AU.play('pickup');
          }
          if (b.stT > 1.2) go(b, 'idle');
          break;
        case 'jump':
          if (b.onGround) {
            if (!b.fired) { b.fired = true; b.vy = -410; b.jvx = clamp((p.x - b.x) / 0.9, -230, 230); AU.play('jump'); }
            else {
              FX.shake(7); FX.smoke(b.x, GROUND - 4, 10, '#8a84a8', 16); AU.play('slam');
              bwave(b, 1, 230, 12 * mul, '#a9b4c2'); bwave(b, -1, 230, 12 * mul, '#a9b4c2');
              if (Math.abs(p.x - b.x) < 24 && p.y > GROUND - 20) hurtPlayer(14 * mul, b.x, 200);
              go(b, 'idle');
            }
          } else b.x += b.jvx * dt;
          break;
        case 'bad':
          if (!b.fired && b.stT > 0.25) {
            b.fired = true; FX.text(b.x, b.y - b.h - 10, '坏道爆发！', '#ff5a2e', 9, 0.8); AU.play('warn');
            for (let i = 0; i < 5; i++) {
              const cx = clamp(p.x + rnd(-150, 150), b.minX, b.maxX);
              G.zones.push({ t: 'tele', x: cx - 22, y: GROUND - 14, w: 44, h: 14, delay: 0.8 + i * 0.07, col: '#ff5a2e', fire: z => { FX.explode(z.x + 22, GROUND - 6, 24, '#ff5a2e'); AU.play('boom'); if (Math.abs(p.x - (z.x + 22)) < 26 && p.y > GROUND - 20) hurtPlayer(16 * mul, z.x + 22, 180); } });
            }
          }
          if (b.stT > 1.0) go(b, 'idle');
          break;
        case 'heal':
          if (!b.fired && b.stT > 0.6) {
            b.fired = true; b.hp = Math.min(b.maxhp, b.hp + 70); b.healCD = 14;
            FX.text(b.x, b.y - b.h - 12, '+70 数据恢复', '#5bff6a', 9, 1); FX.ring(b.x, b.y - 15, 4, 40, 0.4, '#5bff6a'); AU.play('heal');
            for (let i = 0; i < 10; i++) FX.px(b.x + rnd(-12, 12), b.y - rnd(0, 30), 0, -60, 0.5, '#5bff6a', 2);
          }
          if (b.stT > 1.3) go(b, 'idle');
          break;
      }
      if (ph2 && chance(dt * 14)) FX.px(b.x + rnd(-10, 10), b.y - rnd(5, 30), rnd(-20, 20), -50, 0.4, '#ff5a2e', 2);
      bossContact(b, 10, 12, 30);
    },
    draw(g, b, x, y) {
      const F = (a, bb, c, d, col) => { g.fillStyle = col; g.fillRect(Math.round(x + a), Math.round(y + bb), c, d); };
      const hot = b.phase >= 2, bob = Math.sin(b.anim * 6) > 0 ? 1 : 0, fl = b.flash > 0;
      const C = c => fl ? '#fff' : c;
      F(-7, -9, 5, 9, C('#2a2a3a')); F(2, -9, 5, 9, C('#2a2a3a')); F(-8, -2, 6, 2, C('#f2f2f2')); F(2, -2, 6, 2, C('#f2f2f2'));
      F(-9, -23 + bob, 18, 14, C(hot ? '#b04a3a' : '#6a7080')); F(-9, -23 + bob, 18, 2, C(hot ? '#e87a5a' : '#8a90a0'));
      F(-3, -17 + bob, 6, 6, C(hot ? '#7a2f22' : '#4a4f5c'));
      F(-5, -32 + bob, 10, 9, C('#f5cba0')); F(-6, -34 + bob, 12, 3, C('#2a1a14')); F(-6, -32 + bob, 2, 5, C('#2a1a14')); F(4, -32 + bob, 2, 4, C('#2a1a14'));
      F(-5, -29 + bob, 4, 3, C('#140c1c')); F(1, -29 + bob, 4, 3, C('#140c1c')); F(-1, -28 + bob, 2, 1, C('#140c1c'));
      g.fillStyle = (G.t * 8 | 0) % 2 ? '#7afcff' : '#fff'; g.fillRect(x - 4, y - 28 + bob, 2, 1); g.fillRect(x + 2, y - 28 + bob, 2, 1);
      F(-2, -25 + bob, 4, 1, C('#8a3a2a'));
      const up = b.st === 'summon' || b.st === 'jump' || b.st === 'heal';
      const throwing = b.st === 'throw' && b.stT > 0.4;
      if (!throwing) {
        const hy = up ? -50 - Math.min(6, b.stT * 8) : -44 + bob;
        F(-9, -22 + bob, 2, 8, C(hot ? '#b04a3a' : '#6a7080')); F(7, -22 + bob, 2, 8, C(hot ? '#b04a3a' : '#6a7080'));
        F(-9, -24 + bob, 2, 4, C('#f5cba0')); F(7, -24 + bob, 2, 4, C('#f5cba0'));
        drawHDDBig(g, x, y + hy, hot, fl);
      } else { F(8, -20 + bob, 8, 3, C(hot ? '#b04a3a' : '#6a7080')); F(15, -21 + bob, 3, 4, C('#f5cba0')); }
    }
  },
  // ================= 屌毛哥：控制 + DOT =================
  diaomao: {
    update(b, dt) {
      const p = G.p, ph2 = b.phase >= 2, mul = G.dmgMul; b.stT += dt; b.anim += dt * 6;
      if (!p.dead) b.dir = p.x >= b.x ? 1 : -1;
      if (b.phase === 1 && b.hp <= b.maxhp * 0.5) phaseShift(b, 2, '摇！摇起来！', '影流之主 · 二段', '摇到我满意为止', '#c86bff');
      if (ph2 && chance(dt * 16)) FX.px(b.x + rnd(-10, 10), b.y - rnd(0, 32), rnd(-20, 20), -60, 0.45, '#c86bff', 2);
      switch (b.st) {
        case 'idle':
          if (b.stT > (ph2 ? 0.6 : 0.9)) go(b, pick(ph2 ? ['whip', 'notes', 'sac', 'blink', 'rain', 'bind'] : ['whip', 'notes', 'sac', 'blink']));
          break;
        case 'whip':
          if (!b.fired && b.stT > 0.35) {
            b.fired = true; AU.play('whip');
            G.eb.push({ x: b.x + b.dir * 12, y: GROUND - 7, vx: b.dir * 230, vy: 0, r: 7, dmg: 10 * mul, c: '#8a3ad0', life: 3, type: 'ribbon', through: true, slow: 2 });
            FX.text(b.x, b.y - b.h - 8, '绸带横扫！', '#c86bff', 8, 0.7);
          }
          if (b.stT > 0.75) go(b, 'idle');
          break;
        case 'notes':
          if (!b.fired && b.stT > 0.3) {
            b.fired = true; const n = ph2 ? 7 : 5; AU.play('warn2');
            for (let i = 0; i < n; i++) shootAt(b, p, 140, 8 * mul, i % 2 ? '#ff3d9a' : '#3df0ff', 3, { ang: (i - (n - 1) / 2) * 0.2, type: 'note', hom: 1.3, life: 2.8, burn: 4 });
            FX.text(b.x, b.y - b.h - 8, '影流音符！', '#ff3d9a', 8, 0.7);
          }
          if (b.stT > 0.85) go(b, 'idle');
          break;
        case 'sac':
          if (!b.fired && b.stT > 0.2) {
            b.fired = true; FX.text(b.x, b.y - b.h - 8, '献祭之舞！', '#c86bff', 9, 0.8); AU.play('warn');
            for (let i = 0; i < 3; i++) {
              const cx = clamp(p.x + (i - 1) * 46 + rnd(-10, 10), b.minX, b.maxX);
              G.zones.push({
                t: 'tele', x: cx - 20, y: GROUND - 4, w: 40, h: 6, delay: 0.85 + i * 0.15, col: '#c86bff', fire: z => {
                  FX.beam(z.x + 20, GROUND, z.x + 20, GROUND - 100, 14, '#8a3ad0', 0.35); FX.ring(z.x + 20, GROUND - 4, 4, 30, 0.3, '#c86bff'); AU.play('whip');
                  if (Math.abs(p.x - (z.x + 20)) < 22 && p.y > GROUND - 70) hurtPlayer(14 * mul, z.x + 20, 60, { root: 1.0 });
                }
              });
            }
          }
          if (b.stT > 1.15) go(b, 'idle');
          break;
        case 'blink':
          if (!b.fired && b.stT > 0.25) {
            b.fired = true; FX.smoke(b.x, b.y - 15, 10, '#8a3ad0', 10);
            b.x = clamp(p.x + (chance(0.5) ? 1 : -1) * rnd(90, 170), b.minX, b.maxX);
            FX.ring(b.x, b.y - 15, 30, 2, 0.3, '#c86bff'); AU.play('fan');
            if (countMinions() < 3 && chance(0.6)) bossMinion('clone', b.x + rnd(-50, 50), GROUND, b, { life: 10 });
          }
          if (b.stT > 0.5) go(b, pick(['whip', 'notes']));
          break;
        case 'rain':
          if (b.stT < 2.0 && b.sub <= 0) {
            b.sub = 0.13; const rx = G.lv.arenaX + rnd(10, 700);
            G.eb.push({ x: rx, y: -10, vx: 0, vy: 190, r: 6, dmg: 9 * mul, c: '#8a3ad0', life: 4, type: 'ribbon', slow: 1.5 });
          }
          if (b.stT > 2.3) go(b, 'idle');
          break;
        case 'bind':
          if (!b.fired && b.stT > 0.4) {
            b.fired = true; AU.play('whip'); FX.text(b.x, b.y - b.h - 8, '束缚之舞！', '#c86bff', 9, 0.8);
            G.eb.push({ x: b.x + b.dir * 12, y: GROUND - 8, vx: b.dir * 340, vy: 0, r: 9, dmg: 8 * mul, c: '#8a3ad0', life: 2.2, type: 'ribbon', through: true, root: 1.3, burn: 5 });
          }
          if (b.stT > 0.95) go(b, 'idle');
          break;
      }
      bossContact(b, 10, 10, 30);
    },
    draw(g, b, x, y) {
      const d = b.dir, fl = b.flash > 0, C = c => fl ? '#fff' : c;
      const pose = Math.floor(b.anim) % 4, bob = Math.sin(b.anim * 2) > 0 ? 1 : 0;
      const F = (a, bb, c, dd, col) => { g.fillStyle = C(col); g.fillRect(Math.round(x + a * d), Math.round(y + bb), c, dd); };
      const st = pose % 2 ? 2 : 0;
      F(-5, -9, 4, 9, '#141018'); F(1, -9, 4, 9, '#141018'); F(-5 - st, -2, 5, 2, '#f2f2f2'); F(1 + st, -2, 5, 2, '#f2f2f2');
      F(-6, -22 + bob, 12, 13, '#1c1626'); F(-1, -21 + bob, 2, 9, '#f6f3ea'); F(-1, -19 + bob, 2, 5, '#e8443a');
      F(-4, -30 + bob, 8, 8, '#f5cba0'); F(-5, -28 + bob, 10, 2, '#140c1c');
      g.fillStyle = C('#140c1c');
      for (const [hx, hy] of [[-5, -33], [-2, -35], [1, -35], [4, -33], [-7, -30], [5, -30], [-3, -37], [2, -37]]) g.fillRect(Math.round(x + hx * d), Math.round(y + hy + bob), 3, 3);
      F(-2, -24 + bob, 4, 1, '#8a0014');
      // 手臂舞姿
      const hands = [[-11, -27], [10, -18], [-10, -17], [11, -27]];
      const lh = hands[pose], rh = hands[(pose + 2) % 4];
      const raise = (b.st === 'whip' || b.st === 'bind') && b.stT < 0.4;
      const hx = raise ? 9 : rh[0], hy = raise ? -34 : rh[1];
      g.strokeStyle = C('#1c1626'); g.lineWidth = 2;
      g.beginPath(); g.moveTo(x - 5 * d, y - 20 + bob); g.lineTo(x + lh[0] * d, y + lh[1] + bob); g.stroke();
      g.beginPath(); g.moveTo(x + 5 * d, y - 20 + bob); g.lineTo(x + hx * d, y + hy + bob); g.stroke();
      F(lh[0] - 1, lh[1] - 1 + bob, 3, 3, '#f5cba0');
      // 卷曲绸带
      const n = b.phase >= 2 ? 22 : 16;
      for (let i = 0; i < n; i++) {
        const px = x + hx * d + d * i * 2.4, py = y + hy + bob + Math.sin(i * 0.7 + b.anim * 1.6) * (2 + i * 0.25) + i * (raise ? -0.4 : 0.5);
        g.fillStyle = fl ? '#fff' : (i % 4 === 0 ? '#8a3ad0' : '#0b0712');
        g.fillRect(Math.round(px), Math.round(py), 3, 3);
      }
    }
  },
  // ================= COD：高机动 · 滑铲 · 高频低伤 =================
  cod: {
    update(b, dt) {
      const p = G.p, ph2 = b.phase >= 2, mul = G.dmgMul; b.stT += dt; b.anim += dt;
      if (b.phase === 1 && b.hp <= b.maxhp * 0.5) phaseShift(b, 2, 'RUSH B！', '教官进入战术状态', 'Fire in the hole！', '#ffd24a');
      if (b.healCD > 0) b.healCD -= dt;
      switch (b.st) {
        case 'idle': {
          const dx = p.x - b.x; if (!p.dead) b.dir = dx >= 0 ? 1 : -1;
          b.x += Math.sign(dx) * (Math.abs(dx) > 150 ? 1 : -1) * 90 * dt;
          if (b.stT > 0.6) {
            let o = pick(ph2 ? ['slideT', 'burst', 'nade', 'smoke', 'sweep', 'airdrop'] : ['slideT', 'burst', 'nade', 'smoke']);
            if (o === 'airdrop' && (b.healCD > 0 || G.objs.some(c => c.t === 'crate' && !c.dead))) o = 'burst';
            go(b, o);
          }
          break;
        }
        case 'slideT':
          if (!p.dead) b.dir = p.x >= b.x ? 1 : -1;
          if (chance(dt * 30)) FX.smoke(b.x, GROUND - 1, 1, '#8a7a52', 6);
          if (b.stT > 0.45) { go(b, 'slide'); b.sdir = b.dir; FX.text(b.x, b.y - b.h - 8, '滑铲！', '#ffd24a', 9, 0.6); AU.play('fan'); }
          break;
        case 'slide':
          b.x += b.sdir * 440 * (b.slow > 0 ? 0.6 : 1) * dt;
          if (chance(dt * 50)) FX.smoke(b.x - b.sdir * 8, GROUND - 1, 1, '#8a7a52', 5);
          if (ph2) { b.sub -= dt; if (b.sub <= 0) { b.sub = 0.09; shootAt(b, p, 320, 3 * mul, '#ffb02e', 2, { type: 'bullet' }); } }
          if (Math.abs(p.x - b.x) < 13 && Math.abs(p.y - b.y) < 20) hurtPlayer(12 * mul, b.x, 220);
          if (b.stT > 0.5) { if (ph2 && b.chain < 1) { b.chain++; go(b, 'slideT'); } else { b.chain = 0; go(b, 'idle'); } }
          break;
        case 'burst': {
          const dx = p.x - b.x; if (!p.dead) b.dir = dx >= 0 ? 1 : -1;
          if (Math.abs(dx) > 170) b.x += b.dir * 70 * dt;
          if (b.stT > 0.2) {
            b.sub -= dt;
            if (b.sub <= 0) { b.sub = 0.075; shootAt(b, p, 330, 3 * mul, '#ffb02e', 2, { type: 'bullet', ang: rnd(-0.07, 0.07) }); AU.play('car'); FX.px(b.x + b.dir * 18, b.y - 17, b.dir * 60, rnd(-20, 20), 0.1, '#fff3a0', 2); }
          }
          if (b.stT > 1.1) go(b, 'idle');
          break;
        }
        case 'nade':
          if (!b.fired && b.stT > 0.3) {
            b.fired = true; const n = ph2 ? 3 : 2; AU.play('warn');
            FX.text(b.x, b.y - b.h - 10, 'Fire in the hole！', '#ffd24a', 8, 0.9);
            for (let i = 0; i < n; i++) {
              G.eb.push({
                x: b.x, y: b.y - 20, vx: clamp((p.x - b.x) / 0.9, -260, 260) + rnd(-50, 50), vy: -300 - rnd(0, 70), g: 700, r: 5, dmg: 14 * mul, c: '#ff5a2e', life: 4, type: 'orb',
                onLand: bb => { FX.explode(bb.x, GROUND - 6, 38, '#ff5a2e', true); AU.play('explode'); if (Math.abs(p.x - bb.x) < 40 && p.y > GROUND - 40) hurtPlayer(14 * mul, bb.x, 200); }
              });
            }
          }
          if (b.stT > 0.7) go(b, 'idle');
          break;
        case 'smoke':
          if (!b.fired && b.stT > 0.25) { b.fired = true; FX.smoke(b.x, b.y - 14, 18, '#9aa4b5', 18); b.hidden = true; b.inv = 99; }
          if (b.stT > 0.35) go(b, 'hide');
          break;
        case 'hide':
          if (b.stT > 0.8) {
            b.hidden = false; b.inv = 0; b.x = clamp(p.x + rnd(-70, 70), b.minX, b.maxX); b.y = GROUND - 140; b.vy = 0;
            FX.text(b.x, b.y - 30, '烟中恶鬼！', '#fff', 8, 0.8); go(b, 'drop');
          }
          break;
        case 'drop':
          if (b.onGround) {
            FX.shake(6); FX.ring(b.x, GROUND - 2, 4, 60, 0.35, '#fff'); AU.play('slam');
            bwave(b, 1, 230, 10 * mul, '#ffd24a'); bwave(b, -1, 230, 10 * mul, '#ffd24a');
            if (Math.abs(p.x - b.x) < 26 && p.y > GROUND - 24) hurtPlayer(12 * mul, b.x, 200);
            go(b, 'burst');
          }
          break;
        case 'sweep': {
          if (!p.dead) b.dir = p.x >= b.x ? 1 : -1;
          if (b.stT > 0.3 && b.stT < 1.5) {
            b.sub -= dt;
            if (b.sub <= 0) {
              b.sub = 0.045; const k = (b.stT - 0.3) / 1.2, a = (-110 + 115 * k) * Math.PI / 180;
              const aa = b.dir > 0 ? a : Math.PI - a;
              G.eb.push({ x: b.x + b.dir * 16, y: b.y - 17, vx: Math.cos(aa) * 300, vy: Math.sin(aa) * 300, r: 2, dmg: 3 * mul, c: '#ffb02e', life: 3, type: 'bullet' });
              AU.play('car');
            }
          }
          if (b.stT > 1.7) go(b, 'idle');
          break;
        }
        case 'airdrop':
          if (!b.fired && b.stT > 0.3) {
            b.fired = true; const cx = clamp(G.lv.arenaX + rnd(70, 650), b.minX, b.maxX);
            G.objs.push({ t: 'crate', x: cx, y: -30, vy: 110, hp: 24, landed: false, dead: false, taken: false });
            bsay(b, '空投补给是我的！', '#ffd24a'); FX.text(cx, 60, '空投补给', '#ffd24a', 8, 1.2); AU.play('warn');
          }
          if (b.stT > 0.8) go(b, 'idle');
          break;
        case 'toCrate': {
          const c = b.crate;
          if (!c || c.dead) { go(b, 'idle'); break; }
          const dx = c.x - b.x; b.dir = dx >= 0 ? 1 : -1; b.x += b.dir * 170 * dt;
          if (Math.abs(dx) < 12) {
            b.hp = Math.min(b.maxhp, b.hp + 90); c.dead = true; b.healCD = 16;
            FX.text(b.x, b.y - b.h - 10, '补给到手 +90', '#5bff6a', 9, 1); FX.ring(b.x, b.y - 15, 4, 40, 0.4, '#5bff6a'); AU.play('heal'); go(b, 'idle');
          }
          if (b.stT > 4) go(b, 'idle');
          break;
        }
      }
      for (const c of G.objs) if (c.t === 'crate' && c.landed && !c.dead && !c.taken) { c.taken = true; if (b.st === 'idle' || b.st === 'burst') { go(b, 'toCrate'); b.crate = c; } }
      if (!b.hidden) bossContact(b, 10, 10, 26);
    },
    draw(g, b, x, y) {
      const sl = b.st === 'slide' || b.st === 'slideT', d = b.dir, fl = b.flash > 0, C = c => fl ? '#fff' : c;
      g.save(); g.translate(x, y); if (sl) { g.rotate(-0.55 * d); g.translate(0, -5); } g.scale(d, 1);
      const F = (a, bb, c, dd, col) => { g.fillStyle = C(col); g.fillRect(a, bb, c, dd); };
      const bob = sl ? 0 : (Math.sin(b.anim * 14) > 0 ? 1 : 0);
      if (sl) { F(4, -6, 14, 4, '#4a5a3a'); F(16, -7, 4, 4, '#140c1c'); F(-10, -7, 6, 5, '#4a5a3a'); }
      else { F(-5, -9, 4, 9, '#4a5a3a'); F(1, -9, 4, 9, '#4a5a3a'); F(-5, -2, 5, 2, '#140c1c'); F(1, -2, 5, 2, '#140c1c'); }
      F(-6, -22 + bob, 12, 13, '#5a6a42'); F(-6, -20 + bob, 12, 6, '#2a2a2a');
      F(-4, -30 + bob, 8, 8, '#f5cba0'); F(-5, -33 + bob, 10, 5, '#4a5a3a'); F(-6, -29 + bob, 12, 2, '#3a4a2e');
      F(-4, -26 + bob, 8, 3, '#e8443a');
      F(-2, -25 + bob, 1, 1, '#140c1c'); F(1, -25 + bob, 1, 1, '#140c1c');
      F(2, -18 + bob, 17, 3, '#1a1a22'); F(6, -15 + bob, 3, 5, '#1a1a22'); F(17, -19 + bob, 3, 1, '#1a1a22');
      if (b.st === 'burst' || b.st === 'sweep') { g.fillStyle = (G.t * 30 | 0) % 2 ? '#fff3a0' : '#ffb02e'; g.fillRect(20, -19 + bob, 4, 5); }
      g.restore();
    }
  },
  // ================= 终极 BOSS：花构（3 阶段） =================
  huagou: {
    update(b, dt) {
      const p = G.p, mul = G.dmgMul, ph = b.phase; b.stT += dt; b.anim += dt;
      const r = b.hp / b.maxhp;
      if (ph === 1 && r <= 0.66) phaseShift(b, 2, '献祭开始！', '以血为引，邪神睁眼', '以血为引，邪神睁眼！', '#ff2d6f');
      if (ph === 2 && r <= 0.33) {
        b.phase = 3; b.inv = 2.2; b.form = 'god'; b.w = 44; b.h = 52; b.float = true; b.y = GROUND - 40;
        go(b, 'idle'); b.stT = -1.3; G.eb.length = 0;
        UI.banner('邪神降世！', 'SAN 值归零'); bsay(b, '降临吧！毁灭吧！世界！', '#ff2d6f');
        AU.play('roar'); AU.play('explode'); FX.flash(0.8, '#ff1030'); FX.shake(12); FX.ring(b.x, b.y - 26, 4, 200, 0.7, '#ff2d6f', 3);
        for (let i = 0; i < 16; i++) G.pickups.push(mkPickup('coin', b.x, b.y - 20, 2));
        pushPlayer(b, 280);
      }
      const after = () => {
        if (b.phase < 3) {
          FX.smoke(b.x, b.y - 15, 10, '#5a1a7a', 10);
          b.x = clamp(p.x + (chance(0.5) ? 1 : -1) * rnd(110, 190), b.minX, b.maxX);
          FX.ring(b.x, b.y - 15, 30, 2, 0.3, '#6bff7a'); AU.play('fan');
        }
        go(b, 'idle');
      };
      if (b.sumCD > 0) b.sumCD -= dt;
      switch (b.st) {
        case 'idle':
          if (ph < 3) {
            if (!p.dead) b.dir = p.x >= b.x ? 1 : -1;
            if (b.stT > 0.8) {
              let o = pick(ph === 1 ? ['tal', 'eggs', 'brain'] : ['tal', 'eggs', 'brain', 'spiral', 'tent', 'rain', 'summon']);
              if (o === 'summon' && (b.sumCD > 0 || G.enemies.some(e => e.elite && !e.dead))) o = 'tal';
              go(b, o);
            }
          } else {
            const tx = clamp(p.x + Math.sin(b.anim * 0.7) * 130, b.minX + 30, b.maxX - 30);
            b.x += clamp(tx - b.x, -90, 90) * dt; b.y = GROUND - 72 + Math.sin(b.anim * 1.6) * 10;
            if (!p.dead) b.dir = p.x >= b.x ? 1 : -1;
            if (b.stT > 0.7) go(b, pick(['beam', 'spiral', 'tent', 'summon', 'rain', 'beam']));
          }
          break;
        case 'tal':
          if (!b.fired && b.stT > 0.3) {
            b.fired = true; const n = ph === 1 ? 5 : 7; AU.play('warn2');
            for (let i = 0; i < n; i++) shootAt(b, p, 170, 9 * mul, '#ffd24a', 4, { ang: (i - (n - 1) / 2) * 0.2, type: 'tal' });
          }
          if (b.stT > 0.65) after();
          break;
        case 'eggs':
          if (!b.fired && b.stT > 0.3) {
            b.fired = true; const n = ph === 1 ? 3 : 4; FX.text(b.x, b.y - b.h - 10, '进群送鸡蛋！', '#fff3d6', 8, 0.9);
            for (let i = 0; i < n; i++) {
              const tx = clamp(p.x + rnd(-150, 150), b.minX, b.maxX);
              G.eb.push({
                x: b.x, y: b.y - 24, vx: (tx - b.x) / 0.9, vy: -300, g: 700, r: 5, dmg: 6 * mul, c: '#fff3d6', life: 4, type: 'egg',
                onLand: bb => G.zones.push({ t: 'tele', x: bb.x - 8, y: GROUND - 10, w: 16, h: 10, delay: 0.9, col: '#fff3d6', fire: z => { if (countMinions() < 8) bossMinion('melee', z.x + 8, GROUND, b); FX.text(z.x + 8, GROUND - 22, '孵化了！', '#fff3d6', 7, 0.7); FX.ring(z.x + 8, GROUND - 6, 2, 14, 0.3, '#fff'); } })
              });
            }
          }
          if (b.stT > 0.85) after();
          break;
        case 'brain':
          if (b.stT < 0.9) { if (!b.fired) { b.fired = true; b.ang = Math.atan2(p.y - 12 - (b.y - 20), p.x - b.x); AU.play('warn'); FX.text(b.x, b.y - b.h - 10, '洗脑广播！', '#c86bff', 8, 0.8); } }
          else if (b.stT < 1.3) {
            if (!b.fired2) {
              b.fired2 = true; const x2 = b.x + Math.cos(b.ang) * 470, y2 = b.y - 20 + Math.sin(b.ang) * 470;
              FX.beam(b.x, b.y - 20, x2, y2, 10, '#c86bff', 0.4); AU.play('laser'); FX.shake(3);
              if (segDist(p.x, p.y - 12, b.x, b.y - 20, x2, y2) < 12) hurtPlayer(8 * mul, b.x, 60, { rev: 2.6 });
            }
          } else after();
          break;
        case 'spiral':
          if (b.stT < 2.6) {
            b.sub -= dt;
            if (b.sub <= 0) {
              b.sub = 0.085; const arms = ph === 3 ? 4 : 2;
              for (let k = 0; k < arms; k++) { const a = b.spin + k * Math.PI * 2 / arms; G.eb.push({ x: b.x, y: b.y - b.h / 2, vx: Math.cos(a) * 140, vy: Math.sin(a) * 140, r: 4, dmg: 7 * mul, c: '#ff2d6f', life: 4.5, type: 'orb' }); }
              b.spin += 0.23; if ((G.t * 10 | 0) % 3 === 0) AU.play('lip');
            }
          }
          if (b.stT > 2.8) after();
          break;
        case 'tent':
          if (!b.fired && b.stT > 0.25) {
            b.fired = true; const n = ph === 3 ? 6 : 4; FX.text(b.x, b.y - b.h - 10, '触手降临！', '#ff2d6f', 9, 0.8); AU.play('warn');
            for (let i = 0; i < n; i++) {
              const cx = clamp(p.x + (i - (n - 1) / 2) * 40 + rnd(-8, 8), b.minX, b.maxX);
              G.zones.push({
                t: 'tele', x: cx - 12, y: GROUND - 76, w: 24, h: 76, delay: 0.75 + i * 0.06, col: '#ff2d6f', fire: z => {
                  FX.shake(4); AU.play('slam'); FX.smoke(z.x + 12, GROUND - 4, 5, '#4a1020', 10);
                  if (p.x > z.x - 2 && p.x < z.x + z.w + 2 && p.y > GROUND - 86) hurtPlayer(16 * mul, z.x + 12, 200);
                  G.zones.push({ t: 'pillar', x: z.x, y: z.y, w: z.w, h: z.h, life: 0.6, col: '#5a1030' });
                }
              });
            }
          }
          if (b.stT > 1.25) after();
          break;
        case 'rain':
          if (b.stT < 2.4) {
            b.sub -= dt;
            if (b.sub <= 0) {
              b.sub = 0.09; const rx = G.lv.arenaX + rnd(10, 700);
              G.zones.push({ t: 'tele', x: rx - 4, y: GROUND - 2, w: 8, h: 2, delay: 0.6, col: '#ff2d6f', fire: z => G.eb.push({ x: z.x + 4, y: -10, vx: 0, vy: 230, r: 4, dmg: 7 * mul, c: '#ff2d6f', life: 3, type: 'drop' }) });
            }
          }
          if (b.stT > 2.6) after();
          break;
        case 'summon':
          if (!b.fired && b.stT > 0.4) {
            b.fired = true; b.sumCD = 14; FX.text(b.x, b.y - b.h - 10, '护法何在！', '#b6ff3a', 9, 0.9);
            if (ph === 3) { for (let i = 0; i < 2; i++) bossMinion('flyer', b.x + rnd(-100, 100), 80, b); for (let i = 0; i < 2; i++) bossMinion('melee', b.x + rnd(-140, 140), GROUND, b); }
            else bossMinion('elite_pot', clamp(p.x + rnd(-160, 160), b.minX, b.maxX), GROUND, b);
            FX.ring(b.x, b.y - 15, 2, 40, 0.4, '#b6ff3a');
          }
          if (b.stT > 1.0) after();
          break;
        case 'beam': {
          const y1 = GROUND - 14, y2 = GROUND - 80, x0 = b.x + b.dir * 20, x1 = b.dir > 0 ? b.maxX + 20 : b.minX - 20;
          const span = { x: Math.min(x0, x1), w: Math.abs(x1 - x0) };
          if (!b.fired) {
            b.fired = true; AU.play('warn'); FX.text(b.x, b.y - b.h - 10, '毁灭光束！', '#ff2d6f', 9, 0.9);
            G.zones.push({ t: 'tele', x: span.x, y: y1 - 12, w: span.w, h: 24, delay: 0.9, col: '#ff2d6f', fire: () => { b.beamT = 0.45; b.beamY = y1; AU.play('laser'); } });
          }
          if (b.beamT > 0) {
            b.beamT -= dt; FX.shake(2);
            if (p.x > span.x && p.x < span.x + span.w && p.y > b.beamY - 12 && p.y - 22 < b.beamY + 12) hurtPlayer(20 * mul, b.x, 200);
          } else if (!b.fired2 && b.stT > 1.7) {
            b.fired2 = true; AU.play('warn2');
            G.zones.push({ t: 'tele', x: span.x, y: y2 - 12, w: span.w, h: 24, delay: 0.6, col: '#ff2d6f', fire: () => { b.beamT = 0.4; b.beamY = y2; AU.play('laser'); } });
          }
          if (b.stT > 2.9) go(b, 'idle');
          break;
        }
      }
      if (ph === 3 && chance(dt * 20)) FX.px(b.x + rnd(-20, 20), b.y - rnd(0, 50), rnd(-20, 20), -70, 0.5, '#ff2d6f', 2);
      bossContact(b, 12, ph === 3 ? 20 : 10, ph === 3 ? 40 : 28);
    },
    draw(g, b, x, y) {
      const d = b.dir, fl = b.flash > 0, C = c => fl ? '#fff' : c;
      const F = (a, bb, c, dd, col) => { g.fillStyle = C(col); g.fillRect(Math.round(x + a * d), Math.round(y + bb), c, dd); };
      if (b.st === 'brain' && b.stT < 0.9) { // 洗脑预警线
        g.fillStyle = (G.t * 20 | 0) % 2 ? '#c86bff' : '#ff3d9a';
        for (let i = 6; i < 470; i += 8) g.fillRect(Math.round(x + Math.cos(b.ang) * i), Math.round(y - 20 + Math.sin(b.ang) * i), 3, 3);
      }
      if (b.form === 'god') {
        const cy = y - 26;
        for (let k = 0; k < 6; k++) { // 触手
          const a = 0.3 + k * (Math.PI - 0.6) / 5, x0 = x + Math.cos(a) * 22, y0 = cy + Math.sin(a) * 22;
          for (let i = 1; i <= 13; i++) {
            const t = i / 13, w = Math.sin(t * 5 + b.anim * 3 + k * 1.3) * 3.5 * t, sz = t > 0.7 ? 3 : 4;
            const px = x0 + Math.cos(a) * 26 * t + w, py = y0 + Math.sin(a) * 12 * t + 36 * t;
            g.fillStyle = fl ? '#fff' : (i % 2 ? '#4a1250' : '#2a0a2a'); g.fillRect(Math.round(px - sz / 2), Math.round(py - sz / 2), sz, sz);
          }
        }
        disc(g, x, cy, 26, fl ? '#fff' : '#1a061a'); disc(g, x, cy, 24, fl ? '#fff' : '#3a0f3a');
        disc(g, x, cy, 17, fl ? '#fff' : '#4a1250');
        g.fillStyle = C('#e8443a'); g.fillRect(x - 15, y - 8, 30, 6);
        g.fillStyle = C('#ffd24a'); g.fillRect(x - 11, y - 7, 2, 2); g.fillRect(x - 2, y - 6, 2, 2); g.fillRect(x + 8, y - 7, 2, 2);
        disc(g, x + d * 4, cy - 5, 11, C('#fff3d6')); disc(g, x + d * 6, cy - 5, 7, C(b.beamT > 0 ? '#fff' : '#ff2d6f')); disc(g, x + d * 7, cy - 5, 3, C('#140c1c'));
        g.fillStyle = C('#140c1c'); g.fillRect(x - 13, cy + 9, 26, 7);
        g.fillStyle = C('#fff3d6'); for (let k = -12; k < 12; k += 4) g.fillRect(x + k, cy + 9, 2, 4);
        g.fillStyle = C('#ffd24a'); g.fillRect(x - 10, cy - 31, 20, 5); g.fillRect(x - 10, cy - 35, 3, 4); g.fillRect(x - 2, cy - 37, 4, 6); g.fillRect(x + 7, cy - 35, 3, 4);
        g.fillStyle = C('#ff2d6f'); g.fillRect(x - 1, cy - 30, 2, 2);
        if (b.beamT > 0) {
          const x0 = x + d * 20, x1 = d > 0 ? b.maxX + 20 : b.minX - 20, by = b.beamY - (y - 26);
          g.fillStyle = '#ff2d6f'; g.fillRect(Math.round(Math.min(x0, x1)), Math.round(y + by - 12), Math.round(Math.abs(x1 - x0)), 24);
          g.fillStyle = '#fff'; g.fillRect(Math.round(Math.min(x0, x1)), Math.round(y + by - 5), Math.round(Math.abs(x1 - x0)), 10);
        }
        return;
      }
      const bob = Math.sin(b.anim * 5) > 0 ? 1 : 0;
      F(-11, -24 + bob, 9, 22, '#5a1a7a'); F(-12, -10 + bob, 4, 9, '#4a1268');
      F(-4, -8, 3, 8, '#f6f3ea'); F(1, -8, 3, 8, '#f6f3ea'); F(-4, -1, 4, 1, '#ffd24a'); F(1, -1, 4, 1, '#ffd24a');
      F(-6, -22 + bob, 12, 14, '#e8443a');
      F(-4, -20 + bob, 2, 2, '#ffd24a'); F(1, -17 + bob, 2, 2, '#ff7ad0'); F(-2, -13 + bob, 2, 2, '#ffd24a'); F(2, -12 + bob, 2, 2, '#fff'); F(-5, -15 + bob, 2, 2, '#b6ff3a');
      F(6, -21 + bob, 3, 9, '#e8443a'); F(6, -12 + bob, 3, 2, '#f5cba0');
      F(-4, -30 + bob, 8, 8, '#f5cba0'); F(-6, -32 + bob, 12, 3, '#140c1c'); F(-6, -30 + bob, 3, 11, '#140c1c'); F(4, -30 + bob, 2, 6, '#140c1c');
      F(-5, -35 + bob, 10, 3, '#ffd24a'); F(-5, -37 + bob, 2, 2, '#ffd24a'); F(-1, -38 + bob, 2, 3, '#ffd24a'); F(3, -37 + bob, 2, 2, '#ffd24a'); F(-1, -35 + bob, 2, 1, '#ff2d6f');
      F(-2, -27 + bob, 2, 1, b.phase >= 2 ? '#ff2d6f' : '#140c1c'); F(2, -27 + bob, 2, 1, b.phase >= 2 ? '#ff2d6f' : '#140c1c');
      F(-1, -24 + bob, 3, 1, '#8a0014');
      F(9, -34 + bob, 1, 34, '#8a5a36'); F(7, -39 + bob, 5, 5, '#6bff7a'); F(9, -38 + bob, 1, 3, '#140c1c');
    }
  },
  // ================= 第二章 1：洋屁（卧底教授）· 控制 + 环境 DOT =================
  yangpi: {
    update(b, dt) {
      const p = G.p, ph2 = b.phase >= 2, mul = G.dmgMul; b.stT += dt; b.anim += dt;
      if (!p.dead) b.dir = p.x >= b.x ? 1 : -1;
      if (b.phase === 1 && b.hp <= b.maxhp * 0.5) phaseShift(b, 2, '全班挂科！', '实验事故 · 试剂泄漏', '这届是我带过最差的一届', '#6bff7a');
      if (b.healCD > 0) b.healCD -= dt;
      switch (b.st) {
        case 'idle': {
          const dx = p.x - b.x; if (Math.abs(dx) > 120) b.x += Math.sign(dx) * 34 * dt;
          if (b.stT > (ph2 ? 0.7 : 1.0)) {
            let o = pick(ph2 ? ['point', 'acid', 'slide', 'summon', 'scan', 'fail', 'acid'] : ['point', 'acid', 'slide', 'summon', 'point']);
            if (o === 'summon' && countMinions() >= 6) o = 'slide';
            if (o === 'fail' && b.healCD > 0) o = 'acid';
            go(b, o);
          }
          break;
        }
        case 'point': // 点名：依次锁定玩家脚下，粉笔灰柱 → 束缚
          if (b.stT < 1.5 && b.sub <= 0) {
            b.sub = 0.42; const cx = clamp(p.x + rnd(-14, 14), b.minX, b.maxX);
            G.zones.push({
              t: 'tele', x: cx - 11, y: GROUND - 90, w: 22, h: 90, delay: 0.7, col: '#fff3d6', fire: z => {
                FX.beam(z.x + 11, GROUND, z.x + 11, GROUND - 100, 16, '#f6f3ea', 0.3); FX.ring(z.x + 11, GROUND - 4, 4, 26, 0.3, '#fff'); AU.play('whip');
                if (p.x > z.x - 2 && p.x < z.x + z.w + 2 && p.y > GROUND - 100) hurtPlayer(10 * mul, z.x + 11, 60, { root: 1.1 });
                FX.text(z.x + 11, GROUND - 30, '到！', '#fff', 8, 0.6);
              }
            });
            FX.text(b.x, b.y - b.h - 10, '点名！', '#fff3d6', 8, 0.6); AU.play('warn');
          }
          if (b.stT > 1.9) go(b, 'idle');
          break;
        case 'acid': // 泼试剂：落地留下试剂池（环境 DOT）
          if (!b.fired && b.stT > 0.35) {
            b.fired = true; const n = ph2 ? 5 : 3; FX.text(b.x, b.y - b.h - 10, '试剂泼洒！', '#6bff7a', 8, 0.8); AU.play('splash');
            for (let i = 0; i < n; i++) {
              const tx = clamp(p.x + (i - (n - 1) / 2) * 58 + rnd(-12, 12), b.minX + 20, b.maxX - 20);
              G.eb.push({
                x: b.x, y: b.y - 24, vx: (tx - b.x) / 0.85, vy: -280, g: 700, r: 4, dmg: 8 * mul, c: '#6bff7a', life: 4, type: 'flask',
                onLand: bb => { FX.explode(bb.x, GROUND - 6, 22, '#6bff7a'); AU.play('boom'); G.zones.push({ t: 'acid', x: bb.x - 26, w: 52, life: 7, dps: 6 * mul }); }
              });
            }
          }
          if (b.stT > 1.0) go(b, 'idle');
          break;
        case 'slide': // 划重点：贴地一排弹幕（要跳），二阶段再来一排
          if (!b.fired && b.stT > 0.4) {
            b.fired = true; const n = ph2 ? 7 : 5; FX.text(b.x, b.y - b.h - 10, '划重点！', '#ffd24a', 9, 0.8); AU.play('warn2');
            for (let i = 0; i < n; i++) G.eb.push({ x: b.x + b.dir * 12, y: GROUND - 8, vx: b.dir * 210, vy: 0, r: 4, dmg: 9 * mul, c: '#ffd24a', life: 3, type: 'ppt', through: true });
          }
          if (ph2 && !b.fired2 && b.stT > 1.0) {
            b.fired2 = true; AU.play('warn2');
            for (let i = 0; i < 7; i++) G.eb.push({ x: b.x + b.dir * 12, y: GROUND - 8, vx: b.dir * 260, vy: 0, r: 4, dmg: 9 * mul, c: '#7afcff', life: 3, type: 'ppt', through: true });
          }
          if (b.stT > 1.7) go(b, 'idle');
          break;
        case 'summon': // 叫助教
          if (!b.fired && b.stT > 0.5) {
            b.fired = true; bsay(b, ph2 ? '同学们，替老师出口气！' : '助教，拦住他！');
            if (ph2) { for (let i = 0; i < 2; i++) bossMinion('bomber', b.x + rnd(-140, 140), -10, b); bossMinion('warlock', b.x + rnd(-60, 60), -10, b); }
            else { for (let i = 0; i < 2; i++) bossMinion('shield', b.x + rnd(-140, 140), -10, b); bossMinion('ranged', b.x + rnd(-60, 60), -10, b); }
            FX.ring(b.x, b.y - 15, 2, 40, 0.4, '#6bff7a'); AU.play('pickup');
          }
          if (b.stT > 1.2) go(b, 'idle');
          break;
        case 'scan': { // 实验激光：先扫地面（跳），再扫半空（站着别动）
          const x0 = b.minX - 20, w = b.maxX - b.minX + 40;
          if (!b.fired) { b.fired = true; AU.play('scan'); FX.text(b.x, b.y - b.h - 10, '激光扫描！', '#7afcff', 9, 0.8); G.zones.push({ t: 'tele', x: x0, y: GROUND - 26, w, h: 26, delay: 0.85, col: '#7afcff', fire: () => { b.beamT = 0.4; b.beamY = GROUND - 13; AU.play('laser'); } }); }
          if (b.beamT > 0) {
            b.beamT -= dt; FX.shake(2);
            if (b.beamY === GROUND - 13) { if (p.y > GROUND - 28) hurtPlayer(16 * mul, b.x, 160); }
            else if (p.y - 22 < GROUND - 58 && p.y > GROUND - 82) hurtPlayer(14 * mul, b.x, 120);
          } else if (!b.fired2 && b.stT > 1.5) { b.fired2 = true; AU.play('scan'); G.zones.push({ t: 'tele', x: x0, y: GROUND - 82, w, h: 24, delay: 0.7, col: '#7afcff', fire: () => { b.beamT = 0.4; b.beamY = GROUND - 70; AU.play('laser'); } }); }
          if (b.stT > 2.6) { b.beamT = 0; go(b, 'idle'); }
          break;
        }
        case 'fail': // 挂科：封印大招
          if (!b.fired && b.stT > 0.3) {
            b.fired = true; b.healCD = 14; bsay(b, '泡面同学，你挂科了', '#ff6b7f'); AU.play('fail');
            const cx = clamp(p.x, b.minX + 40, b.maxX - 40);
            G.zones.push({
              t: 'tele', x: cx - 34, y: GROUND - 60, w: 68, h: 60, delay: 0.9, col: '#ff6b7f', fire: z => {
                FX.explode(z.x + 34, GROUND - 20, 40, '#ff6b7f'); AU.play('boom'); FX.text(z.x + 34, GROUND - 60, '挂科！', '#ff6b7f', 11, 1.0);
                if (p.x > z.x && p.x < z.x + z.w && p.y > GROUND - 70) hurtPlayer(8 * mul, z.x + 34, 80, { silence: 5 });
              }
            });
          }
          if (b.stT > 1.3) go(b, 'idle');
          break;
      }
      if (b.beamT > 0 && b.st !== 'scan') b.beamT = 0;
      bossContact(b, 10, 10, 30);
    },
    draw(g, b, x, y) {
      const d = b.dir, fl = b.flash > 0, C = c => fl ? '#fff' : c;
      const F = (a, bb, c, dd, col) => { g.fillStyle = C(col); g.fillRect(Math.round(x + a * d), Math.round(y + bb), c, dd); };
      const bob = Math.sin(b.anim * 5) > 0 ? 1 : 0;
      if (b.beamT > 0) { // 扫描激光
        const x0 = b.minX - 20, x1 = b.maxX + 20, by = b.beamY;
        g.fillStyle = '#7afcff'; g.fillRect(Math.round(x0 - G.cam), Math.round(by - 8), Math.round(x1 - x0), 16);
        g.fillStyle = '#fff'; g.fillRect(Math.round(x0 - G.cam), Math.round(by - 3), Math.round(x1 - x0), 6);
      }
      F(-5, -9, 4, 9, '#3a3a4a'); F(1, -9, 4, 9, '#3a3a4a'); F(-6, -2, 5, 2, '#140c1c'); F(1, -2, 5, 2, '#140c1c');
      F(-7, -24 + bob, 14, 15, '#f6f3ea'); F(-7, -24 + bob, 14, 2, '#d8d2e6'); F(-1, -22 + bob, 2, 10, '#2f6fd0'); F(-2, -12 + bob, 4, 2, '#2f6fd0');
      F(-4, -32 + bob, 8, 8, '#f5cba0'); F(-5, -34 + bob, 10, 3, '#3a2a22'); F(-5, -32 + bob, 2, 5, '#3a2a22'); F(3, -32 + bob, 2, 5, '#3a2a22');
      g.fillStyle = C('#140c1c'); g.fillRect(Math.round(x - 2 * d - 2), y - 34 + bob, 4, 1);
      F(-4, -30 + bob, 3, 2, '#7afcff'); F(1, -30 + bob, 3, 2, '#7afcff'); F(-1, -29 + bob, 2, 1, '#140c1c');
      F(-2, -26 + bob, 4, 1, '#8a0014');
      const up = b.st === 'point' || b.st === 'fail' || b.st === 'summon';
      F(7, up ? -34 + bob : -22 + bob, 1, up ? 22 : 16, '#8a5a36'); F(7, up ? -36 + bob : -24 + bob, 2, 3, '#e8443a');
      if (b.st === 'acid' && b.stT < 0.4) { F(6, -26, 4, 5, '#6bff7a'); F(6, -27, 2, 1, '#d6ffb0'); }
      if (b.phase >= 2 && chance(0.3)) { g.fillStyle = '#6bff7a'; g.fillRect(x + rnd(-8, 8) | 0, y - rnd(4, 30) | 0, 1, 2); }
    }
  },
  // ================= 第二章 2：坦克妈妈 · 血厚 / 反伤 / 冲撞 =================
  tankmom: {
    update(b, dt) {
      const p = G.p, ph2 = b.phase >= 2, mul = G.dmgMul; b.stT += dt; b.anim += dt;
      if (b.thorns > 0) b.thorns -= dt;
      if (b.stun > 0) { // 撞墙眩晕：破绽
        b.stun -= dt;
        if (chance(dt * 10)) FX.text(b.x + rnd(-12, 12), b.y - b.h - 4, '★', '#ffd24a', 9, 0.6, -20);
        if (b.stun <= 0) { b.stun = 0; go(b, 'idle'); }
        return;
      }
      if (!p.dead && b.st !== 'dash' && b.st !== 'charge') b.dir = p.x >= b.x ? 1 : -1;
      if (b.phase === 1 && b.hp <= b.maxhp * 0.5) phaseShift(b, 2, '母爱泛滥！', '反伤提升 · 连环冲撞', '你敢打你妈？！', '#ff7a6a');
      switch (b.st) {
        case 'idle': {
          const dx = p.x - b.x; if (Math.abs(dx) > 90) b.x += Math.sign(dx) * 40 * dt;
          if (b.stT > (ph2 ? 0.7 : 1.0)) {
            let o = pick(ph2 ? ['charge', 'slipper', 'scold', 'thorns', 'stomp', 'charge', 'summon'] : ['charge', 'slipper', 'scold', 'thorns', 'stomp']);
            if (o === 'summon' && countMinions() >= 5) o = 'charge';
            go(b, o);
          }
          break;
        }
        case 'charge': // 蓄力
          if (chance(dt * 30)) FX.smoke(b.x - b.dir * 12, GROUND - 2, 1, '#8a7a52', 5);
          if (!b.fired) { b.fired = true; FX.text(b.x, b.y - b.h - 10, '母爱冲撞！', '#ff7a6a', 9, 0.8); AU.play('warn'); }
          if (b.stT > 0.75) { go(b, 'dash'); b.cdir = b.dir; b.thorns = 0; }
          break;
        case 'dash': {
          b.x += b.cdir * (ph2 ? 520 : 460) * (b.slow > 0 ? 0.7 : 1) * dt; b.anim += dt * 10;
          if (chance(dt * 50)) FX.smoke(b.x - b.cdir * 14, GROUND - 1, 1, '#8a7a52', 6);
          if (Math.abs(p.x - b.x) < 17 && Math.abs(p.y - b.y) < 28) hurtPlayer(20 * mul, b.x, 300);
          if (b.x <= b.minX || b.x >= b.maxX) { // 撞墙：眩晕，露出破绽
            b.x = clamp(b.x, b.minX, b.maxX); FX.shake(10); FX.smoke(b.x + b.cdir * 10, GROUND - 14, 12, '#c9d2e0', 16); AU.play('slam'); AU.play('crush');
            FX.text(b.x, b.y - b.h - 12, '撞墙了！破绽！', '#ffd24a', 10, 1.2);
            if (ph2 && b.chain < 1) { b.chain++; b.cdir = -b.cdir; b.dir = b.cdir; b.st = 'charge'; b.stT = 0.3; b.fired = true; }
            else { b.chain = 0; b.st = 'stunned'; b.stT = 0; b.stun = 2.4; }
          } else if (b.stT > 1.6) { b.chain = 0; go(b, 'idle'); }
          break;
        }
        case 'slipper': // 鸡毛掸子回旋镖
          if (!b.fired && b.stT > 0.4) {
            b.fired = true; const n = ph2 ? 3 : 2; FX.text(b.x, b.y - b.h - 10, '鸡毛掸子！', '#ffd24a', 8, 0.8); AU.play('whip');
            for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + (i - (n - 1) / 2) * 0.6; G.eb.push({ x: b.x, y: b.y - 24, vx: Math.cos(a) * 230, vy: Math.sin(a) * 230, r: 5, dmg: 11 * mul, c: '#ff7a6a', life: 3.2, type: 'slipper', hom: 0, tg: b, homT: 0.5, homBack: 6 }); }
          }
          if (b.stT > 0.9) go(b, 'idle');
          break;
        case 'scold': // 别人家的孩子
          if (!b.fired && b.stT > 0.3) {
            b.fired = true; const n = ph2 ? 7 : 5; bsay(b, pick(['你看看别人家的孩子！', '我都是为了你好！', '你怎么这么不争气！']), '#ff7a6a'); AU.play('warn2');
            for (let i = 0; i < n; i++) shootAt(b, p, 150, 8 * mul, '#ff7a6a', 4, { ang: (i - (n - 1) / 2) * 0.22, type: 'slipper' });
            bwave(b, 1, 200, 10 * mul, '#ff7a6a'); bwave(b, -1, 200, 10 * mul, '#ff7a6a');
          }
          if (b.stT > 0.9) go(b, 'idle');
          break;
        case 'thorns': // 反伤姿态：这段时间打她会被反弹
          if (!b.fired && b.stT > 0.3) {
            b.fired = true; b.thorns = ph2 ? 5 : 4; b.thornK = ph2 ? 0.28 : 0.18; bsay(b, '你敢打你妈？', '#ff3b5c'); AU.play('roar');
            UI.banner('反伤！', '停火，或者硬扛', 1.6); FX.ring(b.x, b.y - 18, 4, 60, 0.4, '#ff3b5c', 2);
          }
          if (b.stT > 0.8) go(b, 'idle');
          break;
        case 'stomp':
          if (b.onGround) {
            if (!b.fired) { b.fired = true; b.vy = -430; b.jvx = clamp((p.x - b.x) / 0.9, -200, 200); AU.play('jump'); }
            else {
              FX.shake(8); FX.smoke(b.x, GROUND - 4, 10, '#8a84a8', 16); AU.play('slam');
              bwave(b, 1, 240, 12 * mul, '#ff7a6a'); bwave(b, -1, 240, 12 * mul, '#ff7a6a');
              if (ph2) { bwave(b, 1, 150, 12 * mul, '#ffd24a'); bwave(b, -1, 150, 12 * mul, '#ffd24a'); }
              if (Math.abs(p.x - b.x) < 26 && p.y > GROUND - 20) hurtPlayer(14 * mul, b.x, 220);
              go(b, 'idle');
            }
          } else b.x += b.jvx * dt;
          break;
        case 'summon': // 广场舞姐妹
          if (!b.fired && b.stT > 0.4) {
            b.fired = true; bsay(b, '姐妹们，上！', '#ff7a6a');
            for (let i = 0; i < 2; i++) bossMinion('healer', b.x + rnd(-120, 120), -10, b);
            if (ph2) bossMinion('shield', b.x + rnd(-120, 120), -10, b);
            FX.ring(b.x, b.y - 15, 2, 40, 0.4, '#ff7a6a');
          }
          if (b.stT > 1.0) go(b, 'idle');
          break;
      }
      bossContact(b, 12, 16, 34);
    },
    draw(g, b, x, y) {
      const d = b.dir, fl = b.flash > 0, C = c => fl ? '#fff' : c;
      const F = (a, bb, c, dd, col) => { g.fillStyle = C(col); g.fillRect(Math.round(x + a * d), Math.round(y + bb), c, dd); };
      const run = b.st === 'dash' || b.st === 'charge', bob = run ? (Math.sin(b.anim * 20) > 0 ? 1 : 0) : (Math.sin(b.anim * 4) > 0 ? 1 : 0);
      if (run) { g.fillStyle = 'rgba(255,122,106,.3)'; g.fillRect(x - b.cdir * 30, y - 30, 26, 26); }
      if (b.thorns > 0) { ringPx(x, y - 18, 24 + Math.sin(G.t * 20) * 2, '#ff3b5c', 2); for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4 + G.t * 2; g.fillStyle = '#ff3b5c'; g.fillRect(Math.round(x + Math.cos(a) * 26), Math.round(y - 18 + Math.sin(a) * 26), 2, 2); } }
      F(-10, -10 + bob, 8, 10, '#4a2a5a'); F(3, -10 - bob, 8, 10, '#4a2a5a'); F(-11, -2 + bob, 9, 2, '#e8443a'); F(2, -2 - bob, 9, 2, '#e8443a');
      F(-14, -31 + bob, 28, 22, '#c93a6a'); F(-14, -31 + bob, 28, 3, '#e86a8a');
      for (const [px, py] of [[-11, -26], [-5, -24], [2, -27], [8, -24], [-9, -21], [5, -20]]) F(px, py + bob, 2, 2, '#ffd24a');
      F(-9, -19 + bob, 18, 13, '#f6f3ea'); F(-9, -19 + bob, 18, 2, '#e8443a');
      F(-6, -39 + bob, 12, 9, '#f5cba0'); F(-8, -42 + bob, 16, 5, '#3a2418'); F(-9, -40 + bob, 3, 8, '#3a2418'); F(6, -40 + bob, 3, 8, '#3a2418');
      F(-4, -36 + bob, 3, 1, '#140c1c'); F(2, -36 + bob, 3, 1, '#140c1c'); F(-3, -33 + bob, 6, 2, '#8a0014');
      F(-13, -30 + bob, 4, 9, '#f5cba0'); F(9, -30 + bob, 4, 9, '#f5cba0');
      const up = b.st === 'slipper' || b.st === 'scold' || b.st === 'thorns';
      F(12, up ? -46 : -36, 2, up ? 30 : 22, '#8a5a36');
      for (let k = 0; k < 4; k++) F(11 + (k % 2) * 3, (up ? -48 : -38) + k * 3, 3, 3, k % 2 ? '#ffd24a' : '#ff7a6a');
    }
  },
  // ================= 第二章 终章：黑江圣女 · 真卜（3 阶段，神圣萝卜） =================
  zhenbu: {
    update(b, dt) {
      const p = G.p, mul = G.dmgMul, ph = b.phase; b.stT += dt; b.anim += dt;
      const r = b.hp / b.maxhp;
      if (ph === 1 && r <= 0.66) phaseShift(b, 2, '神恩降临！', '神圣萝卜 · 圣光普照', '萝卜在上，众生平等', '#ffd24a');
      if (ph === 2 && r <= 0.33) {
        b.phase = 3; b.inv = 2.2; b.form = 'poss'; b.w = 30; b.h = 44; b.float = true; b.y = GROUND - 40; go(b, 'idle'); b.stT = -1.2; G.eb.length = 0;
        UI.banner('邪神附体！', '它没死，只是换了个宿主'); bsay(b, '借你的身体一用，圣女', '#ff2d6f');
        AU.play('roar'); AU.play('explode'); FX.flash(0.8, '#ff1030'); FX.shake(12); FX.ring(b.x, b.y - 22, 4, 200, 0.7, '#ff2d6f', 3);
        for (let i = 0; i < 16; i++) G.pickups.push(mkPickup('coin', b.x, b.y - 20, 2));
        pushPlayer(b, 280);
      }
      if (b.healCD > 0) b.healCD -= dt;
      const after = () => {
        if (b.phase < 3) {
          FX.smoke(b.x, b.y - 15, 10, '#ffd24a', 10);
          b.x = clamp(p.x + (chance(0.5) ? 1 : -1) * rnd(110, 190), b.minX, b.maxX);
          FX.ring(b.x, b.y - 15, 30, 2, 0.3, '#ffd24a'); AU.play('fan');
        }
        go(b, 'idle');
      };
      switch (b.st) {
        case 'idle':
          if (ph < 3) {
            if (!p.dead) b.dir = p.x >= b.x ? 1 : -1;
            const dx = p.x - b.x; if (Math.abs(dx) > 130) b.x += Math.sign(dx) * 46 * dt;
            if (b.stT > 0.8) {
              let o = pick(ph === 1 ? ['radish', 'homing', 'pillar', 'summon'] : ['radish', 'homing', 'pillar', 'summon', 'sweep', 'heal', 'rain']);
              if (o === 'summon' && countMinions() >= 6) o = 'radish';
              if (o === 'heal' && b.healCD > 0) o = 'pillar';
              if (o === 'sweep') b.swA = Math.atan2(p.y - 12 - (b.y - 20), p.x - b.x) - 1.2;
              go(b, o);
            }
          } else {
            const tx = clamp(p.x + Math.sin(b.anim * 0.7) * 130, b.minX + 30, b.maxX - 30);
            b.x += clamp(tx - b.x, -90, 90) * dt; b.y = GROUND - 64 + Math.sin(b.anim * 1.6) * 10;
            if (!p.dead) b.dir = p.x >= b.x ? 1 : -1;
            if (b.stT > 0.7) go(b, pick(['beam', 'spiral', 'tent', 'radish', 'rain', 'beam']));
          }
          break;
        case 'radish': // 神圣萝卜连射
          if (!b.fired && b.stT > 0.3) {
            b.fired = true; const n = ph === 1 ? 5 : 7; AU.play('warn2'); FX.text(b.x, b.y - b.h - 10, '吃我萝卜！', '#fff3d6', 8, 0.8);
            for (let i = 0; i < n; i++) shootAt(b, p, 180, 9 * mul, '#fff3d6', 4, { ang: (i - (n - 1) / 2) * 0.19, type: 'radish' });
          }
          if (ph >= 2 && !b.fired2 && b.stT > 0.75) { b.fired2 = true; for (let i = 0; i < 4; i++) shootAt(b, p, 150, 8 * mul, '#fff3d6', 4, { ang: (i - 1.5) * 0.3, type: 'radish' }); }
          if (b.stT > 1.1) after();
          break;
        case 'homing': // 追踪萝卜
          if (!b.fired && b.stT > 0.3) {
            b.fired = true; const n = ph === 1 ? 2 : 3; FX.text(b.x, b.y - b.h - 10, '萝卜追踪！', '#6bff7a', 8, 0.8); AU.play('warn');
            for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + (i - (n - 1) / 2) * 0.7; G.eb.push({ x: b.x, y: b.y - 24, vx: Math.cos(a) * 150, vy: Math.sin(a) * 150, r: 4, dmg: 10 * mul, c: '#fff3d6', life: 3.6, type: 'radish', hom: 1.8 }); }
          }
          if (b.stT > 0.8) after();
          break;
        case 'pillar': // 圣光柱
          if (!b.fired && b.stT > 0.25) {
            b.fired = true; const n = ph === 1 ? 3 : 5; FX.text(b.x, b.y - b.h - 10, '圣光柱！', '#ffd24a', 9, 0.8); AU.play('warn');
            for (let i = 0; i < n; i++) {
              const cx = clamp(p.x + (i - (n - 1) / 2) * 44 + rnd(-8, 8), b.minX, b.maxX);
              G.zones.push({
                t: 'tele', x: cx - 11, y: GROUND - 110, w: 22, h: 110, delay: 0.8 + i * 0.08, col: '#ffd24a', fire: z => {
                  FX.beam(z.x + 11, GROUND, z.x + 11, GROUND - 130, 16, '#ffd24a', 0.35); FX.ring(z.x + 11, GROUND - 4, 4, 30, 0.3, '#fff3a0'); AU.play('laser');
                  if (p.x > z.x - 2 && p.x < z.x + z.w + 2 && p.y > GROUND - 120) hurtPlayer(14 * mul, z.x + 11, 180);
                }
              });
            }
          }
          if (b.stT > 1.25) after();
          break;
        case 'summon':
          if (!b.fired && b.stT > 0.4) {
            b.fired = true; FX.text(b.x, b.y - b.h - 10, '信徒们，护驾！', '#fff3d6', 9, 0.9);
            bossMinion('shield', clamp(p.x + rnd(-150, 150), b.minX, b.maxX), GROUND, b); bossMinion('melee', clamp(p.x + rnd(-150, 150), b.minX, b.maxX), GROUND, b);
            if (ph >= 2) bossMinion('warlock', clamp(b.x + rnd(-60, 60), b.minX, b.maxX), GROUND, b);
            FX.ring(b.x, b.y - 15, 2, 40, 0.4, '#ffd24a');
          }
          if (b.stT > 1.0) after();
          break;
        case 'sweep': { // 萝卜激光：两道旋转光束
          const cy = b.y - 20, a0 = b.swA + b.stT * 1.15;
          if (b.stT > 0.5) for (let k = 0; k < 2; k++) { const a = a0 + k * Math.PI; if (segDist(p.x, p.y - 12, b.x, cy, b.x + Math.cos(a) * 360, cy + Math.sin(a) * 360) < 9) hurtPlayer(9 * mul, b.x, 90); }
          if (b.stT > 2.8) after();
          break;
        }
        case 'heal':
          if (!b.fired && b.stT > 0.6) { b.fired = true; b.hp = Math.min(b.maxhp, b.hp + 150); b.healCD = 16; FX.text(b.x, b.y - b.h - 12, '神圣萝卜 +150', '#5bff6a', 9, 1); FX.ring(b.x, b.y - 15, 4, 44, 0.4, '#5bff6a'); AU.play('heal'); }
          if (b.stT > 1.2) after();
          break;
        case 'rain':
          if (b.stT < 2.2) { b.sub -= dt; if (b.sub <= 0) { b.sub = 0.1; const rx = G.lv.arenaX + rnd(10, 700); G.zones.push({ t: 'tele', x: rx - 4, y: GROUND - 2, w: 8, h: 2, delay: 0.6, col: '#ffd24a', fire: z => G.eb.push({ x: z.x + 4, y: -10, vx: 0, vy: 230, r: 4, dmg: 7 * mul, c: '#fff3a0', life: 3, type: 'light' }) }); } }
          if (b.stT > 2.4) after();
          break;
        // ---- 第三阶段：邪神附体 ----
        case 'spiral':
          if (b.stT < 2.4) { b.sub -= dt; if (b.sub <= 0) { b.sub = 0.09; for (let k = 0; k < 4; k++) { const a = b.spin + k * Math.PI / 2; G.eb.push({ x: b.x, y: b.y - b.h / 2, vx: Math.cos(a) * 140, vy: Math.sin(a) * 140, r: 4, dmg: 7 * mul, c: '#ff2d6f', life: 4.5, type: 'orb' }); } b.spin += 0.23; if ((G.t * 10 | 0) % 3 === 0) AU.play('lip'); } }
          if (b.stT > 2.6) go(b, 'idle');
          break;
        case 'tent':
          if (!b.fired && b.stT > 0.25) {
            b.fired = true; FX.text(b.x, b.y - b.h - 10, '触手降临！', '#ff2d6f', 9, 0.8); AU.play('warn');
            for (let i = 0; i < 6; i++) {
              const cx = clamp(p.x + (i - 2.5) * 40 + rnd(-8, 8), b.minX, b.maxX);
              G.zones.push({
                t: 'tele', x: cx - 12, y: GROUND - 76, w: 24, h: 76, delay: 0.75 + i * 0.06, col: '#ff2d6f', fire: z => {
                  FX.shake(4); AU.play('slam'); FX.smoke(z.x + 12, GROUND - 4, 5, '#4a1020', 10);
                  if (p.x > z.x - 2 && p.x < z.x + z.w + 2 && p.y > GROUND - 86) hurtPlayer(16 * mul, z.x + 12, 200);
                  G.zones.push({ t: 'pillar', x: z.x, y: z.y, w: z.w, h: z.h, life: 0.6, col: '#5a1030' });
                }
              });
            }
          }
          if (b.stT > 1.25) go(b, 'idle');
          break;
        case 'beam': { // 毁灭光束：先扫地面，再扫半空
          const y1 = GROUND - 14, y2 = GROUND - 80, x0 = b.x + b.dir * 20, x1 = b.dir > 0 ? b.maxX + 20 : b.minX - 20, span = { x: Math.min(x0, x1), w: Math.abs(x1 - x0) };
          if (!b.fired) { b.fired = true; AU.play('warn'); FX.text(b.x, b.y - b.h - 10, '毁灭光束！', '#ff2d6f', 9, 0.9); G.zones.push({ t: 'tele', x: span.x, y: y1 - 12, w: span.w, h: 24, delay: 0.9, col: '#ff2d6f', fire: () => { b.beamT = 0.45; b.beamY = y1; AU.play('laser'); } }); }
          if (b.beamT > 0) { b.beamT -= dt; FX.shake(2); if (p.x > span.x && p.x < span.x + span.w && p.y > b.beamY - 12 && p.y - 22 < b.beamY + 12) hurtPlayer(20 * mul, b.x, 200); }
          else if (!b.fired2 && b.stT > 1.7) { b.fired2 = true; AU.play('warn2'); G.zones.push({ t: 'tele', x: span.x, y: y2 - 12, w: span.w, h: 24, delay: 0.6, col: '#ff2d6f', fire: () => { b.beamT = 0.4; b.beamY = y2; AU.play('laser'); } }); }
          if (b.stT > 2.9) { b.beamT = 0; go(b, 'idle'); }
          break;
        }
      }
      if (ph === 3 && chance(dt * 20)) FX.px(b.x + rnd(-18, 18), b.y - rnd(0, 44), rnd(-20, 20), -70, 0.5, '#ff2d6f', 2);
      bossContact(b, 12, ph === 3 ? 18 : 10, ph === 3 ? 38 : 28);
    },
    draw(g, b, x, y) {
      const d = b.dir, fl = b.flash > 0, C = c => fl ? '#fff' : c;
      const F = (a, bb, c, dd, col) => { g.fillStyle = C(col); g.fillRect(Math.round(x + a * d), Math.round(y + bb), c, dd); };
      if (b.st === 'sweep') { // 旋转光束（先出预警线）
        const cy = y - 20, a0 = b.swA + b.stT * 1.15, warn = b.stT <= 0.5;
        for (let k = 0; k < 2; k++) {
          g.save(); g.translate(x, cy); g.rotate(a0 + k * Math.PI);
          if (warn) { g.fillStyle = (G.t * 20 | 0) % 2 ? '#ffd24a' : '#fff3a0'; for (let i = 10; i < 360; i += 10) g.fillRect(i, -1, 4, 2); }
          else { g.fillStyle = '#ffd24a'; g.fillRect(0, -4, 360, 8); g.fillStyle = '#fff'; g.fillRect(0, -2, 360, 4); }
          g.restore();
        }
      }
      if (b.beamT > 0) {
        const x0 = x + d * 20, x1 = d > 0 ? b.maxX + 20 : b.minX - 20, by = b.beamY - y;
        g.fillStyle = '#ff2d6f'; g.fillRect(Math.round(Math.min(x0, x1)), Math.round(y + by - 12), Math.round(Math.abs(x1 - x0)), 24);
        g.fillStyle = '#fff'; g.fillRect(Math.round(Math.min(x0, x1)), Math.round(y + by - 5), Math.round(Math.abs(x1 - x0)), 10);
      }
      if (b.form === 'poss') { // 邪神附体
        const cy = y - 22;
        for (let k = 0; k < 6; k++) {
          const a = 0.3 + k * (Math.PI - 0.6) / 5, x0 = x + Math.cos(a) * 18, y0 = cy + Math.sin(a) * 18;
          for (let i = 1; i <= 12; i++) { const t = i / 12, w = Math.sin(t * 5 + b.anim * 3 + k * 1.3) * 3 * t, sz = t > 0.7 ? 3 : 4; g.fillStyle = fl ? '#fff' : (i % 2 ? '#4a1250' : '#2a0a2a'); g.fillRect(Math.round(x0 + Math.cos(a) * 22 * t + w - sz / 2), Math.round(y0 + Math.sin(a) * 10 * t + 30 * t - sz / 2), sz, sz); }
        }
        disc(g, x, cy, 20, fl ? '#fff' : '#1a061a'); disc(g, x, cy, 18, fl ? '#fff' : '#3a0f3a'); disc(g, x, cy, 12, fl ? '#fff' : '#4a1250');
        g.fillStyle = C('#ffd24a'); g.fillRect(x - 9, cy - 24, 18, 4); g.fillRect(x - 9, cy - 27, 3, 3); g.fillRect(x - 2, cy - 29, 3, 5); g.fillRect(x + 6, cy - 27, 3, 3);
        disc(g, x + d * 4, cy - 4, 8, C('#fff3d6')); disc(g, x + d * 5, cy - 4, 5, C('#ff2d6f')); disc(g, x + d * 6, cy - 4, 2, C('#140c1c'));
        g.fillStyle = C('#140c1c'); g.fillRect(x - 9, cy + 7, 18, 5); g.fillStyle = C('#fff3d6'); for (let k = -8; k < 8; k += 4) g.fillRect(x + k, cy + 7, 2, 3);
        // 神圣萝卜（被污染）
        F(12, cy - 12, 3, 14, '#fff3d6'); F(12, cy - 16, 5, 4, '#6bff7a'); F(13, cy - 19, 3, 4, '#b6ff3a');
        return;
      }
      const bob = Math.sin(b.anim * 5) > 0 ? 1 : 0;
      ringPx(x, y - 36 + bob, 7, '#ffd24a', 1); // 光环
      F(-9, -24 + bob, 18, 22, '#f6f3ea'); F(-9, -24 + bob, 18, 2, '#ffd24a'); F(-9, -4, 18, 2, '#ffd24a'); F(-1, -22 + bob, 2, 18, '#ffd24a');
      F(-10, -22 + bob, 3, 16, '#fff3d6'); F(7, -22 + bob, 3, 16, '#fff3d6');
      F(-4, -32 + bob, 8, 8, '#f5cba0'); F(-6, -34 + bob, 12, 4, '#fff3d6'); F(-6, -32 + bob, 2, 12, '#fff3d6'); F(4, -32 + bob, 2, 12, '#fff3d6');
      F(-3, -29 + bob, 2, 1, '#140c1c'); F(1, -29 + bob, 2, 1, '#140c1c'); F(-1, -26 + bob, 2, 1, '#ff7aa8');
      // 神圣萝卜
      const up = b.st === 'radish' || b.st === 'homing' || b.st === 'pillar' || b.st === 'heal';
      const rx = up ? 9 : 7, ry = up ? -40 + bob : -26 + bob;
      F(rx, ry, 4, 13, '#fff3d6'); F(rx + 1, ry + 13, 2, 2, '#fff3d6'); F(rx - 1, ry - 4, 6, 5, '#6bff7a'); F(rx, ry - 8, 2, 5, '#b6ff3a'); F(rx + 3, ry - 7, 2, 4, '#b6ff3a');
      if (up && (G.t * 16 | 0) % 2) ringPx(Math.round(x + rx * d + 2), y + ry + 5, 9, '#ffd24a', 1);
    }
  }
};
// 手持的大硬盘
function drawHDDBig(g, cx, cy, hot, fl) {
  const F = (a, b, c, d, col) => { g.fillStyle = fl ? '#fff' : col; g.fillRect(Math.round(cx + a), Math.round(cy + b), c, d); };
  F(-14, -9, 28, 18, '#0b0712'); F(-13, -8, 26, 16, hot ? '#8a3a2a' : '#4a505e'); F(-13, -8, 26, 3, hot ? '#c85a3a' : '#6a7282');
  F(-10, -3, 9, 9, '#a9b4c2'); F(-7, 0, 3, 3, '#3a3f4a'); F(-10, -3, 9, 2, '#d9e2ee');
  F(2, -3, 9, 5, '#f6f3ea'); F(3, -2, 5, 1, '#e8443a'); F(3, 0, 7, 1, '#8a90a0');
  F(4, 4, 7, 2, '#2a2f3a');
  F(9, -6, 2, 2, (G.t * 6 | 0) % 2 ? '#6bff7a' : '#2a4a2e');
}
