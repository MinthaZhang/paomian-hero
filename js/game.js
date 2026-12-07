// ===== 主循环 / 输入 / 流程 =====
let TX = null, lastTS = 0, isTouch = false;
const TIMERS = [];
function after(t, fn) { TIMERS.push({ t, fn }); }
function setMusic(n) { G.bgm = n; AU.music(n); }
function clearWorld() {
  G.enemies.length = 0; G.bullets.length = 0; G.eb.length = 0; G.projs.length = 0; G.zones.length = 0; G.pickups.length = 0; G.cars.length = 0; G.objs.length = 0;
  TIMERS.length = 0; G.boss = null; G.combo = 0; G.comboT = 0; G.barrierX = null; G.pending = 0; G.dance = null;
}
function setState(s) {
  G.state = s; UI.hideAll();
  if (s === 'pause') UI.show('s-pause'); else if (s === 'dead') UI.show('s-dead'); else if (s === 'end') UI.show('s-end'); else if (s === 'title') UI.show('s-title'); else if (s === 'loadout') UI.show('s-loadout');
  UI.hud(s === 'play' || s === 'dlg' || s === 'pause' || s === 'dead');
  if (s !== 'play' && s !== 'dlg') UI.clearBanner();
  if (s !== 'play') { IN.fire = false; IN.mouseFire = false; }
}
// ---------- 敌人强度：跟着关卡和玩家战力一起涨 ----------
const BASE_HP = [1, 1.25, 1.5, 1.75, 1.9, 2.2, 2.5], BASE_DMG = [1, 1.1, 1.2, 1.35, 1.45, 1.55, 1.7];
function applyScale() {
  const pw = powerOf(G.p); G.power = pw;
  if (G.mode === 'endless') { G.hpMul = (1 + G.wave * 0.12) * (1 + 0.25 * pw); G.dmgMul = (1 + G.wave * 0.07) * (1 + 0.18 * pw); }
  else { const i = clamp(G.levelIdx, 0, BASE_HP.length - 1); G.hpMul = BASE_HP[i] * (1 + 0.25 * pw); G.dmgMul = BASE_DMG[i] * (1 + 0.18 * pw); }
  G.bossMul = 1 + 0.3 * (G.hpMul - 1);
}
function resetStats() { G.stats = { kills: 0, coins: 0, time: 0, dmg: 0, deaths: 0 }; G.score = 0; }

// ---------- 流程 ----------
function toTitle() {
  G.mode = 'story'; G.p = null; G.lv = buildLevel(0); clearWorld(); FX.reset(G.lv.len); G.cam = 0; G.t = 0;
  POST.bind(G.lv);
  setState('title'); setMusic('title');
}
function startStory() {
  G.mode = 'story'; G.p = newPlayer(); resetStats();
  startLevel(0);
}
function startLevel(idx, retry) {
  G.levelIdx = idx; const lv = G.lv = buildLevel(idx);
  clearWorld(); FX.reset(lv.len); POST.bind(lv);
  const p = G.p; p.x = 50; p.y = GROUND; p.vx = p.vy = 0; p.dead = false; p.deadT = 0; p.inv = 1; p.dive = false; p.root = p.slow = p.rev = p.burn = 0;
  p.dashT = 0; p.dashGap = 0; p.trail.length = 0; p.meds = p.medMax; p.medT = 0;
  p.cds.dance = 0; p.cds.show = 0; p.cds.charge = 0; p.cds.silence = 0; p.chargeShot = false; p.beam = false; G.dance = null; refreshStats(p);
  p.hp = retry ? p.maxhp : Math.min(p.maxhp, p.hp + Math.round(p.maxhp * 0.3));
  G.cam = 0; applyScale();
  setState('card'); UI.card(lv.data.num, lv.data.name, lv.data.sub); setMusic(lv.bgm);
  after(1.5, () => {
    const go = () => {
      setState('play');
      if (idx === 0) UI.banner('泡面英雄，出发！', isTouch ? '摇杆移动 · 射击自动瞄准 · 跳 / 闪 / 雷 / 大招 / 切' : 'A D 移动 · 鼠标或 J 射击 · Shift 闪避 · R 回血 · F 大招 · Q 切枪', 4.5);
    };
    if (lv.data.intro.length) { setState('dlg'); UI.dialog(lv.data.intro, go); } else go();
  });
}
function restartLevel() { if (G.mode === 'endless') startEndless(); else startLevel(G.levelIdx, true); }
function spawnBoss(id) {
  const lv = G.lv, b = mkBoss(id, lv.len - 110);
  G.enemies.push(b); G.boss = b; setMusic('boss');
  UI.banner(b.name, 'BOSS 来袭', 2.2); AU.play('roar'); FX.shake(6); POST.pulse = 1;
  return b;
}
function onBossDead(b) {
  const lv = G.lv; lv.bossDead = true; G.boss = null; G.waveActive = false;
  FX.slow(1.8); FX.flash(0.6, '#fff'); setMusic(null);
  G.eb.length = 0; G.zones.length = 0;
  for (const e of G.enemies) if (!e.boss && !e.dead) { e.dead = true; FX.smoke(e.x, e.y - 8, 5, '#8a3ad0', 6); }
  for (let i = 0; i < 9; i++) after(0.15 + i * 0.22, () => { FX.explode(b.x + rnd(-40, 40), b.y - rnd(5, 50), 30 + rnd(0, 20), '#ff3b5c', true); AU.play('boom'); FX.gib(b.x, b.y - 20, 4, rnd(-1, 1)); });
  G.score += 5000;
  after(2.8, () => {
    AU.play('win');
    if (G.mode === 'endless') { openShopThen(nextWave); return; }
    const d = lv.data;
    setState('dlg'); UI.dialog(d.clear, () => { if (G.levelIdx >= LEVELS.length - 1) showEnding(); else openShopThen(() => startLevel(G.levelIdx + 1)); });
  });
}
function openShopThen(cb) { setState('shop'); UI.openShop(() => { setState('play'); cb(); }); }
// 装备页面：随时打开查看角色形象 / 现有装备 / 点击看详情（战斗中打开会自动暂停）
function openLoadout() {
  if (!G.p || G.state === 'title' || G.state === 'end' || G.state === 'dead' || G.state === 'shop' || G.state === 'card' || G.state === 'dlg' || G.state === 'loadout') return;
  UI.loFrom = G.state === 'pause' ? 'pause' : 'play';
  G.state = 'loadout'; UI.hideAll(); UI.show('s-loadout'); UI.hud(false); UI.clearBanner(); UI.renderLoadout();
  IN.fire = false; IN.mouseFire = false; AU.play('ui');
}
function closeLoadout() { AU.play('ui'); if (UI.loFrom === 'pause') setState('pause'); else setState('play'); }
function showEnding() {
  setState('end'); setMusic('title');
  const s = G.stats, m = s.time / 60;
  document.getElementById('end-stats').innerHTML = `用时 ${fmtTime(s.time)}　·　击杀 ${s.kills}　·　金币 ${s.coins}　·　阵亡 ${s.deaths} 次`;
  const rank = s.deaths === 0 && m < 45 ? 'SSS · 天津之光' : s.deaths <= 2 && m < 60 ? 'S · 泡面战神' : s.deaths <= 5 ? 'A · 煎饼果子侠' : 'B · 脆皮大学生';
  document.getElementById('end-rank').textContent = '评价：' + rank;
  try { localStorage.setItem('pmh_clear', '1'); } catch (e) { }
}
function onDead() {
  const p = G.p; let sub;
  if (G.mode === 'endless') {
    let best = 0; try { best = +localStorage.getItem('pmh_best') || 0; if (G.score > best) { best = G.score; localStorage.setItem('pmh_best', String(best)); } } catch (e) { }
    sub = `坚持到第 ${G.wave} 波　·　得分 ${G.score}　·　最佳 ${best}`;
  } else sub = pick(['黑江教把你送走了', '泡面泡汤了', '脆皮大学生，名不虚传', '期末考试替你来了']);
  document.getElementById('dead-sub').textContent = sub;
  setState('dead');
}
// ---------- 无尽 ----------
function startEndless() {
  G.mode = 'endless'; G.p = newPlayer(); resetStats(); G.wave = 0;
  G.lv = buildEndless(); clearWorld(); FX.reset(G.lv.len); G.lv.lock = true; G.cam = 0; G.waveActive = false;
  POST.bind(G.lv);
  setState('card'); UI.card('无尽模式', '无尽轮回', '看看你能撑多久'); setMusic('endless');
  after(1.5, nextWave);
}
function nextWave() {
  G.wave++; const lv = G.lv; lv.lock = true; G.eb.length = 0;
  applyScale();
  G.p.meds = Math.min(G.p.medMax, G.p.meds + 1);
  setState('play'); G.waveActive = true;
  if (G.wave % 5 === 0) {
    const pool = G.wave >= 10 ? ['hdd', 'diaomao', 'cod', 'huagou', 'yangpi', 'tankmom', 'zhenbu'] : ['hdd', 'diaomao', 'cod', 'huagou', 'yangpi'];
    const b = spawnBoss(pick(pool));
    b.maxhp = b.hp = Math.round(b.maxhp * 0.7);
  } else {
    UI.banner('第 ' + G.wave + ' 波', '黑江教增援'); AU.play('warn');
    const list = [], pool = ['melee', 'melee', 'melee', 'ranged', 'flyer', 'healer']; if (G.wave >= 3) pool.push('shield', 'bomber'); if (G.wave >= 5) pool.push('warlock', 'bomber');
    let n = 0; const budget = 6 + G.wave * 3;
    while (n < budget) { const t = pick(pool); list.push(t); n += t === 'melee' ? 1 : t === 'bomber' ? 1 : 2; }
    if (G.wave >= 3) list.push(pick(['elite_pot', 'elite_pre']));
    if (G.wave >= 7) list.push('elite_pre');
    list.forEach((t, i) => { G.pending++; after(i * 0.22, () => { G.pending--; spawnWave([{ t, n: 1 }], lv); }); });
  }
}

// ---------- 关卡逻辑 ----------
function storyLogic(lv, p) {
  while (lv.next < lv.trig.length && p.x > lv.trig[lv.next].x) {
    const t = lv.trig[lv.next++]; spawnWave(t.spawns, lv); AU.play('warn');
    if (t.say) { const a = t.say.split('：'); UI.banner(a[1] || a[0], a[1] ? a[0] : '精英怪出现', 2.2); }
  }
  if (lv.lock) return;
  G.barrierX = G.enemies.length > 0 ? (lv.next < lv.trig.length ? lv.trig[lv.next].x - 36 : lv.arenaX - 12) : null;
  if (!lv.bossSpawned && lv.next >= lv.trig.length && p.x > lv.arenaX + 50) {
    lv.bossSpawned = true; lv.lock = true; G.barrierX = null;
    for (const e of G.enemies) { e.dead = true; FX.smoke(e.x, e.y - 8, 4, '#8a3ad0', 6); }
    const go = () => { spawnBoss(lv.data.boss); setState('play'); };
    if (lv.data.bossIntro.length) { setState('dlg'); UI.dialog(lv.data.bossIntro, go); } else go();
  }
}
function endlessLogic() {
  if (G.waveActive && G.pending <= 0 && G.enemies.length === 0) { G.waveActive = false; G.score += G.wave * 200; after(1.6, nextWave); }
}
function updateCam(dt) {
  const p = G.p, lv = G.lv; if (!p) return;
  const minC = lv.lock ? lv.arenaX : 0, maxC = Math.max(0, lv.len - W);
  const target = clamp(p.x - W * 0.42 + p.dir * 24, minC, maxC);
  G.cam += (target - G.cam) * Math.min(1, dt * 7);
  G.cam = clamp(G.cam, Math.min(minC, maxC), maxC);
}

// ---------- 主更新 ----------
function clearEdges() { IN.jp = false; IN.gp = false; IN.up_ = false; IN.sp = false; IN.dp = false; IN.dashp = false; IN.tap = false; }
function update(dt) {
  const st = G.state;
  if (st === 'pause' || st === 'shop' || st === 'dlg' || st === 'loadout') { clearEdges(); return; }
  if (st === 'title' || st === 'end') {
    G.t += dt; if (st === 'title') G.cam = (G.t * 16) % Math.max(1, G.lv.len - W);
    FX.update(dt); clearEdges(); return;
  }
  if (FX.hitstop > 0) { FX.hitstop -= dt; if (FX.stopGap > 0) FX.stopGap -= dt; clearEdges(); return; }
  let wdt = dt; if (FX.slowT > 0) { FX.slowT -= dt; wdt *= 0.3; }
  G.t += wdt;
  for (let i = TIMERS.length - 1; i >= 0; i--) { const t = TIMERS[i]; t.t -= dt; if (t.t <= 0) { TIMERS.splice(i, 1); t.fn(); } }
  if (!G.p.dead) G.stats.time += wdt;
  updatePlayer(wdt); updateBullets(wdt); updateEnemies(wdt); updateEB(wdt); updateProjs(wdt); updateCars(wdt); updateObjs(wdt); updateZones(wdt); updatePickups(wdt);
  FX.update(wdt);
  if (G.comboT > 0) { G.comboT -= wdt; if (G.comboT <= 0) G.combo = 0; }
  const p = G.p, lv = G.lv;
  if (st === 'play') {
    if (p.dead) { if (p.deadT > 1.7) onDead(); }
    else if (G.mode === 'story') storyLogic(lv, p); else endlessLogic(lv, p);
  }
  updateCam(wdt);
  clearEdges();
}

// ---------- 渲染 ----------
function render(dt) {
  const g = GCTX, lv = G.lv; if (!lv) return;
  const s = FX.shakeAmt, cam = clamp(Math.round(G.cam + (s ? rnd(-s, s) : 0)), 0, Math.max(0, lv.len - W)), camY = s ? Math.round(rnd(-s, s) * 0.6) : 0;
  g.save(); g.translate(0, camY); g.imageSmoothingEnabled = false;
  drawBG(g, lv, cam, G.t);
  if (FX.decal) g.drawImage(FX.decal, -cam, 0);
  drawZones(g, cam); drawObjs(g, cam); drawPickups(g, cam); drawEnemies(g, cam);
  if (G.p) drawPlayer(g, cam);
  drawBullets(g, cam); drawEB(g, cam); drawProjs(g, cam);
  for (const c of G.cars) drawEvo(g, c.x - cam, c.y, c.dir, c.anim);
  FX.draw(g, cam); FX.drawGlow(g, cam); FX.drawAmb(g, cam, G.t);
  POST.drawFore(g, cam);
  if (G.barrierX != null) {
    const bx = Math.round(G.barrierX - cam);
    g.fillStyle = 'rgba(107,255,122,.25)'; g.fillRect(bx - 3, 0, 6, GROUND);
    g.fillStyle = (G.t * 10 | 0) % 2 ? '#6bff7a' : '#b6ff3a';
    for (let yy = 0; yy < GROUND; yy += 8) g.fillRect(bx - 1, yy + ((G.t * 40 | 0) % 8), 2, 4);
    const t = ptext('结界', 11, '#b6ff3a'); g.drawImage(t, Math.round(bx - t.width / 2), 80);
  }
  for (const e of G.enemies) {
    if (e.dead || e.hidden) continue;
    const ex = e.x - cam, ey = Math.round(clamp(e.y - 10, 46, 214));
    if (ex < -6) { g.fillStyle = '#ff3b5c'; g.fillRect(3, ey - 2, 2, 4); g.fillRect(5, ey - 1, 2, 2); g.fillRect(7, ey, 1, 1); }
    else if (ex > W + 6) { g.fillStyle = '#ff3b5c'; g.fillRect(W - 4, ey - 2, 2, 4); g.fillRect(W - 6, ey - 1, 2, 2); g.fillRect(W - 8, ey, 1, 1); }
  }
  g.restore();
  POST.apply(g, dt);
  TX.clearRect(0, 0, 960, 540); TX.save(); TX.scale(2, 2); FX.drawTexts(TX, cam); TX.restore();
  UI.update(dt);
}
function frame(ts) {
  requestAnimationFrame(frame);
  const raw = ts - lastTS, dt = Math.min(0.033, Math.max(0.001, raw / 1000)); lastTS = ts;
  POST.tick(raw);
  update(dt); render(dt);
}

// ---------- 输入 ----------
function togglePause() {
  if (G.state === 'play') { setState('pause'); AU.play('ui'); }
  else if (G.state === 'pause') { setState('play'); AU.play('ui'); }
}
function initInput() {
  const wrap = document.getElementById('wrap');
  const KEY = { KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right', KeyS: 'down', ArrowDown: 'down' };
  const JUMP = { KeyW: 1, ArrowUp: 1, Space: 1, KeyK: 1 };
  addEventListener('keydown', e => {
    AU.init();
    if (e.code === 'Tab' || e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault();
    if (G.state === 'dlg') { if (!e.repeat && (e.code === 'Space' || e.code === 'Enter' || e.code === 'KeyJ' || e.code === 'KeyK')) UI.nextDialog(); return; }
    if (e.code === 'KeyP' || e.code === 'Escape') { if (!e.repeat) { if (G.state === 'loadout') closeLoadout(); else togglePause(); } return; }
    if (e.code === 'Enter' && G.state === 'title') { startStory(); return; }
    if (e.repeat) return;
    if (KEY[e.code]) IN[KEY[e.code]] = true;
    if (JUMP[e.code]) { IN.jp = true; IN.jumpHeld = true; if (e.code === 'KeyW' || e.code === 'ArrowUp') IN.up = true; }
    switch (e.code) {
      case 'KeyJ': IN.fire = true; IN.aimMode = 'keys'; IN.tap = true; break;
      case 'KeyC': case 'KeyB': openLoadout(); break;
      case 'KeyG': { const s = POST.cycle(); UI.fxLabel(); if (G.state === 'play') UI.banner('画质：' + s, '按 G 切换 · 掉帧会自动降档', 1.4); AU.play('ui'); break; }
      case 'KeyL': IN.gp = true; break;
      case 'KeyF': case 'KeyI': IN.up_ = true; break;
      case 'KeyQ': case 'Tab': IN.sp = true; break;
      case 'ShiftLeft': case 'ShiftRight': case 'KeyE': IN.dashp = true; break;
      case 'KeyR': case 'KeyH': useMed(); break;
      case 'Digit1': if (G.p && G.p.weapons[0]) G.p.wcur = 0; break;
      case 'Digit2': if (G.p && G.p.weapons[1]) G.p.wcur = 1; break;
    }
  });
  addEventListener('keyup', e => {
    if (KEY[e.code]) IN[KEY[e.code]] = false;
    if (JUMP[e.code]) { IN.jumpHeld = false; if (e.code === 'KeyW' || e.code === 'ArrowUp') IN.up = false; }
    if (e.code === 'KeyJ') IN.fire = false;
  });
  const mpos = e => { const r = wrap.getBoundingClientRect(); IN.mouseX = (e.clientX - r.left) / r.width * W; IN.mouseY = (e.clientY - r.top) / r.height * H; };
  wrap.addEventListener('mousemove', e => { mpos(e); if (!isTouch) IN.aimMode = 'mouse'; });
  wrap.addEventListener('mousedown', e => {
    AU.init(); mpos(e); IN.aimMode = 'mouse';
    if (G.state !== 'play') return;
    if (e.button === 0) { IN.mouseFire = true; IN.tap = true; } else if (e.button === 2) IN.gp = true; else if (e.button === 1) { IN.dashp = true; e.preventDefault(); }
  });
  addEventListener('mouseup', e => { if (e.button === 0) IN.mouseFire = false; });
  wrap.addEventListener('contextmenu', e => e.preventDefault());
  wrap.addEventListener('wheel', () => { if (G.state === 'play') IN.sp = true; }, { passive: true });
  addEventListener('blur', () => { IN.left = IN.right = IN.up = IN.down = IN.fire = IN.mouseFire = IN.jumpHeld = false; });
  document.addEventListener('visibilitychange', () => { if (document.hidden && G.state === 'play') togglePause(); });
}
function initTouch() {
  isTouch = ('ontouchstart' in window) || navigator.maxTouchPoints > 0;
  if (!isTouch) return;
  document.getElementById('touch').classList.add('on');
  const tj = document.getElementById('tj'), jk = document.getElementById('tjk');
  let tid = null;
  const set = t => {
    const r = tj.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    let dx = (t.clientX - cx) / (r.width / 2), dy = (t.clientY - cy) / (r.height / 2); const m = Math.hypot(dx, dy);
    if (m > 1) { dx /= m; dy /= m; }
    jk.style.transform = `translate(${dx * r.width * 0.3}px, ${dy * r.height * 0.3}px)`;
    IN.left = dx < -0.3; IN.right = dx > 0.3; IN.up = dy < -0.45; IN.down = dy > 0.5;
    const upNow = dy < -0.72; if (upNow && !G.tjUp) IN.jp = true; G.tjUp = upNow; IN.jumpHeld = upNow;
  };
  const end = e => { for (const t of e.changedTouches) if (t.identifier === tid) { tid = null; jk.style.transform = ''; IN.left = IN.right = IN.up = IN.down = false; IN.jumpHeld = false; G.tjUp = false; } };
  tj.addEventListener('touchstart', e => { e.preventDefault(); AU.init(); const t = e.changedTouches[0]; tid = t.identifier; set(t); }, { passive: false });
  tj.addEventListener('touchmove', e => { e.preventDefault(); for (const t of e.changedTouches) if (t.identifier === tid) set(t); }, { passive: false });
  tj.addEventListener('touchend', end); tj.addEventListener('touchcancel', end);
  const btn = (id, down, up) => {
    const el = document.getElementById(id);
    el.addEventListener('touchstart', e => { e.preventDefault(); AU.init(); el.classList.add('act'); down(); }, { passive: false });
    const end = e => { e.preventDefault(); el.classList.remove('act'); if (up) up(); };
    el.addEventListener('touchend', end, { passive: false }); el.addEventListener('touchcancel', end, { passive: false });
  };
  btn('tb-fire', () => { IN.fire = true; IN.aimMode = 'auto'; }, () => { IN.fire = false; });
  btn('tb-jump', () => { IN.jp = true; IN.jumpHeld = true; }, () => { IN.jumpHeld = false; });
  btn('tb-dash', () => { IN.dashp = true; });
  btn('tb-med', () => { useMed(); });
  btn('tb-gren', () => { IN.gp = true; IN.aimMode = 'auto'; });
  btn('tb-ult', () => { IN.up_ = true; IN.aimMode = 'auto'; });
  btn('tb-swap', () => { IN.sp = true; });
  btn('tb-dive', () => { IN.dp = true; });
  addEventListener('touchstart', () => AU.init(), { passive: true });
}
function resize() { const w = document.getElementById('wrap'); w.style.fontSize = Math.max(8, w.clientWidth / 60) + 'px'; }

function init() {
  GCTX = document.getElementById('game').getContext('2d');
  TX = document.getElementById('txt').getContext('2d');
  buildSprites(); POST.init(); UI.init(); initInput(); initTouch();
  resize(); addEventListener('resize', resize);
  toTitle();
  requestAnimationFrame(ts => { lastTS = ts; requestAnimationFrame(frame); });
}
init();
