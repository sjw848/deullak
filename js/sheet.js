/* 아래에서 올라오는 창과 알림 */
import { $ } from './store.js';

const box = $('sheet'); let act = {}, closed = null;
/* html 안의 data-a="이름" 단추를 누르면 acts.이름(단추)을 부른다 */
export function sheet(html, acts = {}, onClose) {
  act = acts; closed = onClose || null;
  box.innerHTML = `<div class="in">${html}</div>`; box.scrollTop = 0;
  const h = box.querySelector('h2'); if (h) { h.id = 'sheet-h'; h.tabIndex = -1; h.autofocus = true; box.setAttribute('aria-labelledby', 'sheet-h'); }
  if (!box.open) box.showModal();
  return box;
}
export function shut() { if (!box.open) return; const f = closed; closed = null; box.close(); box.innerHTML = ''; f?.(); }
box.addEventListener('click', e => {
  if (e.target === box) return shut();
  const b = e.target.closest('[data-a]'); if (!b) return;
  if (b.dataset.a === 'x') return shut();
  act[b.dataset.a]?.(b);
});
/* 뒤로 가기나 Esc로 닫힌 때 */
box.addEventListener('close', () => { if (box.open) return; const f = closed; closed = null; box.innerHTML = ''; f?.(); });

/* 알림은 단추가 없는 자리에 띄우고, 누르거나 화면이 바뀌면 닫는다 */
let t = 0;
export function toast(x, low) { const e = $('toast'); e.textContent = x; e.className = low ? 'low' : ''; e.hidden = false; clearTimeout(t); t = setTimeout(hush, 4500); }
export const hush = () => { $('toast').hidden = true; };
$('toast').onclick = hush;
