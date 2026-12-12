const { STARSKY: S, FIELD, LAYOUT } = require('./wisps-load.cjs');
const R = LAYOUT.RADIUS.spiral, RD = LAYOUT.RADIUS.dwarf, N = 7200;
let a = 12345; const rnd = () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const dirs = new Float64Array(N * 3);
for (let n = 0; n < N; n++) { const z = rnd() * 2 - 1, p = rnd() * 6.2832, r = Math.sqrt(1 - z * z); dirs[n*3] = r * Math.cos(p); dirs[n*3+1] = z; dirs[n*3+2] = r * Math.sin(p); }
const fresh = (x,y,z,f,rad) => { const s = S.makeSky(7, dirs, N); S.stepSky(s,{x,y,z,radius:rad,field:f,share:1,outside:0,snap:true}); return s.lit; };
for (const seed of [5, 11, 40]) { const f = FIELD.fieldFor('dwarf', seed, RD, 'young'); const row=[]; for (const ang of [0,2,4]) for (const rr of [0.3,0.5,0.8]) row.push(fresh(Math.cos(ang)*rr*RD,0,Math.sin(ang)*rr*RD,f,RD)); console.log('dwarf', seed, row.join(' ')); }
for (const seed of [1998,7,21]) { const f = FIELD.fieldFor('spiral', seed, R, 'young'); const row=[]; for (const ang of [0,1.5,3,4.5]) for (const rr of [0.5]) row.push(fresh(Math.cos(ang)*rr*R,0,Math.sin(ang)*rr*R,f,R)); console.log('spiral', seed, row.join(' ')); }
