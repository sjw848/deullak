/* 지나온 길. 나가 있는 동안, 앱이 화면에 떠 있을 때만 정한 간격마다 한 점을 찍는다.
   점: [시각, 위도, 경도, 오차m]. 이 폰에만 둔다. */
import { st, save } from './store.js';
import { moved } from './weather.js';

let timer = null, busy = false, lock = null, onChange = () => {};
export const gps = { err: '' };                                  // '', no(막힘), wait(못 찾음)
export const watch = f => onChange = f;

export function track() {
  clearInterval(timer); timer = null; gps.err = '';
  if (st.trk.on && st.trip?.ph === 'away') { timer = setInterval(point, 10000); point(); }
  awake(); onChange();
}
export function point(force) {
  const t = st.trip, l = t.trail.at(-1);
  if (busy || document.hidden || force !== true && l && Date.now() - l[0] < st.trk.gap * 6e4 - 3000) return;
  if (!navigator.geolocation) { gps.err = 'no'; return onChange(); }
  busy = true;
  navigator.geolocation.getCurrentPosition(p => {
    busy = false; gps.err = ''; if (t !== st.trip) return;
    t.trail.push([Date.now(), +p.coords.latitude.toFixed(5), +p.coords.longitude.toFixed(5), Math.round(p.coords.accuracy)]); save(); onChange(); moved(p.coords.latitude, p.coords.longitude);
  }, e => { busy = false; gps.err = e.code === 1 ? 'no' : 'wait'; onChange(); }, { enableHighAccuracy: true, timeout: 20000, maximumAge: 0 });
}
/* 기록하는 동안 화면이 꺼지지 않게 한다 */
async function awake() {
  try {
    if (timer && st.trk.awake && !document.hidden) { if (!lock || lock.released) lock = await navigator.wakeLock?.request('screen'); }
    else { await lock?.release(); lock = null; }
  } catch { /* 배터리 절약 등으로 거절되면 그냥 둔다 */ }
}
document.addEventListener('visibilitychange', () => { if (!document.hidden && timer) { point(); awake(); } });
