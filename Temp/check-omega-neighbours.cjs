/**
 * THE NEIGHBOURS OF A GALAXY SEEN FROM OUTSIDE (docs/lanes/the-sky/FEEDBACK.md, 25 December, 21:12Z): on the way out a row of discs stood as large as ever, and where it was, while the galaxy they stand round shrank to a speck.
 *   1 off (`POSTS`), every picture of the way out is the one the code before it drew (`--base <commit>`; else origin/main), and no neighbour is told a place
 *   2 from two of the galaxy's widths out to where the map takes over, each neighbour shrinks as the galaxy does, to 5 in 100
 *   3 from among its suns each is just where it was and as large
 *   4 where one came in it is the one the map shows: the same way and size as without this, to a hair
 * Run: node Temp/check-omega-neighbours.cjs [--only 2]        --plants: each planted fault must be caught
 */
const assert = require('node:assert/strict'), { createHash } = require('node:crypto'), { spawnSync } = require('node:child_process');
const { side, dotOf, into } = require('./hearth/kit.cjs'), ROOT = require('node:path').join(__dirname, '..'), argv = process.argv.slice(2), opt = (n, or = null) => { const i = argv.indexOf(n); return i < 0 ? or : argv[i + 1]; };
const GAL = 'starfieldplus/galaxy.ts', WEB = 'cyclical/websky.ts';
const PLANTS = {
  infinite: [GAL, '  if (t <= 0) return spotted;', '  if (t <= 2) return spotted;', '2'],
  within: [GAL, 'NEIGHBOURS = { from: 1.5, till: 3.5 }', 'NEIGHBOURS = { from: 0.05, till: 3.5 }', '3'],
  behind: [WEB, 'along > 0.2 && before > 0 ? before / along : length * measure', 'length * measure', '2'],
  on: ['cyclical/dive.ts', 'POSTS.on ? galaxyCameraOf(galaxy) : null', '!POSTS.on ? galaxyCameraOf(galaxy) : null', '1'],
};
const planted = () => (opt('--plant') === null ? [] : [PLANTS[opt('--plant')].slice(0, 3)]);
const hash = (a) => createHash('sha1').update(new Uint8Array(a.buffer, a.byteOffset, a.byteLength)).digest('hex').slice(0, 12);
function inOne(root, on, nth = 0) {
  const me = side(root, { hearth: true, w: 480, h: 270, f: 0.4, plants: root === ROOT ? planted() : [] });
  if (on) { me.L('starfieldplus/posts.ts').POSTS.on = true; me.L('starfieldplus/arms.ts').ARMS.on = true; }
  const g = into(me, dotOf(me, 'spiral', nth, ['burning', 'young']));
  return { me, g, R: g.portrait.radius, cam: () => ({ ...me.L('starfieldplus/whereabouts.ts').galaxyCameraOf(g) }), D: me.L('cyclical/dive.ts'), G: me.L(GAL) };
}
/** How long each neighbour is drawn, and the galaxy (its radius), in cells; and the way to each. */
function lengths({ me, R, cam, G }) {
  const c = cam(), from = { x: c.x, y: c.y, z: c.z, r: R }, out = new Map();
  for (const far of me.state.sky ?? []) { const s = G.seenFrom(far, from), ahead = s.x * c.fx + s.y * c.fy + s.z * c.fz; out.set(far.dot, { long: (s.size * c.focal) / ahead, ahead, x: s.x, y: s.y, z: s.z, size: s.size, far }); }
  return { off: Math.hypot(c.x, c.y, c.z) / R, galaxy: (R * c.focal) / -(c.x * c.fx + c.y * c.fy + c.z * c.fz), all: out };
}
const roll = (me, way) => { me.act(way); for (let j = 0; j < 26; j += 1) { me.step(); if (j % 13 === 12) me.draw(); } };
const test = {
  1() {
    const film = (root) => { const it = inOne(root, false), list = []; for (let k = 0; k < 7; k += 1) roll(it.me, 'wheel-in'); for (let k = 0; k < 26 && it.me.state.rung === 'galaxy'; k += 1) { roll(it.me, 'wheel-out'); list.push(hash(it.me.px)); } return { list, sky: it.me.state.sky }; };
    const base = opt('--base', 'origin/main'), [was, now] = [film(base), film(ROOT)];
    assert.ok(now.list.length > 3 && new Set(now.list).size > 3, '1 (there is something to compare)'); assert.deepEqual(now.list, was.list, `1 off, a picture of the way out is another than ${base}'s`);
    const it = inOne(ROOT, false); assert.ok((it.me.state.sky ?? []).length > 10 && it.me.state.sky.every((g) => g.at === undefined), '1 off, a neighbour is told a place');
    return `${now.list.length} rolls out, dot for dot; ${it.me.state.sky.length} neighbours, none with a place`;
  },
  2() {
    let worst = 0, seen = 0, rolls = 0;
    for (const nth of [0, 1, 2]) {
      const it = inOne(ROOT, true, nth), { me } = it, first = [];
      for (let k = 0; k < 5; k += 1) roll(me, 'wheel-in');
      for (let k = 0; k < 40 && me.state.rung === 'galaxy'; k += 1) { roll(me, 'wheel-out'); if (me.state.rung !== 'galaxy') break; const l = lengths(it); if (l.off >= 4) first.push(l); }
      assert.ok(first.length >= 3, `2 (${first.length} rolls from two widths out to the map)`);
      const [a, b] = [first[0], first[first.length - 1]], galaxy = b.galaxy / a.galaxy; rolls += first.length; assert.ok(galaxy < 0.75, `2 (the galaxy hardly shrank: ${galaxy.toFixed(2)})`);
      // (Those before one both times: in the picture, or as far beside it again.)
      for (const [dot, p] of a.all) { const q = b.all.get(dot); if (q === undefined || p.ahead < 0.5 || q.ahead < 0.5) continue; seen += 1; worst = Math.max(worst, Math.abs(q.long / p.long / galaxy - 1)); }
    }
    assert.ok(seen >= 10, `2 (only ${seen} neighbours before one)`); assert.ok(worst <= 0.05, `2 a neighbour shrinks otherwise than the galaxy by ${(100 * worst).toFixed(1)} in 100`);
    return `${seen} neighbours over ${rolls} rolls: at most ${(100 * worst).toFixed(1)} in 100 otherwise than the galaxy`;
  },
  3() {
    const it = inOne(ROOT, true); for (let k = 0; k < 40 && lengths(it).off > 1.2; k += 1) roll(it.me, 'wheel-in'); const l = lengths(it); assert.ok(l.off < 1.5 && l.all.size > 10, `3 (${l.off.toFixed(2)} radii off)`);
    for (const s of l.all.values()) assert.ok(s.x === s.far.x && s.y === s.far.y && s.z === s.far.z && s.size === s.far.size, '3 from within a neighbour is not where it was');
    return `${l.all.size} neighbours from ${l.off.toFixed(2)} radii off, just as they were`;
  },
  4() {
    const it = inOne(ROOT, true), { me, G, R } = it, far = me.state.sky; assert.ok(far.length > 10 && far.every((g) => g.at !== undefined), '4 no neighbour is told a place');
    // Where one came in: the place all of them agree on.
    const g = far[0], c = { x: g.at.x - g.x * g.at.off, y: g.at.y - g.y * g.at.off, z: g.at.z - g.z * g.at.off, r: R }; let turn = 0, size = 0;
    for (const f of far) { const s = { ...G.seenFrom(f, c) }; turn = Math.max(turn, Math.hypot(s.x - f.x, s.y - f.y, s.z - f.z)); size = Math.max(size, Math.abs(s.size / Math.min(0.5, f.size) - 1)); }
    assert.ok(Math.hypot(c.x, c.y, c.z) / R > 4 && turn < 1e-6 && size < 1e-6, `4 where one came in they are others: ${turn}, ${size}`);
    return `${far.length} neighbours, from ${(Math.hypot(c.x, c.y, c.z) / R).toFixed(1)} radii off: the same way and size`;
  },
};
if (argv.includes('--plants')) { let missed = 0; for (const [name, p] of Object.entries(PLANTS)) { const r = spawnSync(process.execPath, [__filename, '--plant', name, '--only', p[3]], { encoding: 'utf8' }), why = /AssertionError[^:]*: (.*)/.exec(r.stdout + r.stderr)?.[1] ?? '', red = r.status !== 0 && why.startsWith(p[3]); if (!red) missed += 1; console.log(`${red ? 'red   ' : 'MISSED'} ${name}: ${(why || (r.stdout + r.stderr).slice(-200)).slice(0, 170)}`); } process.exit(missed ? 1 : 0); }
for (const n of (opt('--only') ?? '1,2,3,4').split(',')) console.log(`ok ${n}  ${test[n]()}`);
console.log('check-omega-neighbours: passed');
