/* 걷는 길 찾기. 길 자료를 받아 폰 안에서 길목 그래프를 만들고 A*로 푼다.
   좌표 단위: 확대 14단계 벡터 타일의 눈금(한 타일에 4096칸). 서울에서 한 칸은 0.47m쯤.
   길 자료: OpenFreeMap (https://openfreemap.org) © OpenMapTiles, Data from OpenStreetMap */
(() => {
const Z = 14, E = 4096, W = 2 ** Z * E, RAD = Math.PI / 180;
const X = ln => (ln + 180) / 360 * W, Y = la => (1 - Math.asinh(Math.tan(la * RAD)) / Math.PI) / 2 * W;
const lnOf = x => x / W * 360 - 180, laOf = y => Math.atan(Math.sinh(Math.PI * (1 - 2 * y / W))) / RAD;
const metre = la => 40075016.686 * Math.cos(la * RAD) / W;

/* ---------- A*
   n: 칸 수, s: 출발, t: 도착, each(u, f): u에서 갈 수 있는 곳마다 f(v, 드는 값, 길 번호), h(u): 도착까지 남은 직선 거리.
   h가 실제로 드는 값보다 클 수 없으므로, 처음 꺼낸 도착점이 가장 값이 적은 길이다. */
function astar(n, s, t, each, h) {
  const g = new Float64Array(n).fill(Infinity), from = new Int32Array(n).fill(-1), via = new Int32Array(n).fill(-1), done = new Uint8Array(n), seen = [];
  const key = [], val = [];                                   // 이진 힙
  const push = (k, v) => { let i = key.length; key.push(k); val.push(v); while (i) { const p = i - 1 >> 1; if (key[p] <= k) break; key[i] = key[p]; val[i] = val[p]; i = p; } key[i] = k; val[i] = v; };
  const pop = () => { const v = val[0], k = key.pop(), w = val.pop(), m = key.length; if (m) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= m) break; if (c + 1 < m && key[c + 1] < key[c]) c++; if (key[c] >= k) break; key[i] = key[c]; val[i] = val[c]; i = c; } key[i] = k; val[i] = w; } return v; };
  g[s] = 0; push(h(s), s);
  while (key.length) {
    const u = pop(); if (done[u]) continue; done[u] = 1; seen.push(u);
    if (u === t) { const path = [t], edge = []; for (let v = t; v !== s; v = from[v]) { edge.push(via[v]); path.push(from[v]); } return { path: path.reverse(), edge: edge.reverse(), cost: g[t], seen }; }
    each(u, (v, c, e) => { const d = g[u] + c; if (d < g[v]) { g[v] = d; from[v] = u; via[v] = e; push(d + h(v), v); } });
  }
  return null;
}

/* ---------- 벡터 타일 읽기 (Mapbox Vector Tile 2) */
function read(buf, want) {
  const b = new Uint8Array(buf), dv = new DataView(b.buffer, b.byteOffset, b.byteLength), td = new TextDecoder(); let p = 0;
  const num = () => { let r = 0, s = 1, c; do { c = b[p++]; r += (c & 127) * s; s *= 128; } while (c > 127); return r; };
  const walk = (end, f) => { while (p < end) { const t = num(), w = t & 7; let at = p, z; if (w === 2) { z = num(); at = p; } else if (w === 0) z = num(); else z = w === 5 ? 4 : 8; const q = w === 2 ? at + z : w === 0 ? p : at + z; p = at; f(t >> 3, z, w, q); p = q; } };
  const text = z => td.decode(b.subarray(p, p + z)), out = {};
  walk(b.length, (f, z, w, q) => {
    if (f !== 3) return; let name = '', ext = 4096; const feats = [], keys = [], vals = [];
    walk(q, (f, z, w, q) => {
      if (f === 1) name = text(z); else if (f === 5) ext = z; else if (f === 2) feats.push([p, q]); else if (f === 3) keys.push(text(z));
      else if (f === 4) walk(q, (f, z) => vals.push(f === 1 ? text(z) : f === 2 ? dv.getFloat32(p, true) : f === 3 ? dv.getFloat64(p, true) : f === 6 ? (z % 2 ? -(z + 1) / 2 : z / 2) : f === 7 ? !!z : z));
    });
    if (!want.includes(name)) return; const list = out[name] = [];
    for (const [a, e] of feats) {
      p = a; const tag = {}, g = []; let type = 0, geo;
      walk(e, (f, z, w, q) => { if (f === 2) while (p < q) { const k = num(); tag[keys[k]] = vals[num()]; } else if (f === 3) type = z; else if (f === 4) geo = [p, q]; });
      if (type !== 2 || !geo) continue;
      p = geo[0]; let x = 0, y = 0, l; const zz = () => { const v = num(); return v % 2 ? -(v + 1) / 2 : v / 2; };
      while (p < geo[1]) { const c = num(), id = c & 7; for (let i = c >> 3; i--;) { if (id === 7) continue; x += zz(); y += zz(); if (id === 1) g.push(l = []); l.push(x * E / ext, y * E / ext); } }
      list.push({ tag, g });
    }
  });
  return out;
}
const NO = /^(rail|transit|ferry|aerialway|motorway|raceway|busway)|construction/;
const walkable = t => !NO.test(t.class) && t.foot !== 'no' && !(t.access === 'no' && !/yes|designated/.test(t.foot || '')) && !(t.class === 'trunk' && t.expressway);

/* ---------- 길목 그래프
   타일에는 길목 번호가 없다. 그래서 선이 만나는 자리를 찾아 끊고, 1.4m 안의 끝점은 이어 붙인다.
   다리와 지하도는 층이 달라 지나가는 길과 잇지 않는다. */
function graph(tiles) {
  const S = [], names = [];                                   // 선분 [x0,y0,x1,y1,층,종류,끝점표시]
  const clip = (a, b, x0, y0) => { let u = 0, v = 1; const dx = b[0] - a[0], dy = b[1] - a[1]; for (const [d, r] of [[-dx, a[0] - x0], [dx, x0 + E - a[0]], [-dy, a[1] - y0], [dy, y0 + E - a[1]]]) { if (!d) { if (r < 0) return; continue; } const t = r / d; if (d < 0) u = Math.max(u, t); else v = Math.min(v, t); } return u < v ? [u, v] : null; };
  for (const { x, y, d } of tiles) {
    const ox = x * E, oy = y * E, each = (g, f) => { for (let i = 2; i < g.length; i += 2) { const a = [ox + g[i - 2], oy + g[i - 1]], b = [ox + g[i], oy + g[i + 1]], c = clip(a, b, ox, oy); if (!c || a[0] === b[0] && a[1] === b[1]) continue; const at = t => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], p = at(c[0]), q = at(c[1]); f(p[0], p[1], q[0], q[1], (i === 2 || c[0] > 0 ? 1 : 0) | (i === g.length - 2 || c[1] < 1 ? 2 : 0)); } };
    for (const { tag, g } of d.transportation || []) if (walkable(tag)) { const lv = tag.layer || (tag.brunnel === 'bridge' ? 1 : tag.brunnel === 'tunnel' ? -1 : 0), k = tag.subclass === 'steps' ? 2 : tag.class === 'path' ? 1 : 0; for (const l of g) each(l, (a, b, c, e, m) => S.push([a, b, c, e, lv, k, m])); }
    for (const { tag, g } of d.transportation_name || []) { const n = tag['name:ko'] || tag.name; if (n) for (const l of g) each(l, (a, b, c, e) => names.push([a, b, c, e, n])); }
  }
  const G = 128, box = (L, pad = 3) => { const m = new Map(); L.forEach((s, i) => { const x0 = Math.floor((Math.min(s[0], s[2]) - pad) / G), x1 = Math.floor((Math.max(s[0], s[2]) + pad) / G), y0 = Math.floor((Math.min(s[1], s[3]) - pad) / G), y1 = Math.floor((Math.max(s[1], s[3]) + pad) / G); for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) { const k = x * 4194304 + y, c = m.get(k); c ? c.push(i) : m.set(k, [i]); } }); return m; };
  const cells = box(S), cut = S.map(() => [0, 1]), T = 3;
  const on = (s, x, y) => { const dx = s[2] - s[0], dy = s[3] - s[1], l = dx * dx + dy * dy, t = l ? Math.max(0, Math.min(1, ((x - s[0]) * dx + (y - s[1]) * dy) / l)) : 0; return [t, Math.hypot(s[0] + dx * t - x, s[1] + dy * t - y)]; };
  for (const c of cells.values()) for (let i = 0; i < c.length; i++) for (let j = i + 1; j < c.length; j++) {
    const a = S[c[i]], b = S[c[j]], same = a[4] === b[4];
    if (Math.max(a[0], a[2]) + T < Math.min(b[0], b[2]) || Math.max(b[0], b[2]) + T < Math.min(a[0], a[2]) || Math.max(a[1], a[3]) + T < Math.min(b[1], b[3]) || Math.max(b[1], b[3]) + T < Math.min(a[1], a[3])) continue;
    if (same) { const rx = a[2] - a[0], ry = a[3] - a[1], sx = b[2] - b[0], sy = b[3] - b[1], d = rx * sy - ry * sx; if (d) { const t = ((b[0] - a[0]) * sy - (b[1] - a[1]) * sx) / d, u = ((b[0] - a[0]) * ry - (b[1] - a[1]) * rx) / d; if (t > 0 && t < 1 && u > 0 && u < 1) { cut[c[i]].push(t); cut[c[j]].push(u); } } }
    for (const [p, q, n] of [[a, b, c[j]], [b, a, c[i]]]) for (const e of [0, 1]) if (same || p[6] & e + 1 && q[4] === 0) { const [t, d] = on(q, p[e * 2], p[e * 2 + 1]); if (d <= T && t > 0 && t < 1) cut[n].push(t); }
  }
  const px = [], py = [], pl = [], near = new Map(), id = (x, y, lv, end) => {
    const cx = Math.round(x / 4), cy = Math.round(y / 4); let b = -1, bd = T;
    for (let i = cx - 1; i <= cx + 1; i++) for (let j = cy - 1; j <= cy + 1; j++) for (const n of near.get(i * 16777216 + j) || []) if (pl[n].lv === lv || end && pl[n].end || end && pl[n].lv === 0 || pl[n].end && lv === 0) { const d = Math.hypot(px[n] - x, py[n] - y); if (d <= bd) { bd = d; b = n; } }
    if (b < 0) { b = px.length; px.push(x); py.push(y); pl.push({ lv, end }); const k = cx * 16777216 + cy, l = near.get(k); l ? l.push(b) : near.set(k, [b]); } else pl[b].end ||= end; return b; };
  const A = [], B = [], K = [], L = [], adj = [];
  S.forEach((s, i) => { const t = [...new Set(cut[i])].sort((a, b) => a - b); let u = -1; for (const c of t) { const v = id(s[0] + (s[2] - s[0]) * c, s[1] + (s[3] - s[1]) * c, s[4], c === 0 ? !!(s[6] & 1) : c === 1 ? !!(s[6] & 2) : false); if (u >= 0 && u !== v) { A.push(u); B.push(v); K.push(s[5]); L.push(Math.hypot(px[u] - px[v], py[u] - py[v])); } u = v; } });
  const N = px.length, up = Int32Array.from({ length: N }, (_, i) => i), top = i => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; };
  for (let i = 0; i < N; i++) adj.push([]);
  A.forEach((a, e) => { adj[a].push(e); adj[B[e]].push(e); up[top(a)] = top(B[e]); });
  return { px, py, A, B, K, L, adj, comp: Int32Array.from({ length: N }, (_, i) => top(i)), names, nbox: box(names, 12) };
}

/* 가까운 길에 붙이기: 출발과 도착이 서로 이어진 길 덩어리를 고른다 */
function snap(R, p, q) {
  const best = (x, y) => { const m = new Map(); for (let e = 0; e < R.A.length; e++) { const a = R.A[e], b = R.B[e], dx = R.px[b] - R.px[a], dy = R.py[b] - R.py[a], t = Math.max(0, Math.min(1, ((x - R.px[a]) * dx + (y - R.py[a]) * dy) / (dx * dx + dy * dy))), sx = R.px[a] + dx * t, sy = R.py[a] + dy * t, d = Math.hypot(sx - x, sy - y), c = R.comp[a], o = m.get(c); if (!o || d < o.d) m.set(c, { e, t, x: sx, y: sy, d }); } return m; };
  const a = best(...p), b = best(...q); let r = null; for (const [c, s] of a) { const t = b.get(c); if (t && (!r || s.d + t.d < r[0].d + r[1].d)) r = [s, t]; } return r;
}

function solve(R, from, to) {
  const m = metre((from[0] + to[0]) / 2), P = [X(from[1]), Y(from[0])], Q = [X(to[1]), Y(to[0])], sn = snap(R, P, Q); if (!sn || (sn[0].d + sn[1].d) * m > 700) return null;
  const n = R.px.length, s = n, t = n + 1, [a, b] = sn, x = [...R.px, a.x, b.x], y = [...R.py, a.y, b.y], cost = e => R.L[e] * (R.K[e] === 2 ? 1.4 : 1);
  const more = new Map(), add = (u, v, c, e) => { more.has(u) || more.set(u, []); more.get(u).push([v, c, e]); };
  for (const [i, k] of [[s, a], [t, b]]) { const c = cost(k.e); add(i, R.A[k.e], c * k.t, k.e); add(R.A[k.e], i, c * k.t, k.e); add(i, R.B[k.e], c * (1 - k.t), k.e); add(R.B[k.e], i, c * (1 - k.t), k.e); }
  if (a.e === b.e) add(s, t, cost(a.e) * Math.abs(a.t - b.t), a.e);
  const r = astar(n + 2, s, t, (u, f) => { if (u < n) for (const e of R.adj[u]) f(R.A[e] === u ? R.B[e] : R.A[e], cost(e), e); for (const o of more.get(u) || []) f(...o); }, u => Math.hypot(x[u] - b.x, y[u] - b.y));
  if (!r) return null;
  const at = i => [laOf(y[i]), lnOf(x[i])], pts = r.path, name = e => { const cx = (R.px[R.A[e]] + R.px[R.B[e]]) / 2, cy = (R.py[R.A[e]] + R.py[R.B[e]]) / 2, dx = R.px[R.B[e]] - R.px[R.A[e]], dy = R.py[R.B[e]] - R.py[R.A[e]], l = Math.hypot(dx, dy); let o = '', bd = 12; for (const i of R.nbox.get(Math.floor(cx / 128) * 4194304 + Math.floor(cy / 128)) || []) { const s = R.names[i], ex = s[2] - s[0], ey = s[3] - s[1], z = Math.hypot(ex, ey), u = Math.max(0, Math.min(1, ((cx - s[0]) * ex + (cy - s[1]) * ey) / (z * z))), d = Math.hypot(s[0] + ex * u - cx, s[1] + ey * u - cy); if (d < bd && Math.abs(dx * ex + dy * ey) > .93 * l * z) { bd = d; o = s[4]; } } return o; };
  const line = pts.map(at), along = [0]; for (let i = 1; i < pts.length; i++) along.push(along[i - 1] + Math.hypot(x[pts[i]] - x[pts[i - 1]], y[pts[i]] - y[pts[i - 1]]) * m);
  return { line, along, len: along.at(-1), steps: turns(pts.map(i => [x[i] * m, y[i] * m]), along, r.edge.map(name), i => pts[i] >= n || R.adj[pts[i]].length > 2, r.edge.map(e => R.K[e])), seen: r.seen.length, all: n, look: r.seen.filter(u => u < n).map(at), off: [a.d * m, b.d * m] };
}

/* 길 안내 말: 갈림길에서 40도 넘게 꺾일 때만 알린다. 앞뒤 12m쯤의 방향을 보고 정한다 */
function turns(p, along, names, fork, kind) {
  const end = along.at(-1), pos = d => { let i = 1; while (i < along.length - 1 && along[i] < d) i++; const f = (d - along[i - 1]) / (along[i] - along[i - 1] || 1); return [p[i - 1][0] + (p[i][0] - p[i - 1][0]) * f, p[i - 1][1] + (p[i][1] - p[i - 1][1]) * f]; };
  const out = [{ at: 0, turn: '', name: names.find(Boolean) || '', stairs: kind[0] === 2 }]; if (p.length < 2) return out;
  for (let i = 1; i < p.length - 1; i++) {
    const st = kind[i] === 2 && kind[i - 1] !== 2; if (!fork(i) && !st) continue;
    const a = pos(Math.max(0, along[i] - 12)), b = pos(Math.min(end, along[i] + 12)), u = Math.atan2(p[i][1] - a[1], p[i][0] - a[0]), v = Math.atan2(b[1] - p[i][1], b[0] - p[i][0]); let d = (v - u) / RAD; d = (d + 540) % 360 - 180;
    if (Math.abs(d) < 40 && !st) continue;
    /* 건널목처럼 잠깐 꺾였다 돌아오는 곳은 빼려고 앞뒤 35m로 한 번 더 본다 */
    const a2 = pos(Math.max(0, along[i] - 35)), b2 = pos(Math.min(end, along[i] + 35)), far = Math.abs(((Math.atan2(b2[1] - p[i][1], b2[0] - p[i][0]) - Math.atan2(p[i][1] - a2[1], p[i][0] - a2[0])) / RAD + 540) % 360 - 180); if (far < 32 && !st) continue; const l = out.at(-1), t = Math.abs(d) < 40 ? '곧장' : Math.abs(d) > 150 ? '뒤로 돌아' : d > 0 ? '오른쪽' : '왼쪽', k = { at: along[i], turn: t, name: '', stairs: st, d };
    { const len = {}; for (let j = i; j < names.length && along[j] < along[i] + 60; j++) if (names[j]) len[names[j]] = (len[names[j]] || 0) + along[j + 1] - along[j]; k.name = Object.entries(len).sort((a, b) => b[1] - a[1])[0]?.[0] || ''; }
    if (l.turn && along[i] - l.at < 18) { const s = l.d + d; if (Math.abs(s) < 40 && !l.stairs && !st) out.pop(); else { l.d = s; l.turn = Math.abs(s) < 40 ? '곧장' : s > 0 ? '오른쪽' : '왼쪽'; l.name = k.name || l.name; l.stairs ||= st; } } else out.push(k);
  }
  return out;
}

/* ---------- 바깥에서 부르는 것 */
let tpl; const cache = new Map();
const url = () => tpl ??= fetch('https://tiles.openfreemap.org/planet', { signal: AbortSignal.timeout(12000) }).then(r => { if (!r.ok) throw Error(r.status); return r.json(); }).then(j => j.tiles[0]).catch(e => { tpl = null; throw e; });
async function find(from, to) {
  const pad = Math.max(700, Math.hypot(X(from[1]) - X(to[1]), Y(from[0]) - Y(to[0])) * .2), x0 = Math.floor((Math.min(X(from[1]), X(to[1])) - pad) / E), x1 = Math.floor((Math.max(X(from[1]), X(to[1])) + pad) / E), y0 = Math.floor((Math.min(Y(from[0]), Y(to[0])) - pad) / E), y1 = Math.floor((Math.max(Y(from[0]), Y(to[0])) + pad) / E);
  if ((x1 - x0 + 1) * (y1 - y0 + 1) > 20) throw Error('far');
  const k = [x0, x1, y0, y1].join(); let R = cache.get(k);
  if (!R) { const u = await url(), jobs = []; for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) jobs.push(fetch(u.replace('{z}', Z).replace('{x}', x).replace('{y}', y), { signal: AbortSignal.timeout(15000) }).then(async r => { if (r.status === 204 || r.status === 404) return { x, y, d: {} }; if (!r.ok) throw Error(r.status); return { x, y, d: read(await r.arrayBuffer(), ['transportation', 'transportation_name']) }; })); R = graph(await Promise.all(jobs)); if (cache.size > 2) cache.clear(); cache.set(k, R); }
  return solve(R, from, to);
}

/* 인터넷에서 길 자료를 못 받는 시험판용: 저장해 둔 예시 지도 그림에서 길 색(흰색, 노랑, 주황)인 점만 밟고 같은 A*로 찾는다 */
let pic; async function picture(src, [[s, w], [n, e]], from, to) {
  pic ??= new Promise((ok, no) => { const i = new Image(); i.onload = () => { const c = document.createElement('canvas'); c.width = i.naturalWidth; c.height = i.naturalHeight; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(i, 0, 0); const d = g.getImageData(0, 0, c.width, c.height).data, m = new Uint8Array(c.width * c.height); for (let k = 0; k < m.length; k++) { const r = d[k * 4], a = d[k * 4 + 1], b = d[k * 4 + 2]; m[k] = r > 243 && a > 243 && b > 238 || r > 236 && a > 185 && a < 252 && b < 200 && b > 110 && r - b > 45 ? 1 : 0; } ok({ m, w: c.width, h: c.height }); }; i.onerror = no; i.src = src; });
  const { m, w: C, h: H } = await pic, x0 = X(w), x1 = X(e), y0 = Y(n), y1 = Y(s), put = p => [Math.round((X(p[1]) - x0) / (x1 - x0) * (C - 1)), Math.round((Y(p[0]) - y0) / (y1 - y0) * (H - 1))], back = i => [laOf(y0 + (Math.floor(i / C) + .0) / (H - 1) * (y1 - y0)), lnOf(x0 + i % C / (C - 1) * (x1 - x0))];
  const inn = ([x, y]) => x >= 0 && y >= 0 && x < C && y < H, a = put(from), b = put(to); if (!inn(a) || !inn(b)) return null;
  const mm = (x1 - x0) / (C - 1) * metre(from[0]), D = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, Math.SQRT2], [1, -1, Math.SQRT2], [-1, 1, Math.SQRT2], [-1, -1, Math.SQRT2]], road = i => { const x = i % C; return m[i] && m[i - 1] && m[i + 1] && m[i - C] && m[i + C] ? 1 : m[i] ? 1.25 : 9; };
  const r = astar(C * H, a[1] * C + a[0], b[1] * C + b[0], (u, f) => { const x = u % C, y = (u - x) / C; for (const [dx, dy, l] of D) if (inn([x + dx, y + dy])) { const v = u + dy * C + dx; f(v, l * road(v), 0); } }, u => Math.hypot(u % C - b[0], Math.floor(u / C) - b[1]));
  const slim = (l, t) => { let k = 0, d = 0; const a = l[0], b = l.at(-1), z = Math.hypot(b[0] - a[0], b[1] - a[1]); for (let i = 1; i < l.length - 1; i++) { const q = z ? Math.abs((b[0] - a[0]) * (a[1] - l[i][1]) - (a[0] - l[i][0]) * (b[1] - a[1])) / z : Math.hypot(l[i][0] - a[0], l[i][1] - a[1]); if (q > d) { d = q; k = i; } } return d > t ? [...slim(l.slice(0, k + 1), t).slice(0, -1), ...slim(l.slice(k), t)] : [a, b]; };
  const p = slim(r.path.map(i => [i % C, Math.floor(i / C)]), 1.8), along = [0]; for (let i = 1; i < p.length; i++) along.push(along[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]) * mm);
  return { line: p.map(([x, y]) => back(y * C + x)), along, len: along.at(-1), steps: turns(p.map(q => [q[0] * mm, q[1] * mm]), along, p.slice(1).map(() => ''), () => true, p.slice(1).map(() => 0)), seen: r.seen.length, all: C * H, look: r.seen.filter((_, i) => i % 23 === 0).map(back), off: [0, 0], pic: 1 };
}
self.Road = { find, picture, _: { astar, read, graph, solve } };
})();
