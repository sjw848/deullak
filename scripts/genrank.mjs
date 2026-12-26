// GenRank.com API v2에서 AI 답변을 받아 세고, 센 결과만 data/genrank.json에 남긴다.
// 답변 원문은 공개 저장소에 올리지 않는다(.cache에만 두고, 센 숫자와 질문 이름만 남긴다).
// 키는 환경 변수 GENRANK_API_KEY로만 읽는다.
import { mkdir, readFile, writeFile } from 'node:fs/promises';

const KEY = (process.env.GENRANK_API_KEY || '').trim();
const API = process.env.GENRANK_BASE || 'https://www.genrank.com/api/v2';
const GAP = +(process.env.GENRANK_GAP_MS ?? 2200);      // 분당 30회 아래
const WEEKS = +(process.env.GENRANK_WEEKS || 8);
const BUDGET = +(process.env.GENRANK_BUDGET || 700);    // 한 번 돌릴 때 쓸 최대 횟수
const CACHE = '.cache/genrank', OUT = 'data/genrank.json';

// 들고 다니는 물건이 있는 카테고리. 이름으로 찾는다.
const GROUPS = [
  ['battery', '충전기 및 보조배터리'], ['cream', '선케어 및 자외선 차단제'], ['lipbalm', '립 메이크업'],
  ['earbuds', '오디오 및 헤드폰'], ['wallet', '핸드백 및 지갑'], ['glasses', '선글라스 및 안경'],
  ['phone', '휴대폰 케이스 및 액세서리'], ['hat', '패션 잡화'], ['book', '전자책 리더기'],
];

// 답변 한 편에 이런 말이 있는지 센다. 한 편에 여러 번 나와도 한 번만 센다.
export const TOPICS = [
  ['carry', '들고 다니기 좋다고 한 답', /휴대(성|하기|가 (편|간편)|용)|들고 다니|가지고 다니|가방에 (넣|쏙)|주머니에 (넣|쏙)|파우치에/],
  ['lost', '잃어버리거나 두고 오는 일을 말한 답', /분실|잃어버|두고 (오|온|왔|내리|내렸|나오|나왔)|놓고 (오|온|왔|내리|내렸|나오|나왔)|깜빡하고/],
  ['find', '잃어버렸을 때 찾는 방법을 말한 답', /나의 찾기|기기 찾기|파인드\s?마이|find\s?my|에어태그|airtag|스마트\s?태그|갤럭시\s?태그|위치\s?(를\s?)?(찾|추적)|찾기\s?(기능|서비스|앱)|유실물|분실물|되찾|(잃어버|분실)[^.!?\n]{0,25}(찾을 수|찾기\s?(쉽|편|가능|위)|찾아\s?(주|줍|드)|추적)|(찾을 수|찾아\s?(주|줍))[^.!?\n]{0,20}(잃어버|분실)/i],
  ['name', '이름이나 연락처를 적어 두라고 한 답', /이름표|네임\s?택|각인|연락처를 (적|붙|써)|이름을 (적|써|붙)/],
  ['dry', '건조한 날을 말한 답', /건조한 (날|날씨|계절|겨울|환경|실내)|환절기/],
  ['cold', '추운 날을 말한 답', /추운 (날|날씨|겨울)|겨울철|한파|영하/],
  ['rain', '비 오는 날을 말한 답', /비 (오는|올)|우천|장마|생활\s?방수|방수/],
  ['sun', '햇빛이 강한 날을 말한 답', /자외선(이|지수)|햇볕|햇빛|땡볕|한여름/],
  ['out', '바깥 활동을 말한 답', /야외\s?활동|외출|나들이|등산|캠핑|물놀이/],
  ['late', '오래 나가 있는 날을 말한 답', /하루\s?종일|장시간|온종일|출퇴근/],
];

// 물건을 꺼내 쓰는 곳. 답변 한 편에 그 곳 이야기가 있는지 센다. 카페인, 캔버스처럼 다른 말은 뺀다.
// 질문에 이미 그 곳이 들어 있으면("운전할 때 쓰는 선글라스") AI가 스스로 꺼낸 말이 아니므로 그 곳은 세지 않는다.
export const PLACES = [
  ['subway', '지하철', /지하철|전철/],
  ['bus', '버스', /(?<!캔)버스(?!트|킹|터)/],
  ['train', '기차', /기차|KTX|열차/i],
  ['plane', '비행기', /비행기|기내|공항/],
  ['car', '차', /운전|차\s?안|차량|자동차/],
  ['cafe', '카페', /(?<!스터디\s?)카페(?!인)/],
  ['food', '식당', /식당|레스토랑|음식점/],
  ['office', '회사', /사무실|오피스|직장|출근/],
  ['school', '학교', /학교|강의실|통학|등교|대학생/],
  ['library', '도서관', /도서관|독서실|스터디\s?카페/],
  ['gym', '헬스장', /헬스장|피트니스|헬스\s?클럽|웨이트/],
  ['sea', '바다·수영장', /바다|해변|해수욕|수영장|물놀이|워터파크/],
  ['hill', '산·캠핑장', /등산|산행|캠핑/],
  ['hotel', '숙소', /숙소|호텔|리조트/],
  ['desk', '책상', /책상|데스크/],
  ['bed', '침대', /침대|취침|잠들기|누워서/],
];

const FIND = TOPICS.find(t => t[0] === 'find')[2];
const HOME = ['desk', 'bed'];        // 집에서도 쓰는 자리. 밖에서 꺼내는 곳을 셀 때는 뺀다

const sleep = ms => new Promise(r => setTimeout(r, ms));
let used = 0, last = 0;
class Stop extends Error {}

async function get(path, params = {}) {
  if (used >= BUDGET) throw new Stop('이번에 쓰기로 한 횟수를 다 썼습니다.');
  const url = `${API}${path}?${new URLSearchParams({ language: 'ko', ...params })}`;
  for (let i = 0; ; i++) {
    const wait = last + GAP - Date.now(); if (wait > 0) await sleep(wait);
    last = Date.now(); used++;
    let r;
    try { r = await fetch(url, { headers: { Authorization: `Bearer ${KEY}` }, signal: AbortSignal.timeout(45000) }); }
    catch (e) { if (i < 3) { await sleep(3000 * (i + 1)); continue; } throw e; }
    if (r.ok) return r.json();
    const b = await r.json().catch(() => ({})), code = b.code || '';
    if (r.status === 404) return null;                                   // 그 주에 재지 않은 질문
    if (code === 'QUOTA_EXCEEDED') throw new Stop('오늘 쓸 수 있는 횟수를 다 썼습니다. 다음 실행에서 이어 받습니다.');
    if (r.status === 401) throw new Error('키가 맞지 않습니다. GitHub Secrets의 GENRANK_API_KEY를 새 키로 바꿔 주세요.');
    if ((r.status === 429 || r.status >= 500) && i < 5) { await sleep(Math.min(90, +(r.headers.get('retry-after') || 5 * (i + 1))) * 1000); continue; }
    throw new Error(`GenRank ${r.status} ${code} ${path}`);
  }
}

const read = f => readFile(f, 'utf8').then(JSON.parse).catch(() => null);

export function count(files, groupOf) {
  const blank = () => ({ answers: 0, topics: Object.fromEntries(TOPICS.map(t => [t[0], 0])), places: Object.fromEntries(PLACES.map(p => [p[0], { n: 0, of: 0, lost: 0 }])), outside: { n: 0, lost: 0, find: 0 } });
  const all = blank(), groups = {}, qs = {}, found = {};
  for (const f of files) {
    const q = f.question, g = groupOf(q.slug); if (!g) continue;
    groups[g] ??= blank(); qs[q.slug] ??= { text: q.text, group: g, ...blank() };
    for (const r of f.responses || []) {
      const t = r.response_text || ''; if (r.status !== 'ok' || !t) continue;
      all.answers++; groups[g].answers++; qs[q.slug].answers++;
      for (const [id, , re] of TOPICS) if (re.test(t)) {
        all.topics[id]++; groups[g].topics[id]++; qs[q.slug].topics[id]++;
      }
      const has = Object.fromEntries(TOPICS.map(([id, , re]) => [id, re.test(t)])), to = [all, groups[g], qs[q.slug]]; let out = false;
      for (const [id, , re] of PLACES) {
        if (re.test(q.text)) continue;                                     // 물어본 말에 답한 것은 뺀다
        const on = re.test(t); if (on && !HOME.includes(id)) out = true;
        for (const x of to) { x.places[id].of++; if (on) { x.places[id].n++; if (has.lost) x.places[id].lost++; } }
      }
      if (out) for (const x of to) { x.outside.n++; if (has.lost) x.outside.lost++; if (has.find) x.outside.find++; }
      /* 무엇에 걸려 '찾는 법'으로 셌는지 그 표현만 남긴다. 확인할 수 있게. */
      if (out && has.find) { const w = t.match(FIND)[0].replace(/\s+/g, ' '); found[w] = (found[w] || 0) + 1; }
    }
  }
  return { all, groups, questions: qs, found };
}

async function main() {
  if (!KEY) throw new Error('GENRANK_API_KEY가 없습니다. 저장소 Settings > Secrets and variables > Actions에 넣어 주세요.');
  await mkdir(CACHE, { recursive: true }); await mkdir('data', { recursive: true });
  let note = '';
  const plan = (await read(`${CACHE}/plan.json`)) || { cats: {}, q: {} };
  try {
    if (!Object.keys(plan.cats).length) {
      const { categories } = await get('/categories', { limit: 1000 });
      for (const [id, name] of GROUPS) { const c = categories.find(c => c.name_ko === name); if (c) plan.cats[id] = c.key; else console.log('카테고리를 못 찾음:', name); }
    }
    for (const id in plan.cats) if (!plan.q[id]) { const r = await get(`/categories/${plan.cats[id]}/questions`, { limit: 200 }); plan.q[id] = r.questions.filter(q => q.status === 'active').map(q => q.slug); }
    await writeFile(`${CACHE}/plan.json`, JSON.stringify(plan));
    const { runs } = await get('/runs', { weeks: WEEKS, scope: 'national' });
    const weeks = [...new Set(runs.filter(r => r.status === 'completed').map(r => r.week_start.slice(0, 10)))].sort().reverse();
    console.log('질문', Object.values(plan.q).flat().length, '개, 주', weeks.join(', '));
    for (const w of weeks) for (const slug of Object.values(plan.q).flat()) {
      const f = `${CACHE}/${w}_${slug}.json`; if (await read(f)) continue;
      const r = await get(`/questions/${slug}/results`, { week: w });
      await writeFile(f, JSON.stringify(r ? { week_start: w, question: { slug: r.question.slug, text: r.question.text }, names: Object.fromEntries((r.models || []).map(m => [m.model_id, m.name])), responses: r.responses.map(x => ({ model_id: x.model_id, status: x.status, week_start: (x.week_start || w).slice(0, 10), response_text: x.response_text })) } : { week_start: w, none: 1 }));
    }
  } catch (e) { if (!(e instanceof Stop)) throw e; note = e.message; console.log(note); }

  const { readdir } = await import('node:fs/promises');
  const names = (await readdir(CACHE)).filter(f => /^\d{4}-/.test(f)), files = (await Promise.all(names.map(f => read(`${CACHE}/${f}`)))).filter(f => f && !f.none);
  if (!files.length) throw new Error('받은 답변이 없습니다. ' + note);
  const owner = Object.fromEntries(Object.entries(plan.q).flatMap(([g, l]) => l.map(s => [s, g]))), c = count(files, s => owner[s]);
  const weeks = [...new Set(files.map(f => f.week_start))].sort();
  const out = { source: 'GenRank.com', updated: new Date().toISOString(), from: weeks[0], to: weeks.at(-1), weeks: weeks.length, complete: !note, categories: plan.cats, topics: Object.fromEntries(TOPICS.map(t => [t[0], t[1]])), places: Object.fromEntries(PLACES.map(p => [p[0], p[1]])), ...c };
  /* 자료를 작게: 곳마다 [말한 답, 센 답, 그중 분실을 말한 답]. 한 번도 안 나온 곳은 뺀다. 질문에 이미 든 곳은 [0,0,0]으로 남긴다 */
  for (const x of [out.all, ...Object.values(out.groups), ...Object.values(out.questions)]) x.places = Object.fromEntries(Object.entries(x.places).filter(([, p]) => p.n || p.of < x.answers).map(([id, p]) => [id, [p.n, p.of, p.lost]]));
  await writeFile(OUT, JSON.stringify(out, null, 1).replace(/\[\s+(\d+),\s+(\d+),\s+(\d+)\s+\]/g, '[$1, $2, $3]'));
  const line = `답변 ${c.all.answers}편, ${out.from}~${out.to}`; console.log(line);
  for (const [id, label] of TOPICS) console.log(String(c.all.topics[id]).padStart(6), label);
  if (process.env.GITHUB_STEP_SUMMARY) await writeFile(process.env.GITHUB_STEP_SUMMARY, `### ${line}\n\n| 내용 | 편수 |\n|---|---|\n${TOPICS.map(([id, l]) => `| ${l} | ${c.all.topics[id]} |`).join('\n')}\n\n${note}\n\n출처 GenRank.com\n`);
  console.log('쓴 횟수', used);
}
if (import.meta.url === `file://${process.argv[1]}`) main().catch(e => { console.error(e.message); process.exit(1); });
