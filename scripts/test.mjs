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
/* 오프라인용 목록에서 파일 하나가 빠지거나 없는 이름이 들어가면, 끊겼을 때 화면이 안 뜨거나 담기가 통째로 실패한다 */
const { readdirSync, existsSync } = await import('node:fs'), at = p => new URL('../' + p, import.meta.url);
ok('끊겨도 열리게 담는 목록에 앱의 모든 코드가 있고, 없는 파일은 없다', () => {
  const SHELL = new Function('return ' + /const SHELL = (\[[\s\S]*?\]);\n/.exec(readFileSync(at('sw.js'), 'utf8'))[1])();
  for (const f of SHELL) assert.ok(existsSync(at(f === './' ? 'index.html' : f)), '없는 파일 ' + f);
  for (const f of [...readdirSync(at('js')).filter(f => f.endsWith('.js')).map(f => 'js/' + f), ...readdirSync(at('js/vendor')).map(f => 'js/vendor/' + f), 'css/app.css']) assert.ok(SHELL.includes(f), '목록에 없음 ' + f);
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
/* sw.js 를 가짜 캐시, 가짜 통신, 손으로 넘기는 시계로 돌린다 */
const sw = () => {
  const on = {}, store = new Map(), timers = [], asked = [], put = [], whole = [];
  const res = body => ({ ok: true, body, clone() { return res(body); } }), key = r => new URL(r.url ?? r, 'https://a.b/').href.split('?')[0];
  const cache = { match: async r => store.get(key(r)), put: async (r, a) => { put.push(a.body); store.set(key(r), a); }, addAll: async l => { whole.push(l.length); } };
  new Function('self', 'caches', 'fetch', 'location', 'setTimeout', 'Request', readFileSync(at('sw.js'), 'utf8'))(
    { addEventListener: (k, f) => on[k] = f }, { open: async () => cache }, r => new Promise((ok, no) => asked.push({ url: key(r), ok: b => ok(res(b)), no })), { origin: 'https://a.b' }, f => timers.push(f), class { constructor(u) { this.url = u; } });
  const get = (path, mode = 'no-cors', id = 'w1') => { let got; const e = { request: { url: 'https://a.b/' + path, method: 'GET', mode }, clientId: mode === 'navigate' ? '' : id, resultingClientId: mode === 'navigate' ? id : '', respondWith: p => got = p, waitUntil: () => {} }; on.fetch(e); return got; };
  return { get, asked, put, whole, keep: (path, body) => store.set('https://a.b/' + path, res(body)), late: () => timers.splice(0).forEach(f => f()), tick: () => new Promise(r => setImmediate(r)) };
};
{ const a = sw(); a.keep('', '담은 화면'); a.keep('js/main.js', '담은 코드');
  const page = a.get('', 'navigate'); a.late(); assert.equal((await page).body, '담은 화면');
  assert.equal((await a.get('js/main.js')).body, '담은 코드'); assert.equal(a.asked.length, 1, '담아 둔 것으로 연 화면은 코드도 담아 둔 것을 쓴다');
  a.asked[0].ok('늦게 온 새 화면'); await a.tick(); await a.tick();
  assert.deepEqual(a.put, [], '늦게 온 화면 하나만 담으면 옛 코드와 섞인다'); assert.equal(a.whole.length, 1, '통신이 살아 있으면 모두 한꺼번에 새로 담는다');
  const b = sw(); b.keep('', '담은 화면'); const fast = b.get('', 'navigate'); b.asked[0].ok('새 화면'); assert.equal((await fast).body, '새 화면');
  const code = b.get('js/main.js'); await b.tick(); b.asked[1].ok('새 코드'); assert.equal((await code).body, '새 코드'); await b.tick(); assert.deepEqual(b.put, ['새 화면', '새 코드']);
  const c = sw(); let done = false; const first = c.get('', 'navigate'); first.then(() => done = true); c.late(); await c.tick(); await c.tick(); assert.equal(done, false, '담은 것이 없으면 통신을 기다린다'); c.asked[0].ok('첫 화면'); assert.equal((await first).body, '첫 화면');
  const d = sw(); d.keep('', '담은 화면'); d.keep('js/main.js', '담은 코드'); const off = d.get('?x=1', 'navigate'); d.asked[0].no(Error('끊김')); assert.equal((await off).body, '담은 화면'); assert.equal((await d.get('js/main.js')).body, '담은 코드'); assert.equal(d.asked.length, 1);
  ok('통신이 멈춘 듯 느리면 담아 둔 화면과 코드로 함께 열고, 새 것과 섞지 않는다', () => {}); }
console.log(`${n}개 모두 통과`);
