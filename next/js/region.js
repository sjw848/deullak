/* 전국 시·군. 위도와 경도로 지금 어느 지역인지 폰 안에서 알아낸다(위치를 이름으로 바꾸려고 바깥에 보내지 않는다).
   경계: 통계청 행정구역 경계 2018. 필요할 때만 받는다(약 40KB) */
import { far } from './store.js';

let D = null, arcs = null;
export async function load() {
  if (D) return D;
  const r = await fetch('data/regions.json', { signal: AbortSignal.timeout(9000) }); if (!r.ok) throw Error(r.status);
  const d = await r.json(), [sx, sy] = d.scale, [mx, my] = d.move;
  arcs = d.arcs.map(a => { let x = 0, y = 0; return a.map(p => [(x += p[0]) * sx + mx, (y += p[1]) * sy + my]); });
  return D = d;
}
const ring = ids => ids.flatMap(i => i < 0 ? [...arcs[~i]].reverse() : arcs[i]);
/* 점에서 오른쪽으로 그은 선이 테두리와 홀수 번 만나면 안쪽이다 */
const inside = (r, x, y) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if (r[i][1] > y !== r[j][1] > y && x < (r[j][0] - r[i][0]) * (y - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c; };
/* 바다나 줄인 경계 사이의 틈이면 20km 안의 가장 가까운 곳. 그보다 멀면(외국) 없음. la와 ln은 그 지역 시내나 읍내 자리(scripts/towns.mjs) */
export function regionAt(la, ln) {
  for (const g of D.list) for (const poly of g.a) { const [out, ...holes] = poly.map(ring); if (inside(out, ln, la) && !holes.some(h => inside(h, ln, la))) return g; }
  let best = null, m = 2e4;
  for (const g of D.list) for (const poly of g.a) for (const p of ring(poly[0])) { const d = far([la, ln], [p[1], p[0]]); if (d < m) { m = d; best = g; } }
  return best;
}
export const nameAt = (la, ln) => regionAt(la, ln)?.n || '';
export const BIG = ['서울', '부산', '대구', '인천', '광주', '대전', '울산', '세종', '수원', '춘천', '강릉', '청주', '천안', '전주', '목포', '여수', '포항', '창원', '제주'];
/* "전주", "전주시", "전북", "경기 광주" 모두 찾는다 */
export function find(q) {
  q = q.replace(/\s/g, ''); if (!q) return BIG.map(n => D.list.find(g => g.n === n)).filter(Boolean);
  const s = q.length > 2 ? q.replace(/(특별자치|특별|광역)?[시군도]$/, '') : q, score = g => { const n = g.n.replace(/\s/g, ''), f = g.p + n; return n === s ? 0 : n.startsWith(s) ? 1 : f.startsWith(s) || f.includes(s) ? 2 : 9; };
  return D.list.map(g => [score(g), g]).filter(x => x[0] < 9).sort((a, b) => a[0] - b[0] || a[1].n.localeCompare(b[1].n, 'ko')).map(x => x[1]).slice(0, 24);
}
