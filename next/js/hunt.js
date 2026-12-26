/* 다닌 곳을 되짚어 찾을 곳을 줄이는 셈. 화면과 상관없다(scripts/test.mjs로 시험한다).

   들른 곳을 순서대로 놓고 "여기서 나올 때 있었나요?"라고 묻는다.
   있었으면 그곳까지는 빠지고, 없었으면 그 뒤가 빠진다. lo~hi가 아직 남은 곳이다. */
import { st, far } from './store.js';
import { foundAt } from './trip.js';
import { pull, PLACE } from './use.js';

export function make({ item, stops, line = [], seen = 0, trip = null, ex = false, plain = false, tb = {} }) {
  const h = { item, tb, stops: [...stops], line, trip, ex, plain, lo: 0, hi: stops.length, skip: [], gone: [], log: [], auto: 0 };
  if (seen) {
    const n = stops.filter(s => s.t1 <= seen).length;
    if (n === stops.length && n) {               // 모든 곳을 나온 뒤에도 있었다면 돌아오는 길에서 없어졌다
      const e = line.at(-1), l = stops.at(-1);
      h.stops.push({ n: '돌아오는 길', way: 1, la: e ? (l.la + e[1]) / 2 : l.la, ln: e ? (l.ln + e[2]) / 2 : l.ln, t0: l.t1, t1: e?.[0] || l.t1 });
      h.hi++;
    }
    h.lo = h.auto = n; h.seen = seen;
  }
  return h;
}

/* 있을 만한 정도: AI 답변에서 이 물건을 꺼내 쓴다고 한 곳(GenRank.com, 0~3), 오래 머문 곳, 탈것, 전에도 찾은 곳 */
export function weight(h, s) {
  const f = foundAt(s.n, h.item.n);
  return (s.way ? 1.2 : s.ride ? 1.6 : 1 + (h.plain ? 0 : Math.min(2, (s.t1 - s.t0) / 36e5))) + pull(h.tb, h.item.k, s.n) + f.same * 2 + f.other;
}
/* 아직 남은 곳을 있을 만한 순서로 */
export const rest = h => h.stops.filter((s, i) => i >= h.lo && i < h.hi && !h.gone.includes(i)).sort((a, b) => weight(h, b) - weight(h, a));
export const best = h => rest(h)[0];
export const alive = (h, i) => i >= h.lo && i < h.hi && !h.gone.includes(i);

/* 다음에 물을 곳: 남은 무게를 가장 고르게 나누는 자리. 0이면 더 물을 것이 없다.
   i는 "stops[i-1]에서 나올 때"를 뜻한다 */
export function ask(h) {
  if (h.gone.length) return 0;
  const sum = (a, b) => h.stops.slice(a, b).reduce((x, s) => x + weight(h, s), 0);
  let o = 0, m = Infinity;
  for (let i = h.lo + 1; i < h.hi; i++) if (!h.skip.includes(i)) { const d = Math.abs(sum(h.lo, i) - sum(i, h.hi)); if (d < m) { m = d; o = i; } }
  return o;
}
const keep = h => h.log.push({ lo: h.lo, hi: h.hi, skip: [...h.skip], gone: [...h.gone] });
export function answer(h, a) {
  const i = ask(h); if (!i) return;
  keep(h); if (a === 'yes') h.lo = i; else if (a === 'no') h.hi = i; else h.skip.push(i);
}
/* 가 봤는데 없었다 */
export function notHere(h) { const s = best(h); if (!s) return; keep(h); h.gone.push(h.stops.indexOf(s)); }
export function undo(h) { const l = h.log.pop(); if (l) Object.assign(h, l); }

/* ---------- 위치 기록 [시각, 위도, 경도, 오차m]을 들른 곳으로 바꾼다 */
export function stopsOf(trail) {
  const out = [], name = (la, ln) => st.places.find(p => far([p.la, p.ln], [la, ln]) < 130)?.n;
  let i = 0;
  while (i < trail.length) {
    let j = i, [, la, ln] = trail[i], c = 1;
    while (j + 1 < trail.length && far([la, ln], [trail[j + 1][1], trail[j + 1][2]]) < Math.max(90, Math.min(200, trail[j + 1][3] || 0))) {
      j++; la = (la * c + trail[j][1]) / (c + 1); ln = (ln * c + trail[j][2]) / (c + 1); c++;
    }
    const t0 = trail[i][0], t1 = trail[j][0], prev = out.at(-1);
    if (i === 0 || t1 - t0 >= 8 * 6e4 || j === trail.length - 1) out.push({ stay: 1, la, ln, t0, t1, n: name(la, ln) || '' });
    else if (prev && !prev.stay) { prev.t1 = t1; prev.b = j; }
    else out.push({ t0, t1, a: i, b: j });
    i = j + 1;
  }
  const home = out[0]; if (!home) return [];
  let c = 0; const list = [];
  out.forEach((s, x) => {
    if (s.stay) {
      if (!x || far([home.la, home.ln], [s.la, s.ln]) < 150) return;       // 집은 뺀다
      s.n ||= `머문 곳 ${++c}`; return list.push(s);
    }
    const a = Math.max(0, s.a - 1), b = Math.min(trail.length - 1, s.b + 1);
    let m = 0; for (let z = a; z < b; z++) m += far(trail[z].slice(1), trail[z + 1].slice(1));
    const kmh = m / 1000 / Math.max(.02, (trail[b][0] - trail[a][0]) / 36e5);
    if (kmh > 11) { const mid = trail[Math.round((a + b) / 2)]; list.push({ n: '타고 온 길', ride: 1, la: mid[1], ln: mid[2], t0: trail[a][0], t1: trail[b][0] }); }
  });
  return list;
}

/* 직접 고른 곳. 지도에 자리를 안 찍어도 된다(묻는 데는 순서만 쓴다). 탈것은 이름으로 안다 */
const RIDE = /버스|지하철|전철|택시|기차|차$/;
export const pick = n => ({ n, ...(RIDE.test(n) ? { ride: 1, stay: 0 } : { stay: 1 }) });
/* '오늘 가는 곳'에서 누른 것 */
export const picksOf = plan => plan.filter(p => PLACE[p]).map(p => pick(PLACE[p][0]));

/* 직접 놓은 곳. 시각은 모르므로 순서만 쓴다. 지도 선에는 자리를 찍은 곳만 */
export const fromPicks = P => ({ stops: P.map((p, i) => ({ ...p, t0: i * 20, t1: i * 20 + 5 })), line: P.flatMap((p, i) => p.la == null ? [] : [[i * 20, p.la, p.ln]]), plain: true });

/* 예시: 신촌에서 보낸 하루. 기록에는 남기지 않는다 */
export function example() {
  const b = new Date(); b.setHours(8, 20, 0, 0);
  const t = m => +b + m * 6e4, home = [37.5541, 126.9205], q = (n, la, ln, a, z, o) => ({ stay: 1, n, la, ln, t0: t(a), t1: t(z), ...o });
  const stops = [q('도서관', 37.5608, 126.9258, 34, 150), q('학교', 37.5642, 126.9322, 162, 330), q('식당', 37.5622, 126.9402, 342, 385), q('카페', 37.5562, 126.9362, 400, 500), q('지하철', 37.5566, 126.93, 512, 518, { stay: 0, ride: 1 }), q('문구점', 37.5571, 126.9237, 522, 540)];
  const line = [[t(20), ...home], ...stops.flatMap((s, i) => [...(i < 4 ? [[s.t0 - 36e4, s.la + .0007, s.ln + (i % 2 ? -.0006 : .0006)]] : []), [s.t0, s.la, s.ln], [s.t1, s.la, s.ln]]), [t(552), ...home]];
  return { stops, line, ex: true, home };
}
