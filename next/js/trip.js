/* 외출 한 번의 규칙. 화면과 상관없이 자료만 다룬다(scripts/test.mjs로 시험한다).

   out  나가기 전. 누른 물건은 got
   away 밖에 있음
   back 돌아와서 확인 중. 확인한 물건은 home
   done 끝. got인데 home이 아니고 found도 없으면 아직 못 찾은 물건

   외출마다 따로 쌓고, 찾음은 물건마다 적는다. */
import { st, dayKey, weekday, josa } from './store.js';

export const taken = t => t.items.filter(i => i.got);
export const left = t => t.items.filter(i => i.got && !i.home);
export const isLost = i => i.got && !i.home && !i.found;

/* 끝난 외출 전부. 방금 끝난 것도 들어간다 */
export const records = () => st.trip?.ph === 'done' ? [...st.trips, st.trip] : st.trips;
/* 아직 못 찾은 물건. 최근 것부터 */
export const lostNow = () => records().flatMap(t => t.items.filter(isLost).map(i => ({ trip: t, item: i }))).reverse();
/* 이 물건을 두고 온 적 */
export const lostOf = n => [
  ...records().flatMap(t => t.items.filter(i => i.n === n && i.got && !i.home).map(i => ({ d: t.date, at: i.found?.n || '', ok: !!i.found }))),
  ...st.finds.filter(f => f.t === n).map(f => ({ d: f.d, at: f.n, ok: true }))
].sort((a, b) => a.d < b.d ? 1 : -1);
/* 이름을 바꾸면 안 되는 까닭. 바꿔도 되면 ''. 기록을 이름으로 맞추기 때문에, 찾는 중이거나 들고 나간 물건은 두고
   지난 기록에 남은 다른 이름은 가져다 쓰지 않는다(두 물건의 기록이 섞인다) */
export function renameBlock(x, n = x.n) {
  if (lostNow().some(l => l.item.n === x.n)) return '찾는 중인 물건은 이름을 바꿀 수 없어요. 찾은 뒤에 바꿔 주세요.';
  if (['away', 'back'].includes(st.trip?.ph) && taken(st.trip).some(i => i.id === x.id || i.n === x.n)) return '들고 나간 물건은 돌아와서 확인을 마친 뒤에 이름을 바꿀 수 있어요.';
  if (n === x.n) return '';
  if (st.things.some(t => t.n === n)) return `${josa(n, '은', '는')} 이미 있어요. 다른 이름을 써 주세요.`;
  const past = [...st.trips, ...(st.trip && st.trip.ph !== 'out' ? [st.trip] : [])];
  return st.finds.some(f => f.t === n) || past.some(t => t.items.some(i => i.got && i.n === n)) ? `${josa(n, '은', '는')} 지난 기록에 있는 이름이에요. 다른 이름을 써 주세요.` : '';
}
/* 이름 고치기. 지난 외출과 찾은 기록의 이름도 같이 바꾼다. 그림 종류가 바뀌면 k를 넘긴다 */
export function rename(x, n, k) {
  const old = x.n, to = o => { o.n = n; if (k) o.k = k; };
  for (const t of [...st.trips, ...(st.trip ? [st.trip] : [])]) for (const i of t.items) if (i.id === x.id || i.n === old) to(i);
  for (const f of st.finds) if (f.t === old) { f.t = n; if (k) f.k = k; }
  to(x);
}
/* 그 장소에서 찾은 적: 같은 물건과 다른 물건을 나눠 센다 */
export function foundAt(place, n) {
  let same = 0, other = 0;
  for (const t of records()) for (const i of t.items) if (i.found?.n === place) i.n === n ? same++ : other++;
  for (const f of st.finds) if (f.n === place) f.t === n ? same++ : other++;
  return { same, other };
}

/* 나가기 전 진열장: 오늘 날씨에 맞는 물건과 오늘만 더한 물건. 이미 누른 것은 그대로 둔다 */
export function sync(need, why) {
  const t = st.trip; if (!t) return;
  const lost = new Set(lostNow().map(l => l.item.n));
  /* 밖에 있거나 확인 중일 때는 진열장을 다시 만들지 않는다. 그사이 다른 화면에서 찾은 물건의 '찾는 중' 표시만 뗀다 */
  if (t.ph !== 'out') { for (const i of t.items) if (i.miss && !lost.has(i.n)) delete i.miss; return; }
  const old = new Map(t.items.map(i => [i.id, i]));
  t.items = st.things.filter(x => need(x) || t.own.includes(x.id) || old.get(x.id)?.got || lost.has(x.n))
    .map(x => ({ id: x.id, n: x.n, k: x.k, y: need(x) ? why(x) : '오늘만', got: !lost.has(x.n) && !!old.get(x.id)?.got, ...(lost.has(x.n) ? { miss: 1 } : {}) }));
}
export function fresh() {
  if (st.trip?.ph === 'done') st.trips.push(st.trip);
  st.trip = { id: Date.now(), date: dayKey(), ph: 'out', items: [], own: [], plan: lastPlan(dayKey()), trail: [], tout: 0, tback: 0 };
}
/* 오늘 가는 곳: 평일은 지난 평일, 주말은 지난 주말에 간 곳을 이어받는다. 처음에는 지하철 */
const rest = d => [0, 6].includes(weekday(d));
export const lastPlan = d => [...(records().filter(t => t.plan && rest(t.date) === rest(d)).at(-1)?.plan || ['subway'])];
export function go(p) { const t = st.trip, on = !t.plan.includes(p); t.plan = on ? [...t.plan, p] : t.plan.filter(x => x !== p); return on; }
/* 날이 바뀌면 새로 시작한다. 밖에 있거나 확인 중이면 그대로 둔다 */
export function roll() {
  const t = st.trip; if (t) t.plan ??= lastPlan(t.date);
  if (t && (t.date === dayKey() || t.ph === 'away' || t.ph === 'back')) return false;
  fresh(); return true;
}

/* 나갈 수 있는 물건(잃어버려서 없는 것은 뺀다) */
export const ready = t => t.items.filter(i => !i.miss);
export function leave(t, all) {
  t.was = taken(t).map(i => i.id);
  if (all) for (const i of ready(t)) i.got = true;
  for (const i of t.items) { delete i.home; delete i.seen; delete i.found; }
  t.ph = 'away'; t.date = dayKey(); t.tout = Date.now(); t.trail = [];
}
export function unleave(t) { for (const i of t.items) i.got = t.was.includes(i.id); t.ph = 'out'; t.trail = []; }
export function seenAll(t) { t.seen = Date.now(); for (const i of taken(t)) i.seen = t.seen; }
export function arrive(t) { t.ph = 'back'; t.tback = Date.now(); for (const i of t.items) delete i.home; }
export function unarrive(t) { t.ph = 'away'; t.tback = 0; for (const i of t.items) delete i.home; }
export function finish(t, all) { t.kept = taken(t).filter(i => i.home).map(i => i.id); if (all) for (const i of taken(t)) i.home = true; t.ph = 'done'; }
/* 누르기 전으로. 하나씩 확인해 둔 것은 남긴다. 다 확인해서 저절로 끝났으면 처음부터 */
export function unfinish(t) { const k = t.kept || [], all = k.length === taken(t).length; t.ph = 'back'; for (const i of t.items) { delete i.home; delete i.found; if (!all && k.includes(i.id)) i.home = true; } }

/* 위치 기록 지우기: 지나온 길, 저장한 장소, 기록에 남은 곳의 좌표까지. 곳 이름은 기록으로 남긴다 */
export function forgetPlaces() {
  const blind = o => { if (o) { delete o.la; delete o.ln; } };
  for (const t of [...st.trips, ...(st.trip ? [st.trip] : [])]) { t.trail = []; for (const s of t.stops || []) blind(s); for (const i of t.items) blind(i.found); }
  for (const f of st.finds) blind(f);
  st.places = [];
}

/* 찾음: 그 외출의 그 물건 하나만 */
export function found(trip, item, place) {
  const at = place ? { n: place.n, la: place.la, ln: place.ln, t: Date.now() } : { n: '', t: Date.now() };
  if (trip) { const i = trip.items.find(x => x.n === item.n && isLost(x)); if (i) i.found = at; }
  else st.finds.push({ d: dayKey(), t: item.n, k: item.k, n: at.n, la: at.la, ln: at.ln });
  if (place && place.la != null && !place.way && !place.ride && !st.places.some(p => p.n === place.n)) st.places.push({ n: place.n, la: place.la, ln: place.ln });
}
