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
    window.__dbg = log;
  }
  const dbg = (m) => { if (window.__dbg) window.__dbg(m); };
  const W = 1080, H = 1920;
  const qs = new URLSearchParams(location.search);
  const DWELL = (+qs.get('dwell') || 8) * 1000;              // seconds per dish
  const INTRO_EVERY = (+qs.get('logoEvery') || 300) * 1000;  // logo visual every 5 min
  const IS_TV = /SMART-?TV|SmartTV|Tizen|Web0S|webOS|NetCast|BRAVIA|AFT[A-Z]|CrKey|GoogleTV|Android TV|AndroidTV|HbbTV|Opera TV|; TV|MiTV|Hisense|VIDAA|Roku/i.test(navigator.userAgent);
  const RENDER = qs.has('render');   // frame-by-frame mode used to record video/intro.mp4 (tools/render-intro.mjs)
  const RECORD = qs.has('record');   // full loop (logo visual + every dish) for video/menu.mp4 (tools/render-menu.mjs)
  // Video mode: play the whole board as one looping video (video/menu.mp4). Default on TVs; ?video=1 / ?video=0.
  // video/menu.mp4 still shows the old menu: every screen plays the live board until it is re-recorded
  // (tools/render-menu.mjs). Then set this to true.
  const MENU_VIDEO_CURRENT = false;
  const VIDEO_MODE = MENU_VIDEO_CURRENT && !RENDER && !RECORD && (qs.has('video') ? qs.get('video') !== '0' : IS_TV);
  let videoOn = false;               // the menu video is playing: the live board is switched off
  if (RECORD) document.documentElement.classList.add('record');
  const $ = (s) => document.querySelector(s);
  // Lite mode: lighter effects for TV hardware. Auto on TVs / weak devices; force with ?lite=1 or ?lite=0
  let LITE = qs.has('lite') ? qs.get('lite') !== '0' : (IS_TV || (navigator.deviceMemory && navigator.deviceMemory <= 2));
  if (LITE) document.documentElement.classList.add('lite');
  dbg('lite=' + LITE);
  function enableLite() {
    if (LITE) return;
    LITE = true; document.documentElement.classList.add('lite');
    dbg('lite switched on (slow frames)');
  }
  try { localStorage.removeItem('lite'); } catch (e) {}   // older versions remembered a one-off slow moment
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
  const LOAD_TIMEOUT = 15000;
  // Put a photo into an <img> and resolve only once it is fully downloaded and decoded,
  // so a half-loaded photo is never put on screen. Rejects on error or after LOAD_TIMEOUT.
  function loadInto(img, url) {
    return new Promise((res, rej) => {
      let settled = false;
      const end = (ok, why) => {
        if (settled) return; settled = true; clearTimeout(to);
        img.onload = img.onerror = null;
        ok ? res() : rej(new Error(why + ' ' + url));
      };
      const to = setTimeout(() => end(false, 'timeout'), LOAD_TIMEOUT);
      const loaded = () => {
        if (!img.naturalWidth) return end(false, 'empty');
        // decode() is unreliable on some TV browsers: cap the wait, the bytes are already here
        if (img.decode) Promise.race([img.decode(), sleep(2500)]).then(() => end(true), () => end(true));
        else end(true);
      };
      img.onload = loaded; img.onerror = () => end(false, 'error');
      if (img.getAttribute('src') === url && img.complete && img.naturalWidth) loaded();
      else img.src = url;
    });
  }
  // Download every photo once, one at a time, into the offline cache (bytes only, nothing decoded),
  // so later switches come from the TV's storage instead of Wi-Fi.
  const CACHE_NAME = '1more-tv-v7'; // keep in step with sw.js
  async function warm(url) {
    try {
      if (window.caches) { const c = await caches.open(CACHE_NAME); if (!(await c.match(url))) await c.add(url); }
      else await fetch(url);
    } catch (e) {}
  }
  async function warmAll(from) {
    for (let k = 0; k < SEQ.length; k++) { await warm(src(SEQ[(from + k) % SEQ.length])); await warm(thumb(SEQ[(from + k) % SEQ.length])); }
    dbg('all photos cached');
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
    // two columns are half as wide: smaller text and photo so names are not cut off
    const th = Math.round(Math.min(cols === 2 ? 84 : 124, rowH * 0.8)), fs = Math.round(Math.min(cols === 2 ? 28 : 36, rowH * 0.37));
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

  function swapImage(first) {
    const nextL = layers[1 - front], curL = layers[front];
    const img = nextL.querySelector('img');
    nextL.getAnimations().forEach((a) => a.cancel());
    curL.style.zIndex = 1; nextL.style.zIndex = 2;
    kenBurns(img);
    const o = { duration: 1100, easing: 'cubic-bezier(.7,0,.2,1)', fill: 'forwards' };
    // lite: only opacity/transform transitions (GPU); clip-path ones repaint every frame on the CPU
    const kind = first ? 'zoom' : LITE ? ['fade', 'slide', 'zoom'][transI++ % 3] : TRANS[transI++ % TRANS.length];
    if (kind === 'circle') {
      nextL.animate([{ clipPath: 'circle(0% at 82% 96%)' }, { clipPath: 'circle(150% at 82% 96%)' }], o);
    } else if (kind === 'slide') {
      nextL.animate([{ transform: 'translateX(105%) rotate(4deg)' }, { transform: 'translateX(0) rotate(0)' }], o);
      curL.animate(noFilter([{ transform: 'translateX(0)', filter: 'brightness(1)' }, { transform: 'translateX(-30%)', filter: 'brightness(.4)' }]), o);
    } else if (kind === 'fade') {
      nextL.animate([{ opacity: 0, transform: 'scale(1.06)' }, { opacity: 1, transform: 'scale(1)' }], o);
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
    if (!LITE) $('#shine').animate([{ opacity: 1, transform: 'translateX(-60%)' }, { opacity: 1, transform: 'translateX(60%)' }],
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
    if (LITE) { priceNum.textContent = it.price; return; } // no count-up on TVs: price is right from the first frame
    const t0 = performance.now() + 450, end = it.price;
    (function step(t) {
      const p = Math.min(1, Math.max(0, (t - t0) / 700));
      priceNum.textContent = Math.round(end * (1 - Math.pow(1 - p, 3)));
      if (p < 1) requestAnimationFrame(step);
    })(t0);
  }
  // idle wiggle so the badge keeps catching the eye
  setInterval(() => {
    if (!paused && !LITE) badge.animate([{ transform: 'rotate(0)' }, { transform: 'rotate(-8deg) scale(1.06)' }, { transform: 'rotate(6deg) scale(1.06)' }, { transform: 'rotate(0) scale(1)' }], { duration: 700, easing: 'ease-in-out' });
  }, 4200);

  /* ===================== sequencing ===================== */
  let cur = -1, timer = null, paused = false, busy = false, pending = null;
  const safe = (f) => { try { return f(); } catch (e) { console.error(e); dbg('ERR ' + e.message); } };
  let failures = 0;
  async function go(i, manual) {
    i = (i + SEQ.length) % SEQ.length;
    if (busy) { pending = [i, manual]; return; }
    busy = true; clearTimeout(timer);
    const it = SEQ[i], prev = SEQ[cur];
    const catChanged = !prev || prev.ci !== it.ci;
    // 1) load the new photo into the hidden back layer while the old dish stays on screen
    const img = layers[1 - front].querySelector('img');
    let ok = true;
    try {
      const loading = loadInto(img, src(it));
      if (catChanged && prev) safe(() => categorySweep(it.ci));
      await Promise.all([loading, catChanged && prev ? sleep(1100) : null]);
    } catch (e) { ok = false; console.error(e); dbg('photo failed: ' + e.message); }
    if (!ok) {
      // keep the current dish (photo, name and price together) and try again shortly
      busy = false; failures++;
      if (pending) { const p = pending; pending = null; return go(p[0], p[1]); }
      if (!paused) timer = setTimeout(() => go(prev && failures % 2 === 0 ? i + 1 : i), 3000);
      return;
    }
    failures = 0;
    cur = i;
    // 2) switch photo, name, price, board and counters in the same frame
    if (catChanged) safe(() => { setTab(it.ci); renderBoard(it.ci); });
    safe(() => {
      $('#chip').textContent = CATS[it.ci].title;
      const inCat = SEQ.filter((s) => s.ci === it.ci);
      $('#count').innerHTML = `<b>${String(inCat.indexOf(it) + 1).padStart(2, '0')}</b> / ${String(inCat.length).padStart(2, '0')}`;
    });
    safe(() => swapImage(!prev));
    safe(() => setTitle(it)); safe(() => setPrice(it));
    safe(() => highlightRow(it.ii, DWELL));
    steamTarget = it.steam && !LITE ? 1 : 0;
    busy = false;
    if (pending) { const p = pending; pending = null; return go(p[0], p[1]); }
    if (!paused) timer = setTimeout(() => (RECORD && cur === SEQ.length - 1 ? playIntro() : go(cur + 1)), DWELL);
  }
  function jumpCat(ci) {
    ci = (ci + CATS.length) % CATS.length;
    const first = SEQ.find((s) => s.ci === ci);
    if (first) go(first.si, true);
  }

  /* ===================== canvas fx: dust + steam ===================== */
  const fx = $('#fx').getContext('2d');
  const steamC = $('#steam'), st = steamC.getContext('2d');
  const dust = Array.from({ length: 34 }, () => ({ x: rnd(0, W), y: rnd(0, H), r: rnd(1, 3.2), vx: rnd(-.15, .15), vy: rnd(-.35, -.08), a: rnd(.15, .5), ph: rnd(0, 6.28) }));
  let steamTarget = 0, steamLevel = 0;
  const puffs = [];
  let last = performance.now(), frame = 0;

  let steamDrawn = false;
  function loop(now) {
    requestAnimationFrame(loop);
    if (videoOn) return;
    if (LITE) { last = now; if (steamDrawn || puffs.length) { puffs.length = 0; st.clearRect(0, 0, 1000, 800); steamDrawn = false; } return; }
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
  }
  requestAnimationFrame(loop);

  /* ===================== animated logo visual ===================== */
  const intro = $('#intro'), group = $('#introGroup'), sticker = $('#sticker');
  // each letter cut along its own outline: x, y, width, height in the 1760×680 source
  const PIECES = [[20, 31, 242, 575], [256, 84, 496, 523], [722, 117, 489, 540], [1169, 90, 284, 508], [1421, 94, 318, 498]];
  const LS = 900 / 1760;
  const lps = [...document.querySelectorAll('.lp')];
  lps.forEach((el, i) => {
    const [x, y, w, h] = PIECES[i];
    Object.assign(el.style, { left: x * LS + 'px', top: y * LS + 'px', width: w * LS + 'px', height: h * LS + 'px' });
  });
  lps.forEach((el, i) => { el.style.zIndex = i === 2 ? 1 : 2; }); // the belly ("o") squeezes out from behind m & r

  // m & r are redrawn on a canvas, row by row, so they can bend: k = 1 straight (a plain "m" / "r"),
  // k = 0 exactly as in the logo (bent around the belly), k < 0 squeezed even more.
  // split: source x past which the leg bends; ya..yb: rows of the bending leg.
  const BEND = { 1: { split: 345, ya: 150, yb: 470 }, 3: { split: 160, ya: 190, yb: 450 } };
  const bendDraw = {};
  [1, 3].forEach((i) => {
    const img = lps[i], [px, py, w, h] = PIECES[i], side = i === 1 ? 1 : -1, PAD = 12, { split, ya, yb } = BEND[i];
    const setup = () => {
      try {
        const c = document.createElement('canvas'); c.width = w + PAD; c.height = h;
        const g = c.getContext('2d');
        const ox = side > 0 ? 0 : PAD;
        g.drawImage(img, ox, 0);
        const al = g.getImageData(ox, 0, w, h).data;
        const edge = new Float32Array(h).fill(-1);             // the bent edge on each row
        for (let y = 0; y < h; y++) {
          if (side > 0) { for (let x = w - 1; x >= split; x--) if (al[(y * w + x) * 4 + 3] > 128) { edge[y] = x; break; } }
          else { for (let x = 0; x < split; x++) if (al[(y * w + x) * 4 + 3] > 128) { edge[y] = x; break; } }
        }
        const ea = edge[ya], eb = edge[yb], sm = (a, b, v) => { const u = Math.min(1, Math.max(0, (v - a) / (b - a))); return u * u * (3 - 2 * u); };
        const raw = new Float32Array(h);
        for (let y = 0; y < h; y++) {
          if (edge[y] < 0) continue;
          const line = ea + (eb - ea) * (y - ya) / (yb - ya);     // the straight edge it would have unbent
          const d = side > 0 ? line - edge[y] : edge[y] - line;
          raw[y] = Math.max(0, d) * sm(ya - 15, ya + 35, y) * (1 - sm(yb - 5, yb + 35, y));
        }
        const dd = new Float32Array(h);                         // smoothed, so the edge stays clean
        for (let y = 0; y < h; y++) { let t = 0, n = 0; for (let j = -6; j <= 6; j++) if (y + j >= 0 && y + j < h) { t += raw[y + j]; n++; } dd[y] = t / n; }
        const B = LITE ? 4 : 2;
        bendDraw[i] = (k) => {
          g.clearRect(0, 0, c.width, h);
          if (side > 0) {
            g.drawImage(img, 0, 0, split, h, 0, 0, split, h);
            for (let y = 0; y < h; y += B) {
              const bh = Math.min(B, h - y), e = edge[y], sc = dd[y] && e > split ? 1 + k * dd[y] / (e - split) : 1;
              g.drawImage(img, split, y, w - split, bh, split, y, (w - split) * sc, bh);
            }
          } else {
            g.drawImage(img, split, 0, w - split, h, PAD + split, 0, w - split, h);
            for (let y = 0; y < h; y += B) {
              const bh = Math.min(B, h - y), e = edge[y], sc = dd[y] && e >= 0 && e < split ? 1 + k * dd[y] / (split - e) : 1;
              g.drawImage(img, 0, y, split, bh, PAD + split - split * sc, y, split * sc, bh);
            }
          }
        };
        c.className = 'lp';
        Object.assign(c.style, { left: (px - (side > 0 ? 0 : PAD)) * LS + 'px', top: py * LS + 'px',
          width: (w + PAD) * LS + 'px', height: h * LS + 'px', zIndex: 2 });
        bendDraw[i](0);
        img.parentNode.replaceChild(c, img); lps[i] = c;
      } catch (e) { console.error(e); dbg('logo bend off: ' + e.message); }  // falls back to the plain picture
    };
    if (img.complete && img.naturalWidth) setup(); else img.addEventListener('load', setup);
  });

  // Logo letters (ms). "1more" reads normally, the belly takes a small breath in, then inflates like a
  // balloon (+50%) and springs back (-25%) to its logo size, wobbling to rest. Everything else follows it.
  // Each channel: [start, peak, rest].
  const CH = {
    oS:    [.889, 1.333, 1],    // belly width  (start ≈ the size of m)
    oSy:   [.889, 1.3, 1],      // belly height (a touch behind the width: jelly feel)
    k:     [1, -.45, 0],        // m & r bend: 1 straight, 0 as in the logo, <0 squeezed
    sx:    [1, .86, 1],         // m & r squashed sideways ...
    sy:    [1, 1.04, 1],        // ... and stretched up
    rX:    [0, 15, 0],          // r is shoved toward the e
    nudge: [0, 6, 0],           // 1 and e get a small knock-on push
  };
  const L_IN = 380, L_HOLD = 700, L_BREATH = 900, L_PEAK = 1300, LOGO_LEN = 2400;
  const smoother = (u) => u * u * u * (u * (u * 6 - 15) + 10);           // zero speed at both ends
  // damped spring released from 1 at rest speed: first dip ≈ -15%, then fades out (C1-continuous with the inflate)
  const spring = (ms, w) => {
    const z = .52, wd = w || Math.PI / 340, wn = wd / Math.sqrt(1 - z * z), t = ms;
    return Math.exp(-z * wn * t) * (Math.cos(wd * t) + (z * wn / wd) * Math.sin(wd * t));
  };
  function logoFrame(t) {
    const u = Math.min(1, Math.max(0, (t - L_BREATH) / (L_PEAK - L_BREATH)));
    const inflate = smoother(u);
    const sp = t > L_PEAK ? spring(t - L_PEAK) : 1, spY = t > L_PEAK ? spring(t - L_PEAK - 35, Math.PI / 370) : 1;
    const V = (n, y) => {
      const [v0, vp, vr] = CH[n];
      if (t >= LOGO_LEN) return vr;
      if (t <= L_PEAK) return v0 + (vp - v0) * inflate;
      return vr + (vp - vr) * (y ? Math.min(1, spY) : sp);
    };
    // a small breath in before the belly pushes out
    const bu = Math.min(1, Math.max(0, (t - L_HOLD) / (L_BREATH - L_HOLD + 200))), breath = -.025 * Math.pow(Math.sin(Math.PI * bu), 2);
    const op = smoother(Math.min(1, t / L_IN)), y = 24 * (1 - op);
    const sx = V('sx'), sy = V('sy'), n = V('nudge');
    const set = (el, tf, o) => { el.style.transform = tf; el.style.opacity = op; if (o) el.style.transformOrigin = o; };
    set(lps[0], `translate(${-n * .6}px,${y}px)`);
    set(lps[1], `translate(0,${y}px) scale(${sx},${sy})`, '0% 100%');
    set(lps[2], `translate(0,${y}px) scale(${V('oS') + breath},${V('oSy', 1) + breath})`, '50% 75%');
    set(lps[3], `translate(${V('rX')}px,${y}px) scale(${sx},${sy})`, '100% 100%');
    set(lps[4], `translate(${n}px,${y}px)`);
    const k = V('k');
    if (bendDraw[1]) bendDraw[1](k);
    if (bendDraw[3]) bendDraw[3](k);
  }
  function playLogo(delay) {
    logoFrame(0);
    if (RENDER) return;                                   // driven by renderIntro() instead
    const start = performance.now() + delay;
    requestAnimationFrame(function step(now) {
      if (!introRunning) return;
      const t = Math.max(0, now - start);
      logoFrame(Math.min(t, LOGO_LEN));
      if (t < LOGO_LEN) requestAnimationFrame(step);
    });
  }
  let introRunning = false;

  const INTRO_LEN = 11000;                               // the logo visual, before its fade-out
  // Starts every animation of the logo visual from t = 0 and returns the elements involved.
  function buildIntro() {
    const all = [intro, group, sticker, $('#ribbon'), $('#tagline'), $('.logo-shine'), $('.intro-glow'), $('.intro-rays'), ...lps];
    all.forEach((e) => e.getAnimations().forEach((a) => a.cancel()));
    intro.classList.add('on');
    const A = (el, kf, o) => el.animate(kf, Object.assign({ fill: 'both' }, o));
    const OUT = 'cubic-bezier(.22,1,.36,1)';             // smooth ease-out
    A(intro, [{ opacity: 0 }, { opacity: 1 }], { duration: 500, easing: 'ease-out' });
    A($('.intro-glow'), [{ opacity: 0, transform: 'scale(.6)' }, { opacity: 1, transform: 'scale(1)' }], { duration: 1600, delay: 200, easing: OUT });
    A($('.intro-rays'), [{ opacity: 0, transform: 'rotate(0)' }, { opacity: .8, transform: 'rotate(6deg)', offset: .15 }, { opacity: .8, transform: 'rotate(30deg)' }], { duration: 10000, delay: 200, easing: 'linear' });

    playLogo(300);
    // 3) a light sweep across the finished logo, then the ribbon and tagline
    A($('.logo-shine'), [{ opacity: 1, backgroundPosition: '120% 0' }, { opacity: 1, backgroundPosition: '-20% 0' }], { duration: 1100, delay: 2900, easing: 'ease-in-out' });
    A($('#ribbon'), [{ opacity: 0, transform: 'scaleX(.6)' }, { opacity: 1, transform: 'scaleX(1)' }], { duration: 650, delay: 3200, easing: 'cubic-bezier(.2,.9,.3,1.15)' });
    A($('#tagline'), [{ opacity: 0, transform: 'translateY(16px)' }, { opacity: 1, transform: 'none' }], { duration: 700, delay: 3650, easing: OUT });

    // 4) lift the logo and bring the round sticker in
    A(group, [{ transform: 'translateY(0) scale(1)' }, { transform: 'translateY(-440px) scale(.86)' }], { duration: 1000, delay: 5200, easing: 'cubic-bezier(.65,0,.35,1)' });
    A(sticker, [
      { opacity: 0, transform: 'translateY(90px) scale(.75) rotate(-20deg)' },
      { opacity: 1, transform: 'none' }], { duration: 1000, delay: 5550, easing: 'cubic-bezier(.2,.9,.3,1.1)' });

    return all;
  }
  async function playIntroLive() {
    const all = buildIntro();
    // record mode: mark the moment the visual fully covers the board (the video's loop point)
    if (RECORD) setTimeout(() => { window.__introOpaque = (window.__introOpaque || 0) + 1; }, 500);
    await sleep(INTRO_LEN);
    await finished(intro.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 700, easing: 'ease-in', fill: 'forwards' }));
    intro.classList.remove('on');
    all.forEach((e) => e.getAnimations().forEach((a) => a.cancel()));
  }

  // The same visual as a video (video/intro.mp4) in an iframe: TVs decode video in hardware, so it
  // plays without stutter. Falls back to the live animation if the video can't play.
  const ivf = $('#introVideo');
  let videoReady = false;
  const vWait = {};
  addEventListener('message', (e) => {
    if (!ivf || e.source !== ivf.contentWindow || !e.data || !e.data.intro) return;
    const m = e.data.intro;
    if (m === 'ready') videoReady = true;
    if (m === 'error') videoReady = false;
    if (vWait[m]) vWait[m]();
  });
  const waitMsg = (names, ms) => new Promise((res) => {
    const done = (v) => { clearTimeout(to); names.forEach((n) => delete vWait[n]); res(v); };
    names.forEach((n) => { vWait[n] = () => done(n); });
    const to = setTimeout(() => done('timeout'), ms);
  });
  async function playIntroVideo() {
    const started = waitMsg(['playing', 'error'], 3000);
    ivf.contentWindow.postMessage({ intro: 'play' }, '*');
    if (await started !== 'playing') { videoReady = false; return false; }
    ivf.classList.add('on');
    ivf.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 500, easing: 'ease-out', fill: 'forwards' });
    await waitMsg(['ended', 'error'], INTRO_LEN + 4000);
    await finished(ivf.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 700, easing: 'ease-in', fill: 'forwards' }));
    ivf.classList.remove('on');
    ivf.getAnimations().forEach((a) => a.cancel());
    return true;
  }

  async function playIntro() {
    if (introRunning || videoOn) return;
    introRunning = true; paused = true; clearTimeout(timer);
    try {
      const done = videoReady && !qs.has('livelogo') && !RECORD && await playIntroVideo();
      dbg('logo visual: ' + (done ? 'video' : 'live animation'));
      if (!done) await playIntroLive();
    } catch (e) { console.error(e); intro.classList.remove('on'); }
    introRunning = false; paused = false;
    lastIntro = Date.now();
    go(cur + 1);
  }

  // ?render: freeze the visual so a script can step through it frame by frame
  if (RENDER) {
    document.documentElement.classList.add('render');
    introRunning = true; paused = true;
    const all = buildIntro();
    intro.getAnimations().forEach((a) => a.cancel());     // fully visible from frame 0 (fade-in is done by the player)
    const anims = [];
    all.forEach((e) => e.getAnimations().forEach((a) => { a.pause(); anims.push(a); }));
    window.renderIntro = (t) => {
      anims.forEach((a) => { a.currentTime = t; });
      logoFrame(Math.min(Math.max(0, t - 300), LOGO_LEN));
      return INTRO_LEN;
    };
    window.renderReady = () => document.querySelectorAll('canvas.lp').length === 2;
  }
  let lastIntro = Date.now();
  setInterval(() => { if (!introRunning && Date.now() - lastIntro >= INTRO_EVERY) playIntro(); }, 1000);

  /* ===================== interaction (touch, mouse, TV remote) ===================== */
  $('#hero').addEventListener('click', () => go(cur + 1, true));
  addEventListener('keydown', (e) => {
    if (introRunning && e.key !== 'l' && e.key !== 'L') return;
    const it = SEQ[cur];
    if (!it) return;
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
  function startLive() {
    go(0).then(() => {
      warmAll(1);
      if (!qs.has('nointro')) playIntro();
    });
  }
  // The whole board as one looping video, in an iframe. The live board underneath is switched off
  // (no animations, no canvas work) while it plays; if the video can't play, the live board starts.
  function startVideo() {
    const f = document.createElement('iframe');
    f.id = 'menuVideo'; f.title = '1more menu'; f.tabIndex = -1; f.setAttribute('aria-hidden', 'true'); f.scrolling = 'no';
    f.src = 'intro.html?src=video/menu.mp4&loop=1&autoplay=1';
    let decided = false;
    const fallback = (why) => {
      if (decided && !videoOn) return;
      dbg('menu video off: ' + why);
      decided = true; videoOn = false;
      document.documentElement.classList.remove('video-mode');
      removeEventListener('message', onMsg); f.remove();
      startLive();
    };
    const onMsg = (e) => {
      if (e.source !== f.contentWindow || !e.data || !e.data.intro) return;
      if (e.data.intro === 'playing' && !decided) {
        decided = true; videoOn = true; paused = true;
        document.documentElement.classList.add('video-mode');
        dbg('menu video playing');
      }
      if (e.data.intro === 'error') fallback('error');
    };
    addEventListener('message', onMsg);
    stage.appendChild(f);
    setTimeout(() => { if (!decided) fallback('timeout'); }, 12000);
  }
  // record mode: last dish under the logo visual, then every dish in order (tools/render-menu.mjs drives the clock)
  function startRecord() {
    Promise.all(SEQ.map((it) => new Promise((r) => { const im = new Image(); im.onload = im.onerror = r; im.src = src(it); })))
      .then(() => go(SEQ.length - 1))
      .then(() => { playIntro(); window.__recordReady = true; });
  }
  if (RECORD) startRecord();
  else if (VIDEO_MODE) startVideo();
  else if (!RENDER) startLive();
  // If this screen really can't keep up (< ~30 fps on the menu, tab visible), use lite mode for this session.
  // Measured on the menu only, never during the logo visual, and pauses (hidden tab) are ignored.
  if (!LITE && !qs.has('lite')) setTimeout(function measure() {
    if (introRunning || document.visibilityState !== 'visible') return setTimeout(measure, 5000);
    let frames = 0, busy = 0, prev = 0;
    requestAnimationFrame(function probe(t) {
      if (prev) { const dt = t - prev; if (dt < 250) { frames++; busy += dt; } }
      prev = t;
      if (busy < 3000) requestAnimationFrame(probe);
      else if (frames * 1000 / busy < 30) enableLite();
    });
  }, 15000);
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => cur >= 0 && setTab(SEQ[cur].ci));
})();
