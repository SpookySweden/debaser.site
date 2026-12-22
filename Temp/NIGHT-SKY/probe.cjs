// What is darker than the ground, and by which stage: BLOOM on and off.
const P = require('./pictures.cjs'); const p = P.SCENES[process.argv[2]]();
const B = P.L.of('starfieldplus/bloom.ts').BLOOM;
const lum = (c) => (c & 255) + ((c >>> 8) & 255) + ((c >>> 16) & 255);
const G = lum(p.env.ground);
for (const on of [true, false]) { B.on = on; P.LAW.on = true; for (let k = 0; k < 6; k += 1) { p.skip(1); p.draw(); } let zero = 0, dark = 0, all = 0; const seen = new Map(); for (const c of p.px) { if ((c & 0xffffff) === 0) { zero += 1; continue; } all += 1; if (lum(c) < G - 6) { dark += 1; const h = (c & 0xffffff).toString(16); seen.set(h, (seen.get(h) ?? 0) + 1); } } console.log('bloom', on, 'empty', zero, 'lit', all, 'darker than ground', dark, [...seen].sort((a, b) => b[1] - a[1]).slice(0, 6).join(' ')); }
console.log('ground', p.env.ground.toString(16), lum(p.env.ground));
