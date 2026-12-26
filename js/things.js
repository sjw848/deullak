/* 내 물건: 오늘 화면과 같은 진열장, 물건마다 한 장, 설정 */
import { st, save, wipe, replace, $, esc, josa, mdSay, dayKey, TRIAL } from './store.js';
import { pack, unpack, summary, LIMIT } from './backup.js';
import * as T from './trip.js';
import * as G from './genrank.js';
import { spots, PLACE, sort, SHOW } from './use.js';
import { cabinet } from './shelf.js';
import { thumb, guess, ART } from './art.js';
import { sheet, shut, toast } from './sheet.js';
import { photo } from './photo.js';
import { refresh } from './weather.js';
import { placeSheet } from './place.js';
import { track } from './trail.js';
import { app } from './app.js';
import { home } from './map.js';
import { tagSheet, remindSheet, install, standalone } from './extra.js';

const WHEN = { always: '매일', rain: '비 올 때', cold: '추울 때', dry: '건조할 때', sun: '햇볕 셀 때', late: '늦게 올 때' };
const whenBtns = w => `<div class="chips three" role="group" aria-label="언제 챙길까요">${Object.entries(WHEN).map(([k, n]) => `<button data-a="w" data-v="${k}" aria-pressed="${k === w}">${n}</button>`).join('')}</div>`;
const press = v => { for (const b of document.querySelectorAll('#sheet [data-a=w]')) b.setAttribute('aria-pressed', b.dataset.v === v); };
const DAILY = { umbrella: 'rain', gloves: 'cold', scarf: 'cold', hat: 'cold', lipbalm: 'dry', cream: 'sun', glasses: 'sun', battery: 'late', cable: 'late' };

/* 물건 더하기. today면 오늘 진열장에도 올린다 */
export function addSheet(today, done) {
  const t = st.trip, on = new Set(t.items.map(i => i.id)), mine = today ? st.things.filter(x => !on.has(x.id)) : [];
  let k = 'tag', w = 'always', touched = false, pic = '';
  const after = (x, isNew) => {
    if (t.ph === 'out' && today && !t.own.includes(x.id)) t.own.push(x.id);
    save(); shut(); done(x.id);
    toast(isNew ? `${josa(x.n, '이', '가')} ${t.ph === 'out' && today ? '오늘 진열장과 내 물건' : '내 물건'}에 있어요.` : `${josa(x.n, '을', '를')} 오늘 진열장에 올렸어요.`, !today);
  };
  const make = () => {
    const n = $('nn').value.trim(); if (!n) { $('nn').focus(); return note('물건 이름을 먼저 쓰세요.'); }
    const same = st.things.find(x => x.n === n);
    if (same) { if (pic) { same.k = pic; pic = ''; } if (today && !on.has(same.id)) return after(same, false); return note(`${josa(n, '은', '는')} 이미 있어요. 다른 이름을 써 주세요.`); }
    const x = { id: st.next++, n, k: pic || k, w }; pic = ''; st.things.push(x); after(x, true);
  };
  const note = x => { $('ns').textContent = x; };
  sheet(`<h2>${today ? '오늘 챙길 물건' : '물건 더하기'}</h2>
    ${mine.length ? `<p class="sub">내 물건에서 고르기</p><div class="pick">${mine.map(x => `<button data-a="old" data-v="${x.id}">${thumb(x.k)}<span>${esc(x.n)}</span></button>`).join('')}</div><h3>새 물건</h3>` : ''}
    <div class="new"><div id="pv">${thumb('tag')}</div><input type="text" id="nn" maxlength="10" placeholder="예: 에어팟" aria-label="물건 이름" autocomplete="off" enterkeyhint="done"></div>
    <p class="sub" id="ns" role="status">이름을 쓰면 맞는 그림이 나와요.</p>
    <h3>언제 챙길까요?</h3>${whenBtns(w)}
    <div class="two"><label class="b">사진으로 넣기<input type="file" id="nf" accept="image/*"></label><button class="b on" data-a="ok">넣기</button></div>`,
    { old: b => after(st.things.find(x => x.id === +b.dataset.v), false), w: b => { w = b.dataset.v; touched = true; press(w); }, ok: make });
  $('nn').oninput = () => { k = guess($('nn').value); $('pv').innerHTML = thumb(k); if (!touched) press(w = DAILY[k] || 'always'); };
  $('nn').onkeydown = e => { if (e.key === 'Enter') make(); };
  $('nf').onchange = e => {
    const n = $('nn').value.trim(); if (!n) { note('물건 이름을 먼저 쓰고 사진을 고르세요.'); e.target.value = ''; return $('nn').focus(); }
    const ww = w, old = st.things.find(x => x.n === n); if (old && !(today && !on.has(old.id))) { e.target.value = ''; return note(`${josa(n, '은', '는')} 이미 있어요. 다른 이름을 써 주세요.`); }
    photo(e.target.files[0], id => { if (old) { old.k = id; return after(old, false); } const x = { id: st.next++, n, k: id, w: ww }; st.things.push(x); after(x, true); });
  };
}

function item(id) {
  const x = st.things.find(t => t.id === id), l = T.lostOf(x.n), miss = T.lostNow().find(q => q.item.n === x.n), sp = spots(G.tb, x.k)[0], fact = sp?.n >= SHOW ? G.cite(x.k, sp.p) : G.told(x.k, x.w) || G.told(x.k, 'always'), lock = T.renameBlock(x);
  sheet(`<div class="big">${thumb(x.k)}</div><h2>${esc(x.n)}</h2>${miss ? `<p class="sub hot">${mdSay(miss.trip.date)}에 두고 온 뒤 아직 못 찾았어요.</p>` : ''}
    <div class="two"><label class="b">사진으로 바꾸기<input type="file" id="tf" accept="image/*"></label><button class="b on" data-a="hunt">지도로 찾기</button></div>
    <button class="b wide" data-a="tag">QR 이름표 만들기</button>
    <h3>언제 챙길까요?</h3>${whenBtns(x.w)}
    <h3>이름</h3><input type="text" id="rn" class="wide" maxlength="10" value="${esc(x.n)}" aria-label="물건 이름" autocomplete="off" enterkeyhint="done"${lock ? ' disabled' : ''}><p class="sub" id="rn-s" role="status">${lock}</p>
    <h3>특징</h3><input type="text" id="tm" class="wide" maxlength="40" value="${esc(x.memo || '')}" placeholder="예: 손잡이에 파란 끈" aria-label="특징">
    <h3>잃어버린 적</h3>${l.length ? `<ul class="hist">${l.slice(0, 6).map(q => `<li><span>${mdSay(q.d)}</span><em class="${q.ok ? 'ok' : ''}">${q.ok ? (q.at ? `${esc(q.at)}에서 찾음` : '찾음') : '찾는 중'}</em></li>`).join('')}</ul>` : '<p class="sub">아직 없어요.</p>'}
    ${fact ? `<p class="fact">${fact}</p>` : ''}
    <button class="lk" data-a="del">내 물건에서 빼기</button>`,
    {
      w: b => { x.w = b.dataset.v; press(x.w); save(); render(); },
      tag: () => tagSheet(x),
      hunt: () => { shut(); miss ? app.hunt(miss.item, miss.trip) : app.hunt({ n: x.n, k: x.k }); },
      del: b => { if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = `정말 ${josa(x.n, '을', '를')} 뺄까요? 기록은 남아요`; return; } st.things = st.things.filter(t => t !== x); clean(); save(); shut(); render(); }
    });
  $('tm').onchange = e => { x.memo = e.target.value.trim(); save(); };
  $('rn').onkeydown = e => { if (e.key === 'Enter') e.target.blur(); };
  $('rn').onchange = e => {
    const n = e.target.value.trim(), why = n ? T.renameBlock(x, n) : '';
    $('rn-s').textContent = why;
    if (!n || why || n === x.n) { e.target.value = x.n; return; }
    const g = guess(n), k = g !== 'tag' && x.k === guess(x.n) && g !== x.k ? g : undefined;      // 이름에 맞춰 골랐던 그림만 새 이름을 따라간다
    T.rename(x, n, k); home(); save(); render();      // 지도에서 하던 찾기는 옛 이름을 들고 있어서 처음으로 돌린다
    const box = e.target.closest('.in'); box.querySelector('h2').textContent = n; box.querySelector('.big').innerHTML = thumb(x.k);
  };
  $('tf').onchange = e => photo(e.target.files[0], id => { x.k = id; for (const i of st.trip.items) if (i.id === x.id) i.k = id; clean(); save(); render(); item(x.id); });
}
/* 어디에도 쓰이지 않는 사진은 지운다 */
function clean() { const used = new Set([...st.things, ...T.records().flatMap(t => t.items), ...(st.trip?.items || []), ...st.finds].map(i => i.k)); for (const k in st.pics) if (!used.has(k)) delete st.pics[k]; }

function setting() {
  sheet(`<h2>설정</h2>
    <div class="row">날씨 지역<button class="gear" data-a="place">${esc(st.city.n)}${st.city.by === 'gps' ? ', 따라가는 중' : ''}</button></div>
    <label class="row">돌아오는 시각<input type="time" id="s-h" value="${st.home}"></label>
    <label class="row">지나온 길 기록<input type="checkbox" id="s-t"${st.trk.on ? ' checked' : ''}></label>
    <label class="row">기록 간격<select id="s-g">${[1, 5, 10, 30].map(n => `<option value="${n}"${n === st.trk.gap ? ' selected' : ''}>${n}분마다</option>`).join('')}</select></label>
    <label class="row">기록하는 동안 화면 켜 두기<input type="checkbox" id="s-w"${st.trk.awake ? ' checked' : ''}></label>
    <p class="sub" id="s-m" role="status">나간 뒤부터 돌아올 때까지, 앱이 화면에 떠 있을 때만 기록해요. 화면을 끄거나 다른 앱을 보면 멈춰요.</p>
    <div class="row">평일 아침 알림<button class="gear" data-a="remind">${st.remind ? '다시 넣기' : '넣기'}</button></div>
    ${standalone() ? '' : '<div class="row">홈 화면에 두기<button class="gear" data-a="install">두기</button></div>'}
    <h3>내 자료</h3><p class="sub">물건, 사진, 위치, 기록은 이 폰에만 있어요. 지나온 길은 30일 뒤 지워져요. 찾은 자리와 지도에 찍은 자리는 ‘위치 기록 지우기’를 누를 때까지 남아요. 지도를 보거나 길을 찾으면 보이는 구역의 자료를 아래 서버에서 받아요.</p>
    ${TRIAL ? '' : '<p class="sub">폰을 바꿀 때는 파일로 저장해서 새 폰에서 가져오세요.</p><div class="two"><button class="b" data-a="out">파일로 저장</button><label class="b">파일에서 가져오기<input type="file" id="s-f"></label></div>'}
    <button class="lk" data-a="trail">위치 기록 지우기</button> <button class="lk" data-a="wipe">모두 지우고 처음부터</button>
    <h3>자료 출처</h3><ul class="plain src"><li>AI 답변: 출처 <a href="https://www.genrank.com/ko-kr/" target="_blank" rel="noopener">GenRank.com</a></li><li>날씨: <a href="https://open-meteo.com/" target="_blank" rel="noopener">Open-Meteo</a> (CC BY 4.0)</li><li>지역 경계: 통계청 행정구역 경계 2018, 시내 자리: GeoNames (CC BY 4.0)</li><li>지도: <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap 기여자</a></li><li>걷는 길: <a href="https://openfreemap.org" target="_blank" rel="noopener">OpenFreeMap</a> <a href="https://www.openmaptiles.org/" target="_blank" rel="noopener">© OpenMapTiles</a> Data from <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a></li></ul>
    <div class="two"><button class="b on" data-a="x">닫기</button></div>`,
    {
      place: () => placeSheet(setting), out: () => saveSheet(),
      remind: () => remindSheet(), install: () => install(),
      trail: b => sure(b, '지나온 길과 지도 자리를 다 지울까요?', () => { T.forgetPlaces(); home(); save(); b.textContent = '지웠어요'; }),
      wipe: b => sure(b, '물건과 기록을 모두 정말 지울까요?', () => { wipe(); home(); T.roll(); refresh(true); shut(); app.show('today'); })
    }, render);
  const sure = (b, x, f) => { if (b.dataset.sure) return f(); b.dataset.sure = 1; b.textContent = x; };
  $('s-h').onchange = e => { if (e.target.value) { st.home = e.target.value; save(); } };
  $('s-t').onchange = e => { st.trk.on = e.target.checked; st.trk.asked = true; save(); track(); };
  $('s-g').onchange = e => { st.trk.gap = +e.target.value; save(); };
  $('s-w').onchange = e => { st.trk.awake = e.target.checked; save(); track(); };
  if (!TRIAL) $('s-f').onchange = e => { const f = e.target.files[0]; e.target.value = ''; bring(f); };      // 클로드 안의 시험판은 이 방식의 내려받기가 안 될 수 있어 두지 않는다
}

/* ---------- 내 자료를 파일로 옮기기. 무엇을 담고 어떻게 확인하는지는 js/backup.js */
const inside = s => `물건 ${s.things}개, 사진 ${s.pics}장, 기록 ${s.trips}번`;
const failed = (h, why) => sheet(`<h2>${h}</h2><p class="sub hot" role="alert">${why}</p><p class="sub">지금 자료는 그대로예요.</p><div class="two"><button class="b on" data-a="back">설정으로</button></div>`, { back: setting }, render);
let made = '';
function saveSheet() {
  let file, s;
  try { file = pack(st); s = summary(unpack(file).data); } catch (e) { console.warn(e); return failed('파일을 만들지 못했어요', e.name === 'Error' ? e.message : '자료를 파일에 담지 못했어요.'); }      // 다시 읽히는 파일만 내준다
  if (made) URL.revokeObjectURL(made);
  made = URL.createObjectURL(new Blob([file], { type: 'application/json' }));
  sheet(`<h2>파일로 저장</h2><p class="sub">${inside(s)}과 설정을 파일 하나에 담아요.</p>
    ${s.where.length ? `<p class="sub hot">위치 정보도 들어가요: ${s.where.join(', ')}.</p>` : ''}${s.tag ? '<p class="sub hot">이름표에 넣은 연락처도 들어가요.</p>' : ''}
    <p class="sub">파일을 가진 사람은 내용을 모두 볼 수 있어요. 새 폰으로 옮긴 뒤, 거기서 설정의 ‘파일에서 가져오기’를 누르세요.</p>
    <div class="two"><button class="b" data-a="back">뒤로</button><a class="b on" href="${made}" download="deullak-${dayKey()}.json">파일 받기</a></div>`, { back: setting }, render);
}
/* 가져오기: 다 읽고 확인한 뒤에, 한 번 더 묻고 바꾼다 */
async function bring(f) {
  if (!f) return;
  const no = why => failed('가져오지 못했어요', why);
  if (f.size > LIMIT) return no('파일이 너무 커요. 들락날락에서 저장한 파일을 골라 주세요.');
  let body, r;
  try { body = await f.text(); } catch { return no('파일을 읽지 못했어요.'); }
  try { r = unpack(body); } catch (e) { console.warn(e); return no(e.name === 'Error' ? e.message : '들락날락에서 저장한 파일이 아니에요.'); }
  const s = summary(r.data);
  sheet(`<h2>이 파일로 바꿀까요?</h2><p class="sub">${r.at ? `${mdSay(dayKey(r.at))}에 저장한 파일: ` : '파일: '}${inside(s)}.${s.where.length ? ` 위치 정보(${s.where.join(', ')})도 들어 있어요.` : ''}</p>
    ${r.data.tag ? `<p class="sub">이름표 연락처: ${esc(r.data.tag)}</p>` : ''}${r.dropped ? `<p class="sub">읽을 수 없는 항목 ${r.dropped}개는 빼고 가져와요.</p>` : ''}
    <p class="sub hot">지금 이 폰의 물건 ${st.things.length}개, 기록 ${T.records().length}번, 설정은 지워지고 파일 내용으로 바뀌어요. 되돌릴 수 없어요.</p>
    <div class="two"><button class="b" data-a="back">그만두기</button><button class="b on" data-a="ok">바꾸기</button></div>`,
    {
      back: setting,
      ok: () => {
        try { replace(r.data); } catch (e) { console.warn(e); return no('이 폰의 저장 자리가 모자라거나 저장이 막혀 있어요.'); }
        /* 화면마다 들고 있던 옛 자료가 남지 않게 처음부터 다시 연다 */
        sheet(`<h2>가져왔어요</h2><p class="sub">${inside(s)}이 이 폰에 들어왔어요. 지나온 길을 기록할지는 파일과 상관없이 이 폰에서 정해요.</p><div class="two"><button class="b on" data-a="x">확인</button></div>`, {}, () => location.reload());
      }
    }, render);
}

export function render() {
  if (app.tab !== 'things') return;
  $('th-t').textContent = `내 물건 ${st.things.length}개`;
  const w = $('th-b').clientWidth, lost = new Set(T.lostNow().map(l => l.item.n)), n = st.things.length + 1, c = Math.min(3, n), r = Math.ceil(n / c), h = r * 158 + 44;
  const cells = [...st.things.map(x => ({ ...x, y: lost.has(x.n) ? '찾는 중' : WHEN[x.w], cls: lost.has(x.n) ? 'gone lost' : '', say: `${x.n}, ${WHEN[x.w]}` })), { plus: 1, say: '물건 더하기' }];
  $('th-b').innerHTML = `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="group" aria-label="내 물건 진열장">${cabinet(cells, w, h, { cols: c }).svg}</svg>`;
  facts(); if (!G.data) G.load(facts).then(facts, facts);
}
/* 내 물건마다: AI가 가장 많이 꺼내 쓴다고 한 곳 */
function facts() {
  if (!G.data) { $('ai').innerHTML = G.note(); return; }
  const { on, few, off } = sort(G.tb, st.things), names = l => esc(l.map(x => x.n).join(', '));
  $('ai').innerHTML = `${G.net.state === 'old' ? G.note() : ''}${on.length ? `<ul class="ais">${on.map(({ x, s }) => `<li>${thumb(x.k)}<span><b>${esc(x.n)}</b>${G.askLink(s.slug, `답변 ${G.num(s.of)}편 중 ${G.num(s.n)}편`)}</span><em>${PLACE[s.p][0]}</em></li>`).join('')}</ul>` : '<p class="sub">내 물건 가운데 답변에 꺼내 쓰는 곳이 나온 것이 아직 없어요.</p>'}
    ${few.length ? `<p class="sub">${names(few)}: 답변 ${SHOW}편 이상에 나온 곳이 없어 정하지 않았어요.</p>` : ''}
    ${off.length ? `<p class="sub">${names(off)}: GenRank.com이 재지 않는 물건이에요.</p>` : ''}
    <p class="sub">출처 ${G.link('', 'GenRank.com')}, ${G.weeks()} 측정. 답변에 나온 낱말로 셌어요.</p>`;
}
export function init() {
  const tap = e => { const g = e.target.closest('.it'); if (g) 'plus' in g.dataset ? addSheet(false, render) : item(+g.dataset.id); };
  $('th-b').onclick = tap; $('th-b').onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tap(e); } };
  $('th-s').onclick = setting;
  $('ai').onclick = e => { if (e.target.closest('[data-again]')) { G.net.state = 'wait'; G.load(facts).then(facts, facts); facts(); } };
  if (TRIAL) { for (const e of document.querySelectorAll('.more')) e.remove(); }     // 시험판에는 물건별 페이지를 올리지 않는다
}
