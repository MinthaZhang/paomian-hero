// ===== HUD / 菜单 / 对话 / 商店 / 装备页面 =====
const UI = {
  e: {}, c: {}, bannerT: 0, speechT: 0, sp: null, dlg: null, dlgI: 0, dlgCb: null, shopCb: null, cat: '补给', curItems: [], loFrom: 'play', loSel: null,
  init() {
    const ids = ['hud', 'h-vig', 'h-flash', 'h-main', 'h-hp', 'h-hp2', 'h-hptxt', 'h-coin', 'h-ulttxt', 'h-crit', 'h-threat', 'h-w0', 'h-w1', 'h-w0i', 'h-w1i', 'h-w0a', 'h-w1a',
      'h-e0', 'h-e1', 'h-e2', 'h-e0i', 'h-e1i', 'h-e2i', 'h-e0c', 'h-e1c', 'h-e2c', 'h-gi', 'h-gn', 'h-boss', 'h-bname', 'h-bhp', 'h-bhp2', 'h-bmk1', 'h-bmk2', 'h-lv', 'h-time', 'h-kill',
      'h-combo', 'h-comboN', 'h-comboL', 'h-banner', 'h-bn1', 'h-bn2', 'h-speech', 'dlg', 'dlg-who', 'dlg-text', 'shop-grid', 'shop-tabs', 'shop-coins', 'shop-msg', 'end-stats', 'end-rank', 'dead-sub', 'touch', 'tb-dive',
      'lo-canvas', 'lo-list', 'lo-detail', 'lo-stats'];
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
    on('p-resume', togglePause); on('p-restart', restartLevel); on('p-quit', toTitle); on('p-loadout', openLoadout);
    on('m-fx', () => { POST.cycle(); this.fxLabel(); }); on('p-fx', () => { POST.cycle(); this.fxLabel(); });
    this.fxLabel();
    on('d-retry', restartLevel); on('d-quit', toTitle);
    on('shop-go', () => this.closeShop()); on('shop-loadout', openLoadout);
    on('e-endless', startEndless); on('e-quit', toTitle);
    on('btn-pause', togglePause); on('btn-loadout', openLoadout);
    on('btn-mute', () => { AU.setMute(!AU.muted); document.getElementById('btn-mute').textContent = AU.muted ? '✕' : '♪'; });
    on('lo-close', closeLoadout);
    this.e.dlg.addEventListener('click', () => { AU.init(); this.nextDialog(); });
    this.e['shop-tabs'].addEventListener('click', ev => { const c = ev.target.dataset.c; if (c) { this.cat = c; AU.play('ui'); this.renderShop(); } });
    this.e['shop-grid'].addEventListener('click', ev => {
      const el = ev.target.closest('.it'); if (!el) return;
      const b = ev.target.closest('[data-act]'); this.buyItem(+el.dataset.i, b ? b.dataset.act : null);
    });
    this.e['lo-list'].addEventListener('click', ev => { const el = ev.target.closest('.loit'); if (el) { this.loSel = { k: el.dataset.k, id: el.dataset.id }; AU.play('ui'); this.renderLoadout(); } });
    this.e['lo-detail'].addEventListener('click', ev => { const b = ev.target.closest('[data-act]'); if (b) this.loadoutAct(b.dataset.act); });
  },
  show(id) { document.querySelectorAll('#ui .screen').forEach(s => s.classList.toggle('on', s.id === id)); },
  fxLabel() { const s = '画质：' + POST.label(); for (const id of ['m-fx', 'p-fx']) { const el = document.getElementById(id); if (el) el.textContent = s; } },
  hideAll() { document.querySelectorAll('#ui .screen').forEach(s => s.classList.remove('on')); },
  text(id, v) { if (this.c[id] !== v) { this.c[id] = v; this.e[id].textContent = v; } },
  attr(id, k, v) { const key = id + k; if (this.c[key] !== v) { this.c[key] = v; this.e[id].setAttribute(k, v); } },
  hud(on) { this.e.hud.style.display = on ? 'block' : 'none'; if (this.e.meds) this.e.meds.classList.toggle('on', on); const b = document.getElementById('btn-loadout'); if (b) b.style.display = on ? 'block' : 'none'; },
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
  // ---------- 商店 ----------
  openShop(cb) { this.shopCb = cb; this.cat = '补给'; this.show('s-shop'); this.renderShop(); },
  closeShop() { AU.play('ui'); const cb = this.shopCb; this.shopCb = null; if (cb) cb(); },
  renderShop() {
    const p = G.p, e = this.e;
    e['shop-coins'].textContent = '金币 ' + p.coins;
    e['shop-tabs'].innerHTML = ['补给', '武器', '装备', '手雷', '能力'].map(c => `<button class="${c === this.cat ? 'sel' : ''}" data-c="${c}">${c}</button>`).join('');
    this.curItems = shopItems().filter(i => i.cat === this.cat);
    e['shop-grid'].innerHTML = this.curItems.map((it, i) => {
      const no = !it.can || p.coins < it.price;
      const btns = it.btns ? `<div class="sl">${it.btns.map(b => `<span data-act="${b.a}" class="${b.sel ? 'sel' : ''} ${b.no ? 'no' : ''}">${b.t}</span>`).join('')}</div>` : '';
      return `<div class="it ${no ? 'no' : ''} ${it.own ? 'own' : ''}" data-i="${i}"><svg class="ic" viewBox="0 0 16 16"><use href="#i-${it.icon}"/></svg><div class="nm">${it.name}</div>${it.lv ? `<div class="lv">${it.lv}</div>` : ''}<div class="ds">${it.desc}</div>${btns}<div class="pr ${p.coins < it.price ? 'no' : ''}">${it.price ? '¥ ' + it.price : (it.btns ? '&nbsp;' : '免费')}</div></div>`;
    }).join('');
  },
  buyItem(i, act) {
    const it = this.curItems[i], p = G.p; if (!it) return;
    if (act) { // 按钮：升级 / 主副手 / 装备卸下 / 换手雷
      if (act === 'up') { // 升级价格记在 upPrice 上（卡片本身的 price 是 0，不能拿来扣费）
        const pr = it.upPrice || 0;
        if (!it.can || p.coins < pr) { AU.play('deny'); this.shopMsg('金币不够，升级失败'); return; }
        p.coins -= pr; it.buy(); AU.play('buy'); this.shopMsg(`已升级：${it.name}　-${pr} 金币`);
      }
      else if (shopAct(p, it, act)) AU.play('ui'); else AU.play('deny');
      this.renderShop(); return;
    }
    if (it.btns) return; // 有按钮的卡片：点卡片本身不触发购买
    if (!it.can || p.coins < it.price) { AU.play('deny'); this.shopMsg('金币不够，买不了'); return; }
    p.coins -= it.price; it.buy(); AU.play('buy');
    this.shopMsg(it.price ? `已购买：${it.name}　-${it.price} 金币` : `已获得：${it.name}`);
    this.renderShop();
  },
  shopMsg(s) { const el = this.e['shop-msg']; if (!el) return; el.textContent = s; clearTimeout(this.msgT); this.msgT = setTimeout(() => { el.textContent = ''; }, 2600); },
  // ---------- 装备页面 ----------
  renderLoadout() {
    const p = G.p, e = this.e; if (!p) return;
    // 角色形象
    const cv = e['lo-canvas'], g = cv.getContext('2d');
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height);
    g.imageSmoothingEnabled = false;
    g.fillStyle = '#1a1026'; g.fillRect(0, 0, cv.width, cv.height);
    g.fillStyle = '#2a1d44'; g.fillRect(0, cv.height - 26, cv.width, 26);
    g.fillStyle = '#4a3a70'; g.fillRect(0, cv.height - 26, cv.width, 3);
    const keep = { a: p.aimA, f: p.face, r: p.recoil };
    p.aimA = 0; p.face = 1; p.recoil = 0;
    g.save(); g.translate(cv.width / 2 - 4, cv.height - 26); g.scale(5, 5);
    drawSpr(g, SPR.hero_stand, 0, 0); drawHeld(g, p, 0, 0);
    g.restore();
    p.aimA = keep.a; p.face = keep.f; p.recoil = keep.r;
    e['lo-stats'].innerHTML = `生命 <b>${Math.ceil(p.hp)}/${p.maxhp}</b>　暴击率 <b>${Math.round(critRate(p) * 100)}%</b>　暴击伤害 <b>×${critMul(p).toFixed(2)}</b><br>手雷 <b>${p.grenCount}/${p.grenMax}</b>　技能冷却 <b>×${cdMul(p).toFixed(2)}</b>　减伤 <b>${Math.round(dmgRed(p) * 100)}%</b><br>战力 <b>${powerOf(p).toFixed(1)}</b>　敌人强度 <b>×${G.hpMul.toFixed(1)}</b>（随你的战力上涨）`;
    // 列表
    const sel = this.loSel || (this.loSel = { k: 'weapon', id: p.weapons[p.wcur] });
    const tile = (k, id, on, name) => `<div class="loit ${sel.k === k && sel.id === id ? 'sel' : ''} ${on ? 'on' : ''}" data-k="${k}" data-id="${id}"><svg viewBox="0 0 16 16"><use href="#i-${id}"/></svg><span>${name}</span>${on ? '<i>装备中</i>' : ''}</div>`;
    let h = '<h3>武器（可带 2 把）</h3>';
    for (const id of WORDER) if (p.owned[id]) h += tile('weapon', id, p.weapons.includes(id), WEAPONS[id].name);
    h += '<h3>装备（可带 3 件）</h3>';
    for (const id of EORDER) if (p.ownedEq[id]) h += tile('equip', id, p.equip[id], EQUIPS[id].name);
    h += '<h3>手雷（带 1 种）</h3>';
    for (const id in GRENS) if (p.grenOwned[id]) h += tile('gren', id, p.gren === id, GRENS[id].name);
    e['lo-list'].innerHTML = h;
    // 详情
    const d = itemDetail(sel.k, sel.id);
    if (!d) { e['lo-detail'].innerHTML = '<div class="dim">点左边任意装备查看详情</div>'; return; }
    let acts = '';
    if (d.act === 'carry') acts = `<div class="sl"><span data-act="s0" class="${p.weapons[0] === sel.id ? 'sel' : ''}">${p.weapons[0] === sel.id ? '主手 ✓' : '放主手'}</span><span data-act="s1" class="${p.weapons[1] === sel.id ? 'sel' : ''}">${p.weapons[1] === sel.id ? '副手 ✓' : '放副手'}</span></div>`;
    else if (d.act === 'toggle') {
      const on = p.equip[sel.id], free = p.equipSlots.indexOf(null) >= 0;
      acts = `<div class="sl"><span data-act="tg" class="${on ? 'sel' : free ? '' : 'no'}">${on ? '卸下' : free ? '装备' : '槽满（先卸下一件）'}</span></div>`;
    }
    else if (d.act === 'gren') acts = `<div class="sl"><span data-act="gren">${d.actTxt}</span></div>`;
    e['lo-detail'].innerHTML = `<svg class="ic" viewBox="0 0 16 16"><use href="#i-${d.icon}"/></svg><div class="nm">${d.name}</div><div class="tag">${d.tag}</div>${d.lines.map(l => `<div class="ln">${l}</div>`).join('')}${acts}`;
  },
  loadoutAct(act) {
    const p = G.p, s = this.loSel; if (!p || !s) return;
    const it = s.k === 'weapon' ? { wid: s.id } : s.k === 'equip' ? { eid: s.id } : { gid: s.id };
    if (shopAct(p, it, act)) { AU.play('ui'); this.renderLoadout(); } else AU.play('deny');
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
    const wid = p.weapons[p.wcur];
    this.text('h-crit', '暴击 ' + Math.round(critRate(p) * 100) + '%');
    this.text('h-ulttxt', '大招: ' + (p.cds.silence > 0 ? '被封印' : p.cds.ult <= 0 ? '就绪' : p.cds.ult.toFixed(1) + 's'));
    this.attr('h-ulttxt', 'fill', p.cds.silence > 0 ? '#ff6b7f' : p.cds.ult <= 0 ? '#5bff6a' : '#d8cfe6');
    for (let i = 0; i < 2; i++) {
      const id = p.weapons[i];
      this.attr('h-w' + i, 'opacity', id ? (i === p.wcur ? 1 : 0.6) : 0.2);
      if (id) { this.attr('h-w' + i + 'i', 'href', '#i-' + id); this.text('h-w' + i + 'a', '∞'); }
      else { this.attr('h-w' + i + 'i', 'href', '#i-evo'); this.text('h-w' + i + 'a', '-'); }
    }
    for (let i = 0; i < 3; i++) {
      const id = p.equipSlots[i];
      this.attr('h-e' + i, 'opacity', id ? 1 : 0.25);
      this.attr('h-e' + i + 'i', 'href', id ? '#i-' + id : '#i-none');
      let k = 0;
      if (id === 'couple') k = clamp(p.cds.couple / (20 * Math.pow(0.85, p.eqLvl.couple - 1) * cdMul(p)), 0, 1);
      if (id === 'muscle') k = p.cds.muscleOn > 0 ? 0 : clamp(p.cds.muscle / (30 * Math.pow(0.85, p.eqLvl.muscle - 1) * cdMul(p)), 0, 1);
      this.attr('h-e' + i + 'c', 'height', (11 * k).toFixed(1));
      this.attr('h-e' + i + 'c', 'fill', id === 'muscle' && p.cds.muscleOn > 0 ? '#7afcff' : '#000');
    }
    this.attr('h-gi', 'href', '#i-' + p.gren); this.text('h-gn', 'x' + p.grenCount);
    const b = G.boss;
    if (b && !b.dead) {
      this.attr('h-boss', 'opacity', 1); this.text('h-bname', b.name);
      const br = clamp(b.hp / b.maxhp, 0, 1);
      this.attr('h-bhp', 'width', (200 * br).toFixed(1)); this.attr('h-bhp2', 'width', (200 * br).toFixed(1));
      if (b.id === 'huagou' || b.id === 'zhenbu') { this.attr('h-bmk1', 'x', 140 + 200 * 0.33); this.attr('h-bmk2', 'x', 140 + 200 * 0.66); }
      else if (b.phase >= 2) { this.attr('h-bmk1', 'x', 240); this.attr('h-bmk2', 'x', -10); }
      else { this.attr('h-bmk1', 'x', -10); this.attr('h-bmk2', 'x', -10); }
    } else this.attr('h-boss', 'opacity', 0);
    const lv = G.lv;
    this.text('h-lv', lv.endless ? '无尽 · 第 ' + G.wave + ' 波' : lv.data.num + ' ' + lv.data.name);
    this.text('h-time', G.mode === 'endless' ? '得分 ' + G.score : fmtTime(G.stats.time));
    this.text('h-kill', '击杀 ' + G.stats.kills);
    this.text('h-threat', '敌人强度 ×' + G.hpMul.toFixed(1));
    if (G.combo >= 3) {
      this.attr('h-combo', 'opacity', clamp(G.comboT / 0.5, 0, 1).toFixed(2)); this.text('h-comboN', 'x' + G.combo);
      this.text('h-comboL', G.combo >= 50 ? '血流成河' : G.combo >= 25 ? '割草中' : G.combo >= 10 ? '连杀' : '击杀');
    } else this.attr('h-combo', 'opacity', 0);
    const low = r < 0.3 && !p.dead ? 0.35 + Math.sin(G.t * 8) * 0.15 : 0;
    e['h-vig'].setAttribute('opacity', Math.max(low, p.inv > 0.45 ? 0.5 : 0).toFixed(2));
    this.attr('h-main', 'opacity', p.dead ? 0.4 : 1);
    if (e['tb-dive']) e['tb-dive'].style.display = (p.equip.nike && p.ownedEq.nike) ? 'flex' : 'none';
  }
};
