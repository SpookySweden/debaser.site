/*
 * WHAT IS ROUND A GREAT HOLE, by its kernel (starfieldplus/around-quick.ts), beside what `around.ts` draws itself. Not the same to the last cell (short numbers, sines of its own), so held to limits, over the whole picture:
 *   1 the kernel is there and is the one that draws; with no WebAssembly, switched off, or without a page (STARFIELDPLUS) `around.ts` does, to the last cell as ever      2 sixty holes with other suns about, near and far, one after another: under `CELLS` cells in 100 differ in any picture, `LIGHT` in 100 of the light, `SQUARE` of 255 in any square of 12
 *   3 the whole sky on the way to a galaxy's hole and nearer, at rest and rolling, in two grades of detail: the same limits; and with the kernel off in both not one cell differs (so nothing else is counted)      4 a full list is not laid half: `around.ts` draws it all      5 the kernel in the page is what Temp/heart/around.c makes (only where clang is; else it says so)
 * Run: node Temp/check-omega-around.cjs [--plants] (each planted fault must be caught)
 */
'use strict';
const assert = require('node:assert/strict'), path = require('node:path'), fs = require('node:fs'), { spawnSync } = require('node:child_process'), { loader, side, markAt } = require('./no-hitch/kit.cjs');
const ROOT = path.join(__dirname, '..'), QUICK = 'starfieldplus/around-quick.ts', AROUND = 'starfieldplus/around.ts', CELLS = 0.4, LIGHT = 0.25, SQUARE = 9;
const PLANTS = {
  silent: [QUICK, 'Uint8Array.from(atob(ROUND)', 'Uint8Array.from(atob(ROUND.slice(4))'],
  late: [QUICK, 'k.crowd(now.star.at, now.star.long, r.crowd, r.clock);', 'k.crowd(now.star.at, now.star.long, r.crowd, r.clock + 0.4);'],
  oldway: [QUICK, 'if (way.is !== r.ways[n]) {', 'if (way.is === null) {'],
  half: [QUICK, 'return laid.cells >= CELLS || laid.arcs >= ARCS ? null : laid;', 'return laid;'],
  frozen: [AROUND, 'const quick = look.page !== undefined && quickly(', 'const quick = quickly('],
  front: [AROUND, 'if (own < FRONT) brighter(', 'if (own < FRONT || own > 0) brighter('],
  inks: [QUICK, '(s.ink < dealt.suns ? 6 + s.ink : 2)', '(s.ink < dealt.suns ? 5 + s.ink : 2)'],
  bent: [QUICK, '  now.bent[1].set(BENT.imageC);\n', ''],
};
const at = process.argv.indexOf('--plant'), plants = at < 0 ? [] : [PLANTS[process.argv[at + 1]]];
if (process.argv.includes('--plants')) {
  let missed = 0; for (const name of Object.keys(PLANTS)) { const r = spawnSync(process.execPath, [__filename, '--plant', name], { encoding: 'utf8' }), red = r.status !== 0 && /^RED/m.test(r.stdout); if (!red) missed += 1; console.log(`${red ? 'caught' : 'MISSED'} ${name}: ${(r.stdout.match(/^RED.*$/m) ?? ['-'])[0].slice(0, 190)}`); }
  process.exit(missed ? 1 : 0);
}
const ink = (r, g, b) => (0xff000000 | (b << 16) | (g << 8) | r) >>> 0, lum = (p) => 0.3 * (p & 255) + 0.59 * ((p >>> 8) & 255) + 0.11 * ((p >>> 16) & 255);
let seed = 5150; const luck = () => (seed = (Math.imul(seed, 1103515245) + 12345) >>> 0) / 4294967296, between = (a, b) => a + luck() * (b - a);
const apart = (a, b, w, h) => { let [off, la, lb, square] = [0, 0, 0, 0]; for (let i = 0; i < a.length; i += 1) { if (a[i] !== b[i]) off += 1; la += lum(a[i]); lb += lum(b[i]); } if (off > 0) for (let y = 0; y + 12 <= h; y += 12) for (let x = 0; x + 12 <= w; x += 12) { let d = 0; for (let v = 0; v < 12; v += 1) for (let u = 0; u < 12; u += 1) { const i = (y + v) * w + x + u; d += lum(a[i]) - lum(b[i]); } square = Math.max(square, Math.abs(d) / 144); } return { cells: (100 * off) / a.length, light: la > 0 ? 100 * Math.abs(lb / la - 1) : 0, square, off }; };
const hold = (d, what) => assert.ok(d.cells <= CELLS && d.light <= LIGHT && d.square <= SQUARE, `${what}: ${d.cells.toFixed(2)} cells in 100 differ, ${d.light.toFixed(2)} in 100 of the light, a square by ${d.square.toFixed(1)} of 255`), worst = (m, d) => { for (const k of ['cells', 'light', 'square']) m[k] = Math.max(m[k], d[k]); return m; }, tell = (m) => `at most ${m.cells.toFixed(2)} cells in 100 differ, ${m.light.toFixed(2)} in 100 of the light, a square by ${m.square.toFixed(1)} of 255`;
const norm = (a) => { const l = Math.hypot(...a); return a.map((v) => v / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const load = (more = []) => { const L = loader(ROOT, [...plants, ...more].map((p) => [...p])); return { ...L('starfieldplus/grand.ts'), ...L(AROUND), ...L(QUICK), PAGE: L('starfieldplus/on-page.ts').PAGE }; };
/** One hole with its suns, over an empty picture with a page's stars in it. */
const one = (G, v, kernel) => { const { w, h, far, a, up, suns, clock, page, share } = v, from = [Math.cos(a) * far, up * far, Math.sin(a) * far], f = norm([-from[0] + 0.1 * far, -from[1], -from[2] + 0.05 * far]), r = norm(cross([0, 1, 0], f)), u = cross(f, r), camera = { x: from[0], y: from[1], z: from[2], fx: f[0], fy: f[1], fz: f[2], rx: r[0], ry: r[1], rz: r[2], ux: u[0], uy: u[1], uz: u[2], focal: w * 0.55 }, px = new Uint32Array(w * h).fill(ink(26, 21, 37)); G.ROUNDS.kernel = kernel; G.ROUNDS.last = 'nothing'; Object.assign(G.PAGE, { on: page !== 0, ink: page }); /* (As a picture begins: with a page no arc darkens what it is laid over.) */ G.setGrand(camera, 0, 0, 0, Math.sqrt(27) / 2, w, h); G.setSources(suns, (k) => [ink(255, 176, 60), ink(255, 220, 160), ink(170, 200, 255)][k % 3], 0, 0, 0, 1); const look = { camera, clock, colour: ink(255, 170, 70), white: ink(255, 250, 235), black: ink(6, 8, 7), part: 1, share, ...(page ? { page } : {}) }; G.drawAround(px, w, h, look, true); const way = G.ROUNDS.last; for (let y = -30; y <= 30; y += 1) for (let x = -40; x <= 40; x += 1) px[(h >> 1) * w + (w >> 1) + y * w + x] = ink(6, 8, 7); G.drawAround(px, w, h, look, false); return { px, way }; };
const hole = (over = {}) => ({ w: 384, h: 216, far: Math.exp(between(Math.log(2.4), Math.log(45))), a: between(0, 6.28), up: between(-0.8, 0.8), clock: between(20, 4000), page: 0xff251520, share: luck() < 0.5 ? 1 : 0.3, suns: Array.from({ length: 60 }, () => ({ x: between(-60, 60), y: between(-20, 20), z: between(-60, 60) })), ...over });
const claims = {
  1() {
    const G = load(), v = hole({ far: 6 }), real = globalThis.WebAssembly; assert.equal(one(G, v, true).way, 'kernel', 'the kernel is not the one that draws'); assert.equal(one(G, v, false).way, 'plain');
    const [a, b] = [one(G, { ...v, page: 0 }, true), one(G, { ...v, page: 0 }, false)]; assert.equal(a.way, 'plain', 'STARFIELDPLUS is drawn by the kernel'); assert.equal(apart(a.px, b.px, v.w, v.h).off, 0);
    try { globalThis.WebAssembly = undefined; assert.equal(one(load(), v, true).way, 'plain'); } finally { globalThis.WebAssembly = real; } return 'the kernel draws; without one, switched off and without a page around.ts does';
  },
  2() { const G = load(), m = { cells: 0, light: 0, square: 0 }; for (let n = 0; n < 60; n += 1) { const v = hole(), [K, P] = [one(G, v, true), one(G, v, false)]; assert.equal(K.way, 'kernel'); const d = apart(P.px, K.px, v.w, v.h); hold(d, `hole ${n} (${v.far.toFixed(1)} radii off, detail ${v.share})`); worst(m, d); } return `sixty holes: ${tell(m)}`; },
  3() {
    const [w, h] = [384, 216], mark = markAt(ROOT, 0.43, { w, h }), sides = [false, true, false].map((kernel) => { const me = side(ROOT, { w, h, plants: plants.map((p) => [...p]) }); me.R = me.L(QUICK).ROUNDS; me.R.kernel = kernel; me.CARE = me.L('starfieldplus/grand.ts').CARE; me.CARE.now = () => 0; return me; }), m = { cells: 0, light: 0, square: 0 }; let [noise, pictures, by, where] = [0, 0, 0, 'the way in'];
    const go = (n, each = () => {}) => { for (let k = 0; k < n; k += 1) { for (const me of sides) { each(me, k); me.R.last = ''; me.picture(); } const [a, b, c] = sides.map((me) => me.px); noise += apart(a, c, w, h).off; const d = apart(a, b, w, h); hold(d, `${where}, picture ${k}`); worst(m, d); pictures += 1; if (sides[1].R.last === 'kernel') by += 1; } };
    go(60); for (const me of sides) me.click(mark.x, mark.y); go(130, (me, k) => k === 2 && me.up()); for (const me of sides) me.click(mark.x, mark.y); for (let k = 0; k < 500 && sides[0].state.rung !== 'galaxy'; k += 1) go(1, (me) => k === 2 && me.up()); assert.ok(sides.every((me) => me.state.rung === 'galaxy'), 'never in a galaxy');
    go(60); for (const me of sides) { const g = me.state.galaxy; me.L('starfieldplus/sim.ts').goToHeart(g, g.visit.system, me.v); } where = 'the flight to the hole'; go(700);
    for (const share of [1, 0.3]) { let zoom = 1; where = `rolling nearer, detail ${share}`; go(150, (me, k) => { zoom = 0.2 ** (k / 150); const g = me.state.galaxy; g.visit.zoom = g.visit.shown = zoom; me.CARE.least = share; g.care.share = share; }); where = `near it, detail ${share}`; go(40, (me) => { me.state.galaxy.care.share = share; }); }
    assert.equal(noise, 0, `${noise} cells differ between two skies without the kernel`); assert.ok(by > 300, `the kernel drew in ${by} pictures`); return `${pictures} pictures, ${by} with the kernel: ${tell(m)}; without it in both: 0 cells`;
  },
  4() { const G = load([[QUICK, 'const CELLS = 400_000;', 'const CELLS = 2000;']]), v = hole({ far: 5, share: 1 }), [K, P] = [one(G, v, true), one(G, v, false)]; assert.equal(apart(K.px, P.px, v.w, v.h).off, 0, 'a full list was laid half'); assert.equal(K.way, 'plain'); return 'room for 2,000 cells only: around.ts draws it all, to the last cell'; },
  5() {
    const c = spawnSync('bash', ['-c', 'ls /usr/bin/clang-[0-9]* 2>/dev/null | head -1'], { encoding: 'utf8' }); if (process.platform !== 'linux' || !c.stdout?.trim()) return 'NOT PROVED HERE: no clang';
    const file = path.join(ROOT, 'app/lib/backdrops/starfieldplus/around-kernel.ts'), bytes = () => [...fs.readFileSync(file, 'utf8').matchAll(/'([A-Za-z0-9+/=]+)'/g)].map((m) => m[1]).join(''), was = bytes(), text = fs.readFileSync(file);
    try { const r = spawnSync('bash', [path.join(ROOT, 'Temp/heart/build-around.sh')], { cwd: ROOT, encoding: 'utf8' }); assert.equal(r.status, 0, r.stderr); assert.equal(bytes(), was, 'the page has another kernel than around.c makes'); } finally { fs.writeFileSync(file, text); }
    return `${Buffer.from(was, 'base64').length} bytes, made afresh the same`;
  },
};
let red = 0; for (const [k, f] of Object.entries(claims)) try { console.log(`ok  ${k}: ${f()}`); } catch (e) { red += 1; console.log(`RED ${k}: ${String(e.message).split('\n')[0]}`); }
process.exit(red ? 1 : 0);
