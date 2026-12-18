const fs=require('fs'),path=require('path'),ts=require('typescript');
const DIR=path.join(__dirname,'..','..','app','lib','backdrops','cyclical');
const cache=new Map();
function load(file,dir){if(cache.has(file))return cache.get(file).exports;const js=ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText;const mod={exports:{}};cache.set(file,mod);const req=(id)=>{if(!id.startsWith('.'))return require(id);const t=path.resolve(dir,id)+'.ts';return load(t,path.dirname(t));};new Function('module','exports','require',js)(mod,mod.exports,req);return mod.exports;}
const T=load(path.join(DIR,'tide.ts'),DIR);
const R=2200;const d={mass:1,radius:R,turn:1,tilt:0,bearing:0,seed:5};
const SW=T.swingPath({a:{mass:1,radius:R},b:{mass:1,radius:R},sense:1});
const mk=(pl)=>{const it=T.makeTide(d,{...d,seed:6},SW.path,SW.length,pl,1e9,[]);for(;;){const r=it.next();if(r.done)return r.value;}};
for(const c of JSON.parse(process.argv[2])){
 const plan=T.keyPlan(SW,d,c);const a=mk(plan);const b=mk(T.refinePlan(plan));
 const s=a.sides[0];const o=[0,0,0],e=[0,0,0];const g=[[],[],[],[]];const gw=[[],[],[],[]];
 const half=0.5*T.outerTurn(d)/SW.length;
 for(let k=0;k<a.keys-1;k++){const inWin=[SW.moments.pass1,SW.moments.pass2].some(p=>a.f[k]>=p-half-1e-9&&a.f[k+1]<=p+half+1e-9);for(let i=0;i<1536;i+=3){const ring=Math.floor(i/T.TIDE.round);if(Math.abs(s.dr[k*s.count+i])===32767||Math.abs(s.dr[(k+1)*s.count+i])===32767)continue;T.tideAt(a,b.f[2*k+1],0,s.ringR[ring],s.theta0[i],o);T.keyOf(b,0,2*k+1,i,e);(inWin?gw:g)[Math.floor(ring/6)].push(Math.hypot(o[0]-e[0],o[1]-e[1],o[2]-e[2])/R);}}
 const f=(x)=>{x.sort((p,q)=>p-q);return x.length?`${(x[x.length>>1]*100).toFixed(1)}/${(x[Math.floor(x.length*.9)]*100).toFixed(0)}/${(x[Math.floor(x.length*.99)]*100).toFixed(0)}`:'-';};
 console.log(JSON.stringify(c),a.keys,'rings 0-5,6-11,12-17,18-23 (median/p90/p99 %R)  windows:',gw.map(f).join('  '),' | between+after+approach:',g.map(f).join('  '));
}
