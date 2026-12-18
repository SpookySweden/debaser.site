const fs=require('fs'),path=require('path'),ts=require('typescript');
const DIR=path.join(__dirname,'..','..','app','lib','backdrops','cyclical');
const cache=new Map();
function load(file,dir){if(cache.has(file))return cache.get(file).exports;const js=ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText;const mod={exports:{}};cache.set(file,mod);const req=(id)=>{if(!id.startsWith('.'))return require(id);const t=path.resolve(dir,id)+'.ts';return load(t,path.dirname(t));};new Function('module','exports','require',js)(mod,mod.exports,req);return mod.exports;}
const T=load(path.join(DIR,'tide.ts'),DIR);
const R=2200;const d={mass:1,radius:R,turn:1,tilt:0,bearing:0,seed:5};
const SW=T.swingPath({a:{mass:1,radius:R},b:{mass:1,radius:R},sense:1});
const plan=T.keyPlan(SW,d);
console.log('keys',plan.f.length,'end',plan.end, plan.f.map(x=>x.toFixed(4)).join(' '));
const mk=(pl)=>{const it=T.makeTide(d,{...d,seed:6},SW.path,SW.length,pl,1e9,[]);for(;;){const r=it.next();if(r.done)return r.value;}};
const t0=Date.now;const a=mk(plan);const b=mk(T.refinePlan(plan));
const o=[0,0,0],e=[0,0,0];
for(let k=0;k<a.keys;k++){let w=0,wi=-1;for(let i=0;i<1536;i+=13){T.keyOf(b,0,2*k,i,o);T.keyOf(a,0,k,i,e);const x=Math.hypot(o[0]-e[0],o[1]-e[1],o[2]-e[2]);if(x>w){w=x;wi=i;}}console.log(k,plan.f[k].toFixed(4),w.toFixed(3),wi);}
const sa=a.sides[0],sb=b.sides[0];
for(const k of [15,16,17]){for(const tr of [21,23]){const ia=(k*sa.tracks+tr)*3,ib=(2*k*sb.tracks+tr)*3;console.log('twin k',k,'ring',tr,[0,1,2].map(j=>(sb.twin[ib+j]-sa.twin[ia+j]).toExponential(2)).join(' '));}
 const i=1378;const x=k*sa.count+i,y=2*k*sb.count+i;console.log(' star dr',sa.dr[x],sb.dr[y],'dy',sa.dy[x],sb.dy[y],'dpsi',sa.dpsi[x],sb.dpsi[y]);}
