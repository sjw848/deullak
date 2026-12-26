/* 인터넷이 없어도 앱이 열리게 한다. 늘 새것을 먼저 받고, 못 받을 때만 받아 둔 것을 쓴다.
   지하철처럼 이어진 듯한데 아무것도 안 오는 곳에서는 4초 뒤 받아 둔 화면을 열고, 그 화면의 코드도 모두 받아 둔 것으로 준다.
   브라우저에 남은 10분 캐시를 그대로 쓰지 않고 서버에 바뀌었는지 묻는다(no-cache). 올린 직후에 옛 파일이 섞이지 않게.
   느리다고 받아 둔 것을 섞어 쓰면 새 파일과 옛 파일이 섞여 화면이 깨질 수 있어서 기다린다.
   같은 주소의 파일만 다룬다. 지도 타일, 날씨, 글꼴은 건드리지 않는다.
   AI 답변 자료(data/)도 두지 않는다. 앱이 따로 받아 두고 ‘지난번 자료’라고 알리기 때문이다(js/genrank.js).
   사진 배경 지우기 모델(cut/, 19MB)은 커서 두지 않는다. 받는 동안 진행 막대가 보여야 해서다. */
const KEEP = 'deullak-1';
const SHELL = ['./', 'index.html', 'css/app.css', 'map/leaflet.css', 'map/leaflet.js', 'js/scene.js', 'manifest.webmanifest', 'icon.svg',
  ...['app', 'art', 'extra', 'genrank', 'hunt', 'log', 'main', 'make', 'map', 'photo', 'place', 'real', 'region', 'route', 'sheet', 'shelf', 'store', 'things', 'today', 'trail', 'trip', 'use', 'weather', 'vendor/qrcode'].map(n => `js/${n}.js`)];
const fresh = r => fetch(r.mode === 'navigate' ? r.url : r, { cache: 'no-cache' });
const all = () => caches.open(KEEP).then(c => c.addAll(SHELL.map(u => new Request(u, { cache: 'no-cache' }))));
self.addEventListener('install', e => e.waitUntil(all().then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('deullak-') && n !== KEEP).map(n => caches.delete(n)))).then(() => self.clients.claim())));
const SLOW = 4000, held = new Set();                             // held: 받아 둔 것으로 연 창
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url); if (r.method !== 'GET' || u.origin !== location.origin || /\/(data|cut)\//.test(u.pathname)) return;
  const page = r.mode === 'navigate', kept = () => caches.open(KEEP).then(c => c.match(r, { ignoreSearch: page }));
  const old = a => { if (page) held.add(e.resultingClientId); return a; };
  if (held.has(e.clientId)) return e.respondWith(kept().then(a => a || fresh(r)));      // 새 파일과 섞지 않는다
  let late = false;
  const net = fresh(r);
  /* 저장 자리가 없어도 화면은 뜬다. 늦게 온 화면은 그것만 담으면 옛 코드와 섞이므로 모두 한꺼번에 새로 담는다(하나라도 못 받으면 아무것도 안 바뀐다) */
  e.waitUntil(net.then(a => { if (!a.ok) return; if (late) return all(); const b = a.clone(); return caches.open(KEEP).then(c => c.put(r, b)); }).catch(() => {}));
  e.respondWith((page ? Promise.race([net, new Promise(ok => setTimeout(ok, SLOW))]) : net).then(async a => {
    if (a?.ok) return a;
    late = !a;
    const b = await kept(); if (b) return old(b);
    late = false; return a || net;
  }, async x => { const b = await kept(); if (b) return old(b); throw x; }));
});
