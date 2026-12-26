/* 귀와 손으로 알려 주기: 질문 읽어 주기와 짧은 진동. 누른 것에 대한 대답으로만 하고, 안 되는 폰에서는 아무것도 하지 않는다.
   읽어 주기는 폰에 깔린 글 읽기(TTS)를 쓴다. 진동은 아이폰 Safari에 없다. */
const BUZZ = { go: 30, miss: [70, 60, 70], found: [30, 50, 60] };      // 챙김, 빠진 물건, 찾음 (ms)
export const buzz = (kind, nav = globalThis.navigator) => !!nav?.vibrate?.(BUZZ[kind]);

const korean = v => /^ko/i.test(v.lang);
/* 목소리 목록을 늦게 주는 브라우저가 있어 비어 있으면 된다고 본다. 목록이 있는데 한국어가 없으면 못 읽는다 */
export function canRead(g = globalThis) {
  if (!g.speechSynthesis?.getVoices || !g.SpeechSynthesisUtterance) return false;
  const v = g.speechSynthesis.getVoices(); return !v.length || v.some(korean);
}

let now = '', turn = 0, held = null;        // 읽고 있는 글. 크롬은 utterance를 잡아 두지 않으면 끝났다는 알림을 빠뜨린다
export function stopReading() { if (!now) return; now = ''; turn++; globalThis.speechSynthesis?.cancel(); }
/* 화면을 다시 그릴 때 부른다. 질문이 그대로면 계속 읽는다 */
export const keepReading = text => { if (now && text !== now) stopReading(); };
export function read(text, fail = () => {}) {
  stopReading(); if (!canRead()) return fail();
  const s = globalThis.speechSynthesis, u = held = new globalThis.SpeechSynthesisUtterance(text), v = s.getVoices().find(korean), me = ++turn;
  let heard = false;
  const failed = () => { if (me === turn) { now = ''; turn++; fail(); } };
  u.lang = 'ko-KR'; if (v) u.voice = v;
  u.onstart = () => { heard = true; };
  u.onend = () => { heard = true; if (me === turn) now = ''; };
  u.onerror = e => { if (e.error !== 'interrupted' && e.error !== 'canceled') failed(); };
  now = text; s.speak(u);
  setTimeout(() => { if (!heard && !s.speaking && !s.pending) failed(); }, 4000)?.unref?.();      // 아무 일도 안 일어나면 알린다
}

globalThis.speechSynthesis?.getVoices?.();                    // 목소리 목록을 미리 받아 둔다
globalThis.addEventListener?.('pagehide', stopReading);       // 크롬은 새로 고침 뒤에도 계속 읽는다
globalThis.document?.addEventListener?.('visibilitychange', () => { if (globalThis.document.hidden) stopReading(); });
