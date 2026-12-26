/* 물건 찾기 지도. 앱은 물건이 어디 있는지 모른다. 다닌 곳을 되짚으며 물어서 찾을 곳을 줄인다.
   mode: home 무엇을 찾나요 / pick 들른 곳 고르기(지도에 자리를 찍는 것은 원할 때만) / hunt 묻기와 찾을 곳 / nav 찾아가기 / found 찾음 */
import { st, save, $, esc, josa, timeSay, spanSay, durSay, farSay, TRIAL, mdSay, dayKey } from './store.js';
import * as T from './trip.js';
import * as H from './hunt.js';
import * as N from './route.js';
import * as G from './genrank.js';
import { PLACE, placeOf, spots, use } from './use.js';
import { moved } from './weather.js';
import { thumb, guess } from './art.js';
import { sheet, shut, toast } from './sheet.js';
import { buzz, canRead, read, stopReading, keepReading } from './feel.js';
import { app } from './app.js';
import { sources, centerSheet } from './extra.js';
import { POLICE, compare, rideOf, rideGuide, RIDE_SAY, reportText, canSend, send } from './real.js';

const REPORT = 'https://minwon24.police.go.kr/cvlcpt/cvlcptGdInfo.do?cvlcptId=MW-001';
const METRO = /지하철|전철/, QUICK = ['카페', '식당', '학교', '회사', '마트', '버스', '지하철'];
let mode = 'home', h = null, P = null, map = null, layer = null, pic = null, note = '', done = null, me = null;

/* ---------- 지도 */
const lost = () => { $('map-n').innerHTML = '지도 그림을 받지 못했어요. 들른 곳과 길은 그대로 보여요. <button data-m="tiles">다시 받기</button>'; $('map-n').hidden = false; };
let tiles = null, gone = false;
const pin = (q, html, z = 0) => L.marker([q.la, q.ln], { icon: L.divIcon({ className: '', iconSize: [0, 0], html }), zIndexOffset: z, interactive: false, keyboard: false }).addTo(layer);
const line = (p, color, weight, o) => p.length > 1 && L.polyline(p, { color, weight, lineCap: 'round', lineJoin: 'round', interactive: false, ...o }).addTo(layer);
const tag = (q, cls = '', x = esc(q.n)) => pin(q, `<div class="tag ${cls}"><b>${x}</b></div>`, cls ? 0 : 400);
const drop = (q, k, x, cls = '') => pin(q, `<div class="drop ${cls}"><i>${thumb(k)}</i>${x ? `<b>${esc(x)}</b>` : ''}</div>`, 900);

function example() {                                   // 저장해 둔 예시 지도 그림
  if (pic) return;
  pic = L.imageOverlay('map/example.jpg', N.BOX, { className: 'paper' }).addTo(map);
  map.attributionControl.addAttribution('© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap 기여자</a>');
}
function build() {
  map = L.map('map-v', { zoomControl: false, attributionControl: true, minZoom: 5, maxZoom: 19, zoomSnap: .25 }); map.attributionControl.setPrefix(false);
  map.createPane('look').style.zIndex = 350;
  if (TRIAL) { example(); map.setMinZoom(13); map.setMaxBounds(L.latLngBounds(N.BOX).pad(1)); }
  else {
    let ok = 0, bad = 0;
    tiles = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, className: 'paper', attribution: '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap 기여자</a>' })
      .on('tileload', () => { ok++; if (gone || ok === 1) $('map-n').hidden = true; gone = false; })
      .on('tileerror', () => { if (++bad < 3 || ok) return; if (h?.ex || mode === 'home' && !st.places.length && st.trip.trail.length < 2 || N.inBox([map.getCenter().lat, map.getCenter().lng])) example(); else { gone = true; lost(); } }).addTo(map);
  }
  layer = L.layerGroup().addTo(map); map.setView([37.5595, 126.931], 14);
  /* 십자를 맞출 때는 지도를 콕 누르면 그 자리가 십자 밑으로 온다. 밀지 않아도 된다 */
  map.on('click', e => { if (!$('cross').hasAttribute('hidden')) { map.stop(); map.panBy(map.latLngToContainerPoint(e.latlng).subtract(middle()), { animate: !calm }); } });
  new ResizeObserver(() => { if ($('map').clientHeight) { map.invalidateSize({ animate: false }); pad(); } }).observe($('map'));
}
/* 아래 창에 가리지 않는 곳 */
const pad = () => { const s = $('map-s').offsetHeight; $('map').style.setProperty('--sh', s + 'px'); return s; };
/* 핀 높이만큼 위를 비운다. 작은 폰에서는 남은 자리에 맞춰 줄인다 */
const pads = () => { const s = pad(), room = $('map').clientHeight - s; return { paddingTopLeft: [58, Math.min(162, Math.max(66, room * .52))], paddingBottomRight: [92, s + Math.min(62, room * .2)] }; };      /* 오른쪽은 지도 단추 자리 */
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
/* 앞의 확대 움직임이 남아 있으면 먼저 끝낸다. 안 그러면 새로 맞춘 자리가 덮인다(Leaflet 1.9.4) */
function settle() { map.stop(); if (map._animatingZoom) map._onZoomTransitionEnd(); }
function fit(q, animate = true) {
  if (!q.length) return; settle(); const b = L.latLngBounds(q), o = pads(), z = map.getBoundsZoom(b, false, L.point(o.paddingTopLeft).add(o.paddingBottomRight));
  if (z <= 13 && b.getNorthWest().distanceTo(b.getSouthEast()) < 5000) return center(b.getCenter().lat, b.getCenter().lng, 13.25);
  map.fitBounds(b, { ...o, maxZoom: 16, animate: animate && !calm });
}
const middle = () => { const s = map.getSize(); return L.point(s.x / 2, (s.y - pad()) / 2); };
function center(la, ln, z) { settle(); const s = map.getSize(); map.setView(map.unproject(map.project([la, ln], z).add(s.divideBy(2).subtract(middle())), z), z, { animate: false }); }

/* 자리를 찍은 곳만 지도에 올린다 */
const pts = l => l.filter(q => q.la != null).map(q => [q.la, q.ln]);

/* ---------- 들른 곳 띠: 답할 때마다 찾을 곳이 줄어드는 것이 보인다 */
function strip(i) {
  return `<ol class="strip" style="--n:${h.stops.length}" aria-label="들른 곳">${h.stops.map((s, x) => `<li class="${H.alive(h, x) ? 'on' : 'off'}${i === x + 1 ? ' ask' : ''}${!i && s === H.best(h) ? ' best' : ''}">${i === x + 1 || !i && s === H.best(h) ? `<i>${thumb(h.item.k)}</i>` : ''}<span>${esc(s.n)}</span>${(u => u ? `<small>${G.num(u.n)}편</small>` : '')(use(G.tb, h.item.k, placeOf(s.n)))}${H.alive(h, x) ? '' : '<em class="vh">뺀 곳</em>'}</li>`).join('')}</ol>`;
}

/* ---------- 화면마다 그리기 */
const lk = (a, x) => `<button class="lk" data-m="${a}">${x}</button>`, bt = (a, x, on) => `<button class="b${on ? ' on' : ''}" data-m="${a}">${x}</button>`;
const police = on => `<a class="b${on ? ' on' : ''}" href="${POLICE}" target="_blank" rel="noopener">주운 물건 검색</a>`;
const SPEAK = '<button class="lk say" data-m="say" aria-label="질문 읽어 주기"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9H7L12 5V19L7 15H3ZM16 9Q18 12 16 15M19 6Q23.500 12 19 18"/></svg><span>읽어 주기</span></button>';
/* 다닌 곳에 없을 때 분실 신고에 적을 것. 기록에 있는 것만 쓴다 */
const report = () => {
  const l = h.stops.filter((s, i) => i >= h.lo && i < h.hi), a = l[0], z = l.at(-1), memo = st.things.find(x => x.n === h.item.n)?.memo;
  return [['물건', h.item.n], memo && ['특징', memo], !h.plain && a && ['때', `${mdSay(dayKey(a.t0))} ${spanSay(a.t0, z.t1)}`], l.length && ['들른 곳', l.map(s => s.n).join(', ')]].filter(Boolean);
};
/* 버스·택시를 들렀으면 연락할 곳 링크. 버스가 여럿이면 시내버스 것을 하나만 */
const rideLinks = stops => ['bus', 'coach', 'taxi'].map(k => stops.find(s => rideOf(s.n) === k)).filter((s, i, l) => s && !(i === 1 && l[0])).map(s => `<button class="lk" data-m="ride" data-v="${esc(s.n)}">${RIDE_SAY[rideOf(s.n)]}</button>`).join('');
const words = () => reportText(report(), h.ex);
/* 예시로 찾을 물건: AI 답변에 꺼내 쓰는 곳이 가장 많이 나오는 이어폰. 자료를 못 받으면 우산 */
const sample = () => G.data ? { n: '이어폰', k: 'earbuds' } : { n: '우산', k: 'umbrella' };
/* 찾을 만한 물건: 못 찾은 것, 들고 나간 것, 내 물건 */
function wants() {
  const o = [], add = (i, trip, hot) => o.some(x => x.i.n === i.n) || o.push({ i, trip, hot });
  for (const l of T.lostNow()) add(l.item, l.trip, 1);
  if (['away', 'back'].includes(st.trip.ph)) for (const i of T.taken(st.trip)) add(i, st.trip);
  for (const i of st.things) add({ n: i.n, k: i.k }, null);
  return o;
}
const draw = {
  home() {
    const t = st.trip.trail.length > 1 ? st.trip : null, w = wants(), hot = w.filter(x => x.hot), E = H.example(), Q = sample(), b = E.stops.indexOf(H.best(H.make({ item: Q, ...E, tb: G.tb })));
    if (t) { const l = t.trail.map(p => [p[1], p[2]]); line(l, '#fff', 10); line(l, '#3f7f78', 6); H.stopsOf(t.trail).forEach(s => tag(s)); }
    else if (st.places.length) st.places.forEach(p => tag(p));
    else {                                              // 처음 쓰는 사람에게는 예시 하루로 어떻게 찾는지 보여 준다
      const l = E.line.map(p => [p[1], p[2]]), k = E.line.findIndex(p => p[0] >= E.stops[b - 1].t1), z = E.line.findIndex(p => p[0] >= E.stops[b].t1);
      line(l, '#fff', 9); line(l, '#9fb0a9', 4); line(l.slice(k, z + 1), '#d94c28', 6);
      E.stops.forEach((s, i) => i === b ? drop(s, Q.k, s.n) : tag(s, 'off'));
    }
    const ex = !t && !st.places.length;
    return {
      top: ex ? '예시: 신촌에서 보낸 하루' : t ? '오늘 지나온 길' : '물건을 찾은 곳', fit: ex ? E.stops.map(s => [s.la, s.ln]) : t ? t.trail.map(p => [p[1], p[2]]) : st.places.map(p => [p.la, p.ln]),
      html: `<h2>무엇을 찾나요?</h2>${hot.length ? `<p class="sub hot">${esc(hot.map(x => x.i.n).join(', '))} 찾는 중</p>` : ''}
        <div class="pick">${w.map((x, i) => `<button data-m="want" data-v="${i}"${x.hot ? ' class="hot"' : ''}>${thumb(x.i.k)}<span>${esc(x.i.n)}</span></button>`).join('')}<button data-m="other"><svg class="th" viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" aria-hidden="true"><path d="M20 10V30M10 20H30"/></svg><span>다른 물건</span></button></div>
        ${ex ? `<div class="two">${bt('ex', `예시로 ${Q.n} 찾아보기`, 1)}</div>` : ''}<p class="how"><b>다닌 곳을 되짚어 찾습니다.</b> 들른 곳마다 “나올 때 있었나요?”를 물어 찾을 곳을 줄이고, AI 답변에서 많이 꺼내 쓴다고 한 곳부터 보여 줘요. 물건이 지금 어디 있는지는 앱도 몰라요.</p>
        ${G.data ? `<h3 class="rh">지하철에서는 지갑을 제일 많이 잃어요</h3>${compare(G.tb)}<p class="sub src">${sources()}</p>` : ''}<div class="lks">${lk('metro', '지하철에 두고 내렸다면')}</div>${G.gap()}
        ${ex ? '' : `<div class="two">${bt('ex', `예시로 ${Q.n} 찾아보기`)}</div>`}`
    };
  },
  pick() {
    P.list.forEach((q, i) => { if (q.la == null) return; L.circleMarker([q.la, q.ln], { radius: 6, color: '#0f4c4a', weight: 3, fillColor: '#fff', fillOpacity: 1, interactive: false }).addTo(layer); tag(q, 'up', `${i + 1}. ${esc(q.n)}`); });
    line(pts(P.list), '#d94c28', 4, { dashArray: '1 9' });
    const used = new Set(P.list.map(q => q.n)), sv = st.places.filter(p => !used.has(p.n)).slice(-6).reverse();
    const hot = spots(G.tb, P.item.k).filter(x => x.n >= 5).slice(0, 5), names = [...new Set([...hot.map(x => PLACE[x.p][0]), ...QUICK])], cnt = Object.fromEntries(hot.map(x => [PLACE[x.p][0], x.n]));
    const after = P.item.seen ? `${timeSay(P.item.seen)}에 확인했으니, 그 뒤에 들른 곳만요. ` : '';
    const say = note || (P.pin ? (P.list.length ? `${P.list.length}곳 넣었어요. 다음 곳도 지도에서 눌러 맞추세요.` : `${after}지도에서 들른 곳을 눌러 십자를 맞추고, 이름을 고르세요. 들른 순서대로요.`)
      : P.pre && P.list.length ? '‘오늘 가는 곳’에서 가져왔어요. 아닌 곳은 눌러서 빼세요.' : P.list.length ? '들른 순서가 맞으면 찾기를 시작하세요. 누르면 빠져요.' : `${after}들른 곳을 순서대로 누르세요.`);
    const chips = `<div class="chips${P.pin ? ' scroll' : ''}">${sv.map(p => `<button class="sv" data-m="saved" data-v="${esc(p.n)}">${esc(p.n)}</button>`).join('')}${names.filter(n => !sv.some(p => p.n === n)).map(n => `<button data-m="put" data-v="${n}">${n}${cnt[n] ? `<small>${cnt[n]}편</small>` : ''}</button>`).join('')}</div>${hot.length ? `<p class="sub small">${G.cite(P.item.k, hot[0].p)}</p>` : ''}
        <div class="new"><input type="text" id="pn" maxlength="12" placeholder="다른 이름 쓰기" aria-label="들른 곳 이름" autocomplete="off" enterkeyhint="done">${bt('named', '넣기')}</div>`;
    const go = x => `<button class="b on" data-m="ready"${P.list.length ? '' : ' disabled'}>${x}</button>`, got = P.trip?.ph === 'done' ? lk('already', '벌써 찾았어요') : '';
    return {
      top: `${esc(P.item.n)} 찾기`, cross: P.pin, fixed: P.pin, list: !P.pin,
      html: `<h2>어디어디 들렀나요?</h2><p class="sub" id="mn" role="status">${say}</p>${P.pin ? `${chips}
        <div class="two">${P.list.length ? bt('pop', '하나 빼기') : bt('ex', '예시로 해 보기')}${go('다 넣었어요')}</div><div class="lks">${lk('nopin', '지도 없이 고르기')}${got}</div>`
        : `<ol class="went">${P.list.map((q, i) => `<li><button data-m="drop" data-v="${i}" aria-label="${esc(q.n)} 빼기"><i>${i + 1}</i>${esc(q.n)}<b aria-hidden="true">×</b></button></li>`).join('')}</ol>${chips}
        <div class="lks">${lk('pin', '지도에 자리도 찍기')}${P.list.length ? '' : lk('ex', '예시로 해 보기')}${got}</div><div class="act">${go('찾기 시작')}</div>`}`
    };
  },
  hunt() {
    const i = H.ask(h), n = H.rest(h).length, B = H.best(h), it = esc(h.item.n);
    const a = h.lo ? h.stops[h.lo - 1].t1 : -Infinity, z = h.hi < h.stops.length ? h.stops[h.hi - 1].t1 : Infinity, xy = p => [p[1], p[2]];
    line(h.line.map(xy), '#fff', 9); line(h.line.map(xy), '#9fb0a9', 4); if (n) line(h.line.filter(p => p[0] >= a && p[0] <= z).map(xy), '#d94c28', 6);
    const flat = !pts(h.stops).length;                    // 자리를 하나도 안 찍었으면 지도 대신 창을 크게
    h.stops.forEach((s, x) => { if (s.la == null) return; if (i ? i === x + 1 : s === B) return drop(s, h.item.k, s.n, i ? 'q' : ''); tag(s, H.alive(h, x) ? '' : 'off'); });
    const edit = h.plain && !h.ex ? lk('edit', '들른 곳 고치기') : '', nick = s => s?.la != null && /^머문 곳 \d+$/.test(s.n) ? lk('name', '이름 붙이기') : '', top = `${it} 찾기`, count = n, un = h.log.length ? lk('undo', '한 번 되돌리기') : '', where = pts(H.rest(h));
    if (i) {
      const s = h.stops[i - 1], w = !s.ride ? `${s.n}에서 나올 때` : s.stay === undefined ? '차에서 내릴 때' : `${s.n}에서 내릴 때`;
      return { top, count, list: flat, fit: where, html: `${strip(i)}<h2 class="q">${esc(w)}, ${josa(it, '이', '가')} 있었나요?</h2>
        <p class="sub">${h.auto && !h.log.length ? `${timeSay(h.seen)}에 다 있다고 확인해서 앞의 ${h.auto}곳은 뺐어요.` : h.plain ? '기억나는 만큼만 답하세요.' : `${timeSay(s.t1)}쯤이에요. 기억나는 만큼만 답하세요.`}</p>
        <div class="two">${bt('yes', '있었어요', 1)}${bt('no', '없었어요', 1)}</div><div class="lks">${lk('dunno', '모르겠어요')}${un}${h.log.length ? '' : edit}${nick(s)}${canRead() ? SPEAK : ''}</div>${G.basis(h.item.k, H.rest(h), h.plain)}` };
    }
    if (!B) return { top, count, list: flat, fit: pts(h.stops), html: `${strip(0)}<h2>들른 곳에는 없었어요</h2><p class="sub">누가 주워서 맡겼을 수 있어요. 주운 물건에도 없으면 분실 신고를 해 두세요.</p>
      <div class="two">${police()}<a class="b on" href="${REPORT}" target="_blank" rel="noopener" data-rep>분실 신고</a></div><div class="lks">${lk('copy', '적을 것 복사')}${canSend(navigator) ? lk('send', '적을 것 보내기') : ''}${h.stops.some(s => METRO.test(s.n)) ? lk('metro', '지하철 유실물센터') : ''}${rideLinks(h.stops)}${un}${lk('restart', '처음부터 다시')}</div><p class="sub" id="cp" role="status">신고는 경찰민원24에서 로그인하고 해요.</p>
      <h3 class="rh">신고할 때 적을 것</h3><dl class="rep">${report().map(([a, b]) => `<div><dt>${a}</dt><dd>${esc(b)}</dd></div>`).join('')}</dl>` };
    const f = H.rest(h).slice(1), g = T.foundAt(B.n, h.item.n), why = g.same ? `전에도 여기서 ${josa(it, '을', '를')} ${g.same}번 찾았어요.` : g.other ? '전에 다른 물건을 여기서 찾은 적이 있어요.' : n === 1 ? '남은 곳이 여기뿐이에요.' : '', u = use(G.tb, h.item.k, placeOf(B.n)), kind = rideOf(B.n);
    return {
      top, count, list: flat, fit: where, html: `${strip(0)}<h2>${esc(B.n)}부터 찾아보세요</h2><p class="sub">${h.plain || B.way ? '' : `${spanSay(B.t0, B.t1)}, ${durSay(B.t1 - B.t0)}${B.ride ? ' 동안 탐' : ' 머묾'}. `}${why}${f.length ? ` 다음은 ${esc(f.map(s => s.n).join(', '))}.` : ''}${B.ride ? kind ? ' 내린 뒤라면 연락할 곳부터 보세요.' : ' 내린 뒤라면 유실물센터에 먼저 물어보세요.' : ''}</p>
        <div class="two">${B.ride ? kind ? bt('ride', '연락할 곳 보기', 1) : police(1) : B.la == null ? '' : bt('go', '찾아가기', 1)}${bt('found', '여기서 찾았어요', !B.ride && B.la == null)}</div><div class="lks">${lk('gone', '여기엔 없어요')}${METRO.test(B.n) ? lk('metro', '지하철 유실물센터') : ''}${kind && !B.ride ? rideLinks([B]) : ''}${un}${nick(B)}${B.ride ? '' : `<a class="lk" href="${POLICE}" target="_blank" rel="noopener">주운 물건 검색</a>`}</div>${u ? `<p class="sub gr">${G.cite(h.item.k, placeOf(B.n))}</p>` : G.basis(h.item.k, H.rest(h), h.plain)}`
    };
  },
  nav() {
    const v = N.nav, r = v.r, to = [v.la, v.ln];
    if (r) { for (const p of [[v.from, r.line[0]], [r.line.at(-1), to]]) line(p, '#d94c28', 4, { dashArray: '1 9' }); line(r.line, '#fff', 10); line(r.line, '#d94c28', 6); }
    else if (v.here && !v.busy) { line([v.here, to], '#fff', 9); line([v.here, to], '#d94c28', 5, { dashArray: '2 11' }); }
    drop({ la: v.la, ln: v.ln }, h.item.k, v.n); if (v.fixed) tag({ la: v.here[0], ln: v.here[1], n: v.fixed }); else if (v.here) dot(v.here);
    const p = N.on(), len = r ? Math.max(0, r.len - p.s) : 0;
    return {
      top: `${esc(v.n)}까지 가는 길`, cross: !!v.pick, html: `<h2>${r ? `걸어서 ${N.mins(len)}분, ${farSay(len)}` : v.pick ? '어디서 출발하나요?' : `${esc(v.n)}까지`}</h2><p class="now" id="mn" role="status">${esc(N.say())}</p>${v.pick ? `<p class="sub">${v.pick}</p>` : v.no ? `<p class="sub">${v.no} 직선으로 보여 드려요.</p>` : ''}
        <div class="two">${v.pick ? bt('from', '여기서 출발', 1) : !v.here ? bt('hand', '출발할 곳 고르기', 1) : bt('found', '여기서 찾았어요', 1)}${bt('stop', '길찾기 그만')}</div>
        ${r ? `<ol class="steps">${r.steps.filter((t, i) => !i || t.at > 15).map((t, i) => `<li><span>${i ? farSay(t.at) : '출발'}</span>${esc(i ? N.stepSay(t) : t.name || '길을 따라 출발')}</li>`).join('')}<li><span>${farSay(r.len)}</span>${esc(v.n)} 도착</li></ol><p class="sub">${r.pic ? '저장해 둔 예시 지도의 길에서 찾은 짧은 길이에요.' : 'A*로 찾은 짧은 길이에요. 다리와 지하도는 다를 수 있어요. 길 자료 <a href="https://openfreemap.org" target="_blank" rel="noopener">OpenFreeMap</a> <a href="https://www.openmaptiles.org/" target="_blank" rel="noopener">© OpenMapTiles</a> Data from <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>'}</p>` : ''}`
    };
  },
  found() {
    if (done.at?.la) drop(done.at, done.item.k, done.at.n);
    const more = T.lostNow(), n = esc(done.item.n);
    return { top: '찾았어요', list: !done.ex && done.at?.la == null, fit: done.at?.la ? [[done.at.la, done.at.ln]] : null, html: `<h2>${josa(n, '을', '를')} 찾았어요</h2><p class="sub">${done.ex ? '예시라서 기록에는 남기지 않았어요.' : !done.at ? '기록에 찾음으로 적었어요.' : `다음에 잃어버리면 ${josa(esc(done.at.n), '을', '를')} 먼저 알려 드려요.`}</p>
      ${more.length && !done.ex ? `<p class="how"><b>아직 ${esc(more.map(l => l.item.n).join(', '))} 남았어요.</b></p>` : ''}<div class="two">${done.ex ? bt('home', '내 물건 찾기', 1) : more.length ? bt('next', `${esc(more[0].item.n)} 찾기`, 1) : bt('today', '오늘 화면으로', 1)}</div>` };
  }
};
const dot = p => pin({ la: p[0], ln: p[1] }, '<div class="me"></div>', 800);

/* 자료가 늦게 오면 첫 화면만 다시 그린다 */
export const refresh = () => { if (h && !Object.keys(h.tb).length) h.tb = G.tb; if (['home', 'pick', 'hunt'].includes(mode)) render(false, true); };
export function render(refit = true, keep = false) {
  if (app.tab !== 'map') return; if (!map) build(); layer.clearLayers();
  const o = draw[mode](), s = $('map-s'), y = $('map-b').scrollTop; if (me && mode !== 'nav') dot(me);
  $('map-b').innerHTML = o.html; keepReading($('map-b').querySelector('h2.q')?.textContent || ''); $('map-b').scrollTop = keep ? y : 0; s.className = o.list ? 'list' : o.fixed ? 'fixed' : mode; s.classList.toggle('low', false);
  $('map-t').innerHTML = `${mode === 'home' ? '' : `<button data-m="back" aria-label="그만 찾기"><svg viewBox="0 0 24 24"><path d="M15 5L8 12L15 19"/></svg></button>`}<b>${o.top}</b>${(h?.ex && ['hunt', 'nav'].includes(mode)) ? '<em>예시</em>' : ''}${o.count != null ? `<span>찾을 곳 <strong>${o.count}</strong>곳</span>` : ''}`;
  $('map-t').hidden = !o.top; $('cross').toggleAttribute('hidden', !o.cross); note = ''; pad();
  if (refit && o.fit && !o.list) fit(o.fit);
}

/* ---------- 하는 일 */
/* 물건 찾기 시작. 길 기록이 있으면 그 길로, 없으면 들른 곳을 놓게 한다 */
export function hunt(item, trip = null) {
  N.stop(); trip ??= T.lostNow().find(l => l.item.n === item.n)?.trip || (st.trip.ph !== 'out' && T.taken(st.trip).some(i => i.n === item.n) ? st.trip : null);
  const tr = trip?.trail || [], stops = tr.length > 1 ? H.stopsOf(tr) : [];
  if (stops.length) { h = H.make({ tb: G.tb, item, stops, line: tr, seen: item.seen, trip }); mode = 'hunt'; } else if (trip?.stops?.length) { h = H.make({ tb: G.tb, item, trip, ...H.fromPicks(trip.stops) }); mode = 'hunt'; } else pick(item, trip);
  app.tab === 'map' ? show() : app.show('map');
}
/* 나갔던 일이면 ‘오늘 가는 곳’을 미리 채운다. 중간에 다 있다고 확인했으면 그 앞의 곳은 알 수 없으니 비워 둔다 */
function pick(item, trip, list) { const pre = !list && !!trip && !item.seen; P = { item, trip, list: list ? [...list] : pre ? H.picksOf(trip.plan || []) : [], pre, pin: false }; mode = 'pick'; h = null; }
/* 지도에 자리를 찍기로 했을 때: 지금 있는 곳부터 보여 준다 */
function pinOn() { P.pin = true; render(); const at = pts(P.list); if (at.length) return fit(at); near(); if (!me && !TRIAL) navigator.permissions?.query({ name: 'geolocation' }).then(p => p.state === 'granted' && locate()).catch(() => {}); }
function near() { const p = me || (st.places.at(-1) && [st.places.at(-1).la, st.places.at(-1).ln]) || (TRIAL ? [37.5595, 126.931] : [st.city.la, st.city.ln]); center(...p, 15.5); }
export function show() { render(); if (mode === 'pick' && P.pin) pinOn(); }
export function home() { N.stop(); h = P = null; mode = 'home'; }
/* 화면을 떠날 때 길 안내는 멈춘다 */
export function leave() { stopReading(); if (mode === 'nav') { N.stop(); mode = 'hunt'; } }

function put(n, q) {
  const c = q || !P.pin ? null : map.containerPointToLatLng(middle()), p = q || (c && { la: +c.lat.toFixed(5), ln: +c.lng.toFixed(5) }), l = P.list.filter(x => x.la != null).at(-1);
  if (c && l && L.latLng(l.la, l.ln).distanceTo([p.la, p.ln]) < 25) { note = `먼저 지도에서 ${esc(n)} 자리를 눌러 십자를 맞추세요.`; return render(false); }
  let m = n, i = 2; while (P.list.some(x => x.n === m)) m = `${n} ${i++}`;
  P.list.push({ ...H.pick(n), n: m, ...(p && { la: p.la, ln: p.ln }) }); P.pre = false; render(false, true); if (q && P.pin) center(p.la, p.ln, map.getZoom());
}
function locate() {
  if (!navigator.geolocation) return tell('이 화면에서는 위치를 쓸 수 없어요. 지도를 손으로 움직이세요.');
  navigator.geolocation.getCurrentPosition(p => { me = [p.coords.latitude, p.coords.longitude]; moved(...me); if (app.tab !== 'map') return; if (mode !== 'nav') render(false, true); center(...me, Math.max(15.5, map.getZoom())); }, () => tell('위치를 쓸 수 없어요. 지도를 손으로 움직이세요.'), { enableHighAccuracy: true, timeout: 12000, maximumAge: 3e4 });
}
const tell = x => { const e = $('map-n'); e.textContent = x; e.hidden = false; setTimeout(() => { e.hidden = true; if (gone) lost(); }, 4000); };
/* A*가 살펴본 길목을 잠깐 보여 준다 */
function look(r) {
  if (calm) return; const g = L.layerGroup().addTo(map), k = Math.ceil(r.look.length / 700), l = r.look.filter((_, i) => i % k === 0), c = L.canvas({ pane: 'look' }); let i = 0;
  const go = () => { if (mode !== 'nav') return g.remove(); for (const e = Math.min(l.length, i + Math.ceil(l.length / 20)); i < e; i++) L.circleMarker(l[i], { renderer: c, radius: 3, weight: 0, fillColor: '#3f7f78', fillOpacity: .5, interactive: false }).addTo(g); setTimeout(i < l.length ? go : () => g.remove(), i < l.length ? 40 : 800); }; go();
}

/* 누른 단추가 사라지므로 새 화면의 제목(질문)에 초점을 둔다. 화면 읽기가 이어서 읽는다 */
const turned = () => { render(); const e = $('map-b').querySelector('h2'); if (e) { e.tabIndex = -1; e.focus({ preventScroll: true }); } };
const acts = {
  metro: () => centerSheet(),
  say: () => read($('map-b').querySelector('h2.q').textContent, () => toast('이 폰에서는 소리로 읽지 못했어요.')),
  ride: b => sheet(`${rideGuide(b.dataset.v || H.best(h).n, st.city)}<div class="two"><a class="b" href="${POLICE}" target="_blank" rel="noopener">주운 물건 검색</a><button class="b on" data-a="x">닫기</button></div>`),
  want: b => { const w = wants()[+b.dataset.v]; hunt(w.i, w.trip); },
  other: () => { sheet(`<h2>무엇을 찾나요?</h2><div class="new"><div id="pv">${thumb('tag')}</div><input type="text" id="nn" maxlength="10" placeholder="물건 이름" aria-label="물건 이름" autocomplete="off"></div><div class="two"><button class="b" data-a="x">닫기</button><button class="b on" data-a="ok">지도로 찾기</button></div>`, { ok: () => ok() }); const ok = () => { const n = $('nn').value.trim(); if (!n) return $('nn').focus(); shut(); hunt({ n, k: st.things.find(x => x.n === n)?.k || guess(n) }); }; $('nn').oninput = () => { $('pv').innerHTML = thumb(guess($('nn').value)); }; $('nn').onkeydown = e => { if (e.key === 'Enter') ok(); }; },
  ex: () => { h = H.make({ tb: G.tb, item: P?.item && !P.trip ? P.item : sample(), ...H.example() }); h.home = H.example().home; P = null; mode = 'hunt'; render(); },
  put: b => put(b.dataset.v), saved: b => put(b.dataset.v, st.places.find(p => p.n === b.dataset.v)),
  named: () => { const n = $('pn').value.trim(); if (!n) { $('pn').focus(); $('mn').textContent = '이름을 먼저 쓰세요.'; return; } put(n); },
  pop: () => { P.list.pop(); render(false); },
  drop: b => { P.list.splice(+b.dataset.v, 1); P.pre = false; render(false, true); }, pin: () => pinOn(), nopin: () => { P.pin = false; render(false); },
  ready: () => { if (P.trip) { P.trip.stops = P.list; save(); } h = H.make({ tb: G.tb, item: P.item, trip: P.trip, ...H.fromPicks(P.list) }); mode = 'hunt'; render(); },
  yes: () => { H.answer(h, 'yes'); turned(); }, no: () => { H.answer(h, 'no'); turned(); }, dunno: () => { H.answer(h, 'dunno'); turned(); },
  undo: () => { H.undo(h); turned(); }, gone: () => { H.notHere(h); turned(); },
  name: () => {
    const i = H.ask(h), s = i ? h.stops[i - 1] : H.best(h);
    const ok = v => { if (!v) return $('nn').focus(); s.n = v; if (!h.ex) { st.places = st.places.filter(p => p.n !== v); st.places.push({ n: v, la: +s.la.toFixed(5), ln: +s.ln.toFixed(5) }); save(); } shut(); render(false); };
    sheet(`<h2>${esc(s.n)}은 어디인가요?</h2><p class="sub">${spanSay(s.t0, s.t1)}에 있던 곳이에요. 다음부터 이 이름으로 나와요.</p><div class="chips">${QUICK.slice(0, 5).map(n => `<button data-a="q" data-v="${n}">${n}</button>`).join('')}</div><div class="new"><input type="text" id="nn" maxlength="12" placeholder="다른 이름 쓰기" aria-label="장소 이름" autocomplete="off"><button class="b on" data-a="ok">붙이기</button></div>`, { q: b => ok(b.dataset.v), ok: () => ok($('nn').value.trim()) });
  },
  edit: () => { const o = h; pick(o.item, o.trip, o.trip?.stops || o.stops.map(({ n, la, ln, ride, stay }) => ({ n, la, ln, ride, stay }))); render(false); },
  already: () => { buzz('found'); T.found(P.trip, P.item, null); done = { item: P.item, at: null }; save(); mode = 'found'; P = null; turned(); },
  copy: () => { const no = () => { $('cp').textContent = '복사하지 못했어요. 글을 길게 눌러 복사하세요.'; }; navigator.clipboard ? navigator.clipboard.writeText(words()).then(() => { $('cp').textContent = '복사했어요. 신고 화면에 붙여 넣으세요.'; }, no) : no(); },
  send: () => { send(navigator, words()).catch(e => { if (!['AbortError', 'InvalidStateError'].includes(e.name) && $('cp')) $('cp').textContent = '보내지 못했어요. ‘적을 것 복사’를 눌러 붙여 넣으세요.'; }); },
  restart: () => { while (h.log.length) H.undo(h); turned(); },
  go: () => { mode = 'nav'; N.go(H.best(h), h.ex ? h.home : null); },
  from: () => { const c = map.containerPointToLatLng(middle()); N.startAt([c.lat, c.lng]); },
  hand: () => N.byHand(),
  stop: () => { N.stop(); mode = 'hunt'; turned(); },
  found: () => {
    const at = H.best(h); done = { item: h.item, at, ex: h.ex }; N.stop(); buzz('found');
    if (!h.ex) { T.found(h.trip?.ph === 'done' ? h.trip : null, h.item, at); if (h.trip?.ph === 'away') for (const i of h.trip.items) if (i.n === h.item.n) i.seen = Date.now(); save(); }
    mode = 'found'; h = null; turned();
  },
  next: () => { const l = T.lostNow()[0]; hunt(l.item, l.trip); },
  home: () => { home(); render(); }, today: () => { home(); app.show('today'); }, back: () => { home(); render(); },
  tiles: () => { $('map-n').hidden = true; tiles?.redraw(); },
  me: locate, all: () => { const o = draw[mode](); layer.clearLayers(); render(false, true); if (mode === 'pick') return fit(pts(P.list)); if (mode === 'nav') return navFit(); if (o.fit) fit(o.fit); },
  fold: () => { const e = $('map-s'); e.classList.toggle('low'); $('map-h').setAttribute('aria-expanded', !e.classList.contains('low')); setTimeout(pad, 260); }
};
function navFit() { const v = N.nav, l = [...(v.r?.line || []), [v.la, v.ln], ...(v.here ? [v.here] : [])]; fit(l); }
export function init() {
  $('map').onclick = e => { if (e.target.closest('[data-again]')) { G.net.state = 'wait'; G.load(refresh).then(refresh, refresh); return refresh(); } const b = e.target.closest('[data-m]'); if (b && !b.disabled) acts[b.dataset.m](b); };
  $('map').addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'pn') acts.named(); });
  N.listen(why => {
    if (mode !== 'nav' || app.tab !== 'map') return; render(false, why === 'move');
    if (why === 'pick') { const v = N.nav; center(v.la + .0012, v.ln - .004, 15); }
    if (why === 'first') { navFit(); if (N.nav.r) look(N.nav.r); }
  });
}
