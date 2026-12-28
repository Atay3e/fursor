// 备货：换动物要读网格、搭身子、编画法，挤在点下去那一刻就会顿一下。这里提前一只只备好、留几只在手边；没备过的也拆成小步做，中间让画面照常走
import {Stage} from './render.js'; import {CATS} from './coat.js'; import {loadMesh} from './load.js'; import {rebase} from './cat.js'; import {ANIMALS} from './animals.js'; import {rig} from './body.js';
export const dress=a=>{ rig(a); rebase(); };
const beat=()=>new Promise(r=>setTimeout(r,0));
export class Stock{
  // now()：现在是哪只（k）、什么体型（A）、哪张画布（st）
  constructor(now,max=4){ this.now=now; this.max=max; this.m=new Map(); this.done=new Set(); }
  put(k,s){ this.m.set(k,Promise.resolve(s)); this.done.add(k); }
  has(k){ return this.done.has(k); }
  get(k){ let p=this.m.get(k); if(p) this.m.delete(k); else { p=this.make(k); p.then(()=>this.done.add(k),()=>this.m.delete(k)); } this.m.set(k,p); this.trim(); return p; }
  async make(k){ const A=ANIMALS[k], m=await loadMesh(k); await beat(); const n=this.now(); let s; dress(A); try{ s=new Stage(null,m,A,{from:n.st}); } finally{ dress(this.now().A); } await beat(); dress(A); try{ s.setCat(A||CATS.cow); } finally{ dress(this.now().A); } await beat(); await s.warm(); await s.prime(); return s; }
  trim(max=this.max){ for(const [k,p] of [...this.m]){ if(this.m.size<=max) break; if(k===this.now().k||!this.done.has(k)) continue; this.m.delete(k); this.done.delete(k); p.then(s=>{ if(s!==this.now().st) s.dispose(); }); } }
}
