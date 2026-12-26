/* 저장과 말 다듬기. 모든 자료는 쓰는 폰의 localStorage에만 둔다. */
import { repair } from './repair.js';

const KEY = 'deullak-next-2';
export const st = {};

export const first = () => ({
  v: 1,
  things: [
    { id: 1, n: '지갑', k: 'wallet', w: 'always' },
    { id: 2, n: '우산', k: 'umbrella', w: 'rain' },
    { id: 3, n: '장갑', k: 'gloves', w: 'cold' },
    { id: 4, n: '립밤', k: 'lipbalm', w: 'dry' },
    { id: 5, n: '보조배터리', k: 'battery', w: 'late' }
  ],
  next: 6, pics: {},
  home: '22:00', city: { n: '서울', la: 37.57, ln: 126.98, by: 'first' }, wx: null, man: null, skip: [],
  trk: { on: false, asked: false, gap: 5, awake: true },
  places: [],          // 찾았거나 직접 놓은 곳 {n, la, ln}
  trip: null,          // 지금 외출
  trips: [],           // 끝난 외출. 하루에 여러 번 나가도 따로 쌓는다
  finds: []            // 외출 기록 없이 찾은 물건
});

let full = false;
export function load() {
  let d = null;
  try { d = JSON.parse(localStorage.getItem(KEY)); } catch { /* 저장이 막힌 화면 */ }
  Object.assign(st, first(), repair(d, first(), dayKey));       // 모양이 틀린 값만 기본값으로(repair.js)
  const old = Date.now() - 30 * 864e5;          // 위치 기록은 30일 뒤 지운다
  for (const t of st.trips) if (t.tout < old) t.trail = [];
}
export function save() {
  try { localStorage.setItem(KEY, JSON.stringify(st)); full = false; }
  catch (e) { if (!full && e?.name === 'QuotaExceededError') { full = true; dispatchEvent(new CustomEvent('full')); } }
}
export function wipe() { for (const k in st) delete st[k]; Object.assign(st, first()); save(); }
/* 파일에서 가져온 자료(js/backup.js가 확인한 것)로 바꾼다. 저장이 안 되면 던지고, 지금 자료는 그대로 둔다.
   지나온 길 기록을 켤지는 이 폰에서 정한 대로 둔다 */
export function replace(data) {
  const base = first(), next = { ...base, ...data, trk: { ...base.trk, ...data.trk, on: !!st.trk.on, asked: !!st.trk.asked } };
  localStorage.setItem(KEY, JSON.stringify(next));
  for (const k in st) delete st[k]; Object.assign(st, next);
}

/* 새벽 4시까지는 전날로 친다 */
const pad = n => String(n).padStart(2, '0');
export const dayKey = (t = Date.now()) => { const d = new Date(t - 4 * 36e5); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
export const WD = '일월화수목금토';
export const weekday = k => new Date(k + 'T12:00').getDay();
export const mdSay = k => { const [, m, d] = k.split('-'); return `${+m}월 ${+d}일`; };

const part = h => h < 5 || h >= 21 ? '밤' : h < 12 ? '아침' : h < 18 ? '낮' : '저녁';
export const hourSay = h => `${part(+h)} ${+h % 12 || 12}시`;
export const timeSay = t => { const d = new Date(t), h = d.getHours(); return `${part(h)} ${h % 12 || 12}:${pad(d.getMinutes())}`; };
/* '낮 3:00~4:40' */
export const spanSay = (a, b) => { const x = timeSay(a), y = timeSay(b); return `${x}~${x[0] === y[0] ? y.replace(/^\S+ /, '') : y}`; };
export const durSay = ms => { const m = Math.max(1, Math.round(ms / 6e4)), h = m / 60 | 0; return (h ? `${h}시간 ` : '') + (m % 60 || !h ? `${m % 60}분` : '').trim(); };
export const farSay = m => m < 1000 ? `${Math.max(10, Math.round(m / 10) * 10)}m` : `${(m / 1000).toFixed(1)}km`;

const NUM = ['', '한', '두', '세', '네', '다섯', '여섯', '일곱', '여덟', '아홉', '열'];
export const cnt = n => NUM[n] ? NUM[n] + ' 개' : n + '개';
/* 받침에 맞춰 이/가, 을/를, 은/는을 붙인다 */
export const josa = (w, a, b) => { const c = w.charCodeAt(w.length - 1) - 44032; return w + (c >= 0 && c < 11172 && c % 28 ? a : b); };
export const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);

export const $ = i => document.getElementById(i);
export const far = (a, b) => { const k = Math.PI / 180, x = (b[1] - a[1]) * k * Math.cos((a[0] + b[0]) / 2 * k), y = (b[0] - a[0]) * k; return Math.hypot(x, y) * 6371000; };

/* 클로드 안의 시험판에서는 바깥 자료가 막힌다. 이때만 예시 날씨와 예시 지도를 쓴다 */
export const TRIAL = !!globalThis.claude;
