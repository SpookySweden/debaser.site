/*
 * THE AFTERGLOW's kernel (starfieldplus/packed.ts): it lays what `layPacked` lays cell by cell, to the last cell and the last kept quarter.
 *   1 the kernel is there and is the one that lays; with no WebAssembly, on a small sky, or switched off, the plain sums do      2 on made-up skies of every awkward size, fade and page: the picture and what is kept, both ways
 *   3 on the way itself (the map, into a galaxy, at its hole, AFTERGLOW off and on, another window): each picture laid both ways on the spot      4 a picture whose fades the whole numbers miss is laid plainly
 *   5 the kernel in the page is what Temp/afterglow/glow.c makes (only where clang is; else it says so)
 * Run: node Temp/check-omega-afterglow.cjs [--plants] (each planted fault must be caught) [--time: how long each way takes at the heart, by turns]
 */
'use strict';
const assert = require('node:assert/strict'), path = require('node:path'), fs = require('node:fs'), { spawnSync } = require('node:child_process'), { loader, side, markAt } = require('./no-hitch/kit.cjs');
const ROOT = path.join(__dirname, '..'), PACK = 'starfieldplus/packed.ts', GLOW = 'starfieldplus/draw-glow.ts', TIME = process.argv.includes('--time');
const PLANTS = {
  silent: [PACK, 'Uint8Array.from(atob(GLOW)', 'Uint8Array.from(atob(GLOW.slice(4))'],
  low: [PACK, 'fh, fl, ch, cl, ground)', 'fh, 0, ch, cl, ground)'],
  page: [PACK, 'fh, fl, ch, cl, ground)', 'fh, fl, ch, cl, 0)'],
  unread: [PACK, ' !== faded[v]) return false;', ' < 0) return false;'],
  unasked: [PACK, 'room.px.set(pixels);', ''],
  same: [PACK, 'room.kept[0] === kept ? 1 : 0', 'room.kept[0] === kept ? 0 : 1'],
  shifted: [PACK, 'into.byteOffset, fh', 'into.byteOffset + 16, fh'],
};
const at = process.argv.indexOf('--plant'), plants = at < 0 ? [] : [PLANTS[process.argv[at + 1]]];
if (process.argv.includes('--plants')) {
  let missed = 0; for (const name of Object.keys(PLANTS)) { const r = spawnSync(process.execPath, [__filename, '--plant', name], { encoding: 'utf8' }), red = r.status !== 0 && /^RED/m.test(r.stdout); if (!red) missed += 1; console.log(`${red ? 'caught' : 'MISSED'} ${name}: ${(r.stdout.match(/^RED.*$/m) ?? ['-'])[0].slice(0, 150)}`); }
  process.exit(missed ? 1 : 0);
}
let seed = 4711; const luck = () => (seed = (Math.imul(seed, 1103515245) + 12345) >>> 0) / 4294967296, whole = (a, b) => a + Math.floor(luck() * (b - a + 1));
const load = () => { const L = loader(ROOT, plants); return { ...L(GLOW), ...L(PACK) }; };
const same = (a, b, what) => { for (let i = 0; i < a.length; i += 1) if (a[i] !== b[i]) assert.fail(`${what}: cell ${i} of ${a.length} is ${a[i].toString(16)}, not ${b[i].toString(16)}`); };
/** The same picture laid the plain way, from copies; to be held against what the kernel makes. */
const plainly = (G, from, px, fade, turn, ground) => { const [f, into, p, was] = [Uint32Array.from(from), new Uint32Array(px.length), Uint32Array.from(px), G.PACKED.kernel]; G.PACKED.kernel = false; G.layPacked(f, into, p, fade, turn, ground); G.PACKED.kernel = was; return { into, p }; };
const claims = {
  1() {
    const one = (G, n) => { const a = G.packedOf(new Uint32Array(n).fill(0xff4080c0)), b = G.placeBeside(a); assert.notEqual(a, b); G.layPacked(a, b, new Uint32Array(n), 0.8712345, 0.3171, 0); return G.PACKED.last; }, real = globalThis.WebAssembly;
    assert.equal(one(load(), 5000), 'kernel', 'the kernel is not the one that lays'); assert.equal(one(load(), 100), 'plain');
    try { globalThis.WebAssembly = undefined; assert.equal(one(load(), 5000), 'plain'); } finally { globalThis.WebAssembly = real; }
    const G = load(); G.PACKED.kernel = false; assert.equal(one(G, 5000), 'plain'); return 'the kernel lays; without one, on a small sky and switched off, the plain sums';
  },
  2() {
    const G = load(), pages = [0, 0xff251520, 0xff000000, 0xffe8f0f4, 0xff0a0506]; let [cells, plain, lit] = [0, 0, 0];
    for (let turn = 0; turn < 90; turn += 1) {
      const n = whole(4096, 9000), page = pages[turn % pages.length], fade = [0.5 ** (1 / 60 / 0.04), 0.999999, 1e-6, 0.5][turn % 6] ?? luck(), dot = () => (luck() < 0.45 ? 0 : luck() < 0.05 ? 0xff000000 : (0xff000000 | (Math.floor(luck() ** 3 * 256) << 16) | (Math.floor(luck() ** 3 * 256) << 8) | Math.floor(luck() ** 3 * 256)) >>> 0);
      let from = G.packedOf(Uint32Array.from({ length: n }, dot)), into = G.placeBeside(from);
      for (let k = 0; k < 8; k += 1) {
        const px = k % 3 === 2 ? new Uint32Array(n) : Uint32Array.from({ length: n }, dot), t = luck(), P = plainly(G, from, px, fade, t, page); G.layPacked(from, into, px, fade, t, page); if (G.PACKED.last === 'plain') plain += 1;
        same(px, P.p, `sky ${turn}.${k} (${n} cells, fade ${fade}, page ${page.toString(16)}): the picture`); same(into, P.into, `sky ${turn}.${k}: what is kept`); cells += n; for (const p of px) if (p !== 0) lit += 1; [from, into] = [into, from];
      }
    }
    assert.ok(lit > 1e6 && plain < 40, `${lit} lit, ${plain} of 720 laid plainly`); return `720 skies, ${cells} cells: the same (${plain} laid plainly)`;
  },
  // (A knob turned in place is read at the clock's next whole second: `rephase`.)
  3() {
    const seen = { kernel: 0, plain: 0 }, took = { kernel: [], plain: [] }; let where = 'the map', turn = 0;
    globalThis.__laid = (G, P, from, into, px, fade, t, ground) => {
      const both = () => { const [f, i, p] = [Uint32Array.from(from), new Uint32Array(px.length), Uint32Array.from(px)]; P.PACKED.kernel = false; const s = performance.now(); G(f, i, p, fade, t, ground); const ms = performance.now() - s; P.PACKED.kernel = true; return { i, p, ms }; };
      turn += 1; const first = turn % 2 ? both() : null, was = first ?? { f: Uint32Array.from(from), p: Uint32Array.from(px) }, s = performance.now(); G(from, into, px, fade, t, ground); const ms = performance.now() - s; let old = first; const way = P.PACKED.last;
      if (old === null) { const [i, p] = [new Uint32Array(px.length), was.p]; P.PACKED.kernel = false; const s2 = performance.now(); G(was.f, i, p, fade, t, ground); old = { i, p, ms: performance.now() - s2 }; P.PACKED.kernel = true; }
      if (px.length > 100000 || !TIME) { seen[way] += 1; took.kernel.push(ms); took.plain.push(old.ms); } same(px, old.p, `${where}: the picture`); same(into, old.i, `${where}: what is kept`);
    };
    const [w, h] = TIME ? [600, 323] : [384, 216], mine = [[GLOW, 'if (packed) layPacked(state.glowBase as Uint32Array, state.glow as Uint32Array,', 'if (packed) (globalThis as any).__laid(layPacked, { PACKED }, state.glowBase as Uint32Array, state.glow as Uint32Array,'], ...plants];
    const mark = markAt(ROOT, 0.43, { w, h }), me = side(ROOT, { w, h, plants: mine }), go = (n, each = () => {}) => { for (let k = 0; k < n; k += 1) { each(k); me.picture(); } };
    go(TIME ? 150 : 60); me.click(mark.x, mark.y); go(130, (k) => k === 2 && me.up()); me.click(mark.x, mark.y); where = 'the way in'; for (let k = 0; k < 500 && me.state.rung !== 'galaxy'; k += 1) { if (k === 2) me.up(); me.picture(); } assert.equal(me.state.rung, 'galaxy', 'never in a galaxy');
    where = 'a sun'; go(80); const g = me.state.galaxy; me.L('starfieldplus/sim.ts').goToHeart(g, g.visit.system, me.v); where = 'to the hole'; go(TIME ? 600 : 200); g.visit.zoom = g.visit.shown = 1; where = 'at the hole'; if (TIME) { took.kernel.length = took.plain.length = 0; } go(TIME ? 500 : 80);
    if (!TIME) { const glow = me.v.afterglow; me.v.afterglow = 0; where = 'AFTERGLOW off'; go(65); me.v.afterglow = 45; where = 'AFTERGLOW 45'; go(105); me.v.afterglow = glow; me.now += 400; where = 'after a gap'; go(20); }
    const mid = (l) => l.sort((a, b) => a - b)[l.length >> 1]?.toFixed(3), late = (l) => l[Math.floor(l.length * 0.95)]?.toFixed(3); if (TIME) { const cpu = require('node:os').cpus()[0].model.trim(); return `TIME ${cpu}, at the heart, ${w} x ${h}: the plain sums ${mid(took.plain)} ms (one in twenty ${late(took.plain)}), the kernel ${mid(took.kernel)} (${late(took.kernel)})`; }
    assert.ok(seen.kernel > 300 && seen.plain < seen.kernel / 50, `laid by the kernel ${seen.kernel}, plainly ${seen.plain}`); return `${seen.kernel + seen.plain} pictures on the way, each laid both ways: the same (${seen.plain} plainly)`;
  },
  4() {
    const G = load(), n = 4100, a = G.packedOf(new Uint32Array(n).fill(0xffffffff)), b = G.placeBeside(a), faded = new Uint16Array(1024), px = new Uint32Array(n); for (let v = 0; v < 1024; v += 1) faded[v] = Math.max(0, Math.floor(v * 0.8712345 - 65.6)); faded[777] += 1;
    assert.equal(G.layByKernel(a, b, px, faded, 0.8712345, -65.6, 0), false, 'a table the whole numbers miss is laid by them all the same'); assert.ok(px.every((p) => p === 0) && b.every((p) => p === 0), 'something was touched'); faded[777] -= 1; assert.equal(G.layByKernel(a, b, px, faded, 0.8712345, -65.6, 0), true); return 'one light of 1,024 off by one: not laid by the kernel';
  },
  5() {
    const c = spawnSync('bash', ['-c', 'ls /usr/bin/clang-[0-9]* 2>/dev/null | head -1'], { encoding: 'utf8' }); if (process.platform !== 'linux' || !c.stdout?.trim()) return 'NOT PROVED HERE: no clang';
    const file = path.join(ROOT, 'app/lib/backdrops/starfieldplus/packed-kernel.ts'), bytes = () => [...fs.readFileSync(file, 'utf8').matchAll(/'([A-Za-z0-9+/=]+)'/g)].map((m) => m[1]).join(''), was = bytes(), text = fs.readFileSync(file);
    try { const r = spawnSync('bash', [path.join(ROOT, 'Temp/afterglow/build.sh')], { cwd: ROOT, encoding: 'utf8' }); assert.equal(r.status, 0, r.stderr); assert.equal(bytes(), was, 'the page has another kernel than glow.c makes'); } finally { fs.writeFileSync(file, text); }
    return `${Buffer.from(was, 'base64').length} bytes, made afresh the same`;
  },
};
let red = 0; for (const [k, f] of Object.entries(claims)) if (!TIME || k === '3') try { console.log(`ok  ${k}: ${f()}`); } catch (e) { red += 1; console.log(`RED ${k}: ${String(e.message).split('\n')[0]}`); }
process.exit(red ? 1 : 0);
