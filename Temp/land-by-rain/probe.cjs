const { load, worldOf, growAt, grow, spots, within, placeOf, heightAt, printPiece } = require('./lib.cjs');
const [kind='temperate', nth='11'] = process.argv.slice(2);
const L = load(); const w = worldOf(L, kind, +nth); const B=L.ball, P=L.pieces;
for (let r=0;r<2;r++){const t0=performance.now(); var world = P.whole(P.worldSteps(w)); console.log('world', (performance.now()-t0).toFixed(0),'ms, highest', Math.max(...world.h).toFixed(2));}
const land = P.makeLand(w); land.world = world; const qs = spots(L, land, 3);
{ let n=0,flip=0; for (let c=0;c<world.h.length;c++){n++; if((world.h[c]<=0)!==(world.own[c]<=0)) flip++;} console.log('coast flips', flip,'of',n); }
for (const q of qs) for (const l of [1,2,3]) { for (const o of P.parentsOf(B.pieceAt(l,...q))) grow(L,land,o); const n0=land.kept.size; const t=performance.now(); const p=growAt(L,land,l,q); const ms=performance.now()-t; console.log(B.NAMES[l], ms.toFixed(0),'ms', 'new', land.kept.size-n0,'doors',p.doors, printPiece(p));
 // joint
 const p0=B.whereIs(p.name); let worst=0,sum=0,cnt=0; const nb=growAt(L,land,l,placeOf(L,p.name,B.EDGE+B.CORE+2,B.EDGE+64)); for(let k=2;k<126;k++){const z=placeOf(L,p.name,B.EDGE+B.CORE,B.EDGE+k); const [u,v]=within(L,nb.name,z); const a=L.grid.read(p.h,B.KEEPS,B.EDGE+B.CORE,B.EDGE+k), b=L.grid.read(nb.h,B.KEEPS,u,v); if(a<=0&&b<=0)continue; const d=Math.abs(a-b); sum+=d;cnt++;worst=Math.max(worst,d);} console.log('  joint mean',(sum/Math.max(1,cnt)).toFixed(4),'worst',worst.toFixed(4),cnt);
}
