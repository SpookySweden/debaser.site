const fs=require('fs'),path=require('path'),ts=require('typescript');
const DIR=path.join(__dirname,'..','..','app','lib','backdrops','cyclical');
const cache=new Map();
function load(file,dir){if(cache.has(file))return cache.get(file).exports;const js=ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText;const mod={exports:{}};cache.set(file,mod);const req=(id)=>{if(!id.startsWith('.'))return require(id);const t=path.resolve(dir,id)+'.ts';return load(t,path.dirname(t));};new Function('module','exports','require',js)(mod,mod.exports,req);return mod.exports;}
const T=load(path.join(DIR,'tide.ts'),DIR);
const R=2200;const d={mass:1,radius:R,turn:1,tilt:0,bearing:0,seed:5};
const SW=T.swingPath({a:{mass:1,radius:R},b:{mass:1,radius:R},sense:1});
const mk=(pl)=>{const it=T.makeTide(d,{...d,seed:6},SW.path,SW.length,pl,1e9,[]);for(;;){const r=it.next();if(r.done)return r.value;}};
const cfgs=JSON.parse(process.argv[2]);
for(const c of cfgs){
 const plan=T.keyPlan(SW,d,c);const a=mk(plan);const b=mk(T.refinePlan(plan));
 const s=a.sides[0];const o=[0,0,0],e=[0,0,0];const all=[];const seg=[];
 for(let k=0;k<a.keys-1;k++){const er=[];for(let i=0;i<1536;i+=5){const ring=Math.floor(i/T.TIDE.round);if(Math.abs(s.dr[k*s.count+i])===32767||Math.abs(s.dr[(k+1)*s.count+i])===32767)continue;T.tideAt(a,b.f[2*k+1],0,s.ringR[ring],s.theta0[i],o);T.keyOf(b,0,2*k+1,i,e);const v=Math.hypot(o[0]-e[0],o[1]-e[1],o[2]-e[2])/R;er.push(v);all.push(v);}er.sort((x,y)=>x-y);seg.push(`${a.f[k].toFixed(3)}:${(er[Math.floor(er.length*.5)]*100).toFixed(1)}/${(er[Math.floor(er.length*.9)]*100).toFixed(0)}`);}
 all.sort((x,y)=>x-y);const q=(p)=>(all[Math.floor(all.length*p)]*100).toFixed(2);
 console.log(JSON.stringify(c),'keys',a.keys,'bytes',a.bytes,'median',q(.5),'p90',q(.9),'p99',q(.99));
 if(c.seg)console.log(seg.join(' '));
}
