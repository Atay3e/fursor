// 加载：脑门上一圈花瓣形的小点，一格一格亮过去。平贴在毛上，颜色从这只自己的毛色里来，像长在身上的花纹
import {J,toHead} from './body.js'; import {headW} from './coat.js'; import {SE,CE} from './render.js'; import {BROW} from './brow.js';
const N=8, NS='http://www.w3.org/2000/svg', mix=(a,b,k)=>a.map((x,i)=>x+(b[i]-x)*k), lum=c=>(c[0]*.3+c[1]*.59+c[2]*.11)/255;
// 整圈一个配色：平常的毛，从白退到深一号的毛色；白毛反过来，从深退到浅；黑毛从白退到灰
const pal=B=>{ const c=[0,1,2].map(k=>B.map(x=>x[k]).sort((a,b)=>a-b)[4]), l=lum(c), n=B.filter(x=>lum(x)>.8).length, d=B.some(x=>lum(x)<.26); return n>=6||n>=2&&!d?[[74,60,58],mix(c,[74,60,58],.12)]:l<.26?[[255,254,250],mix(c,[255,255,255],.22)]:[[255,254,250],mix(l>.8?B.map(x=>[lum(x),x]).sort((a,b)=>a[0]-b[0])[1][1]:c,[34,16,12],.42)]; };
// 个别的单独挪：[往上挪多少, 往外多少, 圈多大]。脑袋窄的圈小一号；独角兽让开犄角
const SPOT={uni:[-.045,.012,.066],deer:[0,0,.078],xdeer:[-.012,.004,.070],shep:[0,0,.080],mala:[0,0,.084],dobe:[0,0,.080],dragon:[-.01,.01,.078],border:[0,0,.084],tiel:[-.01,0,.070],octo:[.02,0,.10]};
export class Ring{
  constructor(g){ this.g=g; this.d=[...Array(N)].map(()=>{ const e=document.createElementNS(NS,'circle'); e.setAttribute('r',1); g.append(e); return e; }); }
  // 放哪：从眼睛上沿起，顺着脑门正中的弧面往上走一段，停在那儿平贴。换了动物量一次，记在它身上
  static spot(st,kind){ if(st.ring) return st.ring; const f=st.A?.face, ey=f?.at?f.at[1]:.012, eh=f?.at?f.at[3]:.08, [dy=0,dz=0,R=.090]=SPOT[kind]||[], H=J.head, M=st.mesh, h=headW(M), n=40, bin=[...Array(n)].map(()=>[]);
    for(let i=0;i<M.N;i++){ if(h[i]<.6||Math.abs(M.pos[i*3])>.075) continue; const y=M.pos[i*3+1]-H[1], z=M.pos[i*3+2]-H[2], a=Math.atan2(y,z); if(a>=0&&a<1.75) bin[Math.floor(a/1.75*n)].push(Math.hypot(y,z)); }
    let r=bin.map(b=>b.length?b.sort((x,y)=>x-y)[Math.floor(b.length*.7)]:0), last=r.find(x=>x)||.25; r=r.map(x=>last=x?Math.min(x,last+.012):last); r=r.map((_,i)=>{ let s=0,w=0; for(let k=-3;k<=3;k++) if(r[i+k]){ s+=r[i+k]; w++; } return s/w; });
    const pt=r.map((q,i)=>{ const a=(i+.5)/n*1.75; return [Math.sin(a)*q,Math.cos(a)*q]; }), y0=toHead([H[0],H[1]+ey+eh,0])[1]-H[1]; let i0=pt.findIndex(p=>p[0]>=y0); if(i0<0) i0=Math.floor(n*.4); const walk=d=>{ let l=0,i=i0; while(i<n-1){ const s=Math.hypot(pt[i+1][0]-pt[i][0],pt[i+1][1]-pt[i][1]); if(l+s>d){ const k=(d-l)/s; return [pt[i][0]+(pt[i+1][0]-pt[i][0])*k,pt[i][1]+(pt[i+1][1]-pt[i][1])*k]; } l+=s; i++; } return pt[n-1]; };
    const m=R*1.18+dy, c=walk(m), a=walk(Math.max(0,m-R)), b=walk(m+R), l=Math.hypot(b[0]-a[0],b[1]-a[1])||1, th=Math.atan2(-(b[1]-a[1])/l,(b[0]-a[0])/l)*.72, up=[Math.cos(th),-Math.sin(th)], g=.010+dz; return st.ring={c:[0,H[1]+c[0]-up[1]*g,H[2]+c[1]+up[0]*g],up,R}; }
  // S：一单位多少像素；(ox,oy) 世界原点落在屏幕哪；t 秒；k 0..1 冒出来多少；kind 哪只
  draw(st,m,S,ox,oy,t,k,kind){ const e=m.elements, P=Ring.spot(st,kind), to=(x,y,z,w)=>[e[0]*x+e[4]*y+e[8]*z+e[12]*w,e[1]*x+e[5]*y+e[9]*z+e[13]*w,e[2]*x+e[6]*y+e[10]*z+e[14]*w], xy=p=>[p[0]*S,-(p[1]*CE-p[2]*SE)*S], c=xy(to(...P.c,1)), X=xy(to(1,0,0,0)), Y=xy(to(0,...P.up,0)), b=Math.min(1.25,Math.max(1,80/S)), R=P.R*b*(.6+.4*k), h=t*10%N;
    if(this.kind!==kind){ this.kind=kind; this.c=pal(BROW[kind]||BROW.cow); }
    this.d.forEach((d,i)=>{ const lag=((h-i)%N+N)%N, q=lag<1?1:Math.max(0,1-(lag-1)/(N-3)), a=i/N*Math.PI*2, s=Math.sin(a), o=Math.cos(a), r=P.R*b*k, u=[X[0]*s+Y[0]*o,X[1]*s+Y[1]*o], v=[X[0]*o-Y[0]*s,X[1]*o-Y[1]*s]; d.setAttribute('transform',`matrix(${[u[0]*r*.38,u[1]*r*.38,v[0]*r*.25,v[1]*r*.25,c[0]+u[0]*R+ox,c[1]+u[1]*R+oy].map(x=>x.toFixed(3)).join(' ')})`); d.style.fill=`rgb(${mix(this.c[1],this.c[0],q).map(Math.round)})`; }); this.g.style.opacity=k; }
}
