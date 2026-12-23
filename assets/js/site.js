// Shared by every page: header, reveals, scroll progress and the heartbeat trace.
(() => {
  const root = document.documentElement;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const Z = (window.Zeal = { calm });

  // Header
  const top = document.querySelector('.top');
  const btn = document.querySelector('.menu-btn');
  const setMenu = (open) => {
    top.classList.toggle('open', open);
    btn.setAttribute('aria-expanded', open);
    btn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    document.body.style.overflow = open ? 'hidden' : '';
  };
  btn?.addEventListener('click', () => setMenu(!top.classList.contains('open')));
  top?.querySelectorAll('nav a').forEach((a) => a.addEventListener('click', () => setMenu(false)));
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && top.classList.contains('open')) { setMenu(false); btn.focus(); } });
  matchMedia('(min-width:1001px)').addEventListener('change', () => setMenu(false));

  // Reveals
  const seen = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); seen.unobserve(e.target); } }), { rootMargin: '0px 0px -12% 0px' });
  document.querySelectorAll('.rise,.ready').forEach((el) => seen.observe(el));

  // One scroll loop for everything. fn gets the element's box and the window height.
  const jobs = [];
  let queued = false;
  const run = () => {
    queued = false;
    top?.classList.toggle('solid', scrollY > 40);
    const vh = innerHeight;
    for (const j of jobs) {
      const r = j.el.getBoundingClientRect();
      if (r.bottom > -vh && r.top < vh * 2) j.fn(r, vh);
    }
  };
  const ask = () => { if (!queued) { queued = true; requestAnimationFrame(run); } };
  addEventListener('scroll', ask, { passive: true });
  addEventListener('resize', ask);
  Z.onScroll = (el, fn) => { jobs.push({ el, fn }); ask(); };
  ask();

  // Heartbeat traces. Each shape is one screen's worth of beats: x 0..1, y -1..1.
  const zeal = (x0, w, a) => [[0, 0], [.16, .06], [.22, .32], [.29, -.12], [.45, .98], [.47, .2], [.4, -.4], [.42, -.92], [.55, .15], [.6, .05], [.67, .3], [.72, .04], [1, 0]]
    .filter((_, i) => i !== 6).map(([x, y]) => [x0 + x * w, y * a]);
  const spikes = (n, h = () => 1, w = .5) => { const o = []; for (let i = 0; i < n; i++) { const c = (i + .5) / n, d = w / n; o.push([c - d / 2, 0], [c - d / 5, h(i)], [c + d / 8, -h(i) * .55], [c + d / 2, 0]); } return o; };
  const wave = (f) => { const o = []; for (let i = 0; i <= 120; i++) o.push([i / 120, f(i / 120)]); return o; };
  const T = Math.PI * 2;
  const SHAPES = {
    Zeal: zeal(.12, .76, .95),
    Strength: [...zeal(.0, .46, 1), ...zeal(.5, .46, 1)],
    Bodybuilding: spikes(8, (i) => (i % 2 ? .52 : .82), .62),
    CrossFit: spikes(9, (i) => [.5, .95, .35, .75, 1, .3, .85, .55, .9][i], .8),
    Hyrox: spikes(8, () => .9, .3),
    HIIT: spikes(16, (i) => (i % 8 < 5 ? .95 : .14), .9),
    Mobility: wave((x) => Math.sin(x * T * 1.5) * .42),
    Pilates: wave((x) => Math.sin(x * T * 3) * .3 * (.55 + .45 * Math.sin(x * T))),
    'Low-Impact': wave((x) => Math.pow(Math.max(0, Math.sin(x * T * 5)), 2) * .4),
    Hybrid: [...zeal(0, .46, 1), ...wave((x) => Math.sin(x * T * 4) * .3).map(([x, y]) => [.5 + x * .5, y])],
  };
  const N = 480;
  const sample = (pts) => {
    const p = [[-.01, 0], ...pts, [1.01, 0]], out = new Float32Array(N);
    let k = 1;
    for (let i = 0; i < N; i++) {
      const x = i / (N - 1);
      while (k < p.length - 1 && p[k][0] < x) k++;
      const [x0, y0] = p[k - 1], [x1, y1] = p[k];
      out[i] = x1 > x0 ? y0 + (y1 - y0) * Math.min(1, Math.max(0, (x - x0) / (x1 - x0))) : y1;
    }
    return out;
  };
  const cache = {};
  const shape = (n) => (cache[n] ??= sample(SHAPES[n]));

  /** An ECG monitor on a canvas: a bright head sweeps across and the line behind it fades. */
  Z.trace = (canvas, { name = 'Zeal', color = '#89BFFF', speed = .3, weight = 3, y = .5, amp = .42 } = {}) => {
    const c = canvas.getContext('2d');
    const cur = Float32Array.from(shape(name));
    let goal = shape(name), w = 0, h = 0, head = .02, raf = 0, last = 0, on = false, hue = color;
    const size = () => {
      const d = Math.min(devicePixelRatio || 1, 2);
      w = canvas.clientWidth; h = canvas.clientHeight;
      canvas.width = w * d; canvas.height = h * d; c.setTransform(d, 0, 0, d, 0, 0);
      draw();
    };
    const line = (a, b) => { c.beginPath(); for (let i = a; i <= b; i++) { const X = (i / (N - 1)) * w, Y = h * y - cur[i] * h * amp; i === a ? c.moveTo(X, Y) : c.lineTo(X, Y); } c.stroke(); };
    function draw() {
      if (!w) return;
      c.clearRect(0, 0, w, h);
      c.lineJoin = 'miter'; c.miterLimit = 6; c.strokeStyle = hue;
      if (calm) { c.globalAlpha = .9; c.lineWidth = weight; line(0, N - 1); return; }
      const hi = Math.floor(head * (N - 1)), CH = 12;
      for (let k = 0; k < N; k += CH) {
        const a = Math.min(k, N - 1), b = Math.min(k + CH, N - 1);
        let age = (hi - a) / N; if (age < 0) age += 1.06;
        const f = Math.max(0, 1 - age);
        if (f <= .02) continue;
        const end = a <= hi && b > hi ? hi : b;
        if (end <= a) continue;
        c.globalAlpha = f * f * .22; c.lineWidth = weight * 5; line(a, end);
        c.globalAlpha = .12 + f * .88; c.lineWidth = weight; line(a, end);
      }
      const X = head * w, Y = h * y - cur[Math.min(hi, N - 1)] * h * amp;
      const g = c.createRadialGradient(X, Y, 0, X, Y, weight * 13);
      g.addColorStop(0, '#fff'); g.addColorStop(.16, hue); g.addColorStop(1, 'transparent');
      c.globalAlpha = .9; c.fillStyle = g; c.fillRect(X - 60, Y - 60, 120, 120);
    }
    const tick = (t) => {
      if (!on) return;
      const dt = Math.min(.05, (t - last) / 1000 || 0); last = t;
      head += dt * speed; if (head > 1) head = 0;
      const k = Math.min(1, dt * 7);
      for (let i = 0; i < N; i++) cur[i] += (goal[i] - cur[i]) * k;
      draw();
      raf = requestAnimationFrame(tick);
    };
    new ResizeObserver(size).observe(canvas);
    if (!calm) new IntersectionObserver(([e]) => { on = e.isIntersecting; cancelAnimationFrame(raf); if (on) { last = performance.now(); raf = requestAnimationFrame(tick); } }).observe(canvas);
    return { set(n, col, sp) { goal = shape(n); if (col) hue = col; if (sp) speed = sp; if (calm) { cur.set(goal); draw(); } } };
  };
  document.querySelectorAll('.page-top .trace').forEach((el) => Z.trace(el, { y: .56, amp: .4, speed: .22 }));

  // Table of contents on long pages
  const toc = document.querySelector('.toc');
  if (toc) {
    const heads = [...document.querySelectorAll('.prose h2')];
    heads.forEach((h, i) => {
      h.closest('section').id ||= h.textContent.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
      const a = document.createElement('a');
      a.href = '#' + h.closest('section').id; a.textContent = h.textContent;
      toc.append(a);
    });
    const links = [...toc.children];
    Z.onScroll(document.querySelector('.prose'), () => {
      let n = 0; heads.forEach((h, i) => { if (h.getBoundingClientRect().top < innerHeight * .35) n = i; });
      links.forEach((l, i) => l.classList.toggle('on', i === n));
    });
  }
})();
