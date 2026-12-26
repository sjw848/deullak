/* 실시간 날씨(Open-Meteo, 키 없음). 지금부터 돌아올 시각까지의 예보만 본다.
   비나 눈: 확률 50% 이상, 시간당 0.2mm 이상, 또는 지금 내림 / 추위: 체감 5도 이하 / 건조: 습도 40% 이하 / 햇볕: 자외선 지수 3 이상 */
import { st, save, dayKey, hourSay, TRIAL } from './store.js';
import * as R from './region.js';

export const LIMIT = { rain: 50, mm: .2, cold: 5, dry: 40, sun: 3 };
export const net = { state: 'wait', tries: 0 };                 // wait 받는 중, ok, fail
let onChange = () => {};

/* 시간 칸 하나: [시, 비 확률, 비 mm, 눈 cm, 체감, 자외선] */
const sample = () => { const h = new Date().getHours(); return { ex: 1, t: Date.now(), T: -1, H: 62, A: -5, k: 73, day: 1, mm: .8, wd: 8, h: Array.from({ length: 18 }, (_, i) => [(h + i) % 24, 80, .8, 1, -5, 1]) }; };
const url = c => `https://api.open-meteo.com/v1/forecast?latitude=${c.la}&longitude=${c.ln}&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,is_day,precipitation,wind_speed_10m&hourly=precipitation_probability,precipitation,snowfall,apparent_temperature,uv_index&forecast_days=2&timezone=auto`;
const at = c => `${c.la},${c.ln}`;                                // 어느 자리의 예보인지
async function ask(c) {
  const r = await fetch(url(c), { signal: AbortSignal.timeout(9000) }); if (!r.ok) throw Error(r.status);
  const { current: n, hourly: q } = await r.json(), i = Math.max(0, q.time.indexOf(n.time.slice(0, 13) + ':00')), one = v => Math.round((v ?? 0) * 10) / 10;
  return { t: Date.now(), c: at(c), T: Math.round(n.temperature_2m), H: Math.round(n.relative_humidity_2m), A: n.apparent_temperature, k: n.weather_code, day: n.is_day, mm: n.precipitation, wd: n.wind_speed_10m,
    h: q.time.slice(i, i + 18).map((t, k) => [+t.slice(11, 13), q.precipitation_probability[i + k] ?? 0, q.precipitation[i + k] ?? 0, q.snowfall[i + k] ?? 0, one(q.apparent_temperature[i + k]), one(q.uv_index[i + k])]) };
}
const wait = ms => new Promise(r => setTimeout(r, ms));
let run = 0;
/* 못 받으면 두 번까지 저절로 다시 받는다 */
export async function refresh(force) {
  const c = st.city, w = st.wx;
  if (TRIAL) { st.wx = sample(); net.state = 'ok'; return onChange(); }
  if (!force && (net.busy || w && !w.ex && w.c === at(c) && Date.now() - w.t < 18e5)) { if (w && !net.busy) net.state = 'ok'; return; }
  const me = ++run; net.busy = true; net.state = 'wait'; onChange();
  for (net.tries = 0; net.tries < 3; net.tries++) {
    if (net.tries) await wait([0, 1500, 4000][net.tries]);
    if (me !== run) return;
    try { const d = await ask(c); if (me !== run) return; st.wx = d; net.state = 'ok'; net.busy = false; save(); return onChange(); } catch (e) { console.warn('날씨', e); }
  }
  if (me !== run) return;
  net.busy = false; net.state = 'fail';
  if (st.wx && (st.wx.c !== at(c) || Date.now() - st.wx.t > 6 * 36e5)) st.wx = null;     // 여섯 시간이 넘은 예보는 쓰지 않는다
  onChange();
}
export function start(f) {
  onChange = f; st.city.by ??= st.city.n === '서울' ? 'first' : st.city.n === '내 위치' ? 'gps' : 'pick';
  if (st.city.by === 'first') Object.assign(st.city, { la: 37.57, ln: 126.98 });
  if (st.wx && !TRIAL && st.wx.c !== at(st.city)) st.wx = null;     // 다른 지역의 예보를 이 지역 것처럼 보이지 않는다
  const go = () => { if (!document.hidden) { refresh(); quiet(); } };
  go(); setInterval(go, 3e5); document.addEventListener('visibilitychange', go);
}

const until = w => { const n = (+st.home.slice(0, 2) - w.h[0][0] + 24) % 24; return w.h.slice(0, (n > 0 && n <= 17 ? n : 5) + 1); };
const manual = () => st.man?.d === dayKey() ? st.man : {};
/* 지금 켜진 날씨 탭. 손으로 바꾼 것은 오늘 하루만 간다 */
export function cond() {
  const w = st.wx, m = manual(), o = { late: true, rain: false, cold: false, dry: false, sun: false, snow: false, when: null, auto: {} };
  if (w) {
    const l = until(w), wet = w.k >= 51 ? l[0] : l.find(x => x[1] >= LIMIT.rain || x[2] >= LIMIT.mm);
    o.ap = Math.round(Math.min(...l.map(x => x[4]))); o.p = Math.max(...l.map(x => x[1])); o.u = Math.max(...l.map(x => x[5])); o.now = w.k >= 51;
    o.when = wet ? wet[0] : null; o.snow = !!wet && (wet[3] > 0 || w.k >= 71 && w.k <= 77 || w.k === 85 || w.k === 86);
    Object.assign(o.auto, { rain: !!wet, cold: o.ap <= LIMIT.cold, dry: w.H <= LIMIT.dry, sun: o.u >= LIMIT.sun });
  }
  for (const k of ['rain', 'cold', 'dry', 'sun']) { o[k] = m[k] ?? !!o.auto[k]; if (m[k] != null) o[k + 'M'] = true; }
  return o;
}
/* 돌아오기 전에 비나 눈이 그치는 시각. 끝까지 오거나 안 오면 null */
export function dryAt() {
  if (!st.wx) return null; const l = until(st.wx), wet = l.map(x => x[1] >= LIMIT.rain || x[2] >= LIMIT.mm), z = wet.lastIndexOf(true);
  return z >= 0 && z < l.length - 1 ? l[z + 1][0] : null;
}
export function flip(k) {
  const c = cond(); if (st.man?.d !== dayKey()) st.man = { d: dayKey() };
  const v = !c[k]; if (st.wx && v === c.auto[k]) delete st.man[k]; else st.man[k] = v;
  save(); return v;
}
export const autoAll = () => { st.man = null; save(); };

export const need = t => cond()[t.w === 'always' ? 'late' : t.w];
/* 칸 이름표의 둘째 줄: 왜 챙기는지 */
export function why(t) {
  const c = cond(), w = st.wx;
  if (t.w === 'always') return '매일';
  if (t.w === 'late') return hourSay(st.home.slice(0, 2)) + ' 귀가';
  if (t.w === 'rain') return !c.auto.rain ? '비 올 때' : (c.now ? '지금' : hourSay(c.when)) + (c.snow ? ' 눈' : ' 비');
  if (t.w === 'cold') return c.auto.cold ? `체감 ${c.ap}°` : '추울 때';
  if (t.w === 'dry') return c.auto.dry ? `습도 ${w.H}%` : '건조할 때';
  return c.auto.sun ? `자외선 ${Math.round(c.u)}` : '햇볕 셀 때';
}
/* 배경: 지금 날씨. 손으로 켠 탭은 그 날씨를 보여 준다 */
export function sky(peek) {
  const w = st.wx, k = w?.k ?? -1, a = w ? w.A ?? w.T : 15;
  if (peek) return { rain: cond().snow ? 'snow' : 'rain', cold: 'cold', dry: 'dry', sun: 'hot' }[peek];
  if (!w) return 'clear';
  if (k >= 71 && k <= 77 || k === 85 || k === 86) return 'snow';
  if (k >= 51) return 'rain';
  if (a >= 28) return 'hot';
  if (w.day === 0) return 'night';
  if (a <= 0) return 'cold';
  return k >= 2 ? 'cloud' : 'clear';
}
/* ---------- 어느 지역의 날씨인가
   st.city.by: first 아직 안 고름(서울) / gps 내 위치를 따라감 / pick 직접 고름 */
const near = v => +v.toFixed(1);
export function setCity(n, la, ln, by) {
  const o = st.city, same = la === o.la && ln === o.ln; st.city = { n, la, ln, by };
  if (!same) st.wx = null; save(); same ? onChange() : refresh(true);
}
/* 위치를 알게 될 때마다 부른다. 직접 고른 지역은 바꾸지 않는다.
   날씨 서버에는 내 자리가 아니라 그 지역 시내 자리를 보낸다. 어느 지역인지 모르면(외국 등) 10km쯤으로 뭉뚱그린다 */
export async function moved(la, ln, ask) {
  if (!ask && st.city.by === 'pick') return;
  let g = null; try { await R.load(); g = R.regionAt(la, ln); } catch (e) { console.warn('지역', e); }
  g ||= { n: '내 위치', la: near(la), ln: near(ln) }; const c = st.city; if (c.by === 'gps' && g.n === c.n && g.la === c.la && g.ln === c.ln) return;
  setCity(g.n, g.la, g.ln, 'gps');
}
/* 내 위치를 따라가기. 단추를 눌렀을 때만 허용을 묻는다 */
export const follow = () => new Promise((ok, no) => navigator.geolocation ? navigator.geolocation.getCurrentPosition(p => moved(p.coords.latitude, p.coords.longitude, true).then(ok), no, { maximumAge: 6e5, timeout: 12000 }) : no());
/* 이미 위치를 허용한 사람은 앱을 열 때마다 저절로 지금 있는 지역으로 */
let last = 0;
async function quiet() {
  if (TRIAL || st.city.by === 'pick' || !navigator.geolocation || Date.now() - last < 6e5) return;
  try { const p = await navigator.permissions.query({ name: 'geolocation' }); if (p.state !== 'granted') return; } catch { if (st.city.by !== 'gps') return; }
  last = Date.now(); navigator.geolocation.getCurrentPosition(p => moved(p.coords.latitude, p.coords.longitude), () => {}, { maximumAge: 6e5, timeout: 12000 });
}
