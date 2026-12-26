/* 내 자료를 파일 하나로 옮기기. 화면과 상관없다(scripts/test.mjs로 시험한다).
   가져오는 파일은 남이 준 것일 수 있어 믿지 않는다: 아는 이름의 값만 모양을 확인해서 새로 담는다.
   이름, 특징 같은 글은 그대로 두고 화면에 넣는 곳에서 esc()로 바꾼다.
   저장하는 값이 늘면 여기에도 적어야 파일에 담긴다. */
import { ART } from './art.js';
import { PLACE } from './use.js';
import { tag as contact } from './make.js';
import { settle } from './repair.js';

export const LIMIT = 10 * 1024 * 1024;                            // 파일 크기. 폰 저장 자리(약 5백만 자)를 다 채워도 이 안이다
export const KEPT = ['v', 'things', 'next', 'pics', 'home', 'remind', 'tag', 'city', 'skip', 'trk', 'places', 'trip', 'trips', 'finds'];
export const LEFT = ['wx', 'man'];                                 // 일부러 뺀 것: 날씨 예보, 오늘 하루만 손으로 바꾼 날씨

const OTHER = '들락날락에서 저장한 파일이 아니에요.', MANY = '물건이나 기록이 너무 많아서 파일로 옮길 수 없어요(물건은 200개까지).';
/* 현실에서 나올 수 있는 크기. 사진은 긴 쪽 260px(photo.js)이라 압축이 안 되어도 약 36만 자다 */
const THINGS = 200, PIC_SIZE = 400_000, BIG = 1e8;
const HM = /^([01]\d|2[0-3]):[0-5]\d$/, DAY = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;
/* 사진은 이 폰에서 그린 그림 글자만. 주소(http, javascript)와 SVG는 받지 않는다 */
const PIC = /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/;

const isObj = x => !!x && typeof x === 'object' && !Array.isArray(x);
const text = (x, max) => typeof x === 'string' ? x.slice(0, max) : undefined;
const name = x => typeof x === 'string' && x.trim() ? x.slice(0, 20) : undefined;
const num = (x, lo, hi) => typeof x === 'number' && x >= lo && x <= hi ? x : undefined;
const id = x => Number.isSafeInteger(x) && x > 0 ? x : undefined;
const time = x => num(x, 0, 8e15);
const match = (x, re) => typeof x === 'string' && re.test(x) ? x : undefined;
const one = (x, list) => list.includes(x) ? x : undefined;
const flag = x => x === 0 || x === 1 ? x : undefined;
const only = (x, f) => Array.isArray(x) ? [...new Set(x.filter(f))] : undefined;
/* 값이 없는 칸은 만들지 않는다 */
const put = o => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined));
/* 자리: 위도와 경도가 둘 다 맞을 때만 */
const spot = o => num(o.la, -90, 90) !== undefined && num(o.ln, -180, 180) !== undefined ? { la: o.la, ln: o.ln } : {};

function clean(d, now) {
  let dropped = 0;
  /* 목록: 너무 길면 파일을 통째로 거절하고, 모양이 틀린 것은 빼고 센다 */
  const list = (x, max, f) => {
    if (!Array.isArray(x)) return [];
    if (x.length > max) throw Error(MANY);
    return x.flatMap(v => { const o = f(v); if (o !== undefined) return [o]; dropped++; return []; });
  };
  let pics = {}; const all = isObj(d.pics) ? Object.entries(d.pics) : [];
  if (all.length > 500) throw Error(MANY);
  for (const [key, p] of all) {
    const ok = /^p[1-9]\d{0,14}$/.test(key) && isObj(p) && typeof p.src === 'string' && p.src.length <= PIC_SIZE && PIC.test(p.src) && num(p.w, 1, 4096) && num(p.h, 1, 4096)
      && Array.isArray(p.pts) && p.pts.length <= 100 && p.pts.every(c => Array.isArray(c) && c.length <= 4000 && c.every(v => num(v, -1, 2) !== undefined));
    if (ok) pics[key] = { src: p.src, w: p.w, h: p.h, hang: p.hang ? 1 : 0, pts: p.pts.map(c => [...c]) }; else dropped++;
  }
  const icon = k => typeof k === 'string' && (Object.hasOwn(ART, k) || Object.hasOwn(pics, k)) ? k : 'tag';

  const ids = new Set();
  const thing = x => {
    if (!isObj(x) || !id(x.id) || ids.has(x.id) || !name(x.n)) return;
    ids.add(x.id);
    return put({ id: x.id, n: name(x.n), k: icon(x.k), w: one(x.w, ['always', 'rain', 'cold', 'dry', 'sun', 'late']) || 'always', memo: text(x.memo, 40) });
  };
  const place = q => { if (!isObj(q) || !name(q.n)) return; const at = spot(q); return 'la' in at ? { n: name(q.n), ...at } : undefined; };
  const stop = q => isObj(q) && name(q.n) ? put({ n: name(q.n), stay: flag(q.stay), ride: flag(q.ride), ...spot(q) }) : undefined;
  const found = f => isObj(f) && typeof f.n === 'string' ? put({ n: f.n.slice(0, 20), ...spot(f), t: time(f.t) }) : undefined;
  const item = i => isObj(i) && id(i.id) && name(i.n) ? put({ id: i.id, n: name(i.n), k: icon(i.k), y: text(i.y, 20), got: i.got === true, miss: flag(i.miss), home: typeof i.home === 'boolean' ? i.home : undefined, seen: time(i.seen), found: found(i.found) }) : undefined;
  const point = p => Array.isArray(p) && time(p[0]) !== undefined && num(p[1], -90, 90) !== undefined && num(p[2], -180, 180) !== undefined ? [p[0], p[1], p[2], num(p[3], 0, 1e8) ?? 0] : undefined;
  const trip = (t, done) => {
    if (!isObj(t) || !match(t.date, DAY) || !Array.isArray(t.items)) return;
    const seen = new Set(), once = i => { const o = item(i); if (o && !seen.has(o.id)) { seen.add(o.id); return o; } };
    const ph = done ? 'done' : one(t.ph, ['out', 'away', 'back', 'done']); if (!ph) return;
    const tout = time(t.tout) ?? 0;
    return put({
      id: time(t.id), date: t.date, ph, items: list(t.items, THINGS, once), own: only(t.own, id) || [], plan: only(t.plan, p => typeof p === 'string' && Object.hasOwn(PLACE, p)),
      trail: tout < now - 30 * 864e5 ? [] : list(t.trail, 10000, point),           // 위치 기록은 30일까지(store.js와 같다)
      tout, tback: time(t.tback) ?? 0, seen: time(t.seen), was: only(t.was, id) || (ph === 'out' ? undefined : []), kept: only(t.kept, id),
      asked: only(t.asked, w => match(w, /^[a-z]{1,20}$/)), stops: Array.isArray(t.stops) ? list(t.stops, 200, stop) : undefined
    });
  };

  const things = list(d.things, THINGS, thing), trips = list(d.trips, 10000, t => trip(t, true));
  const cur = d.trip == null ? null : trip(d.trip) || (dropped++, null);
  const finds = list(d.finds, 5000, f => isObj(f) && match(f.d, DAY) && name(f.t) ? put({ d: f.d, t: name(f.t), k: icon(f.k), n: text(f.n, 20) ?? '', ...spot(f) }) : undefined);
  if (cur) {
    /* 잃은 기록이 없는데 ‘찾는 중’인 칸은 누르면 멈춘다. 끝나기 전에는 찾음이, 나가기 전에는 집에 온 표시가 없다 */
    const lost = new Set([...trips, ...(cur.ph === 'done' ? [cur] : [])].flatMap(t => t.items.filter(i => i.got && !i.home && !i.found && !i.miss).map(i => i.n)));
    for (const i of cur.items) if (i.miss) { if (lost.has(i.n)) i.got = false; else delete i.miss; }
    settle(cur);
    for (const i of cur.items) { if (cur.ph === 'out' || cur.ph === 'away') delete i.home; if (cur.ph !== 'done') delete i.found; }
  }
  /* 앱은 번호를 1부터 하나씩 매긴다. 터무니없이 큰 번호가 있으면 처음부터 다시 매긴다 */
  const every = [...trips, ...(cur ? [cur] : [])], carried = [...things, ...every.flatMap(t => t.items)];
  const numbers = () => [...carried.map(x => x.id), ...every.flatMap(t => [...t.own, ...(t.was || []), ...(t.kept || [])]), ...Object.keys(pics).map(k => +k.slice(1))];
  if (numbers().some(v => v >= BIG)) {
    const map = new Map(), re = v => map.get(v) ?? map.set(v, map.size + 1).get(v), pkey = k => 'p' + re(+k.slice(1));
    for (const x of [...carried, ...finds]) { if (x.id) x.id = re(x.id); if (Object.hasOwn(pics, x.k)) x.k = pkey(x.k); }
    for (const t of every) for (const key of ['own', 'was', 'kept']) if (t[key]) t[key] = t[key].map(re);
    pics = Object.fromEntries(Object.entries(pics).map(([k, p]) => [pkey(k), p]));
  }
  const next = numbers().reduce((a, v) => Math.max(a, v + 1), d.next < BIG && id(d.next) || 1);
  const c = d.city, city = isObj(c) && name(c.n) && 'la' in spot(c) ? put({ n: name(c.n), ...spot(c), by: one(c.by, ['first', 'gps', 'pick']) }) : undefined;
  /* 지나온 길 기록을 켤지(trk.on)는 폰마다 허락하는 것이라 담지 않는다 */
  const trk = isObj(d.trk) ? { gap: one(d.trk.gap, [1, 5, 10, 30]) || 5, awake: d.trk.awake !== false } : undefined;
  const data = put({
    v: 1, things, next, pics, home: match(d.home, HM), remind: match(d.remind, HM), tag: typeof d.tag === 'string' && contact(d.tag) ? d.tag.trim() : undefined,
    city, skip: only(d.skip, w => match(w, /^[a-z]{1,30}$/)) || [], trk, places: list(d.places, 2000, place), trip: cur, trips, finds
  });
  return { data, dropped };
}

export const pack = (st, now = Date.now()) => JSON.stringify({ app: 'deullak', v: 1, at: now, data: clean(st, now).data });
/* 파일 글을 읽는다: {data, dropped, at}. 읽을 수 없으면 화면에 그대로 보일 말을 담아 던진다 */
export function unpack(s, now = Date.now()) {
  if (s.length > LIMIT) throw Error('파일이 너무 커요. 들락날락에서 저장한 파일을 골라 주세요.');
  let f; try { f = JSON.parse(s); } catch { throw Error(OTHER); }
  if (f?.app !== 'deullak') throw Error(OTHER);
  if (f.v > 1) throw Error('새 버전의 앱에서 저장한 파일이에요. 앱을 닫았다가 다시 연 뒤 해 보세요.');
  if (f.v !== 1 || !Array.isArray(f.data?.things)) throw Error(OTHER);
  return { ...clean(f.data, now), at: time(f.at) };
}
/* 화면에서 알려 줄 것: 몇 개가 들었는지, 어떤 위치 정보가 들었는지 */
export function summary(d) {
  const trips = [...d.trips, ...(d.trip ? [d.trip] : [])];
  const at = [...d.places, ...d.finds, ...trips.flatMap(t => [...t.items.map(i => i.found || {}), ...(t.stops || [])])];
  return {
    things: d.things.length, pics: Object.keys(d.pics).length, trips: trips.filter(t => t.ph === 'done').length, tag: !!d.tag,
    where: [trips.some(t => t.trail.length) && '지나온 길', at.some(q => q.la != null) && '물건을 찾거나 들른 곳의 자리', d.city && d.city.by !== 'first' && '날씨 지역'].filter(Boolean)
  };
}
