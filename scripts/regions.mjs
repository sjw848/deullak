/* 통계청 행정구역 경계(2018)에서 시·군마다 하나로 합치고, 폰에서 쓰기 좋게 줄인다 */
import { readFileSync, writeFileSync } from 'node:fs';
import { topology } from 'topojson-server'; import { presimplify, simplify, quantile, filter, filterWeight } from 'topojson-simplify'; import { merge, quantize, feature } from 'topojson-client';
const P = { 11: '서울', 21: '부산', 22: '대구', 23: '인천', 24: '광주', 25: '대전', 26: '울산', 29: '세종', 31: '경기', 32: '강원', 33: '충북', 34: '충남', 35: '전북', 36: '전남', 37: '경북', 38: '경남', 39: '제주' };
const src = JSON.parse(readFileSync('skorea-municipalities-2018-geo.json'));
const key = p => { let c = p.code.slice(0, 2), n = p.name; if (n === '군위군') c = '22';      // 2023년에 대구로 바뀌었다
  if (+c < 30) return n.endsWith('군') ? [c, n.replace(/군$/, '')] : [c, P[c]]; const m = /^(.+?시).*구$/.exec(n); return [c, (m ? m[1] : n).replace(/[시군]$/, '')]; };
for (const f of src.features) { const [c, n] = key(f.properties); f.properties = { k: c + n, p: P[c], n }; }
let t = topology({ r: src }, 1e6); const by = {}; for (const g of t.objects.r.geometries) (by[g.properties.k] ??= []).push(g);
const names = {}; for (const k in by) { const n = by[k][0].properties.n; names[n] = (names[n] || 0) + 1; }
const feats = Object.entries(by).map(([k, gs]) => ({ type: 'Feature', properties: gs[0].properties, geometry: merge(t, gs) }));
const ring = r => { let a = 0, x = 0, y = 0; for (let i = 1; i < r.length; i++) { const c = r[i - 1][0] * r[i][1] - r[i][0] * r[i - 1][1]; a += c; x += (r[i - 1][0] + r[i][0]) * c; y += (r[i - 1][1] + r[i][1]) * c; } return [Math.abs(a / 2), x / 3 / a, y / 3 / a]; };
t = topology({ r: { type: 'FeatureCollection', features: feats } }, 1e6); t = presimplify(t); t = simplify(t, +process.argv[2] || 2e-5); t = filter(t, filterWeight(t, 1e-4)); t = quantize(t, 1e4);
const out = { from: '통계청 행정구역 경계 2018 (github.com/southkorea/southkorea-maps)', scale: t.transform.scale.map(v => +v.toPrecision(8)), move: t.transform.translate.map(v => +v.toFixed(6)), arcs: t.arcs, list: [] };
const full = new Map(feats.map(f => [f.properties.k, f]));
for (const g of t.objects.r.geometries) { const { k, p, n } = g.properties, f = full.get(k), big = f.geometry.coordinates.map(c => ring(c[0])).sort((a, b) => b[0] - a[0])[0];
  out.list.push({ n: names[n] > 1 && n !== p ? `${p} ${n}` : n, p, la: +big[2].toFixed(2), ln: +big[1].toFixed(2), a: g.type === 'Polygon' ? [g.arcs] : g.arcs || [] }); }
writeFileSync('regions.json', JSON.stringify(out)); console.log(out.list.length, out.list.map(x => x.n).join(' '), JSON.stringify(out).length);
