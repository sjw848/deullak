/* 아래에서 올라오는 창들: 실제 통계와 견주기, 지하철에 두고 내렸을 때, QR 이름표, 평일 아침 알림, 홈 화면에 두기 */
import { st, save, $, esc } from './store.js';
import { sheet } from './sheet.js';
import * as G from './genrank.js';
import { SUBWAY, POLICE, compare, headline, walletAsk } from './real.js';
import { ics, gcal, tag } from './make.js';

const close = '<button class="b on" data-a="x">닫기</button>';

export const sources = () => `실제 접수: <a href="${SUBWAY.src}" target="_blank" rel="noopener">서울교통공사 ${SUBWAY.year}년 통계</a>(보도). AI 답변: 출처 ${G.link('', 'GenRank.com')}, ${G.weeks()} 측정.`;

/* 첫 화면 아래 상자. 지하철을 고른 날에는 지갑 챙기라는 말이 된다. 키가 낮은 폰에서는 숨기고 0편 문장 끝의 ‘지하철 비교’가 대신한다(app.css) */
export function teaser(plan) {
  const a = G.data && G.tb.wallet?.at.subway; if (!a?.of) return '';
  const out = plan.includes('subway');
  const head = out ? '지하철에선 지갑도 확인.' : '지하철 분실 1위는 지갑.';
  const w = walletAsk(G.tb).noun, more = a.n ? `AI의 ${w} 답변 ${a.of}편 중 ${a.n}편만 지하철을 말해요.` : out ? `분실 1위인데 AI의 ${w} 답변 ${a.of}편엔 지하철이 없어요.` : `AI의 ${w} 답변 ${a.of}편엔 지하철이 없어요.`;
  return `<button class="real" data-cmp><span><b>${head}</b> ${more}</span><em>비교</em></button>`;
}
export function compareSheet() {
  const o = G.data?.all.outside; if (!o) return;
  sheet(`<h2>지하철에서 제일 많이 잃는 건 지갑이에요</h2><p class="sub">${headline(G.tb)}${walletAsk(G.tb).slug ? ` ${G.askLink(walletAsk(G.tb).slug, '이 질문 보기')}` : ''}</p>${compare(G.tb)}
    <p class="found">밖에서 쓰는 곳을 말한 AI 답변 <b>${G.num(o.n)}편</b> 가운데, 잃어버렸을 때 찾는 법까지 말한 답은 <b>${G.num(o.find)}편</b>이에요.</p>
    <div class="two"><button class="b" data-a="metro">두고 내렸다면</button>${close}</div><p class="sub src">${sources()}</p>`, { metro: centerSheet });
}

export function centerSheet() {
  const tel = t => `<a href="tel:${t}">${t}</a>`;
  sheet(`<h2>지하철에 두고 내렸다면</h2>
    <ol class="do"><li>내린 시각, 몇 호선, 몇 번째 칸이었는지 적어 두세요.</li><li>가까운 역 직원이나 ${tel(SUBWAY.hotline)}에 바로 알리세요.</li><li>주운 물건은 그날 경찰민원24에 올라와요. 유실물센터에는 일주일만 있고, 그 뒤에는 경찰서로 가요.</li></ol>
    <ul class="tel">${SUBWAY.centers.map(([l, n, t]) => `<li><span><b>${l}</b> ${n}</span>${tel(t)}</li>`).join('')}</ul>
    <p class="sub">센터는 평일 9시부터 18시까지 열어요. 서울 1~8호선 안내예요. 1호선의 서울역~청량리 밖은 코레일 ${tel(SUBWAY.korail)}에 물어보고, 9호선은 운영사가 달라요. 출처: <a href="${SUBWAY.guide}" target="_blank" rel="noopener">센터 안내</a>, <a href="${SUBWAY.keep}" target="_blank" rel="noopener">보관 기간</a>.</p>
    <div class="two"><a class="b" href="${POLICE}" target="_blank" rel="noopener">주운 물건 검색</a>${close}</div>`);
}

/* 이름표: QR과 글을 한 장 그림으로 그린다. 번호는 이 폰에만 남는다 */
async function card(t, name) {
  const { qrcode } = await import('./vendor/qrcode.js'); qrcode.stringToBytes = s => [...new TextEncoder().encode(s)];
  await document.fonts?.load('800 56px Pretendard', '주우셨나요').catch(() => {});
  const q = qrcode(0, 'M'); q.addData(t.qr, 'Byte'); q.make();
  const c = document.createElement('canvas'), g = c.getContext('2d'), n = q.getModuleCount(), m = Math.floor(432 / (n + 8)), size = m * n, x0 = Math.round(24 + (432 - size) / 2), y0 = Math.round((480 - size) / 2);      // 반 칸에 걸치면 칸 사이에 회색 금이 생겨 안 읽힌다
  c.width = 900; c.height = 480; g.fillStyle = '#fff'; g.fillRect(0, 0, 900, 480); g.strokeStyle = '#0f4c4a'; g.lineWidth = 8; g.strokeRect(4, 4, 892, 472);
  g.fillStyle = '#000'; for (let r = 0; r < n; r++) for (let k = 0; k < n; k++) if (q.isDark(r, k)) g.fillRect(x0 + k * m, y0 + r * m, m, m);
  const say = (s, y, size, w = 600, color = '#0f4c4a') => { g.fillStyle = color; g.font = `${w} ${size}px Pretendard, system-ui, sans-serif`; g.fillText(s, 480, y, 388); };
  say('주우셨나요?', 128, 62, 800); say('QR을 찍고 알려 주세요', 188, 34); say(name, 286, 40, 800, '#b83f1d'); say(t.show, 344, 36, 700); say('들락날락 이름표', 432, 24, 500, '#4d605c');
  return c;
}
export function tagSheet(x) {
  sheet(`<h2>${esc(x.n)} 이름표</h2><p class="sub">주운 사람이 QR을 찍으면 바로 연락할 수 있어요. 저장해서 인쇄한 뒤 물건이나 케이스 안에 붙이세요.</p>
    <h3>연락받을 곳</h3><input type="text" id="tg" class="wide" maxlength="60" value="${esc(st.tag || '')}" placeholder="010 번호나 오픈채팅 주소" aria-label="연락받을 곳" autocomplete="off" autocapitalize="off">
    <p class="sub" id="tn" role="status"></p><img id="ti" class="tagimg" alt="" hidden>
    <div class="two"><button class="b" data-a="share" hidden id="tsh">보내기</button><a class="b on" id="ts" download="name-tag.png" hidden>이름표 저장</a></div>
    <p class="sub">이 번호는 이 폰에만 저장돼요. 다만 QR에는 그대로 담기니, 번호를 알리기 싫으면 카카오톡 오픈채팅 주소를 넣으세요.</p><div class="two">${close}</div>`,
    { share: () => file && navigator.share({ files: [file] }).catch(() => {}) });
  let file = null, turn = 0;
  const draw = async () => {
    const me = ++turn, v = $('tg').value, t = tag(v), img = $('ti');
    file = null; img.hidden = $('ts').hidden = $('tsh').hidden = true;
    $('tn').textContent = t ? '' : v.trim() ? '010으로 시작하는 번호나 open.kakao.com/o/ 로 시작하는 주소를 넣어 주세요.' : '번호나 오픈채팅 주소를 넣으면 이름표가 만들어져요.';
    if (!t) return;
    st.tag = v.trim(); save();
    try {
      const c = await card(t, x.n); if (me !== turn || !$('ti')) return;
      img.src = $('ts').href = c.toDataURL('image/png'); img.alt = `${x.n} 이름표. 주우셨나요? QR을 찍고 알려 주세요. ${t.show}`; img.hidden = $('ts').hidden = false;
      c.toBlob(b => { if (me !== turn || !$('tsh') || !b) return; file = new File([b], 'name-tag.png', { type: 'image/png' }); $('tsh').hidden = !navigator.canShare?.({ files: [file] }); });
    } catch (e) { console.warn(e); if ($('tn')) $('tn').textContent = '이름표를 그리지 못했어요. 인터넷이 이어진 뒤 다시 열어 주세요.'; }
  };
  $('tg').oninput = draw; draw();
}

let cal = '';
/* 캘린더에 정말 들어갔는지는 앱이 알 수 없다. 누른 뒤에 남은 일을 창에 적고, 닫으면 done(넣기를 눌렀는지)을 부른다.
   구글 캘린더 링크에는 알림 시점을 담지 않아, 새 일정이 언제 울리는지는 그 캘린더의 설정을 따른다(https://support.google.com/calendar/answer/37242) */
export function remindSheet(done) {
  let added = false;
  sheet(`<h2>평일 아침 일정을 넣을까요?</h2><p class="sub">쓰는 캘린더에 월~금 일정이 하나 생겨요. 일정 안의 주소를 누르면 들락날락이 열려요. 그만 받으려면 그 일정을 지우세요.</p>
    <label class="row">일정 시각<input type="time" id="rm" value="${st.remind || '08:00'}"></label>
    <div class="two"><a class="b on" id="rg" data-a="added" target="_blank" rel="noopener">구글 캘린더에 넣기</a></div><div class="two"><a class="b" id="ri" data-a="added" download="deullak.ics">캘린더 파일 받기</a></div>
    <p class="sub" id="rs" role="status">구글 캘린더는 그 캘린더의 알림 설정대로 울려요. 아이폰은 파일을 받아 열어서 넣어요.</p><div class="two">${close}</div>`,
    {
      added: b => {      // 단추를 눌렀을 때만 넣은 것으로 친다
        st.remind = $('rm').value || '08:00'; save(); added = true;
        $('rs').textContent = b.id === 'rg' ? '아직이에요. 열린 구글 캘린더에서 ‘저장’을 눌러야 일정이 생겨요. 울리는 때는 캘린더의 알림 설정을 따라요.' : '아직이에요. 받은 파일(deullak.ics)을 열어 캘린더에 넣어야 일정이 생겨요.';
        $('rs').className = 'sub hot'; $('rs').scrollIntoView({ block: 'nearest' });
      }
    }, () => done?.(added));
  const set = () => {
    const v = $('rm').value || '08:00', url = location.origin + location.pathname;
    $('rg').href = gcal(v, url);
    if (cal) URL.revokeObjectURL(cal); $('ri').href = cal = URL.createObjectURL(new Blob([ics(v, url)], { type: 'text/calendar' }));
  };
  $('rm').onchange = set; set();
}

let ask = null;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); ask = e; });
export const standalone = () => matchMedia('(display-mode:standalone)').matches || navigator.standalone === true;
export function install() {
  if (ask) { ask.prompt(); ask = null; return; }
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent);
  sheet(`<h2>홈 화면에 두기</h2><p class="sub">${ios ? 'Safari 아래쪽의 공유 단추를 누르고 ‘홈 화면에 추가’를 고르세요.' : '브라우저 메뉴에서 ‘앱 설치’나 ‘홈 화면에 추가’를 고르세요.'}</p>
    <p class="sub">한 번 연 뒤에는 인터넷이 없어도 챙기기, 확인, 기록을 쓸 수 있어요.</p><div class="two">${close}</div>`);
}
