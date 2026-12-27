// 猫的身体：先用一组圆锥和椭球搭出站着的样子，算出表面网格，再给每个点配骨头权重。单位：1 约等于一个身长。
export const V = {
  add:(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]], sub:(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]], mul:(a,s)=>[a[0]*s,a[1]*s,a[2]*s],
  dot:(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2], len:a=>Math.hypot(a[0],a[1],a[2]), cross:(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],
  norm:a=>{const l=Math.hypot(a[0],a[1],a[2])||1;return[a[0]/l,a[1]/l,a[2]/l];}, mix:(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t],
};
export const TAIL_N = 8, TAIL_SEG = 0.125;
const tailDir = V.norm([0, 0.35, -0.94]);
export const J = { // 站姿下每个关节的位置（x 右，y 上，z 朝前）
  hips:[0,.56,-.36], s1:[0,.60,-.14], s2:[0,.60,.08], chest:[0,.57,.28], neck:[0,.68,.42], head:[0,.86,.56],
  earL:[-.17,1.05,.50], earR:[.17,1.05,.50],
  shL:[-.135,.46,.32], elL:[-.145,.27,.25], wrL:[-.135,.115,.29], paL:[-.13,.055,.335],
  shR:[.135,.46,.32], elR:[.145,.27,.25], wrR:[.135,.115,.29], paR:[.13,.055,.335],
  hpL:[-.14,.47,-.36], knL:[-.165,.30,-.24], hkL:[-.15,.15,-.44], hfL:[-.145,.055,-.36],
  hpR:[.14,.47,-.36], knR:[.165,.30,-.24], hkR:[.15,.15,-.44], hfR:[.145,.055,-.36],
};
for (let i=0;i<=TAIL_N;i++) J['t'+i] = V.add([0,.66,-.52], V.mul(tailDir, i*TAIL_SEG));
// 骨头：名字、起点关节、终点关节（躯干和头没有终点，直接用旋转）、父骨头（配权重时只和邻居混）
export const BONES = [
  ['hips','hips',null,null],['s1','s1',null,'hips'],['s2','s2',null,'s1'],['chest','chest',null,'s2'],['neck','neck',null,'chest'],['head','head',null,'neck'],
  ['earL','earL',null,'head'],['earR','earR',null,'head'],
  ...['L','R'].flatMap(s=>[['ua'+s,'sh'+s,'el'+s,'chest'],['fa'+s,'el'+s,'wr'+s,'ua'+s],['pw'+s,'wr'+s,'pa'+s,'fa'+s],
    ['th'+s,'hp'+s,'kn'+s,'hips'],['sk'+s,'kn'+s,'hk'+s,'th'+s],['ft'+s,'hk'+s,'hf'+s,'sk'+s]]),
  ...Array.from({length:TAIL_N},(_,i)=>['t'+i,'t'+i,'t'+(i+1), i?'t'+(i-1):'hips']),
];
// 翅膀（龙、鸟才有）：接在最后面，猫的网格照旧能用
Object.assign(J,{wgL:[-.12,.66,.02],wgR:[.12,.66,.02]}); BONES.push(['wgL','wgL',null,'s2'],['wgR','wgR',null,'s2']);
export const BI = Object.fromEntries(BONES.map((b,i)=>[b[0],i]));
const cone=(b,p,q,r1,r2)=>({b,t:0,p,d:V.sub(q,p),l2:V.dot(V.sub(q,p),V.sub(q,p)),r1,r2});
const ell=(b,c,r,rx=0)=>({b,t:1,c,r,cs:Math.cos(rx),sn:Math.sin(rx),m:Math.min(...r)});
const H=J.head, hd=(x,y,z)=>[H[0]+x,H[1]+y,H[2]+z];
// 换一只动物：把关节挪到它的位置（J 是大家共用的，要先换再建画面和动作）
const J0=JSON.parse(JSON.stringify(J));
export function rig(A){ for(const k in J0) J[k].splice(0,3,...J0[k]); A?.rig?.(J,V); const h=J.head; HO.splice(0,3,h[0],h[1]+.15,h[2]); }
export function prims(k={}){ if(k.prims) return k.prims({cone,ell,hd,J,V,HS,TAIL_N}); // k：不同猫的体型差别
  const f=k.fat??1, P=[
    ell('hips',[0,.545,-.36],[.215*f,.225*f,.24]), cone('s1',J.hips,J.s1,.215*f,.222*f), cone('s2',J.s1,J.s2,.222*f,.215*f), cone('chest',J.s2,J.chest,.21*f,.205*f),
    ell('chest',[0,.52,.33],[.19*f,.21*f,.19]), cone('neck',J.chest,V.add(J.neck,[0,.02,.03]),.19*f,.175),
    ell('head',hd(0,.0,.0),[.295*(k.wide??1),.25,.255]), ell('head',hd(0,-.065,.05),[.265*(k.wide??1),.17,.205]), // 头和腮
    ell('head',hd(-.055,-.10,.215),[.082,.062,.072]), ell('head',hd(.055,-.10,.215),[.082,.062,.072]), ell('head',hd(0,-.145,.185),[.07,.05,.07]), // 嘴边两坨和下巴
    ell('head',hd(0,-.03,.20),[.06,.07,.08]),
  ];
  for(const s of ['L','R']){ const m=s==='L'?-1:1;
    P.push(cone('ua'+s,J['sh'+s],J['el'+s],.118,.09), cone('fa'+s,J['el'+s],J['wr'+s],.088,.074), ell('pw'+s,V.add(J['pa'+s],[0,.008,.005]),[.088,.063,.112]),
      cone('th'+s,J['hp'+s],J['kn'+s],.165*f,.115), cone('sk'+s,J['kn'+s],J['hk'+s],.105,.066), cone('ft'+s,J['hk'+s],J['hf'+s],.064,.06), ell('ft'+s,V.add(J['hf'+s],[0,.005,.03]),[.085,.06,.118]));
    P.push({b:'ear'+s,t:2,c:J['ear'+s],m});
  }
  for(let i=0;i<TAIL_N;i++) P.push(cone('t'+i,J['t'+i],J['t'+(i+1)],.066-.002*i,.064-.002*i));
  // 卡通猫没有毛：原来由毛撑出来的厚度直接长进模型
  const G={hips:.036,s1:.038,s2:.038,chest:.036,neck:.026}; for(const p of P){ const b=p.b; if(b==='head'||b[0]==='e'){ p.S=HS; p.g=b==='head'?.014:.006; } else p.g=G[b]??(b[0]==='t'&&b.length===2?.040:/^(pw|ft)/.test(b)?.014:.024); }
  return P;
}
export const HS=1.20, HO=[J.head[0],J.head[1]+.15,J.head[2]]; // 卡通猫的头比骨架原尺寸大一圈：绕 HO 放大
export const unHead=p=>[HO[0]+(p[0]-HO[0])/HS,HO[1]+(p[1]-HO[1])/HS,HO[2]+(p[2]-HO[2])/HS], toHead=p=>[HO[0]+(p[0]-HO[0])*HS,HO[1]+(p[1]-HO[1])*HS,HO[2]+(p[2]-HO[2])*HS];
export function dist(p,x,y,z){ if(p.S) return raw(p,HO[0]+(x-HO[0])/p.S,HO[1]+(y-HO[1])/p.S,HO[2]+(z-HO[2])/p.S)*p.S-p.g; return raw(p,x,y,z)-(p.g||0); }
export function raw(p,x,y,z){
  if(p.t===0){ const a=x-p.p[0],b=y-p.p[1],c=z-p.p[2]; let h=(a*p.d[0]+b*p.d[1]+c*p.d[2])/p.l2; h=h<0?0:h>1?1:h;
    const u=a-p.d[0]*h,v=b-p.d[1]*h,w=c-p.d[2]*h; return Math.sqrt(u*u+v*v+w*w)-(p.r1+(p.r2-p.r1)*h); }
  if(p.t===1){ const a=(x-p.c[0])/p.r[0],b=(y-p.c[1])/p.r[1],c=(z-p.c[2])/p.r[2]; const k0=Math.sqrt(a*a+b*b+c*c);
    const a2=a/p.r[0],b2=b/p.r[1],c2=c/p.r[2]; const k1=Math.sqrt(a2*a2+b2*b2+c2*c2)||1e-6; return k0<1e-6?-p.m:k0*(k0-1)/k1; }
  if(p.t===9) return p.f(x,y,z);
  if(p.es){ const e=p.es, d=raw({t:2,c:[0,0,0],m:1},(x-p.c[0])*p.m/e/(p.ew||1),(y-p.c[1])/e,(z-p.c[2])/e)*e; return p.cut?Math.max(d,y-p.c[1]-p.cut):d; }
  // 耳朵：扁的三角锥，正面挖一个浅窝
  let a=(x-p.c[0])*p.m,b=y-p.c[1],c=z-p.c[2]; const ca=.93,sa=.36; const a1=a*ca-b*sa,b1=a*sa+b*ca; c+=b1*.12;
  const h=Math.min(1,Math.max(0,(b1+.05)/.285)), r=.148*(1-h)+.012; const dx=a1, dy=b1-(-.05+.285*h), dz=c*1.75;
  const d=(Math.sqrt(dx*dx+dy*dy+dz*dz)-r)*.75; const r2=r*.72, dz2=(c-.072*(1-h*.8))*1.5; const e=(Math.sqrt(dx*dx+dy*dy*.8+dz2*dz2)-r2)*.75;
  return Math.max(d,-e);
}
export function buildMesh(k,cell=.0185){
  const P=prims(k), K=.055, lo=k.lo||[-.50,-.08,-1.72], hi=k.hi||[.50,1.56,1.06], n=lo.map((l,i)=>Math.ceil((hi[i]-l)/cell)+1), [nx,ny,nz]=n;
  const field=(x,y,z)=>{ let d=9; for(const p of P){ const e=dist(p,x,y,z); const kk=p.k||(p.t===2?.03:K); const h=Math.max(kk-Math.abs(d-e),0)/kk; d=Math.min(d,e)-h*h*kk*.25; } return d; };
  const F=new Float32Array(nx*ny*nz); // 先按 6 格一块粗看一眼：整块都离表面远的直接填，只细算表面附近的
  const Bk=6, R6=Bk*cell*.87*1.7+.07; for(let c=0;c<nz;c+=Bk)for(let b=0;b<ny;b+=Bk)for(let a=0;a<nx;a+=Bk){ const m=(Bk-1)/2, d0=field(lo[0]+(a+m)*cell,lo[1]+(b+m)*cell,lo[2]+(c+m)*cell), far=Math.abs(d0)>R6;
    for(let k2=c;k2<Math.min(nz,c+Bk);k2++)for(let j=b;j<Math.min(ny,b+Bk);j++)for(let i=a;i<Math.min(nx,a+Bk);i++) F[i+nx*(j+ny*k2)]=far?d0:field(lo[0]+i*cell,lo[1]+j*cell,lo[2]+k2*cell); }
  // 表面网（surface nets）
  const id=new Int32Array(nx*ny*nz).fill(-1), pos=[], idx=[]; const at=(i,j,k2)=>i+nx*(j+ny*k2);
  const E=[[0,1],[2,3],[4,5],[6,7],[0,2],[1,3],[4,6],[5,7],[0,4],[1,5],[2,6],[3,7]];
  for(let k2=0;k2<nz-1;k2++)for(let j=0;j<ny-1;j++)for(let i=0;i<nx-1;i++){ const c=[]; let m=0; for(let v=0;v<8;v++){ const f=F[at(i+(v&1),j+(v>>1&1),k2+(v>>2&1))]; c.push(f); if(f<0)m|=1<<v; }
    if(m===0||m===255)continue; let s=[0,0,0],cnt=0; for(const [a,b] of E){ if((c[a]<0)===(c[b]<0))continue; const t=c[a]/(c[a]-c[b]); for(let ax=0;ax<3;ax++){ const va=a>>ax&1,vb=b>>ax&1; s[ax]+=va+(vb-va)*t; } cnt++; }
    id[at(i,j,k2)]=pos.length/3; pos.push(lo[0]+(i+s[0]/cnt)*cell,lo[1]+(j+s[1]/cnt)*cell,lo[2]+(k2+s[2]/cnt)*cell); }
  const quad=(a,b,c,d,fl)=>{ if(a<0||b<0||c<0||d<0)return; fl?idx.push(a,c,b,a,d,c):idx.push(a,b,c,a,c,d); };
  for(let k2=1;k2<nz-1;k2++)for(let j=1;j<ny-1;j++)for(let i=1;i<nx-1;i++){ const f=F[at(i,j,k2)]<0;
    if(f!==(F[at(i+1,j,k2)]<0)) quad(id[at(i,j-1,k2-1)],id[at(i,j,k2-1)],id[at(i,j,k2)],id[at(i,j-1,k2)],!f);
    if(f!==(F[at(i,j+1,k2)]<0)) quad(id[at(i-1,j,k2-1)],id[at(i-1,j,k2)],id[at(i,j,k2)],id[at(i,j,k2-1)],!f);
    if(f!==(F[at(i,j,k2+1)]<0)) quad(id[at(i-1,j-1,k2)],id[at(i,j-1,k2)],id[at(i,j,k2)],id[at(i-1,j,k2)],!f); }
  const N=pos.length/3, nor=new Float32Array(N*3), si=new Uint8Array(N*4), sw=new Float32Array(N*4), adj=Array.from({length:N},()=>new Set());
  for(let t=0;t<idx.length;t+=3){ const a=idx[t],b=idx[t+1],c=idx[t+2]; adj[a].add(b).add(c); adj[b].add(a).add(c); adj[c].add(a).add(b); }
  const nb=BONES.map((b,i)=>new Set([i,...BONES.map((c,j)=>c[3]===b[0]||b[3]===c[0]?j:-1).filter(j=>j>=0)])); const NB=BONES.length; let W=new Float32Array(N*NB);
  for(let v=0;v<N;v++){ const x=pos[v*3],y=pos[v*3+1],z=pos[v*3+2],e=.006; const g=V.norm([field(x+e,y,z)-field(x-e,y,z),field(x,y+e,z)-field(x,y-e,z),field(x,y,z+e)-field(x,y,z-e)]); nor.set(g,v*3);
    const d=new Float32Array(NB).fill(9); for(const p of P){ const b=BI[p.b]; d[b]=Math.min(d[b],dist(p,x,y,z)); } let mi=0; for(let b=1;b<NB;b++) if(d[b]<d[mi])mi=b;
    let s=0; for(let b=0;b<NB;b++){ if(!nb[mi].has(b))continue; const w=Math.exp(-(d[b]-d[mi])/.035); W[v*NB+b]=w; s+=w; } for(let b=0;b<NB;b++)W[v*NB+b]/=s; }
  for(let it=0;it<5;it++){ const W2=new Float32Array(W); for(let v=0;v<N;v++){ const a=adj[v]; if(!a.size)continue; for(let b=0;b<NB;b++){ let s=0; for(const u of a)s+=W[u*NB+b]; W2[v*NB+b]=W[v*NB+b]*.4+s/a.size*.6; } } W=W2; }
  for(let v=0;v<N;v++){ const o=[...Array(NB).keys()].sort((a,b)=>W[v*NB+b]-W[v*NB+a]).slice(0,4); const s=o.reduce((t,b)=>t+W[v*NB+b],0); o.forEach((b,i)=>{ si[v*4+i]=b; sw[v*4+i]=W[v*NB+b]/s; }); }
  return {pos:new Float32Array(pos),nor,si,sw,idx:new Uint32Array(idx),N};
}
