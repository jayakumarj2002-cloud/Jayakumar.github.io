(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Hero: live network topology ---------- */
  const cv = document.getElementById('net'), ctx = cv.getContext('2d');
  let W, H, nodes = [], edges = [], packets = [], mouse = { x: -999, y: -999 };

  function build() {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    W = cv.clientWidth; H = cv.clientHeight;
    cv.width = W * dpr; cv.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const n = Math.round(Math.min(90, (W * H) / 16000));
    nodes = Array.from({ length: n }, (_, i) => ({
      x: Math.random() * W, y: Math.random() * H,
      vx: (Math.random() - .5) * .25, vy: (Math.random() - .5) * .25,
      hub: i < 6, r: i < 6 ? 5 : 2.5, pulse: 0
    }));
    packets = [];
  }

  function frame() {
    ctx.clearRect(0, 0, W, H);
    edges = [];
    for (const a of nodes) {
      if (!reduce) {
        a.x += a.vx; a.y += a.vy;
        if (a.x < 0 || a.x > W) a.vx *= -1;
        if (a.y < 0 || a.y > H) a.vy *= -1;
      }
      a.pulse *= .94;
    }
    for (let i = 0; i < nodes.length; i++) for (let j = i + 1; j < nodes.length; j++) {
      const a = nodes[i], b = nodes[j], d = Math.hypot(a.x - b.x, a.y - b.y);
      const max = a.hub || b.hub ? 230 : 140;
      if (d < max) {
        edges.push([a, b]);
        const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
        const near = Math.max(0, 1 - Math.hypot(mx - mouse.x, my - mouse.y) / 180);
        ctx.strokeStyle = near > 0 ? `rgba(255,176,32,${.15 + near * .7})` : `rgba(127,214,255,${(1 - d / max) * .28})`;
        ctx.lineWidth = near > 0 ? 1 + near : 1;
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      }
    }
    if (!reduce && edges.length && Math.random() < .12 && packets.length < 30) {
      const e = edges[Math.floor(Math.random() * edges.length)];
      packets.push({ a: e[0], b: e[1], t: 0, s: .008 + Math.random() * .012 });
    }
    packets = packets.filter(p => {
      p.t += p.s;
      if (p.t >= 1) { p.b.pulse = 1; return false; }
      const x = p.a.x + (p.b.x - p.a.x) * p.t, y = p.a.y + (p.b.y - p.a.y) * p.t;
      ctx.fillStyle = '#ffb020'; ctx.shadowColor = '#ffb020'; ctx.shadowBlur = 10;
      ctx.beginPath(); ctx.arc(x, y, 2.2, 0, 7); ctx.fill(); ctx.shadowBlur = 0;
      return true;
    });
    for (const n of nodes) {
      ctx.fillStyle = n.hub ? '#ffb020' : '#7fd6ff';
      ctx.globalAlpha = n.hub ? 1 : .8;
      ctx.beginPath(); ctx.arc(n.x, n.y, n.r + n.pulse * 4, 0, 7); ctx.fill();
      if (n.hub) { ctx.strokeStyle = `rgba(255,176,32,${.35 + n.pulse * .5})`; ctx.beginPath(); ctx.arc(n.x, n.y, 11 + n.pulse * 8, 0, 7); ctx.stroke(); }
      ctx.globalAlpha = 1;
    }
    requestAnimationFrame(frame);
  }
  addEventListener('resize', build);
  cv.parentElement.addEventListener('pointermove', e => { const r = cv.getBoundingClientRect(); mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top; });
  cv.parentElement.addEventListener('pointerleave', () => mouse.x = mouse.y = -999);
  cv.parentElement.addEventListener('click', e => {
    const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    nodes.forEach(n => { if (Math.hypot(n.x - x, n.y - y) < 160) { n.pulse = 1; edges.filter(ed => ed[0] === n).slice(0, 3).forEach(ed => packets.push({ a: n, b: ed[1], t: 0, s: .02 })); } });
  });
  build(); frame();

  /* ---------- Hero: terminal typing ---------- */
  const term = document.getElementById('term');
  const script = [
    '$ ssh admin@branch-chennai-014',
    'Connected. Tejas switch, firmware current.',
    '$ show interface status',
    'Gi0/1  up  1000  uplink to core',
    'Gi0/2  up  100   branch LAN',
    '$ ping core-gw ... 4/4 replies, 12 ms'
  ];
  if (reduce) term.textContent = script.join('\n');
  else {
    let l = 0, c = 0, out = '';
    (function type() {
      if (l >= script.length) { setTimeout(() => { out = ''; term.textContent = ''; l = c = 0; type(); }, 3500); return; }
      const line = script[l];
      term.textContent = out + line.slice(0, ++c);
      if (c >= line.length) { out += line + '\n'; l++; c = 0; setTimeout(type, line.startsWith('$') ? 500 : 250); }
      else setTimeout(type, 28);
    })();
    setTimeout(() => {}, 0);
  }

  /* ---------- Counters (run once when visible) ---------- */
  const count = el => {
    const to = +el.dataset.to, pre = el.dataset.prefix || '', suf = el.dataset.suffix || '';
    if (reduce) { el.textContent = pre + to.toLocaleString() + suf; return; }
    const t0 = performance.now();
    (function step(t) {
      const p = Math.min((t - t0) / 1600, 1), v = Math.round(to * (1 - Math.pow(1 - p, 4)));
      el.textContent = pre + v.toLocaleString() + suf;
      if (p < 1) requestAnimationFrame(step);
    })(t0);
  };
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    e.target.querySelectorAll('b[data-to]').forEach(count);
    io.unobserve(e.target);
  }), { threshold: .4 });
  io.observe(document.querySelector('.stats'));

  /* ---------- Timeline: rail fills as you scroll ---------- */
  const tl = document.querySelector('.timeline'), jobs = [...document.querySelectorAll('.job')];
  function scrollTL() {
    const r = tl.getBoundingClientRect(), mid = innerHeight * .6;
    tl.style.setProperty('--p', Math.min(1, Math.max(0, (mid - r.top) / r.height)));
    jobs.forEach(j => j.classList.toggle('on', j.getBoundingClientRect().top < mid));
  }
  addEventListener('scroll', scrollTL, { passive: true }); scrollTL();

  /* ---------- Reveal skills/edu once ---------- */
  document.querySelectorAll('.group,.edu>div,.job').forEach(el => el.classList.add('rv'));
  const rv = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); rv.unobserve(e.target); } }), { threshold: .15 });
  document.querySelectorAll('.rv').forEach(el => rv.observe(el));

  /* Replace with your real LinkedIn URL */
  document.getElementById('linkedin').href = 'https://www.linkedin.com/in/jayakumar-dhanasankar-81455b249/';
})();