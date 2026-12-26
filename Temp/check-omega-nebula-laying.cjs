/*
 * A CLOUD'S PICTURE LAID BY ITS KERNEL (starfieldplus/nebula/laying.ts), beside what `kept.ts` and `air.ts` work out cell by cell themselves:
 *   1 pictures kept in depths, one or two, from outside, at their rim and from within, whole, by some rows, in big dots, over an empty sky and over another cloud: the same cells to the last one      2 dots turned into the next age's are seen by it
 *   3 soft gas looked through, bright and dark, one air and two, gone over in several goes      4 `between`: every other row of two pictures: hardly a cell is another, and all is as bright
 *   8 two airs as one, mixed by the kernel: each number of every knot as the page has it, and pictures of more such pairs than have a place
 *   7 the fine fire's patches, some still coming: the same cells      5 more tiles than it has room for      6 switched off, or with no WebAssembly, it is all worked out cell by cell
 * Run: node Temp/check-omega-nebula-laying.cjs [--plants] (each planted fault must be caught)
 */
'use strict';
const assert = require('node:assert/strict'), { execFile } = require('node:child_process'), { loader, ROOT } = require('./nebula-body/world.cjs');
const LAYING = 'nebula/laying.ts', AIR = 'nebula/air.ts', KEPT = 'nebula/kept.ts';
const PLANTS = {
  blocks: [LAYING, 'if (held.turned) {', 'if (held.turned && t.w === 0) {'],
  unlooked: [LAYING, 'lit === null ? 0 : lit.some', '0'],
  silent: [LAYING, 'Uint8Array.from(atob(LAYING)', 'Uint8Array.from(atob(LAYING.slice(4))'],
  stale: [LAYING, 'net.key.every((v, n) => v === asked[n])', 'true'],
  oldlines: [AIR, 'walked.key.every((v, n) => v === asked[n])', 'true'],
  ages: [KEPT, 'held.dots[o] = b.under[o]', 'held.dots[o] = a.over[o] & 0 | b.over[o]'],
  full: [LAYING, '    r.used = 0;\n    r.tiles = new WeakMap();\n', '    r.used = 0;\n'],
  tones: [LAYING, 'if (r.tones !== how.tones) {', 'if (r.tones === null) {'],
  behind: [LAYING, '  carry(r.sheet, sheet, w, from, j1, every);\n', ''],
  unlit: [LAYING, 'fire.k, fire.there, Math.ceil(fire.come)', 'fire.k, 0, 256'],
  mixture: [LAYING, 'set([...p, ...q])', 'set([...q, ...p])'],
  oldmix: [LAYING, 'if (mine.air !== air) {', 'if (mine.air.n === 0) {'],
  place: [LAYING, 'if (oldest === null || (like.length < most &&', 'if (oldest === null || (like.length < 1 &&'],
  between: [LAYING, "const WIDE = 1.2;", 'const WIDE = 0;'],
  edges: [LAYING, 'k.edges(how.edge ?? 1);', 'k.edges(1);'],
  frayed: [KEPT, 'blur > 60 && steep !== 0', 'blur > 60'],
};
if (process.argv.includes('--plants')) {
  // (Four at a time.)
  const names = Object.keys(PLANTS);
  let [missed, out] = [0, names.length];
  const next = () => {
    const name = names.shift();
    if (name === undefined) return;
    execFile(process.execPath, [__filename, '--plant', name], { encoding: 'utf8' }, (error, said) => { const red = error !== null && /^RED/m.test(said); if (!red) missed += 1; console.log(`${red ? 'caught' : 'MISSED'} ${name}: ${(said.match(/^RED.*/m) ?? [''])[0].slice(0, 150)}`); out -= 1; if (out === 0) process.exit(missed ? 1 : 0); next(); });
  };
  for (let k = 0; k < 4; k += 1) next();
} else {
const at = process.argv.indexOf('--plant'), L = loader(ROOT, at < 0 ? [] : [PLANTS[process.argv[at + 1]]]), of = (n) => L.of(`starfieldplus/nebula/${n}.ts`), K = of('kept'), Q = of('laying'), A = of('air');
let seed = 77;
const luck = () => (seed = (Math.imul(seed, 1103515245) + 12345) >>> 0) / 4294967296, between = (a, b) => a + luck() * (b - a), pick = (...l) => l[Math.floor(luck() * l.length)];
const unit = (a) => { const l = Math.hypot(...a); return a.map((v) => v / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const camera = (from, to, focal) => { const f = unit(to.map((v, n) => v - from[n])), r = unit(cross([0, 1, 0.1], f)), u = cross(f, r); return { x: from[0], y: from[1], z: from[2], fx: f[0], fy: f[1], fz: f[2], rx: r[0], ry: r[1], rz: r[2], ux: u[0], uy: u[1], uz: u[2], focal }; };
/** A picture in three depths: soft hills of light with empty sky between. */
function picture(c, w, h, wide) {
  const plane = Math.max(0.6, Math.hypot(c.x, c.y, c.z)), high = (wide * h) / w, [kw, kh] = [Math.ceil(w / 4) + 1, Math.ceil(h / 4) + 1];
  const tiles = [0, 1, 2].map((n) => {
    const under = new Int32Array(w * h), over = new Int32Array(w * h), hills = Array.from({ length: 7 }, () => [luck() * w, luck() * h, between(3, w / 4), between(40, 300), between(0.3, 1), between(0.3, 1), between(0.3, 1), between(60, 280)]);
    for (let y = 0, o = 0; y < h; y += 1) for (let x = 0; x < w; x += 1, o += 1) {
      const s = [0, 0, 0, 0];
      for (const [p, q, r, much, a, b, d, hides] of hills) { const t = Math.max(0, 1 - Math.hypot(x - p, y - q) / r); s[0] += t * much * a; s[1] += t * much * b; s[2] += t * much * d; s[3] += t * hides; }
      const [r, g, b, k] = s.map((v) => Math.min(255, Math.round(v)));
      if ((r | g | b | k) === 0) continue;
      under[o] = r | (g << 8) | (b << 16);
      over[o] = (1 + ((x * 3 + y * 5) % 250)) | (k << 24);
    }
    return { nx: c.fx, ny: c.fy, nz: c.fz, rx: c.rx, ry: c.ry, rz: c.rz, ux: c.ux, uy: c.uy, uz: c.uz, plane, left: -wide / 2, low: -high / 2, wide, high, w, h, under, over, near: Float32Array.from({ length: kw * kh }, () => 1 / (plane + [0.6, 0, -0.35][n] * Math.min(1, plane) + between(-0.05, 0.05))), kw, kh, deep: true };
  });
  return { tiles, x: c.x, y: c.y, z: c.z };
}
const [w, h] = [301, 163], ground = 0x050703, sheets = [0, 1].map(() => new Int32Array(w * h));
const twice = (lay, behind) => { const cells = [1, 0].map((kernel) => { const s = sheets[kernel]; s.set(behind); Q.LAYS.kernel = kernel === 1; Q.LAYS.last = Q.LAYS.air = ''; lay(s); return [Q.LAYS.last, Q.LAYS.air]; }); Q.LAYS.kernel = true; return cells; };
const unlike = () => { let n = 0; for (let k = 0; k < w * h; k += 1) if (sheets[0][k] !== sheets[1][k]) n += 1; return n; };
const empty = new Int32Array(w * h), sky = Int32Array.from({ length: w * h }, () => (luck() < 0.4 ? 0 : (Math.floor(luck() * 0xffffff) & 0x7f7f7f) | (luck() < 0.1 ? 0x01000000 : 0)));
const rows = [[[0, 1]], [[0, 2]], [[1, 2]], [[2, 3]], [[3, 4]], Array.from({ length: 8 }, (_, n) => [n, 16])];
function test(name, f) { try { console.log(`ok   ${name}: ${f()}`); } catch (e) { console.log(`RED  ${name}: ${e.message.split('\n')[0]}`); process.exitCode = 1; } }
const shot = (off) => { const d = unit([between(-1, 1), between(-0.4, 0.4), between(-1, 1)]), from = d.map((v) => v * off), c = camera(from, [between(-0.2, 0.2), between(-0.2, 0.2), between(-0.2, 0.2)], 210); return [c, camera(from.map((v) => v * between(0.75, 1.1) + between(-0.05, 0.05)), [between(-0.4, 0.4), between(-0.3, 0.3), between(-0.4, 0.4)], between(180, 240))]; };

test('1 pictures in depths, the same cells', () => {
  Q.LAYS.between = false;
  let lit = 0;
  for (let n = 0; n < 160; n += 1) {
    const full = n % 3 !== 0, off = full ? between(0.15, 1.6) : between(1.3, 7), [made, now] = shot(off), fine = !full && luck() < 0.4;
    const size = fine ? [260, 220] : [81, 47], one = picture(made, ...size, full ? 2 : 2.3 / off), two = luck() < 0.5 ? null : picture(camera([made.x * 0.8, made.y * 0.8, made.z * 0.8], [0, 0, 0], 210), 77, 43, full ? 2 : 2.8 / off);
    const how = { light: pick(1, 0.6), hides: pick(1, 0.7), ground, big: pick(0, 0, 1), edge: pick(undefined, 0, 0, 1, 4, 16), scattered: pick(true, true, false), full }, much = two === null ? 0 : luck(), [least, most] = pick([0, 256], [0, 256], [40, 190]), some = how.big ? [[0, 2]] : pick(...rows);
    // (From a hair aside first: what is kept of that place must not be used for this one.)
    const ways = twice((s) => { K.layBetween(new Int32Array(w * h), w, h, { ...now, x: now.x + 0.03 }, one, two, much, 0, 256, 0, 1, how); for (const [first, every] of some) K.layBetween(s, w, h, now, one, two, much, least, most, first, every, how); }, pick(empty, sky));
    assert.deepEqual([ways[0][0], ways[1][0]], ['kernel', 'cells'], 'not laid the one way and the other');
    assert.equal(unlike(), 0, `picture ${n}: ${unlike()} cells differ`);
    lit += sheets[0].some((v) => (v & 0xffffff) !== 0) ? 1 : 0;
  }
  assert.ok(lit > 120, `only ${lit} had anything in them`);
  return '160 pictures';
});
/** Some of a picture's dots with patches of their own, some of those still coming. */
function burnt(one, k) {
  const [t] = one.tiles, index = new Int32Array(t.w * t.h);
  let many = 0;
  for (let o = 0; o < index.length; o += 1) if (luck() < 0.3) index[o] = many += 1;
  const dots = () => { const n = many * k * k; return { under: Int32Array.from({ length: n }, () => (luck() < 0.2 ? 0 : Math.floor(luck() * 0xffffff))), over: Int32Array.from({ length: n }, () => (1 + Math.floor(luck() * 250)) | (Math.floor(luck() * 256) << 24)) }; };
  return { ...one, fire: { k, index, depths: [dots(), dots(), dots()], many, there: Math.floor(luck() * many), come: pick(0, 77.4, 200, 256) } };
}
test('7 fine fire, its patches in the same cells', () => {
  Q.LAYS.between = true;
  let other = 0;
  for (let n = 0; n < 90; n += 1) {
    const off = between(0.15, 1.6), [made, now] = shot(off), k = pick(2, 3, 4, 5), bare = picture(made, 81, 47, 2), one = burnt(bare, k), second = picture(camera([made.x * 0.8, made.y * 0.8, made.z * 0.8], [0, 0, 0], 210), 77, 43, 2), two = pick(null, second, burnt(second, 3));
    const how = { light: 1, hides: pick(1, 0.7), ground, big: 0, edge: pick(undefined, 0, 0, 5), scattered: true, full: true }, much = two === null ? 0 : luck(), some = pick(...rows);
    // (While one gives way to the other only every other row is looked up, claim 4: here all of them.)
    Q.LAYS.between = two === null;
    const ways = twice((s) => { for (const [first, every] of some) K.layBetween(s, w, h, now, one, two, much, 0, 256, first, every, how); }, pick(empty, sky));
    assert.deepEqual([ways[0][0], ways[1][0]], ['kernel', 'cells'], 'not laid the one way and the other');
    assert.equal(unlike(), 0, `picture ${n}: ${unlike()} cells differ`);
    const with_ = sheets[0].slice();
    K.layBetween(sheets[0].fill(0), w, h, now, bare, null, 0, 0, 256, 0, 1, how);
    if (with_.some((v, q) => v !== sheets[0][q])) other += 1;
  }
  assert.ok(other > 60, `only ${other} were other than without it`);
  return '90 pictures';
});
test('2 one age into the next', () => {
  const [made, now] = shot(1.2), a = picture(made, 81, 47, 2), b = picture(made, 81, 47, 2), how = { light: 1, hides: 1, ground, big: 0, scattered: true, full: true };
  for (let n = 0; n <= 6; n += 1) {
    if (n > 0) a.tiles.forEach((t, k) => K.turnInto(t, b.tiles[k], ((n - 1) * 81 * 47) / 6 | 0, (n * 81 * 47) / 6 | 0));
    twice((s) => K.layBetween(s, w, h, now, a, null, 0, 0, 256, 0, 1, how), empty);
    assert.equal(unlike(), 0, `step ${n}: ${unlike()} cells differ`);
  }
  return '6 steps';
});
const air = (n, dark) => ({ n, cells: Uint16Array.from({ length: n ** 3 * 5 }, (_, o) => { const k = Math.floor(o / 5), [x, y, z] = [k % n, Math.floor(k / n) % n, Math.floor(k / n / n)].map((v) => (v / (n - 1)) * 2 - 1); return Math.hypot(x, y, z) > 0.97 ? 0 : (0.5 + 0.5 * Math.sin(x * 7 + (o % 5)) * Math.cos(y * 5 + z * 3)) * 60000; }), by: Float32Array.from([4e-5, 3e-5, 2e-5, 3e-5, 1.2e-5], (v) => v * between(0.6, 1.5)), lamps: Array.from({ length: dark ? 1 : 4 }, () => ({ x: between(-0.4, 0.4), y: between(-0.4, 0.4), z: between(-0.4, 0.4), power: between(0.3, 2) })), dark });
test('3 soft gas, the same cells', () => {
  const airs = [air(24, false), air(24, false), air(24, true), air(40, false), air(24, false)];
  for (let n = 0; n < 60; n += 1) {
    const [, now] = shot(between(0.1, 2.5)), all = n % 3 !== 0, own = pick(...airs), other = !all && luck() < 0.6 ? airs.find((q) => q !== own && q.n === own.n && q.dark === own.dark) ?? null : null, much = luck(), big = pick(0, 0, 1);
    const how = { light: pick(1, 0.7), hides: pick(1, 0.8), ground, big, scattered: true, sky: { off: between(0.2, 2), inside: much, expose: between(0.5, 2), dark: own.dark, ball: { air: own, other, part: luck(), x: now.x * 0.9, y: now.y, z: now.z, much, all } } };
    const some = big ? [[0, 2]] : pick(...rows), aside = new Int32Array(w * h);
    // (Another place first, or the second of the two would have the lines of the first.)
    const ways = twice((s) => { K.layAlone(aside, w, h, { ...now, x: now.x + 0.01 }, 0, 9, how); Q.LAYS.air = ''; for (const [first, every] of some) K.layAlone(s, w, h, now, first, every, how); }, pick(empty, sky));
    assert.deepEqual([ways[0][1], ways[1][1]], ['kernel', 'cells'], 'not walked the one way and the other');
    assert.equal(unlike(), 0, `picture ${n}: ${unlike()} cells differ`);
  }
  return '60 pictures';
});
test('8 two airs as one, by the kernel', () => {
  const k = new WebAssembly.Instance(new WebAssembly.Module(Buffer.from(of('laying-kernel').LAYING, 'base64'))).exports;
  // (Gas in shreds, so that knots with nothing lie beside others; some with no red and no dust but something else all the same, which count as nothing; and here and there the two ages alike, where a tenth and nine tenths come out a hair under a whole number.)
  const torn = (n, like) => { const q = air(n, false); for (let o = 0; o < q.cells.length; o += 5) { const luck_ = luck(); if (luck_ < 0.3) q.cells.fill(0, o, o + 5); else if (luck_ < 0.4) q.cells[o] = q.cells[o + 3] = 0; else if (like && luck_ < 0.7) q.cells.set(like.cells.subarray(o, o + 5), o); else if (luck_ < 0.75) q.cells.fill(65535, o, o + 5); } if (like) for (let c = 0; c < 5; c += 1) if (luck() < 0.5) q.by[c] = like.by[c]; return q; };
  let knots = 0;
  for (const n of [5, 16, 24, 31]) for (let time = 0; time < 6; time += 1) {
    const a = torn(n), b = torn(n, a), long = n ** 3 * 10, [x, y, to] = [0, 1, 2].map(() => k.room(long));
    if (time === 5) b.by[4] = a.by[4] = 0;
    new Uint16Array(k.memory.buffer, x, long / 2).set(a.cells); new Uint16Array(k.memory.buffer, y, long / 2).set(b.cells); new Uint16Array(k.memory.buffer, to, long / 2).fill(9);
    for (let share = 1; share < 10; share += 1) {
      const both = A.mixedAir(a, b, share / 10);
      new Float64Array(k.memory.buffer, k.says(), 10).set([...both.mixed.p, ...both.mixed.q]);
      k.blend(x, y, to, n ** 3);
      const its = new Uint16Array(k.memory.buffer, to, long / 2), other = both.cells.findIndex((v, o) => v !== its[o]);
      assert.equal(other, -1, `${n} knots a side, ${share} tenths: number ${other} is ${its[other]}, not ${both.cells[other]}`);
      knots += n ** 3;
    }
  }
  const pairs = Array.from({ length: 5 }, () => { const a = torn(24); return [a, torn(24, a)]; });
  for (let n = 0; n < 60; n += 1) {
    const [, now] = shot(between(0.1, 2.5)), [a, b] = pairs[n < 20 ? 0 : n < 40 ? n % 2 : n % 5], much = luck(), how = { light: 1, hides: 1, ground, big: n % 4 === 3 ? 1 : 0, scattered: true, sky: { off: 1, inside: much, expose: 1, dark: false, ball: { air: A.mixedAir(a, b, (n % 11) / 10), other: null, part: 0, x: 0, y: 0, z: 0, much, all: true } } };
    const ways = twice((s) => { if (Q.LAYS.kernel === false) K.layAlone(new Int32Array(w * h), w, h, { ...now, x: now.x + 0.01 }, 0, 9, how); Q.LAYS.air = ''; K.layAlone(s, w, h, now, 0, how.big ? 2 : 1, how); }, pick(empty, sky));
    assert.deepEqual([ways[0][1], ways[1][1]], ['kernel', 'cells'], 'not walked the one way and the other');
    assert.equal(unlike(), 0, `picture ${n}: ${unlike()} cells differ`);
  }
  return `${knots} knots, 60 pictures`;
});
const lum = (v) => { const p = v & 0xffffff || ground; return 0.3 * (p & 255) + 0.59 * ((p >>> 8) & 255) + 0.11 * (p >>> 16); };
test('4 every other row between two', () => {
  Q.LAYS.between = true;
  let [others, light, all] = [0, 0, 0];
  for (let n = 0; n < 24; n += 1) {
    const [made, now] = shot(between(0.2, 0.9)), fine = n % 6 >= 4, size = fine ? [400, 230] : [81, 47], one = picture(made, ...size, 2), two = picture(made, ...size, 2), how = { light: 1, hides: 1, ground, big: 0, scattered: true, full: true };
    // (Of two with every row due; and as you roll, in big dots, every second row, of two or of one.)
    const rolls = n % 3 === 1, big = { ...how, big: 1 };
    twice((s) => (rolls ? K.layBetween(s, w, h, now, one, n % 2 === 0 ? two : null, 0.5, 0, 256, 0, 2, big) : K.layBetween(s, w, h, now, one, two, 0.5, 0, 256, 0, 1, how)), empty);
    // (As you roll dots as fine as the cells are all looked up. While one gives way to the other with every row due they are not: there both are half gone, and all of it was a stutter.)
    if (fine && rolls) { assert.equal(unlike(), 0, 'dots as fine as the cells must all be looked up'); continue; }
    if (fine) assert.ok(unlike() > 0, 'one giving way to the other must be by every other row, however fine');
    for (let k = 0; k < w * h; k += 1) { const d = lum(sheets[1][k]) - lum(sheets[0][k]); if (Math.abs(d) > 4) others += 1; light += d; all += 1; }
  }
  assert.ok(others > 0 && others / all < 0.07 && Math.abs(light / all) < 0.05, `${((100 * others) / all).toFixed(2)} cells in 100 are others, ${(light / all).toFixed(3)} of 255 brighter`);
  return `${((100 * others) / all).toFixed(2)} cells in 100 by more than 4 of 255, ${(light / all).toFixed(3)} brighter on the whole`;
});
test('5 more tiles than there is room for', () => {
  const [made, now] = shot(0.8), how = { light: 1, hides: 1, ground, big: 0, scattered: true, full: true }, many = Array.from({ length: 9 }, () => picture(made, 420, 240, 2));
  for (let n = 0; n < 14; n += 1) { twice((s) => K.layBetween(s, w, h, now, many[n % 9], null, 0, 0, 256, 0, 2, how), empty); assert.equal(unlike(), 0, `picture ${n}: ${unlike()} cells differ`); }
  return '9 of 1.5 MB each';
});
test('6 no kernel, cell by cell', () => {
  const own = globalThis.WebAssembly;
  globalThis.WebAssembly = undefined;
  try {
    const bare = loader(ROOT), [k, q] = [bare.of('starfieldplus/nebula/kept.ts'), bare.of('starfieldplus/nebula/laying.ts')], [made, now] = shot(1), one = picture(made, 81, 47, 2), how = { light: 1, hides: 1, ground, big: 0, scattered: true, full: true };
    sheets[0].fill(0); sheets[1].fill(0);
    k.layBetween(sheets[0], w, h, now, one, null, 0, 0, 256, 0, 1, how);
    assert.equal(q.LAYS.last, 'cells');
    globalThis.WebAssembly = own;
    K.layBetween(sheets[1], w, h, now, one, null, 0, 0, 256, 0, 1, how);
    assert.equal(unlike(), 0, `${unlike()} cells differ`);
  } finally { globalThis.WebAssembly = own; }
  return 'the same';
});
}
