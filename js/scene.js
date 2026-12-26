/* 오늘 화면의 날씨 배경. 그림 파일 없이 캔버스에 그린다. 앱의 색(청록, 산호, 나무)만 연하게 쓴다.
   모드: rain 비, snow 눈, hot 더위, cold 추위, dry 건조, cloud 흐림, night 밤, clear 맑음 */
(() => {
const INK = '15,76,74', HOT = '240,99,62', SUN = '#f4b75e', TAU = Math.PI * 2;
const BG = { rain: '#e2e8e5', snow: '#dfe8e9', hot: '#fbe8cd', cold: '#e6edee', dry: '#f3e9d6', cloud: '#eceeea', night: '#dde3e4', clear: '#f6f4ee' };
const rnd = (a, b) => a + Math.random() * (b - a);
let cv, g, W = 0, H = 0, mode = '', amt = 1, wind = 0, P = [], R = [], C = [], raf = 0, last = 0, t0 = 0, flash = 0, still = false, top = 0;   // top: 글이 있는 윗부분의 높이. 여기서는 흐리게 그린다

function seed() {
  P = []; R = []; const k = W * H / 260000, many = (n, f) => { for (let i = 0; i < Math.round(n * k); i++) P.push(f(i)); };
  if (mode === 'rain') many(46 + 60 * amt, () => { const z = rnd(.5, 1); return { x: rnd(-60, W + 60), y: rnd(-H, H), z, l: rnd(12, 22) * z, v: rnd(620, 820) * z, end: rnd(H * .5, H) }; });
  if (mode === 'snow') many(50 + 40 * amt, () => { const z = rnd(.4, 1); return { x: rnd(0, W), y: rnd(-H * .3, H), z, r: 1.6 + 4.2 * z, v: rnd(26, 48) * z + 12, a: rnd(0, TAU), s: rnd(.5, 1.3), star: Math.random() < .28 }; });
  if (mode === 'hot') for (let i = 0; i < 7; i++) P.push({ x: W * (i + .5) / 7 + rnd(-10, 10), y: rnd(0, 1), v: rnd(.09, .15), a: rnd(0, TAU) });
  if (mode === 'cold') many(24, () => ({ x: rnd(0, W), y: rnd(0, H), a: rnd(0, TAU), s: rnd(.5, 1.2), r: rnd(2.5, 5.5), v: rnd(4, 10) }));
  if (mode === 'dry') many(11, () => ({ x: rnd(0, W), y: rnd(top + 14, H), a: rnd(0, TAU), w: rnd(-1.6, 1.6), r: rnd(6, 10), v: rnd(34, 70), b: rnd(0, TAU), c: Math.random() < .5 }));
  if (mode === 'night') many(34, () => ({ x: rnd(0, W), y: rnd(0, H * .75), a: rnd(0, TAU), r: rnd(1, 2.4) }));
  const n = { rain: 4, snow: 3, cloud: 5, clear: 2, night: 2, cold: 2 }[mode] || 0; C = [];
  for (let i = 0; i < n; i++) C.push({ x: rnd(-.1, 1) * W, y: H * (mode === 'rain' || mode === 'cloud' ? rnd(.02, .34) : rnd(.18, .5)), s: rnd(.7, 1.35), v: rnd(3, 8) });
}
const cloud = (x, y, s, a) => { g.globalAlpha = a; g.beginPath(); for (const [dx, dy, r] of [[-42, 6, 22], [-14, -8, 30], [20, -3, 26], [46, 9, 18]]) { g.moveTo(x + dx * s + r * s, y + dy * s); g.arc(x + dx * s, y + dy * s, r * s, 0, TAU); } g.roundRect ? g.roundRect(x - 62 * s, y + 4 * s, 126 * s, 23 * s, 11 * s) : g.rect(x - 50 * s, y + 6 * s, 100 * s, 21 * s); g.fill(); g.globalAlpha = 1; };
const star = (x, y, r, a) => { g.beginPath(); for (let i = 0; i < 3; i++) { const b = a + i * Math.PI / 3; g.moveTo(x - Math.cos(b) * r, y - Math.sin(b) * r); g.lineTo(x + Math.cos(b) * r, y + Math.sin(b) * r); } g.stroke(); };

function draw(t, d) {
  g.clearRect(0, 0, W, H); g.lineCap = 'round'; g.lineJoin = 'round';
  /* 해와 달 */
  if (mode === 'hot' || mode === 'clear' || mode === 'dry') {
    const big = mode === 'hot', x = big ? W * .95 : W - 34, y = big ? H * .055 : 24, r = big ? 50 + Math.sin(t * 1.6) * 2 : 15, from = big ? 12 : 8, to = big ? 28 : 15;     // 맑은 날의 해는 작게 구석에. 글을 덮지 않게
    g.globalAlpha = big ? 1 : .55; g.strokeStyle = SUN; g.lineWidth = big ? 7 : 4;
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + t * (big ? .16 : .05), k = big && i % 2 ? 10 + Math.sin(t * 2.4 + i) * 4 : 0; g.beginPath(); g.moveTo(x + Math.cos(a) * (r + from), y + Math.sin(a) * (r + from)); g.lineTo(x + Math.cos(a) * (r + to + k), y + Math.sin(a) * (r + to + k)); g.stroke(); }
    g.fillStyle = SUN; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); g.globalAlpha = 1;
  }
  if (mode === 'night') { const x = W - 34, y = 30; g.fillStyle = '#f3e3b4'; g.beginPath(); g.arc(x, y, 19, 0, TAU); g.fill(); g.fillStyle = BG.night; g.beginPath(); g.arc(x - 8, y - 5, 16, 0, TAU); g.fill(); }
  /* 구름 */
  g.fillStyle = mode === 'rain' ? '#cdd7d3' : mode === 'cloud' ? '#dde1dc' : '#fffdf8';
  for (const c of C) { c.x += (c.v + wind * .4) * d; if (c.x > W + 110 * c.s) c.x = -110 * c.s; cloud(c.x, c.y, c.s, mode === 'clear' ? .9 : mode === 'cold' || mode === 'night' ? .6 : .85); }

  if (mode === 'rain') {
    const sl = .16 + Math.min(.5, wind / 60);
    for (const p of P) { p.y += p.v * d; p.x -= p.v * sl * d; if (p.y > p.end) { if (p.z > .72) R.push({ x: p.x, y: p.end, t: 0, z: p.z }); p.y = rnd(-120, -10); p.x = rnd(0, W + H * sl); p.end = rnd(H * .5, H); }
      g.strokeStyle = `rgba(${INK},${(.16 + .26 * p.z) * (p.y < top ? .45 : 1)})`; g.lineWidth = 1 + 1.3 * p.z; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x + p.l * sl, p.y - p.l); g.stroke(); }
    R = R.filter(r => (r.t += d * 2.6) < 1); for (const r of R) { g.strokeStyle = `rgba(${INK},${.32 * (1 - r.t)})`; g.lineWidth = 1.4; g.beginPath(); g.ellipse(r.x, r.y, 3 + 13 * r.t * r.z, 1.2 + 4 * r.t * r.z, 0, 0, TAU); g.stroke(); }
    if (flash > 0) { g.fillStyle = `rgba(255,253,240,${Math.min(.65, flash)})`; g.fillRect(0, 0, W, H); flash -= d * 2.4; }
  }
  if (mode === 'snow') for (const p of P) { p.y += p.v * d; p.a += d * p.s; p.x += (Math.sin(p.a) * 14 * p.z - wind * .5) * d; if (p.y > H + 8) { p.y = -8; p.x = rnd(0, W + wind * 6); } if (p.x < -8) p.x = W + 8; if (p.x > W + 8) p.x = -8;
      g.globalAlpha = p.y < top ? .45 : 1; if (p.star && p.z > .55) { g.strokeStyle = `rgba(${INK},.34)`; g.lineWidth = 3.4; star(p.x, p.y, p.r * 1.5, p.a * .4); g.strokeStyle = '#fffdf8'; g.lineWidth = 2; star(p.x, p.y, p.r * 1.5, p.a * .4); }
      else { g.fillStyle = '#fffdf8'; g.beginPath(); g.arc(p.x, p.y, p.r, 0, TAU); g.fill(); g.strokeStyle = `rgba(${INK},${.1 + .16 * p.z})`; g.lineWidth = 1; g.stroke(); } }
  g.globalAlpha = 1;
  if (mode === 'hot') for (const p of P) { /* 아지랑이: 아래에서 피어올라 사라진다 */
      p.y += p.v * d; if (p.y > 1) { p.y = 0; p.x = rnd(10, W - 10); } const y = H * (1.02 - p.y * .62), h = 78, a = Math.sin(p.y * Math.PI) * .5; g.strokeStyle = `rgba(${HOT},${a})`; g.lineWidth = 4.5; g.beginPath(); for (let i = 0; i <= 12; i++) { const yy = y - h * i / 12, xx = p.x + Math.sin(i / 12 * TAU + t * 2.2 + p.a) * 8; i ? g.lineTo(xx, yy) : g.moveTo(xx, yy); } g.stroke(); }
  if (mode === 'cold') { /* 서리와 찬바람 */
    for (const p of P) { p.y += p.v * d; p.x -= (8 + wind) * d; if (p.y > H + 6) p.y = -6; if (p.x < -6) p.x = W + 6; const a = .5 + .5 * Math.sin(t * 1.5 * p.s + p.a); g.strokeStyle = `rgba(${INK},${.08 + .24 * a})`; g.lineWidth = 1.5; star(p.x, p.y, p.r, p.a); }
    for (let i = 0; i < 3; i++) { const f = (t * .13 + i / 3) % 1, y = H * (.34 + i * .2), x = W * (1.35 - f * 1.9), a = Math.sin(f * Math.PI) * .3; g.strokeStyle = `rgba(${INK},${a})`; g.lineWidth = 2.4; g.beginPath(); g.moveTo(x + 130, y); g.bezierCurveTo(x + 80, y - 9, x + 50, y + 9, x + 10, y); g.arc(x + 8, y - 9, 9, Math.PI * .5, Math.PI * 1.6); g.stroke(); }
    for (const [x, s] of [[0, 1], [W, -1]]) { g.strokeStyle = 'rgba(255,253,248,.95)'; g.lineWidth = 3; for (let i = 0; i < 5; i++) { const a = (i + .5) / 5 * Math.PI / 2, l = 54 + 22 * (i % 2); const ex = x + s * Math.cos(a) * l, ey = H - Math.sin(a) * l; g.beginPath(); g.moveTo(x, H); g.lineTo(ex, ey); for (const q of [.5, .75]) for (const b of [-.7, .7]) { const mx = x + s * Math.cos(a) * l * q, my = H - Math.sin(a) * l * q; g.moveTo(mx, my); g.lineTo(mx + s * Math.cos(a + b) * 13, my - Math.sin(a + b) * 13); } g.stroke(); } }
  }
  if (mode === 'dry') for (const p of P) { p.x += p.v * d; p.a += p.w * d; p.b += d * 2; const y = p.y + Math.sin(p.b) * 10; if (p.x > W + 14) { p.x = -14; p.y = rnd(top + 14, H); }
      if (y < top) continue; g.save(); g.translate(p.x, y); g.rotate(p.a); g.fillStyle = p.c ? 'rgba(217,154,92,.75)' : 'rgba(205,176,120,.8)'; g.strokeStyle = `rgba(${INK},.35)`; g.lineWidth = 1.2; g.beginPath(); g.moveTo(-p.r, 0); g.quadraticCurveTo(0, -p.r * .8, p.r, 0); g.quadraticCurveTo(0, p.r * .8, -p.r, 0); g.fill(); g.stroke(); g.beginPath(); g.moveTo(-p.r * 1.35, 0); g.lineTo(p.r * .7, 0); g.stroke(); g.restore(); }
  if (mode === 'night') for (const p of P) { const a = .5 + .5 * Math.sin(t * 1.3 + p.a); g.fillStyle = `rgba(${INK},${.14 + .3 * a})`; g.beginPath(); g.arc(p.x, p.y, p.r * (.8 + .3 * a), 0, TAU); g.fill(); }
}
function tick(now) {
  raf = 0; if (!cv?.isConnected || document.hidden || !cv.offsetParent) return;   // 안 보일 때는 멈춘다
  if (now - last >= 30) { const d = Math.min(.06, (now - last) / 1000); last = now; draw((now - t0) / 1000, d); }
  if (!still) raf = requestAnimationFrame(tick);
}
function run() { if (!raf && cv) { last = performance.now() - 33; raf = requestAnimationFrame(tick); } }
function size() { if (!cv) return; const w = cv.clientWidth, h = cv.clientHeight, k = Math.min(2, devicePixelRatio || 1); if (!w || !h) return; if (w !== W || h !== H) { W = w; H = h; cv.width = w * k; cv.height = h * k; g.setTransform(k, 0, 0, k, 0, 0); seed(); } run(); }
let bolt;
self.Scene = {
  bg: BG,
  set(el, m, o = {}) {
    if (!cv) { cv = el; g = cv.getContext('2d'); t0 = performance.now(); still = matchMedia('(prefers-reduced-motion:reduce)').matches; new ResizeObserver(size).observe(cv); document.addEventListener('visibilitychange', () => !document.hidden && run()); }
    const a = Math.min(1.6, Math.max(.25, o.amt ?? .7)), wd = o.wind || 0; if (m !== mode || Math.abs(a - amt) > .2) { mode = m; amt = a; wind = wd; clearInterval(bolt); if (o.thunder && !still) bolt = setInterval(() => { if (!document.hidden && Math.random() < .5) flash = .65; }, 6000); if (W) seed(); }
    wind = wd; top = o.top || 0; size(); run();
  },
  wake: run
};
})();
