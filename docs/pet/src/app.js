// Fursor · 软件里的猫。骨架、姿势、画法和片子里是同一套（cat.js、render.js 等原样搬来），这里只管「真鼠标做了什么，猫就做什么」。
import * as T from '../vendor/three.module.min.js';
import {Stage,SE,CE} from './render.js'; import {CATS} from './coat.js'; import {loadMesh} from './load.js'; import {Cat,POSE,BASE,mixPose,rebase} from './cat.js'; import {ANIMALS} from './animals.js'; import {rig} from './body.js'; import {PETS} from './pets.js'; import {Stock,dress} from './stock.js'; import {Ring} from './ring.js';
const $=s=>document.querySelector(s), clamp=(x,a,b)=>x<a?a:x>b?b:x, ease=(d,k)=>1-Math.exp(-d*k), post=m=>window.webkit?.messageHandlers?.cat?.postMessage(m);
const HERO=new URLSearchParams(location.search).has('hero'), ASK=new URLSearchParams(location.search).get('kind'); let KIND=ANIMALS[ASK]?ASK:'cow', PET=ANIMALS[KIND]; if(PET){ rig(PET); rebase(); } // 换动物：?kind=名字
const footOf=k=>(PETS.find(p=>p.k===k)||PETS[0]).foot; let st=new Stage($('#c'),await loadMesh(KIND),PET), FOOT=footOf(KIND); st.setCat(PET||CATS.cow);
const ROLE=new URLSearchParams(location.search).get('r'), VB=900; // cat：只画猫，画在自己那一小块正中，由外壳搬到鼠标那儿；fx：铺满屏幕，只画圈、爪印和工具；都不写：两样一起（自测用）
const ox=()=>ROLE==='cat'?VB/2-ptr.x:0, oy=()=>ROLE==='cat'?VB/2-ptr.y:0;
let S=56, BOX=0, cat=new Cat(PET); cat.psi=.7;
const LIE=6.5;  // 停多久才趴下（秒）；对标是 4 秒，我们坐下以后先来一个小动作再睡
const ptr={x:0,y:0,down:false}, A={mode:'off',loose:false,t:0,idle:0,size:0,sizeV:0,spin:0,tum:0,roll:0,dir:1,rev:[],vol:0,volT:-9,want:false,dot:0,hot:0,bar:0,press:0,typing:false,busy:false}, fx=[]; let now=0,last=null;
const set=m=>{ if(A.mode!==m){ A.mode=m; A.t=0; } }, near=(a,b)=>a+Math.round((b-a)/(2*Math.PI))*2*Math.PI, side=()=>{ const k=Math.round(cat.psi/(2*Math.PI))*2*Math.PI; return k+clamp(cat.psi-k,-.85,.85); };
function resize(s){ S=s; BOX=Math.round((PET?PET.fly?4.8:4.2:3.7)*S/2)*2; const c=$('#c').style; c.width=c.height=BOX+'px'; st.size(BOX,BOX,Math.min(2,devicePixelRatio||2),BOX); cat.first=true; }
resize(S);
// ———— 外壳告诉我们的事 ————
const wake=()=>{ if(A.slept) cat.kick(-5); A.idle=0; A.slept=false; A.ps=null; A.dice=A.act=null; };
window.P={
  at(x,y,ms,mx=x,my=y,th){ A.mx=mx; A.my=my; if(th!=null) B.th=th; if(!ROLE) return; if(!ms){ ptr.x=x; ptr.y=y; hist.length=0; return; } hist.push([ms,x,y]); if(hist.length>5) hist.shift(); A.sent=ms; if(A.raw){ ptr.x=x; ptr.y=y; } },
  jump(x,y){ hist.length=0; A.mx=x; A.my=y; B.px=null; B.still=0; whips.length=pets.length=A.hold=A.dz=A.sw=0; A.pin=null; A.loose=false; B.vx=B.vy=0; if(A.mode==='pet') set('free'); B.th=REST; H.th=REST; settle(); cat.first=true; },                    // 换了一块屏幕，猫直接过去，不横穿
  down(x,y,b=0){ if(!A.want) return; A.mx=x; A.my=y; ptr.down=true; A.x0=x; A.y0=y; A.btn=b; if(A.ruler) A.rect=[x,y]; if(A.mode==='dizzy'||A.ruler) return; if(A.mode==='pet'||A.pin) home(); wake(); set('tap'); A.t=0; A.hitDone=false; },
  up(x,y){ if(!ptr.down) return; A.mx=x; A.my=y; ptr.down=false; if(A.mode==='push') set('free'); },
  wheel(d){ if(!A.want||ptr.down||A.mode==='dizzy') return; if(A.mode==='pet'||A.pin) home(); A.wheelT=now; A.acc=(A.acc||0)+Math.abs(d); if(Math.abs(d)>.5) A.dir=d<0?1:-1; A.roll+=Math.abs(d)/(S*.36); if(A.acc>14){ wake(); if(A.mode!=='ball'){ set('ball'); A.tum=0; } } },
  vol(v){ A.vol=v; A.volT=now; wake(); if(['free','chase','load','vol'].includes(A.mode)) set('vol'); },
  hover(k){ A.kind=k; }, hw(b){ A.hw=b; }, // hw：准点由系统光标自己画，这边就不画了
   typing(b){ A.typing=b; }, busy(b){ A.busy=b; },
  size(s){ A.base=s; A.call=0; A.goal=1; if(A.size>1||S!==s) resize(s); if(A.size) A.size=1; },
  // —— 实用功能 ——
  spot(b){ A.spot=b; }, ruler(b){ A.ruler=b; A.rect=null; }, say(t,s=3){ $('#chip').textContent=t; A.chip=now+s; }, chip(hex){ $('#chip').innerHTML='<i></i>'; $('#chip i').style.background=hex; $('#chip').append(hex); A.chip=now+2.4; },
  call(){ if(!A.want||A.size<.5) return; wake(); if(!A.call){ const b=S; A.base=b; resize(b*2); A.size*=.5; A.goal=1; } A.call=now+3.6; }, quiet(){ if(A.call) A.call=Math.min(A.call,now); }, on(){ A.want=true; wake(); set('arrow'); A.size=0; A.sizeV=0; cat.first=true; A.sp=0; run(); }, off(){ A.want=false; set('bye'); },
  stats(){ const a=[...dts].sort((x,y)=>x-y); dts.length=0; const n=a.length||1; return JSON.stringify({n:a.length,avg:a.reduce((x,y)=>x+y,0)/n,p95:a[Math.floor(n*.95)]||0,max:a[n-1]||0,mode:A.mode,cpu:cost/n,lag:lag.splice(0).sort((x,y)=>x-y).filter((_,i,l)=>i===l.length>>1||i===Math.floor(l.length*.95)),c:cost=0,moved:jit.n,dup:jit.dup,shake:+(jit.j/(jit.v||1)).toFixed(3),z:jit.n=jit.dup=jit.j=jit.v=0}); } };
// 鼠标位置是外壳一份份送来的，到得有早有晚：直接用，就会这一帧没动、下一帧跳两步。
// 所以每份都带着时间，画的时候按最近几份的速度算出「画这一帧的此刻」鼠标该在哪；停住了就用原位置，一点不差
const hist=[]; function aim(){ const n=hist.length; if(!n||A.raw) return; const l=hist[n-1], age=Date.now()-l[0]; let x=l[1],y=l[2]; let i=n-1; while(i>0&&l[0]-hist[i-1][0]<45) i--; const f=hist[i],d=l[0]-f[0];
  if(d>5&&age<40){ const p=hist[n-2], d1=Math.max(4,l[0]-p[0]), k=Math.min(age+(ROLE==='cat'?0:8),34)*(age>26?(40-age)/14:1), one=(a)=>{ const m=(l[a]-f[a])/d, e=(l[a]-p[a])/d1; return m*e<=0?0:Math.abs(e)<Math.abs(m)?e:m; }; x+=one(1)*k; y+=one(2)*k; } ptr.x=x; ptr.y=y; }
// 猫是自己跑的，不是钉在鼠标上的：ptr 是猫的身子，A.mx、A.my 才是鼠标。甩掉以后（晕着、躺着）点哪、滚哪都不关它的事。
// 身子怎么追由外壳算（main.swift 的 run）；两样都不写的自测页没有外壳，这里照同一个算法算一遍，数字要一起改
// 猫像拖车一样挂在鼠标后面：F 是跟着鼠标的那一点（晚约 0.02 秒），身子在它后面一个身位，方向随着「走了多远」慢慢扳过来，走得越慢扳得越慢；掉头从脸朝我们这边绕。停稳以后绕着鼠标转到 REST 那个角度
// 数字是照对标逐帧量的曲线拟合出来的，main.swift 的 run 是同一个算法，要一起改
const REST=-1.1, LEASH=.88, HOT=.56, B={x:null,y:0,vx:0,vy:0,m:0,th:REST,om:0,s:0,px:null,py:0,still:0};
const M={get x(){return A.mx??ptr.x;},get y(){return A.my??ptr.y;}}, wrap=d=>d-Math.round(d/(2*Math.PI))*2*Math.PI;
let SEAT=REST; const seat=()=>{ const r=innerWidth-M.x, w=118*S/56; if(SEAT<0?r<w:r>w+30) SEAT=-SEAT; return SEAT; }; // 靠着屏幕右边时换到鼠标左边待着，和 main.swift 的 seat 一样
const hang=()=>{ ptr.x=B.x-LEASH*S*Math.sin(B.th); ptr.y=B.y-LEASH*S*SE*Math.cos(B.th); }, settle=()=>{ B.vx=B.vy=B.m=0; B.x=M.x; B.y=M.y; hang(); };
function tow(h){ const ux=B.vx,uz=B.vy/SE,v=Math.hypot(ux,uz)*56/S; if(v<4){ B.run=0; return; } let d=wrap(Math.atan2(ux,uz)-B.th); if(Math.abs(d)>1.9){ if(!B.s) B.s=Math.abs(d)>2.5?(wrap(B.th)>0?-1:1):Math.sign(d); if(Math.sign(d)!==B.s) d+=B.s*2*Math.PI; } else B.s=0;
  B.run=Math.min(90,(B.run||0)+Math.hypot(B.vx,B.vy)*56/S*h); const sm=clamp((B.run-16)/34,0,1), s1=Math.sin(d), a0=Math.abs(d)<=Math.PI/2?s1:Math.sign(d)*1.35-Math.sign(d)*.35*Math.max(0,1-(Math.abs(d)-Math.PI/2)/.4), q=sm*sm*(3-2*sm), a=s1+(a0-s1)*q; B.th+=clamp(a*v*v/((v+30)*48),-26,26)*h; }
// 来回晃的时候不傻追：鼠标第三趟经过正中间，猫就停在那儿看着；晃得慢还会跟着转头
const goal=()=>{ const p=A.pin; if(!p) return M; if(!p.in&&(M.x-p.x)*p.dx+(M.y-p.y)*p.dy<=0) p.in=1; return p.in?p:M; };
function follow(dt){ if(B.x==null) settle(); const G=goal(); if(A.pin?.in&&A.pin.f&&!A.loose){ B.th+=clamp((A.pin.f*1.5-wrap(B.th))*18,-22,22)*dt; } const dm=B.px==null?0:Math.hypot(M.x-B.px,M.y-B.py)/dt; B.px=M.x; B.py=M.y; B.still=dm>1||(!A.loose&&Math.hypot(B.vx,B.vy)>40)?0:B.still+dt; B.m=Math.max(Math.min(dm,4200),B.m*Math.exp(-dt/.02));
  const n=Math.max(1,Math.ceil(dt/.004)),h=dt/n; for(let i=0;i<n;i++){ if(A.wind){ square(h); const q=Math.exp(-h/.03); B.vx*=q; B.vy*=q; } else if(A.loose){ const q=Math.exp(-h/.04); B.vx*=q; B.vy*=q; } else {
    const x=G.x-B.x,y=G.y-B.y,g=Math.hypot(x,y),v=A.lp?Math.max(g*LEAP,Math.min(g/.021,B.m)):Math.min(g/.021,Math.max(B.m*1.15,Math.min(2000,Math.sqrt(28000*g)))),ax=(g?x/g*v:0)-B.vx,ay=(g?y/g*v:0)-B.vy,a=Math.hypot(ax,ay),m=(A.lp?600000:v>Math.hypot(B.vx,B.vy)?Math.max(30000,B.m*35):200000)*h,k=a>m?m/a:1; B.vx+=ax*k; B.vy+=ay*k; }
    B.x+=B.vx*h; B.y+=B.vy*h; if(B.still>.6&&!ptr.down&&!A.loose){ B.om+=(16*wrap(seat()-B.th)-8.5*B.om)*h; B.th+=B.om*h; } else { B.om=0; if(!A.loose&&!A.wind) tow(h); } } hang(); }
// 扑：被甩开以后蹲在原地，鼠标一慢下来就压低、往后缩 0.13 秒，然后一下扑到跟前。照对标量的：不管多远都是一下，每秒走掉剩下的 20.5 倍（每帧约三成），0.15～0.22 秒到
const LEAP=20.5, WIND=.13, gapM=()=>Math.hypot(M.x-ptr.x,M.y-ptr.y);
// 蓄力时身子不挪窝，就地转过去对准鼠标，和 main.swift 的 aim 一样
function square(h){ const x=B.x-LEASH*S*Math.sin(B.th), y=B.y-LEASH*S*SE*Math.cos(B.th), d=wrap(Math.atan2(M.x-x,(M.y-y)/SE)-B.th); B.th+=clamp(d*22,-24,24)*h; B.x=x+LEASH*S*Math.sin(B.th); B.y=y+LEASH*S*SE*Math.cos(B.th); }
const wind=()=>{ A.wind=now+WIND; A.fast0=0; wake(); post('wind'); }, leap=()=>{ home(); A.lp=now; A.catch=false; cat.kick(3); post('leap'); };
const leave=()=>{ A.loose=true; A.wind=A.lp=0; post('let'); }, home=()=>{ A.loose=false; A.pin=null; A.wind=A.lp=0; A.catch=Math.hypot((A.mx??ptr.x)-ptr.x,(A.my??ptr.y)-ptr.y)>160; whips.length=pets.length=A.hold=A.dz=A.sw=0; A.pin=null; post('go'); if(['pet','dizzy'].includes(A.mode)) set('free'); };
const say=(n,v)=>{ if(!ROLE) (A.said??=[]).push(n); post(v==null?'s:'+n:'l:'+n+':'+(v?1:0)); };
// 爪子落地的那一刻：地上溅开、出声，都从这儿走
// 脚印踩在哪，准点就先让开：脚印淡掉，或者鼠标一挪开就回来。外壳里系统光标画的那个点照同一个办法（main.swift 的 Arrow.step）
const clearDot=()=>A.print&&now-A.print[0]<.56&&Math.hypot((A.mx??ptr.x)-A.print[1],(A.my??ptr.y)-A.print[2])<12;
function strike(){ if(A.ruler) return; A.print=[now,A.x0,A.y0]; const b=A.btn||0; const a=+Math.atan2(Math.cos(H.th)*SE,Math.sin(H.th)).toFixed(2); post(`hit:${A.x0}:${A.y0}:${b}:${a}:${FOOT}`); if(!ROLE) splash(A.x0,A.y0,b,a,FOOT); say(b===2?'pounce':'swat'); }
const pets=[], H={th:-1.1,om:0,s:0}, HX=()=>ptr.x+HOT*S*Math.sin(H.th), HY=()=>ptr.y+HOT*S*SE*Math.cos(H.th), face=()=>Math.cos(cat.psi)>-.1;
// 来回晃：看鼠标，横着竖着都算，直着跑多快都不算。照对标实测的三档：
// 掉头两次（每趟不到 0.6 秒）就知道是在晃：猫停到正中间看着（pin），停手 0.33 秒后再过去，这时还没晕；
// 每趟平均每秒一千多像素还甩到第五趟，愣 0.3 秒，开始原地转圈，转完才晕；幅度小的算摸它（pets）
const gone=()=>{ const p=A.pin; return Math.hypot(M.x-p.x,M.y-p.y)>p.L*.8+40; }, whips=[], ax=[{},{}];
/* 这一趟是不是真的折返：从上一个头到这一个头拉一条直线，中间鼓出去太多就是在绕圈，不算甩 */
const FLAT=.32, flat=a=>{ const o=a.o||a.o0,q=a.p,w=a.w; if(!o||!w) return true; const dx=q[0]-o[0],dy=q[1]-o[1],L=Math.hypot(dx,dy)||1; let h=0; for(let k=0;k<w.length&&w[k][2]<=(a.te??now);k++) h=Math.max(h,Math.abs((w[k][0]-o[0])*dy-(w[k][1]-o[1])*dx)/L); return h<L*(a.o?FLAT:.1); };
function turnback(a,i,L,V,T,o){ const q=a.p; A.sw=L>50&&V>450&&T<.62?(now-(A.hold||-9)<.65?(A.sw||0)+1:1):0; if(!A.sw){ if(A.pin) home(); return; } A.hold=now;
  if(A.sw>=2&&o&&['free','chase','load','vol'].includes(A.mode)&&!ptr.down&&!A.ruler){ const x=(q[0]+o[0])/2,y=(q[1]+o[1])/2,was=A.pin; A.wind=A.fast0=0; A.pin={x,y,dx:q[0]-x,dy:q[1]-y,L,in:was?.in||0,f:i===0&&T>.36?-Math.sign(q[0]-x):was?.f||0}; if(!was?.in) A.pin.f=0; post(`pin:${x}:${y}:${A.pin.dx}:${A.pin.dy}:${A.pin.f}`); } }
function shake(){ [A.mx??ptr.x,A.my??ptr.y].forEach((p,i)=>{ const a=ax[i]; if(a.e==null){ a.e=a.s=p; a.d=0; a.t=now; return; } if(!a.d){ if(Math.abs(p-a.e)>12){ a.d=Math.sign(p-a.e); a.t=now; a.s=a.e; a.o=null; a.o0=a.r||[M.x,M.y]; a.p=[M.x,M.y]; a.w=[[M.x,M.y,now]]; a.te=now; a.e=p; } else if(now-(a.rt??-9)>.1){ a.r=[M.x,M.y]; a.rt=now; } return; }
    if((p-a.e)*a.d>=0){ if(p!==a.e){ a.te=now; a.p=[M.x,M.y]; } a.e=p; if(!a.w) a.w=[]; if(a.w.length<240) a.w.push([M.x,M.y,now]); if(now-(a.te??now)>.25) a.d=0; } else if((a.e-p)*a.d>12){ const L=Math.abs(a.e-a.s), T=Math.max(.016,(a.te??now)-a.t), V=L/T; a.p??=[M.x,M.y]; const o=a.o, ok=flat(a); a.w=(a.w||[]).filter(k=>k[2]>=(a.te??now)); a.w.push([M.x,M.y,now]); a.o=a.p; if(ok){ if(L>60&&V>1080) whips.push(now); else if(L>12&&L<170&&V>60) pets.push(now); if(L>50) turnback(a,i,L,V,T,o); } a.p=[M.x,M.y]; a.s=a.e; a.e=p; a.d=-a.d; a.t=a.te??now; a.te=now; } });
  while(whips.length&&now-whips[0]>1.15) whips.shift(); while(pets.length&&now-pets[0]>1.1) pets.shift(); }
const jit={n:0,dup:0,j:0,v:0,x:null}; function jitter(){ if(jit.x!=null){ const vx=ptr.x-jit.x, vy=ptr.y-jit.y; if(jit.vx!=null&&Math.hypot(jit.vx,jit.vy)>3){ jit.n++; const s=Math.hypot(vx,vy); if(s<.2*Math.hypot(jit.vx,jit.vy)) jit.dup++; jit.j+=Math.hypot(vx-jit.vx,vy-jit.vy); jit.v+=s; } jit.vx=vx; jit.vy=vy; } jit.x=ptr.x; jit.y=ptr.y; }
const dts=[],lag=[]; let cost=0; window.A=A; Object.defineProperty(window,'cat',{get:()=>cat}); window.__peek=()=>[ptr.x,ptr.y,A.mode,(A.said||[]).splice(0)];
// ———— 一圈、一个爪印 ————
const NS='http://www.w3.org/2000/svg', PAW='M0 6C-9 6-14 14-12 20C-10 26-4 23 0 23C4 23 10 26 12 20C14 14 9 6 0 6z', TOE=[[-15,3],[-6,-6],[6,-6],[15,3]];
function mk(html,x,y,k,a=0){ if(ROLE==='cat') return; const e=document.createElementNS(NS,'svg'); e.setAttribute('class','fx'); e.innerHTML=html; $('#all').append(e); fx.push({e,x,y,k,a,t:0}); }
// 拍在桌面上：光圈、短线和猫爪印是一套，都是蓝边白底，绕着爪印同时弹开；最大约二十来个像素，不抢眼
function splash(x,y,b=0,a=0,foot='paw'){ const n=b===2?9:6, L=[...Array(n)].map((_,i)=>{ const a=(i+.5)/n*6.283+(b===1?.3:b===0?-.3:0), c=Math.cos(a), k=Math.sin(a)*.72, r=b===2?57:42; return `M${(c*r).toFixed(1)} ${(k*r).toFixed(1)}L${(c*(r+11)).toFixed(1)} ${(k*(r+11)).toFixed(1)}`; }).join('');
  mk('<ellipse rx="46" ry="33" fill="none" stroke="#fff" stroke-width="7"/><ellipse rx="46" ry="33" fill="none" stroke="#2B5BE0" stroke-width="3.4"/>',x,y,b===2?'wave2':'wave'); mk(`<path d="${L}" fill="none" stroke="#fff" stroke-width="9.5" stroke-linecap="round"/><path d="${L}" fill="none" stroke="#2B5BE0" stroke-width="5" stroke-linecap="round"/>`,x,y,'spl'); stamp(x,y,foot); }
// 点完留下的脚印：谁踩的就是谁的（猫狗的肉垫、蹄子、鸟的三趾、龙爪、圆吸盘）
const PRINT={ paw:`<path d="${PAW}"/>${TOE.map(([x,y])=>`<ellipse cx="${x}" cy="${y}" rx="4.6" ry="6.2" transform="rotate(${x*1.4} ${x} ${y})"/>`).join('')}`,
  hoof:'<path d="M-2.2 21C-12 23-15 15-13 5C-11.500-4-6.500-10-2.800-10C-1.400-10-1.800-4-1.800 4z"/><path d="M2.200 21C12 23 15 15 13 5C11.500-4 6.500-10 2.800-10C1.400-10 1.800-4 1.800 4z"/>',
  bird:'<path d="M-3.200 21L-3.200 9L-14.500 0.500A3.200 3.200 0 0 1-10.500-4.500L-3.200 1L-3.200-10A3.200 3.200 0 0 1 3.200-10L3.200 1L10.500-4.500A3.200 3.200 0 0 1 14.500 0.500L3.200 9L3.200 21A3.200 3.200 0 0 1-3.200 21z"/>',
  claw:'<path d="M0 5C-9 5-13 13-11 19C-9 25-4 22.500 0 22.500C4 22.500 9 25 11 19C13 13 9 5 0 5z"/><path d="M-10.500 5L-18-7L-6 1z"/><path d="M-3.800 0.500L0-15L3.800 0.500z"/><path d="M10.500 5L18-7L6 1z"/>',
  dot:'<ellipse cx="0" cy="13" rx="9.500" ry="8.500"/><circle cx="-13" cy="0" r="4.600"/><circle cx="0" cy="-6" r="5.200"/><circle cx="13" cy="0" r="4.600"/>' };
const stamp=(x,y,f)=>mk(`<g fill="#fff" stroke="#2B5BE0" stroke-width="5" paint-order="stroke" stroke-linejoin="round">${PRINT[f]||PRINT.paw}</g>`,x,y,'paw',cat.psi>0?14:-14);
P.hit=splash;
// 换一只：画布和网页都不重开，只换身体、毛色和骨架。新的在后台备好才换上，备的时候老的照常跑；连着点只认最后一下。换上了回 true
const stock=new Stock(()=>({k:KIND,A:PET,st}),HERO?5:4); stock.put(KIND,st);
// 先备着：等鼠标停下来再动手，不和正在跑的抢
const soon=[]; let soonT=0; const later=()=>{ clearTimeout(soonT); soonT=0; if(!soon.length) return; if(A.want&&!HERO&&A.mode!=='off'&&(A.stillT||0)<.25&&raf){ soonT=setTimeout(later,160); return; } const k=soon.shift(); stock.get(k).catch(()=>{}).then(()=>{ soonT=setTimeout(later,60); }); };
P.now=()=>now; P.ready=k=>stock.get(k).then(()=>true,()=>false); P.prep=k=>{ if(!PETS.some(p=>p.k===k)||stock.has(k)||soon.includes(k)) return; soon.push(k); while(soon.length>3) soon.shift(); if(!soonT) soonT=setTimeout(later,60); };
let wearN=0; P.wear=async k=>{ const me=++wearN; soon.length=0; if(k===KIND){ A.swap=0; post('worn:'+k); return true; } if(!stock.has(k)) A.swap=now+.22; if(A.mode!=='off') run();
  try{ const s=await stock.get(k); if(me!==wearN) return false; const Q=ANIMALS[k]; dress(Q); const c=new Cat(Q);
    const busy=!['off','arrow','bye'].includes(A.mode); if(busy){ home(); set('free'); } Object.assign(A,{swap:0,stars:false,whirl:null,tum:0,roll:0,acc:0,glad:0,rec:0,br:0,land:0,nap:false,slept:false,idle:0,dice:null,act:null}); c.psi=cat.psi; PET=Q; KIND=k; FOOT=footOf(k); st=s; cat=c; resize(S); if(busy){ A.pop=true; A.size=Math.min(A.size,.5); A.sizeV=4; A.hello=.9; run(); }
    stock.trim(); post('worn:'+k); return true; } catch(e){ if(me===wearN) A.swap=0; post('unworn:'+k); return false; } };
function tools(dt){
  A.sp=(A.sp||0)+((A.spot&&A.want?1:0)-(A.sp||0))*ease(dt,14); const sp=A.sp<.004?0:A.sp;
  if(sp||A.sp0){ A.sp0=sp; const W=innerWidth,H=innerHeight,x=Math.round(M.x-220),y=Math.round(M.y-220), b=[[0,0,W,Math.max(0,y)],[0,y+440,W,Math.max(0,H-y-440)],[0,Math.max(0,y),Math.max(0,x),0],[x+440,Math.max(0,y),Math.max(0,W-x-440),0]], h=Math.min(H,y+440)-Math.max(0,y); b[2][3]=b[3][3]=h;
    b.forEach(([l,t,w,h],i)=>{ const s=$('#s'+(i+1)).style; s.opacity=sp; s.transform=`translate3d(${l}px,${t}px,0)`; s.width=w+'px'; s.height=h+'px'; }); const s=$('#hole').style; s.opacity=sp; s.transform=`translate3d(${x}px,${y}px,0)`; }
  const R=$('#rule').style, T=$('#wh'); if(A.rect&&A.ruler){ if(ptr.down){ A.rect[2]=M.x; A.rect[3]=M.y; } const [a,b,c=a,d=b]=A.rect, x=Math.round(Math.min(a,c)),y=Math.round(Math.min(b,d)),w=Math.round(Math.abs(c-a)),h=Math.round(Math.abs(d-b)), on=w+h>3?1:0; R.opacity=on; R.transform=`translate(${x}px,${y}px)`; R.width=w+'px'; R.height=h+'px';
    const t=w+' × '+h; if(T.textContent!==t) T.textContent=t; T.style.opacity=on; const tw=T.offsetWidth; T.style.transform=`translate3d(${clamp(x+w/2-tw/2,6,innerWidth-tw-6)}px,${y+h+36<innerHeight?y+h+10:y-36}px,0)`; } else { R.opacity=0; T.style.opacity=0; }
  const c=$('#chip'), live=A.chip>now; if(live||A.chipOn){ A.chipOn=live; c.style.opacity=live?1:0; c.style.transform=`translate3d(${Math.min(M.x+16,innerWidth-110)}px,${Math.min(M.y+16,innerHeight-34)}px,0)`; }
}
const fk=()=>clamp(S/84,.55,HERO?2:1.2);
function feedback(dt){
  A.press+=((ptr.down?1:0)-A.press)*ease(dt,40); const show=!clearDot()&&A.want&&A.size>.4&&!(A.slept&&A.mode==='free')&&A.mode!=='off'?1:0; A.dot+=(show-A.dot)*ease(dt,show?22:clearDot()?70:10);
  // 准点：平时一个蓝点；停在能点的东西上套一圈；停在文字上变成一根竖线。它永远在最上面，猫在干什么都知道会点到哪
  A.bar+=((A.kind==='text'?1:0)-A.bar)*ease(dt,26); A.hot+=((A.kind==='link'&&show?1:0)-A.hot)*ease(dt,22);
  const d=$('#dot').style, m=clamp(S/84,.75,1.1), w=(12-7*A.bar)*m, h=(12+8*A.bar)*m; d.width=w+'px'; d.height=h+'px'; d.margin=`${-h/2}px 0 0 ${-w/2}px`; d.borderWidth=(2-.8*A.bar)+'px'; d.opacity=A.hw?0:A.dot; d.transform=`translate3d(${(A.mx??ptr.x)+ox()}px,${(A.my??ptr.y)+oy()}px,0) scale(${(1+.5*A.hot)*(1-.25*A.press)})`;
  const o=$('#hot').style; o.opacity=0; o.transform=`translate3d(${(A.mx??ptr.x)+ox()}px,${(A.my??ptr.y)+oy()}px,0) scale(${(.5+.5*A.hot-.16*A.press)*clamp(S/84,.75,1.1)})`;
  for(const f of fx){ f.t+=dt; const put=(s,a)=>{ f.e.style.transform=`translate3d(${f.x}px,${f.y}px,0) scale(${s*fk()})`; f.e.style.opacity=a; };
    if(f.k==='spl'){ const u=Math.min(1,f.t/.26),e=1-(1-u)**3; put(.46+.29*e,1-u**3); f.end=u>=1; }
    else if(f.k==='paw'){ const u=f.t/.6,p=Math.min(1,f.t*14); f.e.style.transform=`translate3d(${f.x}px,${f.y}px,0) rotate(${f.a}deg) scale(${(.95-.3*p)*(1-.1*u)*fk()})`; f.e.style.opacity=Math.max(0,Math.min(1,(1-u)*2.4)); f.end=u>=1; }
    else { const u=Math.min(1,f.t/.42),e=1-(1-u)**3; put(.25+(f.k==='wave2'?.62:.5)*e,.75*(1-u)**1.3); f.end=u>=1; } }
  for(let i=fx.length-1;i>=0;i--) if(fx[i].end){ fx[i].e.remove(); fx.splice(i,1); }
  if(ROLE!=='fx'){ const q=A.ruler&&ptr.down?.3:1; if(q!==A.q){ A.q=q; $('#c').style.opacity=q; } }
  const ty=A.typing&&!A.call; if(ty!==A.tc){ A.tc=ty; $('#all').classList.toggle('typing',ty); } if(ROLE!=='cat') tools(dt); }
// 趴下：先矮下去，再一点点蜷起来
const lie=()=>{ const s=x=>{x=clamp(x,0,1);return x*x*(3-2*x);}, k=s((A.idle-LIE)/.75); return mixPose({...POSE.sit(),open:0},POSE.sleep(),k); };
function step(dt){ now+=dt; A.t+=dt; let pose=POSE.stand(),o={}; const v=cat.spd, moving=v>(A.mv?.14:.3); A.mv=moving; // 进和出用两个数，免得在边上来回跳
  A.ms=(A.ms||0)+(Math.hypot(M.x-(A.lx??M.x),M.y-(A.ly??M.y))/dt-(A.ms||0))*ease(dt,45); A.stillT=Math.abs(M.x-(A.lx??M.x))+Math.abs(M.y-(A.ly??M.y))>.5?0:(A.stillT||0)+dt; shake(); const can=!A.call&&!ptr.down&&!A.ruler&&['free','chase','load','vol'].includes(A.mode); if(!can) A.dz=0; else if(whips.length>=5&&!A.dz) A.dz=now+.28;
  if(can&&A.dz&&now>=A.dz){ set('dizzy'); whips.length=0; A.dz=0; A.psi0=cat.psi; leave(); say('dizzy'); }
  else if(A.wind){ if(!A.pin||!can) home(); else if(now>=A.wind) leap(); }
  else if(A.pin&&!A.dz&&!A.loose){ const far=gapM()>2.7*S; if(!far){ if(A.stillT>.33||now-A.hold>.65) home(); } else if(gone()||now-A.hold>.2){ A.fast0||=now; if(A.ms<1300||now-A.fast0>.14) wind(); } else A.fast0=0; }
  if(A.lp&&(gapM()<LEASH*S+16||now-A.lp>.45||A.mode!=='free')){ if(A.mode==='free'){ cat.kick(-3.4); say('pat'); A.land=.24; } A.lp=0; A.top=0; }
  // 在它身上来回轻轻蹭，就是在摸它：猫待着不动，头跟着手歪
  else if(A.mode==='free'&&pets.length>=4&&!whips.length&&!ptr.down&&!A.typing&&!A.kind&&Math.hypot(A.mx-ptr.x,A.my-ptr.y)<110){ set('pet'); wake(); A.pin=null; A.petX=ptr.x; leave(); say('purr',1); }
  if(A.mode!=='pet'&&A.purring) say('purr',0); A.purring=A.mode==='pet';
  const rolling=A.mode==='ball'&&A.roll>.05; if(rolling!==!!A.rolling){ A.rolling=rolling; say('roll',rolling?1:0); }
  const stir=Math.abs(M.x-(A.lx??M.x))+Math.abs(M.y-(A.ly??M.y))>.5; A.lx=M.x; A.ly=M.y; A.idle=stir||ptr.down||(A.catch&&moving)?0:A.idle+dt; if(HERO&&!A.nap&&A.idle>5.8){ A.idle=1.7; A.dice=A.act=null; } if(stir){ if(A.slept) cat.kick(-5); A.slept=false; }
  // 停着的时候尾巴慢慢扫一下、耳朵抖一下，不是一张图
  if(now>(A.fkT??1)){ A.fkT=now+2.6+Math.random()*2.4; A.fk0=now; A.fkS=Math.random()<.5?-1:1; } { const u=clamp((now-(A.fk0??-9))/1.5,0,1), e=Math.sin(u*Math.PI); cat.fk=A.fkS*Math.sin(u*Math.PI*2)*e*1.5||0; } if(now>(A.earT??2)){ A.earT=now+1.6+Math.random()*3; A.ear0=now; } o.twitch=A.mode==='free'&&now-(A.ear0??-9)<.16;
  if(A.mode==='arrow'&&A.t>.30){ set('free'); A.pop=true; A.hello=1.15; }
  if(A.mode==='bye'){ A.pop=false; A.size+=(0-A.size)*ease(dt,18); if(A.size<.03){ A.size=0; set('off'); A.dot=A.hot=0; $('#dot').style.opacity=$('#hot').style.opacity=0; for(const f of fx) f.e.remove(); fx.length=0; st.clear(); AIR.setAttribute('class',''); airOn=''; A.ld=0; RING.g.style.display='none'; for(const n of ['purr','roll','snore']) post('l:'+n+':0'); A.loose=false; $('#arrow').style.opacity=0; A.sp=0; A.sp0=0; A.chip=0; A.rect=null; for(const e of document.querySelectorAll('.spot,.tag,#rule')) e.style.opacity=0; if(A.call){ resize(A.base); A.call=0; A.goal=1; } A.gone=true; post('gone'); return; } }
  if(A.call){ if(now<A.call){ A.idle=0; A.vol=1; A.volT=now; if(['free','chase','load'].includes(A.mode)) set('vol'); } else { A.goal=.5; if(A.size<.53){ resize(A.base); A.size=1; A.sizeV=0; A.goal=1; A.call=0; } } }
  { // 加载：电脑忙、正在开软件、要换的那只还没备好，就坐好转圈等着；一动就跟上
    const wait=A.busy||(A.swap&&now>A.swap); if(wait&&A.want&&A.mode==='free'&&!moving&&!A.pin&&!A.wind&&!A.lp&&!ptr.down&&!A.typing&&!A.call&&(A.stillT>.9||A.swap)){ if(A.slept) cat.kick(-4); set('load'); A.slept=false; }
    if(A.mode==='load'&&(moving||ptr.down||!(wait||A.demo>now)&&A.t>1.1)){ set('free'); A.idle=0; A.demo=0; } if(A.mode==='load') A.idle=Math.min(A.idle,1); A.ld=clamp((A.ld||0)+dt*(A.mode==='load'&&A.t>.18?6:-9),0,1); }
  if(A.mode==='chase'&&(moving||A.t>2.6)){ A.chased=now; set('free'); }
  A.hello=Math.max(0,(A.hello||0)-dt);
  if(A.mode==='free'){
    // 跑得越快身子压得越低、尾巴越往后拉平；急停先蹬住半秒，再松下来
    A.top=Math.max(moving?v:0,(A.top||0)*Math.exp(-dt*7)); if(v>6) A.br=0; else if(v<4&&A.top>11&&!A.catch){ A.br=.27; A.top=0; }
    if(moving){ const f=clamp((v-16)/22,0,1); pose=mixPose(POSE.walk(),POSE.run(),clamp((cat.gv-2.6)/2.2,0,1)); pose.hy-=.05*f; pose.ear-=.4*f; pose.tp-=.45*f; pose.hdp-=.08*f; A.ps=null; A.dice=A.act=null; if(A.catch&&A.loose===false){ for(const s of A.st||[]) if(now-(A.patT||0)>.055){ A.patT=now; say('pat'); } } }
    else if(A.catch&&Math.hypot((A.mx??ptr.x)-ptr.x,(A.my??ptr.y)-ptr.y)<LEASH*S+6){ A.catch=false; A.glad=.75; A.br=0; A.top=0; say('mrrp'); }


    else if(A.idle>LIE){ pose=lie(); if(A.idle>LIE+.9) A.slept=true; }
    else if(A.kind==='link'&&A.idle>.22&&A.idle<6){ pose=POSE.tapUp(); }
    else if(A.idle>1.6){ pose=POSE.sit(); if(A.idle>LIE-.6) pose.open=0;
      // 电脑正忙，或者闲着闲着来了兴致：追两圈尾巴
      if(A.idle>2.4&&A.dice==null) A.dice=Math.random();
      // 洗脸、东张西望、伸懒腰，抽一个；抽到的和上回一样就换下一个
      if(A.act==null&&A.idle>2.4){ A.act=Math.floor(A.dice*4)%4; if(A.act===A.act0) A.act=(A.act+1)%4; A.act0=A.act; } const u=A.idle-2.6, sm=(a,b)=>{ const x=clamp((u-a)/(b-a),0,1); return x*x*(3-2*x); };
      if(u>0&&A.idle<LIE-.6&&!A.busy){ if(A.act===1&&u<2.5) pose=mixPose(POSE.sit(),POSE.groom(u),Math.min(sm(0,.25),1-sm(2.2,2.5))); else if(A.act===2){ const l=.60*(sm(.1,.3)-2*sm(1.0,1.2)+sm(1.9,2.1)); pose={...pose,hdy:l,hdr:-.12*l,ear:.2,pup:.95}; } else if(A.act===3&&u<1.9){ pose=mixPose(POSE.sit(),POSE.stretch(),Math.min(sm(0,.35),1-sm(1.4,1.85))); o.snap=11; } }
      if(A.act===0&&A.idle>2.6&&A.idle<3.2&&!A.busy&&now-(A.chased??-99)>40){ set('chase'); A.spin=cat.psi; } }
    // 蓄力、腾空、落地
    if(A.wind){ pose=POSE.crouch(); o.snap=30; } else if(A.lp){ pose=mixPose(POSE.leap(),POSE.reach(),clamp((now-A.lp-.09)/.07,0,1)); o.snap=48; o.fast=60; A.br=0; } else if(A.land>0){ A.land-=dt; pose=mixPose(pose,POSE.brace(),clamp(A.land*8,0,1)); o.snap=26; }
    if(A.br>0){ A.br-=dt; pose=mixPose(pose,POSE.brace(),clamp(A.br*7,0,1)); o.snap=20; }
    if(A.glad>0){ A.glad-=dt; if(!moving){ pose={...POSE.stand(),hdp:.34,happy:1,hy:.03*Math.sin((.75-A.glad)*16),ear:.3,tp:1.5,tc:.16}; } }
    if(A.hello>0&&!moving){ pose={...pose,hdp:.30,pup:.95,ear:.2}; } }
  if(A.mode==='tap'){ if(ptr.down&&Math.hypot((A.mx??ptr.x)-A.x0,(A.my??ptr.y)-A.y0)>6) set('push'); const d=[1,-1,0][A.btn||0], hit=d?.175:.210; o.fast=80; o.snap=38; if(!face()){ o.psi=near(-.8,cat.psi); o.turn=24; } // 按下那一刻就开始：举起、砸下，一气呵成，不等松手
    if(A.t<hit-.052) pose=POSE.raise(d); else { pose=POSE.slam(d); if(!A.hitDone&&A.t>=hit){ A.hitDone=true; strike(); cat.kick(-2.8); } if(A.t>hit+(d?.055:.075)){ set('free'); A.rec=.28; } } }
  if(A.rec>0){ A.rec-=dt; if(A.mode==='free'){ o.snap??=24; o.fast??=44; } }
  else if(A.mode==='free'&&ptr.down&&Math.hypot(M.x-A.x0,M.y-A.y0)>6) set('push');
  if(A.mode==='pet'){ const dx=A.mx-A.petX; A.pa=(A.pa||0)+(clamp(dx/55,-1,1)-(A.pa||0))*ease(dt,12); pose=POSE.pet(A.pa,A.t); A.spin=(A.t<dt*1.5?cat.psi:A.spin)+dt*3.3*clamp(A.t*2.5,0,1); o.psi=A.spin; o.turn=16; H.th=cat.psi; H.om=0; H.s=0; /* 被轻晃时跟着手慢慢转圈 */ o.snap=18; if(!pets.length||now-pets.at(-1)>.55||Math.hypot(dx,A.my-ptr.y)>130) home(); }
  if(A.mode==='push') pose=POSE.push();
  if(A.mode==='load'){ pose=POSE.load(A.t); o.psi=near(-.62,cat.psi); o.turn=12; o.snap=13; }
  if(A.mode==='vol'){ pose=POSE.meow(A.vol); if(v<.12) pose.mouth*=.62+.38*Math.abs(Math.sin(A.t*5)); if(now-A.volT>.75) set('free'); }
  if(A.mode==='ball'){ pose=POSE.ball(A.tum); o.psi=near(-1.15,cat.psi); o.turn=14; const r=Math.min(A.roll,(9+A.roll*3)*dt,16*dt); A.roll-=r; A.tum+=r; A.roll=Math.min(A.roll,5);
    if(now-A.wheelT>.13&&A.roll<.4){ const T=2*Math.PI,to=Math.ceil((A.tum-.25)/T)*T,d=to-A.tum; A.tum+=Math.min(Math.max(0,d),dt*Math.max(2.4,Math.min(12,d*7))); if(d<.35){ cat.p.tum=A.tum-to; cat.v.tum=1.5; A.tum=0; A.roll=0; A.acc=0; pose=POSE.stand(); set('free'); cat.kick(3); } } }
  else if(now-(A.wheelT??-9)>.3){ A.acc=0; A.roll=0; }
  if(HERO){ const w=A.mode==='chase'?S*.62:0; if(w!==A.side){ const c=$('#c').style; c.transition='translate .35s'; c.translate=w+'px'; A.side=w; } }
  if(A.mode==='chase'){ pose=POSE.chase(); A.spin-=dt*(7.5+1.2*Math.sin(A.t*2.3)); o.psi=A.spin; o.turn=24; }
  // 甩晕的一整段，时间照对标：转两圈半（越转越慢，第二圈眼睛才花）→ 往前一栽、往后一仰 → 倒下，星星这时才出来 → 四脚朝天 0.9 秒 → 翻起来甩甩头 → 去追
  if(A.mode==='dizzy'){ const t=A.t, q=(a,b)=>{ const x=clamp((t-a)/(b-a),0,1); return x*x*(3-2*x); }; A.stars=t>1.56&&t<2.82; const D=t>.40?1:0;
    if(t<1.02){ if(A.whirl==null||t<=dt*1.5){ let g=-.95; while(g-A.psi0<4.3*Math.PI) g+=2*Math.PI; A.whirl=g-A.psi0; } const u=clamp(t/1.0,0,1), k=1-Math.pow(1-u,1.6); o.lock=A.psi0+A.whirl*k; o.max=32; const w=1-u; pose={...POSE.stand(),dizzy:D,hy:-.05*w,hroll:-.16*w,hdr:-.22*w,hdy:.35*w,tp:.35+.4*u,tyc:-.5*w,ear:-.35}; o.snap=20; }
    else if(t<1.52){ const f=q(1.0,1.12)*(1-q(1.27,1.40)), b=q(1.36,1.52); pose={...POSE.stand(),dizzy:1,hp:-.26*f+.20*b,hy:-.07*f-.06*b,hz:.05*f-.06*b,np:.34*f-.12*b,hdp:.50*f-.34*b,hdr:.22*f-.42*b,hroll:.06*f+.26*b,tp:.75+.25*b,tc:.06+.10*b,ear:-.5}; o.psi=near(-.95,cat.psi); o.turn=10; o.snap=22; }
    else if(t<1.72){ const a=q(1.48,1.68); pose=POSE.roll(.2+(Math.PI-.2)*a); o.psi=near(-1.05,cat.psi); o.turn=8; o.snap=32; }
    else if(t<2.68){ pose=POSE.back(t); o.psi=near(-1.05,cat.psi); o.turn=5; o.snap=18; }
    else if(t<2.90){ pose=POSE.roll(Math.PI*(1-q(2.68,2.88))); o.psi=near(-.9,cat.psi); o.turn=6; o.snap=26; }
    else if(t<3.28){ pose={...POSE.stand(),hy:-.04,dizzy:0,open:t<3.12?.12:1,hdr:.5*Math.sin((t-2.90)*26)*clamp((3.14-t)*5,0,1)}; o.psi=near(-.9,cat.psi); o.turn=6; o.snap=14; }
    else { A.whirl=null; wake(); home(); } }
  // 转身：身子压低，头先过去，尾巴自己会落在后面
  if(['free','push'].includes(A.mode)){ const k=clamp(cat.om/11,-1,1),a=Math.abs(k); if(a>.12){ const q=n=>pose[n]??BASE[n]; pose={...pose,hy:q('hy')-.03*a,hdy:q('hdy')+.34*k,hroll:q('hroll')-.10*k,ear:q('ear')-.25*a}; } }
  // 背对镜头时尾巴往身子偏的那一侧让开，不贴背、不指着镜头缩成一团（和片子里一样）
  { const sl=clamp((4.2-v)/1.6,0,1), c=-Math.cos(cat.psi)*2.6-.45, d=((cat.psi%(2*Math.PI))+2*Math.PI)%(2*Math.PI)-Math.PI; A.bk=Math.max(0,-Math.cos(cat.psi)); if(!A.ts||d*A.ts<-.45) A.ts=d<0?-1:1; const low=['free','tap'].includes(A.mode), want=low?clamp(c,0,1)*sl:0; A.tw=(A.tw||0)+(want-(A.tw||0))*ease(dt,want>(A.tw||0)?16:4.5);
    if(low&&A.tw>.01){ const q=k=>pose[k]??BASE[k],w=A.tw; pose={...pose,tp:q('tp')+(-.10-q('tp'))*w,tc:q('tc')+(.05-q('tc'))*w,ty:q('ty')+(A.ts*Math.max(0,.85-A.ts*d)-q('ty'))*w}; }
    A.cone=(A.cone||0)+((['free','tap','push'].includes(A.mode)?.98*clamp(c,0,1):0)-(A.cone||0))*ease(dt,12); o.cone=A.cone; o.cam=[SE,CE]; o.side=A.ts; }
  { const f=Math.max(0,Math.cos(cat.psi))*(['free','tap'].includes(A.mode)?1:0); if(f>.02&&!(A.glad>0)){ const u=pose.hLw?0:f; pose={...pose,tp:(pose.tp??BASE.tp)-.42*f*(u?1:0),ty:(pose.ty??0)-.62*u,tc:(pose.tc??BASE.tc)+.085*u,tyc:(pose.tyc??0)+.07*u}; } } // 脸朝我们时尾巴往后放一点，别在头顶上戳出一根
  // 眼睛先到：跑的时候、被晃的时候，头先朝鼠标那边扭
  { const go=['free','push'].includes(A.mode)&&(moving||A.pin?.in)&&!A.loose, dx=M.x-ptr.x, dy=(M.y-ptr.y)/SE, g=go&&Math.hypot(dx,dy)>12?clamp(wrap(Math.atan2(dx,dy)-cat.psi)*(A.pin?.in?.7:.42),-.62,.62):0; A.hl=(A.hl||0)+(g-(A.hl||0))*ease(dt,16); if(Math.abs(A.hl)>.01) pose={...pose,hdy:(pose.hdy??0)+A.hl}; }
  if(HERO){ const e=A.eye&&A.mode==='free'&&!moving&&!A.nap?A.eye:[0,0]; A.e0=(A.e0||0)+(e[0]-(A.e0||0))*ease(dt,9); A.e1=(A.e1||0)+(e[1]-(A.e1||0))*ease(dt,9); if(Math.abs(A.e0)+Math.abs(A.e1)>.01) pose={...pose,hdy:(pose.hdy??0)+A.e0,hdp:(pose.hdp??0)+A.e1}; }
  if(!ROLE) follow(dt);
  // 身子朝着鼠标：鼠标越过身子才转，转得快但有个过程。横着跑时留一点脸给人看，不完全侧过去
  { const on=!['dizzy','pet','ball','chase','load','tap'].includes(A.mode); if(on){ const d=wrap(B.th-H.th),top=(v>1?30:9)*dt; H.th+=clamp(d*(1-Math.exp(-dt*60)),-top,top); }
    if(o.psi==null&&o.lock==null){ o.lock=H.th-.30*Math.sin(H.th); o.max=24; } o.vel=H.x==null?[0,0]:[(ptr.x-H.x)/dt/S,(ptr.y-H.y)/dt/(S*SE)]; H.x=ptr.x; H.y=ptr.y; }
  cat.target(pose); if(A.mode==='ball'){ cat.p.tum=A.tum; cat.v.tum=0; } cat.update(dt,HX()/S,HY()/(S*SE),o); A.st=cat.steps.splice(0);
  if(A.pop){ const n=((A.goal||1)-A.size)*340-A.sizeV*17; A.sizeV+=n*dt; A.size+=A.sizeV*dt; } }
function draw(){ st.clear(); const a=$('#arrow').style, near0=A.mode==='arrow'||A.mode==='bye'||(A.pop&&A.size<.3); a.opacity=near0&&A.size<.3&&!A.hw?1:0; if(near0) a.transform=`translate3d(${M.x-3.7+ox()}px,${M.y-2.8+oy()}px,0) scale(${1-Math.min(.3,Math.max(0,A.size))*2})`; if(A.size<.02) return;
  const w=cat.wpt([.08,.40,-.30]), R=x=>Math.round(x*2)/2, X=R(w[0]*S-ptr.x-BOX/2)+ptr.x, Y=R(-(w[1]*CE-w[2]*SE)*S-ptr.y-BOX/2)+ptr.y, v=cat.view({ox:X+BOX/2,oy:-(Y+BOX/2),shade:false}); if(HERO&&A.rim!=null) v.rim=A.rim; v.bk=clamp(-Math.cos(cat.psi)*2.5,0,1)*(cat.p.au>.3||A.mode==='dizzy'?0:1);
  let B=cat.boneM; const sc=A.size; if(Math.abs(sc-1)>.015){ const h=[HX()/S,0,HY()/(S*SE)], M=new T.Matrix4().makeTranslation(...h).multiply(new T.Matrix4().makeScale(sc,sc,sc)).multiply(new T.Matrix4().makeTranslation(-h[0],0,-h[2])); B=B.map(b=>M.clone().multiply(b)); }
  st.draw(B,BOX/2,BOX/2,S,v); $('#c').style.transform=`translate3d(${X+ox()}px,${Y+oy()}px,0)`; air(); }
// 头顶上飘的：晕了转星星，摸它冒小心，睡着冒 Z（Z 用样式表自己动，睡着时不多费电）
const AIR=$('#air'), RING=new Ring($('#ring')); let airOn=''; AIR.innerHTML='<g class="st">'+'<path d="M0-9L2.6-3 9-2.4 4.2 1.9 5.6 8.4 0 5-5.6 8.4-4.2 1.9-9-2.4-2.6-3z"/>'.repeat(5)+'</g><g class="ht">'+'<path d="M0 7C-9 1-8-7-3.6-7-1.4-7 0-5 0-4 0-5 1.4-7 3.6-7 8-7 9 1 0 7z"/>'.repeat(3)+['','M-3-9Q-7 0-3 9M-8-7Q-11 0-8 7'].slice(1).map(d=>`<path class="sh" d="${d}"/><path class="sh" d="${d}"/>`).join('')+'</g><g class="zz">'+'<g><path d="M-5-6H5L-5 6H5"/></g>'.repeat(3)+'</g>';
const STAR=[...AIR.querySelectorAll('.st path')], HEART=[...AIR.querySelectorAll('.ht path:not(.sh)')], WAG=[...AIR.querySelectorAll('.sh')];
function air(){ { const k=A.ld||0, g=RING.g.style; if(k>.01){ if(g.display!=='block') g.display='block'; RING.draw(st,cat.boneM[5],S,ox(),oy(),A.t,k*k*(3-2*k),KIND||"cow"); } else if(g.display!=='none') g.display='none'; }
   const on=A.mode==='dizzy'&&A.stars?'st':A.mode==='pet'?'ht':A.slept&&A.idle>LIE+1.1?'zz':''; if(on!==airOn){ airOn=on; AIR.setAttribute('class',on); if(on==='zz') say('snore'); else if(A.snoring) say('snore',0); A.snoring=on==='zz'; } if(!on) return;
  const h=cat.wpt([cat.pt.head[0],cat.pt.head[1]+.30,cat.pt.head[2]]), k=S/56, x=h[0]*S+ox(), y=-(h[1]*CE-h[2]*SE)*S+oy(); AIR.style.transform=`translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0)`;
  if(on==='st'){ const f=clamp((A.t-1.56)*6,0,1)*clamp((2.82-A.t)*8,0,1), Y=y-(-(Math.max(h[1],1.42)*CE-h[2]*SE)*S+oy()); STAR.forEach((e,i)=>{ const a=A.t*4.4+i*1.2566,z=Math.sin(a); e.setAttribute('transform',`translate(${((6+Math.cos(a)*22)*k).toFixed(1)} ${(-Y-9*k+z*8*k).toFixed(1)}) scale(${((.44+.10*z)*k*(.4+.6*f)).toFixed(3)}) rotate(${(Math.sin(A.t*3+i)*14).toFixed(0)})`); e.style.opacity=f; }); }
  // 小心从头顶两侧冒出来往上飘，不挡脸；身子两边各一道晃动的弧线
  if(on==='ht'){ HEART.forEach((e,i)=>{ const u=(A.t*.75+i/3)%1, live=A.t*.75+i/3>=1||i===2?1:0, sd=i%2?-1:1; e.setAttribute('transform',`translate(${(sd*(14+i*4)*k+Math.sin(u*5+i)*2*k).toFixed(1)} ${(-4*k-u*16*k).toFixed(1)}) scale(${(Math.min(1,u*5)*(.58+.08*i)*k*live).toFixed(3)})`); e.style.opacity=clamp((1-u)*2.2,0,1); });
    const c=cat.wpt([0,.45,0]), cx=c[0]*S+ox()-x, cy=-(c[1]*CE-c[2]*SE)*S+oy()-y, w=Math.sin(A.t*22)*1.6*k; WAG.forEach((e,i)=>{ const sd=i?-1:1; e.setAttribute('transform',`translate(${(cx-sd*(33*k)+w).toFixed(1)} ${cy.toFixed(1)}) scale(${(sd*k*.95).toFixed(3)} ${(k*.95).toFixed(3)})`); e.style.opacity=Math.min(1,A.t*4)*.75; }); } }
let beat=0;
let raf=0,nap=0; const run=()=>{ clearTimeout(nap); nap=0; if(!raf) raf=requestAnimationFrame(frame); };
// 有动静就马上醒，不等这一觉睡完
for(const k of ['at','jump','down','up','wheel','vol','hover','typing','busy','size','off','spot','ruler','chip','say','call','quiet']){ const f=P[k]; P[k]=(...a)=>{ f(...a); if(A.mode!=='off') run(); }; }
function fxFrame(t){ if(last==null) last=t; const dt=clamp((t-last)/1000,.001,.05); last=t; now+=dt; feedback(dt); if(A.want&&(fx.length||A.spot||A.sp0||A.ruler||A.chip>now-.3||A.chipOn)) run(); else last=null; }
function frame(t){ raf=0; if(ROLE==='fx') return fxFrame(t); if(A.mode==='off'){ last=null; return; } if(last==null){ last=t; run(); return; } let dt=(t-last)/1000;
  // 坐着不动降到一半，睡着了再降一半：省电
  const calm=A.mode==='free'&&!fx.length&&!A.call&&!(A.chip>now-.3)&&!ptr.down&&Math.abs((A.sp||0)-(A.spot?1:0))<.01&&A.size>.98&&cat.spd<.02&&A.dot===A.dot; const still=HERO&&A.idle>.9&&A.act==null&&Math.abs((A.eye?.[0]||0)-(A.e0||0))+Math.abs((A.eye?.[1]||0)-(A.e1||0))<.02; const every=calm&&A.idle>LIE+3.5?4:calm&&(still||A.idle>LIE+1)?2:1; last=t; if(every>1&&!A.full) nap=setTimeout(run,every===4?75:20); else run();
  if(every===1) dts.push(dt*1000); if(dts.length>3600) dts.shift(); const c0=performance.now(); aim(); dt=clamp(dt,.001,.25); const n=Math.ceil(dt/.034); for(let i=0;i<Math.min(n,4);i++) step(Math.min(.034,dt/n)); if(A.mode!=='off'){ feedback(dt); draw(); jitter(); } if(A.sent){ lag.push(Date.now()-A.sent); A.sent=0; } cost+=performance.now()-c0; if(t-beat>400){ beat=t; post('beat'); } }
// 第一次画会卡一两秒（显卡要先编译画法），所以藏箭头之前先在画面外画两遍热身
{ if(ROLE!=='fx'){ const s=A.size; A.size=1; for(let i=0;i<2;i++){ cat.target(POSE.stand()); cat.update(.016,0,0,{}); draw(); } const g=st.r.getContext(); g.readPixels(0,0,1,1,g.RGBA,g.UNSIGNED_BYTE,new Uint8Array(4)); st.clear(); A.size=s; cat.first=true; $('#arrow').style.opacity=0; } }
if(ROLE==='fx'){ $('#c').remove(); $('#dot').style.display=$('#hot').style.display=$('#arrow').style.display=$('#air').style.display='none';
  // 这张网页不跑猫，只记住按下和松开
  P.chip=hex=>{ $('#chip').innerHTML='<i></i>'; $('#chip i').style.background=hex; $('#chip').append(hex); A.chip=now+2.4; run(); }; P.say=(t,s=3)=>{ $('#chip').textContent=t; A.chip=now+s; run(); };
  P.on=()=>{ A.want=true; A.mode='fx'; A.sp=0; }; P.off=()=>{ A.want=false; A.spot=false; A.rect=null; A.chip=0; for(const f of fx) f.e.remove(); fx.length=0; A.sp=A.sp0=0; for(const e of document.querySelectorAll('.spot,.tag,#rule')) e.style.opacity=0; };
  P.at=(x,y)=>{ hist.length=0; ptr.x=x; ptr.y=y; }; P.jump=P.at; P.call=P.size=P.vol=P.wheel=P.hw=P.hover=P.busy=P.typing=()=>{}; P.size=s=>{ S=s; };
  P.down=(x,y)=>{ if(!A.want) return; ptr.x=x; ptr.y=y; ptr.down=true; A.x0=x; A.y0=y; if(A.ruler) A.rect=[x,y]; run(); }; P.hit=(x,y,b,a,f)=>{ if(A.want){ splash(x,y,b,a,f); run(); } };
  P.up=(x,y)=>{ if(!ptr.down) return; if(A.ruler&&A.rect&&x>-90){ A.rect[2]=x; A.rect[3]=y; } ptr.down=false; run(); }; }
post(ROLE==='fx'?'ready-fx':'ready'); window.READY=1;
