/* 물건을 어디서 꺼내 쓰나. GenRank.com의 AI 답변에서 센 숫자로만 정한다. 화면과 상관없다(scripts/test.mjs로 시험한다).

   꺼내 쓴 곳에 두고 오기 쉽다고 보고, 찾기 지도의 순서와 나가기 전 알림을 이 숫자로 만든다.
   질문이 바로 그 물건을 물은 답변만 묶는다. 무선 충전 거치대 답변은 보조배터리로 치지 않는다. */
export const MIN = 10;                                             // 이보다 적게 나온 이야기로는 권하지 않는다

/* 곳: 이름, 떠날 때 하는 말, 지도에 적은 이름을 알아보는 말 */
export const PLACE = {
  subway: ['지하철', '내릴 때', /지하철|전철/], bus: ['버스', '내릴 때', /버스/], cafe: ['카페', '일어날 때', /카페|커피/],
  office: ['회사', '나올 때', /회사|사무실|직장/], school: ['학교', '나올 때', /학교|강의실|학원/], library: ['도서관', '일어날 때', /도서관|독서실/],
  car: ['차', '내릴 때', /택시|차$/], gym: ['헬스장', '나올 때', /헬스|체육관/], plane: ['비행기', '내릴 때', /비행기|공항/],
  hill: ['산·캠핑장', '떠날 때', /산$|캠핑/], sea: ['바다·수영장', '떠날 때', /바다|해변|수영장/]
};
export const placeOf = name => Object.keys(PLACE).find(p => PLACE[p][2].test(name || '')) || '';

const KIND = [['earbuds', /이어폰|헤드폰/], ['battery', /배터리/], ['book', /리더기/], ['glasses', /선글라스/], ['cream', /선크림|선스틱/], ['lipbalm', /립밤/], ['gloves', /장갑/], ['scarf', /머플러|스카프/], ['hat', /볼캡|모자/], ['wallet', /지갑/], ['bag', /백팩|가방|핸드백|토트백|크로스백|명품백/]];
export const kindOf = text => KIND.find(k => k[1].test(text))?.[0] || '';
const SAME = { card: 'wallet' };
export const CALL = { earbuds: '이어폰·헤드폰', battery: '보조배터리', book: '전자책 리더기', glasses: '선글라스', cream: '선크림', lipbalm: '립밤', gloves: '장갑', scarf: '목도리', hat: '모자', wallet: '지갑', bag: '가방' };

/* 물건마다 답변 수와 곳마다 말한 답, 가장 많이 나온 질문을 모은다 */
export function table(data) {
  const o = {};
  for (const [slug, q] of Object.entries(data?.questions || {})) {
    const k = kindOf(q.text); if (!k || !q.places) continue;
    const x = o[k] ??= { answers: 0, at: {}, qs: [] }; x.answers += q.answers; x.qs.push(slug); (x.asks ??= []).push(q.text);
    for (const p in PLACE) {
      const [n, of] = q.places[p] || [0, q.answers], a = x.at[p] ??= { n: 0, of: 0, top: 0, slug: '' };
      a.n += n; a.of += of; if (n > a.top) { a.top = n; a.slug = slug; }
    }
  }
  return o;
}
/* 물건 k를 곳 p에서 쓴다고 한 답: {n, of, slug}. 잰 적 없는 물건이거나 한 편도 없으면 null */
export const use = (tb, k, p) => { const a = tb[SAME[k] || k]?.at[p]; return a?.n ? a : null; };
export const measured = (tb, k) => !!tb[SAME[k] || k];
/* 많이 꺼내는 곳부터 */
export const spots = (tb, k) => Object.entries(tb[SAME[k] || k]?.at || {}).filter(([, a]) => a.n).sort((a, b) => b[1].n / b[1].of - a[1].n / a[1].of).map(([p, a]) => ({ p, ...a }));
/* 내 물건을 셋으로 나눈다: 곳이 다섯 편 이상 나온 것(보여 주기), 재기는 했지만 모자란 것, 재지 않는 것. 권하기는 MIN부터 */
export const SHOW = 5;
export function sort(tb, things) {
  const on = [], few = [], off = [];
  for (const x of things) { const s = spots(tb, x.k).find(s => s.n >= SHOW); if (s) on.push({ x, s }); else (measured(tb, x.k) ? few : off).push(x); }
  return { on, few, off };
}
/* 찾기 지도에서 더해 줄 무게 0~3: 가장 많이 꺼내는 곳이 3 */
export function pull(tb, k, name) {
  const a = use(tb, k, placeOf(name)), l = spots(tb, k); return a && l[0].n >= MIN ? 3 * (a.n / a.of) / (l[0].n / l[0].of) : 0;
}
/* 가는 곳마다, 진열장 물건 가운데 거기서 가장 많이 꺼내는 것 하나 */
export const watch = (tb, plan, items) => plan.flatMap(p => {
  const l = items.map(i => ({ i, p, u: use(tb, i.k, p) })).filter(x => x.u?.n >= MIN).sort((a, b) => b.u.n / b.u.of - a.u.n / a.u.of);
  return l.length ? [l[0]] : [];
});
/* 가는 곳에서 많이 꺼내는데 아직 없는 물건 */
export const missing = (tb, plan, have) => plan.flatMap(p => Object.keys(tb).filter(k => !have.has(k)).map(k => ({ p, k, u: use(tb, k, p) })).filter(x => x.u?.n >= MIN)).sort((a, b) => b.u.n / b.u.of - a.u.n / a.u.of);
