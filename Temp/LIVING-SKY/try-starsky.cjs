const { STARSKY: S, FIELD, LAYOUT } = require('./wisps-load.cjs');
if (process.env.NORM) S.FARSKY.norm = +process.env.NORM; if (process.env.GAIN) S.FARSKY.gain = +process.env.GAIN;
if (process.env.CURVE) S.FARSKY.curve = +process.env.CURVE;
const R = LAYOUT.RADIUS.spiral;
let a = 12345; const rnd = () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const N = 7200, dirs = new Float64Array(N * 3);
for (let n = 0; n < N; n++) { const z = rnd() * 2 - 1, p = rnd() * 6.2832, r = Math.sqrt(1 - z * z); dirs[n*3] = r * Math.cos(p); dirs[n*3+1] = z; dirs[n*3+2] = r * Math.sin(p); }
const seed = 1998;
const f = FIELD.fieldFor('spiral', seed, R, 'young');
const sky = (x, y, z, field = f, rad = R) => { const s = S.makeSky(7, dirs, N); S.stepSky(s, { x, y, z, radius: rad, field, share: 1, outside: 0, snap: true }); return s; };
const stat = (s, label) => {
  let near = 0, far = 0;
  for (let n = 0; n < N; n++) { const lat = Math.asin(dirs[n*3+1]) * 180 / Math.PI; if (s.light[n] > 0.5) { if (Math.abs(lat) < 15) near++; if (Math.abs(lat) > 50) far++; } }
  console.log(label, 'lit', s.lit, 'band15', near, 'off50', far);
};
for (const rr of [0.15, 0.5, 0.9, 1.05]) stat(sky(rr * R, 0, 0), 'at ' + rr + 'R');
{ const s = sky(1.05 * R, 0, 0); let o = 0, i = 0; for (let n = 0; n < N; n++) if (s.light[n] > 0.5) (dirs[n*3] > 0 ? o++ : i++); console.log('1.05R out', o, 'in', i); }
for (const sd of [1998, 7, 21]) { const ff = FIELD.fieldFor('spiral', sd, R, 'young'); for (const ang of [0, 1.5, 3, 4.5]) { const s = sky(Math.cos(ang)*0.5*R, 0, Math.sin(ang)*0.5*R, ff); let near=0, far=0; for (let n=0;n<N;n++){ if (s.light[n]>0){const lat=Math.asin(dirs[n*3+1])*180/Math.PI; if(Math.abs(lat)<15)near++; if(Math.abs(lat)>50)far++;}} console.log(sd, ang, near, far, (near/Math.max(1,far)).toFixed(1)); } }
// flight
{ const s = S.makeSky(7, dirs, N); let prev = null, worstGain = 0, worstStep = 0; const steps = 200;
  for (let k = 0; k < steps; k++) { const x = (0.95 - 0.8*k/steps) * R; S.stepSky(s, { x, y: 0, z: 0, radius: R, field: f, share: 1, outside: 0 });
    if (prev) { let ch = 0; for (let n = 0; n < N; n++) ch = Math.max(ch, Math.abs(s.light[n]-prev[n])); worstStep = Math.max(worstStep, ch); worstGain = Math.max(worstGain, Math.abs(s.lit - prevLit)/Math.max(1,prevLit)); }
    prev = Float32Array.from(s.light); var prevLit = s.lit; }
  console.log('flight (dist', 0.8*R, ') worst light change', worstStep.toFixed(3), 'worst lit change', worstGain.toFixed(3), 'makes', s.makes); }
// dwarf
{ const fd = FIELD.fieldFor('dwarf', 5, LAYOUT.RADIUS.dwarf, 'young'); let m = 0; for (const p of [[0,0,0],[0.4,0,0],[0.3,0.2,0.3]]) { const s = sky(p[0]*1000,p[1]*1000,p[2]*1000, fd, LAYOUT.RADIUS.dwarf); m = Math.max(m, s.lit); console.log('dwarf', p, s.lit); } }
// heart gold
{ const s = sky(0.5*R,0,0); const idx=[]; for (let n=0;n<N;n++) if (s.light[n]>0 && dirs[n*3] < -0.9) idx.push(n); let g=0; for (const n of idx) if (s.tint[n]>0) g++; console.log('toward heart', idx.length, 'gold', g, 'tints', Math.min(...idx.map(n=>s.tint[n])).toFixed(2), Math.max(...idx.map(n=>s.tint[n])).toFixed(2)); const t2 = sky(0.5*R*Math.cos(1.5),0,0.5*R*Math.sin(1.5)); }
