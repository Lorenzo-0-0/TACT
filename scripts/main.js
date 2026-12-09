/* TACT project page — behaviour
   links · smooth scroll · nav, section spy · reveal · videos in view · three takes in step ·
   equations · force-coordinate figure · bar charts · Load Cycle sweep · change in grip force · example hold ·
   figure lightbox · BibTeX copy
   The simulation figures read their numbers from scripts/data.js (window.TACT_DATA). */
(() => {
  'use strict';

  /* The "Paper" buttons open assets/paper/TACT.pdf, the version submitted to arXiv (their href in index.html).
     Set this to the arXiv abstract page once the paper has its identifier; every "Paper" button then goes there. */
  const PAPER_URL = '';

  const root = document.documentElement;
  const isStatic = root.classList.contains('is-static');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const still = isStatic || reduce;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const NS = 'http://www.w3.org/2000/svg';
  const svgEl = (tag, attrs = {}, parent) => {
    const el = document.createElementNS(NS, tag);
    for (const k in attrs) el.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(el);
    return el;
  };

  /* ---------------------------------------------------------------- paper link */
  if (PAPER_URL) {
    $$('[data-link="paper"]').forEach(a => {
      a.href = PAPER_URL; a.target = '_blank'; a.rel = 'noopener';
      a.classList.remove('is-soon'); a.removeAttribute('aria-disabled'); a.removeAttribute('title');
      const s = $('small', a); if (s) s.remove();
    });
  }

  /* the title page arrives once the first frame has been laid out */
  if (still) root.classList.add('is-ready');
  else requestAnimationFrame(() => requestAnimationFrame(() => root.classList.add('is-ready')));

  /* ---------------------------------------------------------------- smooth scroll */
  let lenis = null;
  const navH = () => { const n = $('.nav'); return n ? n.offsetHeight : 64; };
  function initLenis() {
    if (still || typeof Lenis === 'undefined') return;
    lenis = new Lenis({ lerp: 0.085, wheelMultiplier: 1, smoothWheel: true });
    const tick = t => { lenis.raf(t); requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
  }
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href^="#"]');
    if (!a || a.getAttribute('aria-disabled') === 'true' && a.getAttribute('href') === '#') return;
    const id = a.getAttribute('href').slice(1);
    const el = id === 'top' ? document.body : document.getElementById(id);
    if (!el) return;
    e.preventDefault();
    const y = id === 'top' ? 0 : el.getBoundingClientRect().top + scrollY - navH() + 1;
    if (lenis) lenis.scrollTo(y, { duration: 1.15, easing: t => 1 - Math.pow(1 - t, 3) });
    else scrollTo({ top: y, behavior: still ? 'auto' : 'smooth' });
    history.replaceState(null, '', id === 'top' ? location.pathname + location.search : '#' + id);
  });

  /* ---------------------------------------------------------------- nav, section spy */
  const nav = $('.nav');
  const spyLinks = $$('[data-spy-for]');
  const sections = $$('[data-spy-section]');
  let ticking = false;
  function onScroll() {
    ticking = false;
    const y = scrollY;
    nav.classList.toggle('is-scrolled', y > 12);
    const probe = y + navH() + innerHeight * 0.28;
    let cur = '';
    for (const s of sections) if (s.offsetTop <= probe) cur = s.id;
    if (y + innerHeight >= document.documentElement.scrollHeight - 4 && sections.length) cur = sections[sections.length - 1].id;
    spyLinks.forEach(l => l.classList.toggle('is-active', l.dataset.spyFor === cur));
  }
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  addEventListener('resize', onScroll);
  onScroll();

  /* ---------------------------------------------------------------- reveal */
  const revealEls = $$('[data-reveal]');
  if (still || !('IntersectionObserver' in window)) revealEls.forEach(el => el.classList.add('is-in'));
  else {
    const io = new IntersectionObserver(entries => {
      entries.forEach(en => {
        if (!en.isIntersecting) return;
        en.target.classList.add('is-in');
        io.unobserve(en.target);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    revealEls.forEach(el => io.observe(el));
  }

  /* ---------------------------------------------------------------- videos: load near the viewport, play in view, a click pauses
     Phones take the light file of a clip where one exists (data-src-s). */
  const small = matchMedia('(max-width: 760px)').matches;
  const load = v => { if (v.dataset.src && !v.getAttribute('src')) { v.src = (small && v.dataset.srcS) || v.dataset.src; v.load(); } };
  const holder = v => v.closest('[data-video]') || v.parentElement;
  function play(v) {
    if (still) return;
    const p = v.play();
    if (p && p.catch) p.then(() => holder(v).classList.remove('is-blocked')).catch(() => { if (v.paused) holder(v).classList.add('is-blocked'); });
  }
  /* A clip ends where the task is done, on a frame that the file holds for a moment. It then starts again through
     a short fade to the dark ground of its tile, since its last frame and its first frame differ. */
  function restart(vs, again) {
    const hs = vs.map(holder);
    hs.forEach(h => h.classList.add('is-dip'));
    setTimeout(() => {
      vs.forEach(v => { try { v.currentTime = 0; } catch (e) {} });
      if (again()) vs.forEach(play);
      setTimeout(() => hs.forEach(h => h.classList.remove('is-dip')), 90);
    }, 250);
  }
  const soloVids = $$('video[data-src]').filter(v => !v.closest('[data-step]'));
  soloVids.forEach(v => {
    if (v.hasAttribute('data-eager')) load(v);
    holder(v).addEventListener('click', () => { load(v); if (v.paused) { v.dataset.userPaused = ''; play(v); } else { v.dataset.userPaused = '1'; v.pause(); } });
    v.addEventListener('ended', () => restart([v], () => v.dataset.userPaused !== '1' && v.dataset.vis !== '0'));
  });
  if ('IntersectionObserver' in window) {
    const near = new IntersectionObserver(es => es.forEach(en => { if (en.isIntersecting) { load(en.target); near.unobserve(en.target); } }), { rootMargin: '500px 0px' });
    const seen = new IntersectionObserver(es => es.forEach(en => {
      const v = en.target, vis = en.isIntersecting && en.intersectionRatio >= 0.12;
      v.dataset.vis = vis ? '1' : '0';
      if (vis) { if (v.dataset.userPaused !== '1') { load(v); play(v); } }
      else if (!v.paused) v.pause();
    }), { threshold: [0, 0.12, 0.6] });
    soloVids.forEach(v => { near.observe(v); seen.observe(v); });
  } else soloVids.forEach(v => { load(v); play(v); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) $$('video').forEach(v => { if (!v.paused) { v.pause(); v.dataset.hid = '1'; } }); else $$('video').forEach(v => { if (v.dataset.hid === '1') { v.dataset.hid = ''; play(v); } }); });

  /* ---------------------------------------------------------------- Blind Cup: the three takes start together and restart together */
  $$('[data-step]').forEach(group => {
    const vs = $$('video', group), master = vs[0];
    let inView = false, userPaused = false, loaded = false;
    const loadAll = () => { if (loaded) return; loaded = true; vs.forEach(load); };
    const start = () => { if (still || userPaused) return; loadAll(); vs.forEach(play); };
    const stop = () => vs.forEach(v => v.pause());
    master.addEventListener('ended', () => restart(vs, () => inView && !userPaused && !still));
    /* a take that drifts is pulled back to the first one */
    master.addEventListener('timeupdate', () => {
      const t = master.currentTime;
      vs.forEach(v => { if (v !== master && !v.paused && v.readyState >= 2 && Math.abs(v.currentTime - t) > 0.25) v.currentTime = t; });
    });
    group.addEventListener('click', () => { userPaused = !userPaused; if (userPaused) stop(); else start(); });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(es => es.forEach(en => { if (en.isIntersecting) loadAll(); }), { rootMargin: '500px 0px' }).observe(group);
      new IntersectionObserver(es => es.forEach(en => {
        inView = en.isIntersecting && en.intersectionRatio >= 0.1;
        if (inView) start(); else stop();
      }), { threshold: [0, 0.1, 0.5] }).observe(group);
    } else { inView = true; start(); }
  });

  /* ---------------------------------------------------------------- equations */
  function renderMath() {
    if (typeof katex === 'undefined') return;
    $$('[data-katex-display]').forEach(el => { try { katex.render(el.dataset.katexDisplay, el, { displayMode: true, throwOnError: false }); } catch (e) {} });
    $$('[data-katex]').forEach(el => { try { katex.render(el.dataset.katex, el, { displayMode: false, throwOnError: false }); } catch (e) {} });
  }

  /* ---------------------------------------------------------------- force coordinate, interactive
     Frames and forces of the trained policy holding a box in simulation with the coordinate fixed at five values. */
  const S_VALUES = [-2, -1, 0, 1, 2];
  const QUANT = [2.3, 15.9, 50.0, 84.1, 97.7];
  const DIAL = {
    sw2: { name: 'Two-finger grasp', grip: [5.25, 7.53, 11.02, 14.48, 16.61],
           pads: { Thumb: [2.63, 3.75, 5.48, 7.18, 8.23], Index: [2.63, 3.78, 5.54, 7.29, 8.38], Middle: [0, 0, 0, 0, 0] } },
    sw3: { name: 'Three-finger grasp', grip: [7.26, 11.87, 19.10, 26.46, 31.50],
           pads: { Thumb: [3.61, 5.92, 9.53, 13.18, 15.73], Index: [1.91, 3.05, 4.91, 6.86, 8.34], Middle: [1.74, 2.91, 4.66, 6.43, 7.44] } },
  };
  const RAMP = [[0, [213, 236, 187]], [0.34, [142, 207, 176]], [0.66, [87, 177, 171]], [1, [57, 125, 183]]];
  const ramp = u => {
    u = clamp(u, 0, 1);
    for (let i = 1; i < RAMP.length; i++) if (u <= RAMP[i][0]) {
      const [a, ca] = RAMP[i - 1], [b, cb] = RAMP[i], k = (u - a) / (b - a);
      return 'rgb(' + ca.map((c, j) => Math.round(c + (cb[j] - c) * k)).join(',') + ')';
    }
    return 'rgb(57,125,183)';
  };
  $$('[data-dial]').forEach(el => {
    const stage = $('[data-dial-stage]', el), range = $('[data-dial-range]', el), bell = $('[data-dial-bell]', el);
    const outF = $('[data-dial-force]', el), outS = $('[data-dial-s]', el), outQ = $('[data-dial-q]', el), outName = $('[data-dial-name]', el);
    const padsEl = $('[data-dial-pads]', el), ticks = $$('[data-dial-ticks] button', el), modes = $$('[data-dial-mode]', el);
    let mode = 'sw2', idx = 2, shown = DIAL.sw2.grip[2], tween = 0, auto = 0, touched = false;
    const file = (m, i) => 'assets/img/sweep_' + m + '_' + (S_VALUES[i] < 0 ? S_VALUES[i] : 'p' + S_VALUES[i]) + '.webp?v=1';
    const imgs = {};
    Object.keys(DIAL).forEach(m => {
      imgs[m] = S_VALUES.map((s, i) => {
        const im = new Image();
        im.alt = ''; im.decoding = 'async'; im.loading = m === 'sw2' ? 'eager' : 'lazy';
        im.src = file(m, i);
        stage.insertBefore(im, stage.firstChild);
        return im;
      });
    });
    const padRows = {};
    Object.keys(DIAL.sw2.pads).forEach(name => {
      const n = document.createElement('span'); n.className = 'pads__name'; n.textContent = name;
      const t = document.createElement('span'); t.className = 'pads__track';
      const f = document.createElement('span'); f.className = 'pads__fill'; t.appendChild(f);
      const v = document.createElement('span'); v.className = 'pads__val';
      padsEl.append(n, t, v);
      padRows[name] = { n, f, v };
    });

    function drawBell() {
      const k = (parseFloat(getComputedStyle(root).fontSize) || 16) / 16;
      const W = Math.max(240, Math.round(bell.getBoundingClientRect().width)), H = Math.round(84 * k), base = H - 10, top = 8, inset = 12;
      bell.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
      const xOf = s => inset + (s + 2) / 4 * (W - 2 * inset), sOf = x => (x - inset) / (W - 2 * inset) * 4 - 2;
      const yOf = s => base - Math.exp(-s * s / 2) * (base - top);
      const s0 = S_VALUES[idx], x0 = xOf(s0);
      let curve = '', area = 'M0 ' + base;
      for (let x = 0; x <= W; x += 2) { const y = yOf(sOf(x)).toFixed(2); curve += (x ? 'L' : 'M') + x + ' ' + y; if (x <= x0) area += 'L' + x + ' ' + y; }
      area += 'L' + x0.toFixed(1) + ' ' + yOf(s0).toFixed(2) + 'L' + x0.toFixed(1) + ' ' + base + 'Z';
      bell.innerHTML =
        '<defs><linearGradient id="bellg" gradientUnits="userSpaceOnUse" x1="' + xOf(-2) + '" x2="' + xOf(2) + '" y1="0" y2="0">' +
        '<stop offset="0" stop-color="#CBE6AE"/><stop offset=".34" stop-color="#8ECFB0"/><stop offset=".66" stop-color="#57B1AB"/><stop offset="1" stop-color="#397DB7"/></linearGradient></defs>' +
        '<path d="' + area + '" fill="url(#bellg)" opacity=".55"/>' +
        '<path d="' + curve + '" fill="none" stroke="#8893A3" stroke-width="1.5"/>' +
        '<path d="M0 ' + base + 'H' + W + '" stroke="#CFCFC9" stroke-width="1"/>' +
        '<path d="M' + x0.toFixed(1) + ' ' + base + 'V' + yOf(s0).toFixed(2) + '" stroke="#111214" stroke-width="1.5"/>' +
        '<circle cx="' + x0.toFixed(1) + '" cy="' + yOf(s0).toFixed(2) + '" r="4.5" fill="#fff" stroke="#111214" stroke-width="1.5"/>';
    }
    function setForce(to) {
      cancelAnimationFrame(tween);
      if (still) { shown = to; outF.textContent = to.toFixed(2); return; }
      const from = shown, t0 = performance.now();
      const step = now => {
        const p = clamp((now - t0) / 320, 0, 1), e = 1 - Math.pow(1 - p, 3);
        shown = from + (to - from) * e; outF.textContent = shown.toFixed(2);
        if (p < 1) tween = requestAnimationFrame(step);
      };
      tween = requestAnimationFrame(step);
    }
    function render() {
      const d = DIAL[mode], s = S_VALUES[idx];
      Object.keys(imgs).forEach(m => imgs[m].forEach((im, i) => im.classList.toggle('is-on', m === mode && i === idx)));
      setForce(d.grip[idx]);
      outS.textContent = 's = ' + (s > 0 ? '+' + s : s < 0 ? '−' + Math.abs(s) : '0');
      outQ.textContent = QUANT[idx].toFixed(1) + '%';
      outName.textContent = d.name;
      range.value = s;
      range.setAttribute('aria-valuetext', 'force coordinate ' + s + ', grip force ' + d.grip[idx].toFixed(2) + ' newtons');
      ticks.forEach(b => b.classList.toggle('is-on', +b.dataset.v === s));
      modes.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.dialMode === mode)));
      Object.keys(padRows).forEach(name => {
        const f = d.pads[name][idx], r = padRows[name], on = f > 0.2;
        r.f.style.width = (on ? clamp(f / 16, 0, 1) * 100 : 0) + '%';
        r.f.style.background = ramp(f / 10);
        r.v.textContent = on ? f.toFixed(2) + ' N' : 'no contact';
        [r.n, r.v].forEach(x => x.classList.toggle('pads__row--off', !on));
        r.n.style.color = on ? '' : 'var(--text-muted)'; r.v.style.color = on ? '' : 'var(--text-muted)';
      });
      drawBell();
    }
    const stopAuto = () => { touched = true; clearInterval(auto); };
    range.addEventListener('input', () => { stopAuto(); idx = S_VALUES.indexOf(+range.value); render(); });
    ['pointerdown', 'keydown'].forEach(ev => range.addEventListener(ev, stopAuto));
    ticks.forEach(b => b.addEventListener('click', () => { stopAuto(); idx = S_VALUES.indexOf(+b.dataset.v); render(); }));
    modes.forEach(b => b.addEventListener('click', () => { stopAuto(); mode = b.dataset.dialMode; render(); }));
    if ('ResizeObserver' in window) new ResizeObserver(drawBell).observe(bell);
    render();
    /* until the visitor takes over, the coordinate sweeps slowly while the plate is in view */
    if (!still && 'IntersectionObserver' in window) {
      const seq = [3, 4, 3, 2, 1, 0, 1, 2]; let k = 0;
      new IntersectionObserver(es => es.forEach(en => {
        clearInterval(auto);
        if (en.isIntersecting && !touched) auto = setInterval(() => { idx = seq[k++ % seq.length]; render(); }, 1500);
      }), { threshold: 0.45 }).observe(el);
    }
  });

  /* ---------------------------------------------------------------- grouped bars: success rates and grasp changes
     Success rate in percent. Real hand: 20 trials per method and condition. Simulation: mean and standard
     deviation over five seeds, 4,800 episodes per method. Grasp changes: share of holds in percent, five seeds
     (Fig. 6(b) of the paper). A chart may set its size (w, h, about the width it is shown at), the top of its
     axis and its ticks, write the value on every bar (labels: 'all') and go without the band of a summary group. */
  const CHARTS = {
    real: {
      aria: 'Grouped bars of the success rate on the real hand for three methods in four conditions and over all 80 trials. TACT is highest in every group, at 81.3% over all trials.',
      head: 'Success rate (%)', dec: 0,
      groups: ['Steel Ball Pouring', 'Blind Cup, empty', 'Blind Cup, 200 g', 'Blind Cup, 300 g', 'All 80 trials'],
      methods: [
        { key: 'std',  name: 'Standard FM',          v: [20, 90, 40, 0, 37.5] },
        { key: 'cond', name: 'Force-conditioned FM', v: [45, 90, 55, 15, 51.3] },
        { key: 'ours', name: 'TACT',                 v: [80, 95, 85, 65, 81.3] },
      ],
    },
    sim: {
      aria: 'Grouped bars of the success rate in simulation for five methods on four tasks and their average. TACT is highest in every group, at 85.7% on average.',
      head: 'Success rate (%) ± s.d.', dec: 1,
      groups: ['Load Cycle', 'Steady Load', 'Blind Box', 'Fragile Load', 'Average'],
      methods: [
        { key: 'std',  name: 'Standard FM',          v: [57.7, 58.2, 58.5, 55.0, 57.3], sd: [4.2, 4.2, 3.5, 3.8, 3.8] },
        { key: 'tac',  name: 'Tactile-input FM',     v: [60.9, 61.5, 61.2, 58.6, 60.5], sd: [3.5, 3.5, 1.4, 2.7, 2.8] },
        { key: 'cond', name: 'Force-conditioned FM', v: [71.8, 72.2, 76.8, 72.2, 73.0], sd: [3.1, 2.7, 2.4, 2.7, 2.7] },
        { key: 'fix',  name: 'TACT (fixed s = 0)', html: 'TACT (fixed <em>s</em> = 0)', v: [63.9, 63.9, 65.5, 63.9, 64.2], sd: [5.8, 5.9, 5.8, 5.9, 5.8] },
        { key: 'ours', name: 'TACT',                 v: [85.9, 85.8, 87.9, 83.7, 85.7], sd: [1.9, 2.3, 1.6, 1.8, 1.9] },
      ],
    },
    grasp: {
      aria: 'Grouped bars of three measures of the grasp for two methods. With the steered force condition the fingers in contact change in 33.1% of the holds, the box rotates by more than 15 degrees in 53.3% and exceeds the pose limits in 61.2%. With TACT the shares are 0.0%, 7.1% and 13.6%.',
      head: 'Share of holds (%)', dec: 1, w: 640, h: 336, top: 78, ticks: [0, 25, 50, 75], labels: 'all', band: false, bw: 46,
      groups: ['Contact-set changes', 'Rotation over 15°', 'Pose limits exceeded'],
      methods: [
        { key: 'steer', name: 'Force-cond. FM + steering', v: [33.1, 53.3, 61.2] },
        { key: 'ours',  name: 'TACT',                      v: [0.0, 7.1, 13.6] },
      ],
    },
  };
  const tip = $('[data-tip]');
  /* the tooltip stands beside the hovered group (box = its rectangle), so the group's own bars stay visible */
  const showTip = (html, box) => {
    if (tip.dataset.html !== html) { tip.innerHTML = html; tip.dataset.html = html; }
    tip.classList.add('is-on');
    const r = tip.getBoundingClientRect(), pad = 12;
    let tx = box.right + 10, ty = clamp(box.top + 6, navH() + 8, innerHeight - r.height - pad);
    if (tx + r.width > innerWidth - pad) tx = box.left - r.width - 10;
    if (tx < pad) { tx = clamp(box.left + box.width / 2 - r.width / 2, pad, innerWidth - r.width - pad); ty = Math.max(navH() + 8, box.top - r.height - 10); }
    tip.style.left = tx + 'px'; tip.style.top = ty + 'px';
  };
  const hideTip = () => tip.classList.remove('is-on');
  const cvar = k => 'var(--m-' + k + ')', lvar = k => 'var(--m-' + k + '-line)';

  $$('[data-chart]').forEach(fig => {
    const D = CHARTS[fig.dataset.chart]; if (!D) return;
    const num = v => (D.dec === 0 && Number.isInteger(v)) ? String(v) : v.toFixed(1);
    const last = D.groups.length - 1, summary = D.band !== false;
    const plot = $('[data-chart-plot]', fig), legend = $('[data-chart-legend]', fig), tableEl = $('[data-chart-table]', fig);
    const W = D.w || 1000, H = D.h || 372, m = { l: 44, r: 6, t: 26, b: 42 };
    const iw = W - m.l - m.r, ih = H - m.t - m.b, band = iw / D.groups.length;
    const y = v => m.t + ih - v / (D.top || 100) * ih;
    const svg = svgEl('svg', { viewBox: '0 0 ' + W + ' ' + H, role: 'img', 'aria-label': D.aria }, plot);
    /* the summary group on a quiet band */
    if (summary) svgEl('rect', { x: m.l + band * last + 6, y: m.t - 14, width: band - 6, height: ih + 14, rx: 8, fill: '#F4F4F1' }, svg);
    (D.ticks || [0, 25, 50, 75, 100]).forEach(t => {
      svgEl('path', { d: 'M' + m.l + ' ' + y(t) + 'H' + (W - m.r), stroke: t === 0 ? '#CFCFC9' : '#E6E6E2', 'stroke-width': 1, 'stroke-dasharray': t === 0 ? '' : '3 4' }, svg);
      const tx = svgEl('text', { x: m.l - 10, y: y(t) + 5, 'text-anchor': 'end', class: 'ax' }, svg); tx.textContent = t;
    });
    const unit = svgEl('text', { x: m.l - 10, y: m.t - 11, 'text-anchor': 'end', class: 'ax' }, svg); unit.textContent = '%';
    const n = D.methods.length, gap = 3, pad = band * 0.17, bw = Math.min(D.bw || 30, (band - 2 * pad - gap * (n - 1)) / n);
    const off = (band - (n * bw + (n - 1) * gap)) / 2;
    const bars = [];
    D.groups.forEach((g, gi) => {
      const gx = m.l + band * gi;
      D.methods.forEach((me, mi) => {
        const x = gx + off + mi * (bw + gap), v = me.v[gi], sd = me.sd ? me.sd[gi] : 0, y0 = y(0), y1 = Math.min(y(v), y0 - 2), r = Math.min(3.5, (y0 - y1) / 2);
        const grow = svgEl('g', { class: 'grow', style: '--bar-delay:' + (gi * 70 + mi * 28) + 'ms' }, svg);
        const b = svgEl('path', { class: 'bar', 'data-m': me.key, 'data-g': gi,
          d: 'M' + x + ' ' + y0 + 'V' + (y1 + r) + 'Q' + x + ' ' + y1 + ' ' + (x + r) + ' ' + y1 + 'H' + (x + bw - r) + 'Q' + (x + bw) + ' ' + y1 + ' ' + (x + bw) + ' ' + (y1 + r) + 'V' + y0 + 'Z',
          fill: cvar(me.key), stroke: lvar(me.key), 'stroke-width': 1 }, grow);
        bars.push(b);
        const cx = x + bw / 2;
        if (sd) {
          const w = svgEl('path', { class: 'whisk late', 'data-m': me.key, 'data-g': gi, fill: 'none', stroke: me.key === 'ours' ? '#111214' : '#3F434A', 'stroke-width': 1.2, 'stroke-linecap': 'round',
            d: 'M' + cx + ' ' + y(v - sd) + 'V' + y(v + sd) + 'M' + (cx - 4) + ' ' + y(v + sd) + 'H' + (cx + 4) + 'M' + (cx - 4) + ' ' + y(v - sd) + 'H' + (cx + 4) }, svg);
          bars.push(w);
        }
        if (me.key === 'ours' || D.labels === 'all') { const t = svgEl('text', { x: cx, y: Math.min(y(v + sd), y0 - 2) - 8, 'text-anchor': 'middle', class: 'val late' + (me.key === 'ours' ? '' : ' val--soft') }, svg); t.textContent = num(v); }
      });
      const lab = svgEl('text', { x: gx + band / 2, y: H - 12, 'text-anchor': 'middle', class: 'grp' + (summary && gi === last ? ' grp--avg' : '') }, svg); lab.textContent = g;
    });
    /* one hover and focus target per group */
    const hot = (pred) => { svg.classList.add('is-dim'); bars.forEach(b => b.classList.toggle('is-hot', pred(b))); };
    const cool = () => { svg.classList.remove('is-dim'); bars.forEach(b => b.classList.remove('is-hot')); hideTip(); };
    const cell = (me, gi) => num(me.v[gi]) + '%' + (me.sd ? ' ± ' + me.sd[gi].toFixed(1) : '');
    const groupTip = gi => '<b>' + D.groups[gi] + '</b>' + D.methods.map(me =>
      '<div class="' + (me.key === 'ours' ? 'is-ours' : '') + '" style="--c:' + cvar(me.key) + ';--cl:' + lvar(me.key) + '"><i></i><em class="tip__n">' + (me.html || me.name) + '</em><span>' + cell(me, gi) + '</span></div>').join('');
    D.groups.forEach((g, gi) => {
      const hit = svgEl('rect', { x: m.l + band * gi, y: m.t - 14, width: band, height: ih + 14 + m.b, fill: 'transparent', tabindex: 0, role: 'button',
        'aria-label': g + '. ' + D.methods.map(me => me.name + ' ' + num(me.v[gi]) + ' percent').join(', ') }, svg);
      hit.style.outline = 'none';
      const bandBox = () => { const r = hit.getBoundingClientRect(), k = r.width / band; return { left: r.left + pad * k * 0.6, right: r.right - pad * k * 0.6, top: r.top, width: r.width - pad * k * 1.2 }; };
      hit.addEventListener('pointerenter', () => { hot(b => +b.dataset.g === gi); showTip(groupTip(gi), bandBox()); });
      hit.addEventListener('pointermove', () => showTip(groupTip(gi), bandBox()));
      hit.addEventListener('pointerleave', cool);
      hit.addEventListener('focus', () => { hot(b => +b.dataset.g === gi); showTip(groupTip(gi), bandBox()); });
      hit.addEventListener('blur', cool);
    });
    addEventListener('scroll', hideTip, { passive: true });
    /* legend: hover a method to follow it across the groups */
    D.methods.forEach(me => {
      const it = document.createElement('span');
      it.className = 'legend__item' + (me.key === 'ours' ? ' legend__item--ours' : '');
      it.style.setProperty('--c', cvar(me.key)); it.style.setProperty('--cl', lvar(me.key));
      it.innerHTML = '<i></i><span>' + (me.key === 'ours' ? 'TACT (ours)' : me.html || me.name) + '</span>';
      it.addEventListener('pointerenter', () => { hot(b => b.dataset.m === me.key); legend.classList.add('is-dim'); it.classList.add('is-hot'); });
      it.addEventListener('pointerleave', () => { cool(); legend.classList.remove('is-dim'); it.classList.remove('is-hot'); });
      legend.appendChild(it);
    });
    /* table view of the same numbers, where the chart has one */
    if (!tableEl) return;
    let html = '<table class="tbl"><thead><tr><th scope="col">' + D.head + '</th>' + D.groups.map(g => '<th scope="col">' + g + '</th>').join('') + '</tr></thead><tbody>';
    D.methods.forEach(me => {
      html += '<tr' + (me.key === 'ours' ? ' class="is-ours"' : '') + '><th scope="row"><span class="tbl__sw" style="--c:' + cvar(me.key) + ';--cl:' + lvar(me.key) + '"></span>' + (me.html || me.name) + '</th>' +
        me.v.map((v, i) => '<td>' + num(v) + (me.sd ? '<small>±' + me.sd[i].toFixed(1) + '</small>' : '') + '</td>').join('') + '</tr>';
    });
    tableEl.innerHTML = html + '</tbody></table>';
    $$('[data-chart-view]', fig).forEach(btn => btn.addEventListener('click', () => {
      const tableOn = btn.dataset.chartView === 'table';
      $$('[data-chart-view]', fig).forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
      plot.hidden = tableOn; legend.hidden = tableOn; tableEl.hidden = !tableOn;
    }));
  });

  /* ---------------------------------------------------------------- simulation figures drawn from scripts/data.js */
  const DATA = window.TACT_DATA || {};
  /* an eased run from 0 to 1 over ms; returns a function that stops it */
  function tween(ms, fn) {
    if (still || ms <= 0) { fn(1); return () => {}; }
    let raf = 0; const t0 = performance.now();
    const step = now => { const p = clamp((now - t0) / ms, 0, 1); fn(1 - Math.pow(1 - p, 3)); if (p < 1) raf = requestAnimationFrame(step); };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }

  /* ---------------------------------------------------------------- Load Cycle: grip force and force coordinate over time
     Fig. 4 of the paper. The record is 12 s long and the playhead crosses it in 12 s. The part it has passed is
     drawn in full over a faint drawing of the whole record, and the legend carries the values at the playhead.
     The pointer takes the playhead over, and so do the arrow keys. Where the plot is wider than its frame, on a
     phone, the frame follows the playhead until a finger moves the plot. */
  $$('[data-lur]').forEach(fig => {
    const D = DATA.lur; if (!D) return;
    const plot = $('[data-lur-plot]', fig), legend = $('[data-lur-legend]', fig), toggle = $('[data-lur-toggle]', fig), clock = $('[data-lur-clock]', fig);
    const W = 1000, m = { l: 46, r: 14, t: 38 }, hA = 240, gapAB = 54, hB = 96, mb = 42;
    const topB = m.t + hA + gapAB, botB = topB + hB, H = botB + mb, iw = W - m.l - m.r;
    const T0 = D.t0, SPAN = 12, tEnd = T0 + (D.n - 1) / D.hz, GA = 32, SB = 2.5;
    const X = t => m.l + (t - T0) / SPAN * iw, YA = v => m.t + hA - v / GA * hA, YB = v => topB + hB / 2 - v / SB * hB / 2;
    const f1 = v => v.toFixed(1);
    const xs = D.load.map((_, i) => X(T0 + i / D.hz));
    const line = (a, Y) => a.map((v, i) => (i ? 'L' : 'M') + f1(xs[i]) + ' ' + f1(Y(v))).join('');
    const back = (a, Y) => a.map((_, i) => { const j = D.n - 1 - i; return 'L' + f1(xs[j]) + ' ' + f1(Y(a[j])); }).join('');
    const area = (lo, hi, Y) => line(hi, Y) + back(lo, Y) + 'Z';
    const C = { load: '#C9CFD6', need: '#3F434A', steer: '#8893A3', firm: '#2E3440', ours: '#17807A' };

    const svg = svgEl('svg', { viewBox: '0 0 ' + W + ' ' + H, role: 'img',
      'aria-label': 'Grip force and force coordinate over two load cycles. When the 6 newton load arrives, the force coordinate of TACT rises to its upper bound of +2 and its grip force rises from about 12 to 17 newtons. After the load is removed, both fall again. With the force coordinate fixed at +2 the grip force stays near 17 newtons throughout. The steered Force-conditioned FM raises its grip force to about 24 newtons and keeps most of it after the load is removed.' }, plot);
    const defs = svgEl('defs', {}, svg);
    const hatch = svgEl('pattern', { id: 'lur-hatch', width: 7, height: 7, patternUnits: 'userSpaceOnUse', patternTransform: 'rotate(45)' }, defs);
    svgEl('path', { d: 'M0.5 0V7', stroke: C.ours, 'stroke-width': 1.2, opacity: 0.62 }, hatch);
    const clipRect = svgEl('rect', { x: 0, y: 0, width: still ? W : 0, height: H }, svgEl('clipPath', { id: 'lur-past' }, defs));

    /* axes: grip force above, force coordinate below, one time axis */
    [0, 10, 20, 30].forEach(v => {
      svgEl('path', { d: 'M' + m.l + ' ' + f1(YA(v)) + 'H' + (W - m.r), stroke: v ? '#E6E6E2' : '#CFCFC9', 'stroke-width': 1, 'stroke-dasharray': v ? '3 4' : '' }, svg);
      svgEl('text', { x: m.l - 10, y: f1(YA(v) + 5), 'text-anchor': 'end', class: 'ax' }, svg).textContent = v;
    });
    [-2, 0, 2].forEach(v => {
      svgEl('path', { d: 'M' + m.l + ' ' + f1(YB(v)) + 'H' + (W - m.r), stroke: '#E6E6E2', 'stroke-width': 1, 'stroke-dasharray': '3 4' }, svg);
      svgEl('text', { x: m.l - 10, y: f1(YB(v) + 5), 'text-anchor': 'end', class: 'ax' }, svg).textContent = v > 0 ? '+' + v : v < 0 ? '−' + -v : '0';
    });
    svgEl('path', { d: 'M' + m.l + ' ' + botB + 'H' + (W - m.r), stroke: '#CFCFC9', 'stroke-width': 1 }, svg);
    for (let s = 0; s <= 10; s += 2) {
      svgEl('path', { d: 'M' + f1(X(s)) + ' ' + botB + 'v5', stroke: '#CFCFC9', 'stroke-width': 1 }, svg);
      svgEl('text', { x: f1(X(s)), y: botB + 24, 'text-anchor': 'middle', class: 'ax' }, svg).textContent = s;
    }
    svgEl('text', { x: W - m.r, y: botB + 24, 'text-anchor': 'end', class: 'ax' }, svg).textContent = 'Time (s)';
    svgEl('text', { x: 0, y: m.t - 16, class: 'lab' }, svg).textContent = 'Grip force (N)';
    const labB = svgEl('text', { x: 0, y: topB - 18, class: 'lab' }, svg);
    labB.append('Force coordinate ');
    svgEl('tspan', { 'font-family': 'KaTeX_Math, Times New Roman, serif', 'font-style': 'italic' }, labB).textContent = 's';
    const sOut = svgEl('tspan', { class: 'v' }, labB);

    /* the record: hidden load, bands, the grip force saved against the fixed coordinate, required grip force, medians */
    const up = D.firm.m.map((v, i) => Math.max(v, D.ours.m[i]));
    const draw = g => {
      svgEl('path', { d: line(D.load, YA) + 'L' + f1(xs[D.n - 1]) + ' ' + f1(YA(0)) + 'L' + f1(xs[0]) + ' ' + f1(YA(0)) + 'Z', fill: C.load, opacity: 0.62 }, g);
      ['steer', 'firm', 'ours'].forEach(k => svgEl('path', { d: area(D[k].lo, D[k].hi, YA), fill: C[k], opacity: k === 'firm' ? 0.09 : 0.16 }, g));
      svgEl('path', { d: area(D.ours.m, up, YA), fill: 'url(#lur-hatch)' }, g);
      svgEl('path', { d: line(D.need, YA), fill: 'none', stroke: C.need, 'stroke-width': 1.3, 'stroke-dasharray': '3 4', opacity: 0.8 }, g);
      svgEl('path', { d: line(D.steer.m, YA), fill: 'none', stroke: C.steer, 'stroke-width': 2.2, 'stroke-linejoin': 'round' }, g);
      svgEl('path', { d: line(D.firm.m, YA), fill: 'none', stroke: C.firm, 'stroke-width': 1.9, 'stroke-dasharray': '7 5', 'stroke-linejoin': 'round' }, g);
      svgEl('path', { d: line(D.ours.m, YA), fill: 'none', stroke: C.ours, 'stroke-width': 3, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }, g);
      svgEl('path', { d: area(D.s.lo, D.s.hi, YB), fill: C.ours, opacity: 0.16 }, g);
      svgEl('path', { d: line(D.s.m, YB), fill: 'none', stroke: C.ours, 'stroke-width': 3, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }, g);
    };
    if (!still) draw(svgEl('g', { class: 'lur__ghost' }, svg));
    const live = svgEl('g', { class: 'lur__live', 'clip-path': 'url(#lur-past)' }, svg);
    draw(live);

    /* the instants at which the load starts to rise or to fall */
    D.events.forEach(([t, name]) => {
      const x = f1(X(t));
      svgEl('path', { d: 'M' + x + ' ' + (m.t - 8) + 'V' + (m.t + hA) + 'M' + x + ' ' + topB + 'V' + botB, stroke: '#6A6F78', 'stroke-width': 1, 'stroke-dasharray': '1.5 3.5' }, svg);
      svgEl('text', { x: f1(X(t) + 7), y: m.t - 16, class: 'ev' }, svg).textContent = name;
    });

    /* legend: a sample of each mark, its name, and its value at the playhead */
    const ITEMS = [
      ['load', 'Hidden load', '<rect x="1" y="2" width="26" height="10" rx="2.5" fill="' + C.load + '" opacity=".8"/>'],
      ['need', 'Required grip force', '<path d="M1 7H27" stroke="' + C.need + '" stroke-width="1.5" stroke-dasharray="3 3.6" opacity=".8"/>'],
      ['steer', 'Force-cond. FM + steering', '<path d="M2 7H26" stroke="' + C.steer + '" stroke-width="2.4" stroke-linecap="round"/>'],
      ['firm', 'TACT (fixed <em>s</em> = +2)', '<path d="M1 7H27" stroke="' + C.firm + '" stroke-width="2" stroke-dasharray="7 4"/>'],
      ['ours', 'TACT (ours)', '<path d="M2 7H26" stroke="' + C.ours + '" stroke-width="3.2" stroke-linecap="round"/>'],
    ];
    const outs = {};
    ITEMS.forEach(([k, name, key]) => {
      const it = document.createElement('span');
      it.className = 'legend__item' + (k === 'ours' ? ' legend__item--ours' : '');
      it.innerHTML = '<svg class="legend__key" viewBox="0 0 28 14" aria-hidden="true">' + key + '</svg><span>' + name + '</span><b class="legend__v"></b>';
      outs[k] = $('.legend__v', it);
      legend.appendChild(it);
    });
    if (still) return;

    /* playhead */
    const head = svgEl('g', { class: 'lur__head' }, svg);
    svgEl('path', { d: 'M0 ' + (m.t - 8) + 'V' + (m.t + hA) + 'M0 ' + topB + 'V' + botB, stroke: '#111214', 'stroke-width': 1, opacity: 0.5 }, head);
    const dot = c => svgEl('circle', { r: 5, cx: 0, fill: c, stroke: '#fff', 'stroke-width': 2 }, head);
    const dots = { steer: dot(C.steer), firm: dot(C.firm), ours: dot(C.ours), s: dot(C.ours) };
    const hit = svgEl('rect', { class: 'lur__hit', x: m.l, y: m.t - 8, width: iw, height: botB - m.t + 8, fill: 'transparent', tabindex: 0, role: 'slider',
      'aria-label': 'Time in the Load Cycle record, in seconds', 'aria-valuemin': T0, 'aria-valuemax': f1(tEnd), 'aria-valuenow': T0 }, svg);

    const series = k => k === 'load' ? D.load : k === 'need' ? D.need : D[k].m;
    const put = (el, tx) => { if (el.textContent !== tx) el.textContent = tx; };
    let t = T0;
    function render() {
      const u = clamp((t - T0) * D.hz, 0, D.n - 1), i0 = Math.floor(u), i1 = Math.min(D.n - 1, i0 + 1), w = u - i0;
      const at = a => a[i0] + (a[i1] - a[i0]) * w, x = f1(X(t));
      clipRect.setAttribute('width', x);
      head.setAttribute('transform', 'translate(' + x + ' 0)');
      ['steer', 'firm', 'ours'].forEach(k => dots[k].setAttribute('cy', f1(YA(at(D[k].m)))));
      dots.s.setAttribute('cy', f1(YB(at(D.s.m))));
      ITEMS.forEach(([k]) => put(outs[k], at(series(k)).toFixed(1) + ' N'));
      const sv = at(D.s.m);
      put(sOut, ' = ' + (Math.abs(sv) < 0.005 ? '0.00' : (sv > 0 ? '+' : '−') + Math.abs(sv).toFixed(2)));
      put(clock, (t < -0.05 ? '−' : '') + Math.abs(t).toFixed(1) + ' s');
    }

    /* the sweep: across the record in real time, a rest at the end, a fade, and again */
    let raf = 0, last = 0, phase = 'run', rest = 0, visible = false, paused = false, scrub = false;
    let frameW = 0, plotW = 0, follow = true;
    const measure = () => { frameW = plot.clientWidth; plotW = plot.scrollWidth; };
    const pan = () => { if (follow && plotW - frameW > 4) plot.scrollLeft = clamp(X(t) / W * plotW - frameW * 0.62, 0, plotW - frameW); };
    const step = now => {
      const dt = Math.min(0.1, (now - last) / 1000); last = now;
      if (phase === 'run') {
        t += dt;
        if (t >= tEnd) { t = tEnd; phase = 'rest'; rest = 0; head.classList.add('is-off'); }
        render(); pan();
      } else {
        rest += dt;
        if (phase === 'rest' && rest > 1.5) { phase = 'fade'; rest = 0; live.classList.add('is-out'); }
        else if (phase === 'fade' && rest > 0.45) { phase = 'run'; t = T0; follow = true; render(); pan(); live.classList.remove('is-out'); head.classList.remove('is-off'); }
      }
      raf = requestAnimationFrame(step);
    };
    const sync = () => {
      const want = visible && !paused && !scrub && !document.hidden;
      if (want && !raf) { last = performance.now(); raf = requestAnimationFrame(step); }
      else if (!want && raf) { cancelAnimationFrame(raf); raf = 0; }
    };
    const take = to => { phase = 'run'; live.classList.remove('is-out'); head.classList.remove('is-off'); t = clamp(to, T0, tEnd); render(); hit.setAttribute('aria-valuenow', t.toFixed(1)); };
    const setPaused = p => { paused = p; toggle.setAttribute('aria-pressed', String(p)); toggle.setAttribute('aria-label', p ? 'Play the sweep' : 'Pause the sweep'); sync(); };
    const tAt = e => { const r = hit.getBoundingClientRect(); return T0 + clamp((e.clientX - r.left) / r.width, 0, 1) * SPAN; };
    hit.addEventListener('pointermove', e => { if (e.pointerType === 'touch') return; if (!scrub) { scrub = true; sync(); } take(tAt(e)); });
    hit.addEventListener('pointerleave', () => { if (scrub) { scrub = false; sync(); } });
    hit.addEventListener('pointerdown', e => { if (e.pointerType !== 'touch') take(tAt(e)); });
    hit.addEventListener('click', e => take(tAt(e)));
    ['touchstart', 'wheel'].forEach(ev => plot.addEventListener(ev, () => { follow = false; }, { passive: true }));
    if ('ResizeObserver' in window) new ResizeObserver(measure).observe(plot);
    measure();
    hit.addEventListener('keydown', e => {
      const d = { ArrowLeft: -0.25, ArrowDown: -0.25, ArrowRight: 0.25, ArrowUp: 0.25, PageDown: -1, PageUp: 1 }[e.key];
      if (d === undefined && e.key !== 'Home' && e.key !== 'End') return;
      e.preventDefault(); setPaused(true);
      take(e.key === 'Home' ? T0 : e.key === 'End' ? tEnd : t + d);
      follow = true; pan();
    });
    toggle.addEventListener('click', () => { if (paused && t >= tEnd) take(T0); if (paused) follow = true; setPaused(!paused); });
    if ('IntersectionObserver' in window) new IntersectionObserver(es => es.forEach(en => { visible = en.isIntersecting && en.intersectionRatio >= 0.3; sync(); }), { threshold: [0, 0.3, 0.6] }).observe(fig);
    else { visible = true; sync(); }
    document.addEventListener('visibilitychange', sync);
    render();
  });

  /* ---------------------------------------------------------------- change in grip force when the load arrives
     Fig. 5 of the paper: one row per method with the 10th, 25th, 50th, 75th and 90th percentile. */
  $$('[data-rise]').forEach(fig => {
    const R = DATA.rise; if (!R) return;
    fig.classList.add('rise');
    const plot = $('[data-rise-plot]', fig);
    const NAME = { std: 'Standard FM', tac: 'Tactile-input FM', cond: 'Force-conditioned FM', fix: 'TACT (fixed s = 0)', ours: 'TACT (ours)' };
    const W = 640, mL = 186, mR = 78, mT = 34, pitch = 44, n = R.length, bot = mT + pitch * n, H = bot + 40, boxH = 24;
    const x0 = mL, x1 = W - mR, LIM = 12.5, X = v => x0 + (v + LIM) / (2 * LIM) * (x1 - x0), f1 = v => v.toFixed(1);
    const sgn = v => (v < 0 ? '−' : '+') + Math.abs(v).toFixed(1);
    const svg = svgEl('svg', { viewBox: '0 0 ' + W + ' ' + H, role: 'img',
      'aria-label': 'Change in grip force when the 6 newton load of Steady Load arrives, as box plots per method. Medians: ' + R.map(r => NAME[r.key] + ' ' + r.label + ' newtons').join(', ') + '.' }, plot);
    [-10, -5, 0, 5, 10].forEach(v => {
      svgEl('path', { d: 'M' + f1(X(v)) + ' ' + (mT - 4) + 'V' + bot, stroke: v ? '#E6E6E2' : '#B9BDC4', 'stroke-width': 1, 'stroke-dasharray': v ? '3 4' : '' }, svg);
      svgEl('text', { x: f1(X(v)), y: bot + 24, 'text-anchor': 'middle', class: 'ax' }, svg).textContent = v ? (v > 0 ? '+' : '−') + Math.abs(v) : '0';
    });
    svgEl('path', { d: 'M' + x0 + ' ' + bot + 'H' + x1, stroke: '#CFCFC9', 'stroke-width': 1 }, svg);
    svgEl('text', { x: x1 + 14, y: bot + 24, class: 'ax' }, svg).textContent = 'N';
    svgEl('text', { x: W - 2, y: mT - 14, 'text-anchor': 'end', class: 'ax head' }, svg).textContent = 'Median (N)';
    const rows = R.map((r, k) => {
      const y = mT + (k + 0.5) * pitch, ours = r.key === 'ours';
      const g = svgEl('g', { class: 'rise__row' }, svg);
      const name = svgEl('text', { x: mL - 16, y: y + 6, 'text-anchor': 'end', class: 'name' + (ours ? ' name--ours' : '') }, g);
      if (r.key === 'fix') { name.append('TACT (fixed '); svgEl('tspan', { 'font-family': 'KaTeX_Math, Times New Roman, serif', 'font-style': 'italic' }, name).textContent = 's'; name.append(' = 0)'); }
      else name.textContent = NAME[r.key];
      const box = svgEl('g', { class: 'rise__box', style: 'transform-origin:' + f1(X(r.med)) + 'px ' + y + 'px;--row-delay:' + k * 90 + 'ms' }, g);
      svgEl('path', { d: 'M' + f1(X(r.p10)) + ' ' + y + 'H' + f1(X(r.p90)) + 'M' + f1(X(r.p10)) + ' ' + (y - 5) + 'v10M' + f1(X(r.p90)) + ' ' + (y - 5) + 'v10', stroke: '#3F434A', 'stroke-width': 1.2, opacity: 0.72, fill: 'none' }, box);
      svgEl('rect', { x: f1(X(r.p25)), y: y - boxH / 2, width: f1(Math.max(2, X(r.p75) - X(r.p25))), height: boxH, rx: 3, fill: cvar(r.key), stroke: lvar(r.key), 'stroke-width': 1 }, box);
      svgEl('path', { class: 'late', style: '--row-delay:' + k * 90 + 'ms', d: 'M' + f1(X(r.med)) + ' ' + (y - boxH / 2 - 3) + 'v' + (boxH + 6), stroke: '#111214', 'stroke-width': ours ? 2.4 : 1.8, 'stroke-linecap': 'round' }, g);
      svgEl('text', { x: W - 2, y: y + 6, 'text-anchor': 'end', class: 'med late' + (ours ? ' med--ours' : ''), style: '--row-delay:' + k * 90 + 'ms' }, g).textContent = r.label;
      const hit = svgEl('rect', { x: 0, y: y - pitch / 2, width: W, height: pitch, fill: 'transparent', tabindex: 0, role: 'button',
        'aria-label': NAME[r.key] + '. Median ' + r.label + ' newtons, 25th to 75th percentile ' + sgn(r.p25) + ' to ' + sgn(r.p75) + ', 10th to 90th percentile ' + sgn(r.p10) + ' to ' + sgn(r.p90) + '.' }, svg);
      hit.style.outline = 'none';
      const html = '<b>' + (r.key === 'fix' ? 'TACT (fixed <em><em>s</em></em> = 0)' : NAME[r.key]) + '</b>' +
        '<div class="is-ours"><em class="tip__n">Median</em><span>' + r.label + ' N</span></div>' +
        '<div><em class="tip__n">25th to 75th percentile</em><span>' + sgn(r.p25) + ' to ' + sgn(r.p75) + ' N</span></div>' +
        '<div><em class="tip__n">10th to 90th percentile</em><span>' + sgn(r.p10) + ' to ' + sgn(r.p90) + ' N</span></div>';
      const boxOf = () => { const b = hit.getBoundingClientRect(), s = b.width / W; return { left: b.left + (x0 - 6) * s, right: b.left + (x1 + 6) * s, top: b.top, width: (x1 - x0 + 12) * s }; };
      const on = () => { svg.classList.add('is-dim'); rows.forEach(q => q.classList.toggle('is-hot', q === g)); showTip(html, boxOf()); };
      const off = () => { svg.classList.remove('is-dim'); rows.forEach(q => q.classList.remove('is-hot')); hideTip(); };
      hit.addEventListener('pointerenter', on); hit.addEventListener('pointermove', on); hit.addEventListener('pointerleave', off);
      hit.addEventListener('focus', on); hit.addEventListener('blur', off);
      return g;
    });
  });

  /* ---------------------------------------------------------------- example hold: two methods, four frames each
     Fig. 6(a) of the paper. A frame, the rotation of the box since the first frame, and under it the normal force
     of three fingertip pads over the 10.5 s of the record with the hidden load. The frames follow one another
     while the figure is in view, until the visitor picks one. */
  $$('[data-hold]').forEach(fig => {
    const Hd = DATA.hold; if (!Hd) return;
    const LABEL = ['Before the load', 'Full load', '1 s later', '2 s later'], METHOD = { steer: 'Force-cond. FM + steering', tact: 'TACT' };
    const PADS = ['thumb', 'index', 'middle'];
    const T = Hd.n / Hd.hz, tStep = Hd.steps.map(s => s / Hd.hz), btns = $$('[data-hold-step]', fig);
    let idx = still ? 3 : 0, headT = tStep[idx], stopHead = () => {}, timer = 0, touched = false, inView = false;
    const cols = $$('[data-hold-col]', fig).map(el => {
      const key = el.dataset.holdCol, stage = $('[data-hold-stage]', el), rot = Hd[key].rot;
      const c = { key, rot, stage, strip: $('[data-hold-strip]', el), deg: $('[data-hold-deg]', el), shown: rot[idx], stopDeg: () => {}, heads: null, tags: [] };
      c.imgs = Hd.steps.map((_, k) => {
        const im = new Image();
        im.alt = ''; im.decoding = 'async'; im.src = 'assets/img/hold_' + key + '_' + (k + 1) + '.webp?v=1';
        stage.insertBefore(im, stage.firstChild);
        if (im.decode) im.decode().catch(() => {});   /* decoded ahead, so the first cross-fade has its frame */
        return im;
      });
      stage.setAttribute('role', 'img');
      /* one row of the raster per pad, a strip one pixel high that the figure stretches */
      c.rows = PADS.map(p => {
        const cv = document.createElement('canvas'); cv.width = Hd.n; cv.height = 1;
        const g = cv.getContext('2d'), f = Hd[key].pads[p];
        for (let i = 0; i < Hd.n; i++) { g.fillStyle = f[i] >= Hd.contact_N ? ramp(f[i] / Hd.scale_N) : '#fff'; g.fillRect(i, 0, 1, 1); }
        return cv.toDataURL();
      });
      return c;
    });

    function drawStrip(c) {
      const k = (parseFloat(getComputedStyle(root).fontSize) || 16) / 16, r = v => Math.round(v * k);
      const W = Math.max(240, Math.round(c.strip.getBoundingClientRect().width)), fs = (15 * k).toFixed(1);
      const x0 = r(60), x1 = W - r(4), X = t => x0 + t / T * (x1 - x0);
      const tagS = Math.min(r(22), Math.floor(X(tStep[3]) - X(tStep[2])) - 3), top = tagS + r(7);
      const rowH = r(16), rowGap = Math.max(2, r(3)), rasH = 3 * rowH + 2 * rowGap;
      const loadTop = top + rasH + r(8), loadH = r(18), axisY = loadTop + loadH, H = axisY + r(26);
      c.strip.textContent = '';
      const svg = svgEl('svg', { viewBox: '0 0 ' + W + ' ' + H, width: W, height: H, role: 'img',
        'aria-label': METHOD[c.key] + ': normal force of the thumb, index and middle fingertip pads over the hold. ' + (c.key === 'steer' ? 'The middle finger comes into contact under the load and stays.' : 'The thumb and the index finger hold throughout, and the middle finger never touches.') }, c.strip);
      PADS.forEach((p, j) => {
        const y = top + j * (rowH + rowGap);
        svgEl('image', { href: c.rows[j], x: x0, y, width: x1 - x0, height: rowH, preserveAspectRatio: 'none' }, svg);
        svgEl('rect', { x: x0 + 0.5, y: y + 0.5, width: x1 - x0 - 1, height: rowH - 1, fill: 'none', stroke: 'rgba(17,18,20,0.12)', 'stroke-width': 1 }, svg);
        svgEl('text', { x: x0 - r(10), y: y + rowH / 2 + 5 * k, 'text-anchor': 'end', 'font-size': fs, class: 'pad' }, svg).textContent = p[0].toUpperCase() + p.slice(1);
      });
      let d = 'M' + x0 + ' ' + axisY;
      for (let i = 0; i < Hd.n; i += 2) d += 'L' + X((i + 0.5) / Hd.hz).toFixed(1) + ' ' + (axisY - Hd.load[i] / 6 * loadH).toFixed(1);
      svgEl('path', { d: d + 'L' + x1 + ' ' + axisY + 'Z', fill: '#C9CFD6', opacity: 0.75 }, svg);
      svgEl('text', { x: x0 - r(10), y: axisY - loadH / 2 + 5 * k, 'text-anchor': 'end', 'font-size': fs }, svg).textContent = '6 N load';
      svgEl('path', { d: 'M' + x0 + ' ' + axisY + 'H' + x1, stroke: '#CFCFC9', 'stroke-width': 1 }, svg);
      for (let s = 0; s <= 10; s += 2) {
        svgEl('path', { d: 'M' + X(s).toFixed(1) + ' ' + axisY + 'v' + r(4), stroke: '#CFCFC9', 'stroke-width': 1 }, svg);
        svgEl('text', { x: X(s).toFixed(1), y: axisY + r(20), 'text-anchor': s ? 'middle' : 'start', 'font-size': fs }, svg).textContent = s;
      }
      svgEl('text', { x: x0 - r(10), y: axisY + r(20), 'text-anchor': 'end', 'font-size': fs }, svg).textContent = 'Time (s)';
      /* the four frame steps, and the playhead on the shown one */
      c.tags = tStep.map((t, j) => {
        const x = X(t);
        svgEl('path', { d: 'M' + x.toFixed(1) + ' ' + top + 'V' + axisY, stroke: '#111214', 'stroke-width': 1, opacity: 0.28 }, svg);
        const g = svgEl('g', { class: 'hold__tag', tabindex: 0, role: 'button', 'aria-label': 'Frame ' + (j + 1) + ', ' + LABEL[j] }, svg);
        svgEl('rect', { x: (x - tagS / 2).toFixed(1), y: 0.5, width: tagS, height: tagS, rx: r(4) }, g);
        svgEl('text', { x: x.toFixed(1), y: (tagS / 2 + 4.6 * k).toFixed(1), 'text-anchor': 'middle', 'font-size': (12.5 * k).toFixed(1) }, g).textContent = j + 1;
        g.addEventListener('click', () => pick(j));
        g.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(j); } });
        return g;
      });
      c.head = svgEl('path', { d: 'M0 ' + (top - r(3)) + 'V' + axisY, stroke: '#111214', 'stroke-width': 2, 'stroke-linecap': 'round' }, svg);
      c.X = X;
      c.head.setAttribute('transform', 'translate(' + X(headT).toFixed(1) + ' 0)');
      c.tags.forEach((g, j) => g.classList.toggle('is-on', j === idx));
    }

    function show(animate) {
      cols.forEach(c => {
        c.imgs.forEach((im, j) => im.classList.toggle('is-on', j === idx));
        c.tags.forEach((g, j) => g.classList.toggle('is-on', j === idx));
        c.stage.setAttribute('aria-label', METHOD[c.key] + ', ' + LABEL[idx].toLowerCase() + '. The box has turned by ' + c.rot[idx] + ' degrees since the first frame.');
        c.stopDeg();
        const from = c.shown, to = c.rot[idx];
        c.stopDeg = tween(animate ? 520 : 0, e => { c.shown = from + (to - from) * e; c.deg.textContent = Math.round(c.shown); });
      });
      btns.forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.holdStep === idx)));
      stopHead();
      const from = headT, to = tStep[idx];
      stopHead = tween(animate ? 640 : 0, e => { headT = from + (to - from) * e; cols.forEach(c => { if (c.head) c.head.setAttribute('transform', 'translate(' + c.X(headT).toFixed(1) + ' 0)'); }); });
    }
    const next = () => { clearTimeout(timer); if (still || touched || !inView) return; timer = setTimeout(() => { idx = (idx + 1) % 4; show(true); next(); }, idx === 3 ? 3400 : 2300); };
    function pick(j) { touched = true; clearTimeout(timer); idx = j; show(true); }
    btns.forEach(b => b.addEventListener('click', () => pick(+b.dataset.holdStep)));

    cols.forEach(drawStrip);
    show(false);
    if ('ResizeObserver' in window) {
      let w0 = 0;
      new ResizeObserver(() => { const w = Math.round(cols[0].strip.getBoundingClientRect().width); if (w !== w0) { w0 = w; cols.forEach(drawStrip); } }).observe(cols[0].strip);
    }
    if (!still && 'IntersectionObserver' in window) new IntersectionObserver(es => es.forEach(en => { inView = en.isIntersecting && en.intersectionRatio >= 0.35; next(); }), { threshold: [0, 0.35, 0.7] }).observe(fig);
  });

  /* ---------------------------------------------------------------- wide charts and tables on narrow screens
     The edge that has more to show fades out, so the cut reads as "scroll" and not as the end. */
  $$('.chart__plot, .tbl-wrap').forEach(el => {
    const upd = () => {
      const more = el.scrollWidth - el.clientWidth > 2;
      el.classList.toggle('can-scroll-r', more && el.scrollLeft + el.clientWidth < el.scrollWidth - 2);
      el.classList.toggle('can-scroll-l', more && el.scrollLeft > 2);
    };
    el.addEventListener('scroll', upd, { passive: true });
    if ('ResizeObserver' in window) new ResizeObserver(upd).observe(el); else addEventListener('resize', upd, { passive: true });
    upd();
  });

  /* ---------------------------------------------------------------- figure lightbox */
  $$('[data-zoom]').forEach(a => a.addEventListener('click', e => {
    e.preventDefault();
    const lb = document.createElement('div');
    lb.className = 'lb'; lb.setAttribute('role', 'dialog'); lb.setAttribute('aria-modal', 'true'); lb.setAttribute('aria-label', 'Enlarged figure'); lb.tabIndex = -1;
    const img = new Image(); img.src = a.getAttribute('href'); img.alt = ($('img', a) || {}).alt || '';
    const hint = document.createElement('span'); hint.className = 'lb__hint'; hint.textContent = 'Esc to close';
    lb.append(img, hint); document.body.appendChild(lb);
    if (lenis) lenis.stop();
    requestAnimationFrame(() => lb.classList.add('is-open'));
    lb.focus();
    const close = () => { lb.classList.remove('is-open'); removeEventListener('keydown', onKey); if (lenis) lenis.start(); setTimeout(() => lb.remove(), 240); a.focus({ preventScroll: true }); };
    const onKey = ev => { if (ev.key === 'Escape') close(); };
    lb.addEventListener('click', close); addEventListener('keydown', onKey);
  }));

  /* ---------------------------------------------------------------- BibTeX copy */
  $$('[data-copy]').forEach(btn => btn.addEventListener('click', async () => {
    const src = $(btn.dataset.copy); if (!src) return;
    const text = src.textContent.replace(/\n {13}/g, ' ');
    try { await navigator.clipboard.writeText(text); }
    catch (e) { const r = document.createRange(); r.selectNodeContents(src); const s = getSelection(); s.removeAllRanges(); s.addRange(r); try { document.execCommand('copy'); } catch (e2) {} s.removeAllRanges(); }
    const old = btn.textContent; btn.textContent = 'Copied'; btn.classList.add('is-copied');
    setTimeout(() => { btn.textContent = old; btn.classList.remove('is-copied'); }, 1600);
  }));

  renderMath();
  if (document.readyState === 'complete') initLenis(); else addEventListener('load', initLenis);
})();
