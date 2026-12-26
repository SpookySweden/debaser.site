/*
 * THE SLIDE of the web's specks (cyclical/slide.ts): the kernel draws what the plain version draws, to the last cell, and the plain one what the old sums drew.
 *   1 the kernel is there and is the one that draws; and with none to be had the plain one does      2 on made-up sets of every awkward size: kernel, plain and the sums as `darkmatter.ts` had them before
 *   3 on the map itself, sliding and standing: with the kernel and without it, picture by picture     4 the kernel in the page is what Temp/gentle-swift/slide.c makes (only where clang is; else it says so)
 *   5 at rest late in a universe no picture steps: the tones of the threads go over a speck at a time as a set takes over, and by little as their light sinks (Temp/same-for-all/bench.cjs)
 * Run: node Temp/check-omega-slide.cjs [--plants] (each planted fault must be caught)
 */
'use strict';
const assert = require('node:assert/strict'), path = require('node:path'), fs = require('node:fs'), { spawnSync } = require('node:child_process'), { loader } = require('./no-hitch/kit.cjs');
const ROOT = path.join(__dirname, '..'), SLIDE = 'cyclical/slide.ts';
const PLANTS = {
  wrap: [SLIDE, 'across > wide / 2 ? across - wide', 'across > wide ? across - wide'],
  order: [SLIDE, 'const i = found[q * 2 + 1];', 'const i = found[q * 2];'],
  tick: [SLIDE, '    had[i] = was.ink[j];\n', ''],
  tones: ['cyclical/darkmatter.ts', 'const DIMS = 0.3;', 'const DIMS = 1e-9;'],
  tail: [SLIDE, "new Int16Array(buffer, from + 4 * room * 2, room).fill(0x7fff, n);", ''],
  stale: [SLIDE, 'if (holds.ways !== ways || holds.cells !== no.length) {', 'if (holds.ways === null || holds.cells !== no.length) {'],
  silent: [SLIDE, 'Uint8Array.from(atob(SLIDE)', 'Uint8Array.from(atob(SLIDE.slice(4))'],
};
const at = process.argv.indexOf('--plant'), plants = at < 0 ? [] : [PLANTS[process.argv[at + 1]]];
if (process.argv.includes('--plants')) {
  let missed = 0; for (const name of Object.keys(PLANTS)) { const r = spawnSync(process.execPath, [__filename, '--plant', name], { encoding: 'utf8' }), red = r.status !== 0 && /^RED/m.test(r.stdout); if (!red) missed += 1; console.log(`${red ? 'caught' : 'MISSED'} ${name}${red ? `: ${/^RED.*$/m.exec(r.stdout)[0].slice(0, 130)}` : ''}`); }
  process.exit(missed ? 1 : 0);
}
let seed = 12345; const luck = () => (seed = (Math.imul(seed, 1103515245) + 12345) >>> 0) / 4294967296, whole = (a, b) => a + Math.floor(luck() * (b - a + 1));
const load = () => loader(ROOT, plants)(SLIDE);
const claims = {
  1() {
    const real = globalThis.WebAssembly, one = (S) => { const set = { n: 5, wide: 9, tall: 5, x: Int16Array.of(1, 2, 3, 4, 5), y: Int16Array.of(1, 1, 2, 2, 3), luck: new Uint8Array(5), ink: new Uint8Array(5), pair: new Int32Array(5).fill(-1), taken: new Uint8Array(0) }, was = { ...set, n: 0 }; const px = new Uint32Array(9 * 5); const n = S.slideAll(px, new Uint8Array(45), new Uint8Array(9 * 7), Uint32Array.of(7), set, S.waysOf(set, was), 256, 256, { w: 9, h: 5, by: 1, ox: 0, oy: 0, ws: 9, hs: 5 }); assert.equal(n, 5); return S.SLIDING.last; };
    assert.equal(one(load()), 'kernel', 'the kernel is not the one that draws');
    try { globalThis.WebAssembly = undefined; assert.equal(one(load()), 'plain'); } finally { globalThis.WebAssembly = real; }
    return 'the kernel draws; without one, the plain sums';
  },
  2() {
    const S = load(); let drawn = 0, cases = 0;
    for (let turn = 0; turn < 260; turn += 1) {
      const [wide, tall] = [whole(8, 300), whole(6, 160)], fill = luck(), setOf = () => { const x = [], y = []; for (let b = 0; b < tall; b += 1) for (let a = 0; a < wide; a += 1) if (luck() < fill) { x.push(a); y.push(b); } const n = x.length; return { n, wide, tall, x: Int16Array.from(x), y: Int16Array.from(y), luck: Uint8Array.from({ length: n }, () => whole(0, 255)), ink: Uint8Array.from({ length: n }, () => whole(0, 59)), pair: null, taken: null }; };
      const [now, was] = [setOf(), setOf()]; now.pair = new Int32Array(now.n).fill(-1); now.taken = new Uint8Array(was.n);
      for (let i = 0; i < now.n; i += 1) { const j = whole(0, was.n * 1.3); if (j < was.n && !now.taken[j]) { now.pair[i] = j; now.taken[j] = 1; } }
      const ways = S.waysOf(now, was), lit = Uint32Array.from({ length: 60 }, (_, k) => 0xff000000 + k + 1);
      for (let k = 0; k < 6; k += 1) {
        const by = k % 3 === 0 ? 1 : 0.4 + luck() * 2.4, [w, h] = [whole(5, 320), whole(5, 200)], [ws, hs] = [Math.round(wide * by), Math.round(tall * by)], seen = { w, h, by, ox: luck() * wide * by, oy: luck() * tall * by, ws, hs }, part = [0, 1, 255, 256][k] ?? whole(0, 256), share = k % 2 ? 256 : whole(0, 256);
        const no0 = Uint8Array.from({ length: w * (h + 2) }, () => Number(luck() < 0.5)), run = (kernel) => { S.SLIDING.kernel = kernel; const [px, mark, no] = [new Uint32Array(w * h), new Uint8Array(w * h), no0.slice()]; const n = S.slideAll(px, mark, no, lit, now, ways, part, share, seen); return { px, mark, no, n }; };
        const [K, P] = [run(true), run(false)];
        // (The sums as they were: in the universe's own places, with fractions. A twin's ink goes over by the speck's own number.)
        const O = new Uint32Array(w * h), full = no0.slice(), e = part / 256, fold = (v, s) => v - s * Math.floor(v / s); let old = 0;
        for (let i = 0; i < now.n; i += 1) { if (now.luck[i] >= share) continue; const j = now.pair[i]; let [X, Y] = [now.x[i], now.y[i]]; if (j >= 0) { let [dx, dy] = [X - was.x[j], Y - was.y[j]]; if (dx > wide / 2) dx -= wide; else if (dx < -wide / 2) dx += wide; if (dy > tall / 2) dy -= tall; else if (dy < -tall / 2) dy += tall; X = fold(was.x[j] + dx * e, wide); Y = fold(was.y[j] + dy * e, tall); } else if (now.luck[i] >= part) continue; let cx = Math.floor((X + 0.5) * by - seen.ox); if (cx < 0) cx += ws; let cy = Math.floor((Y + 0.5) * by - seen.oy); if (cy < 0) cy += hs; if (cx < 1 || cx >= w - 1 || cy < 1 || cy >= h - 1 || full[(cy + 1) * w + cx]) continue; full[(cy + 1) * w + cx] = 1; O[cy * w + cx] = lit[j >= 0 && (Math.imul(i + 1, 0x9e3779b1) >>> 24) >= part ? was.ink[j] : now.ink[i]]; old += 1; }
        const where = `case ${turn}.${k} (${wide} x ${tall} on ${w} x ${h}, part ${part})`; assert.ok(Buffer.from(P.px.buffer).equals(Buffer.from(O.buffer)), `${where}: the plain one is not the old one`); assert.equal(P.n, old); assert.equal(K.n, P.n, `${where}: ${K.n} by the kernel, ${P.n} one by one`);
        for (const q of ['px', 'mark']) assert.ok(Buffer.from(K[q].buffer).equals(Buffer.from(P[q].buffer)), `${where}: the kernel's ${q} are others`); assert.deepEqual(K.no.subarray(w), P.no.subarray(w)); drawn += old; cases += 1;
      }
    }
    assert.ok(drawn > 1e5); return `${cases} cases, ${drawn} specks: kernel, plain and old the same`;
  },
  3() {
    const T = require('./THE-VIEW/load.cjs'), [w, h] = [384, 216], sky = (kernel) => { const e = T.engine((file, text) => { for (const [f, from, to] of plants) if (file.replace(/\\/g, '/').endsWith(f)) text = text.replace(from, () => to); return text; }); e.lib('cyclical/rails.ts').GENTLE.from = 0; const S = e.lib('cyclical/slide.ts'); S.SLIDING.kernel = kernel; const { V, clock, palette } = e, values = e.values({ minutes: 10, cell: 5, pointer: 'ignore' }), env = { w, h, pointer: null, solids: [], random: T.random(7), ground: 0 }; let t = e.moment(505, 0.6, 10); clock.now = t; const state = V.surveyEngine.init(env, values), px = new Uint32Array(w * h); const one = () => { t += 1000 / 60; clock.now = t; px.fill(0); V.surveyEngine.step(state, values, env); V.surveyEngine.render(state, values, px, palette, env); }; return { S, one, env, px, whole: () => { clock.now = t; V.surveyEngine.action(state, 'survey', values, env); } }; };
    const [a, b] = [sky(true), sky(false)], ways = new Set(); for (const v of [a, b]) { v.one(); v.whole(); }
    for (let i = 0; i < 260; i += 1) { for (const v of [a, b]) { if (i > 120) v.env.pointer = { x: w / 2 + 40 * Math.cos(i / 20), y: h / 2 + 40 * Math.sin(i / 20), down: true }; v.one(); ways.add(v.S.SLIDING.last); } assert.ok(Buffer.from(a.px.buffer).equals(Buffer.from(b.px.buffer)), `picture ${i} is another without the kernel`); }
    assert.ok(ways.has('kernel') && ways.has('plain'), `drawn by ${[...ways]}`); return '260 pictures of the whole universe, at rest and dragged, the same with the kernel and without';
  },
  4() {
    const c = spawnSync('bash', ['-c', 'ls /usr/bin/clang-[0-9]* 2>/dev/null | head -1'], { encoding: 'utf8' }); if (process.platform !== 'linux' || !c.stdout?.trim()) return 'NOT PROVED HERE: no clang';
    const file = path.join(ROOT, 'app/lib/backdrops/cyclical/slide-kernel.ts'), bytes = () => [...fs.readFileSync(file, 'utf8').matchAll(/'([A-Za-z0-9+/=]+)'/g)].map((m) => m[1]).join(''), was = bytes(), text = fs.readFileSync(file);
    try { const r = spawnSync('bash', [path.join(ROOT, 'Temp/gentle-swift/build.sh')], { cwd: ROOT, encoding: 'utf8' }); assert.equal(r.status, 0, r.stderr); assert.equal(bytes(), was, 'the page has another kernel than slide.c makes'); } finally { fs.writeFileSync(file, text); }
    return `${Buffer.from(was, 'base64').length} bytes, made afresh the same`;
  },
  5() {
    // (Five seconds of a cycle of ten minutes, the map at rest: a set takes over at 44:33, on another grid, and at 44:42, and the light passes 0.6 at 44:49 (at 44:43.5 till 2026-12-26: it is asked of the hour, not the seconds, so look again where it passes when `tones` is caught no more). A cell counts when its light changes by 4 of 255 or more.)
    const B = require('./same-for-all/bench.cjs'); let was = null, most = 0;
    B.come({ t: B.moment(2484, 44.845), before: 6.4, plants, go: ({ px, back }) => { if (back < 3.6) { if (was !== null) { let n = 0; for (let i = 0; i < px.length; i += 1) if (px[i] !== was[i] && Math.abs(B.lum(px[i]) - B.lum(was[i])) >= 4) n += 1; most = Math.max(most, n); } was = px.slice(); } } });
    assert.ok(most < 1300, `${most} cells change their light in one picture (1,300 at most)`); return `at rest from 44:29 to 44:50 no picture changes the light of more than ${most} cells`;
  },
};
let red = 0; for (const [k, f] of Object.entries(claims)) try { console.log(`ok  ${k}: ${f()}`); } catch (e) { red += 1; console.log(`RED ${k}: ${e.message.split('\n')[0]}`); }
process.exit(red ? 1 : 0);
