// ===== 玩家 / 武器 / 大招 / 装备 / 手雷 / 掉落 / 区域 =====
const WEAPONS = {
  lip: { name: '萝卜丁口红', cls: '手枪', desc: '射速快 · 伤害低', dmg: 7, rate: 0.105, spd: 540, spread: 0.04, crit: 0.10, ult: { name: '口红激光', cd: 6, desc: '穿透激光，每次消耗 1 金币' } },
  noodle: { name: '泡面桶', cls: '特殊', desc: '滚烫油汤 · 伤害中等 · 附带灼烧（无暴击）', dmg: 17, rate: 0.3, spd: 400, spread: 0.03, crit: 0, ult: { name: '油汤泼洒', cd: 16, desc: '大范围泼洒，减速 + 灼烧' } },
  evo: { name: '三菱 EVO 钥匙', cls: '连发步枪', desc: '射速极快 · 伤害低', dmg: 4, rate: 0.055, spd: 620, spread: 0.09, crit: 0.18, ult: { name: 'EVO 冲锋', cd: 13, desc: '召唤 EVO 冲锋，高伤 + 击退' } },
  switch: { name: 'switch', cls: '激光', desc: '持续激光 · 伤害低 · 穿透', beam: true, dmg: 1.7, rate: 0.05, range: 300, spread: 0, crit: 0.05, ult: { name: '雨中独舞', cd: 22, desc: '减伤 40%，5 条激光自动索敌，持续 10 秒' } },
  bread: { name: '20 元面包', cls: '特殊', desc: '面包火箭弹 · 射速低 · 伤害高 · 范围爆炸（无暴击）', dmg: 58, rate: 0.8, spd: 330, spread: 0.02, crit: 0, boom: 42, ult: { name: '价值观迷雾', cd: 24, desc: '蓄力面包炸弹，敌人迷茫并攻击友军 15 秒' } },
  keys: { name: '机械手感键盘', cls: '霰弹枪', desc: '键帽霰弹 · 可叠加 · 后坐力位移', dmg: 4, rate: 0.17, spd: 460, spread: 0.2, pellets: 5, recoil: 70, crit: 0.28, ult: { name: '秀操作', cd: 20, desc: '减伤 60%，射速随你手速，键帽翻倍' } }
};
const WORDER = ['lip', 'noodle', 'evo', 'switch', 'bread', 'keys'];
const WPRICE = { lip: 0, noodle: 0, evo: 200, switch: 260, bread: 300, keys: 280 };
const EQUIPS = {
  couple: { name: '情侣衫', desc: '每 20 秒召唤一个十元爱心（黑洞），吸怪并持续伤害' },
  nike: { name: '涂鸦耐克', desc: '移速与跳跃提升，空中再按跳跃 = 下落攻击' },
  muscle: { name: '肌肉套装', desc: '每 30 秒获得 10 秒 30% 伤害减免' },
  pants: { name: '黄色工装裤', desc: '手雷数量大幅增加，技能冷却略微缩短' },
  monitor: { name: '陈龙显示器', desc: '暴击率与暴击伤害提升' }
};
const EORDER = ['couple', 'nike', 'muscle', 'pants', 'monitor'];
const EPRICE = { couple: 160, nike: 160, muscle: 160, pants: 180, monitor: 220 };
const GRENS = {
  choc: { name: '咬过的巧克力', desc: '中等范围 · 中等伤害 · 减速', r: 58, dmg: 60 },
  board: { name: '坏掉的主板', desc: '大范围麻痹 · 电击持续伤害', r: 100, dmg: 22 },
  dumb: { name: '健身房哑铃', desc: '中等范围 · 高伤害', r: 55, dmg: 150 }
};
const IN = { left: false, right: false, up: false, down: false, jumpHeld: false, fire: false, mouseFire: false, mouseX: 0, mouseY: 0, aimMode: 'keys', jp: false, gp: false, up_: false, sp: false, dp: false, dashp: false, tap: false };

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
  medRefill: 30,     // 每 30 秒自动补回 1 个回血包
  coinMul: 2,        // 捡一枚金币实际加多少（省资源：掉落数量不变，面额翻倍）
  evoV: 660,         // EVO 冲锋速度
  evoT: 1.55         // EVO 冲锋时长（约 1000px，能横穿整个 BOSS 场地）
};

// ---- 装备 / 武器槽位 ----
function refreshStats(p) {
  // 装备槽里只允许放"已购买"的装备：任何绕过商店塞进来的 id 都会被清掉，效果不会凭空生效
  for (let i = 0; i < p.equipSlots.length; i++) { const id = p.equipSlots[i]; if (id && !p.ownedEq[id]) p.equipSlots[i] = null; }
  for (const id in EQUIPS) p.equip[id] = p.equipSlots.indexOf(id) >= 0;
  p.grenMax = 3 + p.up.grenLv + (p.equip.pants ? 3 + p.eqLvl.pants : 0);
  p.grenCount = Math.min(p.grenCount, p.grenMax);
  return p;
}
function newPlayer() {
  const p = {
    x: 60, y: GROUND, vx: 0, vy: 0, w: 10, h: 22, dir: 1, face: 1, onGround: true, plat: null, coyote: 0, airT: 0, jumpCut: false, dropT: 0,
    hp: 150, maxhp: 150, coins: 0,
    weapons: ['lip', 'noodle'], wcur: 0, owned: { lip: true, noodle: true, evo: false, switch: false, bread: false, keys: false }, wlvl: { lip: 1, noodle: 1, evo: 1, switch: 1, bread: 1, keys: 1 },
    equipSlots: [null, null, null], equip: {}, ownedEq: { couple: false, nike: false, muscle: false, pants: false, monitor: false }, eqLvl: { couple: 1, nike: 1, muscle: 1, pants: 1, monitor: 1 },
    gren: 'choc', grenCount: 3, grenMax: 3, grenOwned: { choc: true, board: false, dumb: false },
    meds: 3, medMax: 3, medT: 0,
    cds: { ult: 0, gren: 0, couple: 6, muscle: 10, muscleOn: 0, dance: 0, show: 0, charge: 0, silence: 0 },
    beam: false, beamX: 0, beamY: 0, tapRate: 0, kickT: 0, chargeShot: false, chargeA: 0,
    inv: 0, fireT: 0, recoil: 0, aimA: 0, dive: false, root: 0, slow: 0, rev: 0, burn: 0, burnT: 0, burnDps: 0, dead: false, deadT: 0,
    dashT: 0, dashDir: 1, dashGap: 0, dodgeFx: false, trailT: 0, trail: [],
    up: { speed: 1, magnet: 60, hpLv: 0, spdLv: 0, grenLv: 0, magLv: 0 }, stepT: 0
  };
  return refreshStats(p);
}
const wmul = (p, id) => 1 + 0.25 * (p.wlvl[id] - 1);
const MON_RATE = [0.12, 0.16, 0.20], MON_MUL = [0.5, 0.65, 0.8], PANTS_CD = [0.85, 0.8, 0.75];
function critRate(p, id) { return (WEAPONS[id || p.weapons[p.wcur]].crit || 0) + (p.equip.monitor ? MON_RATE[p.eqLvl.monitor - 1] : 0); }
function critMul(p) { return 2 + (p.equip.monitor ? MON_MUL[p.eqLvl.monitor - 1] : 0); }
function rollCrit(p) { const r = critRate(p); return r > 0 && chance(r) ? critMul(p) : 1; }
function cdMul(p) { return p.equip.pants ? PANTS_CD[p.eqLvl.pants - 1] : 1; }
function dmgRed(p) { let r = 0; if (p.cds.muscleOn > 0) r = 0.3; if (p.cds.dance > 0) r = Math.max(r, 0.4); if (p.cds.show > 0) r = Math.max(r, 0.6); return r; }
// 玩家战力：敌人强度会跟着它涨
function powerOf(p) {
  let s = 0, nw = 0;
  for (const id of WORDER) if (p.owned[id]) { nw++; s += 0.12 * (p.wlvl[id] - 1); }
  s += 0.1 * Math.max(0, nw - 2);
  for (const id of p.equipSlots) if (id) s += 0.18 + 0.08 * (p.eqLvl[id] - 1);
  s += 0.06 * (p.up.hpLv + p.up.spdLv + p.up.grenLv + p.up.magLv);
  return Math.max(0, s);
}

function hurtPlayer(dmg, srcX, kb = 120, o = {}) {
  const p = G.p;
  if (p.dead) return false;
  if (p.dashT > 0 && !o.dot) { // 闪避中：无敌
    if (!p.dodgeFx) { p.dodgeFx = true; FX.text(p.x, p.y - 32, '闪避！', '#7afcff', 9, 0.6); }
    return false;
  }
  if (p.inv > 0 && !o.reflect) return false;
  const red = dmgRed(p); if (red) dmg *= 1 - red;
  if (!o.dot && p.cds.muscleOn > 0) dmg *= 0.7;
  dmg = Math.max(1, Math.round(dmg));
  p.hp -= dmg; if (!o.dot) p.inv = 0.75;
  if (kb) { p.vx = (p.x >= srcX ? 1 : -1) * kb; p.vy = Math.min(p.vy, -130); p.dive = false; }
  if (o.slow) p.slow = o.slow;
  if (o.root) p.root = o.root;
  if (o.rev) { p.rev = o.rev; FX.text(p.x, p.y - 36, '被洗脑了！', '#c86bff', 9, 1.3); }
  if (o.burn) { p.burn = 3; p.burnDps = o.burn; }
  if (o.silence) { p.cds.silence = o.silence; FX.text(p.x, p.y - 40, '挂科！大招被封印', '#ff6b7f', 9, 1.4); }
  FX.shake(o.dot ? 1 : 5); FX.flash(o.dot ? 0.05 : 0.2, '#ff1030');
  FX.blood(p.x, p.y - 12, p.x >= srcX ? 1 : -1, o.dot ? 2 : 8, 140);
  FX.text(p.x, p.y - 28, (o.reflect ? '反弹 -' : '-') + dmg, o.reflect ? '#ff9a2e' : '#ff3b5c', 9, 0.7);
  AU.play(o.reflect ? 'reflect' : o.dot ? 'hit' : 'hurt'); if (!o.reflect) G.combo = 0;
  if (p.hp <= 0) killPlayer();
  return true;
}
function killPlayer() {
  const p = G.p; p.hp = 0; p.dead = true; p.deadT = 0; p.vy = -300; p.vx = -p.face * 120; p.dashT = 0; G.dance = null;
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

// ---------- 武器 ----------
function showRate(p) { return clamp(1 / Math.max(p.tapRate, 10), 0.035, 0.1); } // 秀操作：手速即射速
function beamTick(p, w, m) {
  p.fireT = w.rate;
  const a = p.aimA, cs = Math.cos(a), sn = Math.sin(a);
  const x1 = p.x + cs * 10, y1 = p.y - 13 + sn * 10, x2 = x1 + cs * w.range, y2 = y1 + sn * w.range;
  p.beamX = x2; p.beamY = y2;
  const cm = rollCrit(p);
  for (const e of G.enemies) {
    if (e.dead || e.hidden) continue;
    if (segDist(e.x, e.y - e.h / 2, x1, y1, x2, y2) < e.w / 2 + 5) dmgEnemy(e, w.dmg * m * cm, cs >= 0 ? 1 : -1, { kb: 10, blood: 1, c: '#7afcff', crit: cm > 1, quiet: !chance(0.4), pierce: true });
  }
  for (const c of G.objs) {
    if (c.dead || c.t !== 'crate') continue;
    if (segDist(c.x, c.y - 9, x1, y1, x2, y2) < 9) { c.hp -= w.dmg * m; c.flash = 0.08; if (c.hp <= 0) breakCrate(c); }
  }
  if (chance(0.6)) FX.px(x2 + rnd(-3, 3), y2 + rnd(-3, 3), rnd(-50, 50), rnd(-50, 50), 0.2, '#7afcff', 2);
  FX.glow(x1, y1, 4, '#7afcff', 0.06); FX.glow(x2, y2, 5, '#7afcff', 0.07);
  AU.play('beam');
}
function fireWeapon(p) {
  const id = p.weapons[p.wcur], w = WEAPONS[id], m = wmul(p, id);
  if (w.beam) { beamTick(p, w, m); return; }
  let rate = w.rate; if (id === 'keys' && p.cds.show > 0) rate = showRate(p);
  p.fireT = rate; p.recoil = 3;
  const a0 = p.aimA, cs = Math.cos(a0), sn = Math.sin(a0), ox = p.x + cs * 11, oy = p.y - 13 + sn * 11;
  if (id === 'keys') { // 霰弹：多枚键帽 + 后坐力位移
    const lv = p.wlvl.keys - 1, n = w.pellets + lv + (p.cds.show > 0 ? w.pellets : 0), sp = w.spread * (1 + 0.1 * lv);
    for (let i = 0; i < n; i++) {
      const a = a0 + rnd(-sp, sp), c = Math.cos(a), s = Math.sin(a), v = w.spd * rnd(0.85, 1.1), cm = rollCrit(p);
      G.bullets.push({ t: 'key', x: ox, y: oy, vx: c * v, vy: s * v, dmg: w.dmg * m * cm, life: 0.36, r: 2, crit: cm > 1, col: i % 3 });
    }
    const kick = w.recoil * (p.cds.show > 0 ? 1.25 : 1);
    p.vx -= cs * kick; if (!p.onGround) p.vy -= sn * kick * 0.6;
    p.kickT = 0.1; FX.smoke(ox, oy, 1, '#fff3d6', 3); FX.glow(ox, oy, 9, '#fff3d6', 0.08); AU.play('keys');
    return;
  }
  if (id === 'bread') { // 面包火箭弹
    G.bullets.push({ t: 'bread', x: ox, y: oy, vx: cs * w.spd, vy: sn * w.spd, dmg: w.dmg * m, life: 1.3, r: 4, crit: false, boom: w.boom });
    p.vx -= cs * 45; p.kickT = 0.08; FX.smoke(ox, oy, 2, '#f6f3ea', 4); FX.glow(ox, oy, 8, '#ffd24a', 0.1); AU.play('bread');
    return;
  }
  const cm = rollCrit(p), a = a0 + rnd(-w.spread, w.spread), c = Math.cos(a), s = Math.sin(a);
  G.bullets.push({ t: id, x: ox, y: oy, vx: c * w.spd, vy: s * w.spd, dmg: w.dmg * m * cm, life: id === 'noodle' ? 1.1 : 0.8, r: id === 'noodle' ? 4 : 3, crit: cm > 1 });
  FX.px(ox, oy, c * 30, s * 30, 0.06, '#fff3a0', 3); FX.glow(ox, oy, id === 'noodle' ? 7 : 5, id === 'noodle' ? '#ffb02e' : '#fff3a0', 0.07);
  if (id === 'lip') FX.shell(p.x, p.y - 14, p.face);
  if (id === 'noodle') FX.px(ox, oy, -c * 20, -s * 20 - 20, 0.2, '#ffb02e', 2);
  AU.play(id);
}
function explodeBread(b) {
  const m = rollCrit(G.p), dir = b.vx >= 0 ? 1 : -1;
  FX.explode(b.x, b.y, b.boom, '#f6c86a'); AU.play('boom');
  for (let i = 0; i < 6; i++) FX.gib(b.x, b.y, 1, dir, ['#f6c86a', '#d99a3a', '#fff3d6']);
  for (const e of G.enemies) {
    if (e.dead || e.hidden) continue;
    if (dist(e.x, e.y - e.h / 2, b.x, b.y) < b.boom + e.w / 2) dmgEnemy(e, b.dmg * m, dir, { kb: 150, blood: 5, gib: 3, crit: m > 1, pierce: true });
  }
  for (const c of G.objs) if (!c.dead && c.t === 'crate' && dist(c.x, c.y - 9, b.x, b.y) < b.boom) { c.hp -= b.dmg; c.flash = 0.08; if (c.hp <= 0) breakCrate(c); }
}
function breakCrate(c) {
  if (c.dead) return; c.dead = true;
  FX.explode(c.x, c.y - 8, 26, '#ffd24a'); AU.play('boom');
  for (let k = 0; k < 8; k++) G.pickups.push(mkPickup('coin', c.x, c.y - 8, 2));
  FX.text(c.x, c.y - 30, '截胡成功！', '#ffd24a', 9, 1);
}
// ---------- 大招 ----------
function doUlt(p) {
  const id = p.weapons[p.wcur], w = WEAPONS[id], m = wmul(p, id), a = p.aimA, cs = Math.cos(a), sn = Math.sin(a), cm = cdMul(p);
  const x1 = p.x + cs * 10, y1 = p.y - 13 + sn * 10;
  if (p.cds.silence > 0) { FX.text(p.x, p.y - 34, '挂科中，大招被封印！', '#ff6b7f', 8, 1.0); AU.play('deny'); p.cds.ult = 0.3; return; }
  if (id === 'lip') {
    if (p.coins < 1) { FX.text(p.x, p.y - 32, '没钱买口红了！', '#ff7aa8', 8, 1.1); AU.play('deny'); p.cds.ult = 0.3; return; }
    p.coins--; p.cds.ult = w.ult.cd * cm;
    const len = 470, x2 = x1 + cs * len, y2 = y1 + sn * len, k = rollCrit(p);
    FX.beam(x1, y1, x2, y2, 12, '#ff3d7f', 0.38); FX.flash(0.25, '#ff7aa8'); FX.shake(6); FX.stop(0.05); AU.play('laser');
    for (const e of G.enemies) {
      if (e.dead) continue;
      if (segDist(e.x, e.y - e.h / 2, x1, y1, x2, y2) < e.w / 2 + 9) dmgEnemy(e, 48 * m * k, cs >= 0 ? 1 : -1, { kb: 120, blood: 6, c: '#ff7aa8', crit: k > 1, pierce: true });
    }
    for (let i = 0; i < 24; i++) { const t = rnd(len); FX.px(x1 + cs * t, y1 + sn * t, rnd(-40, 40), rnd(-40, 40), 0.4, '#ff7aa8', 2); }
    FX.text(p.x, p.y - 36, '口红激光！-1 金币', '#ff7aa8', 8, 1.1);
  } else if (id === 'noodle') {
    p.cds.ult = w.ult.cd * cm; AU.play('splash'); FX.shake(4);
    FX.text(p.x, p.y - 36, '油汤泼洒！', '#ffb02e', 9, 1.1);
    for (let i = 0; i < 28; i++) {
      const aa = a + rnd(-0.75, 0.3) * (cs >= 0 ? 1 : -1), sp = rnd(140, 340);
      G.projs.push({ t: 'soup', x: x1, y: y1, vx: Math.cos(aa) * sp, vy: Math.sin(aa) * sp - 60, rot: 0, life: 2.5, dmg: 9 * m, dps: 16 * m, b: 0 });
    }
  } else if (id === 'evo') {
    p.cds.ult = w.ult.cd * cm; AU.play('engine'); FX.shake(5);
    UI.banner('逮虾户！', 'EVO 冲锋');
    G.cars.push({ x: p.x - p.face * 24, y: GROUND, dir: p.face, v: TUNE.evoV, t: TUNE.evoT, dmg: 170 * m, hit: new Set(), anim: 0 });
  } else if (id === 'switch') {
    p.cds.ult = w.ult.cd * cm; p.cds.dance = 10;
    G.dance = { t: 10, tick: 0, beams: [0, 1, 2, 3, 4].map(i => ({ ang: -Math.PI / 2 + i * Math.PI * 2 / 5, tg: null, len: 150 })) };
    UI.banner('雨中独舞！', '五道激光自动索敌 · 减伤 40%', 1.6); FX.ring(p.x, p.y - 13, 4, 60, 0.4, '#7afcff', 2); AU.play('laser'); FX.flash(0.2, '#7afcff');
  } else if (id === 'bread') {
    p.cds.ult = w.ult.cd * cm; p.cds.charge = 0.5; p.chargeShot = true; p.chargeA = a;
    FX.text(p.x, p.y - 36, '蓄力……', '#ffd24a', 9, 0.6); AU.play('warn');
  } else {
    p.cds.ult = w.ult.cd * cm; p.cds.show = 5; p.tapRate = 12;
    UI.banner('秀操作！', '减伤 60% · 手速即射速 · 键帽翻倍', 1.6); FX.ring(p.x, p.y - 13, 4, 50, 0.35, '#ffd24a', 2); AU.play('heal');
  }
}
function explodeFog(x, y, m) {
  FX.explode(x, y, 130, '#ffd24a', true); AU.play('explode'); AU.play('fog'); FX.shake(10); FX.stop(0.08);
  for (let i = 0; i < 20; i++) FX.gib(x, y, 1, rnd(-1, 1), ['#f6c86a', '#d99a3a', '#fff3d6']);
  for (const e of G.enemies) {
    if (e.dead || e.hidden) continue;
    if (dist(e.x, e.y - e.h / 2, x, y) < 130 + e.w / 2) {
      dmgEnemy(e, 110 * m, e.x >= x ? 1 : -1, { kb: 200, gib: 6, blood: 8, pierce: true });
      if (!e.dead) confuseEnemy(e, 15);
    }
  }
  G.zones.push({ t: 'fog', x: x - 130, w: 260, y: GROUND - 70, life: 15, dps: 4 * m, tick: 0 });
  FX.text(x, y - 40, '价值观迷雾！', '#ffd24a', 10, 1.4);
}
function confuseEnemy(e, dur) {
  if (e.dead) return;
  if (e.boss) { if (e.confuse <= 0) FX.text(e.x, e.y - e.h - 14, 'BOSS 也迷茫了', '#ffd24a', 8, 1.0); e.confuse = Math.max(e.confuse, Math.min(dur, 3)); }
  else { if (e.confuse <= 0) { FX.text(e.x, e.y - e.h - 12, '迷茫…', '#ffd24a', 8, 1.0); AU.play('confuse'); } e.confuse = Math.max(e.confuse, dur); }
  e.tg = null;
}
// 雨中独舞：5 条激光自动索敌，敌人死亡自动换下一个最近的
function updateDance(dt) {
  const d = G.dance, p = G.p; if (!d) return;
  d.t -= dt; d.tick -= dt;
  const hit = d.tick <= 0; if (hit) d.tick = 0.1;
  const cx = p.x, cy = p.y - 13, m = wmul(p, 'switch');
  for (let bi = 0; bi < d.beams.length; bi++) {
    const b = d.beams[bi];
    if (b.tg && (b.tg.dead || b.tg.hidden)) b.tg = null;
    if (!b.tg) {
      let best = null, bs = 1e9;
      for (const e of G.enemies) {
        if (e.dead || e.hidden) continue;
        const dd = dist(e.x, e.y - e.h / 2, cx, cy); if (dd > 340) continue;
        let s = dd; for (const o of d.beams) if (o.tg === e) s += 160; // 尽量分散到不同敌人
        if (s < bs) { bs = s; best = e; }
      }
      b.tg = best;
    }
    if (b.tg) {
      // 多道激光锁同一个目标时稍微错开角度，避免完全重叠看不见
      const want = Math.atan2(b.tg.y - b.tg.h / 2 - cy, b.tg.x - cx) + (bi - 2) * 0.07;
      let da = want - b.ang; while (da > Math.PI) da -= Math.PI * 2; while (da < -Math.PI) da += Math.PI * 2;
      b.ang += clamp(da, -dt * 8, dt * 8);
      b.len = Math.min(330, dist(b.tg.x, b.tg.y - b.tg.h / 2, cx, cy) + 4);
      if (hit) { const k = rollCrit(p); dmgEnemy(b.tg, 1.6 * m * k, Math.cos(b.ang) >= 0 ? 1 : -1, { kb: 8, blood: 1, c: '#ff5a6a', crit: k > 1, quiet: !chance(0.35), pierce: true }); }
    } else { b.ang += dt * 1.6; b.len = 150; }
  }
  if (chance(dt * 20)) FX.px(cx + rnd(-14, 14), cy + rnd(-14, 14), rnd(-30, 30), rnd(-40, 10), 0.35, chance(0.5) ? '#7afcff' : '#ff5a6a', 2);
  if (d.t <= 0) { G.dance = null; FX.text(p.x, p.y - 34, '独舞结束', '#7afcff', 8, 0.8); }
}
function throwGren(p) {
  p.grenCount--; p.cds.gren = 0.45 * cdMul(p);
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
      dmgEnemy(e, g.dmg, e.x >= x ? 1 : -1, { kb: 220, gib: 5, blood: 5, pierce: true });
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
  if (p.kickT > 0) p.kickT -= dt;
  if (p.burn > 0) { p.burn -= dt; p.burnT -= dt; if (p.burnT <= 0) { p.burnT = 0.5; hurtPlayer(p.burnDps * 0.5, p.x, 0, { dot: true }); if (p.dead) return; } }
  // 秀操作：记录点按频率
  if (IN.tap) p.tapRate = Math.min(30, p.tapRate * Math.exp(-dt * 3) + 3); else p.tapRate *= Math.exp(-dt * 3); // 稳态 ≈ 每秒点按次数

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
    FX.smoke(p.x, p.y - 3, 4, '#7afcff', 6); FX.dust(p.x, p.y, 5, -p.dashDir); AU.play('dash');
  }
  else if (p.dive) { p.vx = p.dir * 40; p.vy = 540; }
  else if (mv) { p.dir = mv; if (p.kickT <= 0) p.vx += (mv * maxSp - p.vx) * Math.min(1, dt * 16); }
  else p.vx *= Math.exp(-dt * (p.kickT > 0 ? (p.onGround ? 5 : 1.5) : 13));
  for (let i = p.trail.length - 1; i >= 0; i--) { const t = p.trail[i]; t.life -= dt; if (t.life <= 0) p.trail.splice(i, 1); }

  // ---- 跳跃 / 下落攻击 ----
  if (p.onGround) { p.coyote = 0.1; p.airT = 0; } else { p.coyote -= dt; p.airT += dt; }
  if (IN.jp && p.coyote > 0 && p.root <= 0 && !p.dive) {
    p.vy = -(p.equip.nike ? TUNE.jumpV_nike : TUNE.jumpV); p.coyote = 0; p.onGround = false; p.jumpCut = true; p.dashT = 0; AU.play('jump');
    FX.smoke(p.x, p.y - 1, 2, '#8a84a8', 4); FX.dust(p.x, p.y, 4, 0);
  } else if ((IN.dp || (IN.jp && p.airT > 0.16)) && p.equip.nike && p.ownedEq.nike && !p.dive && !p.onGround) {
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
  const fallV = p.vy;
  if (p.vy >= 0 && p.dropT <= 0) {
    for (const pl of lv.plats) {
      if (p.x > pl.x - 3 && p.x < pl.x + pl.w + 3 && prevY <= pl.y + 0.5 && p.y >= pl.y) { p.y = pl.y; p.vy = 0; p.onGround = true; p.plat = pl; break; }
    }
  }
  if (p.y >= GROUND) { p.y = GROUND; if (p.vy > 0) p.vy = 0; p.onGround = true; }
  if (p.onGround && fallV > 150) FX.dust(p.x, p.y, fallV > 400 ? 7 : 4, 0);
  if (p.dive && p.onGround) {
    p.dive = false;
    const dmg = 30 * (1 + 0.5 * (p.eqLvl.nike - 1));
    FX.ring(p.x, p.y - 2, 4, 48, 0.3, '#ff7a6a', 2); FX.shake(6); FX.smoke(p.x, p.y - 2, 8, '#8a84a8', 22); AU.play('slam'); FX.stop(0.04);
    for (const e of G.enemies) if (!e.dead && Math.abs(e.x - p.x) < 46 && Math.abs(e.y - p.y) < 50) dmgEnemy(e, dmg, e.x >= p.x ? 1 : -1, { kb: 180, gib: 4, blood: 5, pierce: true });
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
  const firing = (IN.fire || IN.mouseFire) && !p.dive && p.root <= 0, wid = p.weapons[p.wcur];
  p.beam = firing && !!WEAPONS[wid].beam;
  if (firing && p.fireT <= 0) fireWeapon(p);
  if (IN.up_) { if (p.cds.ult <= 0) doUlt(p); else if (wid === 'lip') AU.play('deny'); }
  if (IN.gp && p.cds.gren <= 0) {
    if (p.grenCount > 0) throwGren(p); else { FX.text(p.x, p.y - 30, '没手雷了！', '#ff6b7f', 8, 0.8); AU.play('deny'); p.cds.gren = 0.4; }
  }
  if (IN.sp && p.weapons.length > 1) { p.wcur = 1 - p.wcur; AU.play('ui'); FX.text(p.x, p.y - 30, WEAPONS[p.weapons[p.wcur]].name, '#ffd24a', 8, 0.7); }
  if (p.chargeShot) { // 面包大招蓄力
    p.cds.charge -= dt;
    if (chance(dt * 40)) FX.px(p.x + rnd(-10, 10), p.y - 13 + rnd(-10, 10), 0, 0, 0.2, '#ffd24a', 2);
    if (p.cds.charge <= 0) {
      p.chargeShot = false; const ca = p.chargeA, cc = Math.cos(ca), sc = Math.sin(ca);
      G.projs.push({ t: 'bigbread', x: p.x + cc * 10, y: p.y - 13 + sc * 10, vx: cc * 300, vy: sc * 300, rot: 0, life: 2.4, b: 0 });
      AU.play('bread'); FX.shake(4);
    }
  }
  updateDance(dt);

  // ---- 装备被动 ----
  if (p.meds < p.medMax) {
    p.medT += dt;
    if (p.medT >= TUNE.medRefill) { p.medT = 0; p.meds++; FX.text(p.x, p.y - 34, '回血包 +1', '#5bff6a', 8, 0.9); AU.play('pickup'); }
  } else p.medT = 0;
  if (p.equip.couple && p.cds.couple <= 0) {
    p.cds.couple = 20 * Math.pow(0.85, p.eqLvl.couple - 1) * cdMul(p);
    const hx = clamp(p.x + p.face * rnd(70, 130), minX + 20, maxX - 20);
    G.zones.push({ t: 'hole', x: hx, y: GROUND - 34, r: 105, life: 3.6, tick: 0, dps: 8 });
    FX.text(hx, GROUND - 70, '十元爱心，献爱心！', '#ff7aa8', 8, 1.2); AU.play('pickup');
  }
  if (p.equip.muscle && p.cds.muscle <= 0) {
    p.cds.muscle = 30 * Math.pow(0.85, p.eqLvl.muscle - 1) * cdMul(p); p.cds.muscleOn = 10;
    FX.text(p.x, p.y - 34, '充气肌肉，膨胀！', '#7afcff', 8, 1.1); FX.ring(p.x, p.y - 12, 4, 30, 0.3, '#7afcff'); AU.play('heal');
  }
  if (p.cds.muscleOn > 0 && chance(dt * 12)) FX.px(p.x + rnd(-7, 7), p.y - rnd(0, 24), 0, -50, 0.35, '#7afcff', 2);
  if (p.cds.show > 0 && chance(dt * 30)) FX.px(p.x + rnd(-8, 8), p.y - rnd(0, 24), rnd(-30, 30), -60, 0.3, '#ffd24a', 2);
  if (p.burn > 0 && chance(dt * 14)) FX.fire(p.x, p.y - 10, 1);
}

// ---------- 玩家子弹 ----------
function updateBullets(dt) {
  const cam = G.cam;
  for (let i = G.bullets.length - 1; i >= 0; i--) {
    const b = G.bullets[i]; b.life -= dt;
    if (b.t === 'noodle') { b.vy += 240 * dt; if (chance(dt * 30)) FX.px(b.x, b.y, 0, 0, 0.15, '#ffb02e', 2); }
    if (b.t === 'bread' && chance(dt * 50)) FX.smoke(b.x, b.y, 1, '#f6f3ea', 2);
    b.x += b.vx * dt; b.y += b.vy * dt;
    let gone = b.life <= 0 || b.x < cam - 20 || b.x > cam + W + 20 || b.y < -20 || b.y > GROUND + 4;
    if (!gone) {
      for (const e of G.enemies) {
        if (e.dead || e.hidden) continue;
        if (Math.abs(b.x - e.x) < e.w / 2 + b.r && b.y > e.y - e.h - b.r && b.y < e.y + b.r) {
          const dir = b.vx >= 0 ? 1 : -1;
          if (b.t === 'bread') { /* 命中后爆炸 */ }
          else {
            if (b.t === 'noodle') { e.burn = 3; e.burnDps = 7; FX.spark(b.x, b.y, '#ffb02e', 5, 110); }
            dmgEnemy(e, b.dmg, dir, { kb: b.t === 'noodle' ? 90 : 35, blood: b.t === 'noodle' ? 5 : 3, crit: b.crit });
          }
          gone = true; break;
        }
      }
    }
    if (!gone) for (const c of G.objs) {
      if (c.dead || c.t !== 'crate') continue;
      if (Math.abs(b.x - c.x) < 10 && b.y > c.y - 18 && b.y < c.y) {
        if (b.t === 'bread') { c.hp -= b.dmg; c.flash = 0.08; }
        else { c.hp -= b.dmg; c.flash = 0.08; FX.spark(b.x, b.y, '#ffd24a', 3, 80); }
        if (c.hp <= 0) breakCrate(c);
        gone = true; break;
      }
    }
    if (gone) {
      if (b.t === 'bread') explodeBread(b);
      else if (b.y > GROUND) FX.spark(b.x, GROUND - 1, '#ffb02e', 2, 40);
      G.bullets.splice(i, 1);
    }
  }
}
function drawBullets(g, cam) {
  const p = G.p;
  if (p && p.beam && !p.dead) { // switch 激光
    const x1 = Math.round(p.x - cam + Math.cos(p.aimA) * 10), y1 = Math.round(p.y - 13 + Math.sin(p.aimA) * 10), x2 = Math.round(p.beamX - cam), y2 = Math.round(p.beamY);
    const fl = (G.t * 40 | 0) % 2;
    g.save(); g.translate(x1, y1); g.rotate(Math.atan2(y2 - y1, x2 - x1)); const len = Math.hypot(x2 - x1, y2 - y1);
    g.fillStyle = fl ? '#7afcff' : '#3df0ff'; g.fillRect(0, -2, len, 4);
    g.fillStyle = '#fff'; g.fillRect(0, -1, len, 2);
    g.fillStyle = '#ff5a6a'; g.fillRect(0, -3, len, 1); g.fillRect(0, 2, len, 1);
    g.restore();
    disc(g, x2, y2, 3, '#fff'); ringPx(x2, y2, 5 + (fl ? 1 : 0), '#7afcff', 1);
  }
  for (const b of G.bullets) {
    const x = Math.round(b.x - cam), y = Math.round(b.y);
    if (b.t === 'lip') {
      g.save(); g.translate(x, y); g.rotate(Math.atan2(b.vy, b.vx));
      g.fillStyle = '#ff3d7f'; g.fillRect(-4, -1, 6, 3); g.fillStyle = '#ffd24a'; g.fillRect(-6, -1, 2, 3); g.fillStyle = '#fff'; g.fillRect(1, -1, 2, 1);
      g.restore();
    } else if (b.t === 'noodle') {
      g.fillStyle = '#e8443a'; g.fillRect(x - 4, y - 3, 8, 7); g.fillStyle = '#ffb02e'; g.fillRect(x - 3, y - 2, 6, 5); g.fillStyle = '#fff3a0'; g.fillRect(x - 1, y - 1, 2, 2);
    } else if (b.t === 'key') {
      g.fillStyle = '#140c1c'; g.fillRect(x - 2, y - 2, 5, 5);
      g.fillStyle = ['#f6f3ea', '#7afcff', '#ff7aa8'][b.col || 0]; g.fillRect(x - 1, y - 1, 3, 3);
    } else if (b.t === 'bread') {
      g.save(); g.translate(x, y); g.rotate(G.t * 16);
      g.fillStyle = '#8a5a22'; g.fillRect(-5, -3, 10, 6); g.fillStyle = '#f6c86a'; g.fillRect(-4, -2, 8, 4); g.fillStyle = '#fff3d6'; g.fillRect(-3, -2, 6, 1);
      g.restore();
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
      if (k.t === 'coin') { const v = k.v * TUNE.coinMul; p.coins += v; G.stats.coins += v; if ((G.t * 12 | 0) % 2 === 0) AU.play('coin'); }
      else if (k.t === 'snack') { p.cds.ult = Math.max(0, p.cds.ult - 3); FX.text(p.x, p.y - 30, '辣条！大招冷却 -3s', '#ff7a6a', 8, 0.9); AU.play('pickup'); }
      else { p.hp = Math.min(p.maxhp, p.hp + 25); FX.text(p.x, p.y - 30, '+25', '#5bff6a', 9, 0.8); AU.play('heal'); }
      G.pickups.splice(i, 1); continue;
    }
    if (k.life <= 0) G.pickups.splice(i, 1);
  }
}
function drawPickups(g, cam) {
  for (const k of G.pickups) {
    if (k.life < 2.5 && (G.t * 12 | 0) % 2) continue;
    const spr = k.t === 'coin' ? SPR.coin : k.t === 'snack' ? SPR.snack : SPR.medkit;
    const bob = k.rest ? Math.round(Math.sin(k.t0 * 6) * 1.5) : 0;
    drawSpr(g, spr, Math.round(k.x - cam), Math.round(k.y) - 1 + bob);
  }
}

// ---------- 区域（预警 / 油汤 / 黑洞 / 触手 / 试剂 / 迷雾） ----------
function updateZones(dt) {
  const p = G.p;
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
    else if (z.t === 'acid') { // 试剂池：站在里面持续掉血 + 减速
      z.life -= dt; z.tick = (z.tick || 0) - dt;
      if (!p.dead && p.y > GROUND - 8 && p.x > z.x && p.x < z.x + z.w && z.tick <= 0) { z.tick = 0.5; hurtPlayer(z.dps * 0.5, p.x, 0, { dot: true, slow: 0.6 }); }
      if (chance(dt * 14)) FX.px(z.x + rnd(0, z.w), GROUND - 2, rnd(-6, 6), -rnd(20, 50), 0.5, '#6bff7a', 2);
      if (z.life <= 0) G.zones.splice(i, 1);
    } else if (z.t === 'fog') { // 价值观迷雾：范围内敌人持续迷茫
      z.life -= dt; z.tick -= dt; const tick = z.tick <= 0; if (tick) z.tick = 0.5;
      for (const e of G.enemies) {
        if (e.dead || e.hidden || e.x < z.x || e.x > z.x + z.w) continue;
        if (!e.boss) confuseEnemy(e, 2.5);
        if (tick) dmgEnemy(e, z.dps * 0.5, 0, { quiet: true, blood: 1, c: '#ffd24a', pierce: true });
      }
      if (chance(dt * 30)) FX.smoke(z.x + rnd(0, z.w), GROUND - rnd(6, 60), 1, chance(0.5) ? '#ffd24a' : '#ff9ad8', 6);
      if (z.life <= 0) G.zones.splice(i, 1);
    }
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
    } else if (z.t === 'acid') {
      g.fillStyle = '#1f7a3a'; g.fillRect(x, GROUND - 1, z.w, 4); g.fillStyle = '#6bff7a'; g.fillRect(x + 1, GROUND - 2, z.w - 2, 2);
      g.fillStyle = '#d6ffb0'; for (let k = 3; k < z.w - 3; k += 9) { const h = (G.t * 6 + k | 0) % 4; g.fillRect(x + k, GROUND - 4 - h, 2, 2); }
    } else if (z.t === 'fog') {
      const a = clamp(z.life / 1.2, 0, 1) * 0.3;
      g.globalAlpha = a; g.fillStyle = '#ffd24a'; g.fillRect(x, z.y, z.w, GROUND - z.y);
      g.globalAlpha = a * 1.4; g.fillStyle = '#ff9ad8'; g.fillRect(x, z.y + 20, z.w, GROUND - z.y - 20);
      g.globalAlpha = 1;
      for (let k = 0; k < 14; k++) { const fx = x + ((k * 41 + (G.t * 12 | 0)) % z.w), fy = z.y + ((k * 23) % 60); g.fillStyle = (G.t * 4 + k | 0) % 2 ? '#fff3d6' : '#ffd24a'; g.fillRect(fx, fy, 2, 2); }
    }
  }
}

// ---------- 投掷物 / EVO / 空投箱 ----------
function updateProjs(dt) {
  for (let i = G.projs.length - 1; i >= 0; i--) {
    const q = G.projs[i]; q.life -= dt; q.vy += (q.t === 'bigbread' ? 320 : 700) * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.rot += dt * 12;
    let boom = q.life <= 0, land = q.y >= GROUND - 2;
    if (!boom && !land && q.t !== 'soup') for (const e of G.enemies) { if (!e.dead && !e.hidden && Math.abs(q.x - e.x) < e.w / 2 + 4 && q.y > e.y - e.h && q.y < e.y) { boom = true; break; } }
    if (!boom && !land && q.t === 'soup') for (const e of G.enemies) { if (!e.dead && !e.hidden && Math.abs(q.x - e.x) < e.w / 2 + 4 && q.y > e.y - e.h && q.y < e.y) { dmgEnemy(e, q.dmg, q.vx >= 0 ? 1 : -1, { kb: 30, c: '#ffb02e' }); e.burn = 2; e.burnDps = q.dps; boom = true; break; } }
    if (land) {
      q.y = GROUND - 2;
      if (q.t === 'gren' && q.b < 1) { q.b++; q.vy *= -0.42; q.vx *= 0.6; continue; }
      boom = true;
    }
    if (boom) {
      if (q.t === 'gren') explodeGren(q.kind, q.x, q.y);
      else if (q.t === 'bigbread') explodeFog(q.x, q.y, wmul(G.p, 'bread'));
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
    else if (q.t === 'bigbread') {
      g.save(); g.translate(x, y); g.rotate(q.rot * 0.6);
      g.fillStyle = '#8a5a22'; g.fillRect(-9, -6, 18, 12); g.fillStyle = '#f6c86a'; g.fillRect(-8, -5, 16, 10); g.fillStyle = '#fff3d6'; g.fillRect(-6, -5, 12, 2);
      g.fillStyle = '#ff9ad8'; g.fillRect(-4, -1, 8, 3);
      g.restore();
      ringPx(x, y, 12 + ((G.t * 20 | 0) % 3), '#ffd24a', 1);
    }
    else { g.save(); g.translate(x, y); g.rotate(q.rot); g.fillStyle = '#140c1c'; g.fillRect(-3, -3, 6, 6); g.fillStyle = q.kind === 'choc' ? '#7a4a2a' : q.kind === 'board' ? '#1f8f4a' : '#888'; g.fillRect(-2, -2, 4, 4); g.restore(); }
  }
}
function updateCars(dt) {
  for (let i = G.cars.length - 1; i >= 0; i--) {
    const c = G.cars[i]; c.t -= dt; c.anim += dt; c.x += c.dir * c.v * dt;
    if (chance(dt * 60)) FX.smoke(c.x - c.dir * 20, GROUND - 2, 1, '#9aa4b5', 6);
    for (const e of G.enemies) {
      if (e.dead || c.hit.has(e)) continue;
      if (Math.abs(e.x - c.x) < 30 && e.y > GROUND - 44) { c.hit.add(e); const k = rollCrit(G.p); dmgEnemy(e, c.dmg * k, c.dir, { kb: 320, gib: 8, blood: 10, explode: true, crit: k > 1, pierce: true }); }
    }
    if (c.t <= 0 || c.x < -200 || c.x > G.lv.len + 200) {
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
  if (p.cds.show > 0) ringPx(x, y - 12, 15 + Math.sin(G.t * 40) * 2, '#ffd24a', 1);
  if (p.cds.dance > 0) ringPx(x, y - 12, 16 + Math.sin(G.t * 20) * 2, '#ff5a6a', 1);
  if (p.chargeShot) ringPx(x, y - 13, 8 + (0.5 - p.cds.charge) * 26, '#ffd24a', 1);
  if (p.rev > 0) ringPx(x, y - 30, 4, '#c86bff', 1);
  if (p.root > 0) { g.fillStyle = '#8a3ad0'; g.fillRect(x - 7, y - 8, 14, 2); g.fillRect(x - 6, y - 4, 12, 2); }
  const lean = p.dive ? Math.PI / 2 * p.face : 0;
  drawSpr(g, spr, x, y, { flip: p.face < 0, rot: lean, flash: p.inv > 0.6 });
  if (!p.dive) drawHeld(g, p, x, y);
  if (G.dance) { // 雨中独舞：五道激光
    const cx = x, cy = y - 13;
    G.dance.beams.forEach((b, i) => {
      const ex = cx + Math.cos(b.ang) * b.len, ey = cy + Math.sin(b.ang) * b.len, fl = (G.t * 30 + i | 0) % 2;
      g.save(); g.translate(cx, cy); g.rotate(b.ang);
      g.fillStyle = fl ? '#7afcff' : '#ff5a6a'; g.fillRect(6, -2, b.len - 6, 4);
      g.fillStyle = '#fff'; g.fillRect(6, -1, b.len - 6, 2);
      g.restore();
      disc(g, ex, ey, 2, '#fff');
    });
  }
}
function drawHeld(g, p, x, y) {
  const id = p.weapons[p.wcur], face = p.face;
  g.save(); g.translate(x + face * 2 - face * p.recoil * 0.5, y - 13); g.rotate(p.aimA); if (face < 0) g.scale(1, -1);
  const F = (a, b, c, d, col) => { g.fillStyle = col; g.fillRect(a, b, c, d); };
  if (id === 'lip') { F(0, -1, 2, 3, '#241628'); F(2, -1, 4, 3, '#ffd24a'); F(6, -1, 5, 3, '#ff3d7f'); F(8, -1, 2, 1, '#ff9fc0'); }
  else if (id === 'noodle') { F(0, -3, 7, 6, '#e8443a'); F(0, -3, 7, 2, '#ffd24a'); F(6, -2, 3, 4, '#fff3d6'); }
  else if (id === 'switch') { F(0, -3, 4, 6, '#140c1c'); F(0, -3, 2, 3, '#3df0ff'); F(0, 0, 2, 3, '#ff5a6a'); F(4, -1, 4, 2, '#7afcff'); }
  else if (id === 'bread') { F(-4, -3, 5, 7, '#8a5a22'); F(1, -2, 9, 5, '#f6c86a'); F(1, -2, 9, 1, '#fff3d6'); F(10, -1, 1, 3, '#d99a3a'); }
  else if (id === 'keys') { F(-2, -3, 11, 6, '#140c1c'); F(-1, -2, 3, 2, '#f6f3ea'); F(2, -2, 3, 2, '#7afcff'); F(5, -2, 3, 2, '#ff7aa8'); F(-1, 0, 9, 2, '#d8d2e6'); }
  else { F(-3, -2, 3, 4, '#c9d2e0'); F(0, -1, 9, 2, '#9aa4b5'); F(8, -2, 3, 4, '#ffd24a'); }
  g.restore();
}

// ---------- 商店 ----------
function upDesc(id) {
  if (id === 'keys') return '键帽 +1 · 扩散略增 · 伤害 +25%';
  if (id === 'switch') return '激光伤害 +25%';
  if (id === 'bread') return '面包伤害 +25%';
  return '伤害 +25%';
}
function shopItems() {
  const p = G.p, it = [];
  it.push({ cat: '补给', icon: 'med', name: '血包', desc: '回满生命值', price: 50, can: p.hp < p.maxhp, buy() { p.hp = p.maxhp; } });
  it.push({ cat: '补给', icon: 'snack', name: '辣条', desc: '大招冷却立刻清零', price: 30, can: p.cds.ult > 0, buy() { p.cds.ult = 0; } });
  it.push({ cat: '补给', icon: p.gren, name: '手雷补给', desc: '手雷补满', price: 25, can: p.grenCount < p.grenMax, buy() { p.grenCount = p.grenMax; } });
  it.push({ cat: '补给', icon: 'med', name: '回血包补满', desc: '常驻回血包补到 3 个', price: 40, can: p.meds < p.medMax, buy() { p.meds = p.medMax; } });
  for (const id of WORDER) {
    const w = WEAPONS[id], lv = p.wlvl[id];
    if (!p.owned[id]) it.push({
      cat: '武器', icon: id, name: w.name, desc: `【${w.cls}】` + w.desc + '｜大招：' + w.ult.name + '（' + w.ult.desc + '）', price: WPRICE[id], can: true,
      buy() { p.owned[id] = true; if (!p.weapons.includes(id)) { if (p.weapons.length < 2) p.weapons.push(id); else p.weapons[p.wcur] = id; } }
    });
    else {
      const btns = [], upP = lv < 5 ? [0, 100, 160, 240, 340][lv] : 0;
      if (lv < 5) btns.push({ a: 'up', t: '升级 ¥' + upP, no: p.coins < upP });
      btns.push({ a: 's0', t: '主手', sel: p.weapons[0] === id }); btns.push({ a: 's1', t: '副手', sel: p.weapons[1] === id });
      it.push({ cat: '武器', icon: id, wid: id, btns, name: w.name, desc: `【${w.cls}】` + w.desc + (lv < 5 ? '｜' + upDesc(id) : '｜已满级'), price: 0, upPrice: upP, lv: 'Lv.' + lv, can: true, buy() { if (lv < 5) p.wlvl[id]++; } });
    }
  }
  for (const id of EORDER) {
    const e = EQUIPS[id], lv = p.eqLvl[id], on = p.equip[id], free = p.equipSlots.indexOf(null) >= 0;
    if (!p.ownedEq[id]) it.push({ cat: '装备', icon: id, name: e.name, desc: e.desc, price: EPRICE[id], can: true, buy() { p.ownedEq[id] = true; const f = p.equipSlots.indexOf(null); if (f >= 0) p.equipSlots[f] = id; refreshStats(p); p.cds[id] = 1; } });
    else {
      const btns = [], upP = lv < 3 ? [0, 130, 220][lv] : 0;
      if (lv < 3) btns.push({ a: 'up', t: '升级 ¥' + upP, no: p.coins < upP });
      btns.push({ a: 'tg', t: on ? '卸下' : free ? '装备' : '槽满', sel: on, no: !on && !free });
      it.push({ cat: '装备', icon: id, eid: id, btns, name: e.name, desc: e.desc + (lv < 3 ? '｜升级：' + eqUpDesc(id) : '｜已满级'), price: 0, upPrice: upP, lv: 'Lv.' + lv, can: true, buy() { if (lv < 3) p.eqLvl[id]++; } });
    }
  }
  for (const id of ['choc', 'board', 'dumb']) {
    const g = GRENS[id];
    if (!p.grenOwned[id]) it.push({ cat: '手雷', icon: id, gid: id, name: g.name, desc: g.desc, price: 100, can: true, buy() { p.grenOwned[id] = true; p.gren = id; p.grenCount = p.grenMax; } });
    else it.push({ cat: '手雷', icon: id, gid: id, btns: [{ a: 'gren', t: p.gren === id ? '携带中' : '换上', sel: p.gren === id, no: p.gren === id }], name: g.name, desc: g.desc, price: 0, can: true, buy() { } });
  }
  if (p.up.hpLv < 3) it.push({ cat: '能力', icon: 'med', name: '体格强化', desc: '生命上限 +20', price: [80, 140, 220][p.up.hpLv], lv: 'Lv.' + p.up.hpLv, can: true, buy() { p.up.hpLv++; p.maxhp += 20; p.hp += 20; } });
  if (p.up.spdLv < 3) it.push({ cat: '能力', icon: 'nike', name: '食堂抢饭', desc: '移动速度 +8%', price: [60, 120, 180][p.up.spdLv], lv: 'Lv.' + p.up.spdLv, can: true, buy() { p.up.spdLv++; p.up.speed += 0.08; } });
  if (p.up.grenLv < 2) it.push({ cat: '能力', icon: 'dumb', name: '背包扩容', desc: '手雷携带上限 +1', price: [100, 180][p.up.grenLv], lv: 'Lv.' + p.up.grenLv, can: true, buy() { p.up.grenLv++; refreshStats(p); p.grenCount++; } });
  if (p.up.magLv < 2) it.push({ cat: '能力', icon: 'coin', name: '吸金磁铁', desc: '拾取范围 +50', price: [50, 100][p.up.magLv], lv: 'Lv.' + p.up.magLv, can: true, buy() { p.up.magLv++; p.up.magnet += 50; } });
  return it;
}
function eqUpDesc(id) {
  if (id === 'pants') return '手雷再 +1，冷却再 -5%';
  if (id === 'monitor') return '暴击率 +4%，暴击伤害 +15%';
  return '技能冷却 -15%';
}
// 商店 / 装备页面里的按钮动作：切换主副手、装备卸下、换手雷
function shopAct(p, it, act) {
  if (act === 's0' || act === 's1') {
    const slot = act === 's0' ? 0 : 1, w = it.wid; if (!w || p.weapons[slot] === w) return false;
    const other = 1 - slot; if (p.weapons[other] === w) p.weapons[other] = p.weapons[slot];
    p.weapons[slot] = w; p.wcur = slot; return true;
  }
  if (act === 'tg') {
    const id = it.eid, s = p.equipSlots.indexOf(id);
    if (!id || !p.ownedEq[id]) return false; // 没买过的装备不能穿上
    if (s >= 0) p.equipSlots[s] = null;
    else { const f = p.equipSlots.indexOf(null); if (f < 0) return false; p.equipSlots[f] = id; p.cds[id] = 1; }
    refreshStats(p); return true;
  }
  if (act === 'gren') { if (it.gid && p.grenOwned[it.gid]) { p.gren = it.gid; return true; } return false; }
  return false;
}
// ---------- 装备页面：查看角色形象 / 现有装备 / 点击看详情 ----------
function itemDetail(kind, id) {
  const p = G.p;
  if (kind === 'weapon') {
    const w = WEAPONS[id], lv = p.wlvl[id], m = wmul(p, id), cr = critRate(p, id);
    const dps = w.beam ? w.dmg * m / w.rate : (w.pellets ? w.dmg * m * (w.pellets + lv - 1) / w.rate : w.dmg * m / w.rate);
    return {
      icon: id, name: w.name, tag: `${w.cls} · Lv.${lv}${p.owned[id] ? '' : '（未拥有）'}`,
      lines: [w.desc, `伤害 ${(w.dmg * m).toFixed(w.beam ? 1 : 0)}${w.pellets ? ' × ' + (w.pellets + lv - 1) + ' 键帽' : ''}　射速 ${(1 / w.rate).toFixed(1)} 发/秒`, `暴击率 ${Math.round(cr * 100)}%${w.crit ? '' : '（特殊武器不暴击）'}　理论秒伤 ${Math.round(dps)}`, `大招「${w.ult.name}」冷却 ${(w.ult.cd * cdMul(p)).toFixed(1)}s：${w.ult.desc}`],
      act: p.owned[id] ? 'carry' : null, actTxt: '带上'
    };
  }
  if (kind === 'equip') {
    const e = EQUIPS[id], lv = p.eqLvl[id], on = p.equip[id];
    let eff = e.desc;
    if (id === 'pants') eff = `手雷上限 +${3 + lv}，技能冷却 -${Math.round((1 - PANTS_CD[lv - 1]) * 100)}%`;
    if (id === 'monitor') eff = `暴击率 +${Math.round(MON_RATE[lv - 1] * 100)}%，暴击伤害 +${Math.round(MON_MUL[lv - 1] * 100)}%（暴击倍率 ×${critMul(p).toFixed(2)}）`;
    if (id === 'couple') eff = `每 ${(20 * Math.pow(0.85, lv - 1) * cdMul(p)).toFixed(1)} 秒召唤十元爱心（黑洞），吸怪并持续伤害`;
    if (id === 'muscle') eff = `每 ${(30 * Math.pow(0.85, lv - 1) * cdMul(p)).toFixed(1)} 秒获得 10 秒 30% 伤害减免`;
    return { icon: id, name: e.name, tag: `装备 · Lv.${lv}${on ? ' · 已装备' : p.ownedEq[id] ? ' · 未装备' : ' · 未拥有'}`, lines: [e.desc, eff], act: p.ownedEq[id] ? 'toggle' : null, actTxt: on ? '卸下' : '装备' };
  }
  if (kind === 'gren') {
    const g = GRENS[id];
    return { icon: id, name: g.name, tag: '手雷' + (p.gren === id ? ' · 携带中' : p.grenOwned[id] ? '' : ' · 未拥有'), lines: [g.desc, `伤害 ${g.dmg}　范围 ${g.r}`], act: p.grenOwned[id] && p.gren !== id ? 'gren' : null, actTxt: '换上' };
  }
  return null;
}
