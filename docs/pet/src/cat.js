// 猫的动作：一组姿势参数（每个都有弹簧，所以换动作自己会接上）+ 踩住不滑的步子 + 两段骨头的反解。
import * as T from '../vendor/three.module.min.js';
import {J,BONES,BI,V,TAIL_N} from './body.js';
import {SE} from './render.js';
const {add,sub,mul,dot,len,cross,norm,mix}=V, TAU=Math.PI*2, clamp=(x,a,b)=>x<a?a:x>b?b:x, ss=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);};
export const LEGS=['fL','fR','hL','hR'], PAW={fL:'paL',fR:'paR',hL:'hfL',hR:'hfR'};
const M3=()=>[1,0,0,0,1,0,0,0,1]; // 列向量存法：[x轴,y轴,z轴]
const mm=(a,b)=>{const r=[];for(let c=0;c<3;c++)for(let i=0;i<3;i++)r.push(a[i]*b[c*3]+a[i+3]*b[c*3+1]+a[i+6]*b[c*3+2]);return r;};
const mv=(a,v)=>[a[0]*v[0]+a[3]*v[1]+a[6]*v[2],a[1]*v[0]+a[4]*v[1]+a[7]*v[2],a[2]*v[0]+a[5]*v[1]+a[8]*v[2]];
const rx=t=>{const c=Math.cos(t),s=Math.sin(t);return[1,0,0,0,c,s,0,-s,c];}, ry=t=>{const c=Math.cos(t),s=Math.sin(t);return[c,0,-s,0,1,0,s,0,c];}, rz=t=>{const c=Math.cos(t),s=Math.sin(t);return[c,s,0,-s,c,0,0,0,1];};
const tr=a=>[a[0],a[3],a[6],a[1],a[4],a[7],a[2],a[5],a[8]];
const ortho=a=>{const z=norm([a[6],a[7],a[8]]);let x=[a[0],a[1],a[2]];x=norm(sub(x,mul(z,dot(x,z))));return[...x,...cross(z,x),...z];};
const blend3=(a,b,t)=>t<=0?a:t>=1?b:ortho(a.map((v,i)=>v+(b[i]-v)*t));
const aim=(d,hint)=>{const z=norm(d),x=norm(sub(hint,mul(z,dot(hint,z))));return[...x,...cross(z,x),...z];};
export const BASE={hy:0,hz:0,hx:0,hp:0,hyw:0,hroll:0,sp1:0,sp2:0,sp3:0,sy1:0,sy2:0,sy3:0,np:0,nyw:0,hdp:0,hdy:0,hdr:0,habs:1,tp:.92,tc:.062,ty:0,tyc:0,ear:0,open:1,mouth:0,puff:1,happy:0,dizzy:0,pup:.72,
  hotx:0,hoty:0,hotz:.44,tum:0,lift:0,cy:.42,cz:0,face:1,fat:1,au:0};
for(const l of LEGS){ const p=J[PAW[l]]; Object.assign(BASE,{[l+'w']:0,[l+'x']:p[0],[l+'y']:p[1],[l+'z']:p[2],[l+'p']:0}); }
// 换动物以后，四只脚站的位置重新取
export function rebase(){ for(const l of LEGS){ const p=J[PAW[l]]; Object.assign(BASE,{[l+'x']:p[0],[l+'y']:p[1],[l+'z']:p[2]}); } }
const KEYS=Object.keys(BASE), FAST={open:38,mouth:26,happy:60,dizzy:18,ear:22,pup:12}; 
for(const l of LEGS) for(const c of 'wxyzp') FAST[l+c]=26;
// ———— 碰撞 ————：躯干是一串圆球连成的胶囊，头是一个球；头、爪子、尾巴碰到就让开
const TR=[['hips',.250],['s1',.258],['s2',.255],['chest',.243]], HR=.325, HC=[0,.0,.035];
const capPush=(q,a,b,ra,rb,r)=>{ const d=sub(b,a),l=dot(d,d)||1e-6,h=clamp(dot(sub(q,a),d)/l,0,1),c=mix(a,b,h),n=sub(q,c),e=len(n),R=ra+(rb-ra)*h+r; return e<R?add(q,mul(e>1e-4?mul(n,1/e):[0,1,0],R-e)):q; };
const offTorso=(q,C,r,from=0)=>{ for(let k=0;k<2;k++) for(let i=from;i<3;i++) q=capPush(q,C[TR[i][0]],C[TR[i+1][0]],TR[i][1],TR[i+1][1],r); return q; };
const offBall=(q,c,R)=>{ const n=sub(q,c),e=len(n); return e<R?add(c,mul(e>1e-4?n:[0,1,0],R/(e>1e-4?e:1))):q; };
const lim=(a,b,m)=>{ if(!a) return b; const d=sub(b,a),l=len(d); return l<=m?b:add(a,mul(d,m/l)); };
export class Cat{
  constructor(A={}){ this.A=A; this.cs=A.cs||1; this.p={...BASE}; this.v=Object.fromEntries(KEYS.map(k=>[k,0])); this.h=[0,0]; this.vel=[0,0]; this.psi=.6; this.om=0; this.lag=0; this.ph=0; this.t=0; this.spd=0; this.want=null; this.gait=1; this.boneM=BONES.map(()=>new T.Matrix4()); this.pt={};
    this.feet=Object.fromEntries(LEGS.map(l=>[l,{pos:[0,0,0],from:[0,0,0],sw:0,s:0,dur:.2,air:false}])); this.first=true; this.om0=14; this.steps=[]; this.blinkT=2.2; this.blink=0; }
  target(t){ this.tg={...BASE,...t}; const A=this.A,f=this.fl||0; if(A.pose) A.pose(this.tg,t); if(A.fly&&f>.02){ // 飞着：腿收起来，身子放平
      const g=this.tg,F=A.fly; g.hp+=((F.hp??.05)-g.hp)*f; g.np+=((F.np??.1)-g.np)*f; g.hy+=(0-g.hy)*f; g.sp1*=1-f; g.sp2*=1-f; g.sp3*=1-f; if(F.tp!=null){ g.tp+=(F.tp-g.tp)*f; g.tc+=((F.tc??0)-g.tc)*f; } if(this.flOn) for(const l of LEGS){ const q=F[l[0]],m=l[1]==='L'?-1:1; Object.assign(g,{[l+'w']:1,[l+'x']:m*q[0],[l+'y']:q[1],[l+'z']:q[2],[l+'p']:q[3]}); } } }
  // hx,hz：热点在桌面上的位置（单位长度）；state：给 params 的函数
  origin(){ const p=this.p,c=Math.cos(this.psi),s=Math.sin(this.psi); return [this.h[0]-(p.hotx*c+p.hotz*s),0,this.h[1]-(-p.hotx*s+p.hotz*c)]; }
  toW(l){ const c=Math.cos(this.psi),s=Math.sin(this.psi),o=this.O; return [o[0]+l[0]*c+l[2]*s,l[1],o[2]-l[0]*s+l[2]*c]; }
  toL(w){ const c=Math.cos(this.psi),s=Math.sin(this.psi),o=this.O,x=w[0]-o[0],z=w[2]-o[2]; return [x*c-z*s,w[1],x*s+z*c]; }
  // 弹一下：n 是冲量，负的先压扁再弹起来。起步、站住、拍下去、被吵醒都用它
  kick(n){ this.qv=(this.qv||0)+n; }
  update(dt,hx,hz,opt={}){
    this.t+=dt; const nv=[(hx-this.h[0])/dt,(hz-this.h[1])/dt]; if(this.first){nv[0]=nv[1]=0; this.h0=[hx,hz];} if(opt.vel&&!this.first){ nv[0]=opt.vel[0]; nv[1]=opt.vel[1]; } this.h=[hx,hz]; const mvx=hx-this.h0[0], mvz=hz-this.h0[1]; this.h0=[hx,hz]; const a=1-Math.exp(-dt*32); this.vel[0]+=(nv[0]-this.vel[0])*a; this.vel[1]+=(nv[1]-this.vel[1])*a; const v=this.spd=Math.hypot(...this.vel);
    // 转身：身子像拖车一样被鼠标拉着走。手走多少它转多少，手停它就停，不自己接着飘
    // （软件里改的；片子里是朝速度方向慢慢追，原样没动）
    const ds=this.first?0:Math.hypot(mvx,mvz), near=(g)=>{ let d=g-this.psi; return d-Math.round(d/TAU)*TAU; }; this.dir??=[0,0]; const sm=1-Math.exp(-dt*30); this.dir[0]+=(this.vel[0]-this.dir[0])*sm; this.dir[1]+=(this.vel[1]-this.dir[1])*sm;
    // 掉头时从脸朝我们这边转；认准一边就转到底，不来回改主意
    const side=d=>{ if(Math.abs(d)>1.9){ if(!this.td0){ const c=this.psi-Math.round(this.psi/TAU)*TAU; this.td0=Math.abs(d)>2.5?(c>0?-1:1):Math.sign(d); } if(Math.sign(d)!==this.td0) d+=this.td0*TAU; } else this.td0=0; return d; };
    let om; if(opt.lock!=null){ const d=side(near(opt.lock)), w=clamp(d/dt,-opt.max,opt.max); this.al=0; this.om=w; } else if(opt.psi==null){ const d=ds>1e-4?side(near(Math.atan2(mvx,mvz))):0, turn=2*Math.sin(clamp(d,-Math.PI,Math.PI)/2)*ds/.70/dt; om=13.5*Math.tanh(turn/13.5); this.al=0; this.om+=(om-this.om)*(1-Math.exp(-dt*(Math.abs(om)<Math.abs(this.om)?36:19))); }
    else { const d=side(near(opt.psi)), kk=Math.min(opt.turn??11,opt.turn>20?24:15), acc=kk*kk*clamp(d,-1.5,1.5)-2*kk*this.om; this.al=(this.al||0)+(acc-(this.al||0))*(1-Math.exp(-dt*45)); this.om=clamp(this.om+this.al*dt,-14,14); }
    this.psi+=this.om*dt; this.lag+=(this.om-this.lag)*(1-Math.exp(-dt*24));
    // 倾身：转弯时整个身子往弯里倒，弹过头再回来；腰、头、尾巴跟着晚一点甩过去（lw）。都是带回弹的弹簧
    { const bt=-.36*Math.tanh(this.om*Math.min(v,13)/52), h=dt/3; this.ba??=0; this.bav??=0; this.lw??=0; this.lwv??=0; for(let i=0;i<3;i++){ this.bav+=(-230*(this.ba-bt)-13*this.bav)*h; this.ba+=this.bav*h; this.lwv+=(360*(this.lag-this.lw)-17*this.lwv)*h; this.lw+=this.lwv*h; } if(this.first) this.ba=this.bav=this.lw=this.lwv=0; this.ba=clamp(this.ba,-.45,.45); }
    // 会飞的：跑快了就起飞，慢下来就落地。起、落都要稳一小会儿，不来回跳
    if(this.A.fly){ const F=this.A.fly; this.flT=(this.flT??9)+dt; this.flV=(this.flV||0)+(v-(this.flV||0))*(1-Math.exp(-dt*(v>(this.flV||0)?26:7))); if(!this.flOn&&this.flV>(F.up??4.2)&&this.flT>.2){ this.flOn=true; this.flT=0; this.kick(2.2); } else if(this.flOn&&this.flV<(F.dn??1.6)&&this.flT>.35){ this.flOn=false; this.flT=0; this.landK=.13; } if(this.landK>0){ this.landK-=dt; if(this.landK<=0) this.kick(-3); }
      this.fl??=0; this.flv??=0; const h=dt/2; for(let i=0;i<2;i++){ this.flv+=((this.flOn?190:150)*((this.flOn?1:0)-this.fl)-(this.flOn?20:22)*this.flv)*h; this.fl=clamp(this.fl+this.flv*h,0,1.15); } if(this.first&&!this.flOn) this.fl=this.flv=0; this.wb=((this.wb||0)+dt*TAU*(F.hz??4)*(this.flT<.35&&this.flOn?1.5:1))%TAU; this.lf=this.fl*((F.high??.35)+(F.bob??.05)*Math.sin(this.wb-1.9)); }
    // 狗跑起来吐舌头，停下来再喘一会儿；摇尾巴也是停下来最起劲
    if(this.A.tongue||this.A.wag){ this.pant=v>2.6?Math.min(2.2,(this.pant||0)+dt*4):Math.max(0,(this.pant||0)-dt); const on=this.pant>.7&&this.A.tongue?1:0; this.tn??=0; this.tnv??=0; const h=dt/2; for(let i=0;i<2;i++){ this.tnv+=(240*(on-this.tn)-15*this.tnv)*h; this.tn+=this.tnv*h; } const w=this.A.wag?(v<.6?.45+.55*Math.min(1,this.pant):.35):0; this.wag=(this.wag||0)+(w*this.A.wag-(this.wag||0))*(1-Math.exp(-dt*7)); this.wt=((this.wt||0)+dt*(13+3*Math.min(1,this.pant)))%TAU; }
    this.gv=v; // 脚按真速度踩地；身子的起伏另用一个慢慢变的数，脚快头稳
    this.rb??=0; this.rb+=((this.g?.r||0)-this.rb)*(1-Math.exp(-dt*9));
    // 刹住：速度一掉，身子往前一冲、往下一沉，再弹回来
    { const fw=this.vel[0]*Math.sin(this.psi)+this.vel[1]*Math.cos(this.psi), sf=Math.min(1,14/(Math.abs(fw)||1))*fw, ac=clamp((sf-(this.fw0??sf))/dt,-90,90); this.fw0=sf; this.bk??=0; this.bv??=0; const h=dt/2; for(let i=0;i<2;i++){ this.bv+=(-ac*.95-1100*this.bk-44*this.bv)*h; this.bk+=this.bv*h; } this.bk=clamp(this.bk,-.09,.13); }
    const P=this.p,G=this.tg||BASE; for(const k of KEYS){ const w=opt.fast&&k[0]==='f'&&(k[1]==='L'||k[1]==='R')?opt.fast:FAST[k]||opt.snap||this.om0; const n=dt>.012?2:1,h=dt/n; for(let i=0;i<n;i++){ this.v[k]+=(w*w*(G[k]-P[k])-2*w*(opt.damp??.86)*this.v[k])*h; P[k]+=this.v[k]*h; } } if(this.first) Object.assign(P,G);
    { this.q??=0; this.qv??=0; this.cr=Math.max(0,(this.cr||0)-dt); const qt=(this.cr>0?-.10*clamp(v/4,.6,1):0)-.16*Math.abs(this.ba||0), h=dt/3; // cr：起步先压低 0.15 秒，再弹出去
      for(let i=0;i<3;i++){ this.qv+=(-330*(this.q-qt)-13*this.qv)*h; this.q+=this.qv*h; } if(this.first) this.q=this.qv=0; this.q=clamp(this.q,-.28,.14); }
    this.O=this.origin(); this.stepFeet(dt,v,opt); this.first=false;
    this.blinkT-=dt; if(this.blinkT<0){ this.blink=.16; this.blinkT=1.8+((this.t*7919)%1)*2.6; } this.blink=Math.max(0,this.blink-dt); this.solve(dt,opt); }
  // 跑是一伸一收：两条前腿一起伸出去、两条后腿一起蹬开，再四脚收到肚子底下腾空。步频照对标量的：慢跑每秒 3 步，快跑 5 步，冲刺 7 步
  gaitP(v){ const r=ss(2.8,5.6,v), travel=.42+.32*r, f0=Math.min(v*1.0,1.55+.215*v,7.2), duty=clamp(travel*f0/Math.max(v,.01),.13,.64); return {r,travel,f:f0/(1+.0*r),duty,off:{hL:.5,fL:.75+.25*r,hR:1-.44*r,fR:1.25-.19*r}}; }
  // 跑和走：四只脚在身子底下连续画圈，步频有上限；停下来才踩住地面。两种之间慢慢换，不跳
  stepFeet(dt,v0,opt){ const v=this.gv, g=this.g=this.gaitP(v), on=v0>.3; { this.rest0=(on?0:(this.rest0||0)+dt); if(on&&!this.on0&&(this.idle0||0)>.12) this.cr=.17; if(!on&&this.on0) this.kick(-clamp((this.top0||0)*.30,.8,4)); this.top0=on?Math.max(v0,(this.top0||0)*Math.exp(-dt*5)):0; this.on0=on; this.idle0=this.rest0; } this.amp=(this.amp||0)+((on?1:0)-(this.amp||0))*(1-Math.exp(-dt*(on?22:18))); const am=this.mv=this.amp<.004?0:this.amp;
    if(!am||this.first||opt.hold){ if(this.cyc) for(const l of LEGS){ const F=this.feet[l]; F.air=false; F.force=false; F.lift=0; } this.cyc=false; return this.stepOld(dt,opt.hold?v0:0,opt); }
    this.ph=(this.ph+g.f*dt)%1; const s=Math.sin(this.psi),c=Math.cos(this.psi), dl=Math.hypot(...this.dir)||1, ux=this.dir[0]/dl, uz=this.dir[1]/dl; this.ud??=[0,1]; const lx=ux*c-uz*s, lz=ux*s+uz*c, kd=1-Math.exp(-dt*24); this.ud[0]+=(lx-this.ud[0])*kd; this.ud[1]+=(lz-this.ud[1])*kd;
    const W=1-.20*am;
    // 踩地的脚钉在桌面上，等身子走过去；抬起来的脚在身子底下往前送，接着落到身子前面
    const sd=(1-g.duty)/g.f, mv0=clamp(v*sd,0,g.travel*1.1)*am;
    for(const l of LEGS){ const F=this.feet[l], n=J[PAW[l]], ph=((this.ph-g.off[l])%1+1)%1, st=ph<g.duty; const nx=n[0]*W, nz=n[2]+(l[0]==='f'?.10:-.10)*g.r*am; let cur=this.toL(F.pos); if(!this.cyc||this.p[l+'w']>.5){ F.st=true; F.k0=0; F.lock=[...F.pos]; F.li=F.lift||0; }
      const far=Math.hypot(cur[0]-nx,cur[2]-nz)>.46, rise=!st&&F.st;
      if(rise){ F.st=false; F.l0=[cur[0],cur[2]]; F.k0=clamp((ph-g.duty)/(1-g.duty),0,.6); if(F.k0<.35) F.k0=F.k0*.5; F.li=F.lift||0; }
      if(st&&!F.st){ F.st=true; const a=g.travel*am*.5, u=Math.min(ph/g.f*v,a*1.6); F.pos=this.toW([nx+this.ud[0]*(a*.6-u),0,nz+this.ud[1]*(a-u)]); F.pos[1]=0; F.lift=0; F.new=true; this.steps.push({t:this.t,l,v,x:F.pos[0],z:F.pos[2]}); } else F.new=false;
      if(F.st){ if(far&&!F.new){ const k=.46/Math.hypot(cur[0]-nx,cur[2]-nz); F.pos=this.toW([nx+(cur[0]-nx)*k,0,nz+(cur[2]-nz)*k]); F.pos[1]=0; } F.lift=(F.lift||0)*Math.exp(-dt*45); if(F.lift<.003) F.lift=0; F.sw=(F.sw||0)*Math.exp(-dt*40); }
      else { const q0=clamp(((ph-g.duty)/(1-g.duty)-F.k0)/(1-F.k0),0,1), wt=.34*g.r, q=clamp((q0-wt)/(1-wt),0,1), q2=q*q,q3=q2*q, a=g.travel*am*.5, Tx=nx+a*this.ud[0]*.6,Tz=nz+a*this.ud[1], m=-mv0*(1-F.k0), h=(p0,p1,d)=>(2*q3-3*q2+1)*p0+(q3-2*q2+q)*m*d+(3*q2-2*q3)*p1+(q3-q2)*m*d;
        F.pos=this.toW([h(F.l0[0],Tx,this.ud[0]),0,h(F.l0[1],Tz,this.ud[1])]); F.pos[1]=0; const up=Math.sin(Math.PI*Math.pow(q0,.8))**1.2; F.lift=up*(.09+.15*g.r)*am+F.li*(1-q)**3; F.sw=up*am; }
      F.air=false; }
    this.cyc=true; }
  stepOld(dt,v,opt){ const g=this.g; if(v>.3) this.ph=(this.ph+g.f*dt)%1;
    const W=.80-.02*g.r; const neutral=l=>{const q=[...J[PAW[l]]]; q[0]*=1-(1-W)*this.mv; return q;};
    let air=0; for(const l of LEGS) if(this.feet[l].air) air++;
    for(const l of LEGS){ const F=this.feet[l]; const free=this.p[l+'w']>.5; if(this.first||free){ F.pos=this.toW([this.p[l+'x'],0,this.p[l+'z']]); F.pos[1]=0; F.air=false; F.lift=0; continue; }
      const nW=this.toW(neutral(l)); nW[1]=0; const phase=((this.ph-g.off[l])%1+1)%1, st=phase<g.duty;
      if(v>.3){ if(!F.air&&!st){ F.air=true; F.from=[...F.pos]; F.s=0; F.pre=(phase-g.duty)/(1-g.duty); F.pre=Math.min(F.pre,.5); }
        const off=Math.hypot(F.pos[0]-nW[0],F.pos[2]-nW[2]); if(!F.air&&off>g.travel*.95){ F.air=true; F.from=[...F.pos]; F.s=0; F.pre=0; F.force=true; }
        if(F.air){ if(F.force){ F.s+=dt/.09; if(F.s>=1&&!st){F.s=1;} } else F.s=clamp((phase-g.duty)/(1-g.duty),0,1); if(st&&!F.force) F.s=1; const rem=(1-F.s)*(1-g.duty)/g.f, k=ss(0,1,F.s); const ahead=rem+g.duty/g.f*.5; const to=[nW[0]+this.vel[0]*ahead,0,nW[2]+this.vel[1]*ahead];
          F.pos=[F.from[0]+(to[0]-F.from[0])*k,0,F.from[2]+(to[2]-F.from[2])*k]; F.lift=Math.sin(Math.PI*Math.min(1,F.s))*(.10+.13*g.r); if(F.s>=1&&(st||F.force&&F.s>=1.0)){ F.air=false; F.force=false; F.lift=0; this.steps.push({t:this.t,l,v}); } } }
      else { const off=Math.hypot(F.pos[0]-nW[0],F.pos[2]-nW[2]); if(!F.air&&off>(Math.abs(this.om)>1?.10:.045)&&air<(off>.22?3:1)){ F.air=true; air++; F.from=[...F.pos]; F.s=0; F.idle=true; }
        if(F.air){ F.s=Math.min(1,F.s+dt/.17); const k=ss(0,1,F.s); F.pos=[F.from[0]+(nW[0]-F.from[0])*k,0,F.from[2]+(nW[2]-F.from[2])*k]; F.lift=Math.sin(Math.PI*F.s)*.07; if(F.s>=1){F.air=false;F.lift=0;F.force=false;this.steps.push({t:this.t,l,v:.5});} } }
    } }
  solve(dt,opt){ const p=this.p,g=this.g,ph=this.ph*TAU,m0=this.mv; this.mb=(this.mb||0)+(m0-(this.mb||0))*(1-Math.exp(-dt*(m0>(this.mb||0)?14:26))); const fl=Math.min(1,this.fl||0), m=this.mb*(1-fl),wk=m*(1-g.r),rn=m*this.rb; const ba=this.ba||0, lagY=clamp(-this.lw*.034,-.34,.34);
    // 步态叠加
    const E=Math.cos(ph-.15), mid=(g?.duty||.3)*Math.PI, bob=wk*.030*Math.cos(ph*2)-rn*.065*E, pit=rn*.05*Math.sin(ph-.15), sway=wk*.055*Math.sin(ph); // E：1 是伸到最长，-1 是收成一团
    const br=Math.sin(this.t*2.1)*.006*(1-m), U=-E*rn, ls=1+rn*(.25*E-.03)+wk*.04*Math.cos(ph*2), Z=q=>[q[0],q[1],q[2]*ls]; // U：收成一团时弓背；ls：身子拉长、缩短的倍数
    const C=this.pt; let R=mm(ry(p.hyw+sway+lagY*.8),mm(rz(p.hroll+ba+wk*.045*Math.sin(ph)),rx(-(p.hp+pit+U*.24-rn*.03-(this.bk||0)*1.1)))); const bq=this.bk||0; let pos=add(J.hips,[p.hx,p.hy+bob+br-rn*.03-Math.abs(bq)*.55,p.hz-rn*.13*E+bq*.35]); const F={hips:R}; C.hips=pos;
    const seg=[['s1',p.sp1+rn*.06-U*.26,p.sy1],['s2',p.sp2-U*.20,p.sy2],['chest',p.sp3+U*.12,p.sy3]]; let pr='hips'; for(const [n,a,y] of seg){ pos=add(pos,mv(R,Z(sub(J[n],J[pr])))); R=mm(R,mm(ry(y-sway*.7-lagY*.55),rx(-a))); C[n]=pos; F[n]=R; pr=n; }
    pos=add(add(pos,mv(R,Z(sub(J.neck,J.chest)))),[0,rn*.09,rn*(.07*E-.05)]); const Rn=mm(R,mm(ry(p.nyw-lagY*.4),rx(-(p.np-rn*.08-wk*.06)))); C.neck=pos; F.neck=Rn; C.head=add(pos,mv(Rn,sub(J.head,J.neck)));
    // 跑的时候头稳住：上下只跟着慢慢变，颠的是身子（对标也是这样，头上下不到 10 像素）
    { const y=C.head[1]; if(this.hs==null||this.first) this.hs=y; this.hs+=(y-this.hs)*(1-Math.exp(-dt*(60-55*Math.min(1,rn*1.5)))); C.head=[C.head[0],y+clamp(this.hs-y,-.2,.2)*Math.min(1,rn*1.6)+rn*.055*E,C.head[2]]; }
    const c0=[0,p.cy,p.cz], RT=rx(p.tum), upv=mv(tr(RT),[0,1,0]); const hgt=q=>dot(sub(q,c0),upv)+c0[1]+p.lift, offFloor=(q,r)=>{ const h=hgt(q); return h<r?add(q,mul(upv,r-h)):q; };
    const h0=C.head; for(let k=0;k<4;k++){ for(const [n,m] of [['chest',.385],['s2',.50],['s1',.565],['hips',.575]]) C.head=offBall(C.head,C[n],m*this.cs); if(p.au<.5) C.head=offFloor(C.head,.285*this.cs); }
    this.ho=lim(this.ho,sub(C.head,h0),dt*3.2); C.head=add(h0,this.ho);
    { let lo=hgt(C.head)-.285; for(const [n,r] of TR) lo=Math.min(lo,hgt(C[n])-r*.98); const sh=lo<0?-lo:-lo*p.au; this.sh=mul(upv,sh); for(const n of ['hips','s1','s2','chest','neck','head']) C[n]=add(C[n],this.sh); }
    // 头：默认稳在水平，朝镜头时多抬一点，让人看得见脸
    const fc=Math.cos(this.psi)*p.face, up=.30*Math.max(0,fc)+.10*(1-Math.abs(fc))*p.face; const abs=mm(ry(p.hdy-lagY*1.0),mm(rx(-(p.hdp+up-rn*.10+wk*.03*Math.sin(ph*2)-(this.ew||0)*.12)),rz(p.hdr+ba*.55+wk*.035*Math.sin(ph+.6)))); const rel=mm(Rn,mm(ry(p.hdy),mm(rx(-p.hdp),rz(p.hdr)))); F.head=blend3(rel,abs,clamp(p.habs,0,1));
    // 耳朵：自己晃，身子一颠、一停、一转，它都晚半拍
    { const et=rn*.30*Math.sin(ph-.5)+wk*.10*Math.sin(ph*2)-(this.bk||0)*1.8-(this.qv||0)*.030, h=dt/3; this.ew??=0; this.ewv??=0; for(let i=0;i<3;i++){ this.ewv+=(480*(et-this.ew)-13*this.ewv)*h; this.ew=clamp(this.ew+this.ewv*h,-.7,.7); } if(this.first) this.ew=this.ewv=0; }
    const dr=this.A.drop, fp=this.A.flop??.55; for(const s of ['L','R']){ const k=s==='L'?1:-1; const tw=(opt.twitch&&s==='R')?Math.sin(this.t*40)*.2:0; C['ear'+s]=add(C.head,mv(F.head,sub(J['ear'+s],J.head))); F['ear'+s]=mm(F.head,dr?mm(rz(-k*clamp(rn*.30+fl*.3+this.ew*1.3+Math.abs(ba)*.7+tw,-.12,1.2)+ba*.8),rx(-(this.ew*.5+rn*.18))):mm(rz(this.A.crest?0:k*(.75*Math.max(0,-p.ear)+tw)+k*rn*.12+ba*.5*fp),rx(-(.35*Math.max(0,-p.ear)+rn*.13+this.ew*fp)))); }
    // 翅膀：根部跟着背。wa 是张开的角度，扇动在上面加
    for(const s of ['L','R']){ const k=s==='L'?-1:1, W=this.A.flap?this.A.flap(this,rn):[0,0], ws=W[2]??1; C['wg'+s]=add(C.s2,mv(F.s2,sub(J['wg'+s],J.s2))); { const w=mm(F.s2,mm(rz(k*W[0]),mm(ry(k*W[1]),rx(W[3]||0)))); F['wg'+s]=ws===1?w:w.map(q=>q*ws); } }
    // 尾巴：根部跟着胯，后面每节弯一点，再加摆动。摆到哪了要逐帧累加（this.tw），不能拿「开了多久」去乘快慢，不然开得越久，速度一变就跳得越远
    this.tw=((this.tw||0)+dt*(2.2+rn*1.8))%(2*Math.PI);
    let Rt=mm(F.hips,mm(ry(p.ty+lagY*1.6-ba*.9+(this.wag||0)*.55*Math.sin(this.wt||0)),rx((p.tp-rn*(.70-.34*E)))));  let tp=add(C.hips,mv(F.hips,sub(J.t0,J.hips))); const sw=opt.tail??1; const hcT=add(C.head,mv(F.head,HC)); for(let i=0;i<TAIL_N;i++){ C['t'+i]=tp; const w=Math.sin(this.tw-i*.55)*(.05+.08*i/TAIL_N)*(1-.55*rn)*sw+(i>1?(this.fk||0)*(i-1)*.034*(1-m):0), tip=i>4?.20*(1-m)*clamp(p.tp-.3,0,.6)/.6:0; if(i) Rt=mm(Rt,mm(ry(p.tyc+w+lagY*.35),rx(p.tc*(i>4?1.5:.8)+rn*.10*Math.cos(ph-.5-i*.45)+rn*.02+tip-(p.tail2||0))));
      const dl=sub(J['t'+(i+1)],J['t'+i]), L=len(dl); let e=add(tp,mv(Rt,dl)); if(opt.cone>.01){ // 尾巴不许指向镜头：离镜头方向太近就从侧面绕开，免得缩成一个球
        const cy=Math.cos(this.psi),sy=Math.sin(this.psi),cm=[-sy*opt.cam[1],opt.cam[0],cy*opt.cam[1]],sd=[cy*opt.side,0,sy*opt.side],u=norm(sub(e,tp)),k=dot(u,cm),A=opt.cone; if(k>Math.cos(A)){ const q=norm(add(sub(u,mul(cm,k)),mul(sd,.30))); e=add(tp,mul(add(mul(cm,Math.cos(A)),mul(q,Math.sin(A))),L)); } }
      if(i>0){ const e0=e; for(let k=0;k<3;k++){ if(i>1) e=offTorso(e,C,.105); e=offBall(e,hcT,HR+.115); e=offFloor(e,.098); e=add(tp,mul(norm(sub(e,tp)),L)); } } { const e0=add(tp,mv(Rt,dl)); const T0=this.td??=[]; let u1=norm(sub(e,tp)); if(T0[i]){ // 每一节是一根带阻尼的弹簧：被带着走、晚一点到、不会一帧里掉头。越往尾尖越软
        const W=52-i*2.6, Z=1.7*W, TV=this.tv??=[], n=Math.max(1,Math.ceil(dt/.005)), h=dt/n; let q=T0[i], w=TV[i]||[0,0,0]; for(let k=0;k<n;k++){ const f=sub(u1,q); w=add(w,mul(sub(mul(f,W*W),mul(w,Z)),h)); w=sub(w,mul(q,dot(w,q))); q=norm(add(q,mul(w,h))); } TV[i]=w; u1=q; } T0[i]=u1; e=add(tp,mul(u1,L)); if(len(sub(e,e0))>1e-5){ const u=norm(sub(e0,tp)),v=norm(sub(e,tp)),ax=cross(u,v),sn=len(ax),cs=dot(u,v); if(sn>1e-5){ const [a,b,c]=mul(ax,1/sn),t=1-cs; Rt=mm([t*a*a+cs,t*a*b+sn*c,t*a*c-sn*b,t*a*b-sn*c,t*b*b+cs,t*b*c+sn*a,t*a*c+sn*b,t*b*c-sn*a,t*c*c+cs],Rt); } } }
      F['t'+i]=Rt; tp=e; }
    // 四条腿
    for(const l of LEGS){ const f=l[0]==='f',s=l[1]; const [a,b,c,e]=f?['sh','el','wr','pa']:['hp','kn','hk','hf']; const [ba,bb,bc]=f?['ua','fa','pw']:['th','sk','ft']; const par=f?'chest':'hips', Rp=F[par]; const A=add(C[par],mv(Rp,sub(J[a+s],J[par]))); const Fo=this.feet[l]; const w=clamp(p[l+'w'],0,1);
      const gl=this.toL(Fo.pos), planted=[(s==='L'?-1:1)*clamp((s==='L'?-1:1)*gl[0],.035,.215+.04*(1-m)),J[e+s][1]+(Fo.lift||0),clamp(gl[2],J[e+s][2]-.56,J[e+s][2]+.56)]; const fr=add([p[l+'x'],p[l+'y'],p[l+'z']],mul(this.sh,clamp(p.au,0,1))); let paw=mix(planted,fr,w); if(w>.02||rn>.02||Fo.air){ const hc=add(C.head,mv(F.head,HC)); for(let k=0;k<2;k++){ paw=offBall(paw,hc,HR+.075); paw=offTorso(paw,C,.045); if(w>.02) paw=offFloor(paw,.052); } } { const q=this.pl??={}; paw=q[l]=lim(q[l],paw,dt*((opt.fast?34:7)+3*this.spd)); } const swp=(Fo.air?Math.sin(Math.PI*Math.min(1,Fo.s)):this.cyc?Fo.sw||0:0)*(f?.75:.55); let ang=p[l+'p']*w+swp*(1-w); if(!f&&w<.5){ const ext=dot(sub(paw,A),[0,0,1]); if(ext<-.12) ang+=clamp((-ext-.12)*2.2,0,.8); }
      let Rf=rx(ang); if(p[l+'w']>.5&&opt.pawR) Rf=mm(opt.pawR,Rf);
      let kn=add(paw,mv(Rf,sub(J[c+s],J[e+s]))); const l1=len(sub(J[b+s],J[a+s])),l2=len(sub(J[c+s],J[b+s])),mx=(l1+l2)*(1.16+.24*rn); if(!f){ const q=mv(tr(Rp),sub(kn,C.hips)),o=Math.max(0,q[1]+.17); if(o>0&&w<.5) kn=sub(kn,mv(Rp,[0,o,0])); } let D=sub(kn,A),L=len(D); if(L>mx){ const o=mul(norm(D),mx-L); kn=add(kn,o); paw=add(paw,o); D=sub(kn,A); L=mx; if(w<.5&&!Fo.air) this.slip=Math.max(this.slip||0,len(o)); } const sc=L>(l1+l2)*.995?L/((l1+l2)*.995):1, q1=l1*sc,q2=l2*sc; L=Math.max(L,Math.abs(q1-q2)+.012);
      const ca=clamp((q1*q1+L*L-q2*q2)/(2*q1*L),-1,1), dn=norm(D); let pole=mv(Rp,f?[(s==='L'?-1:1)*.18,-.1,-1]:[(s==='L'?-1:1)*.30,.25,1]); pole=norm(sub(pole,mul(dn,dot(pole,dn)))); let ho=q1*Math.sqrt(1-ca*ca); if(!f){ const iR=tr(Rp),k0=mv(iR,sub(add(A,mul(dn,q1*ca)),C.hips)),kp=mv(iR,pole),sd=s==='L'?-1:1; if(kp[1]>.01) ho=Math.min(ho,Math.max(0,(-.10-k0[1])/kp[1])); if(kp[0]*sd>.01) ho=Math.min(ho,Math.max(0,(.185-k0[0]*sd)/(kp[0]*sd))); } const kpos=add(A,add(mul(dn,q1*ca),mul(pole,ho)));
      const X=mv(Rp,[1,0,0]), Xr=[1,0,0]; const put=(n,P0,P1,r0,r1,hint)=>{ const dd=sub(P1,P0),dr=sub(r1,r0),k=clamp(len(dd)/len(dr),.45,1.35); const Fp=aim(dd,hint),Fr=aim(dr,Xr); const S=[Fp[0],Fp[1],Fp[2],Fp[3],Fp[4],Fp[5],Fp[6]*k,Fp[7]*k,Fp[8]*k]; F[n]=mm(S,tr(Fr)); C[n]=P0; };
      put(ba+s,A,kpos,J[a+s],J[b+s],X); put(bb+s,kpos,kn,J[b+s],J[c+s],X); F[bc+s]=Rf; C[bc+s]=kn; C['paw'+l]=paw; }
    // 整只猫的翻滚和抬高，再放到桌面上
    const RY=ry(this.psi); const O=this.O, thin=1/Math.sqrt(ls), TS=new Set(['hips','s1','s2','chest']), K=this.A.k||1, qy=(1+this.q)*K, qx=(1-this.q*.5)*K, SQ=P=>[O[0]+(P[0]-O[0])*qx,P[1]*qy,O[2]+(P[2]-O[2])*qx];
    BONES.forEach(([n,j],i)=>{ const jr=j[0]==='t'&&j.length===2?J[j]:J[j]; let P0=C[n]||C[j]; let P1=add(c0,mv(RT,sub(P0,c0))); P1[1]+=p.lift+(this.lf||0); const fx=p.fat; P1[0]*=fx; let Q=mm(RT,F[n]); if(TS.has(n)&&ls!==1) Q=Q.map((v,k)=>v*(k<6?thin:ls)); const R1=mm(RY,fx===1?Q:[Q[0]*fx,Q[1],Q[2],Q[3]*fx,Q[4],Q[5],Q[6]*fx,Q[7],Q[8]]); P1=SQ(add(O,mv(RY,P1))); for(let c=0;c<9;c++) R1[c]*=c%3===1?qy:qx; const t=sub(P1,mv(R1,jr)); this.boneM[i].set(R1[0],R1[3],R1[6],t[0],R1[1],R1[4],R1[7],t[1],R1[2],R1[5],R1[8],t[2],0,0,0,1); });
    this.F=F; this.RT=RT; this.wpt=q=>{ let P1=add(c0,mv(RT,sub(q,c0))); P1[1]+=p.lift+(this.lf||0); return SQ(add(O,mv(RY,P1))); }; const ey=this.blink>0?Math.abs(this.blink-.08)/.08:1; this.eye=clamp(p.open,0,1.0)*(p.open>.35?ey:1); }
  view(extra={}){ return {openL:this.eye,openR:this.eye,happy:this.p.happy>.5,dizzy:clamp(this.p.dizzy,0,1),pup:this.p.pup,mouth:Math.max(0,this.p.mouth,(this.tn||0)*.36),tongue:Math.max(0,this.tn||0),tph:this.wt||0,puff:this.p.puff,time:this.t,lag:(d=>{ const n=Math.hypot(...d),k=n>.01?8*Math.tanh(n/10)/n*.05:0; return [-d[0]*k,0,-d[1]*k]; })(this.dir||[0,0]),...extra}; }
}
// 从一个姿势慢慢过到另一个，k 从 0 到 1
export const mixPose=(a,b,k)=>{ const A={...BASE,...a},B={...BASE,...b},o={}; for(const n in B) o[n]=A[n]+(B[n]-A[n])*k; return o; };
// ———— 姿势 ————
const legs=(o)=>o;
export const POSE={
  stand:()=>({hotz:.58,hp:.05,np:.42,sp3:.12}),
  walk:()=>({hotz:.48,hy:.03,hp:.06,np:.42,sp3:.12,hdp:.05,tp:.88,tc:.066}),
  run:()=>({hotz:.44,hy:.035,hp:.15,np:.34,sp3:.08,hdp:.06,tp:.76,tc:.05,ear:-.08,pup:.86}),
  sit:()=>({hy:-.335,hz:.10,hp:.80,sp1:.10,sp2:-.06,sp3:-.22,np:-.45,hotz:.48,tp:-.42,tc:-.03,ty:-.55,tyc:-.21,fLw:0,fLz:.26,fRz:.26,hLw:1,hLx:-.215,hLy:.055,hLz:.02,hRw:1,hRx:.215,hRy:.055,hRz:.02}),
  tapUp:()=>({hz:-.02,hp:.10,sp2:.06,fRw:1,fRx:.10,fRy:.46,fRz:.60,fRp:-.5,hotx:.10,hotz:.60,hdp:-.16,pup:.9,tp:1.2,ear:.2}),
  tapDn:()=>({hz:.02,hp:-.04,fRw:1,fRx:.10,fRy:.058,fRz:.60,fRp:0,hotx:.10,hotz:.60,hdp:-.30,pup:.9,tp:1.2}),
  // 点击：爪子高高举起，松手才砸下去。d=1 右爪（左键）、-1 左爪（右键）、0 两只一起扑（中键）
  raise:(d)=>{ const o={hz:d?-.04:.08,hy:-.05,hp:d?.80:1.0,sp2:.10,sp3:.10,np:-.45,hdp:-.02,pup:1,ear:.25,tp:.35,tc:.06,hotx:.10*d,hotz:.53,hdr:.16*d,hdy:.12*d}; for(const [l,s] of [['fR',1],['fL',-1]]) if(!d||d===s) Object.assign(o,{[l+'w']:1,[l+'x']:(d?.40:.44)*s,[l+'y']:1.12,[l+'z']:.62,[l+'p']:-1.2}); return o; },
  slam:(d)=>{ const o={hz:.08,hy:d?.0:-.02,hp:-.02,sp3:-.05,hdp:-.14,pup:.95,ear:-.35,puff:1.1,tp:1.0,tc:.06,hotx:.10*d,hotz:.45}; for(const [l,s] of [['fR',1],['fL',-1]]) if(!d||d===s) Object.assign(o,{[l+'w']:1,[l+'x']:.10*s,[l+'y']:.05,[l+'z']:.82,[l+'p']:.1}); return o; },
  // 急停：前脚蹬在前面，屁股往后坐
  brace:()=>({hy:-.10,hz:-.16,hp:-.14,sp3:.10,np:.16,hdp:-.06,ear:-.45,pup:.95,tp:.74,tc:.055,fLw:1,fLx:-.12,fLy:.055,fLz:.72,fRw:1,fRx:.12,fRy:.055,fRz:.64,hotz:.66}),
  // 被摸：眯着眼，头往手那边蹭
  pet:(a,t)=>({hy:-.015+.012*Math.sin(t*9),hx:.05*a,hroll:-.07*a,np:.10,hdp:.20,hdr:-.34*a,hdy:.22*a,happy:1,open:1,ear:-.28,tp:.95,tc:.05+.03*Math.sin(t*3),tyc:.10*Math.sin(t*3.4),hotz:.44}),
  push:()=>({hz:-.05,hp:-.16,sp1:-.05,hy:.03,fLw:1,fLx:-.12,fLy:.058,fLz:.47,fRw:1,fRx:.12,fRy:.058,fRz:.47,hotx:0,hotz:.47,hdp:-.12,tp:1.15,pup:.9}),
  hug:()=>({hy:-.06,hz:-.10,hp:.80,sp1:.10,sp2:.02,sp3:-.16,np:-.42,hdp:.02,fLw:1,fLx:-.105,fLy:.447,fLz:.43,fLp:-.25,fRw:1,fRx:.105,fRy:.447,fRz:.43,fRp:-.25,hotz:.40,tp:.15,tc:.16,pup:.95}),
  meow:(k=1)=>({hz:.02,hp:.14*k,sp3:.10*k,np:.30*k,hdp:.62*k,mouth:Math.max(0,k*1.6-.15),open:k>.45?0:1,happy:1,ear:-.25*k,fLw:0,fRw:1,fRx:.10,fRy:.06,fRz:.60,hotx:.10,hotz:.60,tp:1.25,puff:1+.6*k}),
  ball:(a=0)=>({hy:0,hz:.10,hp:-.35,sp1:-.86,sp2:-.86,sp3:-.80,np:-1.35,hdp:-.70,habs:0,tp:-1.75,tc:-.36,ty:.25,ear:-1.5,open:0,happy:0,fLw:1,fLx:-.20,fLy:.14,fLz:.14,fLp:1.5,fRw:1,fRx:.20,fRy:.14,fRz:.14,fRp:1.5,hLw:1,hLx:-.20,hLy:.12,hLz:-.10,hLp:1.2,hRw:1,hRx:.20,hRy:.12,hRz:-.10,hRp:1.2,cy:.36,cz:.02,lift:0,hotz:.02,tum:a,fat:1.22,puff:1.2,face:0,au:1}),
  sleep:()=>({hy:-.32,hz:.02,hp:.03,sp2:-.08,sp3:-.10,np:-.30,sy1:.36,sy2:.40,sy3:.40,nyw:.35,hdp:-.22,hdy:1.08,hdr:-.14,face:0,fLw:1,fLx:-.02,fLy:.055,fLz:.42,fRw:1,fRx:.20,fRy:.055,fRz:.34,hLw:1,hLx:-.22,hLy:.055,hLz:-.16,hRw:1,hRx:.25,hRy:.055,hRz:-.14,hotz:.32,tp:-.42,ty:-1.15,tyc:-.27,tc:0,open:0,ear:-.1,puff:1.1}),
  // 洗脸：抬起一只爪子，低头一下一下蹭
  groom:(t)=>{ const a=Math.sin(t*11),k=Math.min(1,t*4); return {...POSE.sit(),fRw:1,fRx:.20+.03*a,fRy:.66+.09*a,fRz:.66,fRp:-1.7,hdr:.38*k,hdy:.30*k,hdp:(-.42-.12*a)*k,np:-.62,happy:1,open:1,ear:-.1}; },
  // 扑：crouch 前爪撑着、身子压低往后缩；leap 后腿蹬直、前爪收着；reach 前爪伸出去够
  crouch:()=>({hy:-.17,hz:-.30,hp:-.06,sp3:.06,np:.20,hdp:-.02,ear:-.12,pup:1,tp:.80,tc:.05,fLw:1,fLx:-.13,fLy:.055,fLz:.60,fRw:1,fRx:.13,fRy:.055,fRz:.52,hotz:.5}),
  leap:()=>({hy:.17,hz:.10,hp:-.16,np:.24,hdp:.02,ear:-.4,pup:1,tp:.40,tc:.02,fLw:1,fLx:-.12,fLy:.30,fLz:.66,fRw:1,fRx:.12,fRy:.26,fRz:.56,hLw:1,hLx:-.14,hLy:.16,hLz:-.78,hRw:1,hRx:.14,hRy:.13,hRz:-.70,hotz:.44}),
  reach:()=>({hy:.06,hz:.06,hp:.10,np:.12,hdp:.04,ear:-.3,pup:1,tp:.62,tc:.04,fLw:1,fLx:-.11,fLy:.12,fLz:.84,fRw:1,fRx:.11,fRy:.09,fRz:.76,hLw:1,hLx:-.14,hLy:.12,hLz:-.58,hRw:1,hRx:.14,hRy:.09,hRz:-.48,hotz:.5}),
  // 加载：坐好，仰着脸，头一会儿歪左一会儿歪右；3.2 秒一轮
  load:(t=0)=>{ const a=Math.sin(t*Math.PI/1.6); return {...POSE.sit(),hdr:.30*Math.sign(a)*Math.min(1,Math.abs(a)*1.5),hdy:.10*a,hdp:-.13,pup:.95,ear:.12,tyc:-.21+.10*Math.sin(t*2.6)}; },
  loaf:()=>({hy:-.32,hz:.02,hp:.03,np:-.05,fLw:1,fLx:-.12,fLy:.05,fLz:.36,fRw:1,fRx:.12,fRy:.05,fRz:.36,hLw:1,hLx:-.22,hLy:.05,hLz:-.20,hRw:1,hRx:.22,hRy:.05,hRz:-.20,hotz:.44,tp:-.50,ty:.9,tyc:.30,tc:-.02,open:.55}),
  stretch:()=>({hy:.07,hz:-.06,hp:-.62,sp1:.02,sp2:.12,sp3:.18,np:.35,hdp:.15,fLw:1,fLx:-.13,fLy:.055,fLz:.66,fRw:1,fRx:.13,fRy:.055,fRz:.66,hotz:.70,tp:1.55,tc:.12,open:0,happy:1,mouth:.55,ear:-.6}),
  // 从四脚朝天翻过来：腿跟着身子一起转，一直露在外面
  roll:(a)=>{ const c=Math.cos(a),n=Math.sin(a),o={hy:-.30*Math.min(1,Math.abs(a)/2.2),dizzy:1,habs:clamp(1.3-Math.abs(a),0,1),hdp:-.2,au:clamp(Math.abs(a)-.5,0,1),face:0,tp:.5,ear:-.2}; for(const l of LEGS){ const sd=l[1]==='L'?-1:1,dx=sd*(.15+.06*Math.abs(n)),dy=-.30-.06*Math.abs(n); Object.assign(o,{[l+'w']:1,[l+'x']:c*dx-n*dy,[l+'y']:Math.max(.055,.355+n*dx+c*dy),[l+'z']:l[0]==='f'?.32:-.36,[l+'p']:Math.abs(a)*.85}); } return o; },
  chase:()=>({hy:-.05,sy1:.42,sy2:.42,sy3:.40,nyw:.45,np:-.10,hdy:.45,habs:0,hdp:-.18,ty:-1.25,tyc:-.30,tp:-.25,tc:0,hotx:.30,hotz:.05,pup:.95}),
  back:(t=0)=>{ const k=(i)=>Math.sin(t*8+i*1.7)*.065; return {hy:-.30,hz:0,hroll:Math.PI,hp:.03,sp1:-.03,sp3:.05,np:.05,habs:0,hdp:-.95,hdy:-.28,hdr:.22*Math.sin(t*3),tp:-.15,tyc:.10,tc:-.02,dizzy:1,mouth:.12,ear:-.15,fLw:1,fLx:.21,fLy:.56+k(0),fLz:.16,fLp:2.95,fRw:1,fRx:-.21,fRy:.54+k(1),fRz:.18,fRp:2.95,hLw:1,hLx:.19,hLy:.64+k(2),hLz:-.42,hLp:2.7,hRw:1,hRx:-.19,hRy:.66+k(3),hRz:-.42,hRp:2.7,hotz:.0,puff:1.1,face:0,au:1}; },
};
