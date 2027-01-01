/* A DEAD SUN'S LIGHT ON THE CLOUD IT STANDS IN: a real pair out of a galaxy's book, the cloud as it is on the site beside the same with its bare heart shining, from two sides. Drawn by the clouds' own code; the site has none of it.
     node Temp/SHELL-LIGHT/still.cjs <out.png> <which galaxy> <sun> <cloud's seed>
   HOW BRIGHT, by cause: a bare heart shines by its weight (Paczynski: 59,250 Suns for each Sun of ember over 0.522), and the ember's weight is the book's (`emberOf`). A cloud's own lamps give 0.076 for a sun like ours and 1.14 for one of 8.4,
   the hottest there is, whose light is 1,700 Suns: so a lamp gives 0.076 times its light to the power 0.364, and so does this one. */
'use strict';
const path = require('node:path'), sharp = require('sharp'), { loader } = require('../NEBULAE/loader.cjs'), { home, ROOT } = require('../NEBULAE/fly.cjs'), { dyes } = require('../NEBULAE/png.cjs');
const [out, which, sun, seed] = [process.argv[2], ...process.argv.slice(3).map(Number)], [W, H, BIG] = [560, 330, 2];
const L = loader(ROOT), p = home(L, { w: 228, h: 128, minute: 24, cycle: 60, which }), g = p.sky(), N = L.of('cyclical/nebula-deal.ts'), B = L.of('cyclical/book.ts'), NOW = L.of('starfieldplus/sun-now.ts'), HU = L.of('cyclical/nebula-hookup.ts');
for (let k = 0; k < 400 && NOW.livedBy(g) === null; k += 1) p.step();
const { book } = NOW.livedBy(g), map = g.portrait.field, fate = L.of('cyclical/fate.ts').fateOf(p.state.phase.life.fate), field = L.of('cyclical/field.ts').fieldFor(map.kind, map.seed, map.radius, 'young');
const gas = L.of('cyclical/purse.ts').gasByBook(book, g.systems, fate, field), all = N.allOf(g.systems, gas, map.seed, B.livesOf(book));
// Its shell let go of and lit through (`sun-now.ts` lights).
const f = (book.dies[sun] + NOW.SUN_NOW.lights) / B.STEPS, n = N.standingAt(all, g.systems, gas, f).find((c) => c.seed === seed); if (n === undefined) throw new Error('that cloud does not stand then');
const now = NOW.sunNow(book, sun, f), s = g.systems[sun], ember = B.emberOf(book.mass[sun] / 1000), suns = Math.max(1000, 59250 * (ember - 0.522)), crowd = (k) => n.kind === 'birth' && k === n.sun;
const others = n.suns.filter((k) => k !== sun), lamps = others.map((k) => HU.lampOf(crowd(k) ? { ...g.systems[k], heat: 1 } : g.systems[k], n)), on = others.map((k) => crowd(k) || (book.born[k] >= 0 && book.born[k] <= f * B.STEPS && book.dies[k] > f * B.STEPS));
const like = HU.lampOf({ ...s, heat: 1 }, n), heart = { ...like, power: (like.power / 1.14) * 0.076 * suns ** 0.364 * now.light * now.bare };
console.log(`LIGHT galaxy ${which}, sun ${sun} of ${(book.mass[sun] / 1000).toFixed(2)}: ember ${ember.toFixed(3)}, ${suns.toFixed(0)} Suns, light ${now.light.toFixed(2)}, power ${heart.power.toFixed(2)} (the hottest lamp there ${like.power.toFixed(2)}); ${Math.hypot(heart.x, heart.y, heart.z).toFixed(2)} from the middle of ${n.kind} ${n.seed}, ${on.filter(Boolean).length} of its ${others.length} other suns shine, minute ${(f * 60).toFixed(1)}`);
const V = L.of('starfieldplus/nebula/volume.ts'), M = L.of('starfieldplus/nebula/makers.ts'), K = L.of('starfieldplus/nebula/kept.ts'), Y = L.of('seeing/layers.ts'), E = L.of('engine.ts');
const sky = HU.skyLightOn(n, n.kind === 'dark' ? g.systems : g.systems.filter((_, k) => !n.suns.includes(k)), map.radius), age = n.kind === 'dark' ? HU.frontAt(0) : HU.frontAt(n.age);
const made = V.finish(M.makeNebula({ kind: n.kind, seed: n.seed, along: n.along, long: n.long, thick: n.thick, dusty: Math.round(n.dusty * 8) / 8, lamps, sky, side: V.VOLUME_SIDE }));
const fresh = (v) => ({ ...v, lit: v.lit.slice(), torn: v.torn.slice(), hard: v.hard.slice(), falls: v.falls.slice(), ways: v.ways.slice(), bare: v.bare.slice(), age: -1 });
// (Its light on dust alone: `strong`, the suns that make a wall's skin glow, stays as it was. That, and the glow of the gas, is the second step.)
const before = { v: fresh(made), on }, after = { v: { ...fresh(made), lamps: [...lamps, heart] }, on: [...on, true] };
for (const c of [before, after]) V.finish(V.lightVolume(c.v, age, (k) => c.on[k]));
const D = dyes(), palette = Object.fromEntries(E.DYES.map((d) => [d, E.pixel(...D(d).map((q) => Math.round(q * 255)))])), ground = E.pixel(3, 7, 5), inks = { eye: Y.eyeOf('natural', palette), ground, expose: 1 };
const norm = (a) => { const l = Math.hypot(...a); return a.map((q) => q / l); }, focal = 0.9 * H;
function picture(c, eye) {
  const fw = norm(eye.map((q) => -q)), r = norm([fw[2], 0, -fw[0]]), u = [fw[1] * r[2] - fw[2] * r[1], fw[2] * r[0] - fw[0] * r[2], fw[0] * r[1] - fw[1] * r[0]], off = Math.hypot(...eye);
  const dots = Math.min(640, Math.round((2 * K.BALL * focal) / Math.sqrt(off * off - K.BALL ** 2))), tile = V.finish(K.paint([{ v: c.v, on: c.on, x: eye[0], y: eye[1], z: eye[2] }], K.outside(...eye, dots), inks, 1));
  const px = new Uint32Array(W * H), sheet = new Int32Array(W * H); let a = 12345; const random = () => ((a = (Math.imul(a, 1664525) + 1013904223) >>> 0) / 4294967296);
  for (let k = 0; k < (W * H) / 170; k += 1) { const at = Math.floor(random() * px.length), much = 60 + 180 * random() ** 4, warm = random(); px[at] = E.pixel(Math.round(much), Math.round(much * (0.8 + 0.15 * warm)), Math.round(much * (0.6 + 0.4 * warm))); }
  K.lay(sheet, W, H, { x: eye[0], y: eye[1], z: eye[2], fx: fw[0], fy: fw[1], fz: fw[2], rx: r[0], ry: r[1], rz: r[2], ux: u[0], uy: u[1], uz: u[2], focal }, [tile], ...eye, 0, 256, 0, 1, { light: 1, hides: 1, ground, big: 0, scattered: false });
  K.putSheet(px, sheet);
  const bytes = Buffer.alloc(W * H * 3); let light = 0; px.forEach((q0, k) => { const q = (q0 & 0xffffff) === 0 ? ground : q0; for (let i = 0; i < 3; i += 1) bytes[k * 3 + i] = (q >>> (8 * i)) & 255; light += ((q & 255) + ((q >>> 8) & 255) + ((q >>> 16) & 255)) / 3; });
  // (Where the dead sun stands.)
  const d = [heart.x - eye[0], heart.y - eye[1], heart.z - eye[2]], z = d[0] * fw[0] + d[1] * fw[1] + d[2] * fw[2], at = [W / 2 + ((d[0] * r[0] + d[1] * r[1] + d[2] * r[2]) / z) * focal, H / 2 - ((d[0] * u[0] + d[1] * u[1] + d[2] * u[2]) / z) * focal];
  return { bytes, light: light / px.length, at };
}
(async () => {
  const toward = norm([heart.x, heart.y + 1e-3, heart.z]), turned = (deg) => { const a = (deg * Math.PI) / 180, q = [toward[0] * Math.cos(a) - toward[2] * Math.sin(a), 0.25, toward[0] * Math.sin(a) + toward[2] * Math.cos(a)]; return norm(q).map((x) => x * 1.9); };
  const parts = [], [GAP, TOP] = [16, 64], label = (t, x, y, size = 34) => parts.push({ input: Buffer.from(`<svg width="1100" height="60"><text x="0" y="42" font-family="DejaVu Sans, sans-serif" font-weight="bold" font-size="${size}" fill="#f4f0e6">${t}</text></svg>`), left: x, top: y });
  label('NOW', 8, 4); label('WITH THE DEAD SUN&#8217;S LIGHT', W * BIG + GAP + 8, 4);
  for (const [row, [words, deg]] of [['FROM ITS SIDE', 50], ['FROM ACROSS', 130]].entries()) for (const [col, c] of [before, after].entries()) {
    const { bytes, light, at } = picture(c, turned(deg)), [left, top] = [col * (W * BIG + GAP), TOP + row * (H * BIG + GAP)];
    parts.push({ input: await sharp(bytes, { raw: { width: W, height: H, channels: 3 } }).resize(W * BIG, H * BIG, { kernel: 'nearest' }).png().toBuffer(), left, top }); if (col === 0) label(words, left + 12, top + 6, 26);
    const [x, y] = at.map((q) => Math.round(q * BIG)); if (x > 14 && y > 14 && x < W * BIG - 14 && y < H * BIG - 14) parts.push({ input: Buffer.from('<svg width="28" height="28"><circle cx="14" cy="14" r="11" fill="none" stroke="#f4f0e6" stroke-width="2"/></svg>'), left: left + x - 14, top: top + y - 14 });
    console.log(`LIGHT   ${words}, ${col === 0 ? 'now' : 'with it'}: ${light.toFixed(2)} of 255 on the whole picture`);
  }
  await sharp({ create: { width: 2 * W * BIG + GAP, height: TOP + 2 * (H * BIG + GAP), channels: 3, background: '#0a0b0d' } }).composite(parts).png().toFile(out); process.exit(0);
})();
