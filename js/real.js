/* 실제로 무엇을 많이 잃나. 서울교통공사가 발표한 2025년 유실물 통계(2026년 3월 보도)와 서울시의 유실물센터 안내를 옮겨 적었다.
   AI 답변에서 센 숫자와 섞지 않고 나란히 놓기만 한다. 해마다 바뀌므로 해와 출처를 함께 보인다. 1~8호선 이야기다. */
import { esc, josa } from './store.js';

export const SUBWAY = {
  year: 2025, total: 167738,
  top: [['wallet', '지갑', 36387], ['', '옷', 27226], ['bag', '가방', 20662], ['', '휴대전화', 19966]],
  src: 'https://www.heraldk.com/article/2026032417174638373',
  centers: [['1·2호선', '시청센터', '02-6110-1122'], ['3·4호선', '충무로센터', '02-6110-3344'], ['5·8호선', '왕십리센터', '02-6311-6765'], ['6·7호선', '태릉센터', '02-6311-6766']],
  hotline: '1577-1234',
  guide: 'https://mediahub.seoul.go.kr/archives/2018791',          // 센터 전화와 여는 시간, 경찰민원24 등록
  keep: 'https://news.seoul.go.kr/traffic/archives/510059',         // 일주일 뒤 경찰서로 넘긴다
  korail: '1544-7788'                                                // 1호선의 서울역~청량리 밖
};
const at = (tb, k) => tb[k]?.at.subway || null;          // 0편도 값이다. 묻지 않은 물건만 null
export const rows = tb => [...SUBWAY.top.map(([k, n, real]) => ({ k, n, real, ai: at(tb, k) })), { k: 'earbuds', n: '이어폰', real: null, ai: at(tb, 'earbuds') }];
/* 지갑 답이 어느 질문에서 나왔는지. 질문이 하나면 그 말과 주소를, 여럿이면 주소 없이 개수를 말한다 */
export function walletAsk(tb) {
  const w = tb.wallet, n = w?.qs?.length || 0, said = n === 1 && w.asks ? w.asks[0].replace(/\s*추천해\s*줘[?.]?$/, '') : '';
  return { n, said, slug: n === 1 ? w.qs[0] : '', noun: said.match(/\S*지갑/)?.[0] || '지갑' };
}
export function headline(tb) {
  const a = at(tb, 'wallet'); if (!a?.of) return '';
  const q = walletAsk(tb), from = q.said ? `AI에게 ‘${q.said}’${josa(q.said, '을', '를').slice(q.said.length)} 물은 답 ${a.of}편` : q.n > 1 ? `AI에게 지갑을 물은 질문 ${q.n}개의 답 ${a.of}편` : `AI가 지갑을 추천한 답 ${a.of}편`;
  return a.n ? `${from} 중 지하철 얘기는 ${a.n}편${a.n * 10 < a.of ? '뿐' : ''}이에요.` : `${from}에는 지하철 얘기가 한 번도 없어요.`;
}
/* 경찰민원24의 주운 물건 검색 */
export const POLICE = 'https://minwon24.police.go.kr/cvlcpt/cvlcptAply.do?cvlcptId=MW-201';
/* 실제로 접수된 수와 AI 답변에서 센 수를 나란히. 둘은 단위가 달라 막대를 칸마다 따로 잰다 */
export function compare(tb) {
  const r = rows(tb), mr = Math.max(...r.map(x => x.real || 0)), ma = Math.max(...r.map(x => x.ai ? x.ai.n / x.ai.of : 0)), num = n => n.toLocaleString('ko');
  const bar = v => `<i aria-hidden="true"><u style="width:${(v * 100).toFixed(1)}%"></u></i>`;
  /* 센 숫자를 누르면 GenRank.com의 그 질문이 열린다. 질문이 여럿이면 가장 많이 말한 질문 */
  const asked = (x, say) => { const s = (x.k === 'wallet' && walletAsk(tb).slug) || x.ai.slug; return s ? `<a href="https://www.genrank.com/ko-kr/q/${s}" target="_blank" rel="noopener">${say}</a>` : say; };
  return `<table class="cmp"><thead><tr><td></td><th scope="col">실제 접수<small>${SUBWAY.year}년 서울 지하철</small></th><th scope="col">AI 답변<small>‘지하철’을 말한 답</small></th></tr></thead><tbody>${r.map(x => `<tr${x.k === 'wallet' ? ' class="hot"' : ''}><th scope="row">${x.n}</th><td>${x.real ? `<b>${num(x.real)}건</b>${bar(x.real / mr)}` : '<span>발표에 없음</span>'}</td><td>${x.ai ? `<b>${asked(x, `${num(x.ai.of)}편 중 ${num(x.ai.n)}편`)}</b>${bar(ma ? x.ai.n / x.ai.of / ma : 0)}` : '<span>묻지 않음</span>'}</td></tr>`).join('')}</tbody></table>`;
}

/* ---------- 버스·택시에 두고 내렸을 때. 서울 것만 확인했다. 다른 지역 번호는 확인하지 못해 적지 않는다. */
export const SEOUL_RIDE = {
  call: '02-120',   // 120 다산콜센터. 지역번호 없이 120을 누르면 다른 지역에서는 그 지역 콜센터로 가므로 02를 붙인다
  find: 'https://news.seoul.go.kr/traffic/find',                 // 서울시 ‘대중교통 분실물센터’(2026년 12월 확인): 02-120, 365일 24시간, 휴대전화는 유료, 습득물 목록·분실물 등록
  guide: 'https://news.seoul.go.kr/traffic/archives/507011',     // 서울시 2025년 4월 안내: 버스는 노선·정류장 번호, 택시는 카드번호로 확인, 버스는 운행 뒤 차고지에서 습득, 7일 보관 뒤 경찰서
  receipt: 'https://news.seoul.go.kr/traffic/archives/3164',     // 서울시 2012년 안내: 택시 카드 영수증에 차량번호와 사업자 전화번호
  app: 'https://mediahub.seoul.go.kr/archives/2002840',          // 내 손안에 서울 2021년: 호출 택시는 앱에 뜬 기사 번호로
  near: 'https://mediahub.seoul.go.kr/archives/1031214'          // 내 손안에 서울 2016년(2020년 고침): 경기·인천 버스는 그 버스 회사에
};
/* 사용자가 적은 곳 이름이 타는 버스인지 택시인지. 우리말 이름은 끝말이 그 곳이라, 끝말이 버스나 택시일 때만 본다
   (‘버스정류장’, ‘택시기사 식당’, ‘버스킹 공연장’은 아니다). coach는 고속·시외·공항·통근·셔틀이라고 적은 것만. 애매하면 시내버스로 본다 */
export function rideOf(name) {
  const v = String(name ?? '').replace(/\([^)]*\)/g, '').trim().replace(/ \d+번?$/, '')   // 덧붙인 괄호, 같은 곳 번호(‘택시 2’), 노선 번호
    .replace(/\s/g, '').replace(/버스(\d[\d-]*번?|[가-힣]{2,3}\d{2})$/, '버스').replace(/(버스|택시)(안|속|좌석|뒷좌석|뒷자리)$/, '$1');
  if (/택시$|^카카오(T|티)\d*$/i.test(v)) return 'taxi';
  if (!v.endsWith('버스') || /(콜럼|유니|옴니|메타)버스$/.test(v)) return '';
  return /(고속|시외|공항(리무진)?|통근|셔틀)버스$/.test(v) ? 'coach' : 'bus';
}
export const RIDE_SAY = { bus: '버스 분실물 문의', coach: '버스 분실물 문의', taxi: '택시 분실물 문의' };
/* 아래에서 올라오는 창의 글. city는 날씨 지역(st.city). 아직 안 고른 서울(first)은 어디 사는지 모르는 것이다 */
export function rideGuide(name, city) {
  const kind = rideOf(name), S = SEOUL_RIDE, a = (href, x) => `<a href="${href}" target="_blank" rel="noopener">${x}</a>`;
  if (kind === 'coach') return `<h2>버스에 두고 내렸다면</h2><p class="sub">${esc(josa(String(name), '은', '는'))} 서울 시내·마을버스가 아니라서, 연락처를 확인해 두지 못했어요. 탄 버스 회사에 바로 물어보세요.</p>`;
  const taxi = kind === 'taxi', what = taxi ? '택시' : '버스';
  const away = city && city.by !== 'first' && !['서울', '내 위치'].includes(city.n) ? `<p class="sub hot">날씨 지역은 ${esc(josa(city.n, '이에요', '예요'))}. 아래 전화와 누리집은 서울 것이에요.</p>` : '';
  const steps = taxi ? ['탄 시각, 탄 곳, 내린 곳을 적어 두세요.', '카드 영수증이 있으면 거기 적힌 차량번호와 사업자 전화번호로 먼저 연락하세요.', '앱으로 부른 택시는 앱에 나온 기사 연락처로 물어보세요.', '카드로 냈다면 찾는 데 도움이 돼요. 카드번호로 탄 차의 정보를 확인할 수 있어요.']
    : ['버스 번호, 정류장 번호, 탄 시각을 적어 두세요.', '다산콜센터에 물어보세요. 등록된 분실물과 연락할 번호를 알려 줘요.', '버스에서 주운 물건은 운행이 끝난 뒤 차고지에서 들어와요. 바로 안 나와도 다시 확인하세요.'];
  return `<h2>${what}에 두고 내렸다면</h2>${away}
    <p class="sub"><b>서울 ${what} 안내예요.</b> ${taxi ? '다른 지역에서 탔다면 영수증의 사업자 전화나 앱의 기사 연락처로 물어보세요.' : '다른 지역 버스나 경기·인천 버스는 탄 버스 회사에 물어보세요.'}</p>
    <ul class="tel"><li><span><b>서울</b> 다산콜센터</span><a href="tel:${S.call}">${S.call}</a></li></ul>
    <ol class="do">${[...steps, '7일이 지나면 경찰서로 가요. 그때는 주운 물건 검색에서 찾으세요.'].map(x => `<li>${x}</li>`).join('')}</ol>
    <p class="sub">365일 24시간 받고, 전화 요금이 나와요. ${a(S.find, '서울시 대중교통 분실물센터')}에서 주운 물건 목록을 보고 잃어버린 물건을 등록할 수도 있어요.</p>
    <p class="sub src">출처: ${a(S.guide, '서울시 2025년 안내')}${taxi ? `, ${a(S.receipt, '영수증(2012년)')}, ${a(S.app, '호출 택시(2021년)')}` : `, ${a(S.near, '경기·인천 버스(2016년)')}`}.</p>`;
}
/* 신고할 때 적을 것을 글로. 예시로 해 본 것은 예시라고 붙인다 */
export const reportText = (rows, example) => (example ? '(예시)\n' : '') + rows.map(r => r.join(': ')).join('\n');
/* 폰의 보내기 창. 단추를 누른 때에만 send를 부른다. 받을 사람은 그 창에서 사용자가 고른다 */
export const canSend = nav => !!nav?.share && (nav.canShare?.({ text: '-' }) ?? true);
export const send = (nav, text) => nav.share({ title: '잃어버린 물건', text });
