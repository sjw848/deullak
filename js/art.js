/* 물건 그림과 이름 맞추기. 굵은 청록 선에 흰색, 청록, 산호색만 쓴다. */
import { st, TRIAL } from './store.js';

export const INK = '#0f4c4a';
const I = INK, T = '#3f7f78', H = '#f0633e', W = '#fffdf8', K = '#e9cda6';
export const P = (d, f, o = '') => `<path d="${d}" fill="${f}" stroke="${I}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round" ${o}/>`;
export const L = (d, w = 2) => `<path d="${d}" fill="none" stroke="${I}" stroke-width="${w}" stroke-linecap="round"/>`;

/* hang은 고리에 거는 것(0,0이 고리), 나머지는 칸 바닥에 놓는 것(0,0이 바닥 가운데). gap은 빈자리 윤곽. */
export const ART={
 umbrella:{n:'우산',hang:1,h:418,box:[-335,-34,392,336],rot:38,
  art:P('M-73 372L-77 416',H,'stroke-width="13"')+`<path d="M-73 374L-77 414" stroke="${H}" stroke-width="7" stroke-linecap="round"/>`+P('M-57 170C-72 230-82 310-80 372L-64 374C-52 320-33 240-27 170Z',T)+L('M-46 176C-54 240-66 310-72 366M-36 176C-42 230-54 290-62 340')+P('M-68 114C-56 106-48 96-45 80L-28 82C-26 98-16 110-3 120C-14 138-22 152-27 164L-57 164C-60 148-62 130-68 114Z',T)+L('M-42 84C-44 116-46 140-48 162M-31 86C-30 118-32 140-34 162')+`<path d="M26 40C31 10 14-4-2-4C-20-4-28 12-30 30L-37 82" fill="none" stroke="${I}" stroke-width="19" stroke-linecap="round"/><path d="M26 40C31 10 14-4-2-4C-20-4-28 12-30 30L-37 80" fill="none" stroke="${H}" stroke-width="13" stroke-linecap="round"/>`+P('M-59 160L-25 162L-26 175L-60 173Z',H),
  gap:'M35 40C40 4 18-13-2-13C-26-13-36 8-39 28L-46 80C-48 96-56 106-68 114C-62 130-60 148-59 166C-72 230-82 310-81 372L-83 416H-70L-64 374C-52 320-33 240-26 166C-22 152-14 138-3 120C-16 110-26 98-27 82L-21 32C-19 16-14 5-2 5C10 5 21 14 17 38Z'},
 lipbalm:{n:'립밤',h:84,box:[-30,-92,76,98],
  art:P('M-12-66H12V0H-12Z',W)+P('M-12-28H12V0H-12Z',W)+P('M-11-80Q0-88 11-80V-62H-11Z',H)+P('M20-32Q30-38 40-32V0H20Z',H)+L('M20-24H40'),gap:'M-12-80Q0-90 12-80V-34H20Q30-40 40-32V0H-12Z'},
 battery:{n:'보조배터리',h:50,box:[-52,-54,106,60],
  art:P('M-44-28L6-46L46-34L-4-14Z',W)+P('M-44-28V-14L-4 0V-14Z',W)+P('M-4-14V0L46-20V-34Z','#dfe7e1')+`<path d="M-36-21l10 3.6v5l-10-3.6z" fill="${I}"/><circle cx="-17" cy="-12" r="2.2" fill="${H}"/>`,gap:'M-44-28L6-46L46-34V-20L-4 0L-44-14Z'},
 wallet:{n:'지갑',h:50,box:[-48,-56,96,62],
  art:P('M-40-46Q-40-50-35-50H35Q40-50 40-46V0H-40Z',T)+L('M-40-38H40')+P('M14-32H40V-14H14Q8-23 14-32Z',H),gap:'M-40-46Q-40-50-35-50H35Q40-50 40-46V0H-40Z'},
 tumbler:{n:'텀블러',h:92,box:[-32,-98,64,104],
  art:P('M-20-78L-15 0H15L20-78Z',W)+P('M-18-52L-16-20H16L18-52Z',T)+P('M-24-92H24V-78H-24Z',H),gap:'M-24-92H24V-78H20L15 0H-15L-20-78H-24Z'},
 earbuds:{n:'이어폰',h:46,box:[-38,-52,76,58],
  art:P('M-12-44H12Q30-44 30-24V-18Q30 0 12 0H-12Q-30 0-30-18V-24Q-30-44-12-44Z',W)+L('M-30-27H30')+`<circle cx="0" cy="-15" r="3.4" fill="${H}"/>`,gap:'M-12-44H12Q30-44 30-24V-18Q30 0 12 0H-12Q-30 0-30-18V-24Q-30-44-12-44Z'},
 gloves:{n:'장갑',hang:1,h:112,box:[-52,-4,100,124],
  art:L('M0 0V10',3)+`<g transform="rotate(-10 0 10)">`+P('M4 32C2 56 0 84 6 100Q22 114 36 98C42 80 40 54 38 32Z',W)+P('M4 12H38V34H4Z',H)+`</g>`+P('M-38 34C-42 58-42 84-36 102Q-20 116-6 100C-2 88-2 80-2 74C10 80 16 72 12 62C8 54 0 50-4 34Z',W)+P('M-40 12H-2V36H-40Z',H),gap:'M-40 12H34L44 90Q34 112 14 106L-6 100Q-20 116-36 102C-42 84-42 58-40 34Z'},
 keys:{n:'열쇠',hang:1,h:104,box:[-36,-4,72,116],
  art:`<circle cx="0" cy="16" r="15" fill="none" stroke="${I}" stroke-width="4"/>`+`<g transform="rotate(16 0 28)">`+P('M-5 58H5V104L0 109L-5 104V96H-12V88H-5Z',K)+P('M-15 44A15 15 0 1 1 15 44A15 15 0 1 1-15 44Z',K)+`</g><g transform="rotate(-14 0 28)">`+P('M-5 58H5V100L0 105L-5 100V92H-12V84H-5Z',W)+P('M-15 44A15 15 0 1 1 15 44A15 15 0 1 1-15 44Z',H)+`<circle cx="0" cy="38" r="4" fill="${W}"/></g>`,gap:'M0 0A16 16 0 0 1 15 24C26 38 22 54 12 62L22 100L-2 112L-26 98L-14 62C-24 52-26 38-15 24A16 16 0 0 1 0 0Z'},
 scarf:{n:'목도리',hang:1,h:172,box:[-40,-8,90,188],
  art:P('M10 4C18 46 22 94 22 136H44C44 88 36 36 14-2Z',T)+P('M22 118H44V136H22Z',H)+P('M-14-2C-30 56-32 120-30 172H-4C-4 120 4 60 14 4Q2-8-14-2Z',T)+P('M-31 150H-4V172H-30Z',H)+L('M-29 138H-4'),gap:'M-14-2Q2-8 14-2C36 36 44 88 44 136H22L8 60C0 100-4 130-4 172H-30C-32 120-30 56-14-2Z'},
 shoes:{n:'신발',h:46,box:[-48,-50,96,56],
  art:P('M-41-8V-38Q-30-32-20-42Q-12-32-2-26L18-20Q40-18 42-8Z',W)+P('M-43-8H43Q44 0 36 0H-36Q-44 0-43-8Z',H)+L('M-12-34L-4-40M-4-29L4-35M5-25L12-31M-41-26Q-30-22-26-10'),gap:'M-41-38Q-30-32-20-42Q-12-32-2-26L18-20Q40-18 43-8Q44 0 36 0H-36Q-44 0-43-8Z'},
 laptop:{n:'노트북',h:60,box:[-50,-62,100,68],
  art:P('M-34-56H34V-10H-34Z',T)+P('M-27-49H27V-17H-27Z',W)+P('M-46-10H46L42 0H-42Z',W),gap:'M-34-56H34V-10H46L42 0H-42L-46-10H-34Z'},
 book:{n:'책',h:70,box:[-38,-72,76,78],
  art:P('M-26-66H22Q28-66 28-60V0H-26Q-32 0-32-6V-60Q-32-66-26-66Z',T)+P('M-32-6Q-32-12-26-12H28V0H-26Q-32 0-32-6Z',W)+P('M-14-52H14V-34H-14Z',H),gap:'M-26-66H22Q28-66 28-60V0H-26Q-32 0-32-6V-60Q-32-66-26-66Z'},
 glasses:{n:'안경',h:36,box:[-48,-40,96,46],
  art:P('M-42-30H-8V-16Q-10 0-25 0Q-42 0-42-18Z','#dfe7e1')+P('M42-30H8V-16Q10 0 25 0Q42 0 42-18Z','#dfe7e1')+L('M-8-23Q0-30 8-23',4)+L('M-34-22L-26-10M18-22L26-10'),gap:'M-42-30H-8Q0-32 8-30H42V-18Q42 0 25 0Q10 0 8-14Q0-20-8-14Q-10 0-25 0Q-42 0-42-18Z'},
 mask:{n:'마스크',h:48,box:[-54,-52,108,58],
  art:L('M-33-34C-54-40-54-8-33-12M33-34C54-40 54-8 33-12',3)+P('M-34-36Q0-50 34-36V-12Q20 0 0 0Q-20 0-34-12Z',W)+L('M-33-26Q0-34 33-26M-33-15Q0-20 33-15'),gap:'M-34-36Q0-50 34-36C54-40 54-8 34-12Q20 0 0 0Q-20 0-34-12C-54-8-54-40-34-36Z'},
 card:{n:'카드',h:56,box:[-46,-58,92,64],
  art:P('M-34-52H34Q40-52 40-46V-6Q40 0 34 0H-34Q-40 0-40-6V-46Q-40-52-34-52Z',T)+P('M-30-36H-12V-22H-30Z',H)+L('M-30-10H8M22-10H30M4-38H30',3),gap:'M-34-52H34Q40-52 40-46V-6Q40 0 34 0H-34Q-40 0-40-6V-46Q-40-52-34-52Z'},
 cable:{n:'충전기',h:58,box:[-44,-60,88,66],
  art:L('M-28-54V-44M-10-54V-44',5)+`<path d="M0-22H14Q34-22 34-11Q34-2 18-2" fill="none" stroke="${I}" stroke-width="8" stroke-linecap="round"/><path d="M0-22H14Q34-22 34-11Q34-2 18-2" fill="none" stroke="${H}" stroke-width="3.6" stroke-linecap="round"/>`+P('M-36-44H0V0H-36Z',W)+L('M-18-30L-23-20H-14L-19-11',3),gap:'M-36-54H0V-26H14Q39-26 39-11Q39 0 18 0H-36Z'},
 pills:{n:'약',h:70,box:[-30,-72,60,78],
  art:P('M-20-50H20V-4Q20 0 16 0H-16Q-20 0-20-4Z',H)+P('M-24-66H24V-50H-24Z',W)+P('M-20-40H20V-12H-20Z',W)+L('M0-34V-18M-8-26H8',4),gap:'M-24-66H24V-50H20V0H-20V-50H-24Z'},
 cream:{n:'선크림',h:88,box:[-28,-90,56,96],
  art:P('M-14-16L-22-76H22L14-16Z',W)+P('M-22-84H22V-75H-22Z',T)+P('M-14-16H14V0H-14Z',H)+`<circle cx="0" cy="-50" r="8" fill="${H}" stroke="${I}" stroke-width="2"/>`,gap:'M-22-84H22V-76L14-16V0H-14V-16L-22-76Z'},
 phone:{n:'휴대폰',h:82,box:[-28,-84,56,90],
  art:P('M-14-78H14Q20-78 20-72V-6Q20 0 14 0H-14Q-20 0-20-6V-72Q-20-78-14-78Z',T)+P('M-15-66H15V-12H-15Z',W)+L('M-4-72H4M-3-6H3'),gap:'M-14-78H14Q20-78 20-72V-6Q20 0 14 0H-14Q-20 0-20-6V-72Q-20-78-14-78Z'},
 pencase:{n:'필통',h:38,box:[-50,-40,100,46],
  art:P('M-36-34H36Q44-34 44-26V-6Q44 0 38 0H-38Q-44 0-44-6V-26Q-44-34-36-34Z',T)+`<path d="M-38-24H34" stroke="${W}" stroke-width="3" stroke-dasharray="5 4"/>`+P('M26-28H36V-10H26Z',H),gap:'M-36-34H36Q44-34 44-26V-6Q44 0 38 0H-38Q-44 0-44-6V-26Q-44-34-36-34Z'},
 lunch:{n:'도시락',h:56,box:[-46,-58,92,64],
  art:P('M-36-40H36V-6Q36 0 30 0H-30Q-36 0-36-6Z',W)+P('M-40-52H40V-40H-40Z',H)+P('M-8-46H8V-28H-8Z',T),gap:'M-40-52H40V-40H36V0H-36V-40H-40Z'},
 hat:{n:'모자',hang:1,h:62,box:[-42,-4,104,72],
  art:P('M-34 46C-34 16-16 6 0 6C18 6 34 18 34 46Z',T)+L('M0 6C-8 18-10 32-10 46M0 6C10 16 14 32 14 46')+P('M-35 46H34Q56 49 57 58Q30 63-4 57Q-30 55-35 46Z',H)+`<circle cx="0" cy="5" r="4" fill="${H}" stroke="${I}" stroke-width="2.4"/>`,gap:'M-34 46C-34 16-16 4 0 4C18 4 34 18 34 46Q56 49 57 58Q30 63-4 57Q-30 55-35 46Z'},
 bag:{n:'가방',hang:1,h:124,box:[-48,-4,96,134],
  art:`<path d="M-18 52C-18-4 18-4 18 52" fill="none" stroke="${I}" stroke-width="9"/><path d="M-18 52C-18-4 18-4 18 52" fill="none" stroke="${H}" stroke-width="4"/>`+P('M-38 48H38L42 122H-42Z',K)+P('M-16 74H16V98H-16Z',T),gap:'M-38 48H-21C-18-6 18-6 21 48H38L42 122H-42Z'},
 tag:{n:'',hang:1,h:112,box:[-42,-4,84,122],
  art:L('M0 0V34',3)+P('M-34 46L-16 24H16L34 46V112H-34Z',K)+`<circle cx="0" cy="36" r="5" fill="#f6f4ee" stroke="${I}" stroke-width="3"/>`,gap:'M-34 46L-16 24H16L34 46V112H-34Z'}
};

/* 이름을 쓰면 맞는 그림을 찾는다. 위에 있는 것이 먼저다. */
const WORDS = [['umbrella',/우산|양산|우비/],['bag',/가방|에코백|백팩|장바구니|쇼핑백|크로스백/],['shoes',/신발|실내화|운동화|구두|슬리퍼|체육화/],['pencase',/필통|볼펜|연필|펜슬|^펜$|샤프/],['book',/책|공책|교재|다이어리|수첩|문제집/],['laptop',/노트북|맥북|태블릿|아이패드|패드/],['card',/카드|학생증|신분증|사원증|출입증|면허증|여권/],['battery',/배터리/],['cable',/충전|케이블|어댑터|멀티탭/],['earbuds',/이어폰|에어팟|버즈|헤드폰|헤드셋/],['phone',/휴대폰|핸드폰|스마트폰|아이폰|갤럭시/],['tumbler',/텀블러|물병|물통|보온병|컵|커피/],['lunch',/도시락|반찬/],['gloves',/장갑/],['scarf',/목도리|머플러|스카프/],['hat',/모자|볼캡|비니/],['glasses',/안경|선글라스|렌즈/],['mask',/마스크/],['cream',/선크림|크림|로션|선스틱|치약/],['lipbalm',/립/],['pills',/^약|약$|약통|영양제|비타민|유산균/],['wallet',/지갑/],['keys',/열쇠|차키|집키|^키$/]];
export const guess = n => { n = n.replace(/\s/g, ''); return WORDS.find(w => w[1].test(n))?.[0] || 'tag'; };

/* 사진은 한 번만 짧은 주소(blob:)로 바꿔 쓴다. 그림 글자를 칸마다 그대로 넣으면 크고 여러 번 나올 때 글이 너무 길어져 화면이 안 그려진다.
   클로드 안의 시험판은 blob 주소가 막힐 수 있어 그대로 쓴다 */
const URLS = new Map();
function short(src) {
  if (TRIAL) return src;
  let u = URLS.get(src);
  if (!u) try { const [head, body] = src.split(','); URLS.set(src, u = URL.createObjectURL(new Blob([Uint8Array.from(atob(body), c => c.charCodeAt(0))], { type: head.slice(5).split(';')[0] }))); } catch { u = src; }
  return u;
}
/* 그림 하나의 모양. 사진으로 넣은 물건은 k가 'p숫자'이고, 윤곽선 점을 0~1로 저장해 둔다. */
export function shape(k) {
  const p = st.pics?.[k];
  if (!p) return ART[k] || ART.tag;
  const f = p.hang ? Math.min(120 / p.w, 150 / p.h) : Math.min(96 / p.w, 90 / p.h), w = p.w * f, h = p.h * f, x = -w / 2, y = p.hang ? 18 : -h;
  return {
    n: '', hang: p.hang, h: p.hang ? h + 18 : h, w,
    box: [x - 5, (p.hang ? 0 : y) - 5, w + 10, (p.hang ? h + 18 : h) + 10],
    art: (p.hang ? L('M0 0V26', 3) : '') + `<image href="${short(p.src)}" x="${x}" y="${y}" width="${w}" height="${h}"/>`,
    gap: p.pts.map(c => c.map((v, i) => i % 2 ? (y + v * h).toFixed(1) : (i ? 'L' : 'M') + (x + v * w).toFixed(1)).join(' ') + 'Z').join('')
  };
}
export const thumb = k => { const a = shape(k); return `<svg class="th" viewBox="${a.box.join(' ')}" aria-hidden="true"><g transform="rotate(${a.rot || 0})">${a.art}</g></svg>`; };
