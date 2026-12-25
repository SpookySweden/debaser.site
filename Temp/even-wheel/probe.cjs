const { side } = require('../no-hitch/kit.cjs');
const t0=Date.now(); const T=()=>((Date.now()-t0)/1000).toFixed(1);
let tick=0; performance.now=()=>(tick+=0.01);
const me = side(process.argv[2]||'.', {});
console.log(T(),'init');
for (let k=0;k<5;k++) me.picture(); console.log(T(),'5 pictures');
me.point(192,108);
let lastR='';
for (let k=0;k<2600;k++){ if(k%30===0) me.act('wheel-in'); me.picture();
 const s=me.state,g=s.galaxy,v=g&&g.visit,r=s.rung+(v?` p${v.planet} spot${v.spot?1:0} arr${v.arrive.toFixed(2)} terr${v.terrain?1:0}`:'');
 if(k%60===0||r!==lastR) console.log(T(),k,r,'z',s.cosmos.root.cam.z.toFixed(2),v?`shown ${v.shown.toExponential(3)} zoom ${v.zoom.toExponential(3)}`:'',v&&v.terrain?`lh ${v.terrain.c.lh.toFixed(3)}`:''); lastR=r;
}
