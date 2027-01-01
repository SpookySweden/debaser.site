/*
 * THE TWINS of the web's specks (cyclical/twins.ts): the kernel finds the twins the plain sums find (cyclical/threads-hand.ts), to the last one, and the work is cut into the same pictures.
 *   1 the kernel is there and is the one that finds; with none to be had, or for two sets on different grids, the plain sums do      2 on made-up sets of every awkward size and every size of bite: the same twins, the same taken, the same number of pictures
 *   3 two skies at it by turns, and one given up half way: each has its own twins      4 the kernel in the page is what Temp/map-at-rest/twins.c makes (only where clang is; else it says so)
 * Run: node Temp/check-omega-twins.cjs [--plants] (each planted fault must be caught)
 */
'use strict';
const assert = require('node:assert/strict'), path = require('node:path'), fs = require('node:fs'), { spawnSync } = require('node:child_process'), { loader } = require('./no-hitch/kit.cjs');
const ROOT = path.join(__dirname, '..'), TWINS = 'cyclical/twins.ts', HAND = 'cyclical/threads-hand.ts';
const PLANTS = {
  silent: [TWINS, 'Uint8Array.from(atob(TWIN)', 'Uint8Array.from(atob(TWIN.slice(4))'],
  grids: [TWINS, 'was.wide !== wide || was.tall !== tall || ', ''],
  swapped: [TWINS, 'new Int16Array(buffer, old + b * 2, was.n).set(was.y', 'new Int16Array(buffer, old + b * 2, was.n).set(was.x'],
  count: [TWINS, '    bitten: k.bitten,\n', '    bitten: () => k.bitten() + 400,\n'],
  left: [TWINS, '    left: k.left,\n', '    left: () => k.left() + 1,\n'],
  shared: [TWINS, 'return free.pop() ?? (', 'return (free[0] ??= '],
  tie: [HAND, '(d === near && turn < rank)', '(d === near && turn > rank)'],
};
const at = process.argv.indexOf('--plant'), plants = at < 0 ? [] : [PLANTS[process.argv[at + 1]]];
if (process.argv.includes('--plants')) {
  let missed = 0; for (const name of Object.keys(PLANTS)) { const r = spawnSync(process.execPath, [__filename, '--plant', name], { encoding: 'utf8' }), red = r.status !== 0 && /^RED/m.test(r.stdout); if (!red) missed += 1; console.log(`${red ? 'caught' : 'MISSED'} ${name}${red ? `: ${/^RED.*$/m.exec(r.stdout)[0].slice(0, 150)}` : ` ${r.stderr.slice(0, 300)}`}`); }
  process.exit(missed ? 1 : 0);
}
let seed = 4711; const luck = () => (seed = (Math.imul(seed, 1103515245) + 12345) >>> 0) / 4294967296, whole = (a, b) => a + Math.floor(luck() * (b - a + 1));
const load = () => { const L = loader(ROOT, [...plants, [HAND, 'const rowsOf = ', '(globalThis as any).LAYING = { pairLaid, TWINS };\nconst rowsOf = ']]); L(HAND); return { ...globalThis.LAYING, T: L(TWINS).TWINNING }; };
/** A set of `fill` of the grid's cells; `drift`: that one, each speck moved a little, for twins that are near. */
const setOf = (wide, tall, fill, inks, from = null, drift = 0) => { const cells = new Map(); if (from === null) { for (let y = 0; y < tall; y += 1) for (let x = 0; x < wide; x += 1) if (luck() < fill) cells.set(y * wide + x, whole(0, inks - 1)); } else for (let j = 0; j < from.n; j += 1) { const x = (from.x[j] + whole(-drift, drift) + wide * 9) % wide, y = (from.y[j] + whole(-drift, drift) + tall * 9) % tall; if (luck() < 0.93) cells.set(y * wide + x, from.ink[j]); } const list = [...cells].sort((a, b) => a[0] - b[0]), n = list.length; return { bucket: 1, n, wide, tall, x: Int16Array.from(list, ([c]) => c % wide), y: Int16Array.from(list, ([c]) => Math.floor(c / wide)), ink: Uint8Array.from(list, ([, k]) => k), luck: new Uint8Array(n), pair: null, taken: null, ways: null }; };
const found = (S, kernel, now, was, finer = 1) => { S.T.kernel = kernel; const out = { ...now }; let pictures = 1; for (const _ of S.pairLaid(out, was, now.wide, now.tall, finer)) pictures += 1; return { pair: out.pair, taken: out.taken, pictures, by: S.T.last }; };
const same = (a, b, said) => { assert.ok(Buffer.from(a.pair.buffer).equals(Buffer.from(b.pair.buffer)), `${said}: other twins`); assert.ok(Buffer.from(a.taken.buffer).equals(Buffer.from(b.taken.buffer)), `${said}: others taken`); assert.equal(a.pictures, b.pictures, `${said}: ${a.pictures} pictures by the kernel, ${b.pictures} one by one`); };
const claims = {
  1() {
    const was = setOf(90, 50, 0.3, 60), now = setOf(90, 50, 0.3, 60, was, 3); assert.equal(found(load(), true, now, was).by, 'kernel', 'the kernel is not the one that finds');
    const real = globalThis.WebAssembly; try { globalThis.WebAssembly = undefined; assert.equal(found(load(), true, now, was).by, 'plain'); } finally { globalThis.WebAssembly = real; }
    const other = setOf(81, 45, 0.3, 60), S = load(), [K, P] = [found(S, true, now, other), found(S, false, now, other)]; same(K, P, 'on different grids'); assert.equal(K.by, 'plain', 'two sets on different grids went to the kernel'); return 'the kernel finds; without one, or on different grids, the plain sums';
  },
  2() {
    const S = load(), real = { ...S.TWINS }; let specks = 0, cases = 0, pictures = 0;
    for (let turn = 0; turn < 340; turn += 1) {
      const small = turn % 5 === 0, [wide, tall] = small ? [whole(1, 40), whole(1, 30)] : [whole(40, 420), whole(20, 210)], inks = turn % 3 === 0 ? 6 : 60, was = setOf(wide, tall, luck() * 0.9, inks), now = luck() < 0.6 ? setOf(wide, tall, 0, inks, was, whole(0, 9)) : setOf(wide, tall, luck() * 0.9, inks);
      if (was.n === 0 || now.n === 0) continue;
      const least = whole(50, 60_000); Object.assign(S.TWINS, { least, most: least * 2, each: whole(1, 6) }); const finer = turn % 2 ? 1.5 : 1, [K, P] = [found(S, true, now, was, finer), found(S, false, now, was, finer)];
      assert.equal(K.by, 'kernel'); same(K, P, `case ${turn} (${wide} x ${tall}, ${was.n} to ${now.n})`); specks += now.n; cases += 1; pictures += K.pictures;
    }
    Object.assign(S.TWINS, real); assert.ok(specks > 1e6 && pictures > cases * 5, `${specks} specks, ${pictures} pictures`); return `${cases} cases, ${specks} specks over ${pictures} pictures: kernel and plain the same`;
  },
  3() {
    const S = load(), real = { ...S.TWINS }; Object.assign(S.TWINS, { least: 4000, most: 4000 }); const two = [0, 1].map((k) => { const was = setOf(200 + 60 * k, 100, 0.4, 60); return { was, now: setOf(200 + 60 * k, 100, 0, 60, was, 4) }; }), plain = two.map(({ now, was }) => found(S, false, now, was));
    S.T.kernel = true; const gone = S.pairLaid({ ...two[0].now }, two[0].was, 200, 100); gone.next(); gone.next();
    const outs = two.map(({ now }) => ({ ...now })), runs = two.map(({ was }, k) => S.pairLaid(outs[k], was, was.wide, 100)), pictures = [0, 0], over = [false, false]; while (!over.every(Boolean)) runs.forEach((run, k) => { if (over[k]) return; over[k] = run.next().done; pictures[k] += 1; });
    outs.forEach((out, k) => same({ pair: out.pair, taken: out.taken, pictures: pictures[k] }, plain[k], `sky ${k} of two by turns`)); assert.ok(pictures.every((n) => n > 5)); Object.assign(S.TWINS, real); return `two skies by turns over ${pictures.join(' and ')} pictures, a third given up: each its own twins`;
  },
  4() {
    const c = spawnSync('bash', ['-c', 'ls /usr/bin/clang-[0-9]* 2>/dev/null | head -1'], { encoding: 'utf8' }); if (process.platform !== 'linux' || !c.stdout?.trim()) return 'NOT PROVED HERE: no clang';
    const file = path.join(ROOT, 'app/lib/backdrops/cyclical/twins-kernel.ts'), bytes = () => [...fs.readFileSync(file, 'utf8').matchAll(/'([A-Za-z0-9+/=]+)'/g)].map((m) => m[1]).join(''), was = bytes(), text = fs.readFileSync(file);
    try { const r = spawnSync('bash', [path.join(ROOT, 'Temp/map-at-rest/build.sh')], { cwd: ROOT, encoding: 'utf8' }); assert.equal(r.status, 0, r.stderr); assert.equal(bytes(), was, 'the page has another kernel than twins.c makes'); } finally { fs.writeFileSync(file, text); }
    return `${Buffer.from(was, 'base64').length} bytes, made afresh the same`;
  },
};
let red = 0; for (const [k, f] of Object.entries(claims)) try { console.log(`ok  ${k}: ${f()}`); } catch (e) { red += 1; console.log(`RED ${k}: ${String(e.message).split('\n')[0]}`); }
process.exit(red ? 1 : 0);
