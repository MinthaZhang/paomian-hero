// ===== 泡面英雄 · 基础工具与音频 =====
const W = 480, H = 270, GROUND = 226;
const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
const rndi = (a, b) => Math.floor(rnd(a, b + 1));
const pick = a => a[Math.floor(Math.random() * a.length)];
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const dist = (x1, y1, x2, y2) => Math.hypot(x2 - x1, y2 - y1);
const chance = p => Math.random() < p;
const fmtTime = s => { const m = Math.floor(s / 60), ss = Math.floor(s % 60); return (m < 10 ? '0' : '') + m + ':' + (ss < 10 ? '0' : '') + ss; };
const mkCanvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

// ---------- 音频（WebAudio 合成，无外部资源） ----------
const AU = (() => {
  let ctx = null, master = null, mg = null, muted = false, timer = null, track = null, step = 0, nb = null, pending = null;
  const N = n => 440 * Math.pow(2, (n - 69) / 12);
  function init() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      master = ctx.createGain(); master.gain.value = 0.5; master.connect(ctx.destination);
      mg = ctx.createGain(); mg.gain.value = 0.5; mg.connect(master);
      if (pending != null) { const n = pending; pending = null; music(n); }
    } catch (e) { ctx = null; }
  }
  function tone(f, dur, type = 'square', vol = 0.2, slide = 0, delay = 0, dest = null) {
    if (!ctx || muted) return;
    const t = ctx.currentTime + delay, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, f + slide), t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(dest || master); o.start(t); o.stop(t + dur + 0.02);
  }
  function noise(dur, vol = 0.3, fc = 1200, slide = 0, delay = 0, type = 'lowpass', dest = null) {
    if (!ctx || muted) return;
    if (!nb) { nb = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    const t = ctx.currentTime + delay, s = ctx.createBufferSource(); s.buffer = nb; s.loop = true;
    const f = ctx.createBiquadFilter(); f.type = type; f.frequency.setValueAtTime(fc, t);
    if (slide) f.frequency.exponentialRampToValueAtTime(Math.max(40, fc + slide), t + dur);
    const g = ctx.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    s.connect(f); f.connect(g); g.connect(dest || master); s.start(t); s.stop(t + dur + 0.02);
  }
  const S = {
    lip() { tone(980, 0.05, 'square', 0.11, -350); noise(0.03, 0.07, 5000, 0, 0, 'highpass'); },
    soup() { tone(320, 0.1, 'triangle', 0.2, -160); noise(0.07, 0.1, 900); },
    car() { tone(1300, 0.03, 'square', 0.07, -250); },
    beam() { tone(1900, 0.05, 'sawtooth', 0.035, -300); },
    keys() { noise(0.05, 0.13, 3200, -1200, 0, 'highpass'); tone(240, 0.04, 'square', 0.06, -80); },
    bread() { tone(180, 0.16, 'triangle', 0.16, 120); noise(0.12, 0.1, 700, 600); },
    crit() { tone(1400, 0.05, 'square', 0.11, 500); noise(0.05, 0.12, 4000, 0, 0, 'highpass'); },
    reflect() { tone(520, 0.06, 'square', 0.08, -260); },
    confuse() { tone(700, 0.08, 'sine', 0.1, -200); tone(520, 0.12, 'sine', 0.1, 200, 0.08); },
    fog() { noise(0.9, 0.22, 500, 900); tone(300, 0.6, 'sine', 0.12, -160); },
    scan() { tone(900, 0.3, 'sawtooth', 0.1, 700); },
    fail() { [64, 61, 58].forEach((n, i) => tone(N(n), 0.18, 'square', 0.12, 0, i * 0.12)); },
    hit() { noise(0.04, 0.11, 2600); },
    kill() { noise(0.09, 0.2, 900, -500); tone(190, 0.09, 'square', 0.09, -120); },
    explode() { noise(0.55, 0.5, 800, -650); tone(95, 0.4, 'sine', 0.4, -60); },
    boom() { noise(0.28, 0.34, 1000, -550); tone(120, 0.2, 'sine', 0.25, -50); },
    coin() { tone(1320, 0.05, 'square', 0.08); tone(1760, 0.09, 'square', 0.08, 0, 0.05); },
    pickup() { tone(660, 0.06, 'square', 0.1); tone(990, 0.09, 'square', 0.1, 0, 0.06); },
    jump() { tone(330, 0.11, 'square', 0.08, 300); },
    dash() { noise(0.16, 0.2, 1800, 2400, 0, 'bandpass'); tone(620, 0.09, 'square', 0.06, 380); },
    hurt() { tone(210, 0.22, 'sawtooth', 0.22, -130); noise(0.1, 0.15, 700); },
    laser() { tone(1500, 0.5, 'sawtooth', 0.18, -1250); noise(0.45, 0.2, 3200, -2600); },
    splash() { noise(0.7, 0.3, 500, 500); tone(200, 0.3, 'triangle', 0.15, -120); },
    engine() {
      tone(90, 1.1, 'sawtooth', 0.28, 260); noise(1.0, 0.18, 400, 900);
      const r = [76, 76, 74, 76, 79, 76, 74, 71, 76, 76, 74, 76, 81, 79, 76, 74];
      r.forEach((n, i) => tone(N(n), 0.09, 'square', 0.1, 0, i * 0.085));
    },
    ui() { tone(880, 0.04, 'square', 0.08); },
    buy() { tone(988, 0.05, 'square', 0.1); tone(1319, 0.05, 'square', 0.1, 0, 0.05); tone(1760, 0.1, 'square', 0.1, 0, 0.1); },
    deny() { tone(160, 0.16, 'square', 0.13, -30); },
    roar() { tone(85, 0.7, 'sawtooth', 0.32, -45); noise(0.6, 0.28, 320); },
    warn() { tone(700, 0.09, 'square', 0.1); tone(700, 0.09, 'square', 0.1, 0, 0.14); },
    zap() { noise(0.22, 0.18, 5000, 0, 0, 'highpass'); tone(95, 0.2, 'sawtooth', 0.1); },
    heal() { tone(523, 0.1, 'sine', 0.2); tone(784, 0.16, 'sine', 0.2, 0, 0.1); },
    slam() { tone(70, 0.3, 'sine', 0.5, -30); noise(0.3, 0.35, 500, -300); },
    warn2() { tone(1200, 0.05, 'square', 0.09); tone(900, 0.05, 'square', 0.09, 0, 0.06); },
    fan() { noise(0.35, 0.16, 1400, 900); },
    step() { noise(0.02, 0.03, 3000, 0, 0, 'highpass'); },
    win() { [72, 76, 79, 84, 88, 91].forEach((n, i) => tone(N(n), 0.16, 'square', 0.12, 0, i * 0.1)); },
    lose() { [67, 63, 60, 55].forEach((n, i) => tone(N(n), 0.3, 'sawtooth', 0.14, 0, i * 0.22)); },
    crush() { noise(0.12, 0.25, 1500, -900); tone(140, 0.1, 'square', 0.12, -60); },
    whip() { noise(0.12, 0.16, 3500, -2000, 0, 'highpass'); }
  };
  function play(name) { if (!ctx) return; const f = S[name]; if (f) f(); }

  // ---- 背景音乐：极简音序器 ----
  const TR = {
    title: { bpm: 118, root: 45, sc: [0, 2, 3, 5, 7, 8, 10], bass: [0, null, 0, null, 5, null, 3, null, 0, null, 0, null, 7, null, 5, null], lead: [12, null, 15, null, 19, null, 15, 17, 19, null, 22, null, 19, null, 15, 14], dr: 'x.h.s.h.x.h.s.hh' },
    campus: { bpm: 138, root: 45, sc: [0, 2, 3, 5, 7, 8, 10], bass: [0, 0, null, 0, null, 0, 5, null, 0, 0, null, 0, null, 3, 5, null], lead: [12, 15, 19, 15, 17, 15, 12, null, 10, 12, 15, 12, 14, null, 10, null], dr: 'x.hhs.hhx.hhs.hh' },
    disco: { bpm: 128, root: 48, sc: [0, 2, 3, 5, 7, 8, 10], bass: [0, 0, 12, 0, 0, 0, 12, 0, 5, 5, 17, 5, 7, 7, 19, 7], lead: [12, null, 15, 12, 19, null, 15, 12, 17, null, 15, 12, 14, null, 12, 10], dr: 'x.hhs.hhx.hhs.hh' },
    army: { bpm: 152, root: 43, sc: [0, 2, 3, 5, 7, 9, 10], bass: [0, null, null, 0, null, null, 0, null, 5, null, null, 5, null, null, 4, null], lead: [12, null, 12, 12, null, 15, null, 12, 19, null, 17, null, 15, null, 14, 12], dr: 'x.s.x.s.x.s.x.ss' },
    cult: { bpm: 142, root: 41, sc: [0, 1, 3, 5, 7, 8, 10], bass: [0, 0, null, 0, 0, null, 1, null, 0, 0, null, 0, 3, null, 1, null], lead: [12, null, null, 13, null, null, 15, null, 19, null, 18, null, 15, null, 13, 12], dr: 'x..h..s.x..h.ss.' },
    boss: { bpm: 172, root: 45, sc: [0, 2, 3, 5, 7, 8, 10], bass: [0, 0, 0, 12, 0, 0, 0, 12, 5, 5, 5, 17, 7, 7, 7, 19], lead: [24, 19, 15, 19, 24, 19, 15, 19, 22, 19, 15, 19, 20, 19, 15, 12], dr: 'x.hhs.hhx.hhs.hh' },
    endless: { bpm: 160, root: 43, sc: [0, 2, 3, 5, 7, 8, 10], bass: [0, 0, 12, 0, 0, 0, 12, 0, 3, 3, 15, 3, 5, 5, 17, 5], lead: [12, 15, 19, 24, 19, 15, 12, 15, 19, 22, 19, 15, 14, 15, 17, 19], dr: 'x.hhs.hhx.hhs.hh' },
    lab: { bpm: 146, root: 47, sc: [0, 2, 3, 5, 7, 8, 11], bass: [0, null, 0, 7, null, 0, 5, null, 0, null, 0, 7, null, 3, 5, null], lead: [12, 15, null, 19, 18, 15, null, 12, 14, null, 15, 19, null, 22, 19, null], dr: 'x.h.s.h.x.h.s.hh' },
    plaza: { bpm: 132, root: 45, sc: [0, 2, 4, 5, 7, 9, 11], bass: [0, 0, null, 4, 5, 5, null, 7, 0, 0, null, 4, 5, 7, null, 9], lead: [12, null, 16, 19, null, 16, 14, null, 12, null, 16, 19, 21, null, 19, null], dr: 'x.hhs.hhx.hhs.hh' }
  };
  function tick() {
    if (!ctx || !track || muted) return;
    const i = step % 16, deg = d => { const o = Math.floor(d / 7), s = ((d % 7) + 7) % 7; return N(track.root + track.sc[s] + o * 12); };
    if (track.bass[i] != null) tone(deg(track.bass[i]), 0.14, 'triangle', 0.5, 0, 0, mg);
    if (track.lead[i] != null) tone(deg(track.lead[i]), 0.12, 'square', 0.16, 0, 0, mg);
    const d = track.dr[i];
    if (d === 'x') tone(130, 0.1, 'sine', 0.6, -90, 0, mg);
    else if (d === 's') noise(0.09, 0.3, 1900, 0, 0, 'bandpass', mg);
    else if (d === 'h') noise(0.03, 0.12, 6000, 0, 0, 'highpass', mg);
    step++;
  }
  function music(name) {
    pending = name;
    if (!ctx) return;
    if (timer) { clearInterval(timer); timer = null; }
    if (!name || !TR[name]) { track = null; return; }
    track = TR[name]; step = 0;
    timer = setInterval(tick, 60000 / track.bpm / 4);
  }
  function setMute(m) { muted = m; if (master) master.gain.value = m ? 0 : 0.5; }
  return { init, play, tone, noise, music, setMute, get muted() { return muted; } };
})();
