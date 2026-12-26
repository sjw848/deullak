/* 기록: 못 찾은 물건, 달력, 자주 두고 오는 것 */
import { st, save, $, esc, josa, dayKey, mdSay, spanSay, WD, weekday } from './store.js';
import * as T from './trip.js';
import { thumb } from './art.js';
import { app } from './app.js';
import { remindSheet } from './extra.js';
import { buzz } from './feel.js';

let y, m, sel = null, undo = null;      // undo: 방금 ‘벌써 찾았어요’로 내린 카드. 다른 탭에 다녀오기 전까지 되돌릴 수 있다
const lostIn = t => t.items.filter(i => i.got && !i.home);

export function render() {
  if (app.tab !== 'log') return;
  const now = dayKey(), [ny, nm] = now.split('-').map(Number); y ??= ny; m ??= nm;
  const R = T.records(), miss = T.lostNow(), by = {}; for (const t of R) (by[t.date] ??= []).push(t);
  $('lg-t').textContent = `${y === ny ? '' : `${y}년 `}${m}월 기록`; $('lg-n').disabled = y === ny && m === nm;

  const cards = miss.map((l, i) => `<div class="miss">${thumb(l.item.k)}<div><b>${esc(l.item.n)}</b><span>${mdSay(l.trip.date)}에 두고 옴</span></div><button class="b on" data-h="${i}">지도로 찾기</button><button class="lk" data-f="${i}">벌써 찾았어요</button></div>`);
  if (undo) cards.splice(undo.at, 0, `<div class="stat"><span role="status">${esc(josa(undo.item.n, '을', '를'))} 찾은 것으로 적었어요.</span><button class="lk" data-u>되돌리기</button></div>`);
  $('lg-m').innerHTML = cards.join('');

  const days = new Date(y, m, 0).getDate(), p = n => String(n).padStart(2, '0'); let c = [...WD].map(d => `<span>${d}</span>`).join('') + '<i></i>'.repeat(new Date(y, m - 1, 1).getDay());
  for (let d = 1; d <= days; d++) {
    const k = `${y}-${p(m)}-${p(d)}`, ts = by[k] || [], l = ts.flatMap(lostIn), open = l.some(i => !i.found);
    c += `<button data-d="${k}" class="${ts.length ? l.length ? open ? 'lost' : 'fnd' : 'ok' : ''}" ${ts.length ? '' : 'disabled'} aria-pressed="${sel === k}" aria-label="${d}일${l.length ? `, ${esc(l.map(i => i.n).join(', '))} 두고 옴` : ts.length ? ', 모두 가져옴' : ''}">${d}${l.length ? thumb((l.find(i => !i.found) || l[0]).k) : '<u></u>'}</button>`;
  }
  $('lg-c').innerHTML = c;
  const ts = by[sel] || [];
  $('lg-d').innerHTML = ts.length ? ts.map(t => { const l = lostIn(t); return `<div class="trip"><b>${mdSay(t.date)} ${spanSay(t.tout, t.tback || t.tout)}</b><ul>${T.taken(t).map(i => `<li class="${l.includes(i) ? i.found ? 'fnd' : 'no' : ''}">${thumb(i.k)}${esc(i.n)}${l.includes(i) ? `<small>${i.found ? `${esc(i.found.n || '')}${i.found.n ? '에서 ' : ''}찾음` : '못 찾음'}</small>` : ''}</li>`).join('')}</ul></div>`; }).join('')
    : R.length ? '<p class="sub">날짜를 누르면 그날 챙긴 물건이 나와요.</p>' : `<p class="sub">아직 기록이 없어요. 오늘 물건을 챙겨 나갔다가 돌아오면 여기에 하루씩 쌓여요.</p>
      <div class="two"><button class="b on" data-go="today">챙기러 가기</button>${st.remind ? '' : '<button class="b" data-go="remind">아침 알림 받기</button>'}</div>`;

  /* 자주 두고 온 것: 그 물건을 찾은 장소만 센다 */
  const th = Object.create(null), wd = Array(7).fill(0); let n = 0;
  for (const t of R) for (const i of lostIn(t)) { n++; wd[weekday(t.date)]++; const o = th[i.n] ??= { n: i.n, k: i.k, c: 0, at: Object.create(null) }; o.c++; if (i.found?.n) o.at[i.found.n] = (o.at[i.found.n] || 0) + 1; }
  const top = Object.values(th).filter(o => o.c > 1).sort((a, b) => b.c - a.c).slice(0, 3), mx = Math.max(...wd), dy = wd.flatMap((v, i) => v === mx ? [WD[i]] : []);
  $('lg-o').innerHTML = !top.length ? '' : `<h2>자주 두고 오는 것</h2><ul class="often">${top.map(o => { const a = Object.entries(o.at).sort((a, b) => b[1] - a[1])[0]; return `<li>${thumb(o.k)}<div><b>${esc(o.n)} ${o.c}번</b><span>${a ? `${esc(a[0])}에서 ${a[1]}번 찾았어요` : '아직 찾은 곳이 없어요'}</span></div></li>`; }).join('')}</ul>${n > 2 && mx > 1 && dy.length < 3 ? `<p>${dy.join('·')}요일에 가장 많았어요(${mx}번).</p>` : ''}`;
}
export const reset = () => { y = m = undefined; sel = undo = null; };
export function init() {
  const move = d => { m += d; if (m < 1) { m = 12; y--; } if (m > 12) { m = 1; y++; } sel = null; render(); };
  $('lg-p').onclick = () => move(-1); $('lg-n').onclick = () => move(1);
  $('lg-c').onclick = e => { const k = e.target.closest('[data-d]')?.dataset.d; if (k) { sel = sel === k ? null : k; render(); } };
  $('lg-d').onclick = e => { const g = e.target.closest('[data-go]')?.dataset.go; if (g === 'today') app.show('today'); if (g === 'remind') remindSheet(); };
  $('lg-m').onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    if ('u' in b.dataset) { delete undo.item.found; undo = null; save(); return render(); }
    const at = +(b.dataset.h ?? b.dataset.f), l = T.lostNow()[at]; if (b.dataset.h) return app.hunt(l.item, l.trip);
    buzz('found'); T.found(l.trip, l.item, null); undo = { item: l.item, at }; save(); render();
  };
}
