// ===== 玩家 / 武器 / 大招 / 装备 / 手雷 / 掉落 / 区域 =====
const WEAPONS = {
  lip: { name: '萝卜丁口红', desc: '射速快 · 伤害低 · 无限弹药', dmg: 7, rate: 0.105, spd: 540, spread: 0.04, ammo: 0, ult: { name: '口红激光', cd: 6, desc: '穿透激光，每次消耗 1 金币' } },
  noodle: { name: '泡面桶', desc: '滚烫油汤 · 伤害中等 · 附带灼烧', dmg: 17, rate: 0.3, spd: 400, spread: 0.03, ammo: 120, ult: { name: '油汤泼洒', cd: 16, desc: '大范围泼洒，减速 + 灼烧' } },
  evo: { name: '三菱 EVO 钥匙', desc: '射速极快 · 伤害低', dmg: 5, rate: 0.05, spd: 620, spread: 0.09, ammo: 320, ult: { name: 'EVO 冲锋', cd: 13, desc: '召唤 EVO 冲锋，高伤 + 击退' } }
};
const EQUIPS = {
  couple: { name: '情侣衫', desc: '每 20 秒召唤一个十元爱心（黑洞），吸怪并持续伤害' },
  nike: { name: '涂鸦耐克', desc: '移速与跳跃提升，空中再按跳跃 = 下落攻击' },
  muscle: { name: '肌肉套装', desc: '每 30 秒获得 10 秒 30% 伤害减免' }
};
const GRENS = {
  choc: { name: '咬过的巧克力', desc: '中等范围 · 中等伤害 · 减速', r: 58, dmg: 60 },
  board: { name: '坏掉的主板', desc: '大范围麻痹 · 电击持续伤害', r: 100, dmg: 22 },
  dumb: { name: '健身房哑铃', desc: '中等范围 · 高伤害', r: 55, dmg: 150 }
};
const IN = { left: false, right: false, up: false, down: false, jumpHeld: false, fire: false, mouseFire: false, mouseX: 0, mouseY: 0, aimMode: 'keys', jp: false, gp: false, up_: false, sp: false, dp: false, dashp: false };

// ---- 手感参数：想调跳跃 / 闪避 / 回血的手感，只改这里 ----
const TUNE = {
  jumpV: 455,        // 起跳速度。重力 900 → 最高约 115px（够得着最高的那层平台）
  jumpV_nike: 495,   // 涂鸦耐克：约 136px
  jumpCutV: 230,     // 轻点跳跃键时的最小上升速度（约 29px 的小跳，按住才是大跳）
  dashSpd: 430,      // 闪避冲刺速度
  dashT: 0.2,        // 冲刺时长（约 86px）
  dashIframe: 0.22,  // 冲刺无敌时长
  dashGap: 0.08,     // 收招间隔：没有冷却，只有这 0.08 秒不能再次起手
  medHeal: 0.4,      // 一个回血包回复生命上限的 40%
  medRefill: 30      // 每 30 秒自动补回 1 个回血包
};

function newPlayer() {
  return {
    x: 60, y: GROUND, vx: 0, vy: 0, w: 10, h: 22, dir: 1, face: 1, onGround: true, plat: null, coyote: 0, airT: 0, jumpCut: false, dropT: 0,
    hp: 150, maxhp: 150, coins: 0, weapons: ['lip', 'noodle'], wcur: 0, owned: { lip: true, noodle: true, evo: false }, wlvl: { lip: 1, noodle: 1, evo: 1 },
    ammo: { noodle: 120, evo: 320 }, ammoMax: { noodle: 120, evo: 320 },
    equip: { couple: false, nike: false, muscle: false }, eqLvl: { couple: 1, nike: 1, muscle: 1 },
    gren: 'choc', grenCount: 3, grenMax: 3, grenOwned: { choc: true, board: false, dumb: false },
    meds: 3, medMax: 3, medT: 0,
    cds: { ult: 0, gren: 0, couple: 6, muscle: 10, muscleOn: 0 },
    inv: 0, fireT: 0, recoil: 0, aimA: 0, dive: false, root: 0, slow: 0, rev: 0, burn: 0, burnT: 0, burnDps: 0, dead: false, deadT: 0,
    dashT: 0, dashDir: 1, dashGap: 0, dodgeFx: false, trailT: 0, trail: [],
    up: { speed: 1, magnet: 60, hpLv: 0, spdLv: 0, grenLv: 0, magLv: 0 }, stepT: 0
  };
}
const wmul = (p, id) => 1 + 0.25 * (p.wlvl[id] - 1);

function hurtPlayer(dmg, srcX, kb = 120, o = {}) {
  const p = G.p;
  if (p.dead) return false;
  if (p.dashT > 0 && !o.dot) { // 闪避中：无敌
    if (!p.dodgeFx) { p.dodgeFx = true; FX.text(p.x, p.y - 32, '闪避！', '#7afcff', 9, 0.6); }
    return false;
  }
  if (p.inv > 0) return false;
  if (!o.dot) { if (p.cds.muscleOn > 0) dmg *= 0.7; }
  dmg = Math.max(1, Math.round(dmg));
  p.hp -= dmg; if (!o.dot) p.inv = 0.75;
  if (kb) { p.vx = (p.x >= srcX ? 1 : -1) * kb; p.vy = Math.min(p.vy, -130); p.dive = false; }
  if (o.slow) p.slow = o.slow;
  if (o.root) p.root = o.root;
  if (o.rev) { p.rev = o.rev; FX.text(p.x, p.y - 36, '被洗脑了！', '#c86bff', 9, 1.3); }
  if (o.burn) { p.burn = 3; p.burnDps = o.burn; }
  FX.shake(o.dot ? 1 : 5); FX.flash(o.dot ? 0.05 : 0.2, '#ff1030');
  FX.blood(p.x, p.y - 12, p.x >= srcX ? 1 : -1, o.dot ? 2 : 8, 140);
  FX.text(p.x, p.y - 28, '-' + dmg, '#ff3b5c', 9, 0.7);
  AU.play(o.dot ? 'hit' : 'hurt'); G.combo = 0;
  if (p.hp <= 0) killPlayer();
  return true;
}
function killPlayer() {
  const p = G.p; p.hp = 0; p.dead = true; p.deadT = 0; p.vy = -300; p.vx = -p.face * 120; p.dashT = 0;
  FX.blood(p.x, p.y - 12, -p.face, 40, 260); FX.gib(p.x, p.y - 12, 8, -p.face); FX.shake(10); FX.slow(1.2); FX.flash(0.5, '#ff1030');
  AU.play('lose'); AU.music(null); G.stats.deaths++;
}
// ---------- 回血包：常驻 3 个，点图标 / R 键 / 触屏按钮使用 ----------
function useMed() {
  const p = G.p;
  if (!p || p.dead || G.state !== 'play') return;
  if (p.meds <= 0) { FX.text(p.x, p.y - 30, '回血包用完了', '#ff6b7f', 8, 0.8); AU.play('deny'); return; }
  if (p.hp >= p.maxhp) { FX.text(p.x, p.y - 30, '满血，别浪费', '#ffd24a', 8, 0.8); AU.play('deny'); return; }
  p.meds--;
  const heal = Math.min(p.maxhp - p.hp, Math.round(p.maxhp * TUNE.medHeal));
  p.hp += heal;
  FX.text(p.x, p.y - 32, '+' + heal, '#5bff6a', 10, 0.9); FX.ring(p.x, p.y - 12, 4, 26, 0.3, '#5bff6a', 2); AU.play('heal');
  for (let i = 0; i < 10; i++) FX.px(p.x + rnd(-7, 7), p.y - rnd(0, 22), 0, -70, 0.4, '#5bff6a', 2);
}

function fireWeapon(p) {
  const id = p.weapons[p.wcur], w = WEAPONS[id], m = wmul(p, id);
  if (w.ammo) {
    if (p.ammo[id] <= 0) {
      FX.text(p.x, p.y - 30, '没子弹了！', '#ff6b7f', 8, 0.8); AU.play('deny'); p.fireT = 0.35;
      const other = p.weapons[1 - p.wcur];
      if (other && (!WEAPONS[other].ammo || p.ammo[other] > 0)) p.wcur = 1 - p.wcur;
      return;
    }
    p.ammo[id]--;
  }
  p.fireT = w.rate; p.recoil = 3;
  const a = p.aimA + rnd(-w.spread, w.spread), cs = Math.cos(a), sn = Math.sin(a);
  const ox = p.x + cs * 11, oy = p.y - 13 + sn * 11;
  G.bullets.push({ t: id, x: ox, y: oy, vx: cs * w.spd, vy: sn * w.spd, dmg: w.dmg * m, life: id === 'noodle' ? 1.1 : 0.8, r: id === 'noodle' ? 4 : 3 });
  FX.px(ox, oy, cs * 30, sn * 30, 0.06, '#fff3a0', 3);
  if (id === 'lip') FX.shell(p.x, p.y - 14, p.face);
  if (id === 'noodle') { FX.px(ox, oy, -cs * 20, -sn * 20 - 20, 0.2, '#ffb02e', 2); }
  AU.play(id);
}
function doUlt(p) {
  const id = p.weapons[p.wcur], w = WEAPONS[id], m = wmul(p, id), a = p.aimA, cs = Math.cos(a), sn = Math.sin(a);
  const x1 = p.x + cs * 10, y1 = p.y - 13 + sn * 10;
  if (id === 'lip') {
    if (p.coins < 1) { FX.text(p.x, p.y - 32, '没钱买口红了！', '#ff7aa8', 8, 1.1); AU.play('deny'); p.cds.ult = 0.3; return; }
    p.coins--; p.cds.ult = w.ult.cd;
    const len = 470, x2 = x1 + cs * len, y2 = y1 + sn * len;
    FX.beam(x1, y1, x2, y2, 12, '#ff3d7f', 0.38); FX.flash(0.25, '#ff7aa8'); FX.shake(6); FX.stop(0.05); AU.play('laser');
    for (const e of G.enemies) {
      if (e.dead) continue;
      if (segDist(e.x, e.y - e.h / 2, x1, y1, x2, y2) < e.w / 2 + 9) dmgEnemy(e, 48 * m, cs >= 0 ? 1 : -1, { kb: 120, blood: 6, c: '#ff7aa8' });
    }
    for (let i = 0; i < 24; i++) { const t = rnd(len); FX.px(x1 + cs * t, y1 + sn * t, rnd(-40, 40), rnd(-40, 40), 0.4, '#ff7aa8', 2); }
    FX.text(p.x, p.y - 36, '口红激光！-1 金币', '#ff7aa8', 8, 1.1);
  } else if (id === 'noodle') {
    p.cds.ult = w.ult.cd; AU.play('splash'); FX.shake(4);
    FX.text(p.x, p.y - 36, '油汤泼洒！', '#ffb02e', 9, 1.1);
    for (let i = 0; i < 28; i++) {
      const aa = a + rnd(-0.75, 0.3) * (cs >= 0 ? 1 : -1), sp = rnd(140, 340);
      G.projs.push({ t: 'soup', x: x1, y: y1, vx: Math.cos(aa) * sp, vy: Math.sin(aa) * sp - 60, rot: 0, life: 2.5, dmg: 9 * m, dps: 16 * m, b: 0 });
    }
  } else {
    p.cds.ult = w.ult.cd; AU.play('engine'); FX.shake(5);
    UI.banner('逮虾户！', 'EVO 冲锋');
    G.cars.push({ x: p.x - p.face * 24, y: GROUND, dir: p.face, v: 540, t: 1.25, dmg: 170 * m, hit: new Set(), anim: 0 });
  }
}
function throwGren(p) {
  p.grenCount--; p.cds.gren = 0.45;
  const a = IN.aimMode === 'keys' ? (p.face > 0 ? -0.55 : Math.PI + 0.55) : clamp(p.aimA, -1.2, 0.3);
  G.projs.push({ t: 'gren', kind: p.gren, x: p.x, y: p.y - 16, vx: Math.cos(a) * 310 + p.vx * 0.3, vy: Math.sin(a) * 310 - 50, rot: 0, life: 2.4, b: 0 });
  AU.play('whip');
}
function explodeGren(kind, x, y) {
  const g = GRENS[kind];
  FX.explode(x, y, g.r, kind === 'board' ? '#fff3a0' : kind === 'dumb' ? '#c9d2e0' : '#c98a52', g.r > 80); AU.play(g.r > 80 ? 'explode' : 'boom'); FX.shake(g.r > 80 ? 8 : 6); FX.stop(0.05);
  if (kind === 'board') { AU.play('zap'); FX.ring(x, y, 4, g.r, 0.35, '#7afcff', 2); }
  if (kind === 'dumb') FX.text(x, y - 30, '游泳健身了解一下', '#c9d2e0', 8, 1);
  if (kind === 'choc') FX.text(x, y - 30, '谁咬的？', '#c98a52', 8, 1);
  for (const e of G.enemies) {
    if (e.dead) continue;
    if (dist(e.x, e.y - e.h / 2, x, y) < g.r + e.w / 2) {
      dmgEnemy(e, g.dmg, e.x >= x ? 1 : -1, { kb: 220, gib: 5, blood: 5 });
      if (kind === 'choc') e.slow = 4;
      if (kind === 'board') { e.para = 3; e.shock = 5; e.shockDps = 10; }
    }
  }
}

function updatePlayer(dt) {
  const p = G.p;
  if (p.dead) {
    p.deadT += dt; p.vy += 900 * dt; p.x += p.vx * dt; p.vx *= Math.exp(-dt * 4); p.y += p.vy * dt;
    if (p.y >= GROUND) { p.y = GROUND; p.vy = 0; }
    return;
  }
  for (const k in p.cds) if (p.cds[k] > 0) p.cds[k] -= dt;
  if (p.inv > 0) p.inv -= dt;
  if (p.fireT > 0) p.fireT -= dt;
  if (p.recoil > 0) p.recoil = Math.max(0, p.recoil - dt * 22);
  if (p.root > 0) p.root -= dt;
  if (p.slow > 0) p.slow -= dt;
  if (p.rev > 0) p.rev -= dt;
  if (p.dropT > 0) p.dropT -= dt;
  if (p.burn > 0) { p.burn -= dt; p.burnT -= dt; if (p.burnT <= 0) { p.burnT = 0.5; hurtPlayer(p.burnDps * 0.5, p.x, 0, { dot: true }); if (p.dead) return; } }

  // ---- 移动 ----
  let mv = (IN.right ? 1 : 0) - (IN.left ? 1 : 0);
  if (p.rev > 0) mv = -mv;
  if (p.root > 0) mv = 0;
  const maxSp = 120 * p.up.speed * (p.equip.nike ? 1.2 : 1) * (p.slow > 0 ? 0.5 : 1);
  // 闪避：冲刺期间无敌，无冷却（只有极短的收招间隔）；能挣脱束缚和减速
  if (p.dashGap > 0) p.dashGap -= dt;
  if (p.dashT > 0) {
    p.dashT -= dt; p.vx = p.dashDir * TUNE.dashSpd; p.vy = 0; p.dir = p.dashDir;
    p.trailT -= dt;
    if (p.trailT <= 0) { p.trailT = 0.026; p.trail.push({ x: p.x, y: p.y, face: p.dashDir, life: 0.22, max: 0.22 }); }
    if (p.dashT <= 0) { p.dashT = 0; p.vx = p.dashDir * maxSp; p.dashGap = TUNE.dashGap; }
  } else if (IN.dashp && p.dashGap <= 0) {
    p.dashDir = mv || p.face; p.dashT = TUNE.dashT; p.dashGap = 0; p.dive = false; p.root = 0; p.slow = 0;
    p.inv = Math.max(p.inv, TUNE.dashIframe); p.dodgeFx = false; p.trailT = 0;
    p.vx = p.dashDir * TUNE.dashSpd; p.vy = 0;
    FX.smoke(p.x, p.y - 3, 4, '#7afcff', 6); AU.play('dash');
  }
  else if (p.dive) { p.vx = p.dir * 40; p.vy = 540; }
  else if (mv) { p.vx += (mv * maxSp - p.vx) * Math.min(1, dt * 16); p.dir = mv; }
  else p.vx *= Math.exp(-dt * 13);
  for (let i = p.trail.length - 1; i >= 0; i--) { const t = p.trail[i]; t.life -= dt; if (t.life <= 0) p.trail.splice(i, 1); }

  // ---- 跳跃 / 下落攻击 ----
  if (p.onGround) { p.coyote = 0.1; p.airT = 0; } else { p.coyote -= dt; p.airT += dt; }
  if (IN.jp && p.coyote > 0 && p.root <= 0 && !p.dive) {
    p.vy = -(p.equip.nike ? TUNE.jumpV_nike : TUNE.jumpV); p.coyote = 0; p.onGround = false; p.jumpCut = true; p.dashT = 0; AU.play('jump');
    FX.smoke(p.x, p.y - 1, 2, '#8a84a8', 4);
  } else if ((IN.dp || (IN.jp && p.airT > 0.16)) && p.equip.nike && !p.dive && !p.onGround) {
    p.dive = true; p.dashT = 0; FX.text(p.x, p.y - 30, '下砸！', '#ff7a6a', 8, 0.6); AU.play('fan');
  }
  if (p.jumpCut && !IN.jumpHeld && p.vy < -TUNE.jumpCutV) { p.vy = -TUNE.jumpCutV; p.jumpCut = false; }
  if (IN.down && p.onGround && p.plat && p.root <= 0) { p.dropT = 0.28; p.onGround = false; p.y += 2; }

  // ---- 物理 ----
  const prevY = p.y;
  if (!p.dive && p.dashT <= 0) p.vy += 900 * dt;
  if (p.vy > 620) p.vy = 620;
  p.x += p.vx * dt; p.y += p.vy * dt;
  const lv = G.lv, minX = lv.lock ? lv.arenaX + 6 : 6, maxX = lv.lock ? lv.len - 6 : lv.len - 6;
  if (G.barrierX != null && p.x > G.barrierX) { p.x = G.barrierX; if (p.vx > 0) p.vx = 0; }
  p.x = clamp(p.x, minX, maxX);
  p.onGround = false; p.plat = null;
  if (p.vy >= 0 && p.dropT <= 0) {
    for (const pl of lv.plats) {
      if (p.x > pl.x - 3 && p.x < pl.x + pl.w + 3 && prevY <= pl.y + 0.5 && p.y >= pl.y) { p.y = pl.y; p.vy = 0; p.onGround = true; p.plat = pl; break; }
    }
  }
  if (p.y >= GROUND) { p.y = GROUND; if (p.vy > 0) p.vy = 0; p.onGround = true; }
  if (p.dive && p.onGround) {
    p.dive = false;
    const dmg = 30 * (1 + 0.5 * (p.eqLvl.nike - 1));
    FX.ring(p.x, p.y - 2, 4, 48, 0.3, '#ff7a6a', 2); FX.shake(6); FX.smoke(p.x, p.y - 2, 8, '#8a84a8', 22); AU.play('slam'); FX.stop(0.04);
    for (const e of G.enemies) if (!e.dead && Math.abs(e.x - p.x) < 46 && Math.abs(e.y - p.y) < 50) dmgEnemy(e, dmg, e.x >= p.x ? 1 : -1, { kb: 180, gib: 4, blood: 5 });
  }
  if (p.onGround && Math.abs(p.vx) > 30) { p.stepT -= dt; if (p.stepT <= 0) { p.stepT = 0.24; AU.play('step'); } }

  // ---- 瞄准 ----
  let a = p.dir > 0 ? 0 : Math.PI;
  if (IN.aimMode === 'mouse') a = Math.atan2(IN.mouseY - (p.y - 13), IN.mouseX + G.cam - p.x);
  else if (IN.aimMode === 'auto') {
    let best = null, bd = 250;
    for (const e of G.enemies) { if (e.dead || e.hidden) continue; const d = dist(e.x, e.y - e.h / 2, p.x, p.y - 13); if (d < bd) { bd = d; best = e; } }
    if (best) a = Math.atan2(best.y - best.h / 2 - (p.y - 13), best.x - p.x);
    else if (IN.up) a = -Math.PI / 2;
  } else {
    if (IN.up && !IN.down) a = mv ? (p.dir > 0 ? -Math.PI / 4 : -Math.PI * 3 / 4) : -Math.PI / 2;
    else if (IN.down && !p.onGround) a = mv ? (p.dir > 0 ? Math.PI / 4 : Math.PI * 3 / 4) : Math.PI / 2;
  }
  p.aimA = a; p.face = Math.cos(a) >= 0 ? 1 : -1;

  // ---- 攻击 ----
  if ((IN.fire || IN.mouseFire) && p.fireT <= 0 && !p.dive && p.root <= 0) fireWeapon(p);
  if (IN.up_) { if (p.cds.ult <= 0) doUlt(p); else if (p.weapons[p.wcur] === 'lip') AU.play('deny'); }
  if (IN.gp && p.cds.gren <= 0) {
    if (p.grenCount > 0) throwGren(p); else { FX.text(p.x, p.y - 30, '没手雷了！', '#ff6b7f', 8, 0.8); AU.play('deny'); p.cds.gren = 0.4; }
  }
  if (IN.sp && p.weapons.length > 1) { p.wcur = 1 - p.wcur; AU.play('ui'); FX.text(p.x, p.y - 30, WEAPONS[p.weapons[p.wcur]].name, '#ffd24a', 8, 0.7); }

  // ---- 装备被动 ----
  if (p.meds < p.medMax) {
    p.medT += dt;
    if (p.medT >= TUNE.medRefill) { p.medT = 0; p.meds++; FX.text(p.x, p.y - 34, '回血包 +1', '#5bff6a', 8, 0.9); AU.play('pickup'); }
  } else p.medT = 0;
  if (p.equip.couple && p.cds.couple <= 0) {
    p.cds.couple = 20 * Math.pow(0.85, p.eqLvl.couple - 1);
    const hx = clamp(p.x + p.face * rnd(70, 130), minX + 20, maxX - 20);
    G.zones.push({ t: 'hole', x: hx, y: GROUND - 34, r: 105, life: 3.6, tick: 0, dps: 8 });
    FX.text(hx, GROUND - 70, '十元爱心，献爱心！', '#ff7aa8', 8, 1.2); AU.play('pickup');
  }
  if (p.equip.muscle && p.cds.muscle <= 0) {
    p.cds.muscle = 30 * Math.pow(0.85, p.eqLvl.muscle - 1); p.cds.muscleOn = 10;
    FX.text(p.x, p.y - 34, '充气肌肉，膨胀！', '#7afcff', 8, 1.1); FX.ring(p.x, p.y - 12, 4, 30, 0.3, '#7afcff'); AU.play('heal');
  }
  if (p.cds.muscleOn > 0 && chance(dt * 12)) FX.px(p.x + rnd(-7, 7), p.y - rnd(0, 24), 0, -50, 0.35, '#7afcff', 2);
  if (p.burn > 0 && chance(dt * 14)) FX.fire(p.x, p.y - 10, 1);
}

// ---------- 玩家子弹 ----------
function updateBullets(dt) {
  const cam = G.cam;
  for (let i = G.bullets.length - 1; i >= 0; i--) {
    const b = G.bullets[i]; b.life -= dt;
    if (b.t === 'noodle') { b.vy += 240 * dt; if (chance(dt * 30)) FX.px(b.x, b.y, 0, 0, 0.15, '#ffb02e', 2); }
    b.x += b.vx * dt; b.y += b.vy * dt;
    let gone = b.life <= 0 || b.x < cam - 20 || b.x > cam + W + 20 || b.y < -20 || b.y > GROUND + 4;
    if (!gone) {
      for (const e of G.enemies) {
        if (e.dead || e.hidden) continue;
        if (Math.abs(b.x - e.x) < e.w / 2 + b.r && b.y > e.y - e.h - b.r && b.y < e.y + b.r) {
          const dir = b.vx >= 0 ? 1 : -1;
          if (b.t === 'noodle') { e.burn = 3; e.burnDps = 7; FX.spark(b.x, b.y, '#ffb02e', 5, 110); }
          dmgEnemy(e, b.dmg, dir, { kb: b.t === 'noodle' ? 90 : 35, blood: b.t === 'noodle' ? 5 : 3 });
          gone = true; break;
        }
      }
    }
    if (!gone) for (const c of G.objs) {
      if (c.dead || c.t !== 'crate') continue;
      if (Math.abs(b.x - c.x) < 10 && b.y > c.y - 18 && b.y < c.y) { c.hp -= b.dmg; c.flash = 0.08; FX.spark(b.x, b.y, '#ffd24a', 3, 80); if (c.hp <= 0) { c.dead = true; FX.explode(c.x, c.y - 8, 26, '#ffd24a'); AU.play('boom'); for (let k = 0; k < 8; k++) G.pickups.push(mkPickup('coin', c.x, c.y - 8, 2)); G.pickups.push(mkPickup('ammo', c.x, c.y - 8)); FX.text(c.x, c.y - 30, '截胡成功！', '#ffd24a', 9, 1); } gone = true; break; }
    }
    if (gone) { if (b.y > GROUND) FX.spark(b.x, GROUND - 1, '#ffb02e', 2, 40); G.bullets.splice(i, 1); }
  }
}
function drawBullets(g, cam) {
  for (const b of G.bullets) {
    const x = Math.round(b.x - cam), y = Math.round(b.y);
    if (b.t === 'lip') {
      g.save(); g.translate(x, y); g.rotate(Math.atan2(b.vy, b.vx));
      g.fillStyle = '#ff3d7f'; g.fillRect(-4, -1, 6, 3); g.fillStyle = '#ffd24a'; g.fillRect(-6, -1, 2, 3); g.fillStyle = '#fff'; g.fillRect(1, -1, 2, 1);
      g.restore();
    } else if (b.t === 'noodle') {
      g.fillStyle = '#e8443a'; g.fillRect(x - 4, y - 3, 8, 7); g.fillStyle = '#ffb02e'; g.fillRect(x - 3, y - 2, 6, 5); g.fillStyle = '#fff3a0'; g.fillRect(x - 1, y - 1, 2, 2);
    } else {
      g.save(); g.translate(x, y); g.rotate(Math.atan2(b.vy, b.vx)); g.drawImage(SPR.car, -5, -3); g.restore();
    }
  }
}

// ---------- 掉落 ----------
function updatePickups(dt) {
  const p = G.p;
  for (let i = G.pickups.length - 1; i >= 0; i--) {
    const k = G.pickups[i]; k.life -= dt; k.t0 += dt;
    const d = dist(k.x, k.y - 4, p.x, p.y - 11);
    if (!p.dead && d < p.up.magnet && k.t0 > 0.35) { const s = 260 * dt / Math.max(d, 4); k.x += (p.x - k.x) * s; k.y += (p.y - 11 - k.y) * s; k.rest = false; }
    else if (!k.rest) {
      k.vy += 700 * dt; k.x += k.vx * dt; k.y += k.vy * dt;
      if (k.y >= GROUND) { k.y = GROUND; if (Math.abs(k.vy) > 90) { k.vy *= -0.4; k.vx *= 0.6; } else { k.rest = true; k.vy = 0; k.vx = 0; } }
    }
    if (!p.dead && d < 11) {
      if (k.t === 'coin') { p.coins += k.v; G.stats.coins += k.v; if ((G.t * 12 | 0) % 2 === 0) AU.play('coin'); }
      else if (k.t === 'ammo') { for (const id in p.ammo) if (p.owned[id]) p.ammo[id] = Math.min(p.ammoMax[id], p.ammo[id] + Math.round(p.ammoMax[id] * 0.35)); FX.text(p.x, p.y - 30, '弹药 +', '#7afcff', 8, 0.8); AU.play('pickup'); }
      else { p.hp = Math.min(p.maxhp, p.hp + 25); FX.text(p.x, p.y - 30, '+25', '#5bff6a', 9, 0.8); AU.play('heal'); }
      G.pickups.splice(i, 1); continue;
    }
    if (k.life <= 0) G.pickups.splice(i, 1);
  }
}
function drawPickups(g, cam) {
  for (const k of G.pickups) {
    if (k.life < 2.5 && (G.t * 12 | 0) % 2) continue;
    const spr = k.t === 'coin' ? SPR.coin : k.t === 'ammo' ? SPR.ammo : SPR.medkit;
    const bob = k.rest ? Math.round(Math.sin(k.t0 * 6) * 1.5) : 0;
    drawSpr(g, spr, Math.round(k.x - cam), Math.round(k.y) - 1 + bob);
  }
}

// ---------- 区域（预警 / 油汤 / 黑洞 / 触手） ----------
function updateZones(dt) {
  for (let i = G.zones.length - 1; i >= 0; i--) {
    const z = G.zones[i];
    if (z.t === 'tele') { z.delay -= dt; if (z.delay <= 0) { z.fire(z); G.zones.splice(i, 1); } }
    else if (z.t === 'puddle') {
      z.life -= dt;
      for (const e of G.enemies) {
        if (e.dead || e.y < GROUND - 34 || Math.abs(e.x - (z.x + z.w / 2)) > z.w / 2 + 6) continue;
        e.slow = 0.6; if (e.burn <= 0) { e.burn = 0.7; e.burnDps = z.dps; }
      }
      if (chance(dt * 20)) FX.fire(z.x + rnd(0, z.w), GROUND - 2, 1);
      if (z.life <= 0) G.zones.splice(i, 1);
    } else if (z.t === 'hole') {
      z.life -= dt; z.tick -= dt; const tick = z.tick <= 0; if (tick) z.tick = 0.5;
      for (const e of G.enemies) {
        if (e.dead) continue;
        const dx = z.x - e.x, dy = z.y - (e.y - e.h / 2), d = Math.hypot(dx, dy);
        if (d > z.r) continue;
        if (!e.boss && !e.elite) { const s = (e.fly ? 120 : 95) * dt / Math.max(d, 6); e.x += dx * s; if (e.fly) e.y += dy * s; }
        if (tick) dmgEnemy(e, z.dps * 0.5, 0, { quiet: true, blood: 1, c: '#ff7aa8' });
      }
      if (chance(dt * 40)) { const a = rnd(Math.PI * 2), r = rnd(40, z.r); FX.px(z.x + Math.cos(a) * r, z.y + Math.sin(a) * r, -Math.cos(a) * r * 2.4, -Math.sin(a) * r * 2.4, 0.35, '#ff7aa8', 2); }
      if (z.life <= 0) { FX.ring(z.x, z.y, z.r * 0.5, 2, 0.25, '#ff7aa8', 2); G.zones.splice(i, 1); }
    } else if (z.t === 'pillar') { z.life -= dt; if (z.life <= 0) G.zones.splice(i, 1); }
  }
}
function drawZones(g, cam) {
  for (const z of G.zones) {
    const x = Math.round(z.x - cam), y = Math.round(z.y);
    if (z.t === 'tele') {
      const bl = (G.t * 18 | 0) % 2;
      g.globalAlpha = bl ? 0.42 : 0.2; g.fillStyle = z.col; g.fillRect(x, y, z.w, z.h); g.globalAlpha = 1;
      g.fillStyle = z.col; g.fillRect(x, y, z.w, 1); g.fillRect(x, y + z.h - 1, z.w, 1); g.fillRect(x, y, 1, z.h); g.fillRect(x + z.w - 1, y, 1, z.h);
      if (z.h > 30) { g.fillStyle = '#fff'; for (let k = 0; k < z.h; k += 10) g.fillRect(x + (z.w >> 1) - 1, y + k + ((G.t * 60 | 0) % 10), 2, 3); }
    } else if (z.t === 'puddle') {
      g.fillStyle = '#c9461a'; g.fillRect(x, GROUND - 1, z.w, 4); g.fillStyle = '#ffb02e'; g.fillRect(x + 1, GROUND - 2, z.w - 2, 2);
      g.fillStyle = '#fff3a0'; for (let k = 2; k < z.w - 2; k += 7) g.fillRect(x + k, GROUND - 3 + ((G.t * 10 + k | 0) % 2), 2, 1);
    } else if (z.t === 'hole') {
      const cx = Math.round(z.x - cam), k = Math.min(1, z.life / 0.4) * Math.min(1, (3.6 - z.life) / 0.3);
      disc(g, cx, z.y, Math.round(20 * k), '#2a0018'); disc(g, cx, z.y, Math.round(14 * k), '#0a0008');
      ringPx(cx, z.y, Math.round(26 * k), '#ff2d6f', 2); ringPx(cx, z.y, Math.round(34 * k), '#ff7aa8', 1);
      g.save(); g.translate(cx, z.y); g.rotate(G.t * 5); g.drawImage(SPR.heart10, -6, -5); g.restore();
    } else if (z.t === 'pillar') {
      g.fillStyle = z.col; g.fillRect(x + 2, y, z.w - 4, z.h);
      g.fillStyle = '#8a2050'; for (let k = 0; k < z.h; k += 8) g.fillRect(x + 5, y + k, z.w - 10, 3);
      g.fillStyle = '#ff2d6f'; g.fillRect(x + (z.w >> 1) - 1, y, 2, z.h);
    }
  }
}

// ---------- 投掷物 / EVO / 空投箱 ----------
function updateProjs(dt) {
  for (let i = G.projs.length - 1; i >= 0; i--) {
    const q = G.projs[i]; q.life -= dt; q.vy += 700 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.rot += dt * 12;
    let boom = q.life <= 0, land = q.y >= GROUND - 2;
    if (!boom && !land && q.t === 'gren') for (const e of G.enemies) { if (!e.dead && !e.hidden && Math.abs(q.x - e.x) < e.w / 2 + 4 && q.y > e.y - e.h && q.y < e.y) { boom = true; break; } }
    if (!boom && !land && q.t === 'soup') for (const e of G.enemies) { if (!e.dead && !e.hidden && Math.abs(q.x - e.x) < e.w / 2 + 4 && q.y > e.y - e.h && q.y < e.y) { dmgEnemy(e, q.dmg, q.vx >= 0 ? 1 : -1, { kb: 30, c: '#ffb02e' }); e.burn = 2; e.burnDps = q.dps; boom = true; break; } }
    if (land) {
      q.y = GROUND - 2;
      if (q.t === 'gren' && q.b < 1) { q.b++; q.vy *= -0.42; q.vx *= 0.6; continue; }
      boom = true;
    }
    if (boom) {
      if (q.t === 'gren') explodeGren(q.kind, q.x, q.y);
      else {
        G.zones.push({ t: 'puddle', x: q.x - 11, w: 22, life: 4.2, dps: q.dps });
        FX.spark(q.x, GROUND - 2, '#ffb02e', 3, 60);
      }
      G.projs.splice(i, 1);
    }
  }
}
function drawProjs(g, cam) {
  for (const q of G.projs) {
    const x = Math.round(q.x - cam), y = Math.round(q.y);
    if (q.t === 'soup') { g.fillStyle = '#e8443a'; g.fillRect(x - 3, y - 3, 6, 6); g.fillStyle = '#ffb02e'; g.fillRect(x - 2, y - 2, 4, 4); }
    else { g.save(); g.translate(x, y); g.rotate(q.rot); g.fillStyle = '#140c1c'; g.fillRect(-3, -3, 6, 6); g.fillStyle = q.kind === 'choc' ? '#7a4a2a' : q.kind === 'board' ? '#1f8f4a' : '#888'; g.fillRect(-2, -2, 4, 4); g.restore(); }
  }
}
function updateCars(dt) {
  for (let i = G.cars.length - 1; i >= 0; i--) {
    const c = G.cars[i]; c.t -= dt; c.anim += dt; c.x += c.dir * c.v * dt;
    if (chance(dt * 60)) FX.smoke(c.x - c.dir * 20, GROUND - 2, 1, '#9aa4b5', 6);
    for (const e of G.enemies) {
      if (e.dead || c.hit.has(e)) continue;
      if (Math.abs(e.x - c.x) < 30 && e.y > GROUND - 44) { c.hit.add(e); dmgEnemy(e, c.dmg, c.dir, { kb: 320, gib: 8, blood: 10, explode: true }); }
    }
    if (c.t <= 0 || c.x < G.lv.arenaX - 80 || c.x > G.lv.len + 80) {
      FX.explode(c.x, GROUND - 10, 40, '#ffb02e', true); AU.play('explode'); G.cars.splice(i, 1);
    }
  }
}
function updateObjs(dt) {
  for (let i = G.objs.length - 1; i >= 0; i--) {
    const c = G.objs[i]; if (c.flash > 0) c.flash -= dt;
    if (!c.landed) { c.y += c.vy * dt; if (c.y >= GROUND) { c.y = GROUND; c.landed = true; FX.shake(3); FX.smoke(c.x, GROUND - 2, 6, '#8a7a52', 12); AU.play('slam'); } }
    if (c.dead) G.objs.splice(i, 1);
  }
}
function drawObjs(g, cam) {
  for (const c of G.objs) {
    const x = Math.round(c.x - cam), y = Math.round(c.y);
    if (!c.landed) { g.fillStyle = '#e8443a'; g.fillRect(x - 14, y - 40, 28, 10); g.fillStyle = '#f6f3ea'; g.fillRect(x - 10, y - 42, 20, 3); g.fillStyle = '#8a84a8'; g.fillRect(x - 10, y - 30, 1, 12); g.fillRect(x + 9, y - 30, 1, 12); }
    g.fillStyle = '#0b0712'; g.fillRect(x - 10, y - 19, 20, 19); g.fillStyle = c.flash > 0 ? '#fff' : '#5a6a42'; g.fillRect(x - 9, y - 18, 18, 17);
    g.fillStyle = '#ffd24a'; g.fillRect(x - 9, y - 12, 18, 3); g.fillStyle = '#e8443a'; g.fillRect(x - 2, y - 17, 4, 3);
  }
}

// ---------- 绘制玩家 ----------
function drawPlayer(g, cam) {
  const p = G.p, x = Math.round(p.x - cam), y = Math.round(p.y);
  for (const t of p.trail) drawSpr(g, SPR.hero_stand, Math.round(t.x - cam), Math.round(t.y), { flip: t.face < 0, flash: true, alpha: 0.5 * (t.life / t.max) });
  if (p.inv > 0 && !p.dead && p.dashT <= 0 && (G.t * 22 | 0) % 2 === 0) return;
  let spr = SPR.hero_stand;
  if (p.dead) { drawSpr(g, SPR.hero_jump, x, y - 4, { rot: Math.PI / 2 * p.face, flash: p.deadT < 0.15 }); return; }
  if (!p.onGround || p.dive) spr = SPR.hero_jump;
  else if (Math.abs(p.vx) > 20) spr = (Math.floor(G.t * 12) % 2) ? SPR.hero_a : SPR.hero_b;
  if (p.y > GROUND - 60) { g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(x - 6, GROUND, 12, 2); }
  if (p.dashT > 0) ringPx(x, y - 12, 13 + Math.sin(G.t * 30) * 2, '#7afcff', 1);
  if (p.cds.muscleOn > 0) ringPx(x, y - 12, 14 + Math.sin(G.t * 12) * 1.5, '#7afcff', 1);
  if (p.rev > 0) ringPx(x, y - 30, 4, '#c86bff', 1);
  if (p.root > 0) { g.fillStyle = '#8a3ad0'; g.fillRect(x - 7, y - 8, 14, 2); g.fillRect(x - 6, y - 4, 12, 2); }
  const lean = p.dive ? Math.PI / 2 * p.face : 0;
  drawSpr(g, spr, x, y, { flip: p.face < 0, rot: lean, flash: p.inv > 0.6 });
  if (!p.dive) drawHeld(g, p, x, y);
}
function drawHeld(g, p, x, y) {
  const id = p.weapons[p.wcur], face = p.face;
  g.save(); g.translate(x + face * 2 - face * p.recoil * 0.5, y - 13); g.rotate(p.aimA); if (face < 0) g.scale(1, -1);
  const F = (a, b, c, d, col) => { g.fillStyle = col; g.fillRect(a, b, c, d); };
  if (id === 'lip') { F(0, -1, 2, 3, '#241628'); F(2, -1, 4, 3, '#ffd24a'); F(6, -1, 5, 3, '#ff3d7f'); F(8, -1, 2, 1, '#ff9fc0'); }
  else if (id === 'noodle') { F(0, -3, 7, 6, '#e8443a'); F(0, -3, 7, 2, '#ffd24a'); F(6, -2, 3, 4, '#fff3d6'); }
  else { F(-3, -2, 3, 4, '#c9d2e0'); F(0, -1, 9, 2, '#9aa4b5'); F(8, -2, 3, 4, '#ffd24a'); }
  g.restore();
}

// ---------- 商店 ----------
function shopItems() {
  const p = G.p, it = [];
  it.push({ cat: '补给', icon: 'med', name: '血包', desc: '回满生命值', price: 30, can: p.hp < p.maxhp, buy() { p.hp = p.maxhp; } });
  it.push({ cat: '补给', icon: 'ammo', name: '弹药箱', desc: '所有武器弹药补满', price: 20, can: true, buy() { for (const id in p.ammo) p.ammo[id] = p.ammoMax[id]; } });
  it.push({ cat: '补给', icon: p.gren, name: '手雷补给', desc: '手雷补满', price: 15, can: p.grenCount < p.grenMax, buy() { p.grenCount = p.grenMax; } });
  for (const id of ['lip', 'noodle', 'evo']) {
    const w = WEAPONS[id], lv = p.wlvl[id];
    if (!p.owned[id]) it.push({ cat: '武器', icon: id, name: w.name, desc: w.desc + '｜大招：' + w.ult.name + '（' + w.ult.desc + '）', price: 120, can: true, buy() { p.owned[id] = true; if (p.weapons.length < 2) p.weapons.push(id); else p.weapons[p.wcur] = id; p.ammo[id] = p.ammoMax[id]; } });
    else if (lv < 5) it.push({ cat: '武器', icon: id, name: w.name + ' 升级', desc: '伤害 +25% · 弹药上限 +20%', price: [0, 60, 100, 150, 220][lv], lv: 'Lv.' + lv, can: true, buy() { p.wlvl[id]++; p.ammoMax[id] = Math.round(p.ammoMax[id] * 1.2); p.ammo[id] = p.ammoMax[id]; } });
  }
  for (const id of ['couple', 'nike', 'muscle']) {
    const e = EQUIPS[id], lv = p.eqLvl[id];
    if (!p.equip[id]) it.push({ cat: '装备', icon: id, name: e.name, desc: e.desc, price: 100, can: true, buy() { p.equip[id] = true; p.cds[id] = 1; } });
    else if (lv < 3) it.push({ cat: '装备', icon: id, name: e.name + ' 升级', desc: '技能冷却 -15%', price: [0, 80, 140][lv], lv: 'Lv.' + lv, can: true, buy() { p.eqLvl[id]++; } });
  }
  for (const id of ['choc', 'board', 'dumb']) {
    const g = GRENS[id];
    if (!p.grenOwned[id]) it.push({ cat: '手雷', icon: id, name: g.name, desc: g.desc, price: 60, can: true, buy() { p.grenOwned[id] = true; p.gren = id; p.grenCount = p.grenMax; } });
    else if (p.gren !== id) it.push({ cat: '手雷', icon: id, name: g.name, desc: g.desc + '（免费切换携带）', price: 0, can: true, buy() { p.gren = id; } });
  }
  if (p.up.hpLv < 3) it.push({ cat: '能力', icon: 'med', name: '体格强化', desc: '生命上限 +20', price: [50, 90, 140][p.up.hpLv], lv: 'Lv.' + p.up.hpLv, can: true, buy() { p.up.hpLv++; p.maxhp += 20; p.hp += 20; } });
  if (p.up.spdLv < 3) it.push({ cat: '能力', icon: 'nike', name: '食堂抢饭', desc: '移动速度 +8%', price: [40, 80, 120][p.up.spdLv], lv: 'Lv.' + p.up.spdLv, can: true, buy() { p.up.spdLv++; p.up.speed += 0.08; } });
  if (p.up.grenLv < 2) it.push({ cat: '能力', icon: 'dumb', name: '背包扩容', desc: '手雷携带上限 +1', price: [60, 120][p.up.grenLv], lv: 'Lv.' + p.up.grenLv, can: true, buy() { p.up.grenLv++; p.grenMax++; p.grenCount++; } });
  if (p.up.magLv < 2) it.push({ cat: '能力', icon: 'coin', name: '吸金磁铁', desc: '拾取范围 +50', price: [30, 60][p.up.magLv], lv: 'Lv.' + p.up.magLv, can: true, buy() { p.up.magLv++; p.up.magnet += 50; } });
  return it;
}
