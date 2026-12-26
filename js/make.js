/* 캘린더 알림과 QR 이름표에 넣을 글. 서버 없이 폰에서 만든다. 화면과 상관없다(scripts/test.mjs로 시험한다). */
const p = n => String(n).padStart(2, '0');
const stamp = d => `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}T${p(d.getHours())}${p(d.getMinutes())}00`;
/* 다음 평일 그 시각 */
function next(time, now) {
  const [h, m] = time.split(':').map(Number), d = new Date(now); d.setHours(h, m, 0, 0);
  while (d <= now || d.getDay() % 6 === 0) d.setDate(d.getDate() + 1);
  return d;
}
export const first = (time, now = new Date()) => stamp(next(time, now));
const TITLE = '들락날락: 챙길 물건 확인', TEXT = '오늘 가는 곳을 누르고 두고 오기 쉬운 물건을 확인하세요.', RULE = 'FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR';
const span = (time, now) => { const a = next(time, now); return [stamp(a), stamp(new Date(+a + 6e5))]; };
export function ics(time, url, now = new Date()) {
  const [a, b] = span(time, now);
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//deullak//KO', 'BEGIN:VEVENT', `UID:${a}@deullak`, `DTSTAMP:${new Date(now).toISOString().replace(/[-:]|\.\d+/g, '')}`,
    `DTSTART:${a}`, `DTEND:${b}`, `RRULE:${RULE}`, `SUMMARY:${TITLE}`, `DESCRIPTION:${TEXT}\\n${url}`, `URL:${url}`,
    'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${TITLE}`, 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR', ''].join('\r\n');
}
export function gcal(time, url, now = new Date()) {
  const q = new URLSearchParams({ action: 'TEMPLATE', text: TITLE, dates: span(time, now).join('/'), recur: `RRULE:${RULE}`, details: `${TEXT}\n${url}` });
  return `https://calendar.google.com/calendar/render?${q}`;
}
/* 이름표 QR에 담을 것: 휴대전화 번호(찍으면 문자 창이 열린다)나 카카오톡 오픈채팅 주소. 다른 것은 받지 않는다 */
export function tag(value) {
  const v = String(value).trim(), num = v.replace(/[\s-]/g, '');
  if (/^[\d\s-]+$/.test(v) && /^01[016789]\d{7,8}$/.test(num)) return { qr: `SMSTO:${num}:주운 물건 때문에 연락드려요.`, show: `문자 ${num.replace(/^(\d{3})(\d{3,4})(\d{4})$/, '$1-$2-$3')}` };
  const m = /^(?:https:\/\/)?open\.kakao\.com\/o\/([A-Za-z0-9]+)$/.exec(v);
  return m ? { qr: `https://open.kakao.com/o/${m[1]}`, show: '카카오톡 오픈채팅' } : null;
}
