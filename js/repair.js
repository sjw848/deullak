/* 저장해 둔 자료를 읽을 때 모양을 본다. 화면이 멈추게 하는 틀린 값만 기본값으로 바꾸고,
   멀쩡한 값과 모르는 이름의 값은 그대로 둔다(예전 버전 자료 포함). 정상 자료는 하나도 바뀌지 않아야 한다.
   파일에서 가져올 때의 검사(backup.js)와 달리 너그럽다: 이 폰이 스스로 저장한 자료라서. */
import { PLACE } from './use.js';

const isObj = x => !!x && typeof x === 'object' && !Array.isArray(x);
const str = x => typeof x === 'string';
const fin = x => Number.isFinite(x);
const list = (x, ok) => Array.isArray(x) ? x.filter(ok) : [];
const spot = q => fin(q.la) && fin(q.ln);

/* 앱이 스스로 만들 수 없는 외출 상태: 밖이나 확인 중인데 챙긴 것이 없거나, 확인 중인데 남은 것이 없다(오늘 화면이 멈춘다) */
export function settle(t) {
  const got = t.items.filter(i => i.got);
  if ((t.ph === 'away' || t.ph === 'back') && !got.length) t.ph = 'out';
  else if (t.ph === 'back' && got.every(i => i.home || i.found)) t.ph = 'done';
}

export function repair(d, base, dayKey) {
  if (!isObj(d)) return {};
  /* 칸이 있는데 모양이 틀리면 기본값. 칸이 없으면 그대로 두고 부르는 쪽이 채운다 */
  const fix = (k, ok, make = () => base[k]) => { if (k in d && !ok(d[k])) d[k] = make(); };
  fix('things', Array.isArray); fix('pics', isObj); fix('home', x => str(x) && /^\d{1,2}:\d\d/.test(x));
  fix('city', c => isObj(c) && str(c.n) && spot(c)); fix('trk', isObj, () => ({ ...base.trk })); fix('skip', Array.isArray);
  fix('wx', w => w === null || isObj(w) && Array.isArray(w.h) && w.h.length > 0 && w.h.every(Array.isArray), () => null);
  fix('man', m => m === null || isObj(m), () => null); fix('remind', str, () => undefined); fix('tag', str, () => undefined);
  if (d.trk && !(fin(d.trk.gap) && d.trk.gap > 0)) d.trk.gap = base.trk.gap;
  if ('places' in d) d.places = list(d.places, q => isObj(q) && str(q.n) && spot(q));
  if ('finds' in d) d.finds = list(d.finds, f => isObj(f) && str(f.t)).map(f => (str(f.d) || (f.d = dayKey()), f));
  for (const [k, p] of Object.entries(d.pics || {})) if (!(isObj(p) && str(p.src) && p.w > 0 && p.h > 0 && Array.isArray(p.pts) && p.pts.every(Array.isArray))) delete d.pics[k];

  /* 번호가 없는 물건에는 새 번호를 주고, 다음 번호는 쓰인 번호보다 커야 한다 */
  const items = t => isObj(t) && Array.isArray(t.items) ? t.items.filter(isObj) : [];
  const all = [...(d.things || []).filter(isObj), ...[...(Array.isArray(d.trips) ? d.trips : []), d.trip].flatMap(items)];
  const photos = Object.keys(d.pics || {}).map(k => ({ id: +k.slice(1) }));                  // 사진 번호(p7)도 같은 번호를 쓴다
  let top = [...all, ...photos].reduce((a, x) => fin(x.id) ? Math.max(a, x.id) : a, 0);
  const thing = x => { if (!isObj(x) || !str(x.n)) return false; if (!fin(x.id)) x.id = ++top; if (!str(x.k)) x.k = 'tag'; return true; };
  if ('things' in d) d.things = d.things.filter(x => thing(x) && (str(x.w) || (x.w = 'always')));

  const trip = (t, past) => {
    if (!isObj(t)) return null;
    t.items = list(t.items, thing);
    for (const i of t.items) { if (i.y && !str(i.y)) i.y = ''; if (i.found && !isObj(i.found)) delete i.found; }
    if (!str(t.date) || !/^\d{4}-\d\d-\d\d$/.test(t.date)) t.date = dayKey(fin(t.tout) && t.tout || undefined);
    if (!['out', 'away', 'back', 'done'].includes(t.ph)) t.ph = past ? 'done' : 'out';
    t.trail = list(t.trail, p => Array.isArray(p) && fin(p[0]) && fin(p[1]) && fin(p[2]));
    t.own = list(t.own, fin);
    if ('plan' in t) { if (Array.isArray(t.plan)) t.plan = t.plan.filter(p => Object.hasOwn(PLACE, p)); else delete t.plan; }
    for (const k of ['was', 'kept', 'asked']) if (k in t && !Array.isArray(t[k])) delete t[k];
    if (t.ph !== 'out') t.was ??= t.items.filter(i => i.got).map(i => i.id);
    if ('stops' in t) { if (Array.isArray(t.stops)) { t.stops = t.stops.filter(q => isObj(q) && str(q.n)); for (const q of t.stops) if (('la' in q || 'ln' in q) && !spot(q)) { delete q.la; delete q.ln; } } else delete t.stops; }
    if (!past) settle(t);
    return t;
  };
  if ('trips' in d) d.trips = list(d.trips, isObj).map(t => trip(t, true));
  if ('trip' in d && d.trip !== null) d.trip = trip(d.trip, false);
  if (!fin(d.next) || d.next <= top) d.next = Math.max(base.next, Math.floor(top) + 1);
  return d;
}
