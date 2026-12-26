/* 앱 안에서 찾아가기. 길 자료(OpenFreeMap)를 받아 폰 안에서 A*로 걷는 길을 찾는다(map/road.js).
   내 위치는 보내지 않지만, 어느 구역의 지도를 받는지는 그 서버가 알 수 있다. */
import { far, farSay, TRIAL } from './store.js';

/* 저장해 둔 예시 지도의 테두리(남서, 북동) */
export const BOX = [[37.54001, 126.907521], [37.579132, 126.953869]];
export const inBox = ([a, b]) => a > BOX[0][0] && a < BOX[1][0] && b > BOX[0][1] && b < BOX[1][1];

let js; const road = () => js ??= new Promise((ok, no) => { const e = document.createElement('script'); e.src = 'map/road.js'; e.onload = () => ok(self.Road); e.onerror = () => { js = null; e.remove(); no(Error('road')); }; document.head.append(e); });
const TURN = { 왼쪽: '왼쪽으로', 오른쪽: '오른쪽으로', '뒤로 돌아': '뒤로 돌아', 곧장: '곧장' };
const DIR = ['북쪽', '북동쪽', '동쪽', '남동쪽', '남쪽', '남서쪽', '서쪽', '북서쪽'];
export const mins = d => Math.max(1, Math.ceil(d / 67));
export const stepSay = t => `${TURN[t.turn]}${t.stairs ? ' 계단' : ''}${t.name ? ` (${t.name})` : ''}`;

export let nav = null;                                    // {n, la, ln, here, fixed, pick, r, no, busy}
let onChange = () => {}, watch = null;
export const listen = f => onChange = f;

export function stop() { if (watch != null) navigator.geolocation.clearWatch(watch); watch = null; nav = null; }
/* from을 주면 그 자리에서 출발한다(예시). 없으면 내 위치를 따라간다 */
export function go(to, from) {
  stop(); const me = nav = { n: to.n, la: to.la, ln: to.ln, here: null };
  if (from) return startAt(from, '예시 출발점');
  const hand = x => { if (nav === me) { me.pick = x; onChange('pick'); } };
  if (!navigator.geolocation) return hand('이 화면에서는 위치를 쓸 수 없어요.');
  me.busy = '내 위치를 찾는 중이에요.'; onChange();
  watch = navigator.geolocation.watchPosition(p => {
    if (nav !== me || me.fixed || me.pick) return;
    const first = !me.here; me.here = [p.coords.latitude, p.coords.longitude];
    if (first) return solve();
    const o = on(); if (o && o.d > Math.max(45, p.coords.accuracy || 0) && Date.now() - me.at > 9000) solve(); else onChange('move');
  }, e => { if (nav === me && !me.here && !me.fixed) { me.busy = ''; hand(e.code === 1 ? '위치 사용이 막혀 있어요.' : '내 위치를 찾지 못했어요.'); } }, { enableHighAccuracy: true, maximumAge: 3000, timeout: 15000 });
}
/* 위치를 기다리지 않고 출발할 곳을 직접 고른다 */
export function byHand() { if (nav && !nav.here) { nav.busy = ''; nav.pick = '지도에서 출발할 곳을 고르면 거기서부터 길을 찾아요.'; onChange('pick'); } }
export function startAt(p, name = '출발') { nav.here = p; nav.fixed = name; nav.pick = ''; return solve(); }

async function solve() {
  const me = nav, from = me.here, to = [me.la, me.ln]; if (me.solving) return;
  me.solving = true; me.busy = '걷는 길을 찾는 중이에요.'; me.at = Date.now(); onChange();
  let r = null, no = '';
  if (far(from, to) > 6000) no = '걸어가기에는 멀어요.';
  else try {
    const R = await road(), pic = () => inBox(from) && inBox(to) ? R.picture('map/example.jpg', BOX, from, to) : null;
    try { r = TRIAL ? await pic() : await R.find(from, to); } catch (e) { console.warn(e); r = await pic(); if (!r) no = '길 자료를 받지 못했어요.'; }
    if (!r && !no) no = '이어진 길을 찾지 못했어요.';
  } catch (e) { console.warn(e); no = '길 자료를 받지 못했어요.'; }
  if (nav !== me) return;
  me.solving = false; me.busy = ''; const first = !me.r && !me.no; me.no = no; if (r) { let was = r.steps[0]?.name; for (const t of r.steps.slice(1)) { if (t.name && t.name === was) t.name = ''; else was = t.name || was; } me.r = r; me.from = from; }     // 걷던 길 이름은 다시 말하지 않는다
  onChange(first ? 'first' : '');
}
/* 길 위에서 지금 어디쯤인지: 길에서 벗어난 거리 d, 온 거리 s */
export function on() {
  const r = nav?.r; if (!r) return null; if (nav.fixed) return { d: 0, s: 0 };
  const h = nav.here, c = Math.cos(h[0] * Math.PI / 180) * 111320; let o = { d: Infinity, s: 0 };
  for (let i = 1; i < r.line.length; i++) {
    const ax = (r.line[i - 1][1] - h[1]) * c, ay = (r.line[i - 1][0] - h[0]) * 111320, dx = (r.line[i][1] - h[1]) * c - ax, dy = (r.line[i][0] - h[0]) * 111320 - ay, l = dx * dx + dy * dy, t = l ? Math.max(0, Math.min(1, -(ax * dx + ay * dy) / l)) : 0, d = Math.hypot(ax + dx * t, ay + dy * t);
    if (d < o.d) o = { d, s: r.along[i - 1] + (r.along[i] - r.along[i - 1]) * t };
  }
  return o;
}
export const next = () => { const p = on(); return p && nav.r.steps.find(t => t.turn && t.at > Math.max(15, p.s + 4)); };
/* 지금 할 일 한 줄 */
export function say() {
  if (nav.pick) return '지도에서 출발할 곳을 눌러 십자를 맞추세요.';
  if (nav.busy && !nav.r) return nav.busy;
  const gap = far(nav.here, [nav.la, nav.ln]);
  if (gap < 30 && !nav.fixed) return '거의 다 왔어요. 주변을 살펴보세요.';
  if (nav.r) { const p = on(), t = next(); return t ? `${farSay(t.at - p.s)} 앞에서 ${stepSay(t)}` : `이 길로 ${farSay(nav.r.len - p.s)} 쭉 가세요.`; }
  const k = Math.PI / 180, b = Math.atan2((nav.ln - nav.here[1]) * Math.cos(nav.here[0] * k), nav.la - nav.here[0]) / k;
  return `${DIR[(Math.round(b / 45) + 8) % 8]}으로 직선 ${farSay(gap)}`;
}
