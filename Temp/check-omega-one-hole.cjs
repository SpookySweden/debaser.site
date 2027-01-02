/**
 * ONE BLACK HOLE, EVERYWHERE (`one-hole.ts`, `one-hole-map.ts`; docs/lanes/one-hole/BRIEF.md, "Prove"), on universe 456, by the site's own code:
 *   SAME: switched off, every picture is as without it, cell for cell: main's with today's ending, claude/drawing-out's with THE DRAWING OUT (else said so);
 *   TWICE: a moment come to in steps and the same moment come to at once have the same dots, to the last bit; and nothing that places them is a built-in
 *          sine, power or exponential;
 *   RUB OUT: with no galaxy to eat and nothing behind it, a hole is its disc, quite black, and not one cell more; in the bench, on the map, in the ending;
 *   STEPS: at 30 pictures a second and a cycle of 10 minutes no hole jumps, swells or is gone from one picture to the next, the light of its ring neither,
 *          and the dark's edge nowhere jumps: from 44:00 to 50:36, through every meeting and every hole going in. Red on film-2's code (it is asked too);
 *   ROUND: a disc of 6, 24 and 120 cells is as wide as high, and black;
 *   TURNS: a third nearer the ring goes about twice as quick; at 6 cells across it is still a tilted ring, clear of its disc, and it turns;
 *   FED: a hole that takes much has a full ring, one that takes little a few dots, one that takes nothing any more none;
 *   BEHIND: a galaxy right behind a hole is two short arcs on opposite sides, one beside it one dot, one far off one dot in its place;
 *   MEETS: two holes take several seconds to be one, come nearer all the time, and are never two in one picture and one in the next.
 *   CIRCLE: whatever stands behind a hole, a thread, a galaxy with a shape or a crowd, no light goes evenly round it on more than three quarters of its way,
 *           and bent dust is no thicker than it was;
 *   HEAT: the nearer the inner edge the hotter, from deep red to nearly white; dull where little falls in; the far part in the galaxy's own colour;
 *   SHORT WAY: the stars settled in a ring are worked out by a shorter way: the same dots, to the last bit, on the map and in the ending;
 *   KERNELS: the stars and THE DRAWING OUT's dust by the small kernels, and by the plain way: the same pictures, cell for cell;
 *   DIFFER: rings differ by what fell in lately for the hole's weight: one that has just taken much is nearly white, a hungry one dull red, but as full (15:29Z and 16:02Z, 25 December: darker, not a wire);
 *   DRAWN AGAIN: one moment drawn twice (a tiny ring shows one of its two steps in the first picture of a view, both from the second on: `TINY`): the two differ in cells of the tiny rings alone, and each dot that is another lies no farther from one that was
 *          there than a step can carry it; no hole's place or size is another, nor a word said of it; and a tenth of a second later whoever drew it once, whoever drew it twice and whoever only comes then have one picture (check-omega-rolls and -home-off draw a
 *          moment twice, and do it without the two steps: this is what they don't see);
 *   TAKES OVER: near by a galaxy gives way to its own stars over half a second, some at each picture, never all at once.
 * Plants (each must fail its own claim). Run: node Temp/check-omega-one-hole.cjs
 */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFile, execFileSync } = require('node:child_process');
const { engine, random, REPO } = require('./THE-VIEW/load.cjs');

const PLANTS = {
  'on when it is off': ['one-hole-switch.ts', 'export const ONE_HOLE = { on: false };', 'export const ONE_HOLE = { get on() { return true; }, set on(_) {} };', /SAME/],
  'a dot by chance': ['one-hole-fast.ts', 'k.dx[n] = dx;', 'k.dx[n] = dx + Math.random() * 0.01;', /TWICE/],
  'the kernel goes wrong': ['one-hole-fast.ts', 'RING.lag, RING.thick,', 'RING.lag, RING.thick * 1.001,', /KERNELS/],
  'the dust kernel goes wrong': ['mass-draw.ts', 'THINS, perStep, COPIES.up, COPIES.down', 'THINS, perStep, COPIES.up, COPIES.down * 1.01', /KERNELS/],
  'a light round the disc': ['one-hole.ts', 'x <= Math.min(w - 1, mx + half - 0.5); x += 1) pixels[y * w + x] = BLACK;', 'x <= Math.min(w - 1, mx + half - 0.5); x += 1) pixels[y * w + x] = x > mx + half - 1.5 ? 0xff888888 : BLACK;', /RUB OUT/],
  'gone as it touches the edge': ['mass-holes.ts', 'if (u >= 1) return null;', 'if (u > 0) return null;', /STEPS/],
  'one at once': ['one-hole-map.ts', 'if (!(f >= union.at && f < union.at + MEETS)) continue;', 'if (!(f >= union.at + MEETS / 2 && f < union.at + MEETS)) continue;', /STEPS/],
  'an oval disc': ['one-hole.ts', 'const left = r * r - dy * dy;', 'const left = r * r - 1.4 * dy * dy;', /ROUND/],
  'all of it as quick': ['one-hole.ts', '(RING.turn * rho * Math.sqrt(rho))', '(RING.turn * RING.ring * Math.sqrt(RING.ring))', /TURNS/],
  'a small ring on its disc': ['one-hole.ts', 'RING.inner + 0.3 * tiny(r)', '0.6', /TURNS/],
  'a full ring for all': ['one-hole-map.ts', '/ (taken + STARS.few)', '/ Math.max(1, taken)', /FED/],
  'one side only': ['one-hole.ts', 'if (bright < 0.05) continue;', 'continue;', /BEHIND/],
  'light made out of nothing': ['one-hole.ts', '(part < 1 && luck32(x, y, 71) >= part) || ', '', /CIRCLE/],
  'as hot everywhere': ['one-hole.ts', 'hot = c01((RING.ring + RING.uneven - rho) / (RING.ring + RING.uneven - inner))', 'hot = c01(0.9)', /HEAT/],
  'the short way goes wrong': ['one-hole.ts', 'const rho0 = RING.ring + from[body ? at + 9 : at + 5];\n    const p0', 'const rho0 = RING.ring + from[body ? at + 9 : at + 5] * 0.999;\n    const p0', /SHORT WAY/],
  'all rings alike': ['one-hole-map.ts', 'return Math.min(1, FEEDS.most * v * Math.sqrt(v));', 'return 0.7;', /DIFFER/],
  'an even arc': ['one-hole.ts', 'if (steps > 6 && luck(k, steps, Math.floor(hole.r * 4) + 83) < end * 0.7) continue;', '', /BEHIND/],
  'all its stars at once': ['one-hole-map.ts', 'Math.min(1, (since * seconds) / TAKES)', '1', /TAKES OVER/],
  'one step behind for good': ['one-hole-map.ts', 'if (kept.is.at !== is) Object.assign(kept,', 'if (kept.is.at < is - (kept.long.is ? 2 : 1)) Object.assign(kept,', /DRAWN AGAIN/],
  'the second drawing moves the holes': ['one-hole-map.ts', '  const { w, h } = ask;\n  PULSED.much =', '  const { w, h } = ask;\n  for (const one of shown) if (TINIES.get(cycle)?.all.get(one.id)?.next != null) one.discs[0].x += 1;\n  PULSED.much =', /DRAWN AGAIN/],
  'they stand still': ['one-hole.ts', 'let far = start * x8 * x8;', 'let far = start;', /MEETS/],
};
const plant = PLANTS[process.env.HOLE_PLANT ?? ''];
const PARTS = 12;
/** (Claims that take long go by themselves: part 10.) */
const APART = /^(?:SHORT WAY|DIFFER|TAKES OVER|MEETS)/;
if (process.env.HOLE_CHILD !== '1') {
  const run = (name, part) => new Promise((done) => {
    execFile(process.execPath, [__filename], { env: { ...process.env, HOLE_CHILD: '1', HOLE_PLANT: name, HOLE_PART: String(part) }, encoding: 'utf8', maxBuffer: 1 << 26 }, (error, out, err) => done({ name, part, code: error ? 1 : 0, out: `${out}${err}` }));
  });
  (async () => {
    // (Part 0: everything but SAME and STEPS; 1 to 4: SAME; 5 to 8: STEPS, a quarter of the way each; 9 and 11: KERNELS, the map and the ending; 10: SHORT WAY and what comes after it.)
    const partOf = (want) => (want.test('SAME') ? 1 : want.test('STEPS') ? 6 : want.test('KERNELS') ? 9 : ['SHORT WAY', 'DIFFER', 'TAKES OVER', 'MEETS'].some((v) => want.test(v)) ? 10 : 0);
    // (Two holes become one on the picture itself in the first quarter.)
    const jobs = [...Array.from({ length: PARTS }, (_, k) => ['', k]), ...Object.entries(PLANTS).map(([name, p]) => [name, name === 'one at once' ? 5 : partOf(p[3])])];
    const all = [];
    await Promise.all(Array.from({ length: 4 }, async () => { while (jobs.length > 0) all.push(await run(...jobs.shift())); }));
    let missed = 0;
    for (const one of all.filter(({ name }) => name === '').sort((a, b) => a.part - b.part)) { process.stdout.write(one.out); missed += one.code; }
    for (const [name, [, , , want]] of Object.entries(PLANTS)) {
      const { out } = all.find((one) => one.name === name);
      const bad = out.split('\n').filter((l) => l.includes('FAIL'));
      const red = bad.some((l) => want.test(l));
      if (!red) missed += 1;
      console.log(`  ${red ? 'red ' : 'MISS'} plant ${name}: ${bad.map((l) => l.trim().slice(5, 130)).join(' | ') || out.slice(-400)}`);
    }
    if (missed === 0) console.log(`check-omega-one-hole: green, and ${Object.keys(PLANTS).length} plants red`);
    process.exit(missed === 0 ? 0 : 1);
  })();
  return;
}

let failed = 0;
const claim = (name, fn) => {
  if (plant !== undefined && !plant[3].test(name)) return;
  if ([9, 11].includes(Number(process.env.HOLE_PART)) !== name.startsWith('KERNELS') || (Number(process.env.HOLE_PART) === 10) !== APART.test(name)) return;
  try {
    const said = fn();
    console.log(`  ok   ${name}${said ? `: ${said}` : ''}`);
  } catch (error) {
    failed += 1;
    console.log(`  FAIL ${name}: ${String(error.message).split('\n')[0]}`);
  }
};
const planted = (file, source) => {
  if (plant === undefined || !file.replace(/\\/g, '/').endsWith(`cyclical/${plant[0]}`)) return source;
  assert.equal(source.split(plant[1]).length, 2, 'the plant finds its place');
  return source.replace(plant[1], () => plant[2]);
};
const N = 456;
/** The most from one picture to the next: the edge (cells), a hole's place and size (by the root of its half width), a ring's light (its share). */
const LIMIT = { line: 2, far: 1.5, light: 0.12 };
/** The site's engine: `one`, this lane's switch (undefined: as it stands); `mass`, THE DRAWING OUT's. */
function site(one, mass, edit = planted) {
  const e = engine(edit);
  e.lib('cyclical/drawing-in.ts').DRAWN.from = 0;
  e.lib('cyclical/drawing-in.ts').MASS.on = mass;
  if (one !== undefined) e.lib('cyclical/one-hole.ts').ONE_HOLE.on = one;
  e.GROUND = e.lib('theme.ts').themeGround('signal', true);
  return e;
}
function sky(e, m, { w = 480, h = 270, whole = false, z = 0, x = 0.5, y = 0.25, n = N, frames = 2 } = {}) {
  const env = { w, h, pointer: null, solids: [], random: random(7), ground: e.GROUND };
  const values = e.values({ minutes: 10 });
  const px = new Uint32Array(w * h);
  e.clock.tick = 0;
  e.clock.now = e.moment(n, m / 60, 10) - frames * 33;
  const state = e.V.surveyEngine.init(env, values);
  if (whole) e.V.surveyEngine.action(state, 'survey', values, { ...env, still: true });
  if (z > 0) {
    const { root } = state.cosmos;
    root.cam = { x, y, z, lift: 0 };
    root.camTo = { ...root.cam };
    root.roamed = true;
  }
  const go = (to) => {
    e.clock.now = e.moment(n, to / 60, 10);
    e.V.surveyEngine.step(state, values, env);
    px.fill(0);
    e.V.surveyEngine.render(state, values, px, e.palette, env);
    return px;
  };
  for (let k = frames - 1; k >= 0; k -= 1) go(m - (k * 33) / 10000);
  return { state, env, px, go };
}
const PART = Number(process.env.HOLE_PART);
const git = (...args) => execFileSync('git', args, { cwd: REPO, encoding: 'utf8', maxBuffer: 1 << 26, stdio: ['ignore', 'pipe', 'ignore'] });

if (PART === 0) claim('DRAWN AGAIN: one moment drawn twice differs in the tiny rings alone, by no more than a step, and is one again a tenth of a second later', () => {
  const e = site(true, false), map = e.lib('cyclical/one-hole-map.ts'), { RING, roomAt } = e.lib('cyclical/one-hole.ts'), { TINY } = map, seen = { cells: 0, rings: 0, pictures: 0, dots: 0, words: 0, without: 0, after: 0, under: 0, alone: 0, onWay: 0, faint: 0 }, lone = [], strays = [];
  // (The deep field behind the web is read a slice a picture, and the map's marks have a claim of their own: neither is a ring's.)
  e.lib('cyclical/deepfield.ts').DEEP.from = Infinity;
  const { FALL } = e.lib('cyclical/rails.ts'), TENTH = 0.1 / 10, W2 = 480, H2 = 270;
  for (const [n, m] of [[456, 20], [456, 32], [456, 44], [3950, 34], [3927, 31]]) {
    // (One view for all of them, whenever they come: the map still spreads, and a page sets its view as it opens.)
    const at = (frames, to) => sky(e, to, { n, frames, z: 1 / e.spreadAt(m / 60) }), once = at(1, m), twice = at(1, m), { cycle } = twice.state.cosmos;
    const ids = () => new Map(map.LAST.shown.map((one) => [one.id, { discs: one.discs.map((d) => [d.x, d.y, d.r]), dots: map.tinyDots(cycle, one.id), r: one.discs[0].r }]));
    const first = twice.px.slice(), was = ids(), { ws, hs } = map.LAST.ask;
    const words = () => [...was.values()].slice(0, 12).map(({ discs: [[x, y]] }) => e.V.surveyEngine.probe(twice.state, x, y, e.values({ minutes: 10 }), twice.env));
    const said = words();
    // (Drawn again, and no step between: the same moment.)
    twice.px.fill(0);
    e.V.surveyEngine.render(twice.state, e.values({ minutes: 10 }), twice.px, e.palette, twice.env);
    const second = twice.px, is = ids(), ring = new Uint8Array(W2 * H2);
    assert.deepEqual([...is].map(([id, one]) => [id, one.discs]), [...was].map(([id, one]) => [id, one.discs]), `universe ${n}, minute ${m}: a hole stands elsewhere, or is another size, in the second drawing`);
    assert.deepEqual(words(), said, `universe ${n}, minute ${m}: another word is said of a hole`);
    seen.words += said.filter((text) => text !== null).length;
    for (const [id, now] of is) {
      const then = was.get(id);
      if (now.dots === undefined || then.dots === undefined) continue;
      seen.rings += 1;
      // (The quickest are at the inner edge: how far they go in a step, a long one where the ring is small. And a cell for where in its own it stood.)
      const inner = RING.inner * roomAt(now.r), pace = (2 * Math.PI * inner * now.r) / (RING.turn * (RING.inner / RING.ring) ** 1.5), step = TINY.step * (now.r < TINY.small ? 2 : 1), most = pace * step + 1.5;
      const list = ({ n: many, x, y, who }) => Array.from({ length: many }, (_, k) => [x[k], y[k], who[k]]), [a, b] = [list(then.dots), list(now.dots)];
      for (const [x, y] of [...a, ...b]) for (const kx of ws > 0 ? [-1, 0, 1] : [0]) for (const ky of hs > 0 ? [-1, 0, 1] : [0]) { const [cx, cy] = [Math.floor(x + kx * ws), Math.floor(y + ky * hs)]; if (cx >= 0 && cy >= 0 && cx < W2 && cy < H2) ring[cy * W2 + cx] = 1; }
      for (const [from, to] of [[a, b], [b, a]]) for (const [x, y, galaxy] of from) { seen.dots += 1; const far = Math.min(...to.map(([u, v]) => Math.hypot(u - x, v - y))); if (far > most) { const [px, py] = now.discs[0], off = Math.hypot(x - px, y - py) / now.r, end = roomAt(now.r) * (RING.ring + RING.uneven), left = cycle.swallow[galaxy - 1] - twice.state.cosmos.rails.t;
        // (A ring numbers its galaxies from one.)
        // (Past the ring's end a star is on its way in: the first of a galaxy that has just begun to fall, or the last of one. Its own bound: its galaxy is falling now, or has within a step. In the ring there is no such thing.)
        if (off > end && left > -2 * TENTH / 60 && left < FALL * 1.1) { seen.onWay += 1; continue; }
        seen.alone += 1; lone.push(`universe ${n}, minute ${m}, hole ${id} (${now.r.toFixed(1)} cells), ${from === a ? 'gone' : 'come'}, ${far.toFixed(1)} cells from any other, ${off.toFixed(1)} half widths off the hole, where the ring ends at ${(roomAt(now.r) * (RING.ring + RING.uneven)).toFixed(1)}`); } }
    }
    // (The control: the same sky drawn twice without the two steps. What is another there too is not the rings'.)
    TINY.on = false;
    const plain = at(1, m), before = plain.px.slice();
    plain.px.fill(0);
    e.V.surveyEngine.render(plain.state, e.values({ minutes: 10 }), plain.px, e.palette, plain.env);
    TINY.on = true;
    let other = 0;
    for (let k = 0; k < first.length; k += 1) if (before[k] !== plain.px[k]) seen.without += 1;
    for (let k = 0; k < first.length; k += 1) if (first[k] !== second[k] && before[k] === plain.px[k]) {
      other += 1;
      if (ring[k] === 1) continue;
      // (Whose it is: the nearest hole's, by its own size, going round the map.)
      const [x, y] = [(k % W2) + 0.5, Math.floor(k / W2) + 0.5]; let best = null;
      for (const [id, one] of is) for (const [hx, hy, hr] of one.discs) for (const kx of ws > 0 ? [-1, 0, 1] : [0]) for (const ky of hs > 0 ? [-1, 0, 1] : [0]) { const off = Math.hypot(hx + kx * ws - x, hy + ky * hs - y) / hr; if (best === null || off < best.off) best = { id, off, r: hr, known: one.dots !== undefined, was: was.get(id)?.dots !== undefined, n: one.dots?.n }; }
      // (A cell all but dark, under 8 of 255 in every colour, no farther off than the ring ends: a dot's last light, that no eye sees.)
      const dim = (v) => (v & 255) < 8 && ((v >>> 8) & 255) < 8 && ((v >>> 16) & 255) < 8;
      if (dim(first[k]) && dim(second[k]) && best.off <= roomAt(best.r) * (RING.ring + RING.uneven)) { seen.faint += 1; continue; }
      strays.push(`${n}:${m} cell ${k % W2},${Math.floor(k / W2)} ${(first[k] >>> 0).toString(16)} then ${(second[k] >>> 0).toString(16)}, hole ${best.id} (${best.r.toFixed(2)} cells, its dots ${best.was} ${best.known} ${best.n}), ${best.off.toFixed(1)} half widths off`);
    }
    seen.cells += other; seen.pictures += 1;
    // A tenth of a second later: who drew it once, who drew it twice, and who comes only then (and has two pictures, as anybody has a moment after). Every ring is the same for all three, dot for dot, and every cell of one.
    // (Not the whole picture: the web's threads go by how many pictures a page has drawn, rings or none.)
    const later = m + TENTH, rings = ({ state }) => new Map(map.LAST.shown.map((one) => [one.id, { disc: one.discs.map((d) => [d.x, d.y, d.r]), dots: map.tinyDots(state.cosmos.cycle, one.id) }]));
    const [p, q] = [once, twice].map((one) => { one.go(m + TENTH / 2); one.go(later); return { px: one.px.slice(), rings: rings(one) }; }), came = at(2, later), anew = { px: came.px.slice(), rings: rings(came) };
    for (const [what, one] of [['drew it twice', q], ['has only come then', anew]]) {
      assert.deepEqual([...one.rings], [...p.rings], `universe ${n}, minute ${m}, a tenth of a second later: who ${what} has other rings than who drew it once`);
      for (const { dots } of p.rings.values()) for (let k = 0; k < (dots?.n ?? 0); k += 1) for (const kx of ws > 0 ? [-1, 0, 1] : [0]) for (const ky of hs > 0 ? [-1, 0, 1] : [0]) {
        const [cx, cy] = [Math.floor(dots.x[k] + kx * ws), Math.floor(dots.y[k] + ky * hs)];
        if (cx < 0 || cy < 0 || cx >= W2 || cy >= H2) continue;
        seen.after += 1;
        if (one.px[cy * W2 + cx] !== p.px[cy * W2 + cx]) seen.under += 1;
      }
    }
  }
  if (strays.length > 0) console.log(`       cells of no ring dot (${strays.length} of ${seen.cells}): ${strays.slice(0, 14).join('; ')}`);
  if (lone.length > 0) console.log(`       dots with none within a step (${lone.length} of ${seen.dots}): ${lone.slice(0, 12).join('; ')}`);
  assert.equal(strays.length, 0, `${strays.length} cells are another, and no tiny ring's: ${strays[0]}`);
  assert.equal(seen.alone, 0, `${seen.alone} of ${seen.dots} dots have none within a step in the other drawing, and are not on their way in: ${lone[0]}`);
  assert.ok(seen.onWay < seen.dots / 200, `${seen.onWay} of ${seen.dots} dots are stars newly on their way in, or the last of them: too many for a tenth of a second`);
  assert.ok(seen.faint <= seen.cells / 1000, `${seen.faint} of ${seen.cells} cells are faint ones at a ring's edge`);
  // (A ring's dot lies over the web, and the brighter of the two is seen: here and there a thread that is another for who has drawn more pictures outshines it.)
  assert.ok(seen.under < seen.after / 200, `${seen.under} of ${seen.after} ring cells are another a tenth of a second later`);
  assert.ok(seen.cells > 0 && seen.rings > 20, `${seen.rings} tiny rings, ${seen.cells} cells another: nothing is proved`);
  return `${seen.cells} cells of ${seen.pictures} x ${W2 * H2} are another in the second drawing, all in ${seen.rings} tiny rings, ${seen.dots} dots within a step but ${seen.onWay} stars newly on their way in from outside the rings, ${seen.faint} cells all but dark (without the two steps ${seen.without} are another, which are not the rings'); ${seen.words} words the same; a tenth of a second later every ring is one again for who drew it once, twice, or only comes then: ${seen.after - seen.under} of ${seen.after} of their cells (the rest outshone by a thread)`;
});

if (PART >= 1 && PART <= 4) {
  const mass = PART > 2;
  const ref = mass ? 'origin/claude/drawing-out' : 'origin/main';
  claim(`SAME: ${mass ? "claude/drawing-out's ending" : "main's map"}, ${PART % 2 === 1 ? 'resting' : 'whole'}`, () => {
    let base = '';
    try {
      // Joined on main as one commit, the shared ancestor is from before that ending: then its own commit is asked.
      base = git('merge-base', 'HEAD', ref).trim();
      if (mass && !git('show', `${base}:app/lib/backdrops/cyclical/drawing-in.ts`).includes('MASS =')) base = '939f5f85c';
      git('show', `${base}:app/lib/backdrops/cyclical/sim.ts`);
    } catch {
      return `NOT LOOKED AT: there is no ${ref} here`;
    }
    const changed = new Set(git('diff', '--name-only', base, '--', 'app').split('\n').filter(Boolean));
    const old = engine((file, source) => {
      const name = path.relative(REPO, file).replace(/\\/g, '/');
      return changed.has(name) ? git('show', `${base}:${name}`) : source;
    });
    const law = old.lib('cyclical/drawing-in.ts');
    law.DRAWN.from = 0;
    if (law.MASS !== undefined) law.MASS.on = mass;
    old.GROUND = old.lib('theme.ts').themeGround('signal', true);
    // (It is on since 1 January 2027: off is asked for, of both.)
    // (The ending's own commit is from before there was such a file.)
    if (!mass || git('ls-tree', '--name-only', base, 'app/lib/backdrops/cyclical/one-hole.ts').trim() !== '') old.lib('cyclical/one-hole.ts').ONE_HOLE.on = false;
    { const { LADDER } = old.lib('cyclical/darkmatter.ts'); if (LADDER !== undefined) LADDER.on = false; }
    const now = site(false, mass);
    // (Nor is the web's grid asked here, one for everybody since 2 January 2027: `check-omega-one-grid.cjs`.)
    Object.assign(now.lib('cyclical/darkmatter.ts').LADDER, { on: false });
    // (Nor the dust beside the borders of the map's copies, which goes by its own holes since 2 January 2027, by order: no ruled line there. `check-omega-drawing-out-look.cjs` looks at that ending as it is.)
    if (mass) now.lib('cyclical/mass-holes.ts').COPIES.own = false;
    let pictures = 0;
    for (const [w, h, z] of PART % 2 === 1 ? [[480, 270, 0], [384, 216, 6]] : [[600, 323, 0]]) {
      const look = { w, h, z, x: 0.103, y: 0.287, whole: PART % 2 === 0 };
      const [a, b] = [old, now].map((e) => sky(e, 17, look));
      // (Drawn out: before the turn it is main's map, asked for above; and from 47:00 to 51:00 the dark grows on the picture since 25 December, by order, where drawing-out's stood.)
      for (const m of mass ? [41, 44, 46, 52] : [19.8, 24, 30, 33, 35.99, 36.4, 41, 46, 47.8, 49.2, 50.5, 52]) {
        const [p, q] = [a.go(m), b.go(m)];
        let k = 0;
        for (let i = 0; i < p.length; i += 1) if (p[i] !== q[i]) k += 1;
        assert.equal(k, 0, `${w} by ${h} at ${m}: ${k} cells differ`);
        pictures += 1;
      }
    }
    return `${pictures} pictures`;
  });
  process.exit(failed > 0 ? 1 : 0);
}

const e = site(true, true);
const [O, M, X, D, R] = ['one-hole', 'one-hole-map', 'mass-draw', 'drawing-in', 'rails'].map((f) => e.lib(`cyclical/${f}.ts`));
/** (The very one that `O` bends by.) */
const { FAST_BEND: BENDS } = e.lib('cyclical/one-hole-bend.ts');
const [W, H] = [480, 270];
const luma = (p) => 0.3 * (p & 255) + 0.59 * ((p >>> 8) & 255) + 0.11 * ((p >>> 16) & 255);

if (PART >= 5 && PART < 9) {
  // The holes of the ending as the whole view has them, a picture every 1/30 s; `mine`: this law's, or film-2's.
  const cycle = R.makeCycle(0, N, { detail: 'low' });
  const FROM = 44 + ((PART - 5) * 6.6) / 4;
  const TO = FROM + 6.6 / 4;
  const view = { s: W, ox: 0, oy: -(H - W / 2) / 2 };
  const disc = (mass) => X.greatDark(mass) * W;
  const ask = { w: W, h: H, minutes: 10, ground: 0xff000000, s: W, flat: null, disc, grown: null, ink: () => 0xffc0c0ff, size: () => 0.6, one: () => false, ws: 0, hs: 0, cell: null };
  const at = (m, mine) => {
    const now = X.nowOf(cycle, m / 60, W, view);
    const st = R.stateAt(cycle, m / 60);
    const ones = mine ? X.onesOf(cycle, now, W, H, { ...ask, f: m / 60 }, 1) : null;
    const { darks, marks } = ones ?? X.darksOf(cycle, now, W, H, st.holeX, st.holeY, { disc: (k, mass) => disc(mass) }, 1);
    const ex = now.edge * W + now.at;
    const line = Float32Array.from(X.layLine(H, ex, now.edge > 0.02, darks, marks), (v) => v - ex);
    const discs = mine ? ones.shown.flatMap((one) => one.discs.map((d) => ({ x: now.side === 1 ? d.x : W - d.x, y: d.y, r: d.r, light: null, one }))) : darks.map((d) => ({ x: d.x, y: d.y, r: d.r }));
    return { ex, line, discs, ones, side: now.side };
  };
  const walk = (mine) => {
    const worst = { line: 0, far: 0, light: 0, when: {} };
    const note = (what, v, m) => { if (v > worst[what]) { worst[what] = v; worst.when[what] = `${Math.floor(m)}:${((m % 1) * 60).toFixed(1)}`; } };
    let was = null;
    let lights = new Map();
    let k = 0;
    const over = () => plant !== undefined && (worst.line > LIMIT.line || worst.far > LIMIT.far || worst.light > LIMIT.light);
    for (let m = FROM; m < (mine ? TO : FROM + 0.7) && !over(); m += 1 / 300, k += 1) {
      const is = at(m, mine);
      if (was !== null) {
        for (let y = 0; y < H; y += 1) note('line', Math.abs(is.line[y] - was.line[y]), m);
        const near = (a, list) => {
          let least = Infinity;
          for (const b of list) least = Math.min(least, Math.hypot(a.x - b.x, a.y - b.y) + 2 * Math.abs(a.r - b.r));
          // (In the dark but for less than a cell, or off the picture, it may be there or not.)
          if (a.x + a.r < is.ex + 1 || a.x - a.r > W || a.y + a.r < 0 || a.y - a.r > H) return 0;
          return least / Math.sqrt(a.r);
        };
        for (const a of was.discs) note('far', near(a, is.discs), m);
        for (const a of is.discs) note('far', near(a, was.discs), m);
      }
      // The light of each ring that is wholly on the picture, twice in turn every tenth picture.
      if (mine && k % 10 < 2) {
        const next = new Map();
        for (const one of is.ones.shown) {
          const [d] = one.discs;
          // (Wholly: one that comes in at the picture's rim as the view moves on brings its light bit by bit.)
          const room = 3.8 * d.r * O.roomAt(d.r);
          const along = is.side === 1 ? d.x : W - d.x;
          if (along > W - room || (is.ex < 0 && along < room) || d.y < room || d.y > H - room) continue;
          O.DOTS.n = 0;
          for (const ring of one.rings) M.ringOf(cycle, is.ones.ask, ring);
          let sum = 0;
          for (let n = 0; n < O.DOTS.n; n += 1) sum += O.DOTS.light[n] - 0.03; // (Under 0.03 nothing is drawn, `putDot`: what fades out ends there, not at 0.)
          next.set(one.id, sum);
          if (k % 10 === 1 && lights.has(one.id)) note('light', Math.abs(sum - lights.get(one.id)) / (40 + sum), m);
        }
        lights = next;
      }
      was = is;
    }
    return worst;
  };
  claim(`STEPS: ${FROM.toFixed(2)} to ${TO.toFixed(2)}`, () => {
    const mine = walk(true);
    const say = (v) => `the edge ${v.line.toFixed(2)} cells (${v.when.line}), a hole ${v.far.toFixed(2)} (${v.when.far}), its light ${(100 * v.light).toFixed(1)} in 100 (${v.when.light})`;
    assert.ok(mine.line <= LIMIT.line && mine.far <= LIMIT.far && mine.light <= LIMIT.light, `at the most ${say(mine)}`);
    const was = plant === undefined ? walk(false) : null;
    return `at the most ${say(mine)}${was === null ? '' : `; film-2's code: the edge ${was.line.toFixed(2)}, a hole ${was.far.toFixed(2)}${was.line > LIMIT.line || was.far > LIMIT.far ? ', RED' : ''}`}`;
  });
  process.exit(failed > 0 ? 1 : 0);
}

const P = O.planeOf(11);
const CYCLE = 600;
const cells = (r, meals, t, size = Math.ceil(r * 16) | 1) => {
  const px = new Uint32Array(size * size);
  const hole = { x: size / 2, y: size / 2, r, plane: P };
  O.DOTS.n = 0;
  for (const meal of meals) O.starsOf(hole, meal, t, CYCLE);
  O.layDots(px, size, size, 0xff000000, false);
  O.layDiscs(px, size, size, [O.discAt(hole.x, hole.y, r)]);
  O.layDots(px, size, size, 0xff000000, true);
  return { px, size, hole };
};
const mealsFor = (n, r, stay) => Array.from({ length: n }, (_, k) => ({ id: k + 1, at: -60 + (k * 60) / n, fall: 7, dx: 9 * r * O.cosTurn(k * 0.37), dy: 9 * r * O.sinTurn(k * 0.37), size: 1, flat: 0.5, inks: [0xffffffff, 0xff60a0ff, 0xffc0c0ff], stars: Math.max(6, stay + 1), stay, beam: 0 }));

claim('TWICE: the same moment is the same picture', () => {
  const dots = (mass, route) => {
    const one = site(true, mass);
    const [o, m] = ['one-hole', 'one-hole-map'].map((f) => one.lib(`cyclical/${f}.ts`));
    const it = sky(one, route[0], { whole: mass });
    for (const at of route) it.go(at);
    // (The camera held where it was asked to be: after a leap in time it is still easing there.)
    if (!mass) {
      const { root } = it.state.cosmos;
      root.cam = { x: 0.5, y: 0.25, z: 2, lift: 0 };
      Object.assign(root, { camTo: { ...root.cam }, roamed: true, lag: 0 });
      it.state.cosmos.root.lag = 0;
      it.go(route[route.length - 1]);
    }
    const all = [];
    for (const s of m.LAST.shown) {
      o.DOTS.n = 0;
      for (const ring of s.rings) m.ringOf(it.state.cosmos.cycle, m.LAST.ask, ring);
      all.push(o.DOTS.n, ...o.DOTS.x.subarray(0, o.DOTS.n), ...o.DOTS.y.subarray(0, o.DOTS.n));
    }
    return all;
  };
  let count = 0;
  for (const [mass, at] of [[false, 33], [true, 46]]) {
    const [a, b] = [dots(mass, [at]), dots(mass, [at - 6, at - 1.3, at - 0.01, at])];
    assert.equal(a.length, b.length, 'as many dots');
    assert.ok(a.every((v, k) => Object.is(v, b[k])), 'every dot in its place');
    count += a.length;
  }
  for (const f of ['one-hole.ts', 'one-hole-map.ts', 'one-hole-fast.ts']) {
    const code = fs.readFileSync(path.join(REPO, 'app/lib/backdrops/cyclical', f), 'utf8').replace(/\/\*[\s\S]*?\*\/|\/\/.*/g, '');
    const bad = /Math\.(sin|cos|tan|atan2?|asin|acos|exp|expm1|pow|log\w*|cbrt|hypot|random|sinh|cosh|tanh)\b|\*\*/.exec(code);
    assert.equal(bad, null, `${f} has ${bad?.[0]}`);
  }
  return `${count} numbers alike`;
});

claim('RUB OUT: a hole is its disc and nothing else', () => {
  let discs = 0;
  const alone = (what, run) => {
    const { px } = run();
    let dark = 0;
    for (const p of px) {
      if (p === 0xff000000) dark += 1;
      else assert.equal(p, 0, `${what}: a cell of ${p.toString(16)}`);
    }
    assert.ok(dark > 0, `${what}: its disc is there`);
    discs += dark;
  };
  alone('the bench', () => cells(30, [], 0));
  for (const [what, mass, m] of [['the map', false, 33], ['the ending', true, 46], ['the ending', true, 48.5]]) {
    const one = site(true, mass);
    const map = one.lib('cyclical/one-hole-map.ts');
    const it = sky(one, m, { whole: mass });
    // (The same holes, on an empty picture, with no galaxy that is one to eat.)
    alone(`${what} at ${m}`, () => {
      const px = new Uint32Array(W * H);
      const ask = { ...map.LAST.ask, one: () => true };
      // (None as it was at a moment of its own: a tiny ring's is kept, with all it had eaten.)
      const shown = map.LAST.shown.map((one) => ({ ...one, then: undefined }));
      map.bendRound(px, ask, shown);
      map.drawBodies(px, it.state.cosmos.cycle, ask, shown);
      return { px };
    });
  }
  return `${discs} cells, all black`;
});

claim('ROUND: a disc is round and black at every size', () => {
  const said = [];
  for (const r of [3, 12, 60]) {
    const { px, size } = cells(r, [], 0);
    let [x0, x1, y0, y1, n] = [size, 0, size, 0, 0];
    for (let y = 0; y < size; y += 1) for (let x = 0; x < size; x += 1) if (px[y * size + x] !== 0) [x0, x1, y0, y1, n] = [Math.min(x0, x), Math.max(x1, x), Math.min(y0, y), Math.max(y1, y), n + 1];
    assert.equal(x1 - x0, y1 - y0, `r ${r}: ${x1 - x0 + 1} wide and ${y1 - y0 + 1} high`);
    assert.ok(Math.abs(n / (Math.PI * r * r) - 1) < 0.12, `r ${r}: ${n} cells`);
    said.push(`${x1 - x0 + 1}`);
  }
  return `${said.join(', ')} cells each way`;
});

claim('TURNS: nearer is quicker, and at 6 cells it is a tilted ring that turns', () => {
  const quick = O.turning(2) / O.turning(3);
  assert.ok(quick > 1.7 && quick < 2.1, `a third nearer: ${quick.toFixed(2)} times as quick`);
  const at = (t) => {
    const { px, size } = cells(3, mealsFor(70, 3, 1.1), t); // (As many as the map gives one of that size.)
    const on = new Set();
    let [n, over, xx, xy, yy] = [0, 0, 0, 0, 0];
    for (let y = 0; y < size; y += 1) for (let x = 0; x < size; x += 1) {
      const p = px[y * size + x];
      const [dx, dy] = [x + 0.5 - size / 2, y + 0.5 - size / 2];
      if (p === 0 || p === 0xff000000) continue;
      // (The ring, not what is still on its way to it.)
      if (dx * dx + dy * dy > (3 * 3 * O.roomAt(3)) ** 2) continue;
      if (dx * dx + dy * dy < 9) over += 1;
      n += 1;
      xx += dx * dx; xy += dx * dy; yy += dy * dy;
      on.add(y * size + x);
    }
    const mid = (xx + yy) / 2;
    const d = Math.hypot((xx - yy) / 2, xy);
    return { on, n, over, wide: Math.sqrt((2 * (mid + d)) / n) / 3, flat: Math.sqrt((mid - d) / (mid + d)) };
  };
  const [a, b] = [at(6), at(6.4)];
  // (How flat it is seen: over a whole round. Its far half stands higher over the disc since 25 December: rounder than its plane, and still no circle.)
  a.flat = [0, 1, 2, 3, 4, 5, 6, 7].reduce((sum, k) => sum + at(k).flat, 0) / 8;
  assert.ok(a.n >= 14, `${a.n} cells of ring`);
  assert.ok(a.over <= a.n * 0.12, `${a.over} of ${a.n} on its disc`);
  assert.ok(a.flat < 0.8, `as flat as ${a.flat.toFixed(2)}`);
  assert.ok(a.wide > 3.6, `only ${a.wide.toFixed(1)} discs wide`);
  const moved = [...b.on].filter((v) => !a.on.has(v)).length;
  assert.ok(moved > b.n * 0.3, `${moved} of ${b.n} moved in 0.4 s`);
  return `${quick.toFixed(2)} times; ${a.n} cells, ${a.wide.toFixed(1)} discs out, ${a.flat.toFixed(2)} as high as wide, ${a.over} on the disc, ${moved} moved in 0.4 s`;
});

claim('FED: a ring is what has been taken', () => {
  const cycle = R.makeCycle(0, N, { detail: 'high' });
  const kept = M.mealsOf(cycle);
  const f = 0.55;
  const body = (k) => ({ id: k, holes: [k], sx: [0], sy: [0], lead: k, plane: P, from: 0, to: Infinity });
  const was = [kept.at[0], kept.who[0], kept.beam[0]];
  const dots = (n, ago = 0) => {
    kept.at[0] = Float32Array.from({ length: n }, (_, q) => f - ago - 0.12 * (1 - (q + 0.5) / n));
    kept.who[0] = Int32Array.from({ length: n }, (_, q) => q);
    kept.beam[0] = new Float32Array(n);
    for (let q = 0; q < n; q += 1) [cycle.swallow[q], kept.from[q * 2], kept.from[q * 2 + 1]] = [kept.at[0][q], 0.05 * O.cosTurn(q * 0.37), 0.05 * O.sinTurn(q * 0.37)];
    O.DOTS.n = 0;
    M.ringOf(cycle, { w: W, h: H, f, minutes: 10, ground: 0, s: W, flat: null, cell: (x, y) => ({ x: x * W, y: y * W }), disc: () => 12, grown: null, ink: () => 0xffffffff, size: () => 0.6, one: () => false, ws: 0, hs: 0 }, { hole: { x: 240, y: 135, r: 12, plane: P }, body: body(0) });
    return O.DOTS.n;
  };
  const [much, some, little, long, none] = [dots(300), dots(60), dots(5), dots(300, 0.11), dots(300, 0.2)];
  [kept.at[0], kept.who[0], kept.beam[0]] = was;
  assert.ok(much > 100 && some < much * 0.8 && little < much * 0.1 && little > 0 && long < much * 0.25 && none === 0, `${much}, ${some}, ${little}; long after ${long}, ${none}`);
  return `after 300 galaxies ${much} dots, 60 ${some}, 5 ${little}; long after the last ${long}, then ${none}`;
});

claim('BEHIND: two short arcs, then one dot again', () => {
  const lens = [{ x: 0, y: 0, r: 20 }];
  const seen = (x) => {
    const out = [];
    O.behind(x, 0, lens, 1, (px, py, a) => out.push([px, py, a]));
    return out;
  };
  const right = seen(4);
  const [near, other] = [right.filter(([x]) => x > 0), right.filter(([x]) => x < 0)];
  assert.ok(near.length > 5 && other.length > 5, `right behind: ${near.length} and ${other.length} cells`);
  for (const [x, y] of right) assert.ok(Math.hypot(x, y) > 20, 'none on the disc');
  const wide = (list) => Math.max(...list.map(([x, y]) => Math.abs(Math.atan2(y, Math.abs(x)))));
  assert.ok(wide(near) < 0.8 && wide(other) < 0.8, 'short ones');
  // Never an even line: it has gaps, and is fainter towards its ends.
  let [holes, arcs, faint] = [0, 0, 0];
  for (let x = 2; x <= 9; x += 0.5) {
    const one = seen(x).filter(([px]) => px > 0);
    const way = one.map(([px, py]) => Math.atan2(py, px)).sort((p, q) => p - q);
    if (way.length < 6) continue;
    const steps = way.slice(1).map((v, k) => v - way[k]);
    arcs += 1;
    holes += Number(Math.max(...steps) > 1.8 * Math.min(...steps));
    faint += Number(Math.min(...one.map(([, , v]) => v)) < 0.75);
  }
  assert.ok(arcs >= 4 && holes >= arcs * 0.33 && faint === arcs, `an even line: ${holes} of ${arcs} with gaps, ${faint} fainter at the ends`);
  const beside = seen(100).filter(([, , a]) => a > 0.1);
  assert.equal(beside.length, 1, `beside it: ${beside.length} cells`);
  const far = seen(400);
  assert.deepEqual(far, [[400, 0, 1]], 'far off');
  return `${near.length} and ${other.length} cells right behind, 1 beside it, 1 far off in its place`;
});

claim('CIRCLE: no light goes evenly all round a hole', () => {
  // (A fault planted in the plain way is seen only where that is the one that works: that the kernel does the same is STORE's, in the other half.)
  if (plant !== undefined) BENDS.on = false;
  const size = 401;
  const mid = size / 2;
  let worst = 0;
  const round = (what, r, draw) => {
    const px = new Uint32Array(size * size);
    draw((x, y) => { const [a, b] = [Math.floor(x), Math.floor(y)]; if (a >= 0 && b >= 0 && a < size && b < size) px[b * size + a] = 0xff4040c0; });
    O.bendCells(px, size, size, mid, mid, r * O.BEND.ring);
    // How much of the way round is lit, in steps of 5 degrees, on the band where a ring of light would stand.
    const lit = new Set();
    for (let y = 0; y < size; y += 1) for (let x = 0; x < size; x += 1) {
      const [dx, dy] = [x + 0.5 - mid, y + 0.5 - mid];
      if (px[y * size + x] !== 0 && Math.abs(Math.hypot(dx, dy) / (r * O.BEND.ring) - 1) < 0.12) lit.add(Math.floor(((Math.atan2(dy, dx) / (2 * Math.PI) + 1) % 1) * 72));
    }
    worst = Math.max(worst, lit.size / 72);
    assert.ok(lit.size <= 54, `${what}, r ${r}: ${lit.size} of 72 parts of the way round`);
  };
  for (const r of [6, 12, 20, 34]) for (const off of [0, 0.15, 0.35, 0.6]) {
    round('a thread', r, (put) => { for (let x = 0; x < size; x += 1) for (let k = -1; k < 1; k += 1) put(x, mid + off * r + k); });
    round('a galaxy', r, (put) => { for (let y = -4; y <= 4; y += 1) for (let x = -4; x <= 4; x += 1) if (x * x + y * y < 18) put(mid + off * r + x, mid + y); });
  }
  // Even dust, a tenth of the cells: as thin after it as before.
  const px = new Uint32Array(size * size);
  let [was, is, n] = [0, 0, 0];
  for (let i = 0; i < px.length; i += 1) if (O.luck(i, 5) < 0.1) px[i] = 0xffa04040;
  const before = Uint32Array.from(px);
  O.bendCells(px, size, size, mid, mid, 20 * O.BEND.ring);
  for (let y = 0; y < size; y += 1) for (let x = 0; x < size; x += 1) if (Math.hypot(x - mid, y - mid) < 20 * O.BEND.ring * 1.6 && Math.hypot(x - mid, y - mid) > 20) [was, is, n] = [was + Number(before[y * size + x] !== 0), is + Number(px[y * size + x] !== 0), n + 1];
  assert.ok(is < was * 1.15, `dust ${(is / was).toFixed(2)} times as thick`);
  return `at the most ${Math.round(100 * worst)} in 100 of the way round; dust ${(is / was).toFixed(2)} times as thick as before`;
});

claim('HEAT: hotter towards the inner edge, and where much falls in', () => {
  const at = (feast, near) => {
    const r = 40;
    const hole = { x: 0, y: 0, r, plane: { ax: 1, ay: 0, az: 0, bx: 0, by: 1, bz: 0 }, feast };
    O.DOTS.n = 0;
    for (const meal of mealsFor(240, r, 8)) O.starsOf(hole, { ...meal, inks: [0xffff8060, 0xffff8060, 0xffff8060] }, -4, CYCLE);
    let [red, green, blue, n] = [0, 0, 0, 0];
    for (let k = 0; k < O.DOTS.n; k += 1) {
      // (Its light is bent outward on its way: where it is seen, b, back to where it is, beta: b (b - beta) = 0.1925 beta for what stands beside the hole, `bendOf`.)
      const seen = Math.hypot(O.DOTS.x[k], O.DOTS.y[k]) / r / O.roomAt(r);
      const far = (seen * seen) / (seen + 0.1925);
      if (far < near[0] || far > near[1]) continue;
      const p = O.DOTS.ink[k];
      [red, green, blue, n] = [red + (p & 255), green + ((p >>> 8) & 255), blue + ((p >>> 16) & 255), n + 1];
    }
    return [red / n, green / n, blue / n].map(Math.round);
  };
  const [inner, middle, dull, outer] = [at(1, [1.4, 1.75]), at(1, [2.1, 2.5]), at(0.05, [2.1, 2.5]), at(1, [3.6, 12])];
  assert.ok(inner[1] > middle[1] + 30 && inner[2] > middle[2], `inner ${inner}, middle ${middle}`);
  assert.ok(middle[0] > 180 && middle[1] < 190 && middle[2] < 130, `gold in the middle: ${middle}`);
  assert.ok(dull[1] < middle[1] - 25, `dull where little falls: ${dull} against ${middle}`);
  assert.ok(outer[2] > outer[0], `far out its own blue: ${outer}`);
  return `inner edge ${inner}, middle ${middle}, where little falls ${dull}, far out ${outer}`;
});

claim('SHORT WAY: the same dots', () => {
  let n = 0;
  for (const [mass, m] of [[false, 33], [true, 46], [true, 49]]) {
    const one = site(true, mass);
    const [o, map] = ['one-hole', 'one-hole-map'].map((f) => one.lib(`cyclical/${f}.ts`));
    const it = sky(one, m, { whole: mass });
    const fast = one.lib('cyclical/one-hole-fast.ts').FAST;
    fast.on = false;
    const all = (short) => {
      o.SHORT.on = short;
      const out = [];
      for (const s of map.LAST.shown) {
        o.DOTS.n = 0;
        for (const ring of s.rings) map.ringOf(it.state.cosmos.cycle, map.LAST.ask, ring);
        for (const list of ['x', 'y', 'z', 'light', 'ink']) out.push(...o.DOTS[list].subarray(0, o.DOTS.n));
      }
      return out;
    };
    const [a, b] = [all(true), all(false)];
    assert.equal(a.length, b.length, `${m}: as many dots`);
    assert.ok(a.every((v, k) => Object.is(v, b[k])), `${m}: every one alike`);
    n += a.length;
  }
  return `${n} numbers alike`;
});

claim('KERNELS: the same pictures without them', () => {
  let pictures = 0;
  let [stars, dusts] = [0, 0];
  // (The dust's kernel is the ending's: one picture of 49:30 is in either half.)
  for (const [mass, m, w, h, near] of [[false, 33, 480, 270], [false, 33, 384, 216, { x: 0.359, y: 0.166, z: 5 }], [true, 46, 600, 323], [true, 47.8, 480, 270], [true, 49.5, 384, 216]].filter(([on, at]) => plant !== undefined || at === 49.5 || on === (PART === 11))) {
    const run = (on) => {
      const one = site(true, mass);
      const [fast, dust] = [one.lib('cyclical/one-hole-fast.ts').FAST, one.lib('cyclical/mass-dust.ts').DUST_FAST];
      [fast.on, dust.on] = [on, on];
      const it = sky(one, m, { w, h, whole: mass, ...near });
      const out = [it.px.slice(), it.go(m + 0.004).slice(), it.go(m + 0.05).slice()];
      if (on) [stars, dusts] = [stars + fast.last, dusts + Number(dust.last)];
      else assert.ok(fast.last === 0 && !dust.last, 'the plain way without them');
      return out;
    };
    const [a, b] = [run(true), run(false)];
    a.forEach((px, k) => {
      let off = 0;
      for (let i = 0; i < px.length; i += 1) if (px[i] !== b[k][i]) off += 1;
      assert.equal(off, 0, `${m}: ${off} cells differ`);
      pictures += 1;
    });
  }
  assert.ok(stars > 1000 && dusts >= 1, `they were at work: ${stars} dots, dust ${dusts} times`);
  return `${pictures} pictures, ${stars} dots by the kernel`;
});

claim('DIFFER: no two rings alike that feed differently', () => {
  const cycle = R.makeCycle(0, N, { detail: 'high' });
  const kept = M.mealsOf(cycle);
  let f = 0.55;
  const was = [kept.at[0], kept.who[0], kept.beam[0], cycle.holes[0].mass0, cycle.holes[0].born, cycle.takes[0]];
  // (The same 300 galaxies: lately into a light hole, lately into a heavy one, long ago into the light one.)
  const ring = (mass, from, to) => {
    // (Another moment each time: the holes of one are worked out once.)
    f += 0.001;
    kept.at[0] = Float32Array.from({ length: 300 }, (_, q) => f - from + ((from - to) * (q + 0.5)) / 300);
    kept.who[0] = Int32Array.from({ length: 300 }, (_, q) => q);
    kept.beam[0] = new Float32Array(300);
    for (let q = 0; q < 300; q += 1) [cycle.swallow[q], kept.from[q * 2], kept.from[q * 2 + 1]] = [kept.at[0][q], 0.05 * O.cosTurn(q * 0.37), 0.05 * O.sinTurn(q * 0.37)];
    [cycle.holes[0].mass0, cycle.holes[0].born, cycle.takes[0]] = [mass, 0, []];
    O.DOTS.n = 0;
    const flatOn = { ax: 1, ay: 0, az: 0, bx: 0, by: 1, bz: 0 };
    M.ringOf(cycle, { w: 2000, h: 2000, f, minutes: 10, ground: 0, s: W, flat: null, cell: (x, y) => ({ x: x * W, y: y * W }), disc: () => 12, grown: null, ink: () => 0xff804040, size: () => 0.6, one: () => false, ws: 0, hs: 0 }, { hole: { x: 1000, y: 1000, r: 12, plane: flatOn }, body: { id: 0, holes: [0], sx: [0], sy: [0], lead: 0, plane: flatOn, from: 0, to: Infinity } });
    let [out, light, n] = [0, 0, 0];
    for (let k = 0; k < O.DOTS.n; k += 1) {
      const far = Math.hypot(O.DOTS.x[k] - 1000, O.DOTS.y[k] - 1000) / 12 / O.roomAt(12);
      if (far > 4) continue;
      [out, light, n] = [out + far, light + luma(O.DOTS.ink[k]), n + 1];
    }
    return { out: out / n, light: light / n, n };
  };
  const [fed, hungry, late] = [ring(4, 0.05, 0.004), ring(200, 0.05, 0.004), ring(4, 0.11, 0.06)];
  [kept.at[0], kept.who[0], kept.beam[0], cycle.holes[0].mass0, cycle.holes[0].born, cycle.takes[0]] = was;
  const say = (v) => `${v.n} dots, as bright as ${v.light.toFixed(0)}, ${v.out.toFixed(2)} discs out in the middle`;
  assert.ok(fed.light > hungry.light * 1.3 && fed.out > hungry.out * 1.02 && hungry.n > fed.n * 0.8 && hungry.n > 20 && late.out < fed.out * 0.9 && late.n < fed.n, `fed ${say(fed)}; heavy ${say(hungry)}; long ago ${say(late)}`);
  return `fed ${say(fed)}; as much into a heavy one ${say(hungry)}; long ago ${say(late)}`;
});

claim('TAKES OVER: near by, star by star', () => {
  const cycle = R.makeCycle(0, N, { detail: 'low' });
  const meals = M.mealsOf(cycle);
  let k = 0;
  while (meals.at[k].length < 40) k += 1;
  const q = meals.at[k].findIndex((t) => t > 0.5);
  const [i, t0] = [meals.who[k][q], meals.at[k][q] - R.FALL];
  const body = { id: k, holes: [k], sx: [0], sy: [0], lead: k, plane: P, from: 0, to: Infinity };
  const counts = [];
  for (let n = 0; n <= 18; n += 1) {
    const f = t0 + (n / 30 + 1e-4) / CYCLE;
    O.DOTS.n = 0;
    M.ringOf(cycle, { w: 2000, h: 2000, f, minutes: 10, ground: 0, s: W * 5, flat: null, near: true, cell: (x, y) => ({ x: x * W * 5, y: y * W * 5 }), disc: () => 20, grown: null, ink: () => 0xffffffff, size: () => 9, one: () => false, ws: 0, hs: 0 }, { hole: { x: 1000, y: 1000, r: 20, plane: P }, body });
    let own = 0;
    for (let d = 0; d < O.DOTS.n; d += 1) if (O.DOTS.who[d] === i + 1) own += 1;
    counts.push(own);
  }
  const all = counts[counts.length - 1];
  const most = Math.max(...counts.slice(1).map((v, n) => v - counts[n]), counts[0]);
  assert.ok(all > 60, `${all} stars`);
  assert.ok(most < all * 0.2, `${most} of ${all} stars in one picture`);
  assert.ok(counts[7] > all * 0.25 && counts[7] < all * 0.75, `half way ${counts[7]} of ${all}`);
  return `${all} stars, at the most ${most} new ones in a picture`;
});

claim('MEETS: several seconds, nearer and nearer', () => {
  const [a, b] = [{ x: 0, y: 0, r: 20, plane: P }, { x: 70, y: 10, r: 14, plane: O.planeOf(5) }];
  let was = null;
  let [most, two] = [0, 0];
  for (let left = O.MEET_HOLES.circle; left > -4.4; left -= 1 / 30) {
    const m = O.meet({ a, b, whole: 25, left, pace: 1 }, 70, 10);
    const far = Math.hypot(m.b.x - m.a.x, m.b.y - m.a.y);
    if (was !== null) {
      assert.ok(far <= was.far + 1e-9, `farther off at ${left.toFixed(2)}`);
      most = Math.max(most, Math.hypot(m.a.x - was.m.a.x, m.a.y - was.m.a.y), Math.hypot(m.b.x - was.m.b.x, m.b.y - was.m.b.y), Math.abs(m.a.r - was.m.a.r));
      if (m.discs.length < was.m.discs.length) assert.ok(was.far < 1.2 && Math.abs(was.m.discs[0].r - 25) < 0.5 && Math.abs(was.m.discs[1].r - 25) < 0.5, `two in one picture, one in the next, ${was.far.toFixed(1)} cells off`);
    }
    if (m.discs.length === 2) two += 1 / 30;
    was = { far, m };
  }
  assert.ok(was.far < 1e-6 && was.m.discs.length === 1, 'one in the end');
  assert.ok(two > 4, `${two.toFixed(1)} seconds`);
  return `${two.toFixed(1)} s as two, at the most ${most.toFixed(1)} cells a picture`;
});
process.exit(failed > 0 ? 1 : 0);
