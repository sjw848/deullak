/* GenRank.com의 AI 답변에서 센 숫자. 답변 원문은 앱에 없다.
   무엇을 권할지는 그 날씨를 말한 답변의 비율로 정하고, 10편이 안 되면 권하지 않는다. */
import { st } from './store.js';
import { ART, guess } from './art.js';
import { cond } from './weather.js';

const SITE = 'https://www.genrank.com/ko-kr/';
export const PAIR = { battery: 'battery', cable: 'battery', earbuds: 'earbuds', phone: 'phone', lipbalm: 'lipbalm', cream: 'cream', glasses: 'glasses', book: 'book', wallet: 'wallet', bag: 'wallet', gloves: 'hat', hat: 'hat', scarf: 'hat' };
export const GROUP = { battery: '충전기·보조배터리', earbuds: '이어폰·헤드폰', phone: '휴대폰 액세서리', lipbalm: '립 메이크업', cream: '선크림', glasses: '안경·선글라스', book: '전자책 리더기', wallet: '가방·지갑', hat: '패션 잡화' };
const FIT = { rain: ['bag'], cold: ['scarf', 'hat', 'gloves'], dry: ['lipbalm', 'cream'], sun: ['glasses', 'cream', 'hat'], late: ['earbuds', 'battery', 'book', 'bag'] };
const TOLD = { rain: '비, 방수', cold: '추운 날', dry: '건조한 날', sun: '햇볕, 자외선', late: '하루 종일, 출퇴근', always: '휴대' };
export const nameOf = k => k === 'glasses' ? '선글라스' : ART[k].n;

export let data = null, bad = false;
export async function load() {
  if (data) return data;
  try { const r = await fetch('data/genrank.json', { signal: AbortSignal.timeout(9000) }); if (!r.ok) throw Error(r.status); const d = await r.json(); if (!d.all?.answers) throw Error('빈 자료'); bad = false; return data = d; }
  catch (e) { bad = true; throw e; }
}
const dot = d => `${+d.slice(5, 7)}.${+d.slice(8)}`;
export const weeks = () => `${dot(data.from)}~${dot(data.to)} 주`;
export const link = (g, x) => `<a href="${SITE}${g ? 'c/' + data.categories[g] : ''}" target="_blank" rel="noopener">${x}</a>`;
export const num = n => n.toLocaleString('ko');

/* "AI의 패션 잡화 답변 463편 중 71편에 '추운 날' 이야기" */
export function told(k, w) {
  const g = PAIR[k], x = data?.groups[g], c = x?.topics[w === 'always' ? 'carry' : w];
  return c >= 10 ? `AI의 ${GROUP[g]} 답변 ${num(x.answers)}편 중 ${num(c)}편에 ‘${TOLD[w]}’ 이야기. 출처 ${link(g, 'GenRank.com')}, ${weeks()}` : '';
}
/* 물건 찾기 지도에 보이는 사실: AI는 사는 것까지만 알려 주고, 잃어버린 뒤는 거의 말하지 않는다 */
export const gap = () => data ? `AI에게 물건을 추천받은 답변 ${num(data.all.answers)}편 중, 잃어버렸을 때 찾는 법을 말한 답은 <b>${num(data.all.topics.find)}편</b>${data.all.topics.find < data.all.answers * .01 ? '뿐이에요' : '이에요'}. 출처 ${link('', 'GenRank.com')}, ${weeks()}` : '';
/* 오늘 권할 물건 하나. first는 방금 켠 탭 */
export function pick(first) {
  const t = st.trip; if (!data || t?.ph !== 'out') return null;
  const c = cond(), have = new Set([...st.things.flatMap(x => [x.k, guess(x.n)])]), l = [];
  for (const w in FIT) if (c[w] && !t.asked?.includes(w)) for (const k of FIT[w]) {
    const g = data.groups[PAIR[k]], n = g?.topics[w] || 0;
    if (n >= 10 && !have.has(k) && !st.skip.includes(w + k)) l.push({ w, k, r: n / g.answers + (w === first ? 2 : 0) + (w === 'late' ? 0 : 1) });
  }
  return l.sort((a, b) => b.r - a.r)[0] || null;
}
