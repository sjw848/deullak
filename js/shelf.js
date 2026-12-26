/* 현관 진열장. 물건마다 칸 하나, 칸 아래 이름표. 화면 픽셀 그대로 그려서 글자 크기가 늘 같다.

   칸: {id, k, n, y, cls, say}  cls는 gone(빈자리) lost(찾는 중) call(붉은 빈자리) lock(누를 수 없음)
       {plus: true, say}        더하기 칸
       {blank: true}            빈 칸(나갈 때와 돌아올 때 배치를 같게 하려고 남긴다) */
import { shape, P, INK } from './art.js';
import { esc } from './store.js';

const CORNERS = [[-36, -15], [38, -15], [38, 46], [-85, 310], [-84, 418], [-64, 418], [-18, 170]];
/* 우산은 칸 모양에 맞춰 가장 크게 들어가는 각도로 기댄다 */
function lean(w, h) {
  let best = null;
  for (let t = 8; t <= 56; t += 2) {
    const a = t * Math.PI / 180, c = Math.cos(a), d = Math.sin(a), q = CORNERS.map(([x, y]) => [x * c - y * d, x * d + y * c]);
    const X = q.map(p => p[0]), Y = q.map(p => p[1]), x = Math.min(...X), y = Math.min(...Y), W = Math.max(...X) - x, H = Math.max(...Y) - y, z = Math.min(w / W, h / H);
    if (!best || z > best.z) best = { z, t, box: [x, y, W, H] };
  }
  return best;
}
/* 이름은 칸에 맞게 줄이고, 그래도 넘치면 끝을 자른다 */
function fit(s, w, size, min) {
  const em = c => c.charCodeAt(0) > 255 ? .92 : .56, len = [...s].reduce((n, c) => n + em(c), 0), z = Math.min(size, w / len);
  if (z >= min) return [s, z.toFixed(1)];
  let o = '', n = 0; for (const c of s) { n += em(c); if ((n + .8) * min > w) break; o += c; }
  return [o + '…', min];
}
/* 칸이 가장 커지는 줄 수를 고른다 */
function plan(n, W, H, cols, max, maxh) {
  let best = null;
  for (let c = 1; c <= Math.min(n, 5); c++) {
    if (cols && c !== Math.min(cols, n)) continue;
    const r = Math.ceil(n / c), cw = Math.min(max, W / c), ch = Math.min(maxh, H / r), tag = ch < 112 ? 36 : 45;
    const v = Math.min(cw - 14, (ch - tag - 8) * 1.12) - (cw < 78 ? (78 - cw) * 1.5 : 0) - (cw < 70 ? 100 : 0) - (n % c && r > 1 ? n % c === 1 && c > 2 ? 26 : 3 : 0)
      - Math.max(0, ch - cw * 1.7) * .5;                      // 세로로 긴 빈 칸보다는 두 줄
    if (!best || v > best.v) best = { c, r, cw, ch, tag, v };
  }
  return best;
}

export function cabinet(cells, W, H, { air = '', cols = 0, max = 178, maxh = 220 } = {}) {
  const top = air === 'snow' ? 32 : 17, foot = air === 'cold' || air === 'snow' ? 28 : 20, side = 14;
  const { c, r, cw, ch, tag } = plan(cells.length, W - side * 2, H - top - foot, cols, max, maxh), w = cw * c, h = ch * r, x0 = (W - w) / 2, y0 = top + Math.max(0, (H - top - foot - h) / 2), big = tag > 40;
  const box = (x, y, w, h, f, rx = 0, e = '') => `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" rx="${rx}" fill="${f}" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round" ${e}/>`;
  /* 바닥 그림자, 다리, 몸통 */
  let s = `<ellipse cx="${W / 2}" cy="${(y0 + h + 15.5).toFixed(1)}" rx="${(w / 2 + 6).toFixed(1)}" ry="4" fill="${INK}" opacity=".13"/>`
    + box(x0 + 14, y0 + h + 4, 20, 11, '#c99f6b') + box(x0 + w - 34, y0 + h + 4, 20, 11, '#c99f6b') + box(x0 - 7, y0 - 2, w + 14, h + 8, '#e4c498', 3);

  for (let q = 0; q < r; q++) {
    const row = cells.slice(q * c, q * c + c), k = w / row.length, y = y0 + q * ch, ih = ch - tag, room = ih - 12;
    row.forEach((t, i) => {
      const x = x0 + i * k, cx = x + k / 2;
      const label = (a, b) => { const [A, f] = fit(a, k - 10, big ? 17 : 15, 12.5), [B, g] = fit(b || '', k - 8, big ? 14 : 13, 11); return `<text class="nm" x="${cx.toFixed(1)}" y="${(y + ih + (big ? 20 : 16)).toFixed(1)}" font-size="${f}">${esc(A)}</text>` + (b ? `<text class="why" x="${cx.toFixed(1)}" y="${(y + ih + (big ? 37 : 30)).toFixed(1)}" font-size="${g}">${esc(B)}</text>` : ''); };
      const back = box(x + 3, y + 3, k - 6, ih - 3, '#f0d9b4') + `<path d="M${x + 4.5} ${y + 4.5}H${x + k - 4.5}V${y + 13}H${x + 12}V${y + ih - 1.5}H${x + 4.5}Z" fill="#cfa676" opacity=".5"/>` + box(x + 1, y + ih, k - 2, tag - 1, '#fbf1de', 2);
      const hit = `<rect class="hit" x="${(x + 3).toFixed(1)}" y="${(y + 3).toFixed(1)}" width="${(k - 6).toFixed(1)}" height="${(ih + tag - 5).toFixed(1)}" fill="transparent"/><rect class="glow" x="${(x + 4.2).toFixed(1)}" y="${(y + 4.2).toFixed(1)}" width="${(k - 8.4).toFixed(1)}" height="${(ih - 5.4).toFixed(1)}"/>`;
      if (t.blank) { s += back; return; }
      if (t.plus) {
        const u = Math.min(k - 34, room - 8, 70), my = y + 8 + room / 2;
        s += back + `<g class="it" data-plus tabindex="0" role="button" aria-label="${esc(t.say)}">${hit}<rect x="${cx - u / 2}" y="${my - u / 2}" width="${u}" height="${u}" rx="9" fill="#fbf1de" stroke="${INK}" stroke-width="2.4" stroke-dasharray="7 6"/><path d="M${cx - u * .2} ${my}h${u * .4}M${cx} ${my - u * .2}v${u * .4}" stroke="#d94c28" stroke-width="4" stroke-linecap="round"/>${label('더하기', '')}</g>`; return;
      }
      const a = shape(t.k), u = a.rot && lean(k - 20, room - 4), b = u ? u.box : a.box, hang = a.hang && !u, z = Math.min((k - 22) / b[2], room / b[3], 1.75);
      const ox = cx - (b[0] + b[2] / 2) * z, oy = hang ? y + 4 - Math.min(0, b[1] + 4) * z : u ? y + 7 + (room - b[3] * z) / 2 - b[1] * z : y + ih - 3;
      s += back + (hang ? `<path d="M${cx - 6} ${y + 4}h12v6a6 6 0 0 1-12 0z" fill="#d9b88b" stroke="${INK}" stroke-width="2"/>` : '')
        + `<g class="it ${t.cls || ''}" data-id="${t.id}" tabindex="0" role="button" aria-label="${esc(t.say || t.n)}">${hit}<g transform="translate(${ox.toFixed(1)} ${oy.toFixed(1)}) scale(${z.toFixed(3)}) rotate(${u ? u.t : 0})"><g class="gap"><path d="${a.gap}" vector-effect="non-scaling-stroke"/></g><g class="art">${a.art}${t.k === 'tag' ? `<text x="0" y="86" text-anchor="middle" font-size="25" font-weight="800" fill="${INK}">${esc([...t.n].slice(0, 2).join(''))}</text>` : ''}</g></g>${label(t.n, t.y)}</g>`;
    });
  }
  s += box(x0 - 13, y0 - 13, w + 26, 14, '#f5dcb6', 3);          // 위판
  if (air === 'snow') {
    const m = Math.round(w / 34); let d = `M${x0 - 15} ${y0 - 11}`;
    for (let i = 0; i < m; i++) { const a = x0 - 15 + (w + 30) * i / m, b = x0 - 15 + (w + 30) * (i + 1) / m, k = 9 + 7 * Math.abs(Math.sin(i * 2.3 + 1)); d += `C${a} ${y0 - 13 - k} ${b} ${y0 - 13 - k} ${b} ${i < m - 1 ? y0 - 17 : y0 - 11}`; }
    s += P(d + `Q${x0 + w / 2} ${y0 - 7} ${x0 - 15} ${y0 - 11}Z`, '#fffdf8');
  }
  if (air === 'cold') s += [.2, .3, .43, .56, .68, .8].map((f, i) => P(`M${x0 + w * f - 5} ${y0 + h + 6}h10l-4 ${[14, 9, 17, 11, 15, 8][i]}z`, '#eef6f6', 'stroke-width="2"')).join('');
  return { svg: s, cols: c };
}
