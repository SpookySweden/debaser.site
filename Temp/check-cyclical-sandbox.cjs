/**
 * CYCLICAL OMEGA's SANDBOX, POINTER, the hover label and AUTO's ladder (SPEC-starfield-3.md, push 1; SPEC-starfield-2's push 5
 * folded in), run with no browser on the engine the page's thread runs.
 *
 * Held here:
 *   1. the clock: the calm background is the shared moment; a scrubbed moment is the rails' own moment (the picture drawn
 *      straight there); paused is still frame for frame; [ NOW ] glides back in two seconds, eased, with no cut; WATCH THE
 *      CYCLE passes the seven phases in order in about a minute from the OPEN MOMENT, then runs at x1; a touch stops it;
 *   2. the sky's copy of SANDBOX (the `sandbox {...}` action) is read back whole and refuses rubbish; SANDBOX shows the main
 *      timeline alone; WATCH THE CYCLE sends the camera home;
 *   3. the camera: the wheel zooms where the pointer is, up to 16; zoomed out again it is home, and home is the picture it
 *      always was; the KNOT rung draws smudges; panning wraps;
 *   4. POINTER: FRICTION stirring makes the matter under it burn and is gone after its fade (the picture as it was before);
 *      BLACK HOLE drops a hole that grows, then goes; IGNORE does nothing;
 *   5. the hover label's words for a knot in each phase, a black hole (and yours), the void, the universe drawn small; and its
 *      rest: asked once after half a second still, never while the pointer moves, a late answer dropped;
 *   6. AUTO's ladder (push 2b: the governor, D9 (b)): slow frames step DETAIL down HIGH, MEDIUM, LOW, a window at a time; a
 *      quiet minute climbs it back one, a frame in the dead band (0.6 to 1 of the bound) never does; fast frames leave it; a DETAIL
 *      chosen by hand is never stepped;
 *   7. the knobs: POINTER is FRICTION, BLACK HOLE or IGNORE (FRICTION first), on LOOK; the [ SANDBOX ] key is on LOOK.
 *
 * Compiled fresh on every run:
 *   npx tsc app/lib/backdrops/cyclical/sim.ts app/lib/backdrops/cyclical/def.ts app/lib/backdrops/probe.ts --outDir Temp/cyclical-sandbox-out --module commonjs --target es2020 --moduleResolution node --skipLibCheck --esModuleInterop
 */
process.env.NEXT_PUBLIC_OMEGA_HOME = 'on'; // HOME is switched off on the site (home-switch.ts): held here as it is with the switch on
const assert = require('node:assert/strict');
const path = require('node:path');

// CYCLICAL_SANDBOX_OUT: only for the plants (Temp/cyclical/mutate-sandbox.cjs), never set by `npm run checks`.
const OUT = process.env.CYCLICAL_SANDBOX_OUT || path.join(__dirname, 'cyclical-sandbox-out');
const S = require(path.join(OUT, 'cyclical/sim.js'));
const N = require(path.join(OUT, 'cyclical/auto-near.js'));
// (ONE BLACK HOLE on, whichever way it ships: what is asked of a hole here is asked of the new one.)
require(path.join(OUT, 'cyclical/one-hole.js')).ONE_HOLE.on = true;
// GL6b (2026-12-18): the spread (galaxies drawn up to 3x further apart, minute 4:48 to POINT B) is check-cyclical-spread's; this check's
// zoom, aim and picture claims are at today's distances, so the spread is off here.
require(path.join(OUT, 'cyclical/cosmology.js')).SPREAD.on = false;
require(path.join(OUT, 'cyclical/stream-look.js')).STREAMS.on = false; // The web rolling is the goo's: a stream's whole spiral is cut by the edge a hole lies over (this check masks only the disc), as its glow is; the streams have their own checks (check-stream-look, check-cyclical).
require(path.join(OUT, 'cyclical/darkmatter.js')).DARK.look = 'goo'; // The grey goo's own drawing, kept as the way back; the unseen is check-omega-darkmatter.cjs's.
// UV1b (2026-12-19): a dwarf galaxy sparkles as time goes by, in inks of its own; this check's claims are the same moment drawn twice and the matter's
// own colours, so the dwarfs are off here. How they go with SANDBOX's speeds, the glide, a pause and FRICTION is check-dwarfs.cjs's.
require(path.join(OUT, 'cyclical/dwarfs.js')).DWARFS.on = false;
const B =require(path.join(OUT, 'cyclical/sandbox.js'));
const C = require(path.join(OUT, 'cyclical/cycle.js'));
const M = require(path.join(OUT, 'cyclical/momentum.js'));
const R = require(path.join(OUT, 'cyclical/rails.js'));
const D = require(path.join(OUT, 'cyclical/def.js'));
const E = require(path.join(OUT, 'engine.js'));
const K = require(path.join(OUT, 'knobs.js'));
const P = require(path.join(OUT, 'probe.js'));

const hex = (h) => E.pixelFromHex(h);
const PALETTE = {
  'light-blue': hex('#8ecae6'), white: hex('#ffffff'), daffodil: hex('#ffe135'), tangerine: hex('#f28500'), salmon: hex('#fa8072'),
  'deep-red': hex('#8b0000'), ash: hex('#9a9a9a'), 'moon-ink': hex('#c8d0e0'),
};
const w = 228;
const h = 128;
const cells = w * h;
const minutes = 60;
const LENGTH = minutes * 60_000;
const base = C.CYCLE_EPOCH + 24 * LENGTH;
const values = K.parseValues(D.CYCLICAL_DEF, {});
const low = { ...values, detail: 'low' };
const HOLE = E.pixel(0, 0, 0);
const env = (more = {}) => ({ w, h, pointer: null, solids: [], random: Math.random, ground: 0, ...more });
const differ = (a, b) => a.reduce((sum, p, i) => sum + (p === b[i] ? 0 : 1), 0);
S.AUTO.on = false;

/** A real moment just after a pulse of the realm, with 30 s of quiet after it (nothing lights the holes in between). */
function quietAfter(t) {
  const slot = Math.floor((t - C.CYCLE_EPOCH) / S.REALM.slot);
  return C.CYCLE_EPOCH + S.realmStart(slot) + M.SETTLE + 50; // CYCLICAL 2026-12-18: past the pulse's carry-on (momentum.ts), not only its third of a second
}

/** A sky started at real time `real` (the calm background), its clock then set to `real` for each step. */
function sky(real, v = low, more = {}) {
  S.CYCLICAL_CLOCK.now = () => real;
  const e = env(more);
  const state = S.cyclicalEngine.init(e, v);
  return { state, e, v, pixels: new Uint32Array(cells) };
}
function frame(s, real) {
  S.CYCLICAL_CLOCK.now = () => real;
  S.cyclicalEngine.step(s.state, s.v, s.e);
  S.cyclicalEngine.render(s.state, s.v, s.pixels, PALETTE, s.e);
  return s.pixels;
}
const tell = (s, sandbox) => S.cyclicalEngine.action(s.state, B.sandboxAction(sandbox), s.v, s.e);
const count = (s) => {
  const goo = new Set(s.state.gooLut);
  const matter = new Set(s.state.matterLut);
  const brightest = new Set();
  for (let k = 0; k < 32; k += 1) for (let m = 4; m < 8; m += 1) brightest.add(s.state.matterLut[k * 8 + m]);
  const c = { empty: 0, hole: 0, goo: 0, matter: 0, burning: 0, other: 0 };
  for (const p of s.pixels) {
    if (p === 0) c.empty += 1;
    else if (p === HOLE) c.hole += 1;
    else if (goo.has(p)) c.goo += 1;
    else if (matter.has(p)) {
      c.matter += 1;
      if (brightest.has(p)) c.burning += 1;
    } else c.other += 1;
  }
  return c;
};
/** The picture straight at sim moment `sim`, as the calm background draws it then (after two whole rounds of goo slices). */
function straight(sim, v = low) {
  assert.equal(S.realmGlow(sim), 0, 'the moment compared is not during a pulse of the realm or its carry-on (pick another)');
  const s = sky(sim, v);
  for (let k = 0; k < 2 * S.GOO_PARTS; k += 1) frame(s, sim);
  return s;
}

// 1. The clock.
{
  const real = quietAfter(base + 0.2 * LENGTH);
  assert.equal(B.simNow(B.SHARED, real), real, 'the calm background is the shared moment');
  // Scrubbed: the cycle strip's 0.33 is the moment 0.33 of the cycle shown now, and the sky there is the rails' own moment.
  const own = B.setSpeed(B.SHARED, real, 1);
  assert.ok(own.own && !own.paused && B.simNow(own, real + 1000) === real + 1000, 'SANDBOX opens on the moment shown, at x1');
  const paused = B.togglePause(own, real);
  const target = B.momentAt(paused, real, minutes, 0.33);
  assert.equal(target, C.CYCLE_EPOCH + (24 + 0.33) * LENGTH, 'the strip\'s 0.33 is 0.33 of the cycle shown');
  const scrubbed = B.scrubTo(paused, real, target);
  assert.ok(scrubbed.paused && B.simNow(scrubbed, real + 5000) === target, 'scrubbed while paused, it stays at the moment chosen');
  const s = sky(real);
  tell(s, { on: true, clock: scrubbed, tool: 'look' });
  for (let k = 1; k <= 2 * S.GOO_PARTS; k += 1) frame(s, real + k * 33);
  const rails = R.stateAt(s.state.cycle, C.cycleAt(target, minutes).f);
  for (const key of ['matterX', 'matterY', 'holeMass', 'matterIn']) assert.ok(rails[key].every((v, i) => v === s.state.rails[key][i]), `a scrubbed moment is the rails' own moment (${key})`);
  const there = straight(target);
  const off = differ(s.pixels, there.pixels);
  assert.ok(off === 0, `and its picture is the one the calm background draws at that moment (${off} cells apart)`);

  // Paused is still: sixty frames later, on the real clock, not a cell has changed.
  const held = Uint32Array.from(s.pixels);
  let moved = 0;
  for (let k = 1; k <= 60; k += 1) moved += differ(frame(s, real + (2 * S.GOO_PARTS + k) * 33), held);
  assert.equal(moved, 0, 'paused, the universe holds still frame for frame');
  // And running at x1K it moves a thousand times as fast.
  const fast = B.setSpeed(scrubbed, real, 1000);
  assert.ok(fast.paused && B.simNow(fast, real + 1000) === target, 'a speed chosen while paused stays paused');
  const going = B.togglePause(fast, real);
  assert.equal(B.simNow(going, real + 1000), target + 1_000_000, 'x1K: a second is a thousand');
  assert.equal(B.speedWord(B.speedNow(going, real)), 'x1K', 'and the strip says x1K');

  // [ NOW ]: back to the shared moment in two seconds, eased, with no cut.
  const away = B.scrubTo(B.togglePause(own, real), real, real - 20 * 60_000);
  const glide = B.backToNow(away, real, minutes);
  assert.ok(!glide.own && B.gliding(glide, real + 1000) && !B.gliding(glide, real + B.GLIDE_MS), '[ NOW ] glides for two seconds');
  assert.equal(B.simNow(glide, real), real - 20 * 60_000, 'it starts where you were');
  assert.equal(B.simNow(glide, real + B.GLIDE_MS), real + B.GLIDE_MS, 'and lands on the shared moment');
  let last = B.simNow(glide, real);
  let most = 0;
  for (let k = 1; k <= 61; k += 1) {
    const now = B.simNow(glide, real + k * 33.4);
    assert.ok(now >= last, 'the glide never runs back');
    most = Math.max(most, now - last);
    last = now;
  }
  // Eased over two seconds: no frame jumps more than 1.6 times its even share of the way (an even glide is 1x, a cut is 60x).
  const even = (20 * 60_000 + B.GLIDE_MS) * (33.4 / B.GLIDE_MS);
  assert.ok(most < 1.6 * even, `no frame of the glide jumps (most ${(most / 1000).toFixed(1)} s of the universe in a frame, an even share ${(even / 1000).toFixed(1)})`);
  // Far away (x1M left running for a while): it starts from the same point of the cycle before the shared one.
  const far = B.backToNow({ ...going, speed: 1_000_000, paused: false }, real + 60_000, minutes);
  const from = B.simNow(far, real + 60_000);
  assert.ok(real + 60_000 - from >= 0 && real + 60_000 - from <= 2 * LENGTH, `from far off it glides across two cycles at most (${((real + 60_000 - from) / LENGTH).toFixed(2)})`);
  assert.equal(C.cycleAt(from, minutes).f.toFixed(6), C.cycleAt(B.simNow({ ...going, speed: 1_000_000, paused: false }, real + 60_000), minutes).f.toFixed(6), 'at the same point of its cycle');

  // WATCH THE CYCLE: from the OPEN MOMENT of the cycle shown, the seven phases in order in about a minute, then x1.
  const watch = B.watchCycle(paused, real, minutes);
  const seen = [];
  for (let t = 0; t <= B.WATCH_MS; t += 100) {
    const id = C.phaseAt(C.cycleAt(B.simNow(watch, real + t), minutes).f).id;
    if (seen[seen.length - 1] !== id) seen.push(id);
  }
  assert.deepEqual(seen.slice(0, 7), C.PHASES.map((p) => p.id), `WATCH THE CYCLE passes the seven phases in order (${seen.join(', ')})`);
  assert.equal(C.cycleAt(B.simNow(watch, real), minutes).f, 0, 'from the OPEN MOMENT');
  assert.ok(B.watching(watch, real + 59_000) && C.cycleAt(B.simNow(watch, real + 59_900), minutes).f > 0.99, 'the whole cycle in about a minute');
  const after = real + B.WATCH_MS * (1 + C.SPREAD_TO) + 1000;
  assert.ok(!B.watching(watch, after) && B.speedNow(watch, after) === 1 && B.simNow(watch, after + 1000) - B.simNow(watch, after) === 1000, 'through the turn into the next cycle\'s spreading, then x1');
  const touched = B.stopWatch(watch, real + 20_000);
  assert.ok(touched.paused && B.simNow(touched, real + 30_000) === B.simNow(watch, real + 20_000), 'a touch stops it where it is');
}

// 2. The sky's copy of SANDBOX; the main timeline alone; WATCH THE CYCLE sends the camera home.
{
  const real = quietAfter(base + 0.4 * LENGTH);
  const clock = B.watchCycle(B.SHARED, real, minutes);
  const sandbox = { on: true, clock, tool: 'hole' };
  assert.deepEqual(B.readSandboxAction(B.sandboxAction(sandbox)), sandbox, 'the sky reads SANDBOX back whole');
  assert.equal(B.readSandboxAction('sandbox'), null, 'the bare key is not a copy');
  assert.equal(B.readSandboxAction('sandbox {nonsense'), null, 'rubbish is refused');
  assert.equal(B.readSandboxAction('sandbox {"on":true}'), null, 'a copy with no clock is refused');
  const odd = B.readSandboxAction('sandbox {"on":true,"tool":"nova","clock":{"own":true,"speed":1e12,"anchorReal":"x"}}');
  assert.ok(odd.tool === 'look' && odd.clock.speed === 1_000_000 && odd.clock.anchorReal === 0, 'and a strange one is made safe');

  const s = sky(real, { ...low, parallel: '4' });
  frame(s, real + 33);
  assert.equal(s.state.panes.length, 3, 'PARALLEL 4 builds its panes');
  const four = Uint32Array.from(s.pixels);
  S.cyclicalEngine.action(s.state, 'wheel-in', s.v, s.e);
  assert.equal(s.state.root.camTo.z, 1, 'with PARALLEL\'s panes the wheel leaves them alone');
  tell(s, { on: true, clock: B.setSpeed(B.SHARED, real, 1), tool: 'look' });
  frame(s, real + 66);
  assert.ok(differ(s.pixels, four) > cells * 0.2, 'in SANDBOX the main timeline has the screen alone');
  S.cyclicalEngine.action(s.state, 'wheel-in', s.v, { ...s.e, pointer: { x: 20, y: 20, down: false } });
  assert.ok(s.state.root.camTo.z > 1, 'and the wheel zooms it');
  tell(s, { on: true, clock: B.watchCycle(B.SHARED, real, minutes), tool: 'look' });
  assert.deepEqual({ ...s.state.root.camTo, lift: 0 }, { ...S.HOME_CAM, lift: 0 }, 'WATCH THE CYCLE pulls the camera back to see the web form');
}

// 3. The camera.
{
  const real = quietAfter(base + 0.4 * LENGTH);
  const home = straight(real);
  const s = sky(real);
  for (let k = 0; k < 2 * S.GOO_PARTS; k += 1) frame(s, real);
  assert.equal(differ(s.pixels, home.pixels), 0, 'at home the picture is the one it always was');
  // The pointer on a dot of matter (the deepest zoom is a small patch of the web: a fixed cell may hold none).
  const atDot = (() => {
    const own = new Set(s.state.matterLut);
    let best = { x: 40, y: 30 };
    let far = Infinity;
    for (let y = 8; y < h - 8; y += 1) for (let x = 8; x < w - 8; x += 1) {
      if (!own.has(home.pixels[y * w + x])) continue;
      const d = (x - 40) ** 2 + (y - 30) ** 2;
      if (d < far) { far = d; best = { x, y }; }
    }
    return best;
  })();
  const at = { ...atDot, down: false };
  const under = S.cellToUniverse(S.viewAt(w, h, s.state.root.cam), at.x, at.y);
  for (let k = 0; k < 30; k += 1) S.cyclicalEngine.action(s.state, 'wheel-in', s.v, { ...s.e, pointer: at });
  assert.equal(s.state.root.camTo.z, S.ZOOM.most, `the wheel zooms in to ${S.ZOOM.most} and no further`);
  for (let k = 0; k < 60; k += 1) frame(s, real);
  const there = S.cellToUniverse(S.viewAt(w, h, s.state.root.cam), at.x, at.y);
  const near = (a, b, span) => Math.abs(a - b - span * Math.round((a - b) / span));
  // 7c, THE AIM: the pointer is on a dot, so the zoom keeps the dot's own true place under it, which is within AIM.reach cells of
  // the pointer's cell at the zoom it began at (the same thing to a cell's width; the dive check shows it far finer at 48).
  const cell = Math.abs(S.cellToUniverse(S.viewAt(w, h, home.state.root.cam), at.x + 1, at.y).x - under.x);
  assert.ok(near(there.x, under.x, R.W) <= (S.AIM.reach + 0.01) * cell && near(there.y, under.y, R.H) <= (S.AIM.reach + 0.01) * cell, 'it zooms about the pointer: the place under it stays under it (to the cell: a dot within two cells of it is kept there)');
  const c = count(s);
  // DEPTH: past SMUDGE.shapeFrom a smudge is drawn in shaded tones of the matter's own colours (a bright core, a darker halo): those are
  // the only other cells, and under a tenth of the picture.
  assert.ok(c.other < cells * 0.1, `zoomed in, every cell is the goo, the matter (or its shaded tones), a hole or empty (${c.other} shaded cells)`);
  assert.ok(c.matter > 0 && differ(s.pixels, home.pixels) > cells * 0.3, `at the KNOT rung the matter is drawn as smudges of light (${c.matter} cells)`);
  for (let k = 0; k < 40; k += 1) S.cyclicalEngine.action(s.state, 'wheel-out', s.v, { ...s.e, pointer: at });
  for (let k = 0; k < 60; k += 1) frame(s, real);
  assert.deepEqual({ ...s.state.root.cam, lift: 0 }, { ...S.HOME_CAM, lift: 0 }, 'zoomed all the way out on the calm background, the camera is home');
  for (let k = 0; k < 2 * S.GOO_PARTS; k += 1) frame(s, real);
  assert.equal(differ(s.pixels, home.pixels), 0, 'and home is the picture it always was');
  // Panning wraps: the universe is periodic.
  const v1 = S.viewAt(w, h, { x: 0.1, y: 0.2, z: 2 });
  const v2 = S.viewAt(w, h, { x: 0.1 + R.W, y: 0.2 - R.H, z: 2 });
  assert.ok(Math.abs(v1.ox - v2.ox) < 1e-6 && Math.abs(v1.oy - v2.oy) < 1e-6, 'a pan a whole universe across is where it was');
  S.cyclicalEngine.action(s.state, 'right', s.v, s.e);
  assert.ok(s.state.root.camTo.x !== S.HOME_CAM.x, 'the arrows pan');
  S.cyclicalEngine.action(s.state, 'wide', s.v, s.e);
  assert.deepEqual({ ...s.state.root.camTo, lift: 0 }, { ...S.HOME_CAM, lift: 0 }, 'ESC goes home');
}

// 3b. THE DRAG (Luke, 2026-12-11: "in the most zoomed out version of the universe U need to be able to click and drag around").
{
  const real = quietAfter(base + 0.4 * LENGTH);
  const ignore = { ...low, pointer: 'ignore' };
  const near = (a, b, span) => Math.abs(a - b - span * Math.round((a - b) / span));
  const rest = (s) => { for (let k = 0; k < 2 * S.GOO_PARTS; k += 1) frame(s, real); };
  const press = (s, x, y) => {
    s.e.pointer = { x, y, down: true };
    S.cyclicalEngine.press(s.state, x, y, s.v, s.e);
  };
  const to = (s, x, y) => {
    s.e.pointer = { x, y, down: true };
    frame(s, real);
  };
  const letGo = (s) => { s.e.pointer = { ...s.e.pointer, down: false }; };
  const placeAt = (s, x, y) => S.cellToUniverse(S.viewAt(w, h, s.state.root.cam), x, y);
  const started = (v = ignore) => {
    const s = sky(real, v);
    rest(s);
    return s;
  };

  // What is under the hand stays under it, however far and whichever way it goes, at zoom 1 and zoomed in. (At zoom 1 the
  // picture moves by whole cells: half a cell.)
  for (const zoom of [1, 6]) {
    const s = started();
    for (let k = 0; zoom > 1 && k < 8; k += 1) S.cyclicalEngine.action(s.state, 'wheel-in', s.v, { ...s.e, pointer: { x: 100, y: 60, down: false } });
    for (let k = 0; k < 40; k += 1) frame(s, real);
    const z = s.state.root.cam.z;
    assert.ok(zoom === 1 ? z === 1 : z > 4, 'the drag is tried at zoom 1 and deep');
    press(s, 100.3, 60.7);
    const held = placeAt(s, 100.3, 60.7);
    const cell = 1 / S.viewAt(w, h, s.state.root.cam).s;
    for (let k = 1; k <= 90; k += 1) {
      const x = 100.3 + 37.4 * k * (k % 30 < 15 ? 1 : -0.4);
      const y = 60.7 - 21.9 * k;
      to(s, x, y);
      const there = placeAt(s, x, y);
      assert.ok(near(there.x, held.x, R.W) <= 0.51 * cell && near(there.y, held.y, R.H) <= 0.51 * cell, `the place under the hand stays under it at zoom ${z.toFixed(1)}, step ${k}`);
    }
    assert.ok(s.state.root.cam.z === z, 'and the zoom is as it was');
  }

  // The web rolls round: the picture is home's moved over, cell for cell, the far side coming in with no seam. (The universe
  // is a screen tall here, so down the screen every row has its row at home. The two rows at each edge aside, where the goo's
  // blur has no neighbours; and the cells round a hole that lies over the top or the bottom of either picture aside: cut at
  // home, whole here or the other way about, and its light is bent from what is on the screen.)
  const home = started();
  for (const [dx, dy] of [[37, 0], [0, 50], [-61, -90], [90, 300]]) {
    const s = started();
    press(s, 110, 60);
    to(s, 110 + dx, 60 + dy);
    // (In the first picture of a view the tiny rings of ONE BLACK HOLE are at their last step, from the second on between that and the next: `TINY` in `one-hole-map.ts`. Home has been looked at for a while: so has this.)
    frame(s, real);
    let wrong = 0;
    let seen = 0;
    const rails = s.state.rails;
    const view = S.viewAt(w, h, S.HOME_CAM);
    const sixth = [...rails.holeMass].sort((a, b) => b - a)[s.state.lenses - 1]; // (the biggest bend the sky round them)
    const cut = [];
    for (let k = 0; k < rails.holeMass.length; k += 1) {
      const r = rails.holeMass[k] >= sixth ? 20 : S.discOf(rails.holeMass[k], view.s, h) * 3 + 4;
      const y = rails.holeY[k] * view.s - view.oy;
      const on = [y, (((y + dy) % h) + h) % h].some((at) => at < r || at > h - r);
      if (rails.holeMass[k] > 0 && on) cut.push({ x: rails.holeX[k] * view.s - view.ox + dx, y: y + dy, r });
    }
    // (How much is left to look at goes by where the holes stand: 47 in 100 at least on the map that gathers gently, over half on today's.)
    const byHole = (x, y) => cut.some((c) => Math.hypot(near(x, c.x, view.ws), near(y, c.y, h)) < c.r);
    for (let y = 2; y < h - 2; y += 1) {
      const fromY = (((y - dy) % h) + h) % h;
      if (fromY < 2 || fromY >= h - 2) continue;
      for (let x = Math.max(0, dx) + 2; x < Math.min(w, w + dx) - 2; x += 1) {
        if (byHole(x, y)) continue;
        seen += 1;
        if (s.pixels[y * w + x] === home.pixels[fromY * w + x - dx]) continue;
        wrong += 1;
      }
    }
    assert.ok(seen > cells * 0.45 && wrong < seen * 0.01, `dragged ${dx}, ${dy} the picture is home's moved over (${wrong} of ${seen} cells differ)`);
    let blank = 0;
    for (let y = 0; y < h; y += 1) blank += s.pixels.subarray(y * w, y * w + w).some((p) => p !== 0) ? 0 : 1;
    assert.equal(blank, 0, 'with no bare row anywhere: no edge');
    // The seam itself (the rows the comparison leaves out): as much dark matter on the first row as the row has at home.
    const held = (state, y) => state.density.subarray(y * w, y * w + w).reduce((sum, v) => sum + v, 0);
    if (dx === 0) assert.equal(held(s.state, 0), held(home.state, (((0 - dy) % h) + h) % h), `dragged ${dx}, ${dy} nothing piles up where the far side comes in`);
  }
  // All the way round is home again.
  const round = started();
  const span = S.viewAt(w, h, S.HOME_CAM);
  press(round, 110, 60);
  to(round, 110 + span.ws, 60 + 2 * span.hs);
  assert.ok(near(round.state.root.cam.x, S.HOME_CAM.x, R.W) < 1e-9 && near(round.state.root.cam.y, S.HOME_CAM.y, R.H) < 1e-9, 'dragged a whole universe across and two down, it is where it began');
  assert.ok(differ(round.pixels, home.pixels) < cells * 0.03, 'and looks it');

  // HOME in the corner line: the nearest way round, in view or not.
  {
    const reading = (s, id) => S.cyclicalEngine.meters(s.state).find((r) => r.id === id).value;
    const s = started();
    const before = reading(s, 'home-ly');
    assert.equal(reading(s, 'home-in-view'), 1, 'home is in view to begin with');
    press(s, 0, 60);
    to(s, span.ws / 2, 60);
    assert.equal(reading(s, 'home-in-view'), 0, 'dragged half a universe across, home is off the side');
    assert.ok(reading(s, 'home-ly') > 0.45 * S.UNIVERSE_LY && reading(s, 'home-ly') <= 0.56 * S.UNIVERSE_LY, 'half a universe off');
    to(s, span.ws, 60);
    assert.ok(reading(s, 'home-in-view') === 1 && Math.abs(reading(s, 'home-ly') - before) < 1e-6 * S.UNIVERSE_LY, 'and the rest of the way, it is back');
  }

  // Let go, it glides on the way it was going, a little, and stops; not with motion off, not after a hand that had stopped.
  {
    const fling = (more = {}, pause = 0) => {
      const s = started();
      Object.assign(s.e, more);
      press(s, 40, 40);
      for (let k = 1; k <= 12; k += 1) to(s, 40 + 6 * k, 40 + 2 * k);
      for (let k = 0; k < pause; k += 1) to(s, 112, 64);
      letGo(s);
      const from = { ...s.state.root.cam };
      const gone = [];
      for (let k = 0; k < 40; k += 1) {
        frame(s, real);
        gone.push(near(s.state.root.cam.x, from.x, R.W) * span.s);
      }
      return { s, from, gone };
    };
    const { s, from, gone } = fling();
    assert.ok(gone[0] > 2 && gone.at(-1) > gone[0] * 2, `let go, it glides on (${gone.at(-1).toFixed(1)} cells)`);
    assert.ok(gone.at(-1) < 60, 'only a little');
    assert.ok(gone[36] > gone.at(-1) - 0.2 && s.state.root.glide === null, 'and has stopped in about 0.6 of a second');
    const went = ((from.x - s.state.root.cam.x + 0.5) % 1) - 0.5;
    assert.ok(went > 0, 'the way the hand was going');
    assert.equal(fling({ still: true }).gone.at(-1), 0, 'with motion off there is no glide');
    assert.ok(fling({}, 20).gone.at(-1) < 0.1, 'nor after a hand that had stopped');
    const caught = fling().s;
    caught.state.root.glide = { vx: 5, vy: 5 };
    press(caught, 60, 60);
    const at = { ...caught.state.root.cam };
    frame(caught, real);
    assert.deepEqual(caught.state.root.cam, at, 'a press catches a gliding web');
  }

  // A plain click is what it was: nothing moves, and POINTER has its press. A drag leaves no black hole behind.
  {
    const s = started({ ...low, pointer: 'hole' });
    press(s, 50, 50);
    frame(s, real);
    letGo(s);
    frame(s, real);
    assert.ok(s.state.root.pokes.length === 1 && s.state.root.cam.x === S.HOME_CAM.x && s.state.root.cam.y === S.HOME_CAM.y && s.state.root.glide === null, 'a click drops its black hole and moves nothing');
    press(s, 50, 50);
    assert.equal(s.state.root.pokes.length, 2, 'another press, another hole');
    to(s, 70, 55);
    assert.equal(s.state.root.pokes.length, 1, 'which goes when the press turns out to be a drag');
    const f = started({ ...low, pointer: 'friction' });
    press(f, 50, 50);
    to(f, 90, 70);
    const held = placeAt(f, 90, 70);
    assert.ok(f.state.root.pokes.length > 0 && f.state.root.pokes.every((p) => near(p.x, held.x, R.W) * span.s < 1.1 && near(p.y, held.y, R.H) * span.s < 1.1), 'FRICTION: what the hand holds burns, not the way it was dragged');
  }

  // The wheel goes in on what is under the pointer wherever it was dragged to; rolled all the way out it is where you put it;
  // ESC is home.
  {
    const s = started();
    press(s, 30, 30);
    to(s, 30 + 70, 30 + 45);
    letGo(s);
    for (let k = 0; k < 40; k += 1) frame(s, real);
    const put = { ...s.state.root.cam };
    const at = { x: 150, y: 40, down: false };
    const under = placeAt(s, at.x, at.y);
    const cell = 1 / span.s;
    for (let k = 0; k < 12; k += 1) S.cyclicalEngine.action(s.state, 'wheel-in', s.v, { ...s.e, pointer: at });
    for (let k = 0; k < 60; k += 1) frame(s, real);
    const there = placeAt(s, at.x, at.y);
    assert.ok(s.state.root.cam.z > 10 && near(there.x, under.x, R.W) <= (S.AIM.reach + 1) * cell && near(there.y, under.y, R.H) <= (S.AIM.reach + 1) * cell, 'the wheel rolls into what is under the pointer after a drag');
    for (let k = 0; k < 20; k += 1) S.cyclicalEngine.action(s.state, 'wheel-out', s.v, { ...s.e, pointer: at });
    for (let k = 0; k < 60; k += 1) frame(s, real);
    assert.ok(s.state.root.cam.z === 1 && near(s.state.root.cam.x, put.x, R.W) <= (S.AIM.reach + 1) * cell && near(s.state.root.cam.y, put.y, R.H) <= (S.AIM.reach + 1) * cell, 'rolled all the way out it is where you dragged it');
    S.cyclicalEngine.action(s.state, 'wide', s.v, s.e);
    for (let k = 0; k < 60; k += 1) frame(s, real);
    assert.deepEqual({ ...s.state.root.cam, lift: 0 }, { ...S.HOME_CAM, lift: 0 }, 'ESC takes it home');
  }

  // SANDBOX's own pressing has the press while it is on (LOOK drags, as ever); PARALLEL's panes are left alone.
  {
    const moment = B.togglePause(B.setSpeed(B.SHARED, real, 1), real);
    for (const tool of ['friction', 'hole', 'look']) {
      const s = started();
      tell(s, { on: true, clock: moment, tool });
      press(s, 60, 60);
      for (let k = 1; k < 6; k += 1) to(s, 60 + 8 * k, 60);
      const moved = near(s.state.root.cam.x, S.HOME_CAM.x, R.W) * span.s;
      assert.ok(tool === 'look' ? Math.abs(moved - 40) < 1e-6 : moved === 0, `SANDBOX's ${tool} ${tool === 'look' ? 'drags' : 'never drags'} (${moved})`);
      const pokes = s.state.root.pokes.length;
      assert.ok(tool === 'look' ? pokes === 0 : pokes > 0, 'and its press does what it did');
    }
    const s = sky(real, { ...ignore, parallel: '3' });
    frame(s, real);
    press(s, 60, 60);
    to(s, 120, 90);
    to(s, 150, 100);
    assert.deepEqual({ ...s.state.root.cam, lift: 0 }, { ...S.HOME_CAM, lift: 0 }, 'with panes side by side nothing is dragged');
  }
}

// 4. POINTER: FRICTION, BLACK HOLE, IGNORE. In SANDBOX, paused, so only your pokes change the picture.
{
  const real = quietAfter(base + 0.33 * LENGTH);
  const moment = B.togglePause(B.setSpeed(B.SHARED, real, 1), real);
  const start = (tool) => {
    const s = sky(real);
    tell(s, { on: true, clock: moment, tool });
    for (let k = 0; k < 2 * S.GOO_PARTS; k += 1) frame(s, real);
    return s;
  };
  const s = start('friction');
  const before = Uint32Array.from(s.pixels);
  const quiet = count(s);
  // A stroke across the middle, held down.
  const stroke = [];
  for (let k = 0; k <= 40; k += 1) stroke.push({ x: 60 + k * 2.5, y: 60 + Math.sin(k / 4) * 12 });
  S.cyclicalEngine.press(s.state, stroke[0].x, stroke[0].y, s.v, s.e);
  for (let k = 1; k < stroke.length; k += 1) {
    s.e.pointer = { ...stroke[k], down: true };
    s.e.trail = [stroke[k - 1]];
    frame(s, real + k * 16);
  }
  s.e.pointer = null;
  s.e.trail = undefined;
  const poked = count(s);
  // (ONE BLACK HOLE, 1 January 2027: what falls to a hole is drawn star by star, dimmed or hot, all the way from its place on the web. The cells of those stars are noted as they are laid, in one more picture of the same moment.)
  const ONE = require(path.join(OUT, 'cyclical/one-hole.js'));
  const { layDots, layList } = ONE;
  const falls = new Set();
  ONE.layDots = (onto, wide, high, ground, front, size = 1, mx = 0, my = 0, seen) => {
    const { DOTS } = ONE;
    for (let n = 0; n < DOTS.n; n += 1) {
      const [x, y] = [Math.floor(DOTS.x[n] + mx), Math.floor(DOTS.y[n] + my)];
      if (x >= 0 && y >= 0 && x < wide && y < high) falls.add(y * wide + x);
    }
    return layDots(onto, wide, high, ground, front, size, mx, my, seen);
  };
  ONE.layList = (onto, laid, a, b, now) => { for (let n = a; n < b; n += 1) falls.add(laid.cell[n]); return layList(onto, laid, a, b, now); };
  frame(s, real + stroke.length * 16);
  Object.assign(ONE, { layDots, layList });
  assert.ok(s.state.root.pokes.length > 5 && s.state.root.pokes.length <= S.POKE.most, `FRICTION: the stroke is kept as points of heat (${s.state.root.pokes.length})`);
  assert.ok(poked.burning > quiet.burning, `FRICTION: the matter under the stroke burns (${poked.burning} cells bright against ${quiet.burning})`);
  // (GALAXIES MEET, on since 2026-12-24: the hour's meetings are asked for from the first picture, so in here too, as on the page long before, a galaxy that has just met another
  // shines blue, an ink between the matter's own. Those inks are the only others there are; one may stand a few cells off its galaxy, where a hole bends the light.)
  const LB = require(path.join(OUT, 'cyclical/last-blue.js'));
  const bursts = LB.lastBlueOf(s.state.cycle);
  const blue = new Set();
  let many = 0;
  for (let i = 0; bursts !== null && i < s.state.cycle.matter.n; i += 1) if (LB.blueAt(bursts, i, s.state.rails.f) > 0) { many += 1; blue.add(S.inkOf(s.state, i, s.state.root.heat)); }
  const own = new Set([...s.state.gooLut, ...s.state.matterLut, HOLE, 0]);
  // (Nor what a black hole that feeds lights round itself, its hot disc: on the map that gathers gently one does at this moment, on today's none.)
  const lit = S.holesWhole(s.state, s.e, s.state.root);
  // (The nearest of its copies: the map goes round, and a hole by the foot of the picture bends what is at its head.)
  const { ws, hs } = S.viewAt(w, h, s.state.root.cam);
  const round = (d, span) => d - span * Math.round(d / span);
  const offHole = (i, t) => Math.hypot(round((i % w) + 0.5 - t.x, ws), round(Math.floor(i / w) + 0.5 - t.y, hs));
  const byHole = (i) => lit.some((t) => offHole(i, t) <= t.reach + 1);
  const foreign = s.pixels.reduce((sum, p, i) => sum + (own.has(p) || blue.has(p) || byHole(i) || falls.has(i) ? 0 : 1), 0);
  assert.ok(falls.size < w * h * 0.15, `(what falls to a hole is a small part of the picture: ${falls.size} cells)`);
  assert.ok(many > 0 && many < s.state.cycle.matter.n * 0.05, `(a few galaxies have just met: ${many})`);
  assert.equal(foreign, 0, `and it burns in the matter's own colours (${foreign} cells do not: ${[...s.pixels].map((p, i) => [p, i]).filter(([p, i]) => !(own.has(p) || blue.has(p) || byHole(i) || falls.has(i))).slice(0, 6).map(([p, i]) => `${i % w}, ${Math.floor(i / w)} ${(p >>> 0).toString(16)}, nearest hole ${Math.min(...lit.map((t) => offHole(i, t) / t.r)).toFixed(1)} discs off`).join('; ')}; ${poked.other} are of another colour, the others in the blue of galaxies that have just met)`);
  // A minute on it is fading; past its fade it is gone from the timeline: the picture is as it was. (At moments between the
  // realm's pulses, so only the poke changes the picture.)
  const minute = quietAfter(real + S.POKE.fade / 3);
  const gone = quietAfter(real + S.POKE.fade + 81_000);
  assert.ok(minute > real + 1000 && minute < real + S.POKE.fade / 2 && gone > real + S.POKE.fade, 'the moments looked at are where they should be');
  frame(s, minute);
  const fading = count(s).burning;
  assert.ok(fading < poked.burning && fading >= quiet.burning, `it fades (${fading} bright a minute on)`);
  frame(s, gone);
  assert.equal(s.state.root.pokes.length, 0, 'past its fade the poke is let go');
  assert.equal(differ(s.pixels, before), 0, 'and the picture is the timeline\'s own again');

  const t = start('hole');
  const holes = count(t).hole;
  S.cyclicalEngine.press(t.state, 30, 30, t.v, t.e);
  frame(t, real + 1000);
  const one = count(t).hole;
  // (Its own cells: the universe's other holes may show a few fewer a minute on, with their light over them.)
  const itsOwn = () => t.pixels.reduce((sum, p, i) => sum + (p === HOLE && Math.hypot((i % w) - 30, Math.floor(i / w) - 30) < 12 ? 1 : 0), 0);
  const young = itsOwn();
  assert.ok(one > holes, `BLACK HOLE: a press drops a hole (${one - holes} cells)`);
  frame(t, real + 60_000);
  assert.ok(young > 0 && itsOwn() >= young, `it grows like the others (${young} to ${itsOwn()} cells)`);
  frame(t, quietAfter(real + S.POKE.fade + 81_000));
  assert.equal(count(t).hole, holes, 'and past its fade it is gone');

  const calm = sky(real, { ...low, pointer: 'ignore' });
  S.cyclicalEngine.press(calm.state, 30, 30, calm.v, calm.e);
  calm.e.pointer = { x: 40, y: 40, down: true };
  frame(calm, real + 16);
  assert.equal(calm.state.root.pokes.length, 0, 'IGNORE: the universe ignores the pointer');
  const look = start('look');
  S.cyclicalEngine.press(look.state, 30, 30, look.v, look.e);
  assert.equal(look.state.root.pokes.length, 0, 'SANDBOX\'s LOOK pokes nothing');
}

// 5. The hover label.
{
  const words = (f, x, y, v = low) => {
    const s = sky(base + f * LENGTH, v);
    return { s, text: S.cyclicalEngine.probe(s.state, x, y, s.v, s.e) };
  };
  const view = S.viewAt(w, h, S.HOME_CAM);
  const cellOf = (X, Y) => ({ x: X * view.s - view.ox, y: Y * view.s - view.oy });
  const inside = (p) => p.x >= 0 && p.x < w && p.y >= 0 && p.y < h;
  const holeWords = (f) => {
    const { s } = words(f, 0, 0);
    const out = [];
    for (let k = 0; k < s.state.cycle.holes.length; k += 1) {
      if (!(s.state.rails.holeMass[k] > 3)) continue;
      const p = cellOf(s.state.rails.holeX[k], s.state.rails.holeY[k]);
      if (inside(p)) out.push(S.cyclicalEngine.probe(s.state, p.x, p.y, s.v, s.e));
    }
    return out;
  };
  const horizon = holeWords(0.7);
  assert.ok(horizon.length > 3, 'some black holes to ask about at EVENT HORIZON');
  for (const text of horizon) assert.match(text, /^BLACK HOLE · [\d.,]+ (MILLION |BILLION )?SUNS · (SWALLOWING|QUIET|(FEEDING|BLAZING) · EATING [0-9]+ (GALAXY|GALAXIES|THINGS)( · NEXT IN [0-9]+ (SEC|MIN))?)$/, `a black hole's words (${text})`);
  assert.ok(horizon.some((text) => / · (SWALLOWING|FEEDING|BLAZING)( · |$)/.test(text)), 'and some are swallowing, feeding or blazing (UV3a)');
  // OMEGA PLACES: one unit of a hole's mass is a billion suns (places.ts SUNS_PER_MASS, so a knot's heart reads its hole's own figure).
  assert.ok(horizon.some((text) => / BILLION SUNS /.test(text)), 'weighed in billions of suns');
  for (const text of holeWords(0.88)) assert.match(text, /· STILL$/, `at POINT B every hole is still (${text})`);
  assert.equal(S.sunsOf(3.1), '3.1 BILLION SUNS', 'a mass in suns');
  // A knot, phase by phase; the void.
  const knot = (f) => {
    const { s } = words(f, 0, 0);
    for (let i = 0; i < s.state.cycle.matter.n; i += 97) {
      if (s.state.rails.matterIn[i] === 1) continue;
      const p = cellOf(s.state.rails.matterX[i], s.state.rails.matterY[i]);
      if (!inside(p)) continue;
      const text = S.cyclicalEngine.probe(s.state, p.x, p.y, s.v, s.e);
      if (text !== null && text.startsWith('KNOT')) return text;
    }
    return null;
  };
  assert.match(knot(0.15) ?? 'none', /^KNOT \d+ · THE DARK AGES · NO GALAXIES ALIGHT YET$/, 'a knot in THE DARK AGES: nothing alight yet');
  assert.match(knot(0.33) ?? 'none', /^KNOT \d+ · FRICTION · \d+ GALAX(Y|IES) ALIGHT$/, 'a knot in FRICTION: its galaxies alight');
  let void0 = null;
  {
    const { s } = words(0.15, 0, 0);
    for (let y = 2; y < h && void0 === null; y += 5) for (let x = 2; x < w && void0 === null; x += 5) if (S.cyclicalEngine.probe(s.state, x, y, s.v, s.e) === null) void0 = { x, y };
  }
  assert.ok(void0 !== null, 'over a void the label has nothing to say');
  assert.equal(words(0.95, 50, 50).text, 'THAT IS THIS AND THIS IS THAT', 'while the universe is drawn small, the phase alone');
  // Your hole.
  {
    const real = quietAfter(base + 0.33 * LENGTH);
    const s = sky(real, { ...low, pointer: 'hole' });
    S.cyclicalEngine.press(s.state, 100, 70, s.v, s.e);
    // MAP INTUITIVE N2: a press on a galaxy waits to be told from a click; held past it (GO.quick), the hole drops.
    s.e.pointer = { x: 100, y: 70, down: true };
    frame(s, real + 400);
    s.e.pointer = null;
    frame(s, real + 1000);
    assert.match(S.cyclicalEngine.probe(s.state, 100, 70, s.v, s.e), /^BLACK HOLE · YOURS · [\d.,]+ (MILLION |BILLION )?SUNS · GROWING$/, 'your own hole is named yours');
  }
  // The rest: asked after half a second still and again each second it rests on (the clock runs under it: until 2026-12-22 the label stood
  // frozen, `NEXT IN 40 SEC` for as long as the hand lay still), never while moving; an answer for a place left behind is dropped.
  const rest = P.makeRest();
  assert.equal(rest.see({ x: 10, y: 10 }, 0), null, 'a pointer arriving asks nothing yet');
  assert.equal(rest.see({ x: 10, y: 10 }, P.PROBE_REST_MS - 1), null, 'nor before half a second');
  assert.equal(rest.see({ x: 10, y: 10 }, P.PROBE_REST_MS), 'ask', 'after half a second still, the background is asked');
  const id = rest.asking;
  assert.equal(rest.see({ x: 10, y: 10 }, P.PROBE_REST_MS + P.PROBE_AGAIN_MS - 1), null, 'and not again within a second');
  assert.equal(rest.see({ x: 10, y: 10 }, P.PROBE_REST_MS + P.PROBE_AGAIN_MS), 'ask', 'then again, so the label keeps up with the clock');
  assert.ok(rest.fresh(id), 'an answer still on its way for the same place stays good');
  assert.equal(rest.see({ x: 11, y: 10 }, 1516), 'clear', 'a move clears the label');
  assert.ok(!rest.fresh(id), 'and the answer for where it was is dropped');
  let asked = 0;
  for (let t = 1532; t < 6000; t += 16) if (rest.see({ x: 11 + (t % 64 < 32 ? 1 : 0), y: 10 }, t) === 'ask') asked += 1;
  assert.equal(asked, 0, 'while the pointer moves it is never asked');
  assert.equal(rest.see(null, 6100), 'clear', 'the pointer gone (or held down) clears it');
  rest.see({ x: 5, y: 5 }, 7000);
  assert.equal(rest.see({ x: 5, y: 5 }, 7600), 'ask', 'resting again asks again');
  rest.later();
  assert.equal(rest.see({ x: 5, y: 5 }, 7616), 'ask', 'a question that could not go out is asked at the next step');
  // The label is whole on the screen wherever the pointer rests (STARFIELD: at the right of a 1920 screen only its start
  // showed), off the pointer, and not under the corner label or SANDBOX's strip.
  const size = { w: 520, h: 14 };
  for (const [w, h] of [[1366, 768], [1920, 1080]]) {
    const floor = h - 48;
    const boxes = [{ x0: 12, y0: floor - 100, x1: 330, y1: floor - 12 }];
    const strip = [{ x0: w / 2 - 400, y0: h - 80, x1: w / 2 + 400, y1: h - 12 }];
    for (const others of [[], boxes, strip, [...boxes, ...strip]])
      for (let x = 0; x < w; x += 7)
        for (let y = 0; y < floor; y += 7) {
          const p = P.labelSpot({ x, y }, size, { w, floor }, others);
          const b = { x1: p.x + size.w, y1: p.y + size.h };
          assert.ok(p.x >= 0 && p.y >= 0 && b.x1 <= w && b.y1 <= floor, `the label is whole on a ${w} screen, the pointer at ${x}, ${y} (${p.x}, ${p.y})`);
          assert.ok(x < p.x || x > b.x1 || y < p.y || y > b.y1, `and not under the pointer at ${x}, ${y}`);
          for (const o of others) assert.ok(p.x >= o.x1 || b.x1 <= o.x0 || p.y >= o.y1 || b.y1 <= o.y0, `and not under what stands there, the pointer at ${x}, ${y} (${p.x}, ${p.y})`);
        }
  }
  assert.deepEqual(P.labelSpot({ x: 500, y: 300 }, size, { w: 1366, floor: 720 }, []), { x: 516, y: 316 }, 'with room, below and right of the pointer as ever');
}

// 6. AUTO's ladder, on a made-up clock: each frame costs `cost` ms between its first step and the end of its picture.
{
  const realPerf = S.CYCLICAL_CLOCK.perf;
  // The made-up clock runs on across runs, as the page's does; a run may be a sky started again (a new grid).
  let p = 0;
  // D5 (Luke, 2026-12-18): DETAIL comes AUTO again, so the ladder below runs on the default itself, as a fresh visitor's sky does.
  assert.equal(values.detail, 'auto', 'DETAIL comes AUTO (D5): the default steps down on a slow machine');
  // (A DOT SIZE picked: the dots never grow by themselves then, and the ladder of fewer galaxies is seen alone. As they come: below, 6b.)
  const AUTO_VALUES = { ...values, cell: 5 };
  S.CYCLICAL_CLOCK.perf = () => p;
  const real = base + 0.4 * LENGTH;
  let frames = 0;
  const run = (cost, seconds, v = AUTO_VALUES, s = sky(real, v)) => {
    // Frames every 33 ms, or back to back when one costs more than that; `seconds` of the made-up clock.
    for (const end = p + seconds * 1000; p < end; ) {
      const took = typeof cost === 'function' ? cost((frames += 1)) : cost;
      p += Math.max(1, 33 - took);
      S.CYCLICAL_CLOCK.now = () => real;
      S.cyclicalEngine.step(s.state, s.v, s.e);
      p += took;
      S.cyclicalEngine.render(s.state, s.v, s.pixels, PALETTE, s.e);
    }
    return s;
  };
  S.AUTO.on = true;
  try {
    S.resetAuto();
    run(3, 6);
    assert.equal(S.AUTO.level, 0, 'fast frames over the first five seconds leave AUTO at HIGH');
    // 6b. THE DOTS GO FIRST: late pictures make them one size larger, once, with every galaxy kept; only what is late even so loses galaxies; they never go back.
    const grown = (v) => S.AUTO.dots && N.mayGrow(v);
    // (One in four late: a fifth of the beats. Over a third is plain: below.)
    const LATE = (k) => (k % 4 === 0 ? 20 : 12);
    S.resetAuto();
    let g = run(LATE, 34, values);
    assert.ok(!S.AUTO.dots, 'a sky still getting ready: the dots stay');
    g = run(LATE, 3, values, g);
    assert.ok(grown(values) && S.AUTO.level === 0, 'late pictures: the dots one size larger, and every galaxy kept');
    g = run(12, 300, values, g);
    assert.ok(grown(values) && S.AUTO.level === 0, 'in time now: they stay so (never back while one looks), and no galaxy goes');
    g = run(3, 200, values, g);
    assert.ok(grown(values) && S.AUTO.level === 0, 'however quick it is now');
    S.resetAuto();
    // (Just past the window's end: the new grid's own time begins there.)
    g = run(LATE, 35.3, values);
    run(LATE, 34, values, g);
    assert.equal(S.AUTO.level, 0, 'the new grid gets ready in its turn before anything is judged');
    run(LATE, 3, values, g);
    assert.equal(S.AUTO.level, 1, 'late even with larger dots: now fewer galaxies, the last way out');
    S.resetAuto();
    // 6d. HIGH picked (Luke, 2 January 2027: yes): the dots go first there too, by the same rule; and they alone, for ever.
    const HIGH = { ...values, detail: 'high' };
    g = run(12, 120, HIGH);
    assert.ok(!S.AUTO.dots && S.AUTO.level === 0, 'HIGH picked, and the computer keeps up: its fine dots stay');
    run((k) => (k % 12 === 0 ? 20 : 12), 120, HIGH, g);
    assert.ok(!S.AUTO.dots, 'HIGH, one picture in twelve late: under a tenth of the beats, its fine dots stay');
    S.resetAuto();
    g = run(LATE, 34, HIGH);
    assert.ok(!S.AUTO.dots, 'HIGH, a sky still getting ready: the dots stay');
    g = run(LATE, 3, HIGH, g);
    assert.ok(grown(HIGH) && S.AUTO.level === 0, 'HIGH and late: the dots one size larger, and every galaxy kept');
    run(20, 400, HIGH, g);
    assert.ok(S.AUTO.dots && S.AUTO.level === 0, 'HIGH and late even so, for minutes: no galaxy goes');
    S.resetAuto();
    run(20, 120, { ...HIGH, cell: 3 });
    assert.ok(!S.AUTO.dots && S.AUTO.level === 0, 'HIGH with a dot size picked: it is kept');
    N.ON_HIGH.on = false;
    S.resetAuto();
    run(20, 120, HIGH);
    assert.ok(!S.AUTO.dots && S.AUTO.level === 0, 'the switch off: on HIGH nothing grows');
    N.ON_HIGH.on = true;
    // Plain at once: over a third of the beats missed for five seconds, once the sky's first five are over.
    S.resetAuto();
    g = run(20, 9, values);
    assert.ok(!S.AUTO.dots, 'the first seconds of a sky, and a window not yet full: the dots stay');
    g = run(20, 2, values, g);
    assert.ok(grown(values) && S.AUTO.level === 0, 'every picture late for five seconds: the dots grow without waiting for the sky to be ready');
    S.resetAuto();
    run((k) => (k < 145 ? 20 : 12), 60, values);
    assert.ok(!S.AUTO.dots, 'late only in its first five seconds: the dots stay');
    // What the page remembers: they begin grown, and the next step is the last way out; told to ask anew, all is judged from the start.
    S.resetAuto();
    S.tellDots(true);
    g = run(LATE, 34, values);
    assert.ok(grown(values) && S.AUTO.level === 0, 'begun grown, and the sky gets ready');
    run(LATE, 3, values, g);
    assert.equal(S.AUTO.level, 1, 'late even so: fewer galaxies');
    S.tellDots(true);
    assert.equal(S.AUTO.level, 1, 'told again what it knows: nothing changes');
    S.tellDots(false);
    assert.ok(!S.AUTO.dots && S.AUTO.level === 0, 'another window: judged anew, with every galaxy');
    // (Fewer galaxies is another universe: none goes while the picture keeps up with the screen. It went at 8 ms until 2 January 2027.)
    S.resetAuto();
    run(14, 60);
    assert.equal(S.AUTO.level, 0, 'pictures of 14 ms are in time for every beat: every galaxy stays');
    S.resetAuto();
    run((k) => (k % 12 === 0 ? 20 : 12), 60);
    assert.equal(S.AUTO.level, 0, 'one picture in twelve late: under a tenth of the beats, every galaxy stays');
    S.resetAuto();
    run((k) => (k > 700 && k < 850 && k % 3 === 0 ? 20 : 12), 60);
    assert.equal(S.AUTO.level, 0, 'five bad seconds in a good minute: every galaxy stays');
    S.resetAuto();
    run((k) => (k % 6 === 0 ? 20 : 12), 60);
    assert.ok(S.AUTO.level > 0, 'one in six late: over a tenth of the beats missed, it steps down');
    S.resetAuto();
    let s = run(20, 34);
    assert.equal(S.AUTO.level, 0, 'nothing is decided while a new sky still gets ready (20 s), nor before a window of fifteen seconds is up');
    s = run(20, 3, AUTO_VALUES, s);
    assert.equal(S.AUTO.level, 1, 'then late pictures step it down one');
    s = run(20, 1 / 30, AUTO_VALUES, s);
    assert.equal(s.state.detail, 'medium', 'to MEDIUM');
    assert.equal(S.cyclicalMeters(s.state).find((m) => m.id === 'detail').value, 2, 'and the DETAIL meter says so');
    s = run(20, 1);
    assert.equal(S.AUTO.level, 1, 'a sky started again (a new grid) keeps the step');
    s = run(20, 36, AUTO_VALUES, s);
    assert.equal(S.AUTO.level, 2, 'still late once it is ready, it steps again');
    s = run(20, 1 / 30, AUTO_VALUES, s);
    assert.equal(s.state.detail, 'low', 'to LOW');
    run(40, 140, AUTO_VALUES, s);
    assert.equal(S.AUTO.level, 2, 'and no further (the 4-pixel grid is the page\'s)');
    run(1, 50, AUTO_VALUES, s);
    assert.equal(S.AUTO.level, 2, 'fast frames climb nothing before a quiet minute');
    run(1, 45, AUTO_VALUES, s);
    assert.equal(S.AUTO.level, 1, 'a quiet minute climbs it back one (D9 (b))');
    s = run(1, 1 / 30, AUTO_VALUES, s);
    assert.equal(s.state.detail, 'medium', 'to MEDIUM');
    run(1, 80, AUTO_VALUES, s);
    assert.equal(S.AUTO.level, 0, 'and another, back to HIGH');
    S.resetAuto();
    // (Just past the window's end: nothing of the late ones is left in the next.)
    s = run(20, 35.3);
    assert.equal(S.AUTO.level, 1, 'one step down again');
    run(10, 200, AUTO_VALUES, s);
    assert.equal(S.AUTO.level, 1, 'frames in the dead band (0.6 to 1 of the bound) never climb it back: no flapping');
    S.resetAuto();
    run(30, 60, { ...AUTO_VALUES, detail: 'high' });
    assert.equal(S.AUTO.level, 0, 'a DETAIL chosen by hand is never stepped');
    // A machine slow enough to need it: a frame a second, a handful in a window, still steps down.
    S.resetAuto();
    run(900, 17);
    assert.equal(S.AUTO.level, 1, 'at a frame a second it steps down too');
    // SANDBOX at x1M moves the whole sky each frame: not the calm background's cost, so never counted.
    S.resetAuto();
    const box = sky(real, AUTO_VALUES);
    S.cyclicalEngine.action(box.state, B.sandboxAction({ on: true, clock: B.setSpeed(B.CALM.clock, real, 1_000_000), tool: 'look' }), box.v, box.e);
    run(30, 60, AUTO_VALUES, box);
    assert.equal(S.AUTO.level, 0, 'slow frames in SANDBOX are not counted (one visit never steps the calm sky down)');
  } finally {
    S.AUTO.on = false;
    S.resetAuto();
    S.CYCLICAL_CLOCK.perf = realPerf;
  }
}

// 7. The knobs.
{
  const pointer = D.CYCLICAL_DEF.knobs.find((k) => k.key === 'pointer');
  assert.deepEqual(pointer.options.map((o) => o.label), ['FRICTION', 'BLACK HOLE', 'IGNORE'], 'POINTER is FRICTION, BLACK HOLE or IGNORE');
  assert.ok(pointer.tab === 'look' && values.pointer === 'friction', 'on LOOK, FRICTION first');
  const key = D.CYCLICAL_DEF.actions.find((a) => a.id === 'sandbox');
  assert.ok(key !== undefined && key.tab === 'look' && key.label === 'SANDBOX', 'the [ SANDBOX ] key is on LOOK');
  assert.deepEqual(B.SPEED_WORDS, ['x1', 'x10', 'x100', 'x1K', 'x10K', 'x100K', 'x1M'], 'the speed ladder in the SPEC\'s words');
}
// 8. The goo's picture on the screen is one moment (Luke, 2026-12-06: "scan lines ... from top to bottom, as the pixels
// update"). A frame sequence read from the goo layer each frame shows (`state.gooLayer`, what goes under the matter): with the
// goo moving (ten seconds a frame), a frame either keeps the goo as it was or changes it all over at once, about once a round
// of bands; never a band of rows a frame creeping down the screen.
{
  const s = sky(base + Math.round(0.3 * LENGTH));
  const frames = 4 * S.GOO_PARTS;
  const band = Math.ceil(h / S.GOO_PARTS);
  let last = null;
  const changing = [];
  for (let k = 0; k < frames; k += 1) {
    frame(s, base + Math.round(0.3 * LENGTH) + k * 10_000);
    const now = Uint32Array.from(s.state.gooLayer);
    if (last !== null) {
      let top = -1;
      let bottom = -1;
      for (let y = 0; y < h; y += 1) {
        for (let x = 0; x < w; x += 1) {
          if (now[y * w + x] === last[y * w + x]) continue;
          if (top < 0) top = y;
          bottom = y;
          break;
        }
      }
      if (top >= 0) changing.push({ k, top, bottom });
    }
    last = now;
  }
  const where = changing.map((c) => `${c.k}:${c.top}-${c.bottom}`).join(' ');
  // The frame strip for the coordinator (frame:first-last changed row), only when asked: CYCLICAL_GOO_STRIP=1.
  if (process.env.CYCLICAL_GOO_STRIP === '1') console.log(`goo strip (${frames} frames, ${h} rows, band ${band}): ${where}`);
  assert.ok(changing.length >= 2, `the goo moves over ${frames} frames ten seconds apart (${where})`);
  assert.ok(changing.length <= frames / S.GOO_PARTS + 1, `the goo on the screen changes about once a round of ${S.GOO_PARTS} bands, not a band every frame (${changing.length} frames of ${frames} changed: ${where})`);
  for (const c of changing) assert.ok(c.bottom - c.top > 2 * band, `a frame that changes the goo changes it top to bottom at once, not one band of ${band} rows (frame ${c.k}: rows ${c.top} to ${c.bottom})`);
}
S.CYCLICAL_CLOCK.now = () => Date.now();

console.log('check-cyclical-sandbox: OK (the shared moment; scrubbed = the rails\' moment; paused still; [ NOW ] glides, no cut; WATCH THE CYCLE in order in a minute; the sky\'s copy read back and made safe; SANDBOX alone; the camera zooms about the pointer, smudges at KNOT, home is home, wraps; FRICTION burns and fades, BLACK HOLE grows and goes, IGNORE; the label\'s words, the rest; AUTO steps down, climbs back after a quiet minute, never in the dead band; the knobs; the goo shown whole, one moment a picture, never a band creeping down)');
