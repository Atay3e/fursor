// 长毛的大字：每个字母一种动物的花纹，几万撮毛一次画完；毛往哪倒由一张小小的“风场”决定，小动物走过就把它推歪，再弹回来
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t), sm=(a,b,x)=>{ x=Math.min(1,Math.max(0,(x-a)/(b-a))); return x*x*(3-2*x); }, frac=x=>x-Math.floor(x), h2=(x,y)=>frac(Math.sin(x*127.1+y*311.7)*43758.5453);
const noise=(x,y)=>{ const X=Math.floor(x),Y=Math.floor(y),u=sm(0,1,x-X),v=sm(0,1,y-Y); return (h2(X,Y)*(1-u)+h2(X+1,Y)*u)*(1-v)+(h2(X,Y+1)*(1-u)+h2(X+1,Y+1)*u)*v; };
const C=s=>[1,3,5].map(i=>parseInt(s.slice(i,i+2),16)/255);
const CREAM=C('#fff6e6'), INK=C('#2b2629');
// u v：在这个字母里的位置 0–1（v 往下）；a：绕字母中心的角度；e：离边多远
export const COATS={
  cow:(u,v,a,e,s)=>noise(u*2.3+s,v*3.1+s*2)>.47?INK:CREAM,
  fox:(u,v)=>{ const w=v+.10*Math.sin(u*9); return w>.80?CREAM:w<.16?C('#4a2d24'):mix(C('#f08a3c'),C('#e06f28'),sm(.2,.8,v)); },
  maine:(u,v,a,e,s)=>{ const k=Math.sin(v*24+Math.sin(u*5+s)*1.3); return k>.35?C('#5a3a28'):mix(C('#d19a62'),C('#b77c49'),v); },
  uni:(u,v)=>{ const t=Math.min(.999,Math.max(0,v*.8+u*.2))*3, q=[C('#ff8fbf'),C('#c79bff'),C('#8fb0ff'),C('#8fe0f5')], i=t|0; return mix(q[i],q[Math.min(3,i+1)],sm(.25,.75,t-i)); },
  rpanda:(u,v,a)=>frac(a/6.28318*5+.1)>.52?C('#f6c894'):C('#c4552b'),
  rblue:(u,v)=>mix(C('#8fa1bd'),C('#6f82a3'),v),
  calico:(u,v,a,e,s)=>{ const n=noise(u*2.6+s,v*2.8+3); return n>.60?INK:n<.40?C('#f2964a'):CREAM; },
  dragon:(u,v,a,e)=>{ const k=noise(u*7+3,v*11); return v>.86?C('#ffb45a'):mix(C('#d8342f'),C('#a81f2b'),sm(.35,.7,k)); },
  shep:(u,v,a,e,s)=>{ const n=noise(u*2.2+s,v*2.4+s*1.7); return n>.50?C('#3a2d2a'):mix(C('#d99a55'),C('#c27d3c'),v); },
  octo:(u,v)=>mix(C('#b78af0'),C('#7d55d8'),sm(.1,.95,v)) };
const VS=`#version 300 es
in vec2 q; in vec4 a; in vec4 b; in vec4 c; uniform vec2 R; uniform sampler2D F,Y; uniform vec2 G; uniform float T,ol,S; uniform vec2 gr; out vec3 col;
void main(){ float t=q.y, g=smoothstep(0.,1.,(gr.x-a.x)/gr.y); g=g*(1.+.35*sin(g*3.1416)); vec2 d=texture(F,a.xy/G).xy; float w=sin(T*1.5+a.x*.011+a.y*.017+b.w*2.)*.10+sin(T*.7-a.x*.006)*.06; d.x+=w;
 vec2 n=vec2(cos(a.z),sin(a.z)); float L=a.w*g+ol*1.1*step(.01,g); vec2 k=n+d*(.25+1.15*t); float kl=length(k); vec2 e=k/max(kl,.001); L*=clamp(1.-.18*length(d),.6,1.); vec2 p=a.xy+e*L*t; vec2 m=vec2(-e.y,e.x);
 float W=(b.x*pow(1.-t,.62)*(.75+.7*t)+ol)*step(.01,g); p+=m*q.x*W; gl_Position=vec4(p/R*2.-1.,0.,1.); gl_Position.y*=-1.;
 vec4 y=texture(Y,a.xy/G); vec3 base=mix(c.rgb,y.rgb,clamp(y.a,0.,1.)*.92); float lit=mix(.80,1.05,smoothstep(0.,.75,t))*c.a+.10*dot(e,vec2(-.4,-.9))+b.y; vec3 f=base*lit; col=ol>0.?mix(base*.38,vec3(.20,.15,.15),.45):f; }`;
const FS=`#version 300 es
precision mediump float; in vec3 col; out vec4 o; void main(){ o=vec4(col,1.); }`;
export class Fur{
  constructor(cv){ this.cv=cv; const g=this.g=cv.getContext('webgl2',{antialias:true,alpha:true,premultipliedAlpha:true}); if(!g) throw 0; const P=this.P=g.createProgram(); for(const [t,s] of [[g.VERTEX_SHADER,VS],[g.FRAGMENT_SHADER,FS]]){ const h=g.createShader(t); g.shaderSource(h,s); g.compileShader(h); if(!g.getShaderParameter(h,g.COMPILE_STATUS)) throw Error(g.getShaderInfoLog(h)); g.attachShader(P,h); } g.linkProgram(P); g.useProgram(P);
    this.U=n=>(this.u??={})[n]??=g.getUniformLocation(P,n); this.t=0; this.grow=1e5; this.soft=120; const seg=5, v=[]; for(let i=0;i<=seg;i++) v.push(-1,i/seg,1,i/seg); this.nv=v.length/2; this.vb=g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER,this.vb); g.bufferData(g.ARRAY_BUFFER,new Float32Array(v),g.STATIC_DRAW); this.ib=g.createBuffer(); this.tx=g.createTexture(); this.ty=g.createTexture(); g.uniform1i(this.U('F'),0); g.uniform1i(this.U('Y'),1); }
  // glyphs：[{ch,x,y,coat}]，y 是基线；px 字号
  build(W,H,font,px,glyphs,{gap=3.1,len=.075,fat=.012}={}){ const {g}=this, D=Math.min(2,devicePixelRatio||1); this.W=W; this.H=H; this.cv.width=W*D; this.cv.height=H*D; this.cv.style.width=W+'px'; this.cv.style.height=H+'px'; this.D=D; const all=[]; this.box=[];
    glyphs.forEach((G,gi)=>{ const c=document.createElement('canvas'), x=c.getContext('2d',{willReadFrequently:true}); x.font=`${px}px ${font}`; const pad=Math.ceil(px*.06), w=Math.ceil(x.measureText(G.ch).width)+pad*2, h=Math.ceil(px*1.02), z=.5; c.width=w*z; c.height=h*z; x.scale(z,z); x.font=`${px}px ${font}`; x.lineJoin='round'; x.lineWidth=px*fat*2; x.fillText(G.ch,pad,px*.82); x.strokeText(G.ch,pad,px*.82);
      const cw=c.width,chh=c.height, A=x.getImageData(0,0,cw,chh).data, I=new Float32Array(cw*chh); let x0=1e9,x1=0,y0=1e9,y1=0; for(let j=0;j<chh;j++) for(let i=0;i<cw;i++){ const on=A[(j*cw+i)*4+3]>127; I[j*cw+i]=on?1e9:0; if(on){ x0=Math.min(x0,i); x1=Math.max(x1,i); y0=Math.min(y0,j); y1=Math.max(y1,j); } }
      // 离边多远（两趟扫描，够用）
      const at=(i,j)=>i<0||j<0||i>=cw||j>=chh?0:I[j*cw+i]; for(let j=0;j<chh;j++) for(let i=0;i<cw;i++) if(I[j*cw+i]) I[j*cw+i]=Math.min(at(i-1,j)+1,at(i,j-1)+1,at(i-1,j-1)+1.414,at(i+1,j-1)+1.414); for(let j=chh-1;j>=0;j--) for(let i=cw-1;i>=0;i--) if(I[j*cw+i]) I[j*cw+i]=Math.min(I[j*cw+i],at(i+1,j)+1,at(i,j+1)+1,at(i+1,j+1)+1.414,at(i-1,j+1)+1.414);
      const cx=(x0+x1)/2, cy=(y0+y1)/2, stem=px*.085, seed=gi*7.3+1.7; this.box.push([G.x-pad+x0/z,G.y-px*.82+y0/z,(x1-x0)/z,(y1-y0)/z]);
      for(let Y=y0/z;Y<=y1/z;Y+=gap*.86) for(let X=x0/z+(((Y/gap/.86)|0)%2)*gap/2;X<=x1/z;X+=gap){ const jx=X+(h2(X,Y+gi)-.5)*gap*1.1, jy=Y+(h2(Y,X+gi)-.5)*gap*1.1, i=jx*z|0, j=jy*z|0, e=at(i,j)/z; if(e<1) continue; const k=3, nx=at(i-k,j)-at(i+k,j), ny=at(i,j-k)-at(i,j+k), nl=Math.hypot(nx,ny)||1, E=Math.exp(-e/(stem*.42)), r=h2(X*3.1,Y*1.7), ox=nx/nl*E, oy=ny/nl*E;
        const dx=ox*1.15+(h2(Y*2.1,X)-.5)*.72+.06, dy=oy*.92+.74+(h2(X*4.7,Y)-.5)*.2, u=(i-x0)/(x1-x0), v=(j-y0)/(y1-y0), base=COATS[G.coat](u,v,Math.atan2(j-cy,i-cx)+Math.PI,e,seed); const lit=1+.13*E*(-(nx/nl)*.45-(ny/nl)*.9);
        all.push([G.x-pad+jx,G.y-px*.82+jy,Math.atan2(dy,dx),px*len*(.72+.55*r)*(1-.18*E),Math.max(1.5,px*.0076)*(.75+.6*h2(X,Y*5.3)),(r-.5)*.09,gi,h2(X*9.1,Y),...base,lit]); } });
    all.sort((a,b)=>b[1]-a[1]+(b[7]-a[7])*6); this.n=all.length; g.bindBuffer(g.ARRAY_BUFFER,this.ib); g.bufferData(g.ARRAY_BUFFER,new Float32Array(all.flat()),g.STATIC_DRAW);
    this.vao&&g.deleteVertexArray(this.vao); this.vao=g.createVertexArray(); g.bindVertexArray(this.vao); const L=n=>g.getAttribLocation(this.P,n); g.bindBuffer(g.ARRAY_BUFFER,this.vb); g.enableVertexAttribArray(L('q')); g.vertexAttribPointer(L('q'),2,g.FLOAT,false,0,0); g.bindBuffer(g.ARRAY_BUFFER,this.ib); ['a','b','c'].forEach((n,i)=>{ g.enableVertexAttribArray(L(n)); g.vertexAttribPointer(L(n),4,g.FLOAT,false,48,i*16); g.vertexAttribDivisor(L(n),1); });
    this.cs=14; this.gw=Math.ceil(W/this.cs)+1; this.gh=Math.ceil(H/this.cs)+1; this.d=new Float32Array(this.gw*this.gh*2); this.v=new Float32Array(this.d.length); this.dye=new Float32Array(this.gw*this.gh*4); this.dy8=new Uint8Array(this.dye.length); this.wet=2; for(const t of [this.tx,this.ty]){ g.bindTexture(g.TEXTURE_2D,t); for(const [k,v] of [[g.TEXTURE_MIN_FILTER,g.LINEAR],[g.TEXTURE_MAG_FILTER,g.LINEAR],[g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE],[g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE]]) g.texParameteri(g.TEXTURE_2D,k,v); } this.fw=this.gw*this.cs; this.fh=this.gh*this.cs; }
  each(x,y,r,f){ const c=this.cs, a=Math.max(0,((x-r)/c|0)), b=Math.min(this.gw-1,((x+r)/c|0)+1), p=Math.max(0,((y-r)/c|0)), q=Math.min(this.gh-1,((y+r)/c|0)+1); for(let j=p;j<=q;j++) for(let i=a;i<=b;i++){ const dx=(i+.5)*c-x, dy=(j+.5)*c-y, l=Math.hypot(dx,dy); if(l<r) f((j*this.gw+i)*2,dx/(l||1),dy/(l||1),1-l/r); } }
  comb(x,y,vx,vy,dt,r=78){ const s=Math.hypot(vx,vy), k=Math.min(1,s/900); this.each(x,y,r,(i,dx,dy,f)=>{ f=f*f*(3-2*f); this.v[i]+=(vx/(s+1)*k*34+dx*9)*f*dt*9; this.v[i+1]+=(vy/(s+1)*k*34+dy*9)*f*dt*9; }); }
  puff(x,y,r=190,p=17){ this.each(x,y,r,(i,dx,dy,f)=>{ this.v[i]+=dx*p*f; this.v[i+1]+=dy*p*f-3*f; }); }
  gust(x,y,sx,r=430,p=26){ this.each(x,y,r,(i,dx,dy,f)=>{ const c=Math.max(0,dx*sx*.9+.18); this.v[i]+=sx*p*c*f*1.4; this.v[i+1]+=(dy*.7-.25)*p*c*f; }); }
  shake(x,y,r,s){ this.each(x,y,r,(i,dx,dy,f)=>{ this.v[i]+=s*20*Math.min(1,f*2.2); }); }
  color(x,y,r,fn,k=1){ this.wet=2; this.each(x,y,r,(i,dx,dy,f)=>{ const j=i*2, q=fn(Math.atan2(dy,dx),1-f), a=Math.min(1,f*2.6)*k; if(a<this.dye[j+3]*.6) return; this.dye[j]=q[0]; this.dye[j+1]=q[1]; this.dye[j+2]=q[2]; this.dye[j+3]=Math.max(this.dye[j+3],a); }); }
  step(dt){ this.t+=dt; if(this.wet){ let m=0; const k=Math.exp(-dt*.42), D=this.dye, E=this.dy8; for(let i=0;i<D.length;i+=4){ D[i+3]=D[i+3]*k-dt*.03; if(D[i+3]<0) D[i+3]=0; if(D[i+3]>m) m=D[i+3]; E[i]=D[i]*255; E[i+1]=D[i+1]*255; E[i+2]=D[i+2]*255; E[i+3]=D[i+3]*255; } this.up=true; if(m===0) this.wet--; } const {d,v}=this; for(let i=0;i<d.length;i++){ v[i]+=(-62*d[i]-6.2*v[i])*dt; d[i]+=v[i]*dt; if(d[i]>1.7){ d[i]=1.7; v[i]*=.3; } else if(d[i]<-1.7){ d[i]=-1.7; v[i]*=.3; } } }
  draw(){ const {g,U}=this; g.viewport(0,0,this.cv.width,this.cv.height); g.clearColor(0,0,0,0); g.clear(g.COLOR_BUFFER_BIT); if(this.up){ this.up=false; g.activeTexture(g.TEXTURE1); g.bindTexture(g.TEXTURE_2D,this.ty); g.texImage2D(g.TEXTURE_2D,0,g.RGBA8,this.gw,this.gh,0,g.RGBA,g.UNSIGNED_BYTE,this.dy8); } g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D,this.tx); g.texImage2D(g.TEXTURE_2D,0,g.RG16F,this.gw,this.gh,0,g.RG,g.FLOAT,this.d); g.uniform2f(U('R'),this.W,this.H); g.uniform2f(U('G'),this.fw,this.fh); g.uniform1f(U('T'),this.t); g.uniform2f(U('gr'),this.grow,this.soft); g.bindVertexArray(this.vao); for(const o of [1.5,0]){ g.uniform1f(U('ol'),o); g.drawArraysInstanced(g.TRIANGLE_STRIP,0,this.nv,this.n); } }
}
