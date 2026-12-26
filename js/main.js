import { st, load, save, wipe, $, TRIAL } from './store.js';
import { app } from './app.js';
import { toast, hush } from './sheet.js';
import * as W from './weather.js';
import * as G from './genrank.js';
import * as T from './trip.js';
import { PLACE } from './use.js';
import * as trail from './trail.js';
import * as today from './today.js';
import * as map from './map.js';
import * as things from './things.js';
import * as log from './log.js';

/* 저장한 것이 깨져 여는 중에 멈추면(index.html 의 appGuard) 비우고 열 수 있게 한다. 비우기 전 것은 ‘-broken’ 이름으로 남겨 둔다 */
window.appGuard?.reset(() => {
  try { for (const k of Object.keys(localStorage)) if (/^deullak.*-2$/.test(k)) localStorage.setItem(k + '-broken', localStorage.getItem(k)); } catch (e) { console.warn(e); }
  wipe();
});
load();
const TABS = ['today', 'map', 'things', 'log'];
app.hunt = map.hunt;
app.show = t => {
  if (app.tab === 'map' && t !== 'map') map.leave();
  if (app.tab === t && t === 'map') map.home();                 // 지도 탭을 한 번 더 누르면 처음으로
  app.tab = t; hush();
  for (const x of TABS) $(x).hidden = x !== t;
  for (const b of document.querySelectorAll('.tab button')) b.dataset.t === t ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current');
  $('main').scrollTop = 0;
  if (t === 'today') { today.render(); self.Scene?.wake(); }
  if (t === 'map') map.show();
  if (t === 'things') things.render();
  if (t === 'log') { log.reset(); log.render(); }
};
document.querySelector('.tab').onclick = e => { const t = e.target.closest('[data-t]')?.dataset.t; if (t) app.show(t); };
for (const m of [today, map, things, log]) m.init();
trail.watch(() => app.tab === 'today' && today.render());
addEventListener('full', () => toast('저장 공간이 모자라요. 안 쓰는 물건 사진을 지워 주세요.', true));
document.addEventListener('visibilitychange', () => { if (!document.hidden && app.tab === 'today') today.render(); });

app.show('today'); trail.track(); save();
W.start(() => app.tab === 'today' && today.render());
const news = () => app.tab === 'today' ? today.render() : app.tab === 'map' && map.refresh();
G.load(news).then(news, e => { console.warn('GenRank', e); news(); });
/* 인터넷이 끊기면 무엇이 되고 안 되는지 알리고, 이어지면 못 받은 자료를 다시 받는다 */
addEventListener('offline', () => toast('인터넷이 끊겼어요. 챙기기, 확인, 기록은 그대로 돼요.', true));
addEventListener('online', () => { W.refresh(); if (G.net.state !== 'ok') G.load(news).then(news, news); });
if (!navigator.onLine) toast('인터넷이 끊겨 있어요. 챙기기, 확인, 기록은 그대로 돼요.', true);
/* #go-subway: 곳마다 있는 페이지에서 오면 그 곳을 오늘 가는 곳으로 켠다 */
const g = /^#go-(\w+)$/.exec(location.hash); if (g && PLACE[g[1]]) { history.replaceState(null, '', location.pathname); if (st.trip.ph === 'out' && !st.trip.plan.includes(g[1])) { T.go(g[1]); save(); today.render(); } }
/* #find-우산 처럼 물건 이름이 붙은 주소로 들어오면 바로 찾기를 연다 */
const f = /^#find-(\w+)$/.exec(location.hash); if (f) import('./art.js').then(({ ART }) => { const a = ART[f[1]]; if (a?.n) { history.replaceState(null, '', location.pathname); map.hunt(st.things.find(x => x.k === f[1]) || { n: f[1] === "glasses" ? "안경" : a.n, k: f[1] }); } });
window.appGuard?.ready();
/* 한 번 연 뒤에는 인터넷이 없어도 열리게 (sw.js). 시험판(claude.ai 안)에서는 쓰지 않는다. 막힌 화면에서는 읽기만 해도 오류가 나서 맨 끝에 둔다 */
try {
if (!TRIAL) navigator.serviceWorker?.register('sw.js').catch(e => console.warn('sw', e));
} catch (e) { console.warn('sw', e); }
