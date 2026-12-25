/** Trying (the judge's): heart sooner small, births' fields only from far, dark clouds torn and close. node Temp/arms/try.cjs a|b|c|none */
const fs = require('fs');
const V0 = { a: { heart: [0.5, 0.15], from: 0.2, full: 0.9, fold: 2.9, off: 0, wide: [0.24, 0.24], step: 1.05 }, b: { heart: [0.5, 0.15], from: 0.3, full: 1.1, fold: 3.6, off: 0.1, wide: [0.32, 0.26], step: 0.9 }, c: { heart: [0.6, 0.2], from: 0.3, full: 1.1, fold: 4.4, off: 0.1, wide: [0.42, 0.3], step: 0.8 } };
V0.d = { ...V0.a, rim: [40, 21, 19] };
V0.e = { ...V0.a, rim: [40, 21, 19], inner: 1.6 };
V0.f = { ...V0.a, rim: [58, 30, 26], inner: 2.1, fold: 3.2 };
V0.g = { ...V0.a, inner: 1.6, rim: [18, 10, 9], red: true };
V0.h = { ...V0.a, inner: 1.6, red: true };
const V = V0[process.argv[2]];
const E = (f, rs) => { let t = fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n'); for (const [a, b] of rs) { const n = t.split(a).length - 1; if (n !== 1) throw new Error(`${f}: ${a.slice(0, 60)} x${n}`); t = t.replace(a, () => b); } fs.writeFileSync(f, t); };
if (V) {
  const D = 'app/lib/backdrops/starfieldplus/', f = (n) => `${Number.isInteger(n) ? n.toFixed(1) : n}f`;
  E(D + 'posts-haze.ts', [['HEART_HIGH: Two = [0.3, 0.1]', `HEART_HIGH: Two = [${V.heart}]`]]);
  E('Temp/posts/haze.c', [['MUL(clear, MUL(far_, far_))', `MUL(clear, ({ const V ff_ = clamp01(MUL(SUB(mid, F(${f(V.from)})), F(1 / (${f(V.full)} - ${f(V.from)})))); MUL(ff_, ff_); }))`]]);
  E('Temp/arms/clouds.c', [['(lit ? 2.05f : 2.3f)', `(lit ? 2.05f : ${f(V.fold)})`], ['F(lit ? -0.3f : -0.1f)', `F(lit ? -0.3f : ${f(V.off)})`]]);
  if (V.rim) E('Temp/arms/clouds.c', [['hid = SUB(F(1), t);', 'hid = SUB(F(1), t), thin1_ = MUL(MUL(hid, t), F(4)), thin_ = STEPS(MUL(thin1_, thin1_)); /* (Where a cloud is thin the light of the suns behind browns in it: its body, and no black pad.) */ static const f32 BROWN[3] = {' + V.rim.map(f).join(', ') + '};'], ['ADD(MUL(r, F(P[19 + k])), MUL(b, F(P[22 + k])))', 'ADD(ADD(MUL(r, F(P[19 + k])), MUL(b, F(P[22 + k]))), MUL(thin_, F(BROWN[k])))']]);
  if (V.red) E('Temp/arms/clouds.c', [['hid = SUB(F(1), t)', 'hid = SUB(F(1), t), through[3] = {MUL(F(0.5f), ADD(t, wasm_f32x4_sqrt(t))), t, MUL(F(0.5f), ADD(t, MUL(t, t)))} /* (Dust lets red through before blue: what shines behind it browns, and before black sky it is black.) */'], ['low)), t), MUL(hid', 'low)), through[k]), MUL(hid']]);
  if (V.inner) E('Temp/arms/clouds.c', [['smooth(0.1f, 0.95f, v[r])', `smooth(0.1f, ${f(V.inner)}, v[r])`]]);
  E(D + 'arms-clouds.ts', [['0.15 + 0.17 * thin', `${V.wide[0]} + ${V.wide[1]} * thin`], ['x += sx * a * 1.25', `x += sx * a * ${V.step}`], ['z += sz * a * 1.25', `z += sz * a * ${V.step}`]]);
}
console.log('TRY', process.argv[2], JSON.stringify(V));
