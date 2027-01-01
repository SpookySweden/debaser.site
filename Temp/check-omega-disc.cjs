/*
 * THE KERNEL OF A GREAT HOLE'S DISC (starfieldplus/disc.ts): `drawGrand` draws the same cells with it and without, to the last one.
 *   1 the kernel is there and is the one that draws; with no WebAssembly, switched off, or while a hole comes in, all of it is drawn as before      2 made-up looks at a hole: near and far, from every side, on awkward windows, in every detail, with a page and without: both ways, over the same picture
 *   3 on the way itself, from the map to a galaxy's hole and nearer: each disc drawn both ways on the spot      4 the kernel in the page is what Temp/heart/disc.c makes (only where clang is; else it says so)
 * Run: node Temp/check-omega-disc.cjs [--plants] (each planted fault must be caught) [--time: how long the disc takes each way, by turns, at five distances in his window]
 */
'use strict';
const assert = require('node:assert/strict'), path = require('node:path'), fs = require('node:fs'), { spawnSync } = require('node:child_process'), { loader, side, markAt } = require('./no-hitch/kit.cjs');
const ROOT = path.join(__dirname, '..'), DISC = 'starfieldplus/disc.ts', GRAND = 'starfieldplus/grand.ts', BEHIND = 'starfieldplus/draw-behind.ts', TIME = process.argv.includes('--time');
const PLANTS = {
  silent: [DISC, 'Uint8Array.from(atob(DISC)', 'Uint8Array.from(atob(DISC.slice(4))'],
  arms: [DISC, 'if (given.wave !== tables.wave) {', 'if (given.wave === null) {'],
  still: [DISC, '  to.turned.set(now.turned);\n', ''],
  under: [DISC, 'room.px.set(pixels.subarray(from, end), from);', ''],
  short: [DISC, '(y1 + 1) * w]', 'y1 * w]'],
  edge: [GRAND, 'for (let n = 0; n < left.length; n += 1) {', 'for (let n = 1; n < left.length; n += 1) {'],
  detail: [DISC, 'at.wide ? 1 : 0', '1'],
  page: [DISC, 'at.veiled ? 1 : 0', '0'],
  eats: [DISC, '(wanted > has ? Math.ceil(wanted * 1.25) : has)', 'Math.ceil(Math.max(wanted, has) * 1.25)'],
};
const at = process.argv.indexOf('--plant'), plants = at < 0 ? [] : [PLANTS[process.argv[at + 1]]];
if (process.argv.includes('--plants')) {
  let missed = 0; for (const name of Object.keys(PLANTS)) { const r = spawnSync(process.execPath, [__filename, '--plant', name], { encoding: 'utf8' }), red = r.status !== 0 && /^RED/m.test(r.stdout); if (!red) missed += 1; console.log(`${red ? 'caught' : 'MISSED'} ${name}: ${(r.stdout.match(/^RED.*$/m) ?? ['-'])[0].slice(0, 170)}`); }
  process.exit(missed ? 1 : 0);
}
let seed = 90125; const luck = () => (seed = (Math.imul(seed, 1103515245) + 12345) >>> 0) / 4294967296, between = (a, b) => a + luck() * (b - a), whole = (a, b) => a + Math.floor(luck() * (b - a + 1));
const load = () => { const L = loader(ROOT, plants); return { ...L(GRAND), ...L(DISC) }; };
/** A camera at (0, 0, 0) that looks (`yaw`, `pitch`). */
const camera = (yaw, pitch, focal) => { const [s, c, S, C] = [Math.sin(yaw), Math.cos(yaw), Math.sin(pitch), Math.cos(pitch)]; return { x: 0, y: 0, z: 0, yaw, pitch, focal, fx: s * C, fy: S, fz: c * C, rx: c, ry: 0, rz: -s, ux: -s * S, uy: C, uz: -c * S }; };
/** A hole `far` radii off and somewhat aside, from any side of its disc. */
const lookAt = (w, h, far, over = {}) => { const [a, b] = [between(-3.1, 3.1), between(-1.2, 1.2)], cam = camera(a + between(-0.4, 0.4), b + between(-0.25, 0.25), w * between(0.5, 0.9)); return { w, h, cam, at: [far * Math.sin(a) * Math.cos(b), far * Math.sin(b), far * Math.cos(a) * Math.cos(b)], arms: Array.from({ length: whole(0, 3) }, () => between(0, 6.28)), look: { camera: cam, clock: between(0, 900), colour: 0xff30a0f0, white: 0xffffffff, black: 0xff000000, light: luck(), part: 1, share: [1, 0.7, 0.3][whole(0, 2)], ...(luck() < 0.7 ? { page: 0xff251520 } : {}), ...over } }; };
const draw = (G, v, px) => { G.setGrand(v.cam, v.at[0], v.at[1], v.at[2], Math.sqrt(27) / 2, v.w, v.h); G.setArms(v.arms); G.drawGrand(px, v.w, v.h, v.look); return G.DISCS.last; };
const sky = (n) => Uint32Array.from({ length: n }, (_, i) => (Math.imul(i + 7, 0x9e3779b1) >>> 28 < 3 ? 0xff406080 : 0));
const same = (a, b, w, what) => { let off = 0, first = -1; for (let i = 0; i < a.length; i += 1) if (a[i] !== b[i]) { off += 1; if (first < 0) first = i; } if (off > 0) assert.fail(`${what}: ${off} cells differ, the first at ${first % w}, ${Math.floor(first / w)}: ${a[first].toString(16)}, not ${b[first].toString(16)}`); };
const claims = {
  1() {
    const v = lookAt(320, 200, 9), one = (G, over = {}) => draw(G, { ...v, look: { ...v.look, ...over } }, new Uint32Array(64000)), real = globalThis.WebAssembly; const G = load();
    assert.equal(one(G), 'kernel', 'the kernel is not the one that draws'); assert.equal(one(G, { part: 0.5 }), 'plain'); G.DISCS.kernel = false; assert.equal(one(G), 'plain');
    try { globalThis.WebAssembly = undefined; assert.equal(one(load()), 'plain'); } finally { globalThis.WebAssembly = real; } return 'the kernel draws; without one, switched off, and while a hole comes in, grand.ts does';
  },
  2() {
    const G = load(); let [lit, seen] = [0, 0];
    for (let n = 0; n < 420; n += 1) {
      const [w, h] = [[384, 216], [600, 323], [whole(60, 420), whole(40, 240)]][n % 3], far = n % 7 === 0 ? between(1.3, 3) : Math.exp(between(Math.log(2.5), Math.log(90))), v = lookAt(w, h, far), base = sky(w * h), [K, P] = [base.slice(), base.slice()];
      G.DISCS.kernel = true; G.DISCS.last = 'nothing'; const way = draw(G, v, K); G.DISCS.kernel = false; draw(G, v, P); G.DISCS.kernel = true; let drawn = 0; for (let i = 0; i < P.length; i += 1) if (P[i] !== base[i]) drawn += 1; lit += drawn; if (drawn > 0) { seen += 1; assert.equal(way, 'kernel', `look ${n} (${w} x ${h}) was not drawn by the kernel`); }
      same(K, P, w, `look ${n} (${w} x ${h}, ${far.toFixed(1)} radii off, detail ${v.look.share}, ${v.look.page === undefined ? 'no page' : 'a page'})`);
    }
    assert.ok(lit > 3e6 && seen > 250, `${lit} cells in ${seen} looks`); return `420 looks, ${seen} with a disc in them, ${lit} cells of it: the same both ways`;
  },
  3() {
    let [discs, kernel, where] = [0, 0, 'the way in'];
    globalThis.__disc = (G, D, px, w, h, look, ink) => { const was = px.slice(); D.DISCS.kernel = false; G(was, w, h, look); D.DISCS.kernel = true; D.DISCS.last = 'nothing'; G(px, w, h, look, ink); const way = D.DISCS.last; if (way !== 'nothing') discs += 1; if (way === 'kernel') kernel += 1; else if (way === 'plain') assert.ok(look.part < 1, `${where}: a whole disc was not drawn by the kernel`); same(px, was, w, `${where}, disc ${discs}`); };
    const [w, h] = [384, 216], // (ONE BLACK HOLE draws less and less of it from nearer: then that line is another.)
      ONE = 'drawGrand(pixels, w, h, here > 0 ? { ...look, part: part * (1 - here) } : look, ink);', PLAIN = '    drawGrand(pixels, w, h, look, ink);', drawn = fs.readFileSync(path.join(ROOT, 'app/lib/backdrops', BEHIND), 'utf8').includes(ONE) ? ONE : PLAIN, mine = [[BEHIND, drawn, drawn.replace('drawGrand(pixels', '(globalThis as any).__disc(drawGrand, { DISCS }, pixels')], [BEHIND, "import type { Values } from '../knobs';\n", "import type { Values } from '../knobs';\nimport { DISCS } from './disc';\n"], ...plants];
    const mark = markAt(ROOT, 0.43, { w, h }), me = side(ROOT, { w, h, plants: mine }), go = (n, each = () => {}) => { for (let k = 0; k < n; k += 1) { each(k); me.picture(); } };
    go(60); me.click(mark.x, mark.y); go(130, (k) => k === 2 && me.up()); me.click(mark.x, mark.y); for (let k = 0; k < 500 && me.state.rung !== 'galaxy'; k += 1) { if (k === 2) me.up(); me.picture(); } assert.equal(me.state.rung, 'galaxy', 'never in a galaxy');
    go(60); const g = me.state.galaxy, { CARE } = me.L(GRAND); me.L('starfieldplus/sim.ts').goToHeart(g, g.visit.system, me.v); where = 'the flight to the hole'; go(700);
    for (const zoom of [1, 0.6, 0.35, 0.2]) for (const share of [1, 0.6, 0.25]) { where = `at zoom ${zoom}, detail ${share}`; g.visit.zoom = g.visit.shown = zoom; CARE.on = true; CARE.least = share; g.care.share = share; go(12, () => { g.care.share = share; }); }
    assert.ok(kernel > 200, `the kernel drew ${kernel} of ${discs}`); return `${discs} discs on the way, ${kernel} by the kernel: the same both ways`;
  },
  4() {
    const c = spawnSync('bash', ['-c', 'ls /usr/bin/clang-[0-9]* 2>/dev/null | head -1'], { encoding: 'utf8' }); if (process.platform !== 'linux' || !c.stdout?.trim()) return 'NOT PROVED HERE: no clang';
    const file = path.join(ROOT, 'app/lib/backdrops/starfieldplus/disc-kernel.ts'), bytes = () => [...fs.readFileSync(file, 'utf8').matchAll(/'([A-Za-z0-9+/=]+)'/g)].map((m) => m[1]).join(''), was = bytes(), text = fs.readFileSync(file);
    try { const r = spawnSync('bash', [path.join(ROOT, 'Temp/heart/build.sh')], { cwd: ROOT, encoding: 'utf8' }); assert.equal(r.status, 0, r.stderr); assert.equal(bytes(), was, 'the page has another kernel than disc.c makes'); } finally { fs.writeFileSync(file, text); }
    return `${Buffer.from(was, 'base64').length} bytes, made afresh the same`;
  },
};
if (TIME) {
  const G = load(), [w, h] = [600, 323], cpu = require('node:os').cpus()[0].model.trim(), base = sky(w * h), px = new Uint32Array(w * h), mid = (l) => l.sort((a, b) => a - b)[l.length >> 1].toFixed(2);
  for (const page of [0xff251520, undefined]) for (const share of page === undefined ? [0.25] : [0.25, 1]) for (const far of [2.8, 4.9, 8.4, 14, 30]) {
    const took = { true: [], false: [] }; for (let n = 0; n < 640; n += 1) { const on = (n + (n >> 1)) % 2 === 0, yaw = n * 0.001, cam = camera(yaw, -0.2, w * 0.62), v = { w, h, cam, at: [0.3 * far * Math.sin(yaw * 0.5) * 0.2, -0.2 * far, 0.98 * far], arms: [0.5, 2.6], look: { camera: cam, clock: n / 60, colour: 0xff30a0f0, white: 0xffffffff, black: 0xff000000, light: 0.3, part: 1, share, page } }; px.set(base); G.setGrand(cam, ...v.at, Math.sqrt(27) / 2, w, h); G.setArms(v.arms); G.DISCS.kernel = on; const s = performance.now(); G.drawGrand(px, w, h, v.look); const ms = performance.now() - s; if (n > 160) took[on].push(ms); }
    console.log(`TIME ${cpu}, ${w} x ${h}, detail ${share}${page === undefined ? ', no veils' : ''}, ${far} radii off: as before ${mid(took.false)} ms, by the kernel ${mid(took.true)}`);
  }
  process.exit(0);
}
let red = 0; for (const [k, f] of Object.entries(claims)) try { console.log(`ok  ${k}: ${f()}`); } catch (e) { red += 1; console.log(`RED ${k}: ${String(e.message).split('\n')[0]}`); }
process.exit(red ? 1 : 0);
