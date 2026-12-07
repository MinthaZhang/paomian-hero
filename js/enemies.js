// ===== 全局状态 + 敌人 =====
const G = {
  state: 'title', mode: 'story', lv: null, p: null, cam: 0, t: 0,
  enemies: [], bullets: [], eb: [], projs: [], zones: [], pickups: [], cars: [], objs: [], dance: null,
  stats: { kills: 0, coins: 0, time: 0, dmg: 0, deaths: 0 },
  combo: 0, comboT: 0, boss: null, hpMul: 1, dmgMul: 1, bossMul: 1, power: 0, wave: 0, score: 0, barrierX: null
};
const QUIPS = ['就这?', '你瞅啥', '嘛呢?', '乐呵乐呵', '吃嘛好', '煎饼果子', '狗不理', '倍儿爽', '666', '啊对对对', '典', '急了', '乐', '寄', '下头', '不是哥们', '优势在我', '我不到啊', '脆皮大学生', '清澈又愚蠢', '精神状态良好', 'CPU烧了', '遥遥领先', '科目三', '别惹泡面', '还有谁', '就这水平', '天津之光', '借嘛借', '臊不臊'];
const ETYPE = {
  melee: { hp: 22, spd: 62, w: 10, h: 16, dmg: 10, coin: 1 },
  ranged: { hp: 16, spd: 42, w: 10, h: 16, dmg: 8, coin: 2 },
  flyer: { hp: 14, spd: 72, w: 12, h: 12, dmg: 8, coin: 2 },
  healer: { hp: 26, spd: 36, w: 10, h: 16, dmg: 6, coin: 3 },
  // ---- 第二章新怪 ----
  shield: { hp: 46, spd: 38, w: 12, h: 18, dmg: 13, coin: 3 },   // 盾卫：正面格挡，要绕后 / 用爆炸 / 用穿透
  bomber: { hp: 20, spd: 96, w: 10, h: 16, dmg: 20, coin: 2 },   // 自爆教徒：贴脸自爆，被击毙会炸到同伴
  warlock: { hp: 32, spd: 34, w: 10, h: 16, dmg: 8, coin: 4 },   // 巫师：追踪咒弹 + 在脚下放试剂池
  // ---- 召唤物 ----
  file: { hp: 12, spd: 90, w: 10, h: 8, dmg: 6, coin: 0 },
  clone: { hp: 55, spd: 0, w: 10, h: 16, dmg: 8, coin: 0 },
  elite_pot: { hp: 300, spd: 44, w: 18, h: 21, dmg: 16, coin: 24, elite: true },
  elite_pre: { hp: 220, spd: 30, w: 13, h: 21, dmg: 10, coin: 24, elite: true }
};
function enemySpr(e) { return SPR[e.type + '_a'] || SPR[e.type] || SPR.melee_a; }

function spawnEnemy(type, x, y, opts = {}) {
  const d = ETYPE[type]; if (!d) return null;
  const hp = d.hp * (d.elite ? G.hpMul * 0.8 : G.hpMul);
  const e = {
    type, x, y, vx: 0, vy: 0, w: d.w, h: d.h, hp, maxhp: hp, spd: d.spd * rnd(0.9, 1.15), dmg: d.dmg * G.dmgMul, coin: d.coin,
    elite: !!d.elite, dir: -1, flash: 0, t: rnd(0, 3), st: 'walk', stT: 0, cd: rnd(0.5, 1.6), cd2: rnd(4, 7),
    slow: 0, burn: 0, burnT: 0, burnDps: 0, para: 0, shock: 0, shockT: 0, shockDps: 0, dead: false, confuse: 0, tg: null, turnT: 0, fuse: 0,
    fly: type === 'flyer', onGround: false, anim: rnd(0, 5), kbx: 0, life: opts.life || 0, minX: opts.minX, maxX: opts.maxX
  };
  G.enemies.push(e); return e;
}
function spawnWave(list, lv) {
  for (const s of list) for (let i = 0; i < s.n; i++) {
    const fromLeft = chance(0.25);
    let x = fromLeft ? G.cam - rnd(10, 50) : G.cam + W + rnd(10, 90);
    x = clamp(x, lv.lock ? lv.arenaX + 10 : 8, lv.len - 10);
    const y = s.t === 'flyer' ? rnd(50, 130) : (chance(0.3) ? -20 : GROUND);
    const e = spawnEnemy(s.t, x, y);
    e.minX = lv.lock ? lv.arenaX + 6 : 4; e.maxX = lv.len - 6;
    if (y < 0) e.vy = 0;
  }
}
function shootAt(e, p, spd, dmg, c, r = 3, o = {}) {
  const ox = e.x + (e.dir || 1) * 6, oy = e.y - e.h + 6;
  let a = Math.atan2(p.y - (p === G.p ? 12 : p.h / 2) - oy, p.x - ox) + (o.ang || 0);
  if (o.flat) a = (e.dir || 1) > 0 ? 0 : Math.PI;
  const foe = p !== G.p; // 打的是自己人：子弹要能命中敌人，且追踪弹要追敌人而不是玩家
  G.eb.push({ x: ox, y: oy, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd, r, dmg, c, life: o.life || 4, type: o.type || 'orb', g: o.g || 0, hom: o.hom || 0, slow: o.slow || 0, root: o.root || 0, burn: o.burn || 0, rev: o.rev || 0, foe, own: e, tg: foe ? p : null, homT: foe ? 3.2 : 0, through: !!o.through });
}

// ---------- 目标：迷茫的敌人会打自己人 ----------
function tgtOf(e) {
  if (e.confuse > 0) {
    if (e.tg && !e.tg.dead && e.tg !== e && !e.tg.hidden) return e.tg;
    let best = null, bd = 1e9;
    // 迷雾里大家都在迷茫，所以别的迷茫怪同样可以当目标，否则整片迷雾只会原地罚站
    for (const o of G.enemies) { if (o === e || o.dead || o.hidden) continue; const d = dist(o.x, o.y, e.x, e.y); if (d < bd) { bd = d; best = o; } }
    e.tg = best; return best;
  }
  return G.p;
}
function hitT(t, dmg, srcX, kb, o) {
  if (!t) return false;
  if (t === G.p) return hurtPlayer(dmg, srcX, kb, o);
  // 敌人打敌人：不能让 BOSS 的反伤弹到玩家身上
  return dmgEnemy(t, dmg, t.x >= srcX ? 1 : -1, { kb: kb || 60, blood: 3, noReflect: true });
}

// ---------- 伤害 / 击杀 ----------
function addCombo() {
  G.combo++; G.comboT = 3.2;
  if (G.combo === 10) UI.banner('十连杀！', '开始割草');
  else if (G.combo === 25) UI.banner('血流成河！', '食堂阿姨都看不下去了');
  else if (G.combo === 50) UI.banner('天津之光！', '煎饼果子管够');
  else if (G.combo === 100) UI.banner('泡面战神！', '黑江教连夜注销');
  else if (G.combo > 100 && G.combo % 50 === 0) UI.banner(G.combo + ' 连杀！', '还有谁');
}
function dmgEnemy(e, dmg, dx = 0, o = {}) {
  if (e.dead || e.inv > 0 || e.hidden) return false;
  if (e.shield) dmg *= 0.4;
  // 盾卫：正面来的伤害被格挡（爆炸 / 穿透 / 背后攻击无效）
  if (e.type === 'shield' && !o.pierce && !o.dot && dx && dx === -e.dir) {
    dmg *= 0.2; FX.spark(e.x - e.dir * 7, e.y - 10, '#c9d2e0', 4, 90);
    if (!o.quiet) { FX.text(e.x, e.y - e.h - 4, '铛', '#c9d2e0', 8, 0.4); AU.play('reflect'); }
  }
  if (e.stun > 0 && e.boss) dmg *= 1.5; // 撞墙眩晕：破绽
  e.hp -= dmg; e.flash = 0.09;
  if (!e.boss && !e.elite) e.kbx = dx * (o.kb != null ? o.kb : 45);
  if (!o.quiet) {
    FX.blood(e.x, e.y - e.h * 0.6, dx || (chance(0.5) ? 1 : -1), o.blood != null ? o.blood : 3, 120);
    if (o.crit) { FX.text(e.x, e.y - e.h - 8, '暴击 ' + Math.max(1, Math.round(dmg)), '#ff9a2e', 10, 0.7, -52); FX.blood(e.x, e.y - e.h * 0.6, dx, 4, 170); AU.play('crit'); FX.stop(0.025); }
    else if (dmg >= 3) FX.text(e.x, e.y - e.h - 4, String(Math.max(1, Math.round(dmg))), o.c || (dmg >= 40 ? '#ffd24a' : '#fff'), dmg >= 40 ? 9 : 7, 0.55, -42);
    AU.play('hit');
  }
  G.stats.dmg += dmg;
  if (e.boss && BOSS[e.id].onHit) BOSS[e.id].onHit(e, dmg);
  if (e.thorns > 0 && !o.dot && !o.noReflect) { // 反伤
    const k = e.thornK || 0.2; hurtPlayer(Math.min(dmg * k, 14), e.x, 0, { dot: true, reflect: true });
    if (chance(0.3)) FX.spark(G.p.x, G.p.y - 12, '#ff3b5c', 2, 80);
  }
  if (e.hp <= 0) killEnemy(e, dx, o);
  return true;
}
function killEnemy(e, dx = 0, o = {}) {
  if (e.dead) return; e.dead = true;
  const big = e.elite || e.boss, cx = e.x, cy = e.y - e.h / 2;
  FX.blood(cx, cy, dx, big ? 46 : 18, big ? 280 : 180);
  FX.gib(cx, cy, big ? 14 : (o.gib != null ? o.gib : 4), dx);
  FX.spark(cx, cy, '#ff3b5c', big ? 14 : 6, big ? 190 : 120);
  if (e.fly) FX.splat(cx, GROUND + rnd(0, 8), 8);
  else if (!e.boss && e.type !== 'clone') FX.corpse(enemySpr(e), cx, GROUND, dx < 0, e.type === 'file' ? '#8a6a08' : null);
  FX.shake(big ? 8 : 2.4); FX.stop(big ? 0.14 : 0.03);
  if (o.explode || big) FX.explode(cx, cy, big ? 46 : 24, '#ff3b5c', big);
  AU.play(big ? 'explode' : 'kill');
  G.stats.kills++; G.score += big ? 500 : 100; addCombo();
  if (chance(0.13)) FX.text(cx, cy - 16, pick(QUIPS), '#ffd24a', 8, 1.0, -24);
  // 自爆教徒被击毙：原地爆炸，连锁炸到同伴（不伤玩家）
  if (e.type === 'bomber') {
    after(0.3, () => { FX.explode(cx, GROUND - 8, 46, '#ff7a6a', true); AU.play('explode'); FX.shake(6); for (const o2 of G.enemies) if (!o2.dead && o2 !== e && dist(o2.x, o2.y - o2.h / 2, cx, GROUND - 8) < 46 + o2.w / 2) dmgEnemy(o2, 34 * G.hpMul, o2.x >= cx ? 1 : -1, { kb: 200, gib: 4, blood: 5, pierce: true }); });
  }
  // 掉落
  const p = G.p, n = e.coin;
  for (let i = 0; i < n; i++) {
    if (n > 12 && i % 2) continue;
    G.pickups.push(mkPickup('coin', cx + rnd(-4, 4), cy, n > 12 ? 2 : 1));
  }
  if (!e.boss) {
    if (chance(0.05)) G.pickups.push(mkPickup('snack', cx, cy));
    if (chance(p.hp < p.maxhp * 0.45 ? 0.09 : 0.035)) G.pickups.push(mkPickup('hp', cx, cy));
  }
  if (e.onDeath) e.onDeath(e);
  if (e.boss) onBossDead(e);
}
function mkPickup(t, x, y, v = 1) {
  return { t, x, y, v, vx: rnd(-70, 70), vy: rnd(-220, -120), life: t === 'coin' ? 14 : 18, rest: false, t0: rnd(0, 6) };
}
function countMinions() { let n = 0; for (const e of G.enemies) if (!e.dead && !e.boss && !e.elite) n++; return n; }

// ---------- AI ----------
const AI = {
  melee(e, dt, p, sp) {
    const dx = p.x - e.x, dy = p.y - e.y; e.dir = dx >= 0 ? 1 : -1;
    if (e.st === 'atk') {
      e.stT += dt;
      if (e.stT > 0.32 && !e.hitDone) { e.hitDone = true; if (Math.abs(dx) < 17 && Math.abs(dy) < 18) hitT(p, e.dmg, e.x); }
      if (e.stT > 0.6) { e.st = 'walk'; e.cd = 0.5; }
      return;
    }
    if (e.cd > 0) e.cd -= dt;
    if (Math.abs(dx) < 13 && Math.abs(dy) < 16 && e.cd <= 0 && !p.dead) { e.st = 'atk'; e.stT = 0; e.hitDone = false; return; }
    e.x += e.dir * sp * dt; e.anim += dt * 8;
    if (e.onGround && dy < -28 && Math.abs(dx) < 60 && chance(dt * 1.6)) e.vy = -320;
  },
  file(e, dt, p, sp) {
    const dx = p.x - e.x; e.dir = dx >= 0 ? 1 : -1;
    if (e.cd > 0) e.cd -= dt;
    if (Math.abs(dx) < 10 && Math.abs(p.y - e.y) < 14 && e.cd <= 0) { e.cd = 0.8; hitT(p, e.dmg, e.x); }
    e.x += e.dir * sp * dt;
  },
  ranged(e, dt, p, sp) {
    const dx = p.x - e.x, adx = Math.abs(dx); e.dir = dx >= 0 ? 1 : -1;
    if (e.st === 'aim') { e.stT += dt; if (e.stT > 0.45) { e.st = 'walk'; e.cd = rnd(1.4, 2.2); shootAt(e, p, 150, e.dmg, '#ffb02e', 3); } return; }
    e.cd -= dt;
    if (adx > 200) e.x += e.dir * sp * dt; else if (adx < 100) e.x -= e.dir * sp * dt;
    e.anim += dt * 6;
    if (e.cd <= 0 && adx < 270 && !p.dead) { e.st = 'aim'; e.stT = 0; }
  },
  flyer(e, dt, p, sp) {
    const ty = (p === G.p ? GROUND - 78 : p.y - 40) + Math.sin(e.t * 2.2) * 14, tx = p.x + Math.sin(e.t * 0.9) * 60;
    e.dir = p.x >= e.x ? 1 : -1;
    e.x += clamp(tx - e.x, -sp, sp) * dt; e.y += clamp(ty - e.y, -sp, sp) * dt;
    if (e.stT > 0) e.stT -= dt;
    e.cd -= dt;
    if (e.cd <= 0 && Math.abs(p.x - e.x) < 210 && !p.dead) { e.cd = rnd(2.2, 3.2); e.stT = 0.35; shootAt(e, p, 135, e.dmg, '#c86bff', 3); }
  },
  healer(e, dt, p, sp) {
    const dx = p.x - e.x, adx = Math.abs(dx); e.dir = dx >= 0 ? 1 : -1;
    if (adx < 150) e.x -= e.dir * sp * dt; else if (adx > 240) e.x += e.dir * sp * dt;
    e.anim += dt * 6; e.cd -= dt;
    if (e.cd <= 0) {
      let best = null, bd = 1e9;
      if (p === G.p) for (const o of G.enemies) { if (o === e || o.dead || o.boss || o.hp >= o.maxhp) continue; const d = dist(o.x, o.y, e.x, e.y); if (d < 160 && d < bd) { bd = d; best = o; } } // 迷茫时不奶自己人，改成开火
      if (best) {
        best.hp = Math.min(best.maxhp, best.hp + 25); e.cd = 2.2;
        FX.beam(e.x, e.y - 12, best.x, best.y - best.h / 2, 3, '#5bff6a', 0.35);
        FX.text(best.x, best.y - best.h - 4, '+25', '#5bff6a', 7, 0.7); AU.play('heal');
      } else if (adx < 260 && !p.dead) { e.cd = 2.6; shootAt(e, p, 120, e.dmg, '#7af0ff', 3); }
      else e.cd = 0.5;
    }
  },
  clone(e, dt, p) {
    e.dir = p.x >= e.x ? 1 : -1; e.cd -= dt; e.life -= dt;
    if (e.life <= 0) { FX.smoke(e.x, e.y - 8, 8, '#8a3ad0', 8); e.dead = true; return; }
    if (e.cd <= 0 && !p.dead) { e.cd = 2.0; for (let i = -1; i <= 1; i++) shootAt(e, p, 135, e.dmg, '#ff3d9a', 3, { ang: i * 0.25, type: 'note', hom: 1.2, life: 2.6, burn: 4 }); }
  },
  // 盾卫：慢，但正面几乎打不动；转身有延迟，可以绕背
  shield(e, dt, p, sp) {
    const dx = p.x - e.x, want = dx >= 0 ? 1 : -1;
    if (e.st === 'atk') {
      e.stT += dt;
      if (e.stT > 0.4 && !e.hitDone) { e.hitDone = true; if (Math.abs(dx) < 18 && Math.abs(p.y - e.y) < 20) hitT(p, e.dmg, e.x, 150); }
      if (e.stT > 0.75) { e.st = 'walk'; e.cd = 0.8; }
      return;
    }
    if (want !== e.dir) { e.turnT += dt; if (e.turnT > 0.55) { e.dir = want; e.turnT = 0; } } else e.turnT = 0;
    if (e.cd > 0) e.cd -= dt;
    if (Math.abs(dx) < 14 && Math.abs(p.y - e.y) < 18 && e.cd <= 0 && !p.dead) { e.st = 'atk'; e.stT = 0; e.hitDone = false; return; }
    if (Math.abs(dx) > 10) e.x += e.dir * sp * dt;
    e.anim += dt * 5;
  },
  // 自爆教徒：冲脸，贴上就点引信
  bomber(e, dt, p, sp) {
    const dx = p.x - e.x, dy = p.y - e.y; e.dir = dx >= 0 ? 1 : -1;
    if (e.fuse > 0) {
      e.fuse -= dt; if (chance(dt * 30)) FX.spark(e.x, e.y - 10, '#fff3a0', 1, 60);
      if (e.fuse <= 0) {
        e.dead = true; FX.explode(e.x, GROUND - 8, 46, '#ff7a6a', true); AU.play('explode'); FX.shake(6);
        if (p === G.p && dist(p.x, p.y - 12, e.x, GROUND - 8) < 46) hurtPlayer(e.dmg, e.x, 240);
        for (const o of G.enemies) if (!o.dead && o !== e && dist(o.x, o.y - o.h / 2, e.x, GROUND - 8) < 40 + o.w / 2) dmgEnemy(o, 20 * G.hpMul, o.x >= e.x ? 1 : -1, { kb: 160, gib: 3, blood: 4, pierce: true });
      }
      return;
    }
    e.x += e.dir * sp * dt; e.anim += dt * 12;
    if (e.onGround && dy < -28 && Math.abs(dx) < 60 && chance(dt * 2)) e.vy = -330;
    if (p === G.p && Math.abs(dx) < 20 && Math.abs(dy) < 22 && !p.dead) { e.fuse = 0.5; FX.text(e.x, e.y - e.h - 8, '一起上天！', '#ff7a6a', 8, 0.6); AU.play('warn'); }
    else if (p !== G.p && Math.abs(dx) < 20 && Math.abs(dy) < 22 && !p.dead) { e.fuse = 0.5; FX.text(e.x, e.y - e.h - 8, '自己人？炸！', '#ffd24a', 8, 0.6); AU.play('warn'); }
  },
  // 巫师：追踪咒弹 + 在玩家脚下放试剂池（环境 dot）
  warlock(e, dt, p, sp) {
    const dx = p.x - e.x, adx = Math.abs(dx); e.dir = dx >= 0 ? 1 : -1;
    if (e.st === 'cast') {
      e.stT += dt;
      if (e.stT > 0.5 && !e.hitDone) {
        e.hitDone = true;
        if (e.cd2 > 0 || p !== G.p) shootAt(e, p, 105, e.dmg, '#6bff7a', 4, { type: 'curse', hom: 1.6, life: 3.2 });
        else { // 试剂池
          e.cd2 = 7; const cx = clamp(p.x, e.minX + 30, e.maxX - 30);
          G.zones.push({ t: 'tele', x: cx - 26, y: GROUND - 3, w: 52, h: 4, delay: 0.9, col: '#6bff7a', fire: z => { G.zones.push({ t: 'acid', x: z.x, w: z.w, life: 6, dps: 6 * G.dmgMul }); FX.explode(z.x + 26, GROUND - 6, 20, '#6bff7a'); AU.play('splash'); FX.text(z.x + 26, GROUND - 26, '试剂！', '#6bff7a', 8, 0.7); } });
          FX.text(e.x, e.y - e.h - 8, '看脚下', '#6bff7a', 8, 0.7);
        }
      }
      if (e.stT > 0.8) { e.st = 'walk'; e.cd = rnd(2.0, 3.0); }
      return;
    }
    if (adx < 130) e.x -= e.dir * sp * dt; else if (adx > 230) e.x += e.dir * sp * dt;
    e.anim += dt * 4; e.cd -= dt; e.cd2 -= dt;
    if (e.cd <= 0 && adx < 280 && !p.dead) { e.st = 'cast'; e.stT = 0; e.hitDone = false; AU.play('warn2'); }
  },
  elite_pot(e, dt, p, sp) {
    const dx = p.x - e.x; e.dir = dx >= 0 ? 1 : -1;
    if (e.st === 'wind') { e.stT += dt; if (chance(dt * 30)) FX.spark(e.x + rnd(-9, 9), e.y - rnd(2, 20), '#ff7a6a', 1, 40, 0); if (e.stT > 0.6) { e.st = 'charge'; e.stT = 0; e.cdir = e.dir; } return; }
    if (e.st === 'charge') {
      e.stT += dt; e.x += e.cdir * 300 * (e.slow > 0 ? 0.6 : 1) * dt; e.anim += dt * 14;
      if (chance(dt * 40)) FX.smoke(e.x, GROUND - 2, 1, '#8a7a52', 4);
      if (Math.abs(p.x - e.x) < 15 && Math.abs(p.y - e.y) < 22) hitT(p, e.dmg, e.x, 260);
      if (e.stT > 0.9) { e.st = 'tired'; e.stT = 0; }
      return;
    }
    if (e.st === 'tired') { e.stT += dt; if (e.stT > 0.9) { e.st = 'walk'; e.cd = rnd(1, 1.8); } return; }
    e.cd -= dt; e.x += e.dir * sp * dt; e.anim += dt * 5;
    if (e.cd <= 0 && Math.abs(dx) < 210 && Math.abs(dx) > 30 && !p.dead) { e.st = 'wind'; e.stT = 0; FX.text(e.x, e.y - e.h - 8, '铁锅冲锋！', '#ff7a6a', 8, 0.7); AU.play('warn'); }
    if (Math.abs(dx) < 13 && Math.abs(p.y - e.y) < 20) hitT(p, e.dmg * 0.5, e.x, 120);
  },
  elite_pre(e, dt, p, sp) {
    const dx = p.x - e.x, adx = Math.abs(dx); e.dir = dx >= 0 ? 1 : -1;
    if (adx < 130) e.x -= e.dir * sp * dt; else if (adx > 230) e.x += e.dir * sp * dt;
    e.anim += dt * 4; e.cd -= dt; e.cd2 -= dt;
    if (e.st === 'shout') {
      e.stT += dt;
      if (e.stT > 0.5) { e.st = 'walk'; for (let i = -1; i <= 1; i++) shootAt(e, p, 130, e.dmg, '#ff2d6f', 5, { ang: i * 0.22, type: 'ring' }); }
      return;
    }
    if (e.cd <= 0 && adx < 270 && !p.dead) { e.cd = rnd(2.6, 3.6); e.st = 'shout'; e.stT = 0; FX.text(e.x, e.y - e.h - 10, pick(['信黑江得永生！', '进群送鸡蛋！', '黑江黑江教我飞翔！']), '#b6ff3a', 8, 1.0); AU.play('roar'); return; }
    if (e.cd2 <= 0) { e.cd2 = 8; if (p === G.p && countMinions() < 6) { for (let i = 0; i < 2; i++) spawnEnemy('melee', clamp(e.x + rnd(-30, 30), e.minX || 8, e.maxX || 4000), -10); FX.ring(e.x, e.y - 10, 2, 26, 0.4, '#b6ff3a'); } }
  }
};

function updateEnemies(dt) {
  const p = G.p;
  for (const e of G.enemies) {
    if (e.dead) continue;
    e.t += dt; if (e.flash > 0) e.flash -= dt;
    if (e.kbx) { e.x += e.kbx * dt * 8; e.kbx *= Math.exp(-dt * 12); if (Math.abs(e.kbx) < 1) e.kbx = 0; }
    if (e.inv > 0) e.inv -= dt;
    if (e.burn > 0) {
      e.burn -= dt; e.burnT -= dt;
      if (e.burnT <= 0) { e.burnT = 0.4; dmgEnemy(e, e.burnDps * 0.4, 0, { quiet: true, blood: 1 }); FX.fire(e.x, e.y - e.h * 0.6, 2); if (e.dead) continue; }
    }
    if (e.shock > 0) {
      e.shock -= dt; e.shockT -= dt;
      if (e.shockT <= 0) { e.shockT = 0.4; dmgEnemy(e, e.shockDps * 0.4, 0, { quiet: true, blood: 1, c: '#fff3a0' }); if (e.dead) continue; }
    }
    if (e.slow > 0) e.slow -= dt;
    if (e.confuse > 0) { e.confuse -= dt; if (e.confuse <= 0) { e.confuse = 0; e.tg = null; } }
    if (e.para > 0) { e.para -= dt; if (chance(dt * 22)) FX.spark(e.x + rnd(-6, 6), e.y - rnd(2, e.h), '#fff3a0', 1, 60, 0); }
    else if (e.boss) {
      if (e.confuse > 0) { // BOSS 迷茫：原地不动
        if (chance(dt * 8)) FX.px(e.x + rnd(-10, 10), e.y - rnd(4, e.h), rnd(-10, 10), -30, 0.4, '#ffd24a', 2);
      } else BOSS[e.id].update(e, dt);
    }
    else if (e.confuse > 0) { // 迷茫：调转枪口打自己人
      const t = tgtOf(e);
      if (t) AI[e.type](e, dt, t, e.spd * (e.slow > 0 ? 0.45 : 1));
      else e.anim += dt * 2; // 场上只剩它一个：原地冒问号
      if (chance(dt * 5)) FX.text(e.x + rnd(-4, 4), e.y - e.h - 6, '？', '#ffd24a', 9, 0.7, -20);
    }
    else { const t = G.p; if (t && !t.dead) AI[e.type](e, dt, t, e.spd * (e.slow > 0 ? 0.45 : 1)); }
    if (!e.fly && !e.float) { e.vy += 900 * dt; e.y += e.vy * dt; if (e.y >= GROUND) { e.y = GROUND; e.vy = 0; e.onGround = true; } else e.onGround = false; }
    if (e.minX != null && e.x < e.minX) e.x = e.minX; if (e.maxX != null && e.x > e.maxX) e.x = e.maxX;
  }
  for (let i = G.enemies.length - 1; i >= 0; i--) if (G.enemies[i].dead) G.enemies.splice(i, 1);
}

// ---------- 敌弹 ----------
function updateEB(dt) {
  const p = G.p;
  for (let i = G.eb.length - 1; i >= 0; i--) {
    const b = G.eb[i]; b.life -= dt;
    b.vy += (b.g || 0) * dt;
    if (b.tg) { b.homT -= dt; if (b.homT <= 0) { b.hom = b.homBack || 0; b.tg = null; } }
    if (b.hom) { const tg = b.tg || (b.foe ? null : p); if (tg) { const a = Math.atan2(tg.y - tg.h / 2 - b.y, tg.x - b.x), cur = Math.atan2(b.vy, b.vx), sp = Math.hypot(b.vx, b.vy); let d = a - cur; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; const na = cur + clamp(d, -b.hom * dt, b.hom * dt); b.vx = Math.cos(na) * sp; b.vy = Math.sin(na) * sp; } }
    b.x += b.vx * dt; b.y += b.vy * dt;
    let hit = false;
    if (b.foe) { // 被迷茫的敌人打出的子弹：打自己人（不伤开枪的那个）
      for (const e of G.enemies) {
        if (e.dead || e.hidden || e === b.own) continue;
        if (b.x + b.r > e.x - e.w / 2 && b.x - b.r < e.x + e.w / 2 && b.y + b.r > e.y - e.h && b.y - b.r < e.y) { dmgEnemy(e, b.dmg, b.vx >= 0 ? 1 : -1, { kb: 60, blood: 3, pierce: true, noReflect: true }); hit = true; break; }
      }
    } else if (!p.dead && b.x + b.r > p.x - 5 && b.x - b.r < p.x + 5 && b.y + b.r > p.y - 22 && b.y - b.r < p.y) {
      hit = hurtPlayer(b.dmg, b.x, b.kb || 90, { slow: b.slow, root: b.root, burn: b.burn, rev: b.rev });
      if (b.type === 'note' || b.type === 'tal' || b.type === 'orb' || b.type === 'drop' || b.type === 'radish' || b.type === 'flask') hit = true;
    }
    if (hit || b.life <= 0 || b.x < G.cam - 60 || b.x > G.cam + W + 60 || b.y > H + 30 || b.y < -80 || (b.g && b.y >= GROUND && !b.through)) {
      if (b.y >= GROUND && !b.through) FX.spark(b.x, GROUND - 1, b.c, 3, 60);
      if (b.onLand) b.onLand(b);
      G.eb.splice(i, 1);
    }
  }
}
function drawEB(g, cam) {
  for (const b of G.eb) {
    const x = Math.round(b.x - cam), y = Math.round(b.y);
    if (x < -20 || x > W + 20) continue;
    const t = b.type;
    if (t === 'ring') { ringPx(x, y, b.r + 2, b.c, 2); ringPx(x, y, b.r, '#fff', 1); }
    else if (t === 'note') { g.fillStyle = '#140c1c'; g.fillRect(x - 1, y - 5, 3, 7); g.fillRect(x, y - 5, 4, 2); g.fillStyle = b.c; g.fillRect(x - 2, y + 1, 4, 3); g.fillRect(x + 1, y - 5, 1, 6); }
    else if (t === 'wave') { g.fillStyle = b.c; g.fillRect(x - 5, y - 2, 10, 8); g.fillStyle = '#fff'; g.fillRect(x - 2, y - 4, 4, 10); g.fillStyle = b.c; g.fillRect(x - 8, y + 2, 3, 5); g.fillRect(x + 5, y + 2, 3, 5); }
    else if (t === 'ribbon') { g.fillStyle = '#0b0712'; for (let k = -12; k < 12; k += 2) g.fillRect(x + k, y + Math.round(Math.sin((k + G.t * 60) * 0.4) * 3) - 3, 2, 6); g.fillStyle = '#8a3ad0'; g.fillRect(x - 1, y - 4, 2, 2); }
    else if (t === 'tal') { g.save(); g.translate(x, y); g.rotate(Math.atan2(b.vy, b.vx)); g.fillStyle = '#140c1c'; g.fillRect(-5, -3, 10, 6); g.fillStyle = '#ffd24a'; g.fillRect(-4, -2, 8, 4); g.fillStyle = '#e8443a'; g.fillRect(-2, -1, 4, 2); g.restore(); }
    else if (t === 'drop') { g.fillStyle = '#8a0014'; g.fillRect(x - 2, y - 3, 4, 7); g.fillRect(x - 1, y - 5, 2, 2); g.fillStyle = '#ff1f3d'; g.fillRect(x - 1, y - 2, 1, 3); }
    else if (t === 'egg') { drawSpr(g, SPR.egg, x, y + 4, { rot: G.t * 9 }); }
    else if (t === 'bullet') { g.fillStyle = '#ffb02e'; g.fillRect(x - 2, y - 1, 4, 2); g.fillStyle = '#fff3a0'; g.fillRect(x - 1, y - 1, 2, 1); }
    else if (t === 'hdd') { drawHDDDisk(g, x, y, G.t * 14); }
    else if (t === 'flask') { g.fillStyle = '#140c1c'; g.fillRect(x - 3, y - 4, 6, 8); g.fillStyle = '#6bff7a'; g.fillRect(x - 2, y - 1, 4, 4); g.fillStyle = '#d6ffb0'; g.fillRect(x - 1, y - 3, 2, 2); }
    else if (t === 'ppt') { g.fillStyle = '#140c1c'; g.fillRect(x - 5, y - 4, 10, 8); g.fillStyle = b.c; g.fillRect(x - 4, y - 3, 8, 6); g.fillStyle = '#fff'; g.fillRect(x - 3, y - 2, 4, 1); g.fillRect(x - 3, y, 6, 1); g.fillRect(x - 3, y + 2, 3, 1); }
    else if (t === 'slipper') { g.save(); g.translate(x, y); g.rotate(G.t * 14); g.fillStyle = '#140c1c'; g.fillRect(-6, -3, 12, 6); g.fillStyle = b.c; g.fillRect(-5, -2, 10, 4); g.fillStyle = '#fff3d6'; g.fillRect(-3, -2, 5, 2); g.restore(); }
    else if (t === 'radish') { g.save(); g.translate(x, y); g.rotate(Math.atan2(b.vy, b.vx)); g.fillStyle = '#140c1c'; g.fillRect(-6, -3, 12, 6); g.fillStyle = '#fff3d6'; g.fillRect(-5, -2, 8, 4); g.fillStyle = '#6bff7a'; g.fillRect(3, -2, 3, 4); g.restore(); }
    else if (t === 'curse') { g.fillStyle = '#140c1c'; g.fillRect(x - 4, y - 4, 8, 8); g.fillStyle = '#6bff7a'; g.fillRect(x - 3, y - 3, 6, 6); g.fillStyle = '#fff'; g.fillRect(x - 1, y - 1, 2, 2); }
    else if (t === 'light') { g.fillStyle = '#fff3a0'; g.fillRect(x - 2, y - 5, 4, 10); g.fillStyle = '#fff'; g.fillRect(x - 1, y - 6, 2, 12); }
    else { g.fillStyle = '#140c1c'; g.fillRect(x - b.r - 1, y - b.r - 1, b.r * 2 + 2, b.r * 2 + 2); g.fillStyle = b.c; g.fillRect(x - b.r, y - b.r, b.r * 2, b.r * 2); g.fillStyle = '#fff'; g.fillRect(x - 1, y - 1, 2, 2); }
  }
}
// 飞行中的机械硬盘（旋转）
function drawHDDDisk(g, x, y, rot) {
  g.save(); g.translate(Math.round(x), Math.round(y)); g.rotate(rot);
  g.fillStyle = '#0b0712'; g.fillRect(-8, -6, 16, 12);
  g.fillStyle = '#5a6270'; g.fillRect(-7, -5, 14, 10);
  g.fillStyle = '#a9b4c2'; g.fillRect(-5, -3, 6, 6); g.fillRect(-1, -1, 2, 2);
  g.fillStyle = '#3a3f4a'; g.fillRect(2, -3, 3, 6);
  g.fillStyle = '#6bff7a'; g.fillRect(4, -4, 2, 2);
  g.restore();
}

// ---------- 绘制 ----------
function drawEnemies(g, cam) {
  for (const e of G.enemies) {
    if (e.dead || e.hidden) continue;
    const x = Math.round(e.x - cam), y = Math.round(e.y);
    if (x < -60 || x > W + 60) continue;
    if (e.boss) { BOSS[e.id].draw(g, e, x, y); if (e.confuse > 0) { g.fillStyle = '#ffd24a'; g.font = 'bold 9px sans-serif'; g.fillText('？', x - 3, y - e.h - 6); } continue; }
    if (!e.fly) { g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(x - e.w / 2, GROUND, e.w, 2); }
    const flip = e.dir < 0, fl = e.flash > 0;
    if (e.type === 'flyer') {
      const w = Math.sin(e.t * 16) > 0 ? 1 : 0;
      g.fillStyle = '#1a1024'; g.fillRect(x - 12, y - 10 - w * 3, 6, 3); g.fillRect(x + 6, y - 10 - w * 3, 6, 3);
      g.fillRect(x - 15, y - 7 - w * 2, 4, 3); g.fillRect(x + 11, y - 7 - w * 2, 4, 3);
      drawSpr(g, SPR.flyer, x, y + Math.round(Math.sin(e.t * 16) * 1.5), { flip, flash: fl });
      if (e.stT > 0) { g.fillStyle = '#c86bff'; g.fillRect(x - 2, y + 2, 4, 4); }
    } else if (e.type === 'file') { drawSpr(g, SPR.file, x, y - (Math.sin(e.t * 22) > 0 ? 1 : 0), { flip, flash: fl }); }
    else {
      const k = (e.anim | 0) % 2, spr = SPR[e.type + '_' + (k ? 'b' : 'a')] || SPR[e.type] || SPR.melee_a;
      const bob = e.elite ? (k ? 1 : 0) : (e.st === 'aim' || e.st === 'shout' || e.st === 'cast' ? 0 : (k ? 1 : 0));
      if (e.type === 'clone') {
        g.globalAlpha = 0.55; drawSpr(g, spr, x, y, { flip, flash: fl }); g.globalAlpha = 1;
        g.fillStyle = '#8a3ad0'; g.fillRect(x - 3, y - 17, 6, 2);
      } else {
        drawSpr(g, spr, x, y - bob, { flip, flash: fl, sx: e.st === 'wind' ? 1 + Math.sin(e.t * 50) * 0.06 : 1 });
        const hx = x + e.dir * 5;
        if (e.type === 'melee') { // 镰刀
          const sw = e.st === 'atk' ? clamp(e.stT / 0.32, 0, 1) : 0;
          const a = -1.2 + sw * 2.2;
          g.strokeStyle = '#8a5a36'; g.lineWidth = 1; g.beginPath(); g.moveTo(hx, y - 8 - bob); g.lineTo(hx + Math.cos(a) * 8 * e.dir, y - 8 - bob + Math.sin(a) * 8); g.stroke();
          g.fillStyle = '#c9d2e0'; const bx = hx + Math.cos(a) * 8 * e.dir, by = y - 8 - bob + Math.sin(a) * 8;
          g.fillRect(Math.round(bx) - 1, Math.round(by) - 1, 3, 3); g.fillRect(Math.round(bx) + e.dir * 2, Math.round(by) - 2, 2, 2);
        } else if (e.type === 'ranged') { // 符咒
          if (e.st === 'aim') { g.fillStyle = (G.t * 20 | 0) % 2 ? '#fff3a0' : '#ffb02e'; g.fillRect(hx - 1, y - 14, 3, 5); }
          else { g.fillStyle = '#ffd24a'; g.fillRect(hx - 1, y - 9, 2, 4); }
        } else if (e.type === 'healer') { // 头顶十字
          g.fillStyle = '#5bff6a'; g.fillRect(x - 1, y - 22 - bob, 2, 6); g.fillRect(x - 3, y - 20 - bob, 6, 2);
        } else if (e.type === 'shield') { // 盾牌
          const sx = x + e.dir * 7, sw = e.st === 'atk' ? clamp(e.stT / 0.4, 0, 1) * 5 : 0;
          g.fillStyle = '#140c1c'; g.fillRect(sx - 2 + e.dir * sw, y - 20, 4, 18);
          g.fillStyle = '#9aa4b5'; g.fillRect(sx - 1 + e.dir * sw, y - 19, 2, 16);
          g.fillStyle = '#ff2d6f'; g.fillRect(sx - 1 + e.dir * sw, y - 13, 2, 4);
        } else if (e.type === 'bomber') { // 腰间的炸药
          const bl = e.fuse > 0 && (G.t * 24 | 0) % 2;
          g.fillStyle = bl ? '#fff' : '#e8443a'; g.fillRect(x - 4, y - 9 - bob, 8, 5);
          g.fillStyle = bl ? '#ff3b5c' : '#ffd24a'; g.fillRect(x - 1, y - 12 - bob, 2, 3);
        } else if (e.type === 'warlock') { // 法杖
          g.fillStyle = '#8a5a36'; g.fillRect(hx, y - 18 - bob, 1, 16);
          g.fillStyle = e.st === 'cast' ? '#fff' : '#6bff7a'; g.fillRect(hx - 1, y - 21 - bob, 3, 3);
        } else if (e.type === 'elite_pot') {
          if (e.st === 'wind') { g.fillStyle = (G.t * 24 | 0) % 2 ? '#ff3b5c' : '#fff'; g.fillRect(x - 2, y - 26, 4, 4); }
          if (e.st === 'charge') { g.fillStyle = 'rgba(255,90,60,.35)'; g.fillRect(x - e.dir * 26, y - 18, 22, 14); }
        } else if (e.type === 'elite_pre') { // 大喇叭
          g.fillStyle = '#e8443a'; g.fillRect(hx - 1, y - 14 - bob, 4, 3); g.fillStyle = '#ffd24a'; g.fillRect(hx + e.dir * 3 - 1, y - 15 - bob, 3, 5);
          if (e.st === 'shout') { ringPx(hx + e.dir * 6, y - 13, 4 + e.stT * 26, '#b6ff3a', 1); }
        }
      }
    }
    if (e.elite) { g.fillStyle = '#140c1c'; g.fillRect(x - 10, y - e.h - 7, 20, 3); g.fillStyle = '#ff2d6f'; g.fillRect(x - 9, y - e.h - 6, 18 * clamp(e.hp / e.maxhp, 0, 1), 1); }
    if (e.para > 0) { g.fillStyle = (G.t * 30 | 0) % 2 ? '#fff3a0' : '#7afcff'; g.fillRect(x - 1, y - e.h - 4, 2, 2); g.fillRect(x + 3, y - e.h / 2, 2, 2); }
    if (e.confuse > 0) { g.fillStyle = '#ffd24a'; g.fillRect(x - 1, y - e.h - 8, 2, 4); g.fillRect(x - 1, y - e.h - 3, 2, 1); }
  }
}
