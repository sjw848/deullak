/* 날씨 지역 고르기: 내 위치를 따라가거나, 시·군을 직접 고른다 */
import { st, $, esc } from './store.js';
import * as R from './region.js';
import { setCity, follow } from './weather.js';
import { sheet, shut } from './sheet.js';

export function placeSheet(done) {
  const by = st.city.by; let ok = false;
  sheet(`<h2>어느 지역 날씨로 볼까요?</h2>
    <p class="sub" id="pl-n" role="status">${by === 'gps' ? `지금 ${esc(st.city.n)}, 다니는 곳을 따라가고 있어요.` : by === 'pick' ? `지금은 직접 고른 ${esc(st.city.n)} 날씨예요.` : '아직 고르지 않아서 서울 날씨를 보여 드려요.'}</p>
    <div class="two"><button class="b on" data-a="me">내 위치 따라가기</button></div>
    <p class="sub small">다른 지역에 가면 날씨도 저절로 바뀌어요. 날씨 서버에는 지금 있는 자리가 아니라 지역만 알려요.</p>
    <h3>직접 고르기</h3><input type="text" class="wide" id="pl-q" placeholder="시나 군 이름, 예: 전주" aria-label="시나 군 이름" autocomplete="off" enterkeyhint="search">
    <div class="chips" id="pl-l"></div>`,
    {
      me: b => { b.disabled = true; note('내 위치를 찾는 중이에요.'); follow().then(end, () => { b.disabled = false; note('위치를 쓸 수 없어요. 아래에서 지역을 골라 주세요.', 1); }); },
      go: b => { const g = R.find(b.dataset.q)[+b.dataset.i]; setCity(g.n, g.la, g.ln, 'pick'); end(); }
    }, () => { if (ok) return; ok = true; });
  const end = () => { if (ok) return; ok = true; shut(); done(); };
  const note = (x, hot) => { const e = $('pl-n'); if (e) { e.textContent = x; e.classList.toggle('hot', !!hot); } };
  const list = () => {
    const q = $('pl-q').value.trim(), l = R.find(q);
    $('pl-l').innerHTML = l.length ? l.map((g, i) => `<button data-a="go" data-q="${esc(q)}" data-i="${i}" aria-pressed="${st.city.by === 'pick' && g.n === st.city.n}">${esc(g.n)}${q && !g.n.startsWith(g.p) ? `<small>${g.p}</small>` : ''}</button>`).join('') : '<p class="sub">그런 이름의 시나 군이 없어요. 가까운 큰 도시로 찾아보세요.</p>';
  };
  R.load().then(() => { if (!$('pl-q')) return; list(); $('pl-q').oninput = list; $('pl-q').onkeydown = e => { if (e.key === 'Enter') $('pl-l').querySelector('button')?.click(); }; }, () => { const e = $('pl-l'); if (e) e.innerHTML = '<p class="sub">지역 목록을 받지 못했어요. 잠시 뒤에 다시 열어 주세요.</p>'; });
}
