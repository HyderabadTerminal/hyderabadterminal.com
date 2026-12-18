/* 1more — portrait TV menu board */
(() => {
  'use strict';
  /* --- compatibility for older TV browsers (Chrome < 84) --- */
  if (Element.prototype.animate && !Element.prototype.getAnimations) {
    const orig = Element.prototype.animate;
    Element.prototype.animate = function (k, o) {
      const a = orig.call(this, k, o);
      const list = this.__anims || (this.__anims = []);
      list.push(a); if (list.length > 30) list.splice(0, list.length - 30);
      return a;
    };
    Element.prototype.getAnimations = function () { return (this.__anims || []).slice(); };
  }
  const finished = (a) => (a && a.finished) ? a.finished.catch(() => {}) :
    new Promise((r) => { if (!a) return r(); a.onfinish = r; a.oncancel = r; });
  // ?debug shows errors on screen (handy on a TV with no console)
  if (/[?&]debug/.test(location.search)) {
    const box = document.createElement('pre');
    box.style.cssText = 'position:fixed;left:0;top:0;right:0;z-index:99999;margin:0;padding:10px;font:14px monospace;color:#fff;background:rgba(160,0,0,.85);white-space:pre-wrap;max-height:40vh;overflow:hidden';
    box.textContent = navigator.userAgent + '\n';
    const log = (m) => { box.textContent += m + '\n'; if (!box.parentNode) document.body.appendChild(box); };
    addEventListener('error', (e) => log('ERR ' + e.message + ' @' + e.lineno));
    addEventListener('unhandledrejection', (e) => log('REJ ' + (e.reason && (e.reason.stack || e.reason.message) || e.reason)));
    addEventListener('DOMContentLoaded', () => document.body.appendChild(box));
  }
  const W = 1080, H = 1920;
  const qs = new URLSearchParams(location.search);
  const DWELL = (+qs.get('dwell') || 8) * 1000;              // seconds per dish
  const INTRO_EVERY = (+qs.get('logoEvery') || 300) * 1000;  // logo visual every 5 min
  const $ = (s) => document.querySelector(s);
  // Lite mode: lighter effects for TV hardware. Auto on TVs / weak devices; force with ?lite=1 or ?lite=0
  const LITE = qs.has('lite') ? qs.get('lite') !== '0' :
    (/SMART-?TV|SmartTV|Tizen|Web0S|webOS|NetCast|BRAVIA|AFT[A-Z]|CrKey|GoogleTV|Android TV|AndroidTV|HbbTV|Opera TV|; TV|MiTV|Hisense|VIDAA|Roku/i.test(navigator.userAgent)
      || (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4)
      || (navigator.deviceMemory && navigator.deviceMemory <= 2));
  if (LITE) document.documentElement.classList.add('lite');
  const noFilter = (kfs) => LITE ? kfs.map((k) => { const c = Object.assign({}, k); delete c.filter; return c; }) : kfs;
  const stage = $('#stage');
  const rnd = (a, b) => a + Math.random() * (b - a);
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  /* ===================== fit / rotate ===================== */
  // ?rotate=auto (default: rotate 90° when the screen reports landscape), 0, 90, -90, 180
  let rotPref = qs.get('rotate') || localStorage.getItem('rotate') || 'auto';
  function fit() {
    const vw = innerWidth, vh = innerHeight;
    let deg = rotPref === 'auto' ? (vw > vh ? 90 : 0) : (parseInt(rotPref, 10) || 0);
    const side = Math.abs(deg) % 180 === 90;
    const aw = side ? vh : vw, ah = side ? vw : vh;
    const s = Math.min(aw / W, ah / H);
    stage.style.transform = `translate(-50%,-50%) rotate(${deg}deg) scale(${s})`;
  }
  addEventListener('resize', fit);
  document.addEventListener('fullscreenchange', fit);
  fit();

  /* ===================== full screen ===================== */
  const hint = $('#fsHint');
  const isFS = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
  function goFullscreen() {
    const el = document.documentElement;
    const req = el.requestFullscreen || el.webkitRequestFullscreen;
    if (!isFS() && req) {
      try {
        const p = req.call(el, { navigationUI: 'hide' });
        if (p && p.then) p.then(lockPortrait).catch(() => {});
      } catch (e) {}
    } else lockPortrait();
  }
  function lockPortrait() {
    try { screen.orientation && screen.orientation.lock && screen.orientation.lock('portrait').catch(() => {}); } catch (e) {}
  }
  function updateHint() { hint.classList.toggle('hide', isFS() || hintDismissed); }
  let hintDismissed = false;
  setTimeout(() => { hintDismissed = true; updateHint(); }, 15000);
  document.addEventListener('fullscreenchange', updateHint);
  goFullscreen(); // works in kiosk / app mode; otherwise the first tap or key press does it
  updateHint();
  ['pointerdown', 'keydown', 'touchend'].forEach((ev) =>
    addEventListener(ev, () => { if (!isFS()) goFullscreen(); }, { passive: true }));

  // show cursor briefly on mouse move
  let curT;
  addEventListener('mousemove', () => {
    document.body.classList.add('show-cursor');
    clearTimeout(curT); curT = setTimeout(() => document.body.classList.remove('show-cursor'), 2500);
  });

  // keep the screen awake
  let wakeLock = null;
  async function keepAwake() {
    try { if ('wakeLock' in navigator && document.visibilityState === 'visible') wakeLock = await navigator.wakeLock.request('screen'); } catch (e) {}
  }
  document.addEventListener('visibilitychange', keepAwake);
  keepAwake();

  // reload once a day at ~4 AM to pick up menu changes
  (function scheduleReload() {
    const n = new Date(), t = new Date(n); t.setHours(4, 0, 0, 0); if (t <= n) t.setDate(t.getDate() + 1);
    setTimeout(() => location.reload(), t - n);
  })();

  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }

  /* ===================== data ===================== */
  const CATS = window.MENU;
  const SEQ = [];
  CATS.forEach((c, ci) => c.items.forEach((it, ii) => { it.ci = ci; it.ii = ii; if (it.img) { it.si = SEQ.length; SEQ.push(it); } }));
  const src = (it) => `img/${it.img}.webp`;
  const thumb = (it) => `img/${it.img}-t.webp`;
  const cache = new Map();
  function load(url) {
    if (!cache.has(url)) cache.set(url, new Promise((res) => {
      const im = new Image(); im.decoding = 'async'; im.src = url;
      (im.decode ? im.decode() : new Promise((r) => (im.onload = r))).then(() => res(im), () => res(im));
    }));
    return cache.get(url);
  }

  /* ===================== tabs / board / ticker ===================== */
  const tabs = $('#tabs'), tabInd = $('#tabInd');
  CATS.forEach((c, i) => {
    const t = document.createElement('div'); t.className = 'tab'; t.textContent = c.tab;
    t.addEventListener('click', (e) => { e.stopPropagation(); jumpCat(i); });
    tabs.appendChild(t);
  });
  function setTab(ci) {
    const ts = tabs.querySelectorAll('.tab');
    ts.forEach((t, i) => t.classList.toggle('on', i === ci));
    const t = ts[ci];
    tabInd.style.width = t.offsetWidth + 'px';
    tabInd.style.transform = `translateX(${t.offsetLeft - 6}px)`;
  }

  const board = $('#board');
  let boardCat = -1;
  function renderBoard(ci) {
    boardCat = ci;
    const items = CATS[ci].items, n = items.length;
    const cols = n <= 5 ? 1 : 2, rows = Math.ceil(n / cols);
    const rowH = Math.min(124, Math.floor((410 - (rows - 1) * 8) / rows));
    board.style.gridTemplateColumns = `repeat(${cols},1fr)`;
    board.style.gridAutoRows = rowH + 'px';
    const th = Math.round(rowH * 0.8), fs = Math.round(Math.min(36, rowH * 0.37));
    board.innerHTML = '';
    items.forEach((it, i) => {
      const r = document.createElement('div'); r.className = 'row enter';
      r.style.animationDelay = (i * 60) + 'ms';
      const pic = it.img
        ? `<img class="th" src="${thumb(it)}" style="width:${th}px;height:${th}px" alt="">`
        : `<div class="mono" style="width:${th}px;height:${th}px;font-size:${Math.round(th * .45)}px">1</div>`;
      const sub = it.variant ? `<small>${it.variant}</small>` : '';
      const unit = it.unit ? `<small>${it.unit}</small>` : '';
      r.innerHTML = `${pic}<div class="nm" style="font-size:${fs}px">${it.short || it.name}${sub}</div>
        <div class="pr" style="font-size:${fs + 2}px">₹${it.price}${unit}</div><div class="bar"></div>`;
      r.addEventListener('click', (e) => { e.stopPropagation(); if (it.img) go(it.si, true); });
      board.appendChild(r);
    });
  }
  let barAnim = null;
  function highlightRow(ii, dur) {
    board.querySelectorAll('.row').forEach((r, i) => r.classList.toggle('on', i === ii));
    if (barAnim) barAnim.cancel();
    const bar = board.children[ii] && board.children[ii].querySelector('.bar');
    if (bar) barAnim = bar.animate([{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { duration: dur, easing: 'linear', fill: 'forwards' });
  }

  const tk = $('#ticker');
  const line = window.TICKER.map((s) => `<span>${s}</span><i>✦</i>`).join('');
  tk.innerHTML = line + line + line + line;

  /* ===================== hero ===================== */
  const layers = [$('#layerA'), $('#layerB')];
  let front = 0;
  const TRANS = ['circle', 'slide', 'wipe', 'zoom', 'blinds'];
  let transI = 0;

  function kenBurns(img) {
    const dirs = [[-3, -2], [3, -2], [-2, 3], [3, 2], [0, -3]];
    const d = dirs[Math.floor(Math.random() * dirs.length)];
    const s0 = rnd(1.04, 1.08), s1 = rnd(1.16, 1.24);
    img.getAnimations().forEach((a) => a.cancel());
    img.animate([
      { transform: `scale(${s0}) translate(0,0)` },
      { transform: `scale(${s1}) translate(${d[0]}%,${d[1]}%)` },
    ], { duration: DWELL + 2500, easing: 'ease-out', fill: 'forwards' });
  }

  async function showImage(it, first) {
    const im = await load(src(it));
    const nextL = layers[1 - front], curL = layers[front];
    const img = nextL.querySelector('img');
    img.src = im.src;
    nextL.getAnimations().forEach((a) => a.cancel());
    curL.style.zIndex = 1; nextL.style.zIndex = 2;
    kenBurns(img);
    const o = { duration: 1100, easing: 'cubic-bezier(.7,0,.2,1)', fill: 'forwards' };
    const kind = first ? 'zoom' : TRANS[transI++ % TRANS.length];
    if (kind === 'circle') {
      nextL.animate([{ clipPath: 'circle(0% at 82% 96%)' }, { clipPath: 'circle(150% at 82% 96%)' }], o);
    } else if (kind === 'slide') {
      nextL.animate([{ transform: 'translateX(105%) rotate(4deg)' }, { transform: 'translateX(0) rotate(0)' }], o);
      curL.animate([{ transform: 'translateX(0)', filter: 'brightness(1)' }, { transform: 'translateX(-30%)', filter: 'brightness(.4)' }], o);
    } else if (kind === 'wipe') {
      nextL.animate([{ clipPath: 'polygon(0% 0%, 0% 0%, -40% 100%, -40% 100%)' }, { clipPath: 'polygon(0% 0%, 140% 0%, 100% 100%, -40% 100%)' }], o);
    } else if (kind === 'blinds') {
      nextL.animate([{ clipPath: 'inset(50% 0% 50% 0% round 52px)' }, { clipPath: 'inset(0% 0% 0% 0% round 52px)' }], o);
      curL.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.15)' }], o);
    } else {
      nextL.animate(noFilter([{ opacity: 0, transform: 'scale(1.3)', filter: 'blur(16px)' }, { opacity: 1, transform: 'scale(1)', filter: 'blur(0)' }]), o);
    }
    front = 1 - front;
    // light sweep once the new dish has landed
    $('#shine').animate([{ opacity: 1, transform: 'translateX(-60%)' }, { opacity: 1, transform: 'translateX(60%)' }],
      { duration: 1400, delay: 900, easing: 'ease-in-out' });
  }

  async function categorySweep(ci) {
    const sw = $('#sweep'), sp = sw.querySelector('span');
    sp.textContent = CATS[ci].title;
    sw.animate([{ opacity: 0 }, { opacity: 1, offset: .15 }, { opacity: 1, offset: .8 }, { opacity: 0 }], { duration: 1900, easing: 'ease' });
    const w = sp.scrollWidth;
    sp.animate([{ transform: 'translateX(1000px)' }, { transform: `translateX(${Math.max(0, (1000 - w) / 2 - 60)}px)`, offset: .3 },
      { transform: `translateX(${Math.min(0, (1000 - w) / 2 - 60) - 40}px)`, offset: .75 }, { transform: `translateX(${-w - 100}px)` }],
      { duration: 1900, easing: 'cubic-bezier(.6,0,.4,1)' });
    await sleep(1100);
  }

  /* ----- title / price / badge ----- */
  const nameEl = $('#name'), descEl = $('#desc'), tagsEl = $('#tags'), badge = $('#badge'), priceNum = $('#priceNum'), unitEl = $('#unit');
  function setTitle(it) {
    const words = it.name.split(' ');
    nameEl.innerHTML = words.map((w) => LITE ? `<span class="w c">${w}</span>` : `<span class="w">${[...w].map((c) => `<span class="c">${c}</span>`).join('')}</span>`).join(' ')
      + (it.qty ? `<span class="qty">${it.qty}</span>` : '');
    // fit long names
    let fs = 84; nameEl.style.fontSize = fs + 'px';
    while (nameEl.scrollHeight > 175 && fs > 50) { fs -= 4; nameEl.style.fontSize = fs + 'px'; }
    nameEl.querySelectorAll('.c').forEach((c, i) => c.animate([
      { opacity: 0, transform: 'translateY(70px) rotate(12deg) scale(.6)' },
      { opacity: 1, transform: 'translateY(-8px) rotate(-2deg) scale(1.05)', offset: .7 },
      { opacity: 1, transform: 'none' }], { duration: 650, delay: 200 + i * (LITE ? 110 : 28), easing: 'cubic-bezier(.2,.8,.3,1)', fill: 'backwards' }));
    const q = nameEl.querySelector('.qty');
    if (q) q.animate([{ opacity: 0, transform: 'scale(0)' }, { opacity: 1, transform: 'scale(1)' }], { duration: 500, delay: 700, fill: 'backwards', easing: 'cubic-bezier(.3,1.6,.5,1)' });
    descEl.textContent = it.desc || '';
    descEl.animate(noFilter([{ opacity: 0, transform: 'translateY(20px)', filter: 'blur(6px)' }, { opacity: .85, transform: 'none', filter: 'blur(0)' }]), { duration: 700, delay: 550, fill: 'backwards', easing: 'ease-out' });
    tagsEl.innerHTML = (it.tags || []).map((t) => `<span class="tag ${t}">${t}</span>`).join('');
    tagsEl.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 500, delay: 900, fill: 'backwards' });
  }
  function setPrice(it) {
    badge.animate([
      { transform: 'scale(0) rotate(-140deg)' },
      { transform: 'scale(1.15) rotate(10deg)', offset: .65 },
      { transform: 'scale(.96) rotate(-3deg)', offset: .85 },
      { transform: 'scale(1) rotate(0)' }], { duration: 900, delay: 350, easing: 'ease-out', fill: 'backwards' });
    unitEl.textContent = it.unit || it.variant || '';
    const t0 = performance.now() + 450, end = it.price;
    (function step(t) {
      const p = Math.min(1, Math.max(0, (t - t0) / 700));
      priceNum.textContent = Math.round(end * (1 - Math.pow(1 - p, 3)));
      if (p < 1) requestAnimationFrame(step);
    })(t0);
  }
  // idle wiggle so the badge keeps catching the eye
  setInterval(() => {
    if (!paused) badge.animate([{ transform: 'rotate(0)' }, { transform: 'rotate(-8deg) scale(1.06)' }, { transform: 'rotate(6deg) scale(1.06)' }, { transform: 'rotate(0) scale(1)' }], { duration: 700, easing: 'ease-in-out' });
  }, 4200);

  /* ===================== sequencing ===================== */
  let cur = -1, timer = null, paused = false, busy = false, pending = null;
  async function go(i, manual) {
    i = (i + SEQ.length) % SEQ.length;
    if (busy) { pending = [i, manual]; return; }
    busy = true; clearTimeout(timer);
    const it = SEQ[i], prev = SEQ[cur];
    const catChanged = !prev || prev.ci !== it.ci;
    cur = i;
    if (catChanged) {
      try { setTab(it.ci); renderBoard(it.ci); if (prev) await categorySweep(it.ci); } catch (e) { console.error(e); }
    }
    $('#chip').textContent = CATS[it.ci].title;
    const inCat = SEQ.filter((s) => s.ci === it.ci);
    $('#count').innerHTML = `<b>${String(inCat.indexOf(it) + 1).padStart(2, '0')}</b> / ${String(inCat.length).padStart(2, '0')}`;
    const safe = (f) => { try { return f(); } catch (e) { console.error(e); } };
    try { await showImage(it, !prev); } catch (e) { console.error(e); }
    safe(() => setTitle(it)); safe(() => setPrice(it));
    safe(() => highlightRow(it.ii, DWELL));
    steamTarget = it.steam ? 1 : 0;
    load(src(SEQ[(i + 1) % SEQ.length])); // preload next
    busy = false;
    if (pending) { const p = pending; pending = null; return go(p[0], p[1]); }
    if (!paused) timer = setTimeout(() => go(cur + 1), DWELL);
  }
  function jumpCat(ci) {
    ci = (ci + CATS.length) % CATS.length;
    const first = SEQ.find((s) => s.ci === ci);
    if (first) go(first.si, true);
  }

  /* ===================== canvas fx: dust + steam + crumbs ===================== */
  const fx = $('#fx').getContext('2d');
  const steamC = $('#steam'), st = steamC.getContext('2d');
  const crumbsC = $('#crumbs'), cr = crumbsC.getContext('2d');
  const dust = Array.from({ length: 34 }, () => ({ x: rnd(0, W), y: rnd(0, H), r: rnd(1, 3.2), vx: rnd(-.15, .15), vy: rnd(-.35, -.08), a: rnd(.15, .5), ph: rnd(0, 6.28) }));
  let steamTarget = 0, steamLevel = 0;
  const puffs = [];
  let crumbs = [];
  let last = performance.now(), frame = 0;

  if (LITE) { steamC.width = 500; steamC.height = 400; st.scale(.5, .5); }
  let tick = 0, steamDrawn = false;
  function loop(now) {
    requestAnimationFrame(loop);
    if (LITE && (++tick % 2)) return;          // ~30 fps on TVs
    const dt = Math.min(LITE ? 100 : 50, now - last) / 16.67; last = now; frame++;
    // gold dust (every other frame is plenty; off in lite mode)
    if (!LITE && frame % 2 === 0) {
      fx.clearRect(0, 0, W, H);
      for (const p of dust) {
        p.x += p.vx * 2 * dt; p.y += p.vy * 2 * dt; p.ph += .02 * dt;
        if (p.y < -10) { p.y = H + 10; p.x = rnd(0, W); }
        fx.globalAlpha = p.a * (.6 + .4 * Math.sin(p.ph));
        fx.fillStyle = '#f6c35a';
        fx.beginPath(); fx.arc(p.x, p.y, p.r, 0, 6.283); fx.fill();
      }
      fx.globalAlpha = 1;
    }
    // steam
    steamLevel += (steamTarget - steamLevel) * .02 * dt;
    if (steamLevel > .02 && Math.random() < (LITE ? .16 : .28) * steamLevel * dt) {
      puffs.push({ x: rnd(300, 700), y: rnd(380, 520), r: rnd(30, 60), vy: rnd(-1.2, -.6), vx: rnd(-.3, .3), life: 0, max: rnd(140, 220), sw: rnd(0, 6.28) });
    }
    if (puffs.length || steamDrawn) st.clearRect(0, 0, 1000, 800);
    steamDrawn = puffs.length > 0;
    for (let i = puffs.length - 1; i >= 0; i--) {
      const p = puffs[i];
      p.life += dt; p.y += p.vy * dt; p.x += (p.vx + Math.sin(p.sw + p.life * .04) * .5) * dt; p.r += .45 * dt;
      const k = p.life / p.max;
      if (k >= 1) { puffs.splice(i, 1); continue; }
      const a = Math.sin(k * Math.PI) * .11 * Math.max(steamLevel, .25);
      const g = st.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r);
      g.addColorStop(0, `rgba(255,250,240,${a})`); g.addColorStop(1, 'rgba(255,250,240,0)');
      st.fillStyle = g; st.beginPath(); st.arc(p.x, p.y, p.r, 0, 6.283); st.fill();
    }
    // crumbs (intro)
    if (crumbs.length) {
      cr.clearRect(0, 0, W, H);
      for (let i = crumbs.length - 1; i >= 0; i--) {
        const c = crumbs[i];
        c.vy += .35 * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.rot += c.vr * dt;
        if (c.y > H + 40) { crumbs.splice(i, 1); continue; }
        cr.save(); cr.translate(c.x, c.y); cr.rotate(c.rot); cr.fillStyle = c.col;
        cr.beginPath(); c.pts.forEach(([px, py], j) => (j ? cr.lineTo(px, py) : cr.moveTo(px, py))); cr.closePath(); cr.fill();
        cr.restore();
      }
      if (!crumbs.length) cr.clearRect(0, 0, W, H);
    }
  }
  requestAnimationFrame(loop);

  function burstCrumbs(x, y, n) {
    const cols = ['#e3a531', '#c4861a', '#f6c35a', '#f4ead3', '#b8732a'];
    for (let i = 0; i < n; i++) {
      const s = rnd(5, 16), k = 5 + Math.floor(rnd(0, 3));
      const pts = Array.from({ length: k }, (_, j) => { const a = j / k * 6.283, rr = s * rnd(.6, 1); return [Math.cos(a) * rr, Math.sin(a) * rr]; });
      const ang = rnd(-Math.PI * .95, -Math.PI * .05), sp = rnd(8, 22);
      crumbs.push({ x: x + rnd(-60, 60), y, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, rot: rnd(0, 6), vr: rnd(-.2, .2), pts, col: cols[i % cols.length] });
    }
  }

  /* ===================== animated logo visual ===================== */
  const intro = $('#intro'), group = $('#introGroup'), sticker = $('#sticker');
  const PIECES = [[0, 251], [251, 468], [719, 492], [1211, 210], [1421, 339]]; // x / width in the 1760px source
  const LS = 900 / 1760;
  const lps = [...document.querySelectorAll('.lp')];
  lps.forEach((el, i) => { el.style.left = PIECES[i][0] * LS + 'px'; el.style.width = (PIECES[i][1] * LS + 1.5) + 'px'; });
  let introRunning = false;

  async function playIntro() {
    if (introRunning) return;
    introRunning = true; paused = true; clearTimeout(timer);
    const all = [intro, group, sticker, $('#ribbon'), $('#tagline'), $('.logo-shine'), $('.intro-glow'), $('.intro-rays'), ...lps];
    all.forEach((e) => e.getAnimations().forEach((a) => a.cancel()));
    intro.classList.add('on');
    const A = (el, kf, o) => el.animate(kf, Object.assign({ fill: 'both' }, o));
    A(intro, [{ clipPath: 'circle(0% at 50% 50%)' }, { clipPath: 'circle(75% at 50% 50%)' }], { duration: 800, easing: 'cubic-bezier(.7,0,.3,1)' });
    A($('.intro-glow'), [{ opacity: 0, transform: 'scale(.4)' }, { opacity: 1, transform: 'scale(1)' }], { duration: 1600, delay: 300, easing: 'ease-out' });
    A($('.intro-rays'), [{ opacity: 0, transform: 'rotate(0)' }, { opacity: 1, transform: 'rotate(40deg)', offset: .15 }, { opacity: 1, transform: 'rotate(200deg)' }], { duration: 11000, delay: 300, easing: 'linear' });

    // letters: "1", "m", "r", "e" drop in with a jelly bounce; the "o" rolls in like a ball
    const drop = (el, d) => A(el, [
      { opacity: 1, transform: 'translateY(-1100px) scale(.9,1.15)' },
      { opacity: 1, transform: 'translateY(0) scale(1.18,.78)', offset: .55 },
      { opacity: 1, transform: 'translateY(-70px) scale(.94,1.08)', offset: .72 },
      { opacity: 1, transform: 'translateY(0) scale(1.06,.94)', offset: .86 },
      { opacity: 1, transform: 'translateY(0) scale(1,1)' }], { duration: 1000, delay: d, easing: 'ease-in-out' });
    drop(lps[0], 700); drop(lps[1], 860); drop(lps[3], 1020); drop(lps[4], 1180);
    lps[2].style.transformOrigin = '50% 50%';
    A(lps[2], [
      { opacity: 1, transform: 'translateX(1100px) rotate(720deg)' },
      { opacity: 1, transform: 'translateX(-30px) rotate(-20deg)', offset: .7 },
      { opacity: 1, transform: 'translateX(10px) rotate(6deg)', offset: .85 },
      { opacity: 1, transform: 'translateX(0) rotate(0)' }], { duration: 1300, delay: 1400, easing: 'cubic-bezier(.25,.8,.35,1)' });
    setTimeout(() => { if (introRunning) burstCrumbs(540, 1000, LITE ? 30 : 70); }, 2500);
    A(lps[2], [{ transform: 'scale(1)' }, { transform: 'scale(1.12,.9)' }, { transform: 'scale(1)' }], { duration: 450, delay: 2700, fill: 'none', composite: 'add' });
    A($('.logo-shine'), [{ opacity: 1, backgroundPosition: '120% 0' }, { opacity: 1, backgroundPosition: '-20% 0' }], { duration: 1200, delay: 2900, easing: 'ease-in-out' });
    A($('#ribbon'), [{ opacity: 0, transform: 'scale(.2,1)', clipPath: 'inset(0 45% 0 45%)' }, { opacity: 1, transform: 'scale(1.08,1)', clipPath: 'inset(0 -10% 0 -10%)', offset: .7 }, { opacity: 1, transform: 'scale(1)', clipPath: 'inset(0 -10% 0 -10%)' }], { duration: 800, delay: 3200, easing: 'cubic-bezier(.2,.9,.3,1.2)' });
    A($('#tagline'), noFilter([{ opacity: 0, letterSpacing: '.9em', filter: 'blur(8px)' }, { opacity: 1, letterSpacing: '.32em', filter: 'blur(0)' }]), { duration: 1000, delay: 3800, easing: 'ease-out' });

    // phase 2: lift the logo, spin the round sticker in
    A(group, [{ transform: 'translateY(0) scale(1)' }, { transform: 'translateY(-440px) scale(.86)' }], { duration: 900, delay: 5400, easing: 'cubic-bezier(.7,0,.3,1)' });
    A(sticker, [
      { opacity: 0, transform: 'scale(0) rotate(-540deg)' },
      { opacity: 1, transform: 'scale(1.08) rotate(12deg)', offset: .75 },
      { opacity: 1, transform: 'scale(1) rotate(0)' }], { duration: 1200, delay: 5700, easing: 'cubic-bezier(.2,.8,.3,1)' });
    setTimeout(() => { if (introRunning) sticker.animate([{ transform: 'rotate(0)' }, { transform: 'rotate(-5deg)' }, { transform: 'rotate(4deg)' }, { transform: 'rotate(0)' }], { duration: 3000, iterations: 2, easing: 'ease-in-out', composite: 'add' }); }, 7000);

    await sleep(11600);
    await finished(intro.animate([{ clipPath: 'circle(75% at 50% 50%)' }, { clipPath: 'circle(0% at 50% 50%)' }], { duration: 900, easing: 'cubic-bezier(.7,0,.3,1)', fill: 'forwards' }));
    intro.classList.remove('on');
    all.forEach((e) => e.getAnimations().forEach((a) => a.cancel()));
    crumbs = []; cr.clearRect(0, 0, W, H);
    introRunning = false; paused = false;
    lastIntro = Date.now();
    go(cur + 1);
  }
  let lastIntro = Date.now();
  setInterval(() => { if (!introRunning && Date.now() - lastIntro >= INTRO_EVERY) playIntro(); }, 1000);

  /* ===================== interaction (touch, mouse, TV remote) ===================== */
  $('#hero').addEventListener('click', () => go(cur + 1, true));
  addEventListener('keydown', (e) => {
    if (introRunning && e.key !== 'l' && e.key !== 'L') return;
    const it = SEQ[cur];
    switch (e.key) {
      case 'ArrowRight': case 'MediaTrackNext': go(cur + 1, true); break;
      case 'ArrowLeft': case 'MediaTrackPrevious': go(cur - 1, true); break;
      case 'ArrowDown': case 'ChannelDown': jumpCat(it.ci + 1); break;
      case 'ArrowUp': case 'ChannelUp': jumpCat(it.ci - 1); break;
      case 'l': case 'L': case 'MediaPlay': case 'ColorF0Red': playIntro(); break;
      case ' ': case 'MediaPlayPause': paused = !paused; clearTimeout(timer); if (!paused) go(cur + 1); break;
      case 'r': case 'R': case 'ColorF1Green': {
        const order = ['auto', '0', '90', '-90', '180'];
        rotPref = order[(order.indexOf(rotPref) + 1) % order.length];
        localStorage.setItem('rotate', rotPref); fit(); break;
      }
    }
  });

  /* ===================== start ===================== */
  // warm the cache with the first few dishes, then show the logo visual and start the menu
  Promise.all(SEQ.slice(0, 3).map((it) => load(src(it)))).then(() => {
    go(0).then(() => { if (!qs.has('nointro')) playIntro(); });
  });
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => cur >= 0 && setTab(SEQ[cur].ci));
})();
