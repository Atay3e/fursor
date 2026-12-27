// 毛色：给每个点算「深色区」的有符号值（>0 是深色），再加粉色区和毛长。片元里用这个值切边，所以花纹边是利落的。
import {J,raw,unHead,BI} from './body.js';
const H=J.head, sm=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t);};
const blob=(p,c,r)=>1-Math.hypot((p[0]-c[0])/r[0],(p[1]-c[1])/r[1],(p[2]-c[2])/r[2]);
export const CATS={
  cow:{ name:'奶牛猫', lift:1, body:{fat:1.03}, light:[1.,.975,.93], dark:[.135,.115,.12], iris:[.70,.80,.30], iris2:[.93,.86,.42], nose:[.93,.58,.58], pink:[.95,.68,.66],
    // 头上两片「刘海」，中间一道白；背上一块大的披风；尾巴全黑、尖上一点白
    dark_(p,inHead,tail=0){ const [x,y,z]=p, h=[x-H[0],y-H[1],z-H[2]]; let d=-1;
      if(inHead){ const sp=(x,k)=>k*Math.log(1+Math.exp(x/k)); const part=.016+sp(.165-h[1],.022)*.62*sm(-.02,.12,h[2])+sp(h[2]-.05,.02)*.10-sp(.06-h[2],.02)*.22; d=Math.max(d,(Math.abs(h[0])-part)*5, -1); { const u=(h[1]+.075)*6,k=.10; d=-k*Math.log(Math.exp(-Math.max(-1,Math.min(1.5,d))/k)+Math.exp(-Math.max(-1,Math.min(1.5,u))/k)); } }
      else { d=Math.max(d, blob(p,[.05,.80,-.28],[.33,.27,.44]), blob(p,[-.17,.68,.10],[.17,.17,.17])*1.1, blob(p,[.02,.86,.14],[.24,.25,.26])); d=Math.max(d,Math.min(blob(p,[.24,.33,-.27],[.13,.15,.15]),(x-.175)*7)); /* 后腿花斑只留外侧 */ d=Math.max(d,Math.min(.8,(tail-.42)*3)); if(tail>.6) d=Math.min(d,(z+1.42)*7); }
      return d; } },
  siam:{ name:'暹罗', body:{fat:.93,wide:.97}, light:[.955,.885,.775], dark:[.225,.145,.115], iris:[.16,.42,.86], iris2:[.42,.68,.98], nose:[.24,.15,.14], pink:[.55,.36,.32], soft:1,
    dark_(p){ const [x,y,z]=p, h=[x-H[0],y-H[1],z-H[2]]; let d=-1; const inHead=y>.70&&z>.27;
      if(inHead){ d=Math.max(d,1.05-Math.hypot(h[0]/.20,(h[1]+.045)/.18,(h[2]-.27)/.20)); if(h[1]>.17&&Math.abs(h[0])>.10) d=Math.max(d,(h[1]-.19)*9); }
      else { if(y<.34) d=Math.max(d,(.215-y)*5.5); if(z<-.50&&y>.60) d=Math.max(d,(-z-.60)*4); d=Math.max(d,blob(p,[0,.86,-.2],[.2,.24,.5])*.30-.10); }
      return d; } },
};
export const headW=(m,names=['head','earL','earR'])=>{ const o=new Float32Array(m.N), S=new Set(names.map(n=>BI[n])); for(let i=0;i<m.N;i++) for(let k=0;k<4;k++) if(S.has(m.si[i*4+k])) o[i]+=m.sw[i*4+k]; return o; };
export function coat(mesh,cat){
  const {pos,N}=mesh, c=new Float32Array(N*4), hw=headW(mesh), tw=headW(mesh,[0,1,2,3,4,5,6,7].map(k=>'t'+k)); // 深色值、粉色值、毛长、暗部
  for(let i=0;i<N;i++){ const q=[pos[i*3],pos[i*3+1],pos[i*3+2]], p=hw[i]>.5?unHead(q):q, [x,y,z]=p, h=[x-H[0],y-H[1],z-H[2]], ax=Math.abs(h[0]); const inHead=hw[i]>.5; const n=[mesh.nor[i*3],mesh.nor[i*3+1],mesh.nor[i*3+2]];
    let fur=.05, pink=-1, earK=0;
    if(inHead){ const front=sm(.05,.2,h[2]); fur=.040-.024*front; if(ax>.15&&h[1]<0) fur+=.02*(1-front*.6); const eye=Math.hypot(ax-.118,h[1]-.012); if(h[2]>.05) fur*=sm(.055,.11,eye);
      const s=x<0?'L':'R', e=raw({t:2,c:J['ear'+s],m:x<0?-1:1},x,y,z), skull=raw({t:1,c:H,r:[.30,.255,.26],cs:1,sn:0,m:.255},x,y,z); if(e<.012&&skull>.004){ fur=.012; earK=sm(.004,.05,skull); const lx=(x-J['ear'+s][0])*(x<0?-1:1), ly=y-J['ear'+s][1]; } }
    else { if(y<.13) fur=.016; else if(y<.32) fur=.030; if(z<-.55&&y>.62) fur=.062; if(z>.36&&y>.35) fur=.058; if(y<.10&&n[1]<.2) pink=.06+Math.min((.030-y)*8,(-n[1]-.45)*.8); }
    { const t=tw[i], a=cat.dark_(unHead(q),true), b=cat.dark_(q,false,t), k=sm(.25,.75,hw[i]); c[i*4]=a*k+b*(1-k); } c[i*4+1]=pink; c[i*4+2]=fur; c[i*4+3]=inHead?(1-.10*sm(.0,-.2,h[1]))*(c[i*4]>0&&pink<0?1+(cat.lift||0)*(.32+1.15*earK):1):1-.30*sm(.50,.28,y)*(Math.abs(x)<.14?1:.35); }
  // 花纹值在网格上抹匀几遍：边线圆顺，不跟着三角形走
  for(let it=0;it<6;it++){ const a=new Float32Array(N),n=new Float32Array(N); for(let t=0;t<mesh.idx.length;t+=3) for(let k=0;k<3;k++){ const u=mesh.idx[t+k],v=mesh.idx[t+(k+1)%3]; a[u]+=c[v*4];n[u]++;a[v]+=c[u*4];n[v]++; } for(let i=0;i<N;i++) if(hw[i]>.02&&hw[i]<.98) c[i*4]=c[i*4]*.4+a[i]/n[i]*.6; }
  return c;
}
