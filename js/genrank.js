/* GenRank.com의 AI 답변에서 센 숫자. 답변 원문은 앱에 없다.
   무엇을 권할지는 그 날씨나 그 곳을 말한 답변의 비율로 정하고, 10편이 안 되면 권하지 않는다.

   자료의 상태(net.state)와 화면에 하는 말
   wait 받는 중 / slow 3초 넘게 걸림 / ok / old 못 받아서 지난번에 받아 둔 자료 / bad 못 받았고 받아 둔 것도 없음 */
import { st } from './store.js';
import { ART, guess } from './art.js';
import { cond } from './weather.js';
import * as U from './use.js';

const SITE = 'https://www.genrank.com/ko-kr/';
export const PAIR = { battery: 'battery', cable: 'battery', earbuds: 'earbuds', phone: 'phone', lipbalm: 'lipbalm', cream: 'cream', glasses: 'glasses', book: 'book', wallet: 'wallet', bag: 'wallet', gloves: 'hat', hat: 'hat', scarf: 'hat' };
export const GROUP = { battery: '충전기·보조배터리', earbuds: '이어폰·헤드폰', phone: '휴대폰 액세서리', lipbalm: '립 메이크업', cream: '선크림', glasses: '안경·선글라스', book: '전자책 리더기', wallet: '가방·지갑', hat: '패션 잡화' };
const FIT = { rain: ['bag'], cold: ['scarf', 'hat', 'gloves'], dry: ['lipbalm', 'cream'], sun: ['glasses', 'cream', 'hat'], late: ['earbuds', 'battery', 'book', 'bag'] };
const TOLD = { rain: '비, 방수', cold: '추운 날', dry: '건조한 날', sun: '햇볕, 자외선', late: '하루 종일, 출퇴근', always: '휴대' };
export const nameOf = k => k === 'glasses' ? '선글라스' : ART[k].n;

export let data = null, tb = {};
export const net = { state: 'wait' };
const KEEP = 'deullak-genrank';
const put = (d, state) => { data = d; tb = U.table(d); net.state = state; return d; };
let busy = null;
/* 받는 중에 또 부르면 같은 요청을 기다린다. onSlow는 3초가 지나도 안 오면 한 번 부른다 */
export function load(onSlow) {
  if (net.state === 'ok') return Promise.resolve(data);
  return busy ??= (async () => {
    const t = setTimeout(() => { if (!data) { net.state = 'slow'; onSlow?.(); } }, 3000);
    try {
      const r = await fetch('data/genrank.json', { signal: AbortSignal.timeout(9000) }); if (!r.ok) throw Error(r.status);
      const d = await r.json(); if (!d.all?.answers || !Object.keys(d.questions || {}).length) throw Error('빈 자료');
      try { localStorage.setItem(KEEP, JSON.stringify(d)); } catch { /* 저장이 꽉 차도 이번에는 쓸 수 있다 */ }
      return put(d, 'ok');
    } catch (e) {
      let d = data; try { d ||= JSON.parse(localStorage.getItem(KEEP)); } catch { /* 받아 둔 것 없음 */ }
      if (d?.all?.answers) return put(d, 'old');
      net.state = 'bad'; throw e;
    } finally { clearTimeout(t); busy = null; }
  })();
}
/* 자료가 온전하지 않을 때 화면에 보일 말. ok면 빈 글 */
export const status = () => ({
  wait: 'AI 답변 자료를 받는 중이에요.', slow: 'AI 답변 자료가 늦어지고 있어요. 챙기기는 먼저 하셔도 돼요.',
  old: `새 자료를 받지 못해 지난번 자료(${data ? weeks() : ''})로 보여 드려요.`, bad: 'AI 답변 자료를 받지 못했어요. 챙기기와 지도는 그대로 돼요.'
})[net.state] || '';
export const again = '<button class="lk" data-again>다시 받기</button>';
export const note = () => status() && `<p class="stat" role="status"><span>${status()}</span>${net.state === 'old' || net.state === 'bad' ? again : ''}</p>`;
const dot = d => `${+d.slice(5, 7)}.${+d.slice(8)}`;
export const weeks = () => `${dot(data.from)}~${dot(data.to)} 주`;
export const link = (g, x) => `<a href="${SITE}${g ? 'c/' + data.categories[g] : ''}" target="_blank" rel="noopener">${x}</a>`;
export const num = n => n.toLocaleString('ko');

/* "AI의 패션 잡화 답변 463편 중 71편에 '추운 날' 이야기" */
export function told(k, w) {
  const g = PAIR[k], x = data?.groups[g], c = x?.topics[w === 'always' ? 'carry' : w];
  return c >= 10 ? `AI의 ${GROUP[g]} 답변 ${num(x.answers)}편 중 ${num(c)}편에 ‘${TOLD[w]}’ 이야기. 출처 ${link(g, 'GenRank.com')}, ${weeks()}` : '';
}
/* 근거가 된 질문의 GenRank.com 페이지 */
export const askLink = (slug, x) => `<a href="${SITE}q/${slug}" target="_blank" rel="noopener">${x}</a>`;
export const callOf = k => U.CALL[k === 'card' ? 'wallet' : k];
/* "AI의 보조배터리 답변 174편 중 80편이 비행기 이야기" */
export const cite = (k, p) => { const u = U.use(tb, k, p); return u ? `AI의 ${callOf(k)} 답변 ${num(u.of)}편 중 <b>${num(u.n)}편</b>이 ‘${U.PLACE[p][0]}’ 이야기를 했어요. 출처 ${askLink(u.slug, 'GenRank.com')}, ${weeks()}` : ''; };
/* 찾기 지도의 순서를 무엇으로 정했는지. 자료가 없으면 없다고 말한다 */
export function basis(k, stops) {
  if (!data) return note();
  if (!U.measured(tb, k)) return '<p class="sub gr">이 물건은 GenRank.com이 재지 않아서, 머문 시간과 전에 찾은 곳으로만 순서를 정했어요.</p>';
  const l = stops.map(s => ({ s, u: U.use(tb, k, U.placeOf(s.n)) })).filter(x => x.u).sort((a, b) => b.u.n - a.u.n);
  if (!l.length) return `<p class="sub gr">들른 곳 가운데 AI가 ${callOf(k)} 답변에서 말한 곳이 없어요. 머문 시간으로 순서를 정했어요.</p>`;
  return `<p class="sub gr"><b>꺼내 쓴 곳부터 찾아요.</b> ${cite(k, U.placeOf(l[0].s.n))}</p>${net.state === 'old' ? note() : ''}`;
}
/* 물건 찾기 지도에 보이는 사실: AI는 들고 나가라고만 하고, 잃어버린 뒤는 말하지 않는다 */
export const gap = () => { const o = data?.all.outside; return o ? `<div class="gap2"><p><b>${num(o.n)}</b><span>밖에서 쓰라고 한<br>AI 답변</span></p><p class="z"><b>${num(o.find)}</b><span>그중 잃어버렸을 때<br>찾는 법을 말한 답</span></p></div><p class="sub">출처 ${link('', 'GenRank.com')}, ${weeks()}. 들고 다니는 물건 답변 ${num(data.all.answers)}편에서 셌어요.</p>` : note(); };
/* 오늘 권할 물건 하나. first는 방금 누른 날씨 탭이나 곳 */
export function pick(first) {
  const t = st.trip; if (!data || t?.ph !== 'out') return null;
  const c = cond(), have = new Set([...st.things.flatMap(x => [x.k, guess(x.n)])]), l = [], ok = (w, k) => !t.asked?.includes(w) && !st.skip.includes(w + k) && !have.has(k);
  for (const w in FIT) if (c[w]) for (const k of FIT[w]) {
    const g = data.groups[PAIR[k]], n = g?.topics[w] || 0;
    if (n >= U.MIN && ok(w, k)) l.push({ w, k, r: n / g.answers + (w === first ? 3 : 0) + (w === 'late' ? 0 : 1) });
  }
  for (const m of U.missing(tb, t.plan || [], have)) if (ok(m.p, m.k)) l.push({ w: m.p, p: m.p, k: m.k, r: m.u.n / m.u.of + (m.p === first ? 3 : 1.5) });
  return l.sort((a, b) => b.r - a.r)[0] || null;
}
/* 가는 곳마다 확인할 물건 하나씩 */
export const watch = () => U.watch(tb, st.trip.plan || [], st.trip.items.filter(i => !i.miss && (st.trip.ph === 'out' || i.got)));
