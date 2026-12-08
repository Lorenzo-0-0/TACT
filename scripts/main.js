/* TACT project page — behaviour
   links · smooth scroll · nav, section spy · reveal · videos in view · three takes in step ·
   equations · force-coordinate figure · success charts · figure lightbox · BibTeX copy */
(() => {
  'use strict';

  /* Set this to the arXiv abstract page once the paper is public; every "Paper" button then goes live. */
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
  const soloVids = $$('video[data-src]').filter(v => !v.closest('[data-step]'));
  soloVids.forEach(v => {
    if (v.hasAttribute('data-eager')) load(v);
    holder(v).addEventListener('click', () => { load(v); if (v.paused) { v.dataset.userPaused = ''; play(v); } else { v.dataset.userPaused = '1'; v.pause(); } });
  });
  if ('IntersectionObserver' in window) {
    const near = new IntersectionObserver(es => es.forEach(en => { if (en.isIntersecting) { load(en.target); near.unobserve(en.target); } }), { rootMargin: '500px 0px' });
    const seen = new IntersectionObserver(es => es.forEach(en => {
      const v = en.target;
      if (en.isIntersecting && en.intersectionRatio >= 0.12) { if (v.dataset.userPaused !== '1') { load(v); play(v); } }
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
    master.addEventListener('ended', () => { vs.forEach(v => { try { v.currentTime = 0; } catch (e) {} }); if (inView) start(); });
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

  /* ---------------------------------------------------------------- success rates, real hand and simulation
     Success rate in percent. Real hand: 20 trials per method and condition. Simulation: mean and standard
     deviation over five seeds, 4,800 episodes per method. */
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
    const last = D.groups.length - 1;
    const plot = $('[data-chart-plot]', fig), legend = $('[data-chart-legend]', fig), tableEl = $('[data-chart-table]', fig);
    const W = 1000, H = 372, m = { l: 44, r: 6, t: 26, b: 42 };
    const iw = W - m.l - m.r, ih = H - m.t - m.b, band = iw / D.groups.length;
    const y = v => m.t + ih - v / 100 * ih;
    const svg = svgEl('svg', { viewBox: '0 0 ' + W + ' ' + H, role: 'img', 'aria-label': D.aria }, plot);
    /* the summary group on a quiet band */
    svgEl('rect', { x: m.l + band * last + 6, y: m.t - 14, width: band - 6, height: ih + 14, rx: 8, fill: '#F4F4F1' }, svg);
    [0, 25, 50, 75, 100].forEach(t => {
      svgEl('path', { d: 'M' + m.l + ' ' + y(t) + 'H' + (W - m.r), stroke: t === 0 ? '#CFCFC9' : '#E6E6E2', 'stroke-width': 1, 'stroke-dasharray': t === 0 ? '' : '3 4' }, svg);
      const tx = svgEl('text', { x: m.l - 10, y: y(t) + 5, 'text-anchor': 'end', class: 'ax' }, svg); tx.textContent = t;
    });
    const unit = svgEl('text', { x: m.l - 10, y: m.t - 11, 'text-anchor': 'end', class: 'ax' }, svg); unit.textContent = '%';
    const n = D.methods.length, gap = 3, pad = band * 0.17, bw = Math.min(30, (band - 2 * pad - gap * (n - 1)) / n);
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
        if (me.key === 'ours') { const t = svgEl('text', { x: cx, y: y(v + sd) - 8, 'text-anchor': 'middle', class: 'val late' }, svg); t.textContent = num(v); }
      });
      const lab = svgEl('text', { x: gx + band / 2, y: H - 12, 'text-anchor': 'middle', class: 'grp' + (gi === last ? ' grp--avg' : '') }, svg); lab.textContent = g;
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
    /* table view of the same numbers */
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
