const { STARSKY: S, FIELD, LAYOUT } = require('./wisps-load.cjs');
const R = LAYOUT.RADIUS.spiral;
let a = 12345; const rnd = () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const N = 7200, dirs = new Float64Array(N * 3);
for (let n = 0; n < N; n++) { const z = rnd() * 2 - 1, p = rnd() * 6.2832, r = Math.sqrt(1 - z * z); dirs[n*3] = r * Math.cos(p); dirs[n*3+1] = z; dirs[n*3+2] = r * Math.sin(p); }
const f = FIELD.fieldFor('spiral', 1998, R, 'young');
const s = S.makeSky(7, dirs, N); let pl = null, pw = null;
const row = [];
for (let k = 0; k < 200; k++) { const x = (0.95 - 0.8*k/200) * R; S.stepSky(s, { x, y: 0, z: 0, radius: R, field: f, share: 1, outside: 0 });
  let sum = 0; for (let n=0;n<N;n++) sum += s.light[n];
  if (pl !== null) row.push([k, s.lit, ((s.lit-pl)/pl*100).toFixed(1), ((sum-pw)/pw*100).toFixed(1)].join(' '));
  pl = s.lit; pw = sum; }
console.log(row.filter((_, i) => i % 6 === 0).join('\n'));
{ for (const spd of [1760, 2000]) { const s2 = S.makeSky(7, dirs, N); let pl=0, pw=0, p5=0, mx=[0,0,0,0], worst=0, pr=null;
  for (let k=0;k<200;k++){ const x=(0.95*R) - spd*k/200; S.stepSky(s2,{x,y:0,z:0,radius:R,field:f,share:1,outside:0});
   let sum=0, c5=0, ch=0; for(let n=0;n<N;n++){sum+=s2.light[n]; if(s2.light[n]>0.5)c5++; if(pr) ch=Math.max(ch,Math.abs(s2.light[n]-pr[n]));}
   if(k>2){ mx[0]=Math.max(mx[0],Math.abs(s2.lit-pl)/Math.max(100,pl)); mx[1]=Math.max(mx[1],Math.abs(sum-pw)/pw); mx[2]=Math.max(mx[2],Math.abs(c5-p5)/Math.max(100,p5)); worst=Math.max(worst,ch);} pl=s2.lit; pw=sum; p5=c5; pr=Float32Array.from(s2.light); }
  console.log('spd', spd, 'lit>0', mx[0].toFixed(3), 'sum', mx[1].toFixed(3), 'lit>.5', mx[2].toFixed(3), 'worst star', worst.toFixed(3)); } }
