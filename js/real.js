/* 실제로 무엇을 많이 잃나. 서울교통공사가 발표한 2025년 유실물 통계(2026년 3월 보도)와 서울시의 유실물센터 안내를 옮겨 적었다.
   AI 답변에서 센 숫자와 섞지 않고 나란히 놓기만 한다. 해마다 바뀌므로 해와 출처를 함께 보인다. 1~8호선 이야기다. */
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
export function headline(tb) {
  const a = at(tb, 'wallet'); if (!a?.of) return '';
  return a.n ? `AI가 지갑을 추천한 답 ${a.of}편 중 지하철 얘기는 ${a.n}편${a.n * 10 < a.of ? '뿐' : ''}이에요.` : `AI가 지갑을 추천한 답 ${a.of}편에는 지하철 얘기가 한 번도 없어요.`;
}
/* 경찰민원24의 주운 물건 검색 */
export const POLICE = 'https://minwon24.police.go.kr/cvlcpt/cvlcptAply.do?cvlcptId=MW-201';
/* 실제로 접수된 수와 AI 답변에서 센 수를 나란히. 둘은 단위가 달라 막대를 칸마다 따로 잰다 */
export function compare(tb) {
  const r = rows(tb), mr = Math.max(...r.map(x => x.real || 0)), ma = Math.max(...r.map(x => x.ai ? x.ai.n / x.ai.of : 0)), num = n => n.toLocaleString('ko');
  const bar = v => `<i aria-hidden="true"><u style="width:${(v * 100).toFixed(1)}%"></u></i>`;
  return `<table class="cmp"><thead><tr><td></td><th scope="col">실제 접수<small>${SUBWAY.year}년 서울 지하철</small></th><th scope="col">AI 답변<small>‘지하철’을 말한 답</small></th></tr></thead><tbody>${r.map(x => `<tr${x.k === 'wallet' ? ' class="hot"' : ''}><th scope="row">${x.n}</th><td>${x.real ? `<b>${num(x.real)}건</b>${bar(x.real / mr)}` : '<span>발표에 없음</span>'}</td><td>${x.ai ? `<b>${num(x.ai.of)}편 중 ${num(x.ai.n)}편</b>${bar(ma ? x.ai.n / x.ai.of / ma : 0)}` : '<span>묻지 않음</span>'}</td></tr>`).join('')}</tbody></table>`;
}
