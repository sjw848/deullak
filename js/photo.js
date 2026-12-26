/* 사진 찍은 물건을 배경 없이 놓기. 모두 이 폰 안에서 처리하고, 약 19MB인 파일은 처음 쓸 때만 받는다. */
import { st, save, $ } from './store.js';
import { INK, thumb } from './art.js';
import { sheet, shut } from './sheet.js';

/* 사진에서 물건만 오려 내기. 모두 이 기기 안에서 한다. */
let net=null;const bytes=[14848852,4574861];
async function grab(u,off,on){const r=await fetch(u);if(!r.ok)throw Error(u);const rd=r.body.getReader(),a=[];let n=0;for(;;){const{done,value}=await rd.read();if(done)break;a.push(value);n+=value.length;on((off+n)/(bytes[0]+bytes[1]))}const o=new Uint8Array(n);let i=0;for(const c of a){o.set(c,i);i+=c.length}return o}
async function engine(on){
  if(net)return net;
  if(!self.ort)await new Promise((ok,no)=>{const e=document.createElement('script');e.src='cut/ort.wasm.min.js';e.onload=ok;e.onerror=no;document.body.append(e)});
  const w=await grab('cut/ort-wasm-simd-threaded.wasm',0,on),m=await grab('cut/u2netp.onnx',bytes[0],on);
  ort.env.wasm.numThreads=1;ort.env.wasm.wasmBinary=w.buffer;ort.env.wasm.wasmPaths={mjs:new URL('cut/ort-wasm-simd-threaded.mjs',document.baseURI).href};
  return net=await ort.InferenceSession.create(m,{executionProviders:['wasm']})}
const canvas=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
async function openPic(f){const i=new Image(),u=URL.createObjectURL(f);i.src=u;await i.decode();const q=Math.min(1,1000/Math.max(i.naturalWidth,i.naturalHeight)),c=canvas(Math.round(i.naturalWidth*q),Math.round(i.naturalHeight*q));c.getContext('2d').drawImage(i,0,0,c.width,c.height);URL.revokeObjectURL(u);return c}
const N=320;
async function mask(c,on){
  const s=await engine(on),t=canvas(N,N),x=t.getContext('2d',{willReadFrequently:true});x.drawImage(c,0,0,N,N);const d=x.getImageData(0,0,N,N).data,f=new Float32Array(3*N*N);
  let mx=1;for(let i=0;i<d.length;i++)if(i%4<3&&d[i]>mx)mx=d[i];
  for(let i=0;i<N*N;i++)for(let k=0;k<3;k++)f[k*N*N+i]=(d[i*4+k]/mx-[.485,.456,.406][k])/[.229,.224,.225][k];
  const o=(await s.run({[s.inputNames[0]]:new ort.Tensor('float32',f,[1,3,N,N])}))[s.outputNames[0]].data;
  let a=1e9,b=-1e9;for(let i=0;i<N*N;i++){if(o[i]<a)a=o[i];if(o[i]>b)b=o[i]}
  const m=new Float32Array(N*N);if(b>.4)for(let i=0;i<N*N;i++)m[i]=(o[i]-a)/(b-a);return m}
/* 큰 덩어리만 남기고(가장 큰 것의 15% 이상) 테두리를 따라 점을 뽑는다 */
function blobs(m){
  const id=new Int16Array(N*N),L=[];for(let i=0;i<N*N;i++)if(m[i]>.5&&!id[i]){const q=[i],n=L.length+1;id[i]=n;let c=0;while(q.length){const p=q.pop();c++;const x=p%N;for(const z of[x?p-1:-1,x<N-1?p+1:-1,p-N,p+N])if(z>=0&&z<N*N&&!id[z]&&m[z]>.5){id[z]=n;q.push(z)}}L.push({n,c,first:i})}
  const big=Math.max(0,...L.map(b=>b.c));if(big<N*N*.004)return null;
  const keep=L.filter(b=>b.c>=big*.15),on=new Set(keep.map(b=>b.n)),dir=[[1,0],[1,1],[0,1],[-1,1],[-1,0],[-1,-1],[0,-1],[1,-1]];
  for(let i=0;i<N*N;i++)if(id[i]&&!on.has(id[i]))m[i]=0;
  const paths=keep.map(b=>{const at=(x,y)=>x>=0&&y>=0&&x<N&&y<N&&id[y*N+x]===b.n;let x=b.first%N,y=b.first/N|0,d=7,o=[];const sx=x,sy=y;
    for(let g=0;g<6000;g++){o.push([x,y]);let k=0;for(;k<8;k++){const e=(d+6+k)%8,[u,v]=dir[e];if(at(x+u,y+v)){x+=u;y+=v;d=e;break}}if(k===8||(x===sx&&y===sy&&o.length>2))break}
    const st=Math.max(2,Math.round(o.length/70)),p=[];for(let i=0;i<o.length;i+=st){let u=0,v=0;for(let k=-2;k<=2;k++){const z=o[(i+k*2+o.length*2)%o.length];u+=z[0];v+=z[1]}p.push([u/5+.5,v/5+.5])}return p});
  return paths}
function sticker(c,m,paths){
  let x0=N,y0=N,x1=0,y1=0;for(let i=0;i<N*N;i++)if(m[i]>.4){const x=i%N,y=i/N|0;x0=Math.min(x0,x);x1=Math.max(x1,x+1);y0=Math.min(y0,y);y1=Math.max(y1,y+1)}
  const fx=c.width/N,fy=c.height/N,w=(x1-x0)*fx,h=(y1-y0)*fy,q=250/Math.max(w,h),R=5,W2=Math.round(w*q)+R*2,H2=Math.round(h*q)+R*2;
  const mc=canvas(N,N),mx=mc.getContext('2d'),im=mx.createImageData(N,N);for(let i=0;i<N*N;i++)im.data[i*4+3]=Math.max(0,Math.min(1,(m[i]-.32)/.36))*255;mx.putImageData(im,0,0);
  const lay=(src,full)=>{const o=canvas(W2,H2),g=o.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(src,...(full?[x0*fx,y0*fy,w,h]:[x0,y0,x1-x0,y1-y0]),R,R,W2-R*2,H2-R*2);return o};
  const sh=lay(mc),ink=canvas(W2,H2),ig=ink.getContext('2d');ig.drawImage(sh,0,0);ig.globalCompositeOperation='source-in';ig.fillStyle=INK;ig.fillRect(0,0,W2,H2);
  const ph=lay(c,1),pg=ph.getContext('2d');pg.globalCompositeOperation='destination-in';pg.drawImage(sh,0,0);
  const out=canvas(W2,H2),og=out.getContext('2d');for(let a=0;a<24;a++)og.drawImage(ink,Math.cos(a*Math.PI/12)*4,Math.sin(a*Math.PI/12)*4);og.drawImage(ph,0,0);
  return{src:out.toDataURL('image/webp',.86),w:W2,h:H2,hang:h>w*1.7?1:0,pts:paths.map(p=>p.flatMap(([x,y])=>[+(((x-x0)*fx*q+R)/W2).toFixed(3),+(((y-y0)*fy*q+R)/H2).toFixed(3)]))}}
/* 물건을 못 찾았을 때: 사진을 네모 그대로 쓴다 */
const whole=c=>{const m=new Float32Array(N*N).fill(1);return sticker(c,m,[[[0,0],[N,0],[N,N],[0,N]]])};

/* 사진을 받아 물건만 오려 낸 뒤 done(그림 번호)를 부른다 */
export async function photo(file, done) {
  if (!file) return;
  let live = true;
  const show = (h, t, p) => { if (live) sheet(`<h2>${h}</h2><p class="sub" role="status">${t}</p>${p == null ? '' : `<div class="prog"><i style="width:${p}%"></i></div>`}<button class="lk" data-a="x">그만두기</button>`, {}, () => { live = false; }); };
  show('물건만 오려 내는 중', '사진을 여는 중입니다.');
  let c, p = null, bad = '';
  try { c = await openPic(file); } catch { return show('사진을 열지 못했습니다', 'JPG나 PNG 사진으로 다시 해 주세요.'); }
  try {
    let last = -1;
    const m = await mask(c, v => { const n = Math.round(v * 100); if (n !== last) { last = n; show('물건만 오려 내는 중', '처음 한 번만 필요한 파일(약 19MB)을 받습니다.', n); } });
    const b = blobs(m); if (b) p = sticker(c, m, b); else bad = '물건을 찾지 못해 사진 전체를 넣었습니다. 단색 바닥에 놓고 찍으면 잘 됩니다.';
  } catch (e) { console.warn(e); bad = '이 폰에서는 배경을 지우지 못해 사진 전체를 넣었습니다.'; }
  if (!live) return;
  p ??= whole(c); const id = 'p' + st.next++; st.pics[id] = p; let ok = false;
  const drop = () => { if (!ok) { delete st.pics[id]; save(); } };
  sheet(`<h2>이 모습으로 놓을까요?</h2><div class="big" id="ph"></div>${bad ? `<p class="sub">${bad}</p>` : ''}
    <div class="seg two"><button data-a="h" data-v="0">칸에 놓기</button><button data-a="h" data-v="1">고리에 걸기</button></div>
    <div class="two"><label class="b">다시 찍기<input type="file" id="ph-f" accept="image/*"></label><button class="b on" data-a="ok">이대로 놓기</button></div><button class="lk" data-a="x">그만두기</button>`,
    { h: b => { p.hang = +b.dataset.v; draw(); }, ok: () => { ok = true; save(); shut(); done(id); } }, drop);
  const draw = () => { $('ph').innerHTML = thumb(id); for (const b of document.querySelectorAll('#sheet [data-v]')) b.setAttribute('aria-pressed', +b.dataset.v === (p.hang ? 1 : 0)); };
  draw(); $('ph-f').onchange = e => { const f = e.target.files[0]; if (f) { drop(); photo(f, done); } };
}
