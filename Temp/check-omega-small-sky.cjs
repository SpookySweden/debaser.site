/**
 * THE SKY INSIDE A SMALL GALAXY (docs/lanes/the-sky/FEEDBACK.md, 26 December, 00:08Z, 2): grey blotches lay behind a world and round its sun, the even light under the band's points with the dust as holes in it.
 *   1 in the six views round one from three places in each of two small galaxies, that light is brighter than 4 of 255 in at most 3 in 100 of the sky
 *   2 its points are the same ones, as many as before
 *   3 a spiral's sky has all of its even light, as it was: its table says 1, from every place asked
 * Run: node Temp/check-omega-small-sky.cjs [--picture <file.png>]       --plants: each planted fault must be caught
 */
const assert = require('node:assert/strict'), path = require('node:path'), { spawnSync } = require('node:child_process'), { loader } = require('./no-hitch/kit.cjs');
const ROOT = path.join(__dirname, '..'), MAKE = 'starfieldplus/band-make.ts', opt = (n) => { const i = process.argv.indexOf(n); return i < 0 ? null : process.argv[i + 1]; };
const PLANTS = { even: [MAKE, "=== 'dwarf' ? evenOf(band.old, band.eye) : 1", "=== 'dwarf' ? 1 : 1", '1'], unheard: ['starfieldplus/sky-band.ts', 'LINE.most * share * sky.even', 'LINE.most * share', '1'], points: [MAKE, 'grains: band.bins.map(byNeed), even', "grains: band.bins.map((one) => byNeed((field as { readonly kind?: string }).kind === 'dwarf' ? one.slice(0, 6) : one)), even", '2'], all: [MAKE, "=== 'dwarf' ? evenOf(band.old, band.eye) : 1", "=== 'dwarf' ? evenOf(band.old, band.eye) : 0.9", '3'] };
if (process.argv.includes('--plants')) { let bad = 0; for (const [name, p] of Object.entries(PLANTS)) { const r = spawnSync(process.execPath, [__filename, '--plant', name], { encoding: 'utf8' }), ok = r.stderr.includes(`ERR_ASSERTION]: ${p[3]} `); bad += ok ? 0 : 1; console.log(`${ok ? 'caught' : 'MISSED'} ${name}: ${(/ERR_ASSERTION\]: (.*)/.exec(r.stderr)?.[1] ?? r.stdout + r.stderr.slice(0, 300)).slice(0, 140)}`); } process.exit(bad); }
const sides = [opt('--plant') === null ? [] : [PLANTS[opt('--plant')].slice(0, 3)], [PLANTS.even.slice(0, 3)]].map((plants) => { const L = loader(ROOT, plants); return { M: L(MAKE), F: L('cyclical/field.ts'), B: L('starfieldplus/sky-band.ts'), D: L('starfieldplus/system-dust.ts') }; });
const make = ({ M, F }, kind, seed, radius, [x, y]) => { const work = M.skySteps(F.fieldFor(kind, seed, radius, 'burning'), radius, x * radius, y * radius, 0, 0.5); let s = work.next(); while (!s.done) s = work.next(); return s.value; };
const w = 300, h = 300, VIEWS = [[1, 0, 0, 0, 0, 1, 0, 1, 0], [-1, 0, 0, 0, 0, -1, 0, 1, 0], [0, 0, 1, -1, 0, 0, 0, 1, 0], [0, 0, -1, 1, 0, 0, 0, 1, 0], [0, 1, 0, 1, 0, 0, 0, 0, -1], [0, -1, 0, 1, 0, 0, 0, 0, 1]];
const light = ({ B, D }, sky, [fx, fy, fz, rx, ry, rz, ux, uy, uz]) => { const sheet = D.faintSheet(null, w, h), band = B.newBand(); for (const c of [sheet.r, sheet.g, sheet.b]) c.fill(0); B.bandInto(sheet, band, sky, { fx, fy, fz, rx, ry, rz, ux, uy, uz, focal: w / 2, x: 0, y: 0, z: 0 }, w, h, 1, 0xc8d8ff, 0xffd8c8); return sheet; };
const many = (sky) => sky.grains.reduce((s, g) => s + g.length / 6, 0), bright = (sheets) => { let n = 0, all = 0; for (const s of sheets) for (let i = 0; i < s.r.length; i += 1) { all += 1; if ((s.r[i] + s.g[i] + s.b[i]) / 3 > 4) n += 1; } return (100 * n) / all; };
let most = 0, was = 0, rolls = [];
for (const seed of [11, 77]) for (const at of [[0.5, 0], [0.75, 0.04], [0.3, 0.02]]) {
  const [now, old] = sides.map((s) => make(s, 'dwarf', seed, 900, at)), [a, b] = [VIEWS.map((v) => light(sides[0], now, v)), VIEWS.map((v) => light(sides[1], old, v))];
  most = Math.max(most, bright(a)); was = Math.max(was, bright(b)); rolls.push([a, b]);
  assert.equal(many(now), many(old), `2 ${many(now)} points where there were ${many(old)}`);
}
assert.ok(was > 15, `0 the fault isn't there without the law (${was.toFixed(1)} in 100): this proves nothing`);
assert.ok(most <= 3, `1 the even light lies over ${most.toFixed(1)} in 100 of a small galaxy's sky (without the law ${was.toFixed(1)})`);
for (const seed of [11, 77]) for (const at of [[0.5, 0], [0.12, 0], [0.8, 0.05]]) { const s = make(sides[0], 'spiral', seed, 2000, at); assert.equal(s.even, 1, `3 a spiral's even light is ${s.even.toFixed(2)} of what it was`); }
if (opt('--picture')) { const { png } = require('./hearth/kit.cjs'), [a, b] = rolls[2], px = new Uint32Array(4 * w * 2 * h).fill(0xff050703); [b, a].forEach((l, row) => l.slice(0, 4).forEach((s, k) => { for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) { const i = Math.min(s.down - 1, (y / s.tile) | 0) * s.across + Math.min(s.across - 1, (x / s.tile) | 0), of = (c, g) => Math.min(255, g + 2 * c[i]); px[(row * h + y) * 4 * w + k * w + x] = 0xff000000 | of(s.r, 3) | (of(s.g, 7) << 8) | (of(s.b, 5) << 16); } })); png(opt('--picture'), px, 4 * w, 2 * h); }
console.log(`ok   the even light over at most ${most.toFixed(1)} in 100 of a small galaxy's sky, ${was.toFixed(1)} without the law; the same points; a spiral's as it was`);
