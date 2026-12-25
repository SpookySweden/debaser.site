const { load, worldOf, growAt, grow, spots } = require('./lib.cjs'); const M=require('./measure.cjs');
const [kind='temperate', nth='11'] = process.argv.slice(2);
const L = load(); const w = worldOf(L, kind, +nth); const B=L.ball, P=L.pieces; const land=P.makeLand(w); land.world=P.whole(P.worldSteps(w));
const qs=spots(L,land,3); let line=`${kind} ${nth}: `;
for(const l of [1,2,3]){ let a=0,h=0; const lost=[]; for(const q of qs){const r=M.rivers(L,land,B.pieceAt(l,...q)); a+=r.all;h+=r.had; for(const [z,wa] of r.lost) lost.push(wa.toFixed(0));} line+=`${B.NAMES[l]} rivers ${h}/${a} ${lost.slice(0,12)} | `; }
console.log(line);
for(const l of [1,2]){ let n=0,d=0;const far=[]; const names=new Set(); for(let c=0;c<land.world.h.length&&names.size<6;c+=97){ const u=land.world.own[c]; if(u>0&&u<0.004) names.add(B.pieceAt(l,...land.world.at.subarray(c*3,c*3+3))); } for(const m of names){const r=M.coast(L,land,l,m); n+=r.all;d+=r.differ;far.push(...r.far);} far.sort((x,y)=>x-y); console.log('  coast',B.NAMES[l],names.size,'pieces differ',d,'of',n,'median',far[far.length>>1]?.toFixed(1),'95%',far[Math.floor(far.length*.95)]?.toFixed(1),'99%',far[Math.floor(far.length*.99)]?.toFixed(1),'worst',far.at(-1)?.toFixed(1)); }
for(const l of [1,2,3]){ const js=qs.flatMap(q=>M.joints(L,land,l,q)); console.log('  joints',B.NAMES[l],js.map(j=>j.mean.toFixed(4)+'/'+j.worst.toFixed(3)).join(' ')); }
