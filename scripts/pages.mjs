/* 물건마다 "찾는 법" 페이지(find/), 가는 곳마다 두고 오기 쉬운 물건 페이지(place/), AI에게 물은 질문마다 세어 본 페이지(ask/)를 만든다: node scripts/pages.mjs https://아이디.github.io/저장소/
   GenRank 숫자가 새로 오면 다시 돌린다. */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
globalThis.document = { getElementById: () => null };
const { ART, thumb, guess } = await import('../js/art.js'), { josa } = await import('../js/store.js'), U = await import('../js/use.js'), R = await import('../js/real.js');
const BASE = (process.argv[2] || process.env.SITE || '').replace(/\/?$/, '/'), abs = p => BASE === '/' ? '' : BASE + p, d = JSON.parse(readFileSync('data/genrank.json', 'utf8'));
const dot = s => `${+s.slice(5, 7)}.${+s.slice(8)}`, wk = `${dot(d.from)}~${dot(d.to)} 주`, G = 'https://www.genrank.com/ko-kr/';
const NAME = { battery: '충전기·보조배터리', earbuds: '이어폰·헤드폰', phone: '휴대폰 액세서리', lipbalm: '립 메이크업', cream: '선크림', glasses: '안경·선글라스', book: '전자책 리더기', wallet: '가방·지갑', hat: '패션 잡화' };
/* [그림, GenRank 묶음, 어쩌다 두고 오나, 먼저 볼 자리 셋] */
const L = [
  ['umbrella', '', '들어갈 때는 비가 왔는데 나올 때 그쳐 있으면 두고 나오기 쉽습니다.', ['입구의 우산꽂이', '앉았던 의자 옆과 등받이', '버스나 지하철이라면 앉은 자리 옆 손잡이']],
  ['wallet', 'wallet', '계산하고 나서 손에 든 다른 물건에 신경이 쏠릴 때 두고 나오기 쉽습니다.', ['계산대 위와 그 아래', '벗어 둔 겉옷 주머니', '가방의 다른 칸']],
  ['card', 'wallet', '결제한 뒤 단말기에 꽂아 둔 채로 나오기 쉽습니다.', ['마지막으로 결제한 곳의 계산대', '휴대폰 케이스 안쪽', '영수증을 넣은 주머니']],
  ['gloves', 'hat', '휴대폰을 만지려고 벗었다가 한 짝만 두고 오기 쉽습니다.', ['휴대폰을 꺼냈던 자리', '겉옷 주머니와 소매 안', '의자 아래 바닥']],
  ['scarf', 'hat', '실내에서 벗어 의자에 걸어 두면 겉옷만 들고 나오기 쉽습니다.', ['앉았던 의자 등받이', '옷걸이', '겉옷 소매 안']],
  ['hat', 'hat', '실내에서 벗어 옆자리에 두면 눈에 안 띄어 두고 오기 쉽습니다.', ['옆자리 의자 위', '옷걸이와 선반', '탈것의 짐칸']],
  ['earbuds', 'earbuds', '케이스가 작아 책상 위나 주머니에서 빠져도 모르기 쉽습니다.', ['이어폰을 마지막으로 뺀 자리', '앉았던 의자 틈', '침대와 소파 사이']],
  ['battery', 'battery', '충전하는 동안 휴대폰만 들고 일어나기 쉽습니다.', ['콘센트 근처와 책상 아래', '가방 앞주머니', '충전하던 자리 옆']],
  ['phone', 'phone', '잠깐 내려놓고 다른 일을 하다가 두고 오기 쉽습니다.', ['화장실 선반', '계산대 위', '앉았던 의자 틈']],
  ['glasses', 'glasses', '벗어서 머리 위나 옷깃에 걸어 두면 어디에 뒀는지 잊기 쉽습니다.', ['머리 위와 옷깃', '세면대 옆', '책상 위 종이 아래']],
  ['lipbalm', 'lipbalm', '작아서 주머니에서 빠져도 소리가 잘 안 납니다.', ['겉옷 주머니마다', '거울을 본 자리', '차 안 컵 놓는 곳']],
  ['bag', 'wallet', '짐이 여럿일 때 하나만 들고 일어나기 쉽습니다.', ['앉았던 의자 옆과 등받이', '탈것의 짐칸과 발밑', '계산대 아래']],
  ['book', 'book', '얇아서 다른 책이나 서류 사이에 끼면 눈에 안 띕니다.', ['책과 서류 사이', '좌석 앞주머니', '침대 옆']],
  ['cream', 'cream', '덧바르고 나서 세면대나 돗자리 위에 두고 오기 쉽습니다.', ['세면대 옆', '돗자리와 벤치 위', '가방 옆 주머니']],
  ['keys', '', '문을 연 뒤 다른 물건과 함께 내려놓으면 잊기 쉽습니다.', ['현관문 손잡이와 잠금장치', '신발장 위', '장 본 봉투 안']]
];
const n0 = n => n.toLocaleString('ko'), tb = U.table(d), src = (slug, x) => `<a href="${G}q/${slug}">${x}</a>`, cat = g => `${G}c/${d.categories[g]}`;
const nm = k => k === 'glasses' ? '안경' : k === 'book' ? '전자책 리더기' : ART[k].n, esc = s => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;');
/* 질문이 말하는 물건과 부르는 이름. 짝이 없으면(벨트, 넥타이, 잡화 전체) 비운다 */
const KIND = { hat: t => /장갑/.test(t) ? 'gloves' : /머플러|스카프|목도리/.test(t) ? 'scarf' : /모자|볼캡|비니/.test(t) ? 'hat' : '', wallet: t => /지갑/.test(t) ? 'wallet' : 'bag' };
const kind = q => KIND[q.group] ? KIND[q.group](q.text) : q.group;
const call = (q, k) => ({ glasses: /선글라스/.test(q.text) && '선글라스', earbuds: /헤드폰/.test(q.text) && '헤드폰', battery: !/배터리/.test(q.text) && '충전기', lipbalm: !/립밤/.test(q.text) && '립 제품', scarf: /스카프/.test(q.text) && '스카프' })[k] || nm(k);
/* 이 물건을 어디서 꺼내 쓴다고 했나 */
const where = k => { const l = U.spots(tb, k).filter(a => a.n >= 5).slice(0, 5); return l.length ? `<h2>AI가 꺼내 쓴다고 한 곳</h2>
<p>꺼내 쓴 곳에 두고 오기 쉽습니다. AI의 ${U.CALL[k === 'card' ? 'wallet' : k]} 답변에 어디가 나오는지 세었습니다.</p>
<ul class="bars">${l.map((a, i) => `<li class="${i ? '' : 'hot'}"><span><a href="../../place/${a.p}/">${U.PLACE[a.p][0]}</a></span><i><u style="width:${(a.n / a.of / (l[0].n / l[0].of) * 100).toFixed(1)}%"></u></i><b>${n0(a.n)}편</b></li>`).join('')}</ul>
<p class="sub">답변 ${n0(l[0].of)}편 중. 출처 ${src(l[0].slug, 'GenRank.com')}, ${wk} 측정.</p>
` : ''; };
const nm2 = k => k === 'glasses' ? '선글라스' : nm(k);
for (const [k, g, why, spots] of L) {
  const mine = Object.entries(d.questions).filter(([, q]) => kind(q) === k), n = nm(k), x = d.groups[g], title = `${josa(n, '을', '를')} 잃어버렸을 때 찾는 법 | 들락날락`, desc = `${josa(n, '을', '를')} 어디에 뒀는지 모를 때, 다닌 곳을 되짚어 찾을 곳을 줄이는 방법과 먼저 볼 자리 세 곳.`;
  mkdirSync(`find/${k}`, { recursive: true });
  writeFileSync(`find/${k}/index.html`, `<!DOCTYPE html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title}</title>
<meta name="description" content="${esc(desc)}">
<meta property="og:type" content="article"><meta property="og:locale" content="ko_KR"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:image" content="${abs('og.png') || '../../og.png'}">
${BASE === '/' ? '' : `<link rel="canonical" href="${abs(`find/${k}/`)}">\n`}<link rel="icon" href="../../icon.svg" type="image/svg+xml">
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/pretendard@1.3.9/dist/web/static/pretendard-dynamic-subset.min.css">
<link rel="stylesheet" href="../../css/app.css"><link rel="stylesheet" href="../../css/find.css">
</head>
<body>
<main class="f">
<a href="../../">들락날락</a>
<div class="big">${thumb(k)}</div>
<h1>${josa(n, '을', '를')} 잃어버렸을 때 찾는 법</h1>
<p>${why} 지금 어디 있는지 몰라도, 다닌 곳을 되짚으면 찾을 곳을 줄일 수 있습니다.</p>
<h2>다닌 곳을 되짚는 순서</h2>
<ol><li>오늘 들른 곳을 순서대로 떠올립니다.</li><li>가운데쯤 되는 곳에서 나올 때 ${josa(n, '이', '가')} 있었는지 생각합니다.</li><li>있었으면 그 앞은 빼고, 없었으면 그 뒤를 뺍니다.</li><li>한 곳이 남을 때까지 되풀이하고, 거기부터 찾아봅니다.</li></ol>
<a class="b on" href="../../#find-${k}">지도에서 ${n} 찾기</a>
${where(k)}<h2>먼저 볼 자리</h2>
<ul class="tips">${spots.map(s => `<li>${s}</li>`).join('')}</ul>
<h2>그래도 없으면</h2>
<p>누가 주워서 맡겼을 수 있습니다. <a href="https://minwon24.police.go.kr/cvlcpt/cvlcptAply.do?cvlcptId=MW-201">경찰민원24에서 주운 물건 검색</a>을 해 보고, 거기에도 없으면 <a href="https://minwon24.police.go.kr/cvlcpt/cvlcptGdInfo.do?cvlcptId=MW-001">분실물 신고</a>를 해 두세요. 버스나 지하철이라면 그 회사의 유실물센터에 물어보세요.</p>
${x ? `${mine.length ? '<h2>AI에게 물은 질문</h2>' : ''}
<ul class="asks">${mine.map(([s, q]) => `<li><a href="../../ask/${s}/">${esc(q.text)}</a></li>`).join('')}</ul>
<h2>AI는 분실을 얼마나 말할까요?</h2>
<p>AI에게 ${josa(NAME[g], '을', '를')} 추천받은 답변 ${x.answers}편 가운데 잃어버리는 일을 말한 답은 ${x.topics.lost ? `${x.topics.lost}편뿐이었습니다` : '한 편도 없었습니다'}. 그래서 들락날락은 산 다음에 생기는 일, 두고 온 물건을 찾는 일을 맡습니다.</p>
<p class="sub">출처 <a href="${G}c/${d.categories[g]}">GenRank.com</a>, ${wk} 측정. 답변에 나온 낱말로 셌습니다.</p>` : ''}
<h2>다른 물건</h2>
<p class="finds">${L.filter(o => o[0] !== k).map(o => `<a href="../${o[0]}/">${nm(o[0])}</a>`).join(' ')}</p>
</main>
</body>
</html>
`);
}
/* ---------- 가는 곳마다 한 쪽 */
const P = Object.entries(U.PLACE).map(([p, [name, off]]) => ({ p, name, off, l: Object.keys(tb).map(k => ({ k, u: U.use(tb, k, p) })).filter(x => x.u?.n >= 5).sort((a, b) => b.u.n / b.u.of - a.u.n / a.u.of) })).filter(x => x.l.length);
const pct = u => Math.round(u.n / u.of * 100);
const S = R.SUBWAY, metro = `<h2>지하철에서 실제로 많이 잃는 것</h2>
<p>${R.headline(tb).replace(/이에요\.$/, '입니다.').replace(/없어요\.$/, '없습니다.')} 지갑은 ${S.year}년에 서울 지하철에서 제일 많이 접수된 유실물입니다.${R.walletAsk(tb).slug ? ` ${src(R.walletAsk(tb).slug, '이 질문 보기')}` : ''}</p>
${R.compare(tb)}
<p class="sub">실제 접수: <a href="${S.src}">서울교통공사 ${S.year}년 통계</a>(보도), 전체 ${n0(S.total)}건. AI 답변: 출처 <a href="${G}">GenRank.com</a>, ${wk} 측정.</p>
<h2 id="lost">지하철에 두고 내렸다면</h2>
<ol class="tips"><li>내린 시각, 몇 호선, 몇 번째 칸이었는지 적어 둡니다.</li><li>가까운 역 직원이나 <a href="tel:${S.hotline}">${S.hotline}</a>에 바로 알립니다.</li><li>주운 물건은 그날 <a href="${R.POLICE}">경찰민원24</a>에 올라옵니다. 유실물센터에는 일주일만 있고, 그 뒤에는 경찰서로 갑니다.</li></ol>
<ul class="tel">${S.centers.map(([l, n, t]) => `<li><span><b>${l}</b> ${n}</span><a href="tel:${t}">${t}</a></li>`).join('')}</ul>
<p class="sub">센터는 평일 9시부터 18시까지 엽니다. 서울 1~8호선 안내입니다. 1호선의 서울역~청량리 밖은 코레일 <a href="tel:${S.korail}">${S.korail}</a>에 물어보고, 9호선은 운영사가 다릅니다. 출처: 서울시 <a href="${S.guide}">센터 안내</a>, <a href="${S.keep}">보관 기간</a>.</p>`;
for (const { p, name, off, l } of P) {
  const a = l[0], b = l[1], t = nm2(a.k), title = `${name}에서 두고 오기 쉬운 물건, ${t} | 들락날락`, desc = `AI의 ${U.CALL[a.k]} 답변 ${n0(a.u.of)}편 중 ${n0(a.u.n)}편이 ${name} 이야기를 했습니다. ${name}에서 ${off} 확인할 물건을 숫자로 골랐습니다.`;
  mkdirSync(`place/${p}`, { recursive: true });
  writeFileSync(`place/${p}/index.html`, `<!DOCTYPE html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<meta property="og:type" content="article"><meta property="og:locale" content="ko_KR"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:image" content="${abs('og.png') || '../../og.png'}">
${BASE === '/' ? '' : `<link rel="canonical" href="${abs(`place/${p}/`)}">\n`}<link rel="icon" href="../../icon.svg" type="image/svg+xml">
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/pretendard@1.3.9/dist/web/static/pretendard-dynamic-subset.min.css">
<link rel="stylesheet" href="../../css/app.css"><link rel="stylesheet" href="../../css/find.css">
</head>
<body>
<main class="f">
<a href="../../">들락날락</a>
<div class="big">${thumb(a.k)}</div>
<h1>${name}에서 ${off}, ${josa(t, '을', '를')} 확인하세요</h1>
<p>AI에게 ${josa(U.CALL[a.k], '을', '를')} 추천받은 답변 ${n0(a.u.of)}편 중 <b>${n0(a.u.n)}편(${pct(a.u)}%)</b>이 ${name} 이야기를 했습니다. 꺼내 쓴 물건은 그 자리에 두고 오기 쉽습니다.</p>
${p === 'subway' ? metro + '\n' : ''}<h2>${name}에서 많이 꺼내는 물건</h2>
<ul class="bars">${l.map((x, i) => `<li class="${i ? '' : 'hot'}"><span>${src(x.u.slug, U.CALL[x.k])}</span><i><u style="width:${(x.u.n / x.u.of / (a.u.n / a.u.of) * 100).toFixed(1)}%"></u></i><b>${pct(x.u)}%</b></li>`).join('')}</ul>
<p class="sub">물건 이름을 누르면 가장 많이 나온 질문의 원본이 열립니다. 출처 <a href="${G}">GenRank.com</a>, ${wk} 측정. 질문에 이미 ${josa(name, '이', '가')} 들어 있으면 세지 않았습니다.</p>
<a class="b on" href="../../#go-${p}">오늘 ${name}에 간다면 앱에서 켜기</a>
<h2>벌써 두고 왔다면</h2>
<p>${l.slice(0, 3).filter(x => L.some(o => o[0] === x.k)).map(x => `<a href="../../find/${x.k}/">${nm2(x.k)} 찾는 법</a>`).join(', ')}을 보세요. 다닌 곳을 되짚어 찾을 곳을 줄입니다.</p>
<h2>다른 곳</h2>
<p class="finds">${P.filter(o => o.p !== p).map(o => `<a href="../${o.p}/">${o.name}</a>`).join(' ')}</p>
</main>
</body>
</html>
`);
}
/* ---------- 질문마다 한 쪽 */
const T = [['carry', '들고 다니기 좋다'], ['rain', '비, 방수'], ['cold', '추운 날'], ['sun', '햇볕, 자외선'], ['late', '하루 종일, 출퇴근'], ['lost', '잃어버리는 일'], ['find', '찾는 방법']];
const Q = Object.entries(d.questions);
for (const [s, q] of Q) {
  const g = d.groups[q.group], own = q.answers > 0, c = own ? q : g, k = kind(q), o = L.find(o => o[0] === k), n = k && call(q, k), max = Math.max(1, ...T.map(t => c.topics[t[0]]));
  const what = own ? `이 질문의 답변 ${n0(q.answers)}편` : `이 질문이 든 ‘${NAME[q.group]}’ 묶음의 답변 ${n0(g.answers)}편`;
  const title = `“${q.text}” AI 답변에서 분실을 세어 보니 | 들락날락`, desc = `${what}에서 잃어버리는 일을 말한 답은 ${c.topics.lost}편. ${n ? `${josa(n, '을', '를')} 잃어버렸을 때 먼저 볼 자리와 찾는 순서.` : '물건을 두고 왔을 때 다닌 곳을 되짚어 찾는 앱, 들락날락.'}`;
  mkdirSync(`ask/${s}`, { recursive: true });
  writeFileSync(`ask/${s}/index.html`, `<!DOCTYPE html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<meta property="og:type" content="article"><meta property="og:locale" content="ko_KR"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:image" content="${abs('og.png') || '../../og.png'}">
${BASE === '/' ? '' : `<link rel="canonical" href="${abs(`ask/${s}/`)}">\n`}<link rel="icon" href="../../icon.svg" type="image/svg+xml">
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/pretendard@1.3.9/dist/web/static/pretendard-dynamic-subset.min.css">
<link rel="stylesheet" href="../../css/app.css"><link rel="stylesheet" href="../../css/find.css">
</head>
<body>
<main class="f">
<a href="../../">들락날락</a>
<h1>${esc(q.text)}</h1>
<p>AI에게 이렇게 물으면 살 것은 알려 줍니다. ${what}에서, 산 다음 <b>잃어버리는 일</b>을 말한 답은 ${c.topics.lost ? `<b>${n0(c.topics.lost)}편</b>이었습니다` : '<b>한 편도</b> 없었습니다'}.</p>
<h2>답변에 나온 이야기</h2>
<ul class="bars">${T.map(([t, x]) => `<li class="${t === 'lost' || t === 'find' ? 'hot' : ''}"><span>${x}</span><i><u style="width:${(c.topics[t] / max * 100).toFixed(1)}%"></u></i><b>${n0(c.topics[t])}편</b></li>`).join('')}</ul>
<p class="sub">출처 <a href="${G}q/${s}">GenRank.com, 이 질문의 원본</a>, ${wk} 측정.${own ? '' : ` 숫자는 <a href="${cat(q.group)}">묶음 전체</a>에서 센 것입니다.`} 한 답변에 여러 이야기가 나오면 각각 셌습니다.</p>
${o ? `<h2>${josa(n, '을', '를')} 잃어버리면 먼저 볼 자리</h2>
<ul class="tips">${o[3].map(x => `<li>${x}</li>`).join('')}</ul>
<a class="b on" href="../../#find-${k}">지도에서 ${n} 찾기</a>
<p style="margin-top:14px"><a href="../../find/${k}/">${josa(n, '을', '를')} 잃어버렸을 때 찾는 법 더 보기</a></p>` : '<a class="b on" href="../../">두고 온 물건 찾는 앱 열기</a>'}
</main>
</body>
</html>
`);
}
/* 첫 화면 HTML에도 숫자를 넣어, 자바스크립트가 돌기 전과 검색엔진에도 보이게 한다 */
const put = (h, k, x) => { const r = new RegExp(`<!--${k}-->[\\s\\S]*?<!--/${k}-->`); if (!r.test(h)) throw Error(k); return h.replace(r, () => `<!--${k}-->${x}<!--/${k}-->`); }, a = d.all;
let home = readFileSync('index.html', 'utf8');
home = put(home, 'finds', L.map(o => `<a href="find/${o[0]}/">${nm(o[0])}</a>`).join(' '));
home = put(home, 'asks', Q.map(([s, q]) => `<li><a href="ask/${s}/">${esc(q.text)}</a></li>`).join(''));
home = put(home, 'places', P.map(o => `<a href="place/${o.p}/">${o.name}</a>`).join(' '));
home = put(home, 'facts', `<ul class="plain">${Object.keys(tb).map(k => ({ k, s: U.spots(tb, k)[0] })).filter(x => x.s?.n >= U.MIN).map(({ k, s }) => `<li>${src(s.slug, U.CALL[k])} 답변 ${n0(s.of)}편 중 ${n0(s.n)}편이 ‘${U.PLACE[s.p][0]}’</li>`).join('')}</ul><p class="sub">출처 <a href="${G}">GenRank.com</a>, ${wk} 측정.</p>`);
home = put(home, 'gap', `<p class="sub">서울 지하철에서 ${S.year}년에 가장 많이 접수된 유실물은 지갑(${n0(S.top[0][2])}건)이지만, ${R.headline(tb)} ${R.walletAsk(tb).slug ? `${src(R.walletAsk(tb).slug, '이 질문 보기')} · ` : ''}<a href="place/subway/">견주어 보기</a></p><p class="sub">지하철, 회사, 비행기처럼 밖에서 쓰는 곳을 말한 AI 답변 <b>${n0(a.outside.n)}편</b> 가운데, 잃어버리는 일까지 말한 답은 ${n0(a.outside.lost)}편, 찾는 법도 말한 답은 <b>${n0(a.outside.find)}편</b>이었어요(분실물 센터, 되찾기, 위치 추적 같은 말로 셌어요). 출처 <a href="${G}">GenRank.com</a>, ${wk}</p>`);
{ const s = U.use(tb, 'earbuds', 'subway'); if (s) home = put(home, 'tip', `<p>지하철에서 내릴 때 이어폰을 확인하세요. AI의 이어폰·헤드폰 답변 ${n0(s.of)}편 중 <b>${n0(s.n)}편</b>이 ‘지하철’ 이야기를 했어요. 출처 ${src(s.slug, 'GenRank.com')}, ${wk}</p>`); }
home = home.replace(/(property="og:image" content=")[^"]*/, `$1${abs('og.png') || 'og.png'}`);
writeFileSync('index.html', home);
if (BASE !== '/') writeFileSync('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${['', ...L.map(o => `find/${o[0]}/`), ...P.map(o => `place/${o.p}/`), ...Q.map(([s]) => `ask/${s}/`)].map(p => `<url><loc>${BASE + p}</loc><lastmod>${d.updated.slice(0, 10)}</lastmod></url>`).join('\n')}\n</urlset>\n`);
console.log(`물건 ${L.length}쪽, 곳 ${P.length}쪽, 질문 ${Q.length}쪽 만듦`);
