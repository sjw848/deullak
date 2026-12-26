/* 오늘 화면: 챙기기 → 밖 → 돌아와서 확인 */
import { st, save, $, esc, cnt, josa, WD, weekday, mdSay, hourSay, timeSay } from './store.js';
import * as T from './trip.js';
import * as W from './weather.js';
import * as G from './genrank.js';
import { PLACE } from './use.js';
import { track, point, gps } from './trail.js';
import { cabinet } from './shelf.js';
import { thumb } from './art.js';
import { sheet, shut, toast, hush } from './sheet.js';
import { addSheet } from './things.js';
import { teaser, compareSheet, remindSheet } from './extra.js';
import { placeSheet } from './place.js';
import { app } from './app.js';
import { buzz } from './feel.js';

let peek = '', drawn = '', offer = null, W0 = 0, H0 = 0, dropped = 0;
const NM = { rain: '비', cold: '추위', dry: '건조', sun: '햇볕' };
const deg = x => x < 0 ? `영하 ${-x}도` : `${x}도`;

/* 칸마다 지금 모습. 오늘 가는 곳에서 많이 꺼내는 물건은 이름표에 그 곳을 적는다 */
let care = {};
function look(t, i) {
  const lost = t.items.filter(T.isLost).length;
  if (i.miss) return { cls: 'gone lost', y: '찾는 중', say: `${i.n}, 찾는 중. 누르면 지도로 찾기` };
  const c = care[i.id], y = c ? `${PLACE[c][0].split('·')[0]} 확인` : i.y;
  if (t.ph === 'out') return { cls: `${i.got ? 'gone' : ''}${c ? ' care' : ''}`, y, say: `${i.n}, ${y}, ${i.got ? '챙겼음' : '진열장에 있음'}` };
  if (!i.got) return { cls: 'stay', y: i.y, say: `${i.n}, 집에 둠` };
  if (t.ph === 'away') return { cls: `gone${c ? ' care' : ''}`, y, say: `${i.n}, 들고 나감. 누르면 지도로 찾기` };
  if (i.home || i.found) return { cls: t.ph === 'done' ? 'lock' : '', y: i.y, say: `${i.n}, 가져왔음` };
  return { cls: t.ph === 'done' || lost === 1 && T.taken(t).length > 1 ? 'gone call' : 'gone', y: i.y, say: `${i.n}, 아직 없음` };
}
const air = () => { const s = W.sky(NM[peek] && peek); return s === 'snow' || s === 'cold' ? s : ''; };

function shelf() {
  const t = st.trip, box = $('stand'), n = t.items.length + 1, cells = [...t.items.map(i => ({ ...i, ...look(t, i) })), { plus: 1, say: '오늘 물건 더하기' }];
  box.style.minHeight = n > 8 ? `${Math.ceil(n / 4) * 104 + 44}px` : '';
  $('today').classList.toggle('row1', n <= Math.floor((box.clientWidth - 28) / 70));      // 진열장이 한 줄에 들어가는지(app.css의 아주 낮은 폰)
  const w = W0 = box.clientWidth, h = H0 = box.clientHeight; if (!w || !h) return;
  const sig = JSON.stringify([w, h, air(), cells.map(c => [c.id, c.n, c.k, c.y])]);
  if (sig !== drawn) {
    drawn = sig; const r = cabinet(cells, w, h, { air: air(), cols: t.ph === 'out' ? 0 : t.cols }); t.cols = r.cols;
    $('shelf').setAttribute('viewBox', `0 0 ${w} ${h}`); $('shelf').innerHTML = r.svg;
    if (dropped) { $('shelf').querySelector(`[data-id="${dropped}"]`)?.classList.add('in'); dropped = 0; }
  }
  $('shelf').classList.toggle('noplus', t.ph !== 'out');
  for (const c of cells) if (c.id) { const g = $('shelf').querySelector(`[data-id="${c.id}"]`), keep = g.classList.contains('in'); g.setAttribute('class', `it ${c.cls}${keep ? ' in' : ''}`); g.setAttribute('aria-label', c.say); /^(stay|lock)$/.test(c.cls) ? g.setAttribute('aria-disabled', 'true') : g.removeAttribute('aria-disabled'); }
}

function skyBar() {
  const c = W.cond(), w = st.wx, v = w ? { rain: c.p + '%', cold: w.T + '°', dry: w.H + '%', sun: '지수 ' + Math.round(c.u) } : {};
  $('sky').innerHTML = Object.entries(NM).map(([k, n]) => `<button data-c="${k}" aria-pressed="${c[k]}"><span>${k === 'rain' && c.snow ? '눈' : n}</span><small>${v[k] ?? (W.net.state === 'fail' ? '켜기' : '···')}</small></button>`).join('')
    + `<button data-c="late" class="late"><span><svg viewBox="0 0 11 13" aria-hidden="true"><path d="M3 1H8L7.3 5L9.5 7.5H1.5L3.7 5ZM5.5 7.5V12" fill="#f0633e" stroke="#0f4c4a" stroke-width="1.3" stroke-linejoin="round" stroke-linecap="round"/></svg>늦은 귀가</span><small>${hourSay(st.home.slice(0, 2))}</small></button>`;
  const by = Object.keys(NM).filter(k => c[k + 'M']), src = ' <a href="https://open-meteo.com/" target="_blank" rel="noopener">Open-Meteo</a>', say = { rain: `${c.now ? '지금' : hourSay(c.when ?? 0) + '에'} ${c.snow ? '눈' : '비'}`, cold: '추움', dry: '건조함', sun: '햇볕 셈' };
  const first = st.city.by === 'first', place = `<button data-w="place"${first ? ' class="on"' : ''}>${first ? '내 지역으로' : '지역 바꾸기'}</button>`;
  let x, b = '';
  if (by.length) { x = `${by.map(k => `${josa(k === 'rain' && c.snow ? '눈' : NM[k], '을', '를')} 직접 ${c[k] ? '켰어요' : '껐어요'}`).join(', ')}.`; b = w ? '<button data-w="auto">날씨대로</button>' : ''; }
  if (!w && W.net.state === 'fail') { x = '날씨를 못 받았어요. 직접 눌러 주세요.'; b = '<button data-w="again">다시 받기</button>'; }
  else if (!x && !w) x = `${esc(st.city.n)} 날씨를 ${W.net.tries ? '다시 ' : ''}받는 중이에요.`;
  else if (!x) { const on = Object.keys(NM).filter(k => c[k]); x = first ? `서울 ${w.ex ? '예시 ' : ''}${deg(w.T)}.${w.ex ? '' : src}` : `${esc(st.city.n)} ${w.ex ? '예시 ' : ''}${deg(w.T)}. ${on.length ? on.map(k => say[k]).join(', ') : '따로 챙길 날씨는 아니에요'}.${w.ex ? '' : src}`; b = place; }
  $('wx').innerHTML = `<span>${x}</span>${b}`;
}
function scene() {
  if (!self.Scene) return; const m = W.sky(NM[peek] && peek), w = st.wx || {}, e = $('wx');
  $('today').style.setProperty('--bg', Scene.bg[m]);
  Scene.set($('air'), m, { amt: NM[peek] ? .7 : .35 + (w.mm || 0) / 3, wind: w.wd || 0, thunder: w.k >= 95, top: e.hidden ? 100 : e.offsetTop + e.offsetHeight });
}
/* 오늘 가는 곳과, 거기서 두고 오기 쉬운 물건. 숫자는 GenRank.com의 AI 답변에서 온다 */
function tip() {
  const t = st.trip, e = $('tip'), out = t.ph === 'out', left = $('go')?.scrollLeft || 0, W3 = G.watch(); offer = out ? G.pick(peek) : null;
  if (offer && PLACE[peek] && offer.p !== peek && W3.some(w => w.p === peek)) offer = null;      // 방금 누른 곳의 답을 먼저 보여 준다
  e.hidden = !out && !(t.ph === 'away' && W3.length); if (e.hidden) return;
  const chips = out ? `<div id="go" role="group" aria-labelledby="go-t"><span id="go-t">오늘 가는 곳</span>${Object.entries(PLACE).map(([p, [n]]) => `<button data-p="${p}" aria-pressed="${t.plan.includes(p)}">${n}</button>`).join('')}<button data-more aria-label="가는 곳 더 보기"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5L16 12L9 19"/></svg></button></div>` : '';
  let x;
  if (!G.data) x = G.note();
  else if (offer) {
    const o = offer, n = G.nameOf(o.k);
    x = `<div class="rec">${thumb(o.k)}<b>${n}도 챙길까요?</b><button class="up" data-t="up">올리기</button><button class="no" data-t="no" aria-label="${n} 안 챙김"><svg viewBox="0 0 20 20"><path d="M5 5l10 10M15 5L5 15"/></svg></button><p>${o.p ? G.cite(o.k, o.p) : G.told(o.k, o.w)}</p></div>`;
  } else if (W3.length) {
    const top = W3.find(w => w.p === peek) || W3[0];
    x = `<ul class="when">${[top, ...W3.filter(w => w !== top)].slice(0, out ? 1 : 3).map(w => `<li>${thumb(w.i.k)}<span>${PLACE[w.p][0]}에서 ${PLACE[w.p][1]}</span><b>${esc(w.i.n)} 확인</b></li>`).join('')}</ul><p>${G.cite(top.i.k, top.p)}</p>`;
  } else x = `<p class="stat"><span>${t.plan.length ? `${t.plan.map(p => PLACE[p][0]).join(', ')}에서 꺼낸다고 한 답이 열 편을 넘는 물건이 지금 진열장에는 없어요.` : '가는 곳을 누르면, 거기서 두고 오기 쉬운 물건을 알려 드려요.'}</span></p>`;
  const dry = out ? W.dryAt() : null, um = dry != null && t.items.some(i => i.k === 'umbrella' && !i.miss);
  e.innerHTML = chips + x + (G.data && G.net.state === 'old' ? G.note() : '') + (um ? `<p class="dry">${hourSay(dry)}에 그쳐요. 우산은 그 뒤에 두고 오기 쉬워요.</p>` : '');
  if (out) { $('go').scrollLeft = left; $('go').onscroll = goEnd; goEnd(); }
}
/* 가는 곳은 한 줄에 다 안 들어간다. 옆으로 미는 줄인 줄 모르거나 마우스를 쓰면 뒤의 곳을 못 누르니 단추를 둔다. 끝에서는 처음으로 */
const atEnd = g => g.scrollLeft + g.clientWidth >= g.scrollWidth - 4;
function goEnd() { const g = $('go'); if (!g?.clientWidth) return; const end = atEnd(g), b = g.querySelector('[data-more]'); b.classList.toggle('end', end); b.setAttribute('aria-label', end ? '가는 곳 처음으로' : '가는 곳 더 보기'); }
function goMore() { const g = $('go'); g.scrollTo({ left: atEnd(g) ? 0 : g.scrollLeft + g.clientWidth - 90, behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); }
/* 자판으로 옮긴 곳이 단추 밑이나 줄 밖에 남지 않게. 손가락과 마우스로 누를 때는 줄을 움직이지 않는다 */
function keepSeen({ target: c }) {
  if (!c.dataset.p || !c.matches(':focus-visible')) return;
  const g = $('go'), r = c.getBoundingClientRect(), over = r.right - g.querySelector('[data-more]').getBoundingClientRect().left, under = r.left - g.getBoundingClientRect().left;
  if (over > 0) g.scrollLeft += Math.ceil(over); else if (under < 0) g.scrollLeft += Math.floor(under);
}
function live() {
  const t = st.trip, e = $('live'), n = t.trail.length; e.hidden = t.ph !== 'away'; if (e.hidden) return;
  const row = (on, x, a) => `<i class="${on ? '' : 'no'}"></i><span>${x}</span>${a ? `<b>${a}</b>` : ''}`;
  e.innerHTML = !st.trk.on ? row(0, '지나온 길을 기록하면 찾기 쉬워져요', '켜기')
    : gps.err === 'no' ? row(0, '위치 사용이 막혀 있어요. 들른 곳은 직접 넣을 수 있어요')
    : gps.err === 'wait' ? row(0, '위치를 찾는 중이에요. 창가나 밖에서 더 잘 돼요')
    : row(1, n ? `길 기록 중. 마지막 ${timeSay(t.trail.at(-1)[0])}` : '첫 위치를 찾는 중이에요', n ? '지도' : '');
}

const btn = (id, x, on) => `<button class="b${on ? ' on' : ''}" data-b="${id}">${x}</button>`, back = '<button class="lk" data-b="undo">잘못 눌렀어요</button>';
/* 다 끝난 화면에서: 내일도 열게 하는 알림. 이미 넣었으면 다시 묻지 않는다 */
const last = undo => { const r = st.remind ? '' : '<button class="lk" data-b="remind">평일 아침에 알려 주기</button>'; return r && undo ? `<div class="pair">${r}${undo}</div>` : r + undo; };
/* 때마다 제목, 도움말, 단추 */
function words(t) {
  const all = T.ready(t).length, got = T.taken(t).length, miss = T.left(t).filter(i => !i.found).length;
  if (t.ph === 'out') {
    if (!all) return ['오늘은 빈손', '더하기를 눌러 물건을 올려 보세요.', ''];
    if (!got) return [`챙길 물건 ${cnt(all)}`, '', btn('go', '다 챙겼어요', 1)];
    return got < all ? [`${cnt(all - got)} 남았어요`, '', btn('some', `${cnt(got)}만 챙김`) + btn('go', '다 챙겼어요', 1)] : ['다 챙겼네요', '', btn('some', '나가기', 1)];
  }
  if (t.ph === 'away') return [`${cnt(got)} 들고 나갔어요`, t.seen ? `${timeSay(t.seen)}에 다 있는 것을 확인했어요. 없어진 물건은 누르면 지도로 찾아요.` : '자리에서 일어날 때 ‘지금 다 있어요’를 눌러 두면 찾을 곳이 줄어요.', btn('seen', '지금 다 있어요') + btn('home', '돌아왔어요', 1) + back];
  if (t.ph === 'back') {
    if (miss === got) return [got === 1 ? '가져왔나요?' : '다 가져왔나요?', got === 1 ? '' : '가져온 물건을 하나씩 눌러도 돼요.', btn('none', got === 1 ? '없어요' : '모두 없어요') + btn('all', got === 1 ? '가져왔어요' : '다 있어요', 1) + back];
    if (miss > 1) return [`${cnt(miss)} 남았어요`, '가져온 물건을 마저 누르세요.', btn('none', '나머지는 없어요') + btn('all', '다 있어요', 1) + back];
    return ['하나가 비었어요', `${josa(esc(T.left(t)[0].n), '이', '가')} 아직 안 돌아왔어요.`, btn('all', '여기 있어요') + btn('none', '지도로 찾기', 1) + back];
  }
  if (!miss) return [t.items.some(i => i.found) ? '모두 찾았어요' : `${cnt(got)} 그대로예요`, '오늘 기록에 남겼어요.', btn('again', '또 나가기', 1) + last(t.items.some(i => i.found) ? '' : back)];
  return [miss === 1 ? '하나를 두고 왔어요' : `${cnt(miss)}를 두고 왔어요`, '찾으면 지도에서 ‘여기서 찾았어요’를 눌러 주세요.', btn('again', '또 나가기') + btn('map', '지도로 찾기', 1) + last(t.items.some(i => i.found) ? '' : back)];
}

export function render() {
  if (T.roll()) { peek = ''; save(); }
  T.sync(W.need, W.why);
  const t = st.trip, out = t.ph === 'out', [h, p, b] = words(t);
  $('date').textContent = `${mdSay(t.date)} ${WD[weekday(t.date)]}요일`; if ($('title').textContent !== h) $('title').textContent = h;      // 바뀔 때만 화면 읽기가 말한다
  $('hint').textContent = p; $('btns').innerHTML = b;
  $('line').hidden = $('sky').hidden = $('wx').hidden = !out;
  if (out) skyBar(); else peek = '';
  care = {}; if (out || t.ph === 'away') for (const w of G.watch()) care[w.i.id] ??= w.p;
  /* 지하철 지갑은 AI 답변에 없어도 챙기라고 한다: 실제로 제일 많이 잃는 물건이라서(js/real.js) */
  if ((out || t.ph === 'away') && t.plan?.includes('subway')) { const w = t.items.find(i => i.k === 'wallet' && !i.miss && (out || i.got)); if (w) care[w.id] ??= 'subway'; }
  tip();
  const f = $('fact'); if (out) { const real = teaser(t.plan || []); f.innerHTML = real + G.fact(real ? ' <button class="tocmp" data-cmp>지하철 비교</button>' : ''); } else f.innerHTML = '';
  f.hidden = !f.innerHTML;
  live(); if (app.tab !== 'today') return; shelf(); scene();
}

function leave(all) {
  const go = () => { T.leave(st.trip, all); save(); render(); track(); };
  if (st.trk.asked || !navigator.geolocation) return go();
  let yes = false;
  sheet(`<h2>지나온 길을 기록할까요?</h2><p class="sub">없어진 물건이 생기면, 다닌 곳을 되짚어 찾을 때 씁니다. 안 켜도 들른 곳을 직접 넣어 찾을 수 있어요.</p>
    <ul class="plain"><li>앱이 화면에 떠 있는 동안만 기록돼요.</li><li>이 폰에만 남고, 30일 뒤 지워져요.</li></ul>
    <div class="two"><button class="b" data-a="x">기록 안 함</button><button class="b on" data-a="on">기록하기</button></div>`,
    { on: () => { yes = true; shut(); } }, () => { st.trk.asked = true; st.trk.on = yes; go(); });
}
/* 잃어버린 물건을 지도로 */
const huntLost = t => { const i = t.items.find(T.isLost); if (i) app.hunt(i, t); };

const acts = {
  go: () => { buzz('go'); leave(true); }, some: () => { buzz(T.taken(st.trip).length < T.ready(st.trip).length ? 'miss' : 'go'); leave(false); },
  seen: () => { T.seenAll(st.trip); if (st.trk.on) point(true); save(); render(); },
  home: () => { if (st.trk.on) point(true); T.arrive(st.trip); save(); track(); render(); },
  all: () => { T.finish(st.trip, true); save(); render(); },
  none: () => { buzz('miss'); T.finish(st.trip); save(); render(); huntLost(st.trip); },
  map: () => huntLost(st.trip),
  again: () => { T.fresh(); save(); render(); },
  remind: () => remindSheet(added => { if (!added) return; render(); toast('알림은 ‘내 물건’의 설정에서 다시 넣을 수 있어요.'); }),
  undo: () => { const t = st.trip; ({ away: T.unleave, back: T.unarrive, done: T.unfinish })[t.ph]?.(t); save(); track(); render(); }
};
export function init() {
  $('btns').onclick = e => { const b = e.target.closest('[data-b]'); if (b) { hush(); acts[b.dataset.b](); } };
  const tap = e => {
    const g = e.target.closest('.it'); if (!g) return; hush();
    const t = st.trip, i = t.items.find(x => x.id === +g.dataset.id);
    if ('plus' in g.dataset) return addSheet(true, id => { dropped = id; render(); });
    if (i.miss) { const l = T.lostNow().find(l => l.item.n === i.n); return app.hunt(l.item, l.trip); }
    if (t.ph === 'out') i.got = !i.got;
    else if (t.ph === 'away' && i.got) return app.hunt(i, t);
    else if (t.ph === 'back' && i.got) { i.home = !i.home; if (!T.left(t).length) T.finish(t); else if (T.left(t).length === 1 && T.taken(t).length > 1) buzz('miss'); }     // 빈자리 하나가 붉어지는 순간
    else if (t.ph === 'done' && T.isLost(i)) return app.hunt(i, t);
    else return;
    save(); render();
  };
  $('shelf').onclick = tap; $('shelf').onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { const id = e.target.dataset?.id; e.preventDefault(); tap(e); $('shelf').querySelector(`[data-id="${id}"]`)?.focus(); } };
  $('sky').onclick = e => {
    const k = e.target.closest('[data-c]')?.dataset.c; if (!k) return;
    if (k === 'late') return homeSheet();
    const on = W.flip(k); peek = on ? k : ''; render(); $('sky').querySelector(`[data-c="${k}"]`)?.focus();
  };
  $('wx').onclick = e => {
    const a = e.target.closest('[data-w]')?.dataset.w;
    if (a === 'auto') { W.autoAll(); peek = ''; render(); }
    if (a === 'again') W.refresh(true);
    if (a === 'place') placeSheet(render);
  };
  $('tip').onclick = e => {
    if (e.target.closest('[data-again]')) { G.net.state = 'wait'; G.load(render).then(render, render); return render(); }
    if (e.target.closest('[data-more]')) return goMore();
    const p = e.target.closest('[data-p]')?.dataset.p;
    if (p) { peek = T.go(p) ? p : ''; save(); render(); return $('go').querySelector(`[data-p="${p}"]`)?.focus({ preventScroll: true }); }
    const a = e.target.closest('[data-t]')?.dataset.t, o = offer; if (!a || !o) return;
    (st.trip.asked ??= []).push(o.w);
    if (a === 'no') st.skip.push(o.w + o.k);
    else { const x = { id: st.next++, n: G.nameOf(o.k), k: o.k, w: o.p ? 'always' : o.w }; st.things.push(x); dropped = x.id; toast(`${josa(x.n, '을', '를')} 오늘 진열장과 내 물건에 넣었어요.`); }
    save(); render();
  };
  $('tip').addEventListener('focusin', keepSeen);
  $('fact').onclick = e => { if (e.target.closest('[data-cmp]')) compareSheet(); };
  $('live').onclick = () => { if (!st.trk.on) { st.trk.on = st.trk.asked = true; save(); track(); } else if (st.trip.trail.length) app.show('map'); };
  new ResizeObserver(() => { const e = $('stand'); if (e.clientWidth && (Math.abs(e.clientWidth - W0) > 1 || Math.abs(e.clientHeight - H0) > 1)) { shelf(); scene(); } }).observe($('stand'));
}
/* 늦은 귀가: 돌아올 시각을 바꾸면 그때까지의 날씨로 다시 고른다 */
function homeSheet() {
  const set = v => { st.home = v; save(); shut(); render(); };
  sheet(`<h2>몇 시쯤 돌아오나요?</h2><p class="sub">지금부터 그때까지의 날씨를 봅니다.</p>
    <div class="chips">${['18:00', '20:00', '22:00', '00:00'].map(v => `<button data-a="t" data-v="${v}" aria-pressed="${v === st.home}">${v === '00:00' ? '밤 12시' : hourSay(v.slice(0, 2))}</button>`).join('')}</div>
    <label class="row">다른 시각<input type="time" id="hm" value="${st.home}"></label><div class="two"><button class="b on" data-a="ok">이 시각으로</button></div>`,
    { t: b => set(b.dataset.v), ok: () => set($('hm').value || st.home) });
}
