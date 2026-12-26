/* 규칙 시험: node scripts/test.mjs */
import assert from 'node:assert/strict';
const mem = {}; globalThis.localStorage = { getItem: k => mem[k] ?? null, setItem: (k, v) => { mem[k] = v; } }; globalThis.document = { getElementById: () => null }; globalThis.dispatchEvent = () => {};
const S = await import('../js/store.js'), T = await import('../js/trip.js'), H = await import('../js/hunt.js'), { st } = S;
let n = 0; const ok = (x, f) => { S.load(); T.fresh(); T.sync(() => true, () => ''); f(); n++; console.log('통과', x); }, it = x => st.trip.items.find(i => i.n === x), got = (...a) => a.forEach(x => it(x).got = true), names = a => a.map(i => i.n).join();
const clear = () => { delete mem['deullak-2']; };

ok('셋만 챙기면 셋만 적힌다', () => { got('지갑', '우산', '장갑'); T.leave(st.trip, false); assert.equal(names(T.taken(st.trip)), '지갑,우산,장갑'); assert.equal(st.trip.items.length, 5); });
ok('다 챙겼어요는 되돌리면 누른 것만 남는다', () => { got('우산'); T.leave(st.trip, true); assert.equal(T.taken(st.trip).length, 5); T.unleave(st.trip); assert.equal(names(T.taken(st.trip)), '우산'); });
ok('둘을 잃고 하나를 찾아도 나머지는 그대로', () => { T.leave(st.trip, true); T.arrive(st.trip); for (const x of ['지갑', '립밤', '보조배터리']) it(x).home = true; T.finish(st.trip); assert.equal(T.lostNow().length, 2); T.found(st.trip, it('우산'), { n: '카페', la: 1, ln: 1 }); assert.equal(names(T.lostNow().map(l => l.item)), '장갑'); assert.deepEqual(T.foundAt('카페', '우산'), { same: 1, other: 0 }); assert.deepEqual(T.foundAt('카페', '장갑'), { same: 0, other: 1 }); assert.equal(T.lostOf('우산')[0].at, '카페'); });
ok('같은 날 또 나가도 앞의 기록이 남는다', () => { T.leave(st.trip, true); T.arrive(st.trip); T.finish(st.trip); T.fresh(); T.sync(() => true, () => ''); assert.equal(T.records().length, 1); assert.equal(T.ready(st.trip).length, 0); assert.equal(st.trip.items.every(i => i.miss), true); });
ok('끝을 되돌려도 확인해 둔 물건은 남는다', () => { T.leave(st.trip, true); T.arrive(st.trip); it('지갑').home = true; T.finish(st.trip); T.unfinish(st.trip); assert.equal(T.left(st.trip).length, 4); T.finish(st.trip, true); T.unfinish(st.trip); assert.equal(T.left(st.trip).length, 4); for (const i of st.trip.items) i.home = true; T.finish(st.trip); T.unfinish(st.trip); assert.equal(T.left(st.trip).length, 5); });
ok('물건이 스무 개여도 다 나온다', () => { for (let i = 0; i < 15; i++) st.things.push({ id: 100 + i, n: '물건' + i, k: 'tag', w: 'always' }); T.sync(() => true, () => ''); assert.equal(st.trip.items.length, 20); });
ok('밖에 있으면 날이 바뀌어도 그대로', () => { T.leave(st.trip, true); st.trip.date = '2020-01-01'; assert.equal(T.roll(), false); T.arrive(st.trip); T.finish(st.trip, true); assert.equal(T.roll(), true); assert.equal(st.trips.length, 1); });
ok('여섯 곳은 많아야 다섯 번에 끝난다', () => {
  for (let at = 0; at < 6; at++) { const h = H.make({ item: { n: '우산' }, ...H.example() }); let c = 0, i; while ((i = H.ask(h))) { H.answer(h, at >= i ? 'yes' : 'no'); c++; } assert.ok(c <= 5); assert.equal(H.rest(h).length, 1); assert.equal(h.stops.indexOf(H.best(h)), at); }
});
ok('모르겠어요, 되돌리기, 여기엔 없어요', () => {
  const h = H.make({ item: { n: '우산' }, ...H.example() }); H.answer(h, 'yes'); const lo = h.lo; H.answer(h, 'no'); H.undo(h); assert.equal(h.lo, lo); assert.equal(h.hi, 6);
  while (H.ask(h)) H.answer(h, 'dunno'); const k = H.rest(h).length; H.notHere(h); assert.equal(H.rest(h).length, k - 1); while (H.best(h)) H.notHere(h); assert.equal(H.rest(h).length, 0); H.undo(h); assert.equal(H.rest(h).length, 1);
});
ok('마지막 확인보다 앞에 들른 곳은 뺀다', () => { const e = H.example(), h = H.make({ item: { n: '우산' }, ...e, seen: e.stops[2].t1 + 1 }); assert.equal(h.auto, 3); assert.equal(H.rest(h).length, 3); const g = H.make({ item: { n: '우산' }, ...e, seen: e.stops[5].t1 + 1 }); assert.equal(H.best(g).n, '돌아오는 길'); });
ok('위치 기록에서 들른 곳과 탈것을 가려낸다', () => {
  const tr = [], t0 = Date.now() - 9e6; let m = 0; const add = (la, ln, k = 1, step = 5) => { for (let i = 0; i < k; i++) { tr.push([t0 + m * 6e4, la + (i % 2) * .0001, ln, 20]); m += step; } };
  add(37.55, 126.92, 2); add(37.56, 126.93, 6); add(37.57, 126.95, 1, 2); add(37.585, 126.97, 1, 2); add(37.6, 127.0, 5); add(37.55, 126.92, 2);
  const s = H.stopsOf(tr); assert.equal(s.filter(x => x.stay).length, 2); assert.ok(s.some(x => x.ride)); st.places.push({ n: '도서관', la: 37.56, ln: 126.93 }); assert.equal(H.stopsOf(tr).find(x => x.stay).n, '도서관');
});
ok('30일 지난 위치는 지운다', () => { st.trips.push({ tout: Date.now() - 31 * 864e5, trail: [[1, 2, 3, 4]], items: [] }); S.save(); S.load(); assert.equal(st.trips[0].trail.length, 0); clear(); });
const { readFileSync } = await import('node:fs'); globalThis.fetch = async u => ({ ok: true, json: async () => JSON.parse(readFileSync(new URL('../' + u, import.meta.url))) });
const R = await import('../js/region.js'); await R.load();
ok('위치로 지역을 알아내고 이름으로 찾는다', () => { for (const [n, la, ln] of [['전주', 35.8242, 127.148], ['완주', 35.9047, 127.1622], ['부산', 35.1151, 129.0415], ['경기 광주', 37.4294, 127.2551], ['제주', 33.5104, 126.4914], ['', 35.68, 139.76]]) assert.equal(R.nameAt(la, ln), n); for (const g of R.find('경')) assert.equal(R.nameAt(g.la, g.ln), g.n); const j = R.find('제주')[0]; assert.ok(j.la > 33.45, '제주는 한라산이 아니라 시내'); assert.equal(R.find('전주시')[0].n, '전주'); assert.equal(R.find('고성').length, 2); assert.equal(R.find('없는곳').length, 0); });
console.log(`${n}개 모두 통과`);
