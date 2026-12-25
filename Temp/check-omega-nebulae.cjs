/*
 * NEBULAE (starfieldplus/nebula, cyclical/nebula-deal): lit only by suns that are there, cut by the suns that made them, there when the galaxy says.
 *   node Temp/check-omega-nebulae.cjs [--plant hollow|fizz|guess|light|shadow|early|lives|gas|rolled|short|flood|smother|near|page|mixed|smeared|lumps|stones|wall|crumbs|rows|bare|ball|flat]    each plant must turn it red
 */
const fs = require('node:fs'), os = require('node:os'), path = require('node:path');
const { loader } = require('./SPLIT-OMEGA/same-sky.cjs');
let ROOT = path.join(__dirname, '..');
const plant = process.argv.includes('--plant') ? process.argv[process.argv.indexOf('--plant') + 1] : null;
const PLANTS = {
  hollow: ['app/lib/backdrops/starfieldplus/nebula/march.ts', '  hollow: 0.2,', '  hollow: 0,'],
  fizz: ['app/lib/backdrops/starfieldplus/nebula/kept.ts', 'clear: 0.8,', 'clear: 0,'],
  guess: ['app/lib/backdrops/starfieldplus/nebula/kept.ts', 'const alike = (d: Float32Array, p: number, q: number): boolean => !(', 'const alike = (d: Float32Array, p: number, q: number): boolean => true || !('],
  light: ['app/lib/backdrops/starfieldplus/nebula/march.ts', '  const glows = (much: number, hard: number): void => {', '  sGlow += 0.01;\n  const glows = (much: number, hard: number): void => {'],
  shadow: ['app/lib/backdrops/starfieldplus/nebula/volume.ts', 'each(at, near + (next - near) * fr, r2);', 'each(at, spread ? 0.05 * r2 * Math.sqrt(r2) : near + (next - near) * fr, r2);'],
  lives: ['app/lib/backdrops/cyclical/nebula-deal.ts', 'from: life.born, to: crowd !== undefined ? life.born + lasts : Math.min(life.born + lasts, life.dies), lasts', 'from: lives.from + 0.1, to: lives.from + 0.1 + lasts, lasts'],
  gas: ['app/lib/backdrops/cyclical/nebula-deal.ts', 'gas.cold(m.x, 0, m.z, f) * Math.min(1, dusty * 4) < GATHERED', 'dusty <= 0'],
  rolled: ['app/lib/backdrops/cyclical/nebula-deal.ts', 'x: g.x, y: 0,', 'x: g.x + (own(n, 9) % 90), y: 0,'],
  short: ['app/lib/backdrops/cyclical/sun-lives.ts', 'slowed[k] === 1 ? Math.max(dies, lit + EATEN.lasts * EATEN.most) : dies', 'dies'],
  flood: ['app/lib/backdrops/starfieldplus/nebula/kept.ts', 'VEILED.light + (1 - VEILED.light) * drawnOff(off)', '1'],
  smother: ['app/lib/backdrops/starfieldplus/nebula/kept.ts', 'VEILED.hides + (1 - VEILED.hides) * drawnOff(off)', '1'],
  near: ['app/lib/backdrops/starfieldplus/nebula/march.ts', 'counts = (s * s) / (s * s + NEAR * NEAR);', 'counts = 1;'],
  mixed: ['app/lib/backdrops/starfieldplus/nebula/volume.ts', 'const rays = spread ? new Float32Array(room) : lightRays;', 'if (lightRays.length < room) lightRays = new Float32Array(room);\n  const rays = lightRays;'],
  smeared: ['app/lib/backdrops/starfieldplus/nebula/makers.ts', 'const fresh = 1 - smooth(', 'const fresh = 0 * smooth('],
  lumps: ['app/lib/backdrops/starfieldplus/nebula/makers.ts', 'const fresh = 1 - smooth(', 'const fresh = 1 - 0 * smooth('],
  stones: ['app/lib/backdrops/starfieldplus/nebula/makers.ts', '    const by = 1.6 * EDDY.finer;', '    const noise = (..._: number[]): number => 0.5;\n    const by = 1.6 * EDDY.finer;'],
  wall: ['app/lib/backdrops/starfieldplus/nebula/makers.ts', 'smooth(0.55, 0.95, off)', 'smooth(0.72, 0.98, off)'],
  page: ['app/lib/backdrops/starfieldplus/nebula/kept.ts', 'const second = onPage(mix(ground, hue, (Math.min(TONES, whole0 + 1) / TONES) * paled[at]), ground)', 'const second = mix(ground, hue, (Math.min(TONES, whole0 + 1) / TONES) * paled[at])'],
  rows: ['app/lib/backdrops/starfieldplus/nebula/kept.ts', 'const scattered = how.scattered === true;', 'const scattered = false;'],
  bare: ['app/lib/backdrops/starfieldplus/nebula/march.ts', 'SKYLIT = { much: 2000,', 'SKYLIT = { much: 0,'],
  ball: ['app/lib/backdrops/starfieldplus/nebula/march.ts', '  left: 0.09,', '  left: 1,'],
  flat: ['app/lib/backdrops/starfieldplus/nebula/march.ts', 'sided: 1.6 }', 'sided: 0 }'],
  crumbs: ['app/lib/backdrops/starfieldplus/nebula/kept.ts', 'jitter: 0 }', 'jitter: 0.4 }'],
  early: ['app/lib/backdrops/cyclical/nebula-deal.ts', 'if (f < m.from || f >= m.to) continue;', 'if (f >= m.to) continue;'],
};
if (plant !== null) {
  const [file, from, to] = PLANTS[plant];
  const copy = fs.mkdtempSync(path.join(os.tmpdir(), 'nebulae-plant-'));
  fs.cpSync(path.join(ROOT, 'app', 'lib'), path.join(copy, 'app', 'lib'), { recursive: true });
  const s = fs.readFileSync(path.join(copy, file), 'utf8').replace(/\r\n/g, '\n');
  if (s.split(from).length !== 2) throw new Error('the plant finds no place: ' + plant);
  fs.writeFileSync(path.join(copy, file), s.replace(from, () => to));
  ROOT = copy;
  process.on('exit', () => fs.rmSync(copy, { recursive: true, force: true }));
}
const L = loader(ROOT);
const V = L.of('starfieldplus/nebula/volume.ts'), M = L.of('starfieldplus/nebula/makers.ts'), K = L.of('starfieldplus/nebula/march.ts');
const N = L.of('cyclical/nebula-deal.ts'), S = L.of('cyclical/structure.ts'), P = L.of('cyclical/places.ts');
let bad = 0;
const ok = (good, said) => { if (!good) bad += 1; console.log(`${good ? 'ok  ' : 'FAIL'} ${said}`); };
const told = K.newTold();
const sumOf = (what) => told.slab.slice(0, told.n).reduce((q, s) => q + what(s), 0);
/** All the light a nebula sends to an eye standing off it. */
const lightOf = (v, on) => { let sum = 0; for (let j = -12; j <= 12; j += 1) for (let i = -12; i <= 12; i += 1) { const l = Math.hypot(i / 14, j / 14, 1.7); K.look(v, on, 0, 0, -1.7, i / 14 / l, j / 14 / l, 1.7 / l, 0.5, told); sum += sumOf((s) => s.glow + s.dust * s.lit * 0.001); } return sum; };
const lamp = (x, y, z, heat) => ({ x, y, z, heat, power: 1 });
const side = 48;
for (const [kind, seed, heat] of [['birth', 3, 0.95], ['birth', 8, 0.8], ['reflection', 5, 0.6], ['planetary', 5, 1]]) {
  const v = V.finish(M.makeNebula({ kind, seed, along: 0.5, lamps: [lamp(kind === 'planetary' ? 0 : 0.12, kind === 'planetary' ? 0 : 0.2, 0, heat)], waist: 4, side }));
  V.finish(V.lightVolume(v, 0.5));
  const lit = lightOf(v, [true]);
  V.finish(V.lightVolume(v, 0.5, () => false));
  const dark = lightOf(v, [false]);
  ok(lit > 5 && dark === 0, `${kind} ${seed}: ${lit.toFixed(1)} of light with its sun on, ${dark.toFixed(3)} with it out`);
}
{ const v = V.finish(M.makeNebula({ kind: 'dark', seed: 4, along: 0.5, lamps: [], side })); V.finish(V.lightVolume(v, 0.5)); const l = lightOf(v, []); let hid = 0; K.look(v, [], 0, 0, -1.7, 0, 0, 1, 0.5, told); hid = 1 - Math.exp(-0.921 * sumOf((s) => s.dust)); ok(l === 0 && hid > 0.5, `dark 4: ${l} of light, and its middle hides ${(hid * 100).toFixed(0)}% of what is behind it`); }
// Pillars: cold gas that has open gas beside it goes on away from the sun more than it goes on sideways; wherever the sun is put. (Of 24 clouds: of three, as it was, up to one group in fifteen fell under 1.5 by chance with the clouds as they were before the mends.)
for (const [x, y, z] of [[0, 0.1, 0], [0.35, 0.2, -0.2], [-0.4, -0.1, 0.3]]) {
  let [along, across, count] = [0, 0, 0];
  for (let seed = 1; seed <= 24; seed += 1) {
    const v = V.finish(M.makeNebula({ kind: 'birth', seed, along: 0.5, lamps: [lamp(x, y, z, 0.95)], side }));
    const [there, front] = [V.plainly(v, false), V.plainly(v, true)];
    const cold = (a, b, c) => Number(V.sample(there, side, a, b, c) > 0.004 && V.coldOf(V.sample(front, side, a, b, c), 0.5) > 0.5);
    for (let n = 0; n < 40000; n += 1) {
      const [a, b, c] = [V.noise(n * 1.7, 1.3, 9.1) * 2 - 1, V.noise(3.3, n * 1.3, 2.2) * 2 - 1, V.noise(5.5, 7.7, n * 1.9) * 2 - 1].map((q) => q * 0.75);
      const d = [a - x, b - y, c - z], r = Math.hypot(...d);
      if (r < 0.2 || r > 0.7 || cold(a, b, c) === 0) continue;
      const u = d.map((q) => q / r), h = Math.abs(u[1]) < 0.8 ? [0, 1, 0] : [1, 0, 0];
      const s = [u[1] * h[2] - u[2] * h[1], u[2] * h[0] - u[0] * h[2], u[0] * h[1] - u[1] * h[0]], l = Math.hypot(...s), w = 0.14;
      const [p, q] = [cold(a + (s[0] / l) * w, b + (s[1] / l) * w, c + (s[2] / l) * w), cold(a - (s[0] / l) * w, b - (s[1] / l) * w, c - (s[2] / l) * w)];
      if (p + q === 2) continue;
      count += 1; across += (p + q) / 2; along += cold(a + u[0] * w, b + u[1] * w, c + u[2] * w);
    }
  }
  ok(count > 200 && along > across * 1.7, `sun at ${x}, ${y}, ${z}: cold gas with open gas beside it goes on away from the sun ${((100 * along) / count).toFixed(0)}% of the time, sideways ${((100 * across) / count).toFixed(0)}% (${count} places)`);
}
// A sun too cool to strip gas makes none glow; its dust is lit all the same.
{ const v = V.finish(M.makeNebula({ kind: 'reflection', seed: 5, along: 0.5, lamps: [lamp(0.12, 0.2, 0, 0.6)], side })); V.finish(V.lightVolume(v, 0.5)); let [glow, lit] = [0, 0]; for (let i = -10; i <= 10; i += 1) { const l = Math.hypot(i / 14, 1.7); K.look(v, [true], 0, 0, -1.7, i / 14 / l, 0, 1.7 / l, 0.5, told); glow += sumOf((s) => s.glow); lit += sumOf((s) => s.lit); } ok(glow === 0 && lit > 100, `beside a cooler sun: ${glow} of glow, its dust lit ${lit.toFixed(0)}`); }
{ // THE LAW OF DEPTH: in a cloud you are in a thin veil; from outside it is bright; and nothing jumps on the way.
  const KP = L.of('starfieldplus/nebula/kept.ts'), LY = L.of('seeing/layers.ts'), E = L.of('engine.ts'), palette = Object.fromEntries(E.DYES.map((name) => [name, 0xffffffff])), seen = KP.newSight();
  let [most, hides, far, jump, where] = [0, 0, 1, 0, ''];
  for (const layer of ['natural', 'gases', 'heat']) for (const [seed, age] of [[3, 0.12], [8, 0.4], [21, 0.7]]) {
    const inks = { eye: LY.eyeOf(layer, palette), ground: 0, expose: 1 }, v = V.finish(M.makeNebula({ kind: 'birth', seed, along: 0.5, lamps: [lamp(0.12, 0.2, 0, 0.95), lamp(-0.4, 0, 0.3, 0.8)], side }));
    V.finish(V.lightVolume(v, age));
    const at = (x, y, z, dx, dy, dz) => KP.sight([{ v, on: [true, true], x, y, z }], dx, dy, dz, 0.5, inks, 1, seen);
    // Standing in it, at five places, every way.
    for (const [x, y, z] of [[0, 0, 0], [0.4, 0, 0], [0, 0.3, -0.6], [-0.9, 0, 0.2], [0.1, 0.18, 0.05]]) for (let n = 0; n < 1500; n += 1) { const b = ((n + 0.5) / 1500) * 2 - 1, r = Math.sqrt(1 - b * b), t = n * 2.399963; at(x, y, z, r * Math.cos(t), b, r * Math.sin(t)); most = Math.max(most, seen.most); hides = Math.max(hides, seen.hides); }
    // Flown into, straight on, from three and a half of its sizes off to its middle: what one look at it takes in on the whole.
    const whole = []; let top = 0;
    for (let s = 0; s <= 70; s += 1) { const off = 3.5 - s * 0.05; let sum = 0; for (let j = -12; j <= 12; j += 1) for (let i = -20; i <= 20; i += 1) { const l = Math.hypot(i / 30, j / 30, 1); at(0, 0, -off, i / 30 / l, j / 30 / l, 1 / l); sum += seen.most / 1025; if (s === 0) top = Math.max(top, seen.most); } whole.push(sum); }
    far = Math.min(far, layer === 'gases' ? 1 : top);
    const best = Math.max(...whole);
    for (let s = 1; s < whole.length; s += 1) { const by = Math.abs(whole[s] - whole[s - 1]) / best; if (by > jump) [jump, where] = [by, `${layer}, cloud ${seed}, ${(3.5 - s * 0.05).toFixed(2)} off`]; }
  }
  // (30 and 50 till NEBULA LOOK, 2026-12-23: Luke wants walls and hollows round him in there, as bright as they are from outside, not a veil.)
  ok(most > 0.3 && most <= 0.8001, `standing in a cloud, whichever way you look, in every layer: never more than ${(most * 100).toFixed(0)}% of a full ink (80 allowed)`);
  ok(hides <= 0.9001, `and never more than ${(hides * 100).toFixed(0)}% of what is behind it hidden (90 allowed)`);
  ok(far > 0.6, `from three and a half of its sizes off its brightest edge is at least ${(far * 100).toFixed(0)}% of a full ink`);
  ok(jump < 0.12, `flown into from there to its middle, a twentieth of its size at a time: what you see never changes by more than ${(jump * 100).toFixed(1)}% of the most (${where})`);
  // The gas close by counts for little: the same lamp-lit gas a hair from the eye and far from it.
  const thin = V.finish(M.makeNebula({ kind: 'birth', seed: 3, along: 0.5, lamps: [lamp(0.12, 0.2, 0, 0.95)], side })); V.finish(V.lightVolume(thin, 0.4));
  const dustOver = (z) => { let sum = 0; for (let i = -10; i <= 10; i += 1) for (let j = -10; j <= 10; j += 1) { K.look(thin, [true], i / 14, j / 14, z, 0, 0, 1, 0.5, told); sum += sumOf((s) => s.dust); } return sum; };
  // (Of the same dust: from outside only what the front sweeps up is whole, `LOOK.left`, 2026-12-24, so that is laid aside here.)
  const kept = K.LOOK.left; K.LOOK.left = 1; const [close, away] = [dustOver(-1), dustOver(-6)]; K.LOOK.left = kept; ok(close < away * 0.93 && close > away * 0.2, `the same lines through it, begun at its skin and six sizes off: the first count ${((100 * close) / away).toFixed(0)}% of the second`);
}
{ // NEBULA LOOK (Luke, 2026-12-23: "it is a bit fizzled and messy"): the gas itself glows, all through its hollow; clear steps of tone; and what is not looked at is guessed only where it may be.
  const KP = L.of('starfieldplus/nebula/kept.ts'), LY = L.of('seeing/layers.ts'), E = L.of('engine.ts'), dye = require('./NEBULAE/png.cjs').dyes(), palette = Object.fromEntries(E.DYES.map((n) => [n, E.pixel(...dye(n).map((q) => Math.round(q * 255)))])), inks = { eye: LY.eyeOf('natural', palette), ground: E.pixel(3, 7, 5), expose: 1 };
  let [bright, cells, two, inked, off, looked, dots] = [0, 0, 0, 0, 0, 0, 0];
  for (const [seed, age] of [[3, 0.5], [8, 0.4], [21, 0.45]]) {
    const v = V.finish(M.makeNebula({ kind: 'birth', seed, along: 0.5, lamps: [lamp(0.1, 0.2, 0, 0.95), lamp(-0.35, -0.1, 0.2, 0.85)], side })); V.finish(V.lightVolume(v, age));
    const from = { v, on: [true, true], x: 0, y: 0.1, z: -1.9 }, f = KP.outside(0, 0.1, -1.9, 120), seen = KP.newSight(); KP.PAINTED.dots = KP.PAINTED.looked = 0;
    const t = V.finish(KP.paint([from], f, inks)); looked += KP.PAINTED.looked; dots += KP.PAINTED.dots;
    for (let j = 0; j < f.h; j += 1) for (let i = 0; i < f.w; i += 1) {
      const a = f.left + ((i + 0.5) / f.w) * f.wide, b = f.low + ((j + 0.5) / f.h) * f.high, l = Math.hypot(1, a, b), d = ['x', 'y', 'z'].map((q) => (f['n' + q] + f['r' + q] * a + f['u' + q] * b) / l), at = j * f.w + i;
      KP.sight([from], ...d, 0.2, inks, 1, seen); if (seen.most > 0.02 || seen.hides > 0.05) { cells += 1; K.look(v, [true, true], 0, 0.1, -1.9, ...d, 0.2, told); if (sumOf((s) => s.glow) > 0.4) bright += 1; }
      const share = t.under[at] >>> 24, ink = t.over[at] & 0xffffff; if (ink !== 0) { inked += 1; if (share > 8 && share < 247) two += 1; }
      const shown = share > 127 ? ink : t.under[at] & 0xffffff, all = Math.max(shown & 255, (shown >>> 8) & 255, shown >>> 16) / 255; if (Math.abs(all - (seen.most < KP.LEAST ? 7 / 255 : seen.most)) > 0.12) off += 1;
    }
  }
  ok(bright > cells * 0.25, `the gas glows through and through, not its skin alone: ${((100 * bright) / cells).toFixed(0)}% of what is seen of three clouds is gas that glows (25 asked)`);
  ok(two < inked * 0.3, `clear steps of tone: ${((100 * two) / inked).toFixed(0)}% of their dots are two tones by turns (30 allowed)`);
  ok(off < dots * 0.02 && looked < dots * 0.6, `${((100 * looked) / dots).toFixed(0)}% of the dots are looked at (60 allowed), and ${((100 * off) / dots).toFixed(1)}% are an eighth of a full ink off what a look would have shown (2 allowed)`);
}
{ // THE SMOKE ROUND YOU IS WHOLE (NEBULA LOOK, 2026-12-23): standing in two of the page's own clouds, the fine picture of what is before you has no crumbs: a dot unlike the most of those round it, where they are alike.
  const KP = L.of('starfieldplus/nebula/kept.ts'), LY = L.of('seeing/layers.ts'), E = L.of('engine.ts'), dye = require('./NEBULAE/png.cjs').dyes(), palette = Object.fromEntries(E.DYES.map((n) => [n, E.pixel(...dye(n).map((q) => Math.round(q * 255)))])), inks = { eye: LY.eyeOf('natural', palette), ground: E.pixel(3, 7, 5), expose: 1 };
  // (Its steps are as long as the page has them for the fine sky round you.)
  const long = Number(/round && !rough \? ([\d.]+) : 1/.exec(fs.readFileSync(path.join(ROOT, 'app/lib/backdrops/starfieldplus/nebula/live.ts'), 'utf8'))?.[1] ?? 1), said = [];
  const at = (q) => q.split(',').map(Number), lampsOf = (all) => all.split(';').map((one) => { const [x, y, z, heat, power] = at(one); return { x, y, z, heat, power }; });
  for (const [making, age, eye, way] of [
    [{ kind: 'birth', seed: 3329552733, along: Math.PI / 4, long: 2.6, thick: 0.7, dusty: 0.75, lamps: lampsOf('-0.2643,0.0117,-0.2968,1,0.916;-0.5078,0.7212,-0.0731,0.5118,0.1506;-0.0267,-0.2397,0.4017,0.9235,0.7282;0.2218,-0.6122,-0.1607,0.6019,0.2249;-0.2175,0.169,0.8582,0.3513,0.0704') }, 0.586, [-0.27, 0.01, -0.3], [0.27, -0.01, 0.3]],
    [{ kind: 'birth', seed: 1821553769, along: (Math.PI * 3) / 4, long: 2.08, thick: 0.815, dusty: 0.625, lamps: lampsOf('-0.3526,0.0161,0.1857,1,0.916;0.7961,0.3004,-0.2926,0.1125,0.0334;0.2458,-0.2263,-0.0716,0.0667,0.0324;-0.5043,0.5272,0.5771,0.062,0.0324') }, 0.627, [0.26, -0.24, -0.08], [-0.26, 0.54, 1.08]],
  ]) {
    const v = V.finish(M.makeNebula({ ...making, side: 96 })), on = making.lamps.map(() => true), far = Math.hypot(...way); V.finish(V.lightVolume(v, age));
    let [crumbs, inked] = [0, 0];
    for (const f of KP.within(() => 150)) {
      const [a, b] = [f.left + f.wide / 2, f.low + f.high / 2], unit = Math.hypot(1, a, b) * far;
      if (((f.nx + f.rx * a + f.ux * b) * way[0] + (f.ny + f.ry * a + f.uy * b) * way[1] + (f.nz + f.rz * a + f.uz * b) * way[2]) / unit < 0.86) continue;
      const t = V.finish(KP.paint([{ v, on, x: eye[0], y: eye[1], z: eye[2] }], f, inks, long)), lit = (c) => (c & 255) + ((c >>> 8) & 255) + ((c >>> 16) & 255);
      // (How bright a dot is on the whole: its two tones by how much it has of each.)
      const l = Float32Array.from(t.under, (c, k) => { const second = (c >>> 24) / 255; return lit(c) * (1 - second) + lit(t.over[k]) * second; });
      for (let y = 2; y < f.h - 2; y += 1) for (let x = 2; x < f.w - 2; x += 1) {
        const ring = []; for (let q = -2; q <= 2; q += 1) for (let p = -2; p <= 2; p += 1) if (Math.max(Math.abs(p), Math.abs(q)) === 2) ring.push(l[(y + q) * f.w + x + p]);
        ring.sort((m, n) => m - n); const middle = ring[8]; if (middle < 24) continue;
        inked += 1; if (ring[12] - ring[4] < middle * 0.35 && Math.abs(l[y * f.w + x] - middle) > middle * 0.18) crumbs += 1;
      }
    }
    said.push(crumbs / inked);
  }
  ok(said.every((share) => share < 0.06), `in two of the page's own clouds the smoke before you is whole: ${said.map((share) => (share * 100).toFixed(1) + '%').join(' and ')} of its dots are crumbs (6 allowed; 9 and 12 with every line begun a little elsewhere)`);
}
{ // A DARK CLOUD IS SOMETHING IN FRONT OF LIGHT (the coordinator, 2026-12-24, of the page as it is served: "a hole, not a cloud", with "stepped edges"): laid before a galaxy's glow, a pattern of dots, as the page draws it.
  const KP = L.of('starfieldplus/nebula/kept.ts'), LY = L.of('seeing/layers.ts'), E = L.of('engine.ts'), dye = require('./NEBULAE/png.cjs').dyes(), palette = Object.fromEntries(E.DYES.map((n) => [n, E.pixel(...dye(n).map((q) => Math.round(q * 255)))]));
  // (Every second cell of every second row, and each such row a cell aside of the last: as the page has it, `shipper-shots`.)
  const [w, h] = [240, 136], parts = (c) => [c & 255, (c >>> 8) & 255, (c >>> 16) & 255], sky = [0.3, -0.07, 0.13, 7700, 0.9];
  let [longest, faintest, asked] = [0, 255, 0];
  for (const ground of [E.pixel(48, 20, 4), E.pixel(3, 7, 5), E.pixel(12, 16, 40)]) {
    const inks = { eye: LY.eyeOf('natural', palette), ground, expose: 1 }, page = parts(ground), glow = E.pixel(160, 82, 40);
    for (const [seed, off, dots, hides] of [[2952868236, 3, 60, 1], [1312336701, 1.5, 110, 0.65], [3340145153, 5, 40, 1], [2326240927, 2, 90, 0.75]]) {
      const v = V.finish(M.makeNebula({ kind: 'dark', seed, along: 0.8, long: 2.7, thick: 0.5, dusty: 0.75, lamps: [], sky, side })); V.finish(V.lightVolume(v, 0.03));
      const e = [0, 0.1 * off, -off], t = V.finish(KP.paint([{ v, on: [], x: e[0], y: e[1], z: e[2] }], KP.outside(...e, dots), inks)), l = Math.hypot(...e), f = e.map((q) => -q / l), focal = 122;
      const c = { x: e[0], y: e[1], z: e[2], fx: f[0], fy: f[1], fz: f[2], rx: 1, ry: 0, rz: 0, ux: 0, uy: f[2], uz: -f[1], focal };
      const px = new Uint32Array(w * h), lay = (how) => { const s = new Int32Array(w * h); KP.lay(s, w, h, c, [t], ...e, 0, 256, 0, 1, { light: 1, hides, ground, big: 0, ...how }); return s; };
      for (let j = 0; j < h; j += 1) for (let i = 0; i < w; i += 1) if ((j & 3) === 0 ? (i & 1) === 0 : (j & 3) === 2 && (i & 1) === 1) px[j * w + i] = glow;
      const was = px.slice(); KP.putSheet(px, lay({ scattered: true }));
      // (A dot of the glow is gone where the dust's own ink stands in its place: one let through, reddened or not, is far brighter than that.)
      const bright = (q) => parts(q).reduce((a, b) => a + b, 0), kept = (at) => bright(px[at]) > bright(glow) * 0.6;
      // Rows of the glow, two cells apart: how far one goes on being wholly gone where both beside it stand, or stands where both are gone.
      for (let j = 2; j < h - 2; j += 2) { let run = [0, 0]; for (let i = 0; i < w; i += 2) { const row = (y) => { for (const x of [i, i + 1]) if (was[y * w + x] !== 0) return kept(y * w + x) ? 1 : 0; return -1; }, [a, b, d] = [row(j - 2), row(j), row(j + 2)]; run = b === 0 && a === 1 && d === 1 ? [run[0] + 2, 0] : b === 1 && a === 0 && d === 0 ? [0, run[1] + 2] : [0, 0]; longest = Math.max(longest, ...run); } }
      // And its thickest places: patches of five cells in which all is hidden.
      const dark = lay({ scattered: false, hides: 1 }), all = 0x01000000;
      for (let y = 0; y < h - 5; y += 5) for (let x = 0; x < w - 5; x += 5) { let [n, sum] = [0, [0, 0, 0]]; for (let q = 0; q < 5; q += 1) for (let p = 0; p < 5; p += 1) { const at = (y + q) * w + x + p; if ((dark[at] & all) !== 0) n += 1; const ink = px[at] === 0 ? ground : px[at]; if (!kept(at) || was[at] === 0) parts(ink).forEach((one, k) => (sum[k] += one / 25)); else page.forEach((one, k) => (sum[k] += one / 25)); } if (n < 25) continue; asked += 1; faintest = Math.min(faintest, Math.max(...sum.map((one, k) => one - page[k]))); }
    }
  }
  ok(longest <= 6, `before a galaxy's glow, a pattern of dots, no row of them goes or stays by itself beside a dark cloud for more than ${longest} cells (6 allowed)`);
  ok(asked > 10 && faintest >= 6, `and its darkest places are never the bare page: ${faintest.toFixed(1)} of 255 off it at the least, on three pages (6 asked; ${asked} places)`);
}
const home = S.homeBuilt(P.HOME_HEART), field = home.portrait.field, SL = L.of('cyclical/sun-lives.ts'), lives = SL.standInLives(home.systems, field, 0.25, 0.42), GT = L.of('cyclical/gas-there.ts'), gas = GT.standInGas(field, lives, home.systems.length), at = (h, l = lives, g = gas, seed = 1998) => N.nebulaeAt(home.systems, g, seed, l, h / 60);
ok([1, 5, 10, 14.9].every((h) => at(h).length === 0), 'before the first suns: no nebula at all');
ok(at(24).length > 10 && at(51).length === 0, `${at(24).length} at minute 24, ${at(51).length} at minute 51, when all is still`);
ok(home.systems.every((_, k) => lives.of(k).every((l) => l.born >= lives.from && l.dies > l.born)), 'every life has its birth before its death');
{ // Every star-birth cloud HOME ever has, watched to its end: its sun is there till the last of it.
  const last = new Map(); for (let h = 15; h < 60; h += 0.05) for (const n of at(h)) if (n.kind === 'birth') last.set(n.seed, n.age);
  const ends = [...last.values()], cut = ends.filter((a) => a < 0.95);
  ok(ends.length > 10 && cut.length === 0, `${ends.length} star-birth clouds watched to their end: ${cut.length} lose their sun before it (${cut.slice(0, 4).map((a) => a.toFixed(2)).join(', ')})`); }
{ // Lives of another's making: one hot sun in gas lives twice, all the rest are never born and never die.
  const k = at(24).find((n) => n.kind === 'birth').sun, never = [], own = { from: 0.25, to: 0.67, of: (q) => (q === k ? [{ born: 0.3, dies: 0.45 }, { born: 0.55, dies: Infinity }] : never) };
  const said = (h) => at(h, own).filter((n) => n.kind !== 'dark').map((n) => (n.sun === k ? n.kind : 'ANOTHER SUN')).join(' ') || 'none', dying = home.systems[k].mass >= N.HEAVY ? 'remnant' : 'planetary';
  const got = [16, 20, 27.5, 31, 35].map(said), want = ['none', 'birth', dying, 'none', 'birth'];
  ok(got.join('|') === want.join('|'), `handed other lives, the nebulae follow them: ${got.join(', ')}`);
  const [first, second] = [20, 35].map((h) => at(h, own).find((n) => n.kind === 'birth')?.seed); ok(first !== undefined && second !== undefined && first !== second, 'a second sun at the same place has a cloud of its own'); }
{ // Gas of another's making.
  const dark = at(24).filter((n) => n.kind === 'dark'), d = dark[0], near = (n) => Math.hypot(n.x - d.x, n.z - d.z) < 60;
  const emptied = { ...gas, cold: (x, y, z, f) => (f > 0.38 && Math.hypot(x - d.x, z - d.z) < 200 ? 0 : gas.cold(x, y, z, f)) };
  ok(dark.some(near) && at(20, SL.standInLives(home.systems, field, 0.25, 0.42), emptied).some((n) => n.kind === 'dark' && near(n)) && !at(24, SL.standInLives(home.systems, field, 0.25, 0.42), emptied).some((n) => n.kind === 'dark' && near(n)), 'take the gas away from a dark cloud and it is gone');
  const [bx, bz] = [2100, 1900], heaped = { ...gas, cold: (x, y, z, f) => Math.max(gas.cold(x, y, z, f), 0.6 * Math.exp(-((x - bx) ** 2 + (z - bz) ** 2) / 110 ** 2)) };
  const there = (l) => l.some((n) => n.kind === 'dark' && Math.hypot(n.x - bx, n.z - bz) < 30);
  ok(!there(at(24)) && there(at(24, SL.standInLives(home.systems, field, 0.25, 0.42), heaped)), 'heap gas up somewhere else and a dark cloud is there');
  ok(at(24, SL.standInLives(home.systems, field, 0.25, 0.42), { ...gas, dusty: () => 0 }).every((n) => n.kind !== 'dark' && n.kind !== 'reflection'), 'with no dust yet: no dark ones and no blue ones'); }
{ const tops = [35, 50, 65].map((every) => { GT.LOOK.every = every; return GT.gatherings(gas, 0.25, 0.12); }); GT.LOOK.every = 50; const same = tops.every((t) => t.length === tops[0].length && t.every((g) => tops[0].some((q) => Math.hypot(q.x - g.x, q.z - g.z) < 25)));
  ok(tops[0].length > 5 && same, `where gas has gathered is the gas's own answer: ${tops.map((t) => t.length).join(', ')} places, however finely it is looked for`); }
{ const told = (l) => JSON.stringify(l.map(({ seed: _, ...rest }) => rest)); ok(told(at(24)) === told(at(24, lives, gas, 77)), 'another seed changes no place, no size, no count, no shape: only the turbulence inside'); }
ok(JSON.stringify(at(24)) === JSON.stringify(at(24)), 'the same for everyone at the same moment');
ok(at(24).filter((n) => n.kind === 'birth').every((n) => home.systems[n.sun].heat >= M.HOT), 'every star-birth cloud has a sun hot enough');
ok(!/palette|\bdye\b|pixel\(|LayerId|SEEING/.test(['volume', 'makers', 'march'].map((f) => fs.readFileSync(path.join(ROOT, `app/lib/backdrops/starfieldplus/nebula/${f}.ts`), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')).join('')), 'what makes a nebula and what is told of it choose no colour and ask for no layer');
{ // Made a piece at a time, with another made whole between two pieces, as when a first look comes while a finer cloud is in hand.
  const make = (seed, side) => M.makeNebula({ kind: 'birth', seed, along: 0.5, long: 1.5, thick: 0.5, lamps: [lamp(0.12, 0.2, 0, 0.95)], side }), steps = (g, at) => { let [n, r] = [0, null]; for (;;) { r = g.next(); if (r.done) return [r.value, n]; n += 1; if (at.has(n)) V.finish(make(8, 24)); } };
  const [clean, all] = steps(make(3, 32), new Set()), [mixed] = steps(make(3, 32), new Set(Array.from({ length: all }, (_, n) => n + 1).filter((n) => n > all * 0.2 && n % 5 === 0)));
  let others = 0; for (let n = 0; n < clean.cells.length; n += 1) others += Number(clean.cells[n] !== mixed.cells[n]);
  ok(others === 0, `a cloud made in ${all} pieces with others made between them is the same cloud: ${others} of its ${clean.cells.length} numbers differ`); }
{ // Balls: the nine star-birth clouds of ninety whose edge followed the ball they are worked out in the farthest round (`NEBULA-LOOK/round.cjs` finds them; 92 to 192 degrees till 2026-12-24).
  const { rounds } = require('./NEBULA-LOOK/round.cjs'), nine = [3735289315, 2456422767, 3958421112, 158373195, 3162285829, 4185271762, 2276327990, 716225676, 1231335216], all = require('./NEBULAE/straight.cjs').deal().filter((c) => c.kind === 'birth').map((c, nth) => ({ ...c, nth }));
  const found = rounds(L, nine.map((seed) => all.find((c) => c.seed === seed))).map((q) => q.hugs), most = Math.max(...found);
  ok(most <= 100, `no cloud is a ball: of the nine roundest the edge lies along the ball for ${most} degrees at the most (100 allowed): ${found.join(', ')}`); }
{ // A small dark cloud, from far off: a lit side and a shaded one, and neither the bare page.
  const KP = L.of('starfieldplus/nebula/kept.ts'), LY = L.of('seeing/layers.ts'), palette = Object.fromEntries(L.of('engine.ts').DYES.map((name) => [name, 0xffffffff])), seen = KP.newSight(), inks = { eye: LY.eyeOf('natural', palette), ground: 0, expose: 1 }, got = [2952868236, 1312336701, 3340145153].map((seed) => {
    const v = V.finish(M.makeNebula({ kind: 'dark', seed, along: 0.8, long: 2, thick: 0.5, dusty: 0.75, lamps: [], sky: [0.28, 0, 0, 5200, 1], side })), f = KP.outside(0, 0.6, -6.5, 40), sums = [[0, 0], [0, 0]]; V.finish(V.lightVolume(v, 0.03));
    for (let j = 0; j < 40; j += 1) for (let i = 0; i < 40; i += 1) { const a = f.left + ((i + 0.5) / 40) * f.wide, b = f.low + ((j + 0.5) / 40) * f.high, u = 1 / Math.sqrt(1 + a * a + b * b), d = [(f.nx + f.rx * a + f.ux * b) * u, (f.ny + f.uy * b) * u, (f.nz + f.rz * a + f.uz * b) * u]; KP.sight([{ v, on: [], x: 0, y: 0.6, z: -6.5 }], ...d, 0.5, inks, 1, seen); if (seen.hides < 0.6) continue; const x = d[0] * -(0.6 * d[1] - 6.5 * d[2]); if (Math.abs(x) < 0.15) continue; const q = sums[x > 0 ? 1 : 0]; q[0] += seen.most; q[1] += 1; }
    return sums.map(([s, n]) => (n < 8 ? NaN : s / n)); }).filter(([a, b]) => !Number.isNaN(a) && !Number.isNaN(b));
  const least = Math.min(...got.map(([a, b]) => b / a)), dark = Math.min(...got.map(([a]) => a));
  ok(got.length >= 2 && least > 1.2 && dark > 0.02, `a small dark cloud has a side toward the starlight: at least ${least.toFixed(2)} times as light as the other (1.2 asked), which is never less than ${(dark * 100).toFixed(1)}% of a full ink (2 asked; ${got.length} of three clouds with gas on both sides)`); }
{ // Cuts: ninety real star-birth clouds (`NEBULAE/deal.cjs` wrote them down), from three sides, by their dust and by their light. Ragged gas has a straight edge now and then by chance.
  const { measured, deal } = require('./NEBULAE/straight.cjs'), found = measured(L, deal().filter((c) => c.kind === 'birth')), shares = found.map((f) => f.share), over = (much) => shares.filter((s) => s > much).length;
  // (20 were allowed till NEBULA LOOK: its fine folds tear most cuts by themselves, so the same fault now makes 19 and none makes 11.)
  // (14 till 2026-12-23: with the folds and the finer eddies 2 are left, and 9 where nothing tears the gas anew: `--plant smeared`.)
  ok(over(1.5) <= 5, `few clouds end in a cut: ${over(1.5)} of ${shares.length} star-birth clouds have an edge that runs straight for more than one and a half times its own lump's width (5 allowed; 38 before the mends), ${over(2)} for more than twice`);
  { let [rim, inner] = [0, 0]; for (let seed = 1; seed <= 6; seed += 1) { const v = V.finish(M.makeNebula({ kind: 'birth', seed, along: 0.5, long: 1.5, thick: 0.5, lamps: [], side })), gas = V.plainly(v, false); for (let n = 0; n < 4000; n += 1) { const b = ((n + 0.5) / 4000) * 2 - 1, r = Math.sqrt(1 - b * b), t = n * 2.399963, at = (far) => V.sample(gas, side, far * r * Math.cos(t), far * b, far * r * Math.sin(t)); rim += at(0.91); inner += at(0.6); } }
    ok(rim < inner * 0.05, `a cloud's gas is gone before its block is: at its wall ${((100 * rim) / inner).toFixed(1)}% of what there is two thirds out (5 allowed)`); }
// (Asked of the gas itself, in the round. It was asked of its light, and a picture adds up all there is on a line: once the hollows were filled with folds, clouds with no great eddies at all scored as real ones do, 0.347 against 0.352.)
  const { stretched } = require('./NEBULAE/stretched.cjs'), long = deal().filter((c) => c.kind === 'birth').filter((_, k) => k % 3 === 0).map(({ suns: _, ...making }) => stretched(V.plainly(V.finish(M.makeNebula({ ...making, lamps: [], side: 64 })), false), 64)), drawn = long.reduce((p, q) => p + q, 0) / long.length;
  ok(drawn >= 0.43, `and their gas is drawn out into sheets and threads, not lumps side by side: ${drawn.toFixed(3)} (\`NEBULAE/stretched.cjs\`; 0.43 asked, half way from 0.343, with no eddies at all, to 0.506, with the great ones alone), the least of ${long.length} ${Math.min(...long).toFixed(3)}`); }
{ // The page's own colour, on every theme and in every layer: a cloud's light adds to it (`on-page.ts`).
  const T = L.of('theme.ts'), KP = L.of('starfieldplus/nebula/kept.ts'), LY = L.of('seeing/layers.ts'), E = L.of('engine.ts'), dye = require('./NEBULAE/png.cjs').dyes(), parts = (c) => [c & 255, (c >>> 8) & 255, (c >>> 16) & 255];
  const themes = [...fs.readFileSync(path.join(ROOT, 'app/lib/backdrops/theme.ts'), 'utf8').matchAll(/^\s+'?([a-z-]+)'?: \{ inks/gm)].map((m) => m[1]), palette = Object.fromEntries(E.DYES.map((n) => [n, E.pixel(...dye(n).map((q) => Math.round(q * 255)))]));
  const v = V.finish(M.makeNebula({ kind: 'birth', seed: 3, along: 0.5, long: 1.5, thick: 0.5, lamps: [lamp(0.1, 0.25, 0, 0.95)], side: 32 })); V.finish(V.lightVolume(v, 0.4));
  let [under, inks] = [0, 0];
  for (const name of themes) for (const layer of ['natural', 'gases', 'heat']) { const ground = T.themeGround(name, true), page = parts(ground), it = KP.paint([{ v, on: [true], x: 0, y: 0, z: -2.5 }], KP.outside(0, 0, -2.5, 40), { eye: LY.eyeOf(layer, palette), ground, expose: 1 }); let r; do r = it.next(); while (!r.done); for (const l of [r.value.under, r.value.over]) for (const q of l) if ((q & 0xffffff) !== 0) { inks += 1; under = Math.max(under, ...parts(q & 0xffffff).map((c, n) => page[n] - c)); } }
  ok(themes.length > 15 && inks > 10000 && under <= 0, `no ink of a cloud is under the page in any colour (by ${under} at the most), on ${themes.length} themes, in NATURAL, GASES and HEAT`); }
console.log(bad === 0 ? 'nebulae: all held' : `nebulae: ${bad} FAILED`);
process.exit(bad === 0 ? 0 : 1);
