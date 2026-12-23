// Home page: 3D mark, phone session, nine styles and the workout builder.
(() => {
  const { calm, onScroll, trace } = window.Zeal;
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const root = document.documentElement;
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const light = () => root.classList.add('lit');

  // ── 3D heartbeat ──
  const hero = $('.hero');
  const no3d = () => { root.classList.add('no3d'); light(); };
  const gl = (() => { try { return !!document.createElement('canvas').getContext('webgl2'); } catch { return false; } })();
  if (!gl) no3d();
  else {
    // The headline never waits on the 3D.
    setTimeout(light, 700);
    import('./mark3d.js').then(({ createMark }) => {
      const a = createMark($('.hero canvas'), { still: calm });
      new IntersectionObserver(([e]) => (e.isIntersecting ? a.play() : a.pause())).observe($('.hero-in'));
      const copy = $('.hero-copy'), canvas = $('.hero canvas');
      if (!calm) onScroll(hero, (r, vh) => {
        const p = clamp(-r.top / (r.height - vh));
        a.setScroll(p);
        copy.style.transform = `translateY(${p * -34}vh)`;
        copy.style.opacity = 1 - clamp((p - .12) / .35);
        copy.style.visibility = p > .5 ? 'hidden' : '';
        canvas.style.opacity = 1 - clamp((p - .8) / .2);
        canvas.style.transform = `scale(${1 + p * .3})`;
      });
      const aim = (m) => (e) => m.point((e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1);
      addEventListener('pointermove', aim(a), { passive: true });
      $('.hero-in').addEventListener('click', (e) => { if (!e.target.closest('a,button')) a.beat(); });

      // The second mark only starts when the visitor gets near it.
      const end = $('.get canvas');
      let b = null;
      new IntersectionObserver(([e]) => {
        if (!e.isIntersecting) return b?.pause();
        if (!b) { b = createMark(end, { still: calm, mode: 'end' }); addEventListener('pointermove', aim(b), { passive: true }); end.addEventListener('click', () => b.beat()); }
        b.play();
      }, { rootMargin: '0px 0px -25% 0px' }).observe(end);
    }).catch(no3d);
  }

  // ── Phone session ──
  const ses = $('.session');
  const beats = $$('.beat', ses), shots = $$('.glass img', ses), lifts = $$('.lift', ses), bars = $$('.bars i', ses), phone = $('.phone', ses);
  let at = -1;
  const show = (n) => {
    if (n === at) return;
    shots.forEach((s, i) => { s.classList.toggle('was', i < n); s.classList.toggle('on', i === n); s.style.zIndex = i; });
    beats.forEach((b, i) => b.classList.toggle('on', i === n));
    lifts.forEach((l) => l.classList.toggle('on', +l.dataset.i === n));
    at = n;
  };
  show(0);
  onScroll(ses, (r, vh) => {
    const p = clamp(-r.top / (r.height - vh)) * beats.length;
    const n = Math.min(beats.length - 1, Math.floor(p)), f = p - n;
    show(n);
    bars.forEach((b, i) => b.style.setProperty('--f', i < n ? 1 : i === n ? clamp(f) : 0));
    const enter = clamp(r.top / vh);
    phone.style.setProperty('--ry', ((n % 2 ? 1 : -1) * 15 * Math.cos(clamp(f) * Math.PI) * (n === 0 && f < .5 ? 1 : 1) - enter * 40).toFixed(2));
    phone.style.setProperty('--rx', (5 - clamp(f) * 5 + enter * 24).toFixed(2));
    phone.style.setProperty('--ty', (enter * 160).toFixed(1));
  });
  trace($('.session .trace'), { y: .84, amp: .4, speed: .2, weight: 2.5 });

  // Rest timer, same start time as the app capture.
  const ring = $('.ring');
  let left = 136;
  const drawRing = () => { $('strong', ring).textContent = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`; $('circle+circle', ring).style.strokeDashoffset = 100 - (left / 150) * 100; };
  drawRing();
  if (!calm) setInterval(() => { if (at === 1 && !document.hidden) { left = left > 0 ? left - 1 : 150; drawRing(); } }, 1000);

  // ── Nine styles ──
  const STYLES = {
    Strength: ['#89BFFF', .24], Bodybuilding: ['#ff6b6b', .3], CrossFit: ['#22c9e6', .4], Hyrox: ['#89BFFF', .3], HIIT: ['#7ab3ff', .55],
    Mobility: ['#3ddb78', .13], Pilates: ['#f573b1', .16], 'Low-Impact': ['#86efac', .18], Hybrid: ['#A8D0FF', .3],
  };
  const sec = $('.styles'), names = $$('.names button'), photos = $$('.photos img'), now = $('.style-now');
  const line = trace($('.trace', sec), { name: 'Strength', speed: .24, weight: 4, amp: .46 });
  let style = 'Strength', auto = !calm;
  const pick = (n) => {
    style = n;
    const b = names.find((x) => x.dataset.style === n), [tone, sp] = STYLES[n];
    names.forEach((x) => x.setAttribute('aria-pressed', x === b));
    photos.forEach((p) => { const on = p.dataset.style === n; if (on) p.loading = 'eager'; p.classList.toggle('on', on); });
    sec.style.setProperty('--tone', tone);
    line.set(n, tone, sp);
    $('p', now).textContent = b.dataset.about;
    $('.plan', now).textContent = n === 'Strength' ? 'Free' : 'Pro';
    $('.go', now).textContent = `Build a ${n} workout`;
    if (!calm) { now.classList.remove('swap'); void now.offsetWidth; now.classList.add('swap'); }
  };
  names.forEach((b) => {
    b.addEventListener('click', () => { auto = false; pick(b.dataset.style); });
    b.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse' && style !== b.dataset.style) { auto = false; pick(b.dataset.style); } });
  });
  let inView = false;
  new IntersectionObserver(([e]) => { inView = e.isIntersecting; if (inView) photos.forEach((p) => (p.loading = 'eager')); }, { threshold: .35 }).observe(sec);
  setInterval(() => { if (auto && inView && !document.hidden) { const k = Object.keys(STYLES); pick(k[(k.indexOf(style) + 1) % k.length]); } }, 3400);

  // ── Builder ──
  const DATA = window.ZEAL_WORKOUTS;
  const range = $('.range'), out = $('.minutes output'), chips = $$('.pick button'), sheet = $('.sheet');
  let kind = 'Strength', stops = [], shown = 45, roll = 0;
  const count = (to) => {
    cancelAnimationFrame(roll);
    if (calm) { shown = to; out.textContent = to; return; }
    const from = shown, t0 = performance.now();
    const go = (t) => { const k = clamp((t - t0) / 420), e = 1 - Math.pow(1 - k, 3); shown = Math.round(from + (to - from) * e); out.textContent = shown; if (k < 1) roll = requestAnimationFrame(go); };
    roll = requestAnimationFrame(go);
  };
  const li = (cls, a, b) => { const el = document.createElement('li'); el.className = cls; el.append(a); if (b) { const s = document.createElement('span'); s.textContent = b; el.append(s); } return el; };
  const render = () => {
    const min = stops[+range.value], w = DATA[kind][min];
    range.style.setProperty('--fill', (stops.length > 1 ? (+range.value / (stops.length - 1)) * 100 : 100) + '%');
    range.setAttribute('aria-valuetext', `${min} minutes`);
    count(min);
    $('h3', sheet).textContent = w.fmt && w.fmt !== 'Circuit' ? `${kind}: ${w.fmt}` : `${kind}: ${w.split}`;
    $('header p', sheet).textContent = `About ${w.est} min, ${w.ex.length} exercises`;
    const rows = [li('soft', 'Warm-up', `${w.wu} moves`)];
    let prev = '';
    w.ex.forEach(([n, s, r, g]) => {
      if (g && g !== prev) rows.push(li('tag', g === 's' ? 'Superset' : w.fmt || 'Circuit'));
      prev = g;
      rows.push(li(g ? 'in' : '', n, s > 1 ? `${s} × ${r}` : r));
    });
    rows.push(li('soft', 'Cool-down', `${w.cd} moves`));
    rows.forEach((el, i) => el.style.setProperty('--i', i));
    $('.moves').replaceChildren(...rows);
  };
  const setKind = (k) => {
    const want = stops[+range.value] ?? 45;
    kind = k; stops = Object.keys(DATA[k]).map(Number);
    range.max = stops.length - 1;
    range.value = stops.reduce((b, s, i) => (Math.abs(s - want) < Math.abs(stops[b] - want) ? i : b), 0);
    chips.forEach((c) => c.setAttribute('aria-pressed', c.dataset.style === k));
    render();
  };
  range.addEventListener('input', render);
  chips.forEach((c) => c.addEventListener('click', () => setKind(c.dataset.style)));
  $('.style-now .go').addEventListener('click', () => { auto = false; setKind(style); });
  setKind('Strength');

  // ── Line through the four steps, and the share fan ──
  const how = $('.how-line'), steps = $$('.steps li');
  onScroll(how, (r, vh) => {
    const wide = innerWidth > 1000;
    const p = calm ? 1 : clamp((vh * .86 - r.top) / (vh * .62));
    how.style.setProperty('--p', p);
    steps.forEach((s, i) => s.classList.toggle('on', calm || (wide ? p > .1 + i * .235 : s.getBoundingClientRect().top < vh * .78)));
  });
  const fan = $('.fan');
  onScroll(fan, (r, vh) => { const p = calm ? 1 : clamp((vh - r.top) / (vh * .75)); fan.style.setProperty('--p', (1 - Math.pow(1 - p, 3)).toFixed(3)); });
})();
