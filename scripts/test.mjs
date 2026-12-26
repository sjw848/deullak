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
ok('밖에 있는 동안 다른 화면에서 찾은 물건은 찾는 중 표시를 뗀다', () => {
  T.leave(st.trip, true); T.arrive(st.trip); for (const x of ['우산', '장갑', '립밤', '보조배터리']) it(x).home = true; T.finish(st.trip);
  T.fresh(); T.sync(() => true, () => ''); T.leave(st.trip, true); T.sync(() => true, () => ''); assert.equal(it('지갑').miss, 1);
  const l = T.lostNow()[0]; T.found(l.trip, l.item, null); T.sync(() => true, () => '');
  assert.equal(it('지갑').miss, undefined); assert.equal(it('지갑').got, false);
});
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
ok('위치 기록 지우기는 지나온 길과 모든 곳의 자리를 지우고, 이름은 남긴다', () => {
  const at = { la: 37.5563, ln: 126.9372 }, day = () => ({ date: '2026-12-01', ph: 'done', tout: Date.now(), trail: [[1, 37.5, 127, 5]], stops: [{ n: '카페', ...at, stay: 1 }], items: [{ id: 1, n: '지갑', got: true, found: { n: '카페', ...at, t: 1 } }] });
  st.trips = [day()]; st.trip = day(); st.places = [{ n: '집', ...at }]; st.finds = [{ d: '2026-12-01', t: '우산', n: '학교', ...at }];
  T.forgetPlaces();
  assert.doesNotMatch(JSON.stringify([st.trips, st.trip, st.places, st.finds]), /37\.5|126\.9|"la"|"ln"/);
  assert.deepEqual([st.trips[0].items[0].found.n, st.trips[0].stops[0].n, st.trip.stops[0].stay, st.finds[0].n, st.places.length, st.trips[0].trail.length], ['카페', '카페', 1, '학교', 0, 0]);
  st.trips = []; st.trip = null; st.finds = []; clear();
});
ok('30일 지난 위치는 지운다', () => { st.trips.push({ tout: Date.now() - 31 * 864e5, trail: [[1, 2, 3, 4]], items: [] }); S.save(); S.load(); assert.equal(st.trips[0].trail.length, 0); clear(); });
ok('물건 이름을 고치면 두고 온 기록과 찾은 기록도 새 이름을 따라온다', () => {
  T.leave(st.trip, true); T.arrive(st.trip); T.finish(st.trip); st.finds.push({ d: '2026-01-01', t: '우산', k: 'umbrella', n: '카페' });
  const x = st.things.find(t => t.n === '우산'); T.rename(x, '장우산');
  assert.equal(x.n, '장우산'); assert.equal(it('장우산').id, x.id); assert.equal(T.lostOf('장우산').length, 2); assert.equal(T.lostOf('우산').length, 0); assert.ok(T.lostNow().some(l => l.item.n === '장우산'));
});
ok('찾는 중이거나 들고 나간 물건은 이름을 바꿀 수 없다', () => {
  const thing = n => st.things.find(t => t.n === n);
  got('지갑'); T.leave(st.trip, false); assert.match(T.renameBlock(thing('지갑')), /들고 나간/); assert.equal(T.renameBlock(thing('우산'), '장우산'), '');
  T.arrive(st.trip); T.finish(st.trip); assert.match(T.renameBlock(thing('지갑')), /찾는 중/);
  T.found(st.trip, it('지갑'), null); assert.equal(T.renameBlock(thing('지갑'), '새지갑'), '');
});
ok('다른 물건이 있거나 지난 기록에 쓴 이름으로는 바꾸지 않는다', () => {
  const wallet = st.things.find(t => t.n === '지갑');
  T.leave(st.trip, false); T.arrive(st.trip); T.finish(st.trip);
  assert.match(T.renameBlock(wallet, '장갑'), /이미 있어요/);
  st.trips.push({ date: '2026-01-02', items: [{ id: 90, n: '목도리', k: 'scarf', got: true, home: true }, { id: 91, n: '모자', k: 'hat', got: false }] }); st.finds.push({ d: '2026-01-01', t: '책', k: 'book', n: '카페' });
  assert.match(T.renameBlock(wallet, '목도리'), /지난 기록/); assert.match(T.renameBlock(wallet, '책'), /지난 기록/); assert.equal(T.renameBlock(wallet, '모자'), '');
});
ok('그림 종류가 바뀌면 지난 기록의 그림도 함께 바뀐다', () => {
  got('지갑'); T.leave(st.trip, false); T.arrive(st.trip); it('지갑').home = true; T.finish(st.trip); st.finds.push({ d: '2026-01-01', t: '지갑', k: 'wallet', n: '카페' });
  const x = st.things.find(t => t.n === '지갑'); T.rename(x, '에어팟', 'earbuds');
  assert.deepEqual([x.k, it('에어팟').k, st.finds.at(-1).k], ['earbuds', 'earbuds', 'earbuds']);
});
/* ---------- 지도 없이 곳 이름만 골라 찾기 */
ok('오늘 가는 곳은 그대로 들른 곳 목록이 된다. 지하철과 버스는 탈것이다', () => {
  assert.deepEqual(H.picksOf(['subway', 'cafe', '없는곳']), [{ n: '지하철', ride: 1, stay: 0 }, { n: '카페', stay: 1 }]);
});
ok('자리를 안 찍은 곳도 묻고 좁힐 수 있다. 지도 선에는 자리가 있는 곳만 들어간다', () => {
  const f = H.fromPicks([H.pick('지하철'), { n: '카페', la: 37.5, ln: 127, stay: 1 }, H.pick('학교')]);
  assert.equal(f.line.length, 1); assert.deepEqual(f.line[0].slice(1), [37.5, 127]);
  const h = H.make({ item: { n: '우산' }, ...f }), i = H.ask(h); assert.ok(i > 0); H.answer(h, 'no'); assert.equal(H.rest(h).length, i);
});
ok('자리를 모르는 곳에서 찾으면 기록에는 남기고, 지도에 둘 저장한 곳에는 넣지 않는다', () => {
  T.leave(st.trip, true); T.arrive(st.trip); T.finish(st.trip); const before = st.places.length;
  T.found(st.trip, it('우산'), H.pick('카페'));
  assert.equal(it('우산').found.n, '카페'); assert.equal(st.places.length, before); assert.deepEqual(T.foundAt('카페', '우산'), { same: 1, other: 0 });
});
const { cabinet } = await import('../js/shelf.js');
ok('낮은 화면에서도 이름표가 잘리지 않게 좁은 칸은 두 줄로 놓는다', () => {
  const cells = [['지갑', 'wallet', '매일'], ['장갑', 'gloves', '체감 1°'], ['보조배터리', 'battery', '비행기 확인'], ['이어폰', 'earbuds', '지하철 확인']].map(([n, k, y], id) => ({ id: id + 1, n, k, y })).concat({ plus: true, say: '더하기' });
  for (const [w, h] of [[335, 180], [350, 190], [320, 150], [350, 300]]) { const r = cabinet(cells, w, h); assert.equal(r.svg.includes('…'), false, `${w}x${h} 잘림`); assert.ok(r.cols <= 3, `${w}x${h} 한 줄 ${r.cols}칸`); }
});
ok('자리가 있으면 네 칸을 두 줄로 놓아 세로로 긴 빈 칸을 만들지 않는다', () => {
  const cells = [{ id: 1, n: '지갑', k: 'wallet', y: '매일' }, { id: 2, n: '장갑', k: 'gloves', y: '체감 1°' }, { id: 3, n: '보조배터리', k: 'battery', y: '밤 10시 귀가' }, { plus: true }];
  for (const [w, h] of [[366, 241], [366, 261]]) assert.equal(cabinet(cells, w, h).cols, 2, `${w}x${h}`);
});
/* ---------- GenRank.com 자료 */
const U = await import('../js/use.js'), { count } = await import('./genrank.mjs');
const ask = (text, ...a) => ({ question: { slug: text, text }, responses: a.map(t => ({ status: 'ok', response_text: t })) });
ok('답변에서 꺼내 쓰는 곳을 센다. 캔버스와 카페인은 빼고, 질문에 든 곳은 세지 않는다', () => {
  const c = count([ask('운전할 때 쓰는 선글라스', '운전할 때 좋고 버스에서도', '캔버스 가방에 넣고 카페인 음료와 함께')], () => 'g').all;
  assert.deepEqual([c.places.car.of, c.places.bus.n, c.places.cafe.n, c.outside.n], [0, 1, 0, 1]);
});
ok('찾는 법은 위치 추적뿐 아니라 분실물 센터, 되찾기 말도 센다. 잃어버리지 말라는 말은 세지 않는다', () => {
  const f = t => count([ask('이어폰 추천', t)], () => 'g').all.outside.find;
  assert.deepEqual(['지하철에서 잃어버렸다면 유실물 센터에 문의하세요', '버스에서 분실해도 앱으로 쉽게 찾을 수 있어요', '지하철에 두고 내렸다면 되찾기 어렵지 않아요'].map(f), [1, 1, 1]);
  assert.deepEqual(count([ask('이어폰 추천', '지하철에 두고 내렸다면 유실물 센터로')], () => 'g').found, { '유실물': 1 });
  assert.deepEqual(['지하철에서는 분실에 주의하고 스트랩을 쓰세요', '지하철에서 쓰기 좋은 제품을 찾는다면', '지하철에서 잃어버려도 부담 없는 막 쓰기 좋은 이어폰을 찾는다면', '지하철에서 분실이 잦거나, 저렴한 가격에 기본 기능만 충실한 제품을 찾는 분'].map(f), [0, 0, 0, 0]);
});
const Q = (text, answers, places) => ({ text, answers, places }), tb = U.table({ questions: { a: Q('무선 이어폰 추천', 50, { subway: [30, 50, 1], cafe: [12, 50, 0] }), b: Q('노이즈 캔슬링 헤드폰', 50, { subway: [10, 50, 0] }), c: Q('무선 충전 거치대', 50, { car: [40, 50, 0] }), d: Q('보조배터리 추천', 50, { plane: [25, 50, 0], cafe: [3, 50, 0] }) } });
ok('물건을 바로 물은 답변만 묶고, 근거 질문을 남긴다', () => { assert.deepEqual([U.use(tb, 'earbuds', 'subway').n, U.use(tb, 'earbuds', 'subway').of, U.use(tb, 'earbuds', 'subway').slug], [40, 100, 'a']); assert.equal(U.use(tb, 'battery', 'car'), null); assert.equal(U.measured(tb, 'umbrella'), false); });
ok('가는 곳을 바꾸면 확인할 물건이 바뀐다. 열 편이 안 되면 말하지 않는다', () => {
  const it = [{ id: 1, k: 'earbuds' }, { id: 2, k: 'battery' }], w = p => U.watch(tb, p, it).map(x => x.i.k).join();
  assert.equal(w(['subway']), 'earbuds'); assert.equal(w(['plane']), 'battery'); assert.equal(w(['gym']), ''); assert.equal(U.watch(tb, ['cafe'], [it[1]]).length, 0); assert.equal(U.missing(tb, ['subway'], new Set(['battery']))[0].k, 'earbuds');
});
ok('찾기 지도는 AI 답변에 많이 나온 곳을 먼저 보여 준다', () => {
  const mk = (k, t) => H.make({ item: { n: '물건', k }, ...H.example(), tb: t }); assert.equal(H.best(mk('earbuds', tb)).n, '지하철'); assert.notEqual(H.best(mk('umbrella', tb)).n, '지하철'); assert.notEqual(H.best(mk('earbuds', {})).n, '지하철');
});
{ const G = await import('../js/genrank.js'), good = { from: '2026-11-01', to: '2026-12-20', categories: {}, groups: {}, all: { answers: 9 }, questions: { a: Q('무선 이어폰', 9, {}) } }, no = async () => { throw Error('끊김'); };
  AbortSignal.timeout ??= () => undefined; const at = async (f, state) => { G.net.state = 'wait'; globalThis.fetch = f; await G.load().catch(() => {}); assert.equal(G.net.state, state); };
  /* 화면이 읽는 칸이 빠진 자료는 새로 받았든 받아 둔 것이든 쓰지 않는다. 쓰면 그리다가 멈춘다 */
  const odd = [{ all: { answers: 5 } }, { ...good, groups: undefined }, { ...good, from: undefined }, { ...good, categories: undefined }, { ...good, groups: { hat: {} } }];
  for (const d of odd) { mem['deullak-genrank'] = JSON.stringify(d); await at(no, 'bad'); assert.equal(G.data, null); await at(async () => ({ ok: true, json: async () => d }), 'bad'); assert.equal(G.data, null); }
  delete mem['deullak-genrank'];
  ok('모양이 다른 AI 자료는 받아 둔 것이어도 쓰지 않는다', () => {});
  await at(no, 'bad'); assert.match(G.note(), /받지 못했어요.*다시 받기/); await at(async () => ({ ok: true, json: async () => ({}) }), 'bad');
  await at(async () => ({ ok: true, json: async () => good }), 'ok'); assert.equal(G.note(), ''); await at(no, 'old'); assert.match(G.note(), /지난번 자료\(11\.1~12\.20 주\)/);
  ok('자료를 못 받거나 비어 있으면 알리고, 받아 둔 자료가 있으면 그것으로 보여 준다', () => {});
  ok('직접 고른 곳에는 시각이 없으니, 머문 시간으로 순서를 정했다고 말하지 않는다', () => {
    for (const k of ['gloves', 'umbrella']) { assert.doesNotMatch(G.basis(k, [{ n: '없는곳' }], true), /머문 시간/); assert.match(G.basis(k, [{ n: '없는곳' }], false), /머문 시간/); }
  }); }
const { readFileSync } = await import('node:fs'); globalThis.fetch = async u => ({ ok: true, json: async () => JSON.parse(readFileSync(new URL('../' + u, import.meta.url))) });
const R = await import('../js/region.js'); await R.load();
ok('위치로 지역을 알아내고 이름으로 찾는다', () => { for (const [n, la, ln] of [['전주', 35.8242, 127.148], ['완주', 35.9047, 127.1622], ['부산', 35.1151, 129.0415], ['경기 광주', 37.4294, 127.2551], ['제주', 33.5104, 126.4914], ['', 35.68, 139.76]]) assert.equal(R.nameAt(la, ln), n); for (const g of R.find('경')) assert.equal(R.nameAt(g.la, g.ln), g.n); const j = R.find('제주')[0]; assert.ok(j.la > 33.45, '제주는 한라산이 아니라 시내'); assert.equal(R.find('전주시')[0].n, '전주'); assert.equal(R.find('고성').length, 2); assert.equal(R.find('없는곳').length, 0); });
/* ---------- 실제 통계와 AI 답변 견주기, 알림, 이름표 */
const Rl = await import('../js/real.js'), Mk = await import('../js/make.js');
const sub = (n, of) => ({ answers: of, at: { subway: { n, of, top: n, slug: 's' } }, qs: ['s'] });
ok('실제로 많이 잃은 물건 옆에, AI가 그 곳을 말한 답을 센 만큼 놓는다. 0편과 안 물어본 것은 다르다', () => {
  const r = Rl.rows({ wallet: sub(0, 58), bag: sub(15, 405), earbuds: sub(68, 346) });
  assert.deepEqual(r.map(x => [x.n, x.real, x.ai?.n ?? null]), [['지갑', 36387, 0], ['옷', 27226, null], ['가방', 20662, 15], ['휴대전화', 19966, null], ['이어폰', null, 68]]);
});
ok('지갑 한 줄은 AI 답변 수에 맞춰 말한다. 자료가 없으면 아무 말도 하지 않는다', () => {
  assert.match(Rl.headline({ wallet: sub(0, 58) }), /답 58편.*지하철 얘기가 한 번도 없어요/); assert.match(Rl.headline({ wallet: sub(3, 58) }), /58편 중 지하철 얘기는 3편뿐/); assert.equal(Rl.headline({}), '');
});
ok('내 물건은 곳이 나온 것, 곳마다 다섯 편이 안 되는 것, 재지 않는 것으로 나뉘고 하나도 빠지지 않는다', () => {
  const t = { gloves: sub(29, 58), lipbalm: sub(1, 57) }, s = U.sort(t, [{ n: '장갑', k: 'gloves' }, { n: '립밤', k: 'lipbalm' }, { n: '우산', k: 'umbrella' }]);
  assert.deepEqual([s.on.map(q => q.x.n), s.few.map(x => x.n), s.off.map(x => x.n)], [['장갑'], ['립밤'], ['우산']]);
});
ok('알림은 다음 평일 그 시각부터 월~금 반복이다', () => {
  const sat = new Date(2026, 11, 26, 21, 0), mon = new Date(2026, 11, 28, 7, 0), late = new Date(2026, 11, 28, 9, 0);
  assert.equal(Mk.first('08:30', sat), '20261228T083000'); assert.equal(Mk.first('08:30', mon), '20261228T083000'); assert.equal(Mk.first('08:30', late), '20261229T083000');
  const f = Mk.ics('08:30', 'https://a.b/c/', sat); assert.match(f, /^BEGIN:VCALENDAR\r\n/); assert.match(f, /DTSTART:20261228T083000\r\n/); assert.match(f, /RRULE:FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR\r\n/); assert.match(f, /BEGIN:VALARM\r\n[\s\S]*TRIGGER:PT0M\r\n/); assert.match(f, /https:\/\/a\.b\/c\//);
  const g = new URL(Mk.gcal('08:30', 'https://a.b/c/', sat)); assert.equal(g.host, 'calendar.google.com'); assert.equal(g.searchParams.get('dates'), '20261228T083000/20261228T084000'); assert.equal(g.searchParams.get('recur'), 'RRULE:FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR');
});
ok('이름표는 휴대전화 번호나 카카오톡 오픈채팅 주소만 담는다', () => {
  assert.equal(Mk.tag(' 010-1234-5678 ').qr, 'SMSTO:01012345678:주운 물건 때문에 연락드려요.'); assert.equal(Mk.tag('010-1234-5678').show, '문자 010-1234-5678');
  assert.equal(Mk.tag('https://open.kakao.com/o/sAbC123').qr, 'https://open.kakao.com/o/sAbC123'); assert.equal(Mk.tag('open.kakao.com/o/sAbC123').show, '카카오톡 오픈채팅');
  for (const x of ['', '12345', 'https://evil.example/o/1', 'https://open.kakao.com.evil.com/o/x', '02-123-4567', '010-1234-56789012']) assert.equal(Mk.tag(x), null, x);
});
/* ---------- 읽어 주기와 진동: 되는 폰에서만 */
const F = await import('../js/feel.js');
ok('진동은 되는 폰에서만 한다. 빠진 물건은 끊어서 알린다', () => {
  const got = []; assert.equal(F.buzz('go', {}), false); assert.equal(F.buzz('go', undefined), false);
  const nav = { vibrate: p => (got.push(p), true) }; assert.equal(F.buzz('go', nav), true); F.buzz('miss', nav); F.buzz('found', nav);
  assert.equal(typeof got[0], 'number'); assert.ok(got[1].length >= 3 && got[2].length >= 3); assert.ok([got[0], ...got[1], ...got[2]].every(ms => ms > 0 && ms <= 100), '짧게');
});
ok('읽어 주기 단추는 소리로 읽을 수 있는 폰에서만 보인다', () => {
  const g = v => ({ SpeechSynthesisUtterance: class {}, speechSynthesis: { getVoices: () => v } });
  assert.equal(F.canRead({}), false); assert.equal(F.canRead({ speechSynthesis: {} }), false);
  assert.equal(F.canRead(g([])), true);                                   // 목록을 늦게 주는 브라우저
  assert.equal(F.canRead(g([{ lang: 'en-US' }])), false); assert.equal(F.canRead(g([{ lang: 'en-US' }, { lang: 'ko_KR' }])), true);
});
ok('질문은 한국어로 읽고, 질문이 바뀌거나 화면을 벗어나면 멈춘다', () => {
  const log = []; globalThis.SpeechSynthesisUtterance = class { constructor(t) { this.text = t; } };
  globalThis.speechSynthesis = { speaking: false, getVoices: () => [{ lang: 'ko-KR', name: '유나' }], speak: u => log.push([u.text, u.lang, u.voice?.name]), cancel: () => log.push('멈춤') };
  F.read('식당에서 나올 때, 우산이 있었나요?'); assert.deepEqual(log.at(-1), ['식당에서 나올 때, 우산이 있었나요?', 'ko-KR', '유나']);
  let k = log.length; F.keepReading('식당에서 나올 때, 우산이 있었나요?'); assert.equal(log.length, k, '같은 질문을 다시 그릴 때는 계속 읽는다');
  F.keepReading('카페에서 나올 때, 우산이 있었나요?'); assert.equal(log.at(-1), '멈춤');
  k = log.length; F.stopReading(); F.keepReading(''); assert.equal(log.length, k, '읽고 있지 않으면 건드리지 않는다');
  F.read('하나'); F.stopReading(); assert.equal(log.at(-1), '멈춤');
  delete globalThis.speechSynthesis; delete globalThis.SpeechSynthesisUtterance;
  let failed = 0; F.read('셋', () => failed++); F.stopReading(); assert.equal(failed, 1);
});
/* ---------- 내 자료를 파일로 저장하고 새 휴대폰에서 가져오기 */
const B = await import('../js/backup.js'), PIC = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUg==';
const rich = () => {
  st.pics.p6 = { src: PIC, w: 100, h: 80, hang: 0, pts: [[0, 0, 1, 0, 1, 1]] }; st.things.push({ id: 7, n: '에어팟', k: 'p6', w: 'always', memo: '"파란" <끈>' }); st.next = 8; T.sync(() => true, () => '매일');
  st.home = '23:00'; st.city = { n: '전주', la: 35.82, ln: 127.15, by: 'pick' }; st.remind = '07:30'; st.tag = '010-1234-5678'; st.skip = ['rainbag']; st.trk = { on: false, asked: false, gap: 10, awake: false };
  const t = st.trip; T.leave(t, true); t.trail.push([Date.now() - 6e4, 37.55, 126.92, 20]); T.seenAll(t); T.arrive(t); it('지갑').home = true; T.finish(t);
  T.found(t, it('에어팟'), { n: '카페', la: 37.5, ln: 127 }); T.found(null, { n: '우산', k: 'umbrella' }, H.pick('학교'));
  T.fresh(); T.sync(() => true, () => '매일'); st.trip.stops = [H.pick('지하철'), { n: '카페', la: 37.5, ln: 127, stay: 1 }];
};
const plain = x => JSON.parse(JSON.stringify(x)), file = d => JSON.stringify({ app: 'deullak', v: 1, at: Date.now(), data: d }), read = d => B.unpack(file({ things: [], ...d }));
ok('저장 파일을 다시 읽으면 물건, 사진, 설정, 기록이 그대로다. 날씨 예보는 담지 않는다', () => {
  rich(); st.wx = { T: 1 }; st.man = { d: '2026-12-26', rain: true }; st.trip.cols = 3;
  const r = B.unpack(B.pack(st)), want = plain(st); delete want.wx; delete want.man; delete want.trip.cols; delete want.trk.on; delete want.trk.asked;
  assert.deepEqual(r.data, want); assert.equal(r.dropped, 0);
});
ok('파일에 위치가 들어가는지 알려 준다. 처음 값인 서울은 내 위치가 아니다', () => {
  assert.deepEqual(B.summary(B.unpack(B.pack(S.first())).data), { things: 5, pics: 0, trips: 0, where: [], tag: false });
  rich(); assert.deepEqual(B.summary(B.unpack(B.pack(st)).data), { things: 6, pics: 1, trips: 1, where: ['지나온 길', '물건을 찾거나 들른 곳의 자리', '날씨 지역'], tag: true });
});
ok('들락날락 파일이 아니거나, 너무 크거나, 모양이 틀리면 읽지 않는다', () => {
  for (const x of ['', '{', '[]', 'null', '"글"', '{"app":"other","v":1,"data":{"things":[]}}', '{"app":"deullak","v":1}', file({}), file({ things: {} })]) assert.throws(() => B.unpack(x), /들락날락에서 저장한 파일이 아니에요/, x);
  assert.throws(() => B.unpack('{"app":"deullak","v":2,"data":{"things":[]}}'), /새 버전/);
  assert.throws(() => B.unpack(' '.repeat(B.LIMIT + 1)), /너무 커요/);
  assert.throws(() => read({ things: Array.from({ length: 501 }, (_, i) => ({ id: i + 1, n: 'a' })) }), /너무 많/);
});
ok('모르는 값은 버리고, 틀린 값은 고치거나 뺀다', () => {
  const r = read({ evil: 1, wx: { T: 1 }, man: {}, home: '"><img>', remind: '25:00', tag: 'javascript:alert(1)', skip: ['rainbag', '<b>', 5], city: { n: '어디', la: 999, ln: 0, by: 'pick' },
    things: [{ id: 1, n: '가', k: 'constructor', w: 'toString', x: 1 }, { id: '"><img>', n: '나' }, { id: 1, n: '겹친 번호' }, { id: 2, n: '  ' }, { id: 3, n: '긴'.repeat(99), memo: 'ㄱ'.repeat(99) }, null],
    places: [{ n: '집', la: 37, ln: 127 }, { n: '밖', la: '37', ln: 127 }], finds: [{ d: '__proto__', t: '우산' }],
    trips: [{ date: '<img>', ph: 'done', items: [] }, { date: '2026-12-01', ph: 'done', plan: ['subway', 'constructor'], items: [{ id: 1, n: '가', k: 'p9', got: 'yes', found: { n: '카페', la: 'x', t: 1 } }] }] }).data;
  assert.deepEqual(Object.keys(r).sort(), ['finds', 'next', 'pics', 'places', 'skip', 'things', 'trip', 'trips', 'v']);
  assert.deepEqual(r.things, [{ id: 1, n: '가', k: 'tag', w: 'always' }, { id: 3, n: '긴'.repeat(20), k: 'tag', w: 'always', memo: 'ㄱ'.repeat(40) }]);
  assert.deepEqual(r.places, [{ n: '집', la: 37, ln: 127 }]); assert.deepEqual(r.finds, []); assert.deepEqual(r.skip, ['rainbag']); assert.equal(r.trip, null);
  assert.equal(r.trips.length, 1); assert.deepEqual(r.trips[0].plan, ['subway']); assert.deepEqual(r.trips[0].items[0], { id: 1, n: '가', k: 'tag', got: false, found: { n: '카페', t: 1 } }); assert.equal(r.next, 4);
});
ok('사진 값은 data:image 만 받는다', () => {
  const pic = src => ({ src, w: 10, h: 10, hang: 0, pts: [[0, 0, 1, 1]] }), bad = ['https://evil.example/a.png', 'javascript:alert(1)', 'data:text/html;base64,PGI+', 'data:image/svg+xml;base64,PHN2Zz4=', PIC + '" onerror="alert(1)', 'data:image/png,<svg>'];
  const r = read({ pics: { p1: pic(PIC), ...Object.fromEntries(bad.map((s, i) => ['p' + (i + 2), pic(s)])), p20: { ...pic(PIC), pts: [['"/><img>', 0]] }, p21: { ...pic(PIC), w: 0 }, evil: pic(PIC) }, things: [{ id: 30, n: '가', k: 'p2', w: 'rain' }, { id: 31, n: '나', k: 'p1', w: 'rain' }] });
  assert.deepEqual(Object.keys(r.data.pics), ['p1']); assert.deepEqual(r.data.things.map(x => x.k), ['tag', 'p1']); assert.equal(r.dropped, bad.length + 3);
});
ok('파일이 위치 기록을 켜지 못하고, 30일 지난 길은 담지 않는다', () => {
  const old = Date.now() - 31 * 864e5, trip = t => ({ date: '2026-11-01', ph: 'away', tout: t, items: [], trail: [[t, 37, 127, 5]] });
  const d = read({ trk: { on: true, asked: true, gap: 3, awake: false }, trip: trip(old), trips: [trip(old), trip(Date.now())] }).data;
  assert.deepEqual(d.trk, { gap: 5, awake: false }); assert.deepEqual([d.trip.trail.length, d.trips[0].trail.length, d.trips[1].trail.length], [0, 0, 1]); assert.equal(d.trips[0].ph, 'done');
});
ok('가져오면 지금 자료가 파일 내용으로 바뀐다. 위치 기록 켜기는 이 폰에서 정한 대로 둔다', () => {
  rich(); const f = B.pack(st); S.wipe(); st.trk.on = st.trk.asked = true; S.replace(B.unpack(f).data);
  assert.equal(st.things.at(-1).n, '에어팟'); assert.equal(st.pics.p6.src, PIC); assert.equal(st.trips.length, 1); assert.deepEqual(st.trk, { on: true, asked: true, gap: 10, awake: false }); assert.equal(st.wx, null); assert.deepEqual(JSON.parse(mem['deullak-2']), plain(st));
});
ok('가져온 것을 저장하지 못하면 지금 자료가 그대로다', () => {
  S.save(); const before = mem['deullak-2'], now = plain(st), set = localStorage.setItem;
  localStorage.setItem = () => { throw Object.assign(Error('꽉 참'), { name: 'QuotaExceededError' }); };
  try { assert.throws(() => S.replace(read({ things: [{ id: 1, n: '새 물건' }] }).data)); } finally { localStorage.setItem = set; }
  assert.equal(mem['deullak-2'], before); assert.deepEqual(plain(st), now);
});
ok('저장하는 값은 모두 파일에 담거나 일부러 뺀 것이다', () => { for (const k in S.first()) assert.ok([...B.KEPT, ...B.LEFT].includes(k), '저장 파일에서 빠진 값 ' + k + ' (js/backup.js)'); });
const words = t => { const got = T.taken(t).length, miss = T.left(t).filter(i => !i.found).length; if (t.ph === 'away' || t.ph === 'back') assert.ok(got > 0, '챙긴 것 없이 ' + t.ph); if (t.ph === 'back') assert.ok(miss > 0, '남은 것 없이 back'); };   // today.js가 외출 상태마다 믿는 것
ok('앱이 만들 수 없는 외출 상태는 가져올 때 바로잡는다', () => {
  const day = { date: '2026-12-26' }, imp = trip => read({ trip: { ...day, ...trip } }).data.trip;
  assert.equal(imp({ ph: 'back', items: [{ id: 1, n: '지갑', got: true, home: true }] }).ph, 'done');
  const flags = []; for (let m = 0; m < 16; m++) flags.push({ got: !!(m & 1), ...(m & 2 ? { home: true } : {}), ...(m & 4 ? { found: { n: '카페', t: 1 } } : {}), ...(m & 8 ? { miss: 1 } : {}) });
  for (const ph of ['out', 'away', 'back', 'done']) for (const x of [null, ...flags]) for (const y of [null, ...flags]) {
    const items = [x && { id: 1, n: '가', ...x }, y && { id: 2, n: '나', ...y }].filter(Boolean), t = imp({ ph, items }), why = ph + JSON.stringify(items);
    words(t); for (const i of t.items) { assert.ok(!(i.found && t.ph !== 'done'), '끝나기 전에 찾음 ' + why); assert.ok(!(i.home && (t.ph === 'out' || t.ph === 'away')), '나가기 전에 집 ' + why); assert.ok(!i.miss, '잃은 기록이 없는데 찾는 중 ' + why); }
  }
  const lost = read({ trips: [{ ...day, ph: 'done', items: [{ id: 1, n: '가', got: true }] }], trip: { ...day, ph: 'away', items: [{ id: 1, n: '가', got: true, miss: 1 }, { id: 2, n: '나', got: true }, { id: 2, n: '겹침', got: true }] } }).data.trip;
  assert.deepEqual(lost.items.map(i => [i.id, i.got, i.miss]), [[1, false, 1], [2, true, undefined]]);
});
ok('사진 한 장은 40만 자까지, 물건은 200개까지만 받는다', () => {
  const pic = src => ({ src, w: 260, h: 260, hang: 0, pts: [] }), big = 'data:image/png;base64,' + 'A'.repeat(1_500_000), most = 'data:image/png;base64,' + 'A'.repeat(361_000);
  const r = read({ pics: { p1: pic(big), p2: pic(most) }, things: [{ id: 4, n: '가', k: 'p1', w: 'always' }] });
  assert.deepEqual(Object.keys(r.data.pics), ['p2']); assert.equal(r.data.things[0].k, 'tag'); assert.equal(r.dropped, 1);
  const many = n => Array.from({ length: n }, (_, i) => ({ id: i + 1, n: '물건' + i }));
  assert.equal(read({ things: many(200) }).data.things.length, 200); assert.throws(() => read({ things: many(201) }), /너무 많/); assert.throws(() => read({ trip: { date: '2026-12-26', ph: 'out', items: many(201) } }), /너무 많/);
});
const { thumb } = await import('../js/art.js');
ok('사진은 짧은 주소로 그려서, 같은 사진이 아무리 여러 번 나와도 글이 길어지지 않는다', () => {
  st.pics.p9 = { src: 'data:image/png;base64,' + 'A'.repeat(360_000), w: 100, h: 100, hang: 0, pts: [[0, 0, 1, 1]] };
  const a = thumb('p9'); assert.ok(a.length < 1000, '그림 글자 ' + a.length); assert.match(a, /href="blob:/); assert.equal(thumb('p9'), a);
});
ok('터무니없이 큰 번호는 다시 매겨서, 새로 더한 물건이 다음 저장에서 빠지지 않는다', () => {
  for (const big of [999999999, 1e8, Number.MAX_SAFE_INTEGER]) {
    const d = read({ things: [{ id: big, n: '큰 번호', k: 'p999999998', w: 'always' }, { id: 3, n: '작은 번호' }], next: big + 1, pics: { p999999998: { src: PIC, w: 9, h: 9, hang: 0, pts: [] } },
      finds: [{ d: '2026-12-01', t: '큰 번호', k: 'p999999998' }], trip: { date: '2026-12-26', ph: 'away', own: [big], was: [big], items: [{ id: big, n: '큰 번호', k: 'p999999998', got: true }] } }).data;
    const x = d.things[0]; assert.ok(x.id < 10 && d.next < 20, `번호 ${x.id} ${d.next}`); assert.ok(d.pics[x.k]); assert.deepEqual([d.trip.items[0].id, d.trip.own[0], d.trip.was[0], d.trip.items[0].k, d.finds[0].k], [x.id, x.id, x.id, x.k, x.k]);
    assert.ok(d.next > Math.max(x.id, +x.k.slice(1), 3));
    d.things.push({ id: d.next, n: '새 물건', k: 'tag', w: 'always' }); d.next++; assert.equal(B.unpack(B.pack(d)).data.things.at(-1).n, '새 물건');
  }
});
/* ---------- 저장 자료 읽기: 모양이 틀려도 열리고, 정상 자료는 그대로 */
const reload = d => { mem['deullak-2'] = typeof d === 'string' ? d : JSON.stringify(d); S.load(); return st; };
const use = () => { T.roll(); T.sync(() => true, () => ''); words(st.trip); T.lostNow(); T.records(); for (const x of st.things) { T.lostOf(x.n); x.n.replace(/\s/g, ''); } for (const p of st.places) assert.ok(Number.isFinite(p.la + p.ln)); for (const t of T.records()) assert.ok(Array.isArray(t.items) && Array.isArray(t.trail) && typeof S.mdSay(t.date) === 'string'); assert.ok(st.city.n && st.trk.gap > 0 && st.home.slice(0, 2)); };
ok('저장 자료의 모양이 틀려도 열린다', () => {
  for (const d of [{ things: {} }, { things: [null] }, { things: [], trips: null }, { things: [], city: null }, { things: [], trk: null }, 'null', '[1]', '"글"', '{', { things: 5, pics: null, places: [null, { n: '자리 없음' }], finds: null, skip: null, trip: 5, home: null, next: 'x', man: 3, wx: {} },
    { trip: { ph: 'back', items: [{ id: 1, n: '지갑', got: true, home: true }] } }, { trip: { date: '2026-12-26', ph: 'away', items: null, trail: [null], own: null, plan: ['없는곳'], stops: [null] }, trips: [null, 5, { items: [null], trail: null }] }]) { reload(d); use(); clear(); }
});
ok('틀린 것만 기본값이 되고 멀쩡한 값과 모르는 이름의 값은 남는다', () => {
  const good = { id: 7, n: '에어팟', k: 'tag', w: 'always', memo: '끈' };
  const x = reload({ things: [null, good, { n: '번호 없음' }], next: 8, home: '23:30', city: null, trk: { on: true, asked: true, gap: 'x', awake: false }, places: [{ n: '집', la: 37, ln: 127 }, null], trips: null, skip: ['rainbag'], later: { a: 1 } });
  assert.deepEqual(x.things[0], good); assert.deepEqual([x.things.length, x.things[1].n, x.things[1].id, x.next], [2, '번호 없음', 8, 9]); assert.equal(x.home, '23:30'); assert.equal(x.city.n, '서울');
  assert.equal(reload({ things: [good], pics: { p30: { src: PIC, w: 9, h: 9, hang: 0, pts: [] } }, next: null }).next, 31); reload({ things: [null, good, { n: '번호 없음' }], next: 8, home: '23:30', city: null, trk: { on: true, asked: true, gap: 'x', awake: false }, places: [{ n: '집', la: 37, ln: 127 }, null], trips: null, skip: ['rainbag'], later: { a: 1 } });
  assert.deepEqual(x.trk, { on: true, asked: true, gap: 5, awake: false }); assert.deepEqual(x.places, [{ n: '집', la: 37, ln: 127 }]); assert.deepEqual(x.trips, []); assert.deepEqual(x.skip, ['rainbag']); assert.deepEqual(x.later, { a: 1 });
  clear();
});
ok('정상 자료는 읽을 때 하나도 바뀌지 않는다. 예전 버전 자료도 그렇다', () => {
  rich(); st.wx = { t: 1, T: 3, h: [[9, 0, 0, 0, 1, 1]] }; st.man = { d: '2026-12-26', rain: true }; const now = plain(st); assert.deepEqual(plain(reload(now)), now);
  S.wipe(); T.fresh(); T.sync(() => true, () => ''); for (const ph of ['out', 'away', 'back', 'done']) { got('지갑', '우산'); if (ph !== 'out') T.leave(st.trip, false); if (ph === 'back' || ph === 'done') { T.arrive(st.trip); it('지갑').home = true; } if (ph === 'done') T.finish(st.trip); const was = plain(st); assert.deepEqual(plain(reload(was)), was, ph); T.fresh(); T.sync(() => true, () => ''); }
  const old = { v: 1, things: [{ id: 1, n: '지갑', k: 'wallet', w: 'always' }], next: 6, pics: {}, home: '22:00', city: { n: '내 위치', la: 37.5, ln: 127 }, wx: null, man: null, skip: [], trk: { on: false, asked: false, gap: 5, awake: true }, places: [],
    trip: { id: 1, date: '2026-12-26', ph: 'out', items: [], own: [], trail: [], tout: 0, tback: 0 }, trips: [{ id: 2, date: '2026-12-20', ph: 'done', items: [{ id: 1, n: '지갑', k: 'wallet', y: '매일', got: true }], own: [], trail: [], tout: Date.now() - 864e5, tback: 0, was: [], kept: [] }], finds: [] };
  assert.deepEqual(plain(reload(old)), old); clear();
});
/* ---------- 버스·택시에 두고 내렸을 때 */
ok('적은 이름이 버스인지 택시인지 가린다. 끝말이 타는 것일 때만 보고, 시내버스가 아닌 것은 확실히 적었을 때만', () => {
  const is = (kind, ...l) => assert.deepEqual(l.map(x => [x, Rl.rideOf(x)]), l.map(x => [x, kind]));
  is('taxi', '택시', '택시 2', '카카오택시', '카카오T', '카카오 티', '회사 택시', '택시 안');
  is('bus', '버스', '버스 2', '273번 버스', '마을버스', '버스 273번', '마을버스 마포09', '버스 안', '학교 가는 버스', '회사 앞 버스', '273번 버스(회사)', '회사 버스', '학원 버스', '터미널에서 탄 버스', '환승 버스');
  is('coach', '고속버스', '시외 버스', '공항버스', '통근버스', '셔틀버스', '공항리무진 버스', '고속버스 안');
  is('', '버스정류장', '버스정류장 2', '택시 승강장', '버스터미널', '버스회사', '택시 회사 2', '택시 회사 사무실', '택시기사 식당', '콜럼버스 카페', '콜럼버스', '버스킹 공연장', '지하철', '카페', '타고 온 길', '차', '');
});
ok('택시 카드번호는 안내가 말한 만큼만 적는다. 다산콜센터가 조회해 준다고 하지 않는다', () => {
  const card = Rl.rideGuide('택시', { n: '서울', by: 'gps' }).match(/<li>[^<]*카드번호[^<]*<\/li>/)[0];
  assert.doesNotMatch(card, /다산|콜센터|02-120|영수증이 없어도/);
});
ok('서울 번호는 서울이라고 밝히고 지역번호까지 적는다. 다른 지역이면 서울 것이라고 먼저 말한다', () => {
  for (const n of ['버스', '택시']) {
    const g = Rl.rideGuide(n, { n: '서울', by: 'gps' });
    assert.match(g, /서울 (버스|택시) 안내/); assert.match(g, /href="tel:02-120"/); assert.doesNotMatch(g, /href="tel:120"/); assert.doesNotMatch(g, /날씨 지역/);
    assert.match(Rl.rideGuide(n, { n: '부산', by: 'gps' }), /날씨 지역은 부산이에요\..*서울 것/); assert.match(Rl.rideGuide(n, { n: '제주', by: 'pick' }), /날씨 지역은 제주예요/);
    for (const c of [{ n: '서울', by: 'first' }, { n: '내 위치', by: 'gps' }]) assert.doesNotMatch(Rl.rideGuide(n, c), /날씨 지역/);
  }
  const g = Rl.rideGuide('<b>고속버스', { n: '서울', by: 'gps' });
  assert.doesNotMatch(g, /02-120|<b>고속/); assert.match(g, /버스 회사/);
});
ok('보내기는 되는 브라우저에서만 보이고, 부르기 전에는 아무것도 나가지 않는다', () => {
  const sent = [], nav = { share: async d => sent.push(d) };
  assert.equal(Rl.canSend(nav), true); assert.equal(Rl.canSend({}), false); assert.equal(Rl.canSend({ share() {}, canShare: () => false }), false); assert.equal(sent.length, 0);
  const text = Rl.reportText([['물건', '우산'], ['들른 곳', '카페, 택시']]); assert.equal(text, '물건: 우산\n들른 곳: 카페, 택시'); assert.match(Rl.reportText([['물건', '우산']], true), /^\(예시\)\n물건: 우산$/);
  Rl.send(nav, text); assert.deepEqual(sent, [{ title: '잃어버린 물건', text }]);
});
/* 오프라인용 목록에서 파일 하나가 빠지거나 없는 이름이 들어가면, 끊겼을 때 화면이 안 뜨거나 담기가 통째로 실패한다 */
const { readdirSync, existsSync } = await import('node:fs'), at = p => new URL('../' + p, import.meta.url);
ok('끊겨도 열리게 담는 목록에 앱의 모든 코드가 있고, 없는 파일은 없다', () => {
  const SHELL = new Function('return ' + /const SHELL = (\[[\s\S]*?\]);\n/.exec(readFileSync(at('sw.js'), 'utf8'))[1])();
  for (const f of SHELL) assert.ok(existsSync(at(f === './' ? 'index.html' : f)), '없는 파일 ' + f);
  for (const f of ['map/example.jpg', 'map/road.js']) assert.ok(SHELL.includes(f), '끊겼을 때 예시 지도가 깨진다 ' + f);
  for (const f of [...readdirSync(at('js')).filter(f => f.endsWith('.js')).map(f => 'js/' + f), ...readdirSync(at('js/vendor')).map(f => 'js/vendor/' + f), 'css/app.css']) assert.ok(SHELL.includes(f), '목록에 없음 ' + f);
});
ok('지갑 답 수는 어느 질문에서 나온 것인지 밝힌다', () => {
  const one = U.table({ questions: { w: Q('여성 카드지갑 브랜드 추천해 줘', 58, { office: [7, 58, 0] }), b: Q('명품 부럽지 않은 가성비 핸드백은?', 58, {}) } });
  assert.equal(Rl.headline(one), 'AI에게 ‘여성 카드지갑 브랜드’를 물은 답 58편에는 지하철 얘기가 한 번도 없어요.');
  assert.deepEqual([Rl.walletAsk(one).noun, Rl.walletAsk(one).slug], ['카드지갑', 'w']);
  assert.match(Rl.compare(one), /href="https:\/\/www\.genrank\.com\/ko-kr\/q\/w"[^>]*>58편 중 0편<\/a>/);
  const two = U.table({ questions: { w: Q('여성 카드지갑 브랜드 추천해 줘', 58, {}), m: Q('남자 반지갑 추천해 줘', 58, { subway: [2, 58, 0] }) } });
  assert.match(Rl.headline(two), /^AI에게 지갑을 물은 질문 2개의 답 116편 중 지하철 얘기는 2편뿐이에요\.$/); assert.deepEqual([Rl.walletAsk(two).noun, Rl.walletAsk(two).slug], ['지갑', '']);
});
/* ---------- 앱이 열리는 것 */
const html = readFileSync(at('index.html'), 'utf8');
ok('바깥 서버의 모양새 파일은 화면을 붙잡지 않는다. 글꼴 서버가 멈춰도 화면이 뜨고 눌린다', () => {
  const out = html.match(/<link[^>]+rel="stylesheet"[^>]*href="https?:[^>]*>/g) || [];
  assert.ok(out.length); for (const l of out) assert.match(l, /media="print" onload="this\.media='all'"/, l);
});
ok('첫 화면에 필요한 코드는 한꺼번에 받는다. 하나씩 따라가며 받으면 느린 통신에서 눌러도 반응이 없는 시간이 길다', () => {
  const seen = new Set(), walk = f => { if (seen.has(f)) return; seen.add(f); for (const m of readFileSync(at(f), 'utf8').matchAll(/^(?:import|export)\s[^\n]*?from\s+'(\.[^']+)'/gm)) walk(new URL(m[1], 'file:///' + f).pathname.slice(1)); };
  walk('js/main.js'); const pre = [...html.matchAll(/<link rel="modulepreload" href="([^"]+)">/g)].map(m => m[1]);
  assert.deepEqual([...pre].sort(), [...seen].sort());
});
/* sw.js 를 가짜 캐시와 가짜 통신으로 돌린다 */
{ const src = readFileSync(at('sw.js'), 'utf8'), put = [];
  const get = (reply, mode) => { const on = {}; let got;
    new Function('self', 'caches', 'fetch', 'location', 'Request', src)({ addEventListener: (k, f) => on[k] = f }, { open: async () => ({ match: async () => undefined, put: async r => put.push(r.url) }) }, async () => reply, { origin: 'https://a.b' }, class {});
    on.fetch({ request: { url: 'https://a.b/place/subway', method: 'GET', mode }, respondWith: p => got = p, waitUntil: () => {} }); return got; };
  const moved = { ok: true, redirected: true, url: 'https://a.b/place/subway/', clone() { return this; } };
  const page = await get(moved, 'navigate'); assert.equal(page.status, 302); assert.equal(page.headers.get('location'), moved.url); assert.deepEqual(put, []);
  assert.equal(await get(moved, 'no-cors'), moved); assert.equal(put.length, 1);
  ok('서버가 옮겨 준 화면은 새 주소로 다시 가게 한다. 그대로 주면 브라우저가 열지 못한다', () => {}); }
console.log(`${n}개 모두 통과`);
