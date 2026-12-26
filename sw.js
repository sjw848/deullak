/* 인터넷이 없어도 앱이 열리게 한다. 늘 새것을 먼저 받고, 못 받을 때만 받아 둔 것을 쓴다.
   브라우저에 남은 10분 캐시를 그대로 쓰지 않고 서버에 바뀌었는지 묻는다(no-cache). 올린 직후에 옛 파일이 섞이지 않게.
   느리다고 받아 둔 것을 섞어 쓰면 새 파일과 옛 파일이 섞여 화면이 깨질 수 있어서 기다린다.
   같은 주소의 파일만 다룬다. 지도 타일, 날씨, 글꼴은 건드리지 않는다.
   AI 답변 자료(data/)도 두지 않는다. 앱이 따로 받아 두고 ‘지난번 자료’라고 알리기 때문이다(js/genrank.js).
   사진 배경 지우기 모델(cut/, 19MB)은 커서 두지 않는다. 받는 동안 진행 막대가 보여야 해서다. */
const KEEP = 'deullak-1';
const SHELL = ['./', 'index.html', 'css/app.css', 'map/leaflet.css', 'map/leaflet.js', 'map/road.js', 'map/example.jpg', 'js/scene.js', 'manifest.webmanifest', 'icon.svg',
  ...['app', 'art', 'backup', 'extra', 'feel', 'genrank', 'hunt', 'log', 'main', 'make', 'map', 'photo', 'place', 'real', 'region', 'repair', 'route', 'sheet', 'shelf', 'store', 'things', 'today', 'trail', 'trip', 'use', 'weather', 'vendor/qrcode'].map(n => `js/${n}.js`)];
const fresh = r => fetch(r.mode === 'navigate' ? r.url : r, { cache: 'no-cache' });
self.addEventListener('install', e => e.waitUntil(caches.open(KEEP).then(c => c.addAll(SHELL.map(u => new Request(u, { cache: 'no-cache' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('deullak-') && n !== KEEP).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url); if (r.method !== 'GET' || u.origin !== location.origin || /\/(data|cut)\//.test(u.pathname)) return;
  const moved = a => r.mode === 'navigate' && a.redirected;     // 끝에 '/' 없는 주소처럼 서버가 옮겨 준 화면
  const net = fresh(r).then(async a => { if (a.ok && !moved(a)) await caches.open(KEEP).then(c => c.put(r, a.clone())).catch(() => {}); return a; });      // 저장 자리가 없어도 화면은 뜬다
  e.waitUntil(net.catch(() => {}));
  /* 옮겨 온 응답을 화면 요청에 그대로 주면 브라우저가 열지 못한다(ERR_FAILED). 새 주소로 다시 가라고 답한다 */
  e.respondWith(net.then(async a => moved(a) ? Response.redirect(a.url) : a.ok ? a : await (await caches.open(KEEP)).match(r) || a,
    async x => await (await caches.open(KEEP)).match(r, { ignoreSearch: r.mode === 'navigate' }) || Promise.reject(x)));
});
