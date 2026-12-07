// ===== HUD / 菜单 / 对话 / 商店 =====
const UI = {
  e: {}, c: {}, bannerT: 0, speechT: 0, sp: null, dlg: null, dlgI: 0, dlgCb: null, shopCb: null, cat: '补给', curItems: [],
  init() {
    const ids = ['hud', 'h-vig', 'h-flash', 'h-main', 'h-hp', 'h-hp2', 'h-hptxt', 'h-coin', 'h-ulttxt', 'h-w0', 'h-w1', 'h-w0i', 'h-w1i', 'h-w0a', 'h-w1a',
      'h-e0', 'h-e1', 'h-e2', 'h-e0c', 'h-e1c', 'h-e2c', 'h-gi', 'h-gn', 'h-boss', 'h-bname', 'h-bhp', 'h-bhp2', 'h-bmk1', 'h-bmk2', 'h-lv', 'h-time', 'h-kill',
      'h-combo', 'h-comboN', 'h-comboL', 'h-banner', 'h-bn1', 'h-bn2', 'h-speech', 'dlg', 'dlg-who', 'dlg-text', 'shop-grid', 'shop-tabs', 'shop-coins', 'end-stats', 'end-rank', 'dead-sub', 'touch', 'tb-dive'];
    for (const id of ids) this.e[id] = document.getElementById(id);
    this.e.meds = document.getElementById('meds');
    this.medEls = this.e.meds ? Array.from(this.e.meds.querySelectorAll('.med')) : [];
    if (this.e.meds) { // 回血包：点图标回血，且不触发射击
      ['mousedown', 'touchstart', 'pointerdown'].forEach(t => this.e.meds.addEventListener(t, ev => ev.stopPropagation(), { passive: true }));
      this.e.meds.addEventListener('click', ev => { ev.stopPropagation(); AU.init(); useMed(); });
    }
    const on = (id, fn) => { const el = document.getElementById(id); if (el) el.addEventListener('click', ev => { ev.stopPropagation(); AU.init(); AU.play('ui'); fn(); }); };
    on('m-start', () => startStory()); on('m-endless', () => startEndless()); on('m-help', () => this.show('s-help'));
    const back = document.querySelector('#s-help .back'); if (back) back.addEventListener('click', () => this.show('s-title'));
    on('p-resume', togglePause); on('p-restart', restartLevel); on('p-quit', toTitle);
    on('d-retry', restartLevel); on('d-quit', toTitle);
    on('shop-go', () => this.closeShop());
    on('e-endless', startEndless); on('e-quit', toTitle);
    on('btn-pause', togglePause);
    on('btn-mute', () => { AU.setMute(!AU.muted); document.getElementById('btn-mute').textContent = AU.muted ? '✕' : '♪'; });
    this.e.dlg.addEventListener('click', () => { AU.init(); this.nextDialog(); });
    this.e['shop-tabs'].addEventListener('click', ev => { const c = ev.target.dataset.c; if (c) { this.cat = c; AU.play('ui'); this.renderShop(); } });
    this.e['shop-grid'].addEventListener('click', ev => { const el = ev.target.closest('.it'); if (el) this.buyItem(+el.dataset.i); });
  },
  show(id) { document.querySelectorAll('#ui .screen').forEach(s => s.classList.toggle('on', s.id === id)); },
  hideAll() { document.querySelectorAll('#ui .screen').forEach(s => s.classList.remove('on')); },
  text(id, v) { if (this.c[id] !== v) { this.c[id] = v; this.e[id].textContent = v; } },
  attr(id, k, v) { const key = id + k; if (this.c[key] !== v) { this.c[key] = v; this.e[id].setAttribute(k, v); } },
  hud(on) { this.e.hud.style.display = on ? 'block' : 'none'; if (this.e.meds) this.e.meds.classList.toggle('on', on); },
  banner(str, sub = '', dur = 1.7) { this.e['h-bn1'].textContent = str; this.e['h-bn2'].textContent = sub; this.bannerT = dur; this.c.bt = dur; },
  clearBanner() { this.bannerT = 0; this.e['h-banner'].setAttribute('opacity', 0); this.e['h-speech'].setAttribute('opacity', 0); this.speechT = 0; },
  speech(x, y, str, c = '#fff3d6') { this.e['h-speech'].textContent = str; this.e['h-speech'].setAttribute('fill', c); this.sp = { x, y }; this.speechT = 1.8; },
  card(num, name, sub) { document.getElementById('card-num').textContent = num; document.getElementById('card-name').textContent = name; document.getElementById('card-sub').textContent = sub; this.show('s-card'); },
  dialog(lines, cb) { this.dlg = lines; this.dlgI = 0; this.dlgCb = cb; this.e.dlg.classList.add('on'); this.renderLine(); },
  renderLine() {
    const [who, txt] = this.dlg[this.dlgI];
    this.e['dlg-who'].textContent = who; this.e['dlg-who'].className = who === '旁白' ? 'narr' : who === '泡面' ? '' : 'foe';
    this.e['dlg-text'].textContent = txt; AU.play('ui');
  },
  nextDialog() {
    if (!this.dlg) return;
    this.dlgI++;
    if (this.dlgI >= this.dlg.length) { this.dlg = null; this.e.dlg.classList.remove('on'); const cb = this.dlgCb; this.dlgCb = null; if (cb) cb(); }
    else this.renderLine();
  },
  openShop(cb) { this.shopCb = cb; this.cat = '补给'; this.show('s-shop'); this.renderShop(); },
  closeShop() { AU.play('ui'); const cb = this.shopCb; this.shopCb = null; if (cb) cb(); },
  renderShop() {
    const p = G.p, e = this.e;
    e['shop-coins'].textContent = '金币 ' + p.coins;
    e['shop-tabs'].innerHTML = ['补给', '武器', '装备', '手雷', '能力'].map(c => `<button class="${c === this.cat ? 'sel' : ''}" data-c="${c}">${c}</button>`).join('');
    this.curItems = shopItems().filter(i => i.cat === this.cat);
    e['shop-grid'].innerHTML = this.curItems.map((it, i) => `<div class="it ${(!it.can || p.coins < it.price) ? 'no' : ''}" data-i="${i}"><svg class="ic" viewBox="0 0 16 16"><use href="#i-${it.icon}"/></svg><div class="nm">${it.name}</div>${it.lv ? `<div class="lv">${it.lv}</div>` : ''}<div class="ds">${it.desc}</div><div class="pr ${p.coins < it.price ? 'no' : ''}">${it.price ? '¥ ' + it.price : '免费'}</div></div>`).join('');
  },
  buyItem(i) {
    const it = this.curItems[i], p = G.p; if (!it) return;
    if (!it.can || p.coins < it.price) { AU.play('deny'); return; }
    p.coins -= it.price; it.buy(); AU.play('buy'); this.renderShop();
  },
  update(dt) {
    const e = this.e, p = G.p;
    if (this.bannerT > 0) {
      this.bannerT -= dt; const a = clamp(this.bannerT / 0.3, 0, 1) * clamp((this.c.bt - this.bannerT) / 0.1, 0, 1);
      e['h-banner'].setAttribute('opacity', a.toFixed(2));
    }
    if (this.speechT > 0) {
      this.speechT -= dt; const s = this.sp;
      e['h-speech'].setAttribute('x', Math.round(clamp(s.x - G.cam, 46, W - 46))); e['h-speech'].setAttribute('y', Math.round(Math.max(34, s.y)));
      e['h-speech'].setAttribute('opacity', clamp(this.speechT / 0.3, 0, 1).toFixed(2));
    } else if (this.c.spOn !== 0) { e['h-speech'].setAttribute('opacity', 0); }
    e['h-flash'].setAttribute('opacity', clamp(FX.flashAmt, 0, 1).toFixed(2));
    if (FX.flashAmt > 0) e['h-flash'].setAttribute('fill', FX.flashCol);
    if (!p || !G.lv) return;
    const r = clamp(p.hp / p.maxhp, 0, 1);
    this.attr('h-hp', 'width', (122 * r).toFixed(1)); this.attr('h-hp2', 'width', (122 * r).toFixed(1));
    this.attr('h-hp', 'fill', r < 0.3 ? ((G.t * 6 | 0) % 2 ? '#ff3b5c' : '#ff9fb0') : '#ff3b5c');
    this.text('h-hptxt', 'HP ' + Math.max(0, Math.ceil(p.hp)) + '/' + p.maxhp);
    this.text('h-coin', String(p.coins));
    for (let i = 0; i < this.medEls.length; i++) this.medEls[i].classList.toggle('off', i >= p.meds);
    const wid = p.weapons[p.wcur], w = WEAPONS[wid];
    this.text('h-ulttxt', '大招: ' + (p.cds.ult <= 0 ? (wid === 'lip' ? '就绪(-1金币)' : '就绪') : p.cds.ult.toFixed(1) + 's'));
    for (let i = 0; i < 2; i++) {
      const id = p.weapons[i];
      this.attr('h-w' + i, 'opacity', id ? (i === p.wcur ? 1 : 0.6) : 0.2);
      if (id) { this.attr('h-w' + i + 'i', 'href', '#i-' + id); this.text('h-w' + i + 'a', WEAPONS[id].ammo ? String(p.ammo[id]) : '∞'); }
      else { this.attr('h-w' + i + 'i', 'href', '#i-evo'); this.text('h-w' + i + 'a', '-'); }
    }
    const eqs = ['couple', 'nike', 'muscle'];
    for (let i = 0; i < 3; i++) {
      const id = eqs[i], own = p.equip[id];
      this.attr('h-e' + i, 'opacity', own ? 1 : 0.25);
      let k = 0;
      if (own && id === 'couple') k = clamp(p.cds.couple / (20 * Math.pow(0.85, p.eqLvl.couple - 1)), 0, 1);
      if (own && id === 'muscle') k = p.cds.muscleOn > 0 ? 0 : clamp(p.cds.muscle / (30 * Math.pow(0.85, p.eqLvl.muscle - 1)), 0, 1);
      this.attr('h-e' + i + 'c', 'height', (11 * k).toFixed(1));
      this.attr('h-e' + i + 'c', 'fill', id === 'muscle' && p.cds.muscleOn > 0 ? '#7afcff' : '#000');
    }
    this.attr('h-gi', 'href', '#i-' + p.gren); this.text('h-gn', 'x' + p.grenCount);
    const b = G.boss;
    if (b && !b.dead) {
      this.attr('h-boss', 'opacity', 1); this.text('h-bname', b.name);
      const br = clamp(b.hp / b.maxhp, 0, 1);
      this.attr('h-bhp', 'width', (200 * br).toFixed(1)); this.attr('h-bhp2', 'width', (200 * br).toFixed(1));
      if (b.id === 'huagou') { this.attr('h-bmk1', 'x', 140 + 200 * 0.33); this.attr('h-bmk2', 'x', 140 + 200 * 0.66); }
      else if (b.phase >= 2) { this.attr('h-bmk1', 'x', 240); this.attr('h-bmk2', 'x', -10); }
      else { this.attr('h-bmk1', 'x', -10); this.attr('h-bmk2', 'x', -10); }
    } else this.attr('h-boss', 'opacity', 0);
    const lv = G.lv;
    this.text('h-lv', lv.endless ? '无尽 · 第 ' + G.wave + ' 波' : lv.data.num + ' ' + lv.data.name);
    this.text('h-time', G.mode === 'endless' ? '得分 ' + G.score : fmtTime(G.stats.time));
    this.text('h-kill', '击杀 ' + G.stats.kills);
    if (G.combo >= 3) {
      this.attr('h-combo', 'opacity', clamp(G.comboT / 0.5, 0, 1).toFixed(2)); this.text('h-comboN', 'x' + G.combo);
      this.text('h-comboL', G.combo >= 50 ? '血流成河' : G.combo >= 25 ? '割草中' : G.combo >= 10 ? '连杀' : '击杀');
    } else this.attr('h-combo', 'opacity', 0);
    const low = r < 0.3 && !p.dead ? 0.35 + Math.sin(G.t * 8) * 0.15 : 0;
    e['h-vig'].setAttribute('opacity', Math.max(low, p.inv > 0.45 ? 0.5 : 0).toFixed(2));
    this.attr('h-main', 'opacity', p.dead ? 0.4 : 1);
    if (e['tb-dive']) e['tb-dive'].style.display = p.equip.nike ? 'flex' : 'none';
  }
};
