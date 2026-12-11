/*
 * R12 PORTRAIT (OMEGA-STRUCTURE GALAXY-VIEW.md V4): a galaxy seen from outside, in app/lib/backdrops/starfieldplus.
 *
 *   1. `p`: 0 at the system view, 1 at the far end, in even wheel steps; the wave, the aim, the pitch and the roll by the
 *      design's table; up to p 0.2 the picture is the same galaxy's without a portrait, cell for cell.
 *   2. at p 0.7 a spiral's lit cells lie on its arms, 3 to 1, and its middle is at the screen's.
 *   3. at p 1 the grains fill the oval the cosmos draws for it: as long, as flat, tilted as far; the followed sun is drawn.
 *   4. never more grains than the thinning rule, none near the camera, none unlit, fainter with age; the band goes as they come.
 *   5. it never jumps: rolling out and back, flying to another sun from outside, going back to the drift.
 *   6. motion off: whole and still.
 *   7. its heart: a white-hot knot with a dark cell in it, the brightest thing there, that comes up with the wave.
 *   8. CYCLICAL OMEGA's galaxies have theirs: home's, and each dot's by its own kind, at the far end from the moment it lands.
 *
 * With no portrait everything is as before: the pinned pictures in Temp/check-starfieldplus.cjs hold that.
 * Planted bugs: node Temp/omega-crowd/mutate-portrait.cjs. Run: npm run checks -- --only check-starfieldplus-portrait
 */
const assert = require('node:assert');
setTimeout(() => process.exit(3), 4 * 60_000).unref();
const kit = require('./omega-crowd/portrait-kit.cjs');
const { PO, ST } = kit;

const W = 640;
const H = 360;
const MIDDLE = [W / 2, H / 2];
const near = (a, b, by, what) => assert.ok(Math.abs(a - b) <= by, `${what}: ${a.toFixed(3)}, wanted ${b.toFixed(3)} to within ${by}`);
const VALUES = kit.VALUES();
const place = (camera, x, y, z) => {
  const [dx, dy, dz] = [x - camera.x, y - camera.y, z - camera.z];
  const depth = dx * camera.fx + dy * camera.fy + dz * camera.fz;
  return { depth, x: W / 2 + ((dx * camera.rx + dy * camera.ry + dz * camera.rz) * camera.focal) / depth, y: H / 2 - ((dx * camera.ux + dy * camera.uy + dz * camera.uz) * camera.focal) / depth };
};
/** The same galaxy, seen the same way, with no grains drawn. */
function without(world) {
  const grains = { ...world.portrait.grains };
  const portrait = { ...world.portrait, grains };
  PO.thickOf(portrait); // (how thick it is, kept: the view at the far end goes by it.)
  grains.n = 0;
  return { ...world, portrait };
}
const sun = (kind) => (kind === 'dwarf' ? 12 : 40);
/** The cells a galaxy's grains have lit at `p` (that were dark without them), and the state. */
function grainsAt(world, p, values = VALUES, k = 40) {
  const a = kit.stateAt(world, W, H, values, k, p);
  const b = kit.stateAt(without(world), W, H, values, k, p);
  const [pa, pb] = [kit.picture(a.state, values, W, H, a.e), kit.picture(b.state, values, W, H, b.e)];
  const cells = [];
  for (let i = 0; i < pa.length; i += 1) if (pa[i] !== 0 && pb[i] === 0) cells.push([i % W, Math.floor(i / W)]);
  return { cells, state: a.state, e: a.e, picture: pa, bare: pb };
}
const GALAXIES = { spiral: kit.galaxy('spiral', 4711, { tilt: 0.6 }).world, giant: kit.galaxy('giant', 815, { tilt: -0.9 }).world, dwarf: kit.galaxy('dwarf', 77, { tilt: 0.4 }).world };

/* ---- 1. p, and the table */
{
  const { state } = kit.stateAt(GALAXIES.spiral, W, H, VALUES, 40, 0);
  const most = ST.zoomMost(state, state.visit, VALUES);
  assert.equal(PO.outwards(ST.ZOOM_SYSTEM, ST.ZOOM_SYSTEM, most), 0, 'p is 0 at the system view');
  near(PO.outwards(most, ST.ZOOM_SYSTEM, most), 1, 1e-9, 'p at the far end');
  const ps = [];
  for (let z = ST.ZOOM_SYSTEM; z < most; z *= 1.1) ps.push(PO.outwards(z, ST.ZOOM_SYSTEM, most));
  for (let n = 2; n < ps.length; n += 1) near(ps[n] - ps[n - 1], ps[1] - ps[0], 1e-9, 'a wheel step out is as long as the last');
  assert.equal(PO.waveOf(0.2), 0, 'no wave yet at 0.2');
  near(PO.waveOf(0.375), 0.5, 1e-9, 'the wave half-way at 0.375');
  near(PO.waveOf(0.55), 1, 1e-9, 'the wave through at 0.55');
  const { portrait } = GALAXIES.spiral;
  assert.equal(PO.pitchOf(portrait, 0.35, -0.2, -1, 1.2), -0.2, 'the view at its own pitch until 0.35');
  near(PO.pitchOf(portrait, 0.7, -0.2, -1, 1.2), (-50 * Math.PI) / 180, 1e-9, '50 degrees over the disc at 0.7');
  near(PO.pitchOf(portrait, 0.7, 0.2, 1, 1.2), (50 * Math.PI) / 180, 1e-9, 'and under it when it looks up at it');
  assert.equal(PO.aimOf(0.35), 0, 'the aim on the sun until 0.35');
  near(PO.aimOf(0.7), 1, 1e-9, 'the aim on the middle at 0.7');
  assert.equal(PO.rollOf(portrait, 0.7), 0, 'no roll until 0.7');
  near(PO.rollOf(portrait, 1), 0.6, 1e-9, "the oval's tilt at 1");
  near(PO.rollOf({ ...portrait, endTilt: 2.9 }, 1), 2.9 - Math.PI, 1e-9, 'the short way round');
}
for (const [kind, world] of Object.entries(GALAXIES)) {
  for (const p of [0, 0.1, 0.15, 0.2]) {
    const a = kit.stateAt(world, W, H, VALUES, sun(kind), p);
    const b = kit.stateAt({ ...world, portrait: undefined }, W, H, VALUES, sun(kind), 0);
    Object.assign(b.state.visit, { zoom: a.state.visit.zoom, shown: a.state.visit.zoom, swing: 0 });
    // As many steps of each, at the same zoom.
    const c = kit.stateAt(world, W, H, VALUES, sun(kind), 0);
    Object.assign(c.state.visit, { zoom: a.state.visit.zoom, shown: a.state.visit.zoom, swing: 0 });
    ST.starfieldplusEngine.step(b.state, VALUES, b.e);
    ST.starfieldplusEngine.step(c.state, VALUES, c.e);
    near(b.state.visit.zoom, a.state.visit.zoom, 1e-9, `${kind}: at p ${p} a galaxy with no portrait can be as far out`);
    near(c.state.outer.p, p, 1e-6, `${kind}: where the view is`);
    const [pb, pc] = [kit.picture(b.state, VALUES, W, H, b.e), kit.picture(c.state, VALUES, W, H, c.e)];
    let differ = 0;
    for (let i = 0; i < pb.length; i += 1) if (pb[i] !== pc[i]) differ += 1;
    assert.equal(differ, 0, `${kind}: at p ${p}, ${differ} cells differ from the same galaxy with no portrait`);
  }
}

/* ---- 2. a spiral's arms, at p 0.7 */
{
  const { cells, state, picture } = grainsAt(GALAXIES.spiral, 0.7);
  const { camera } = state;
  const mid = place(camera, 0, 0, 0);
  assert.ok(Math.hypot(mid.x - MIDDLE[0], mid.y - MIDDLE[1]) <= 3, `its middle at the screen's (${mid.x.toFixed(1)}, ${mid.y.toFixed(1)})`);
  assert.ok(cells.length > 2000, `a galaxy of suns (${cells.length} cells)`);
  // Each lit cell, brought back down to the disc: on an arm's line (within 0.2 of a radian), or as near the middle between two.
  const g = GALAXIES.spiral.portrait.radius / 2200;
  let [on, off] = [0, 0];
  for (let y = 0; y < H; y += 1) {
    for (let x = 0; x < W; x += 1) {
      if (picture[y * W + x] === 0) continue;
      const a = (x + 0.5 - W / 2) / camera.focal;
      const b = (H / 2 - y - 0.5) / camera.focal;
      const [dx, dy, dz] = [camera.fx + a * camera.rx + b * camera.ux, camera.fy + a * camera.ry + b * camera.uy, camera.fz + a * camera.rz + b * camera.uz];
      const t = -camera.y / dy;
      if (!(t > 0)) continue;
      const [px, pz] = [camera.x + dx * t, camera.z + dz * t];
      const r = Math.hypot(px, pz);
      if (r < 850 * g || r > 2200 * g) continue;
      const turn = Math.atan2(pz, px) - Math.log(r / (400 * g)) / Math.tan(Math.PI / 10);
      const from = Math.abs(turn - Math.PI * Math.round(turn / Math.PI));
      if (from <= 0.2) on += 1;
      else if (from >= Math.PI / 2 - 0.2) off += 1;
    }
  }
  assert.ok(on >= 3 * off && on > 1200, `lit cells on the arms against between them: ${on} to ${off}`);
}

/* ---- 3. the far end: the cosmos's oval */
for (const [kind, world] of Object.entries(GALAXIES)) {
  const { cells, state } = grainsAt(world, 1, VALUES, sun(kind));
  const { endCells, endFlat, endTilt } = world.portrait;
  near(state.outer.p, 1, 1e-6, `${kind}: at the far end`);
  const mid = place(state.camera, 0, 0, 0);
  assert.ok(Math.hypot(mid.x - MIDDLE[0], mid.y - MIDDLE[1]) <= 1, `${kind}: its middle at the screen's`);
  // How far out it is lit, along the oval's long way and across it.
  let [along, across] = [0, 0];
  let [xx, xy, yy] = [0, 0, 0];
  for (const [x, y] of cells) {
    const [dx, dy] = [x + 0.5 - mid.x, y + 0.5 - mid.y];
    along = Math.max(along, Math.abs(dx * Math.cos(endTilt) + dy * Math.sin(endTilt)));
    across = Math.max(across, Math.abs(dy * Math.cos(endTilt) - dx * Math.sin(endTilt)));
    [xx, xy, yy] = [xx + dx * dx, xy + dx * dy, yy + dy * dy];
  }
  near(along, endCells, 2, `${kind}: as long as the cosmos's oval`);
  assert.ok(cells.length >= endCells, `${kind}: drawn (${cells.length} cells)`);
  if (kind === 'dwarf') {
    // A dwarf is two lumps: no long way of its own.
    assert.ok(across <= endCells, `${kind}: no taller than it is long`);
  } else {
    near(across, endCells * endFlat, 2, `${kind}: as flat as the cosmos's oval`);
    const lean = Math.atan2(2 * xy, xx - yy) / 2 - endTilt;
    near(((lean - Math.PI * Math.round(lean / Math.PI)) * 180) / Math.PI, 0, 8, `${kind}: tilted as the cosmos's oval is, in degrees`);
  }
  // The sun followed, with the grains away.
  const bare = kit.stateAt(without(world), W, H, VALUES, sun(kind), 1);
  const at = place(bare.state.camera, bare.state.outer.sun.x, bare.state.outer.sun.y, bare.state.outer.sun.z);
  const lit = kit.picture(bare.state, VALUES, W, H, bare.e)[Math.round(at.y - 0.5) * W + Math.round(at.x - 0.5)];
  const bright = Math.max(lit & 255, (lit >>> 8) & 255, (lit >>> 16) & 255);
  assert.ok(bright >= 100, `${kind}: the sun followed is drawn (${bright})`);
}

/* ---- 4. how many, how near, how bright */
for (const [kind, world] of Object.entries(GALAXIES)) {
  for (const p of [0.55, 0.7, 0.85, 0.95, 1]) {
    const { cells, state } = grainsAt(world, p, VALUES, sun(kind));
    // The oval by itself: the hull of where every grain is on the screen, roughly (how far any is each way from the middle).
    const { camera } = state;
    const { x, y, z, n } = world.portrait.grains;
    const away = Math.hypot(camera.x, camera.y, camera.z);
    const long = (world.portrait.radius * camera.focal) / away;
    let up = 0;
    for (let i = 0; i < n; i += 1) {
      const at = place(camera, x[i], y[i], z[i]);
      up += (at.y - H / 2) ** 2 + (at.x - W / 2) ** 2;
    }
    assert.ok(up > 0);
    assert.ok(cells.length <= 0.6 * Math.PI * long * long + 1, `${kind}: at p ${p} no more than 0.6 of a grain to a cell of the oval at its roundest (${cells.length} cells)`);
    const count = PO.grainCount(world.portrait, camera, 1);
    assert.ok(cells.length <= count && count <= n, `${kind}: at p ${p} no more cells lit (${cells.length}) than grains asked for (${count})`);
    const high = Math.abs(camera.y) / away;
    const flat = Math.sqrt(high * high + (1 - high * high) * PO.thickOf(world.portrait) ** 2);
    assert.ok(count <= 0.6 * Math.PI * long * long * flat + 1, `${kind}: at p ${p} the count is inside the thinning rule (${count})`);
  }
}
{
  const { state } = kit.stateAt(GALAXIES.spiral, W, H, VALUES, 40, 0.45);
  const { camera } = state;
  const at = state.outer.sun;
  const gone = [0.1, 0.39, 0.41, 0.9, 1.5];
  const some = { n: 1, x: new Float32Array(1), y: new Float32Array(1), z: new Float32Array(1), heat: new Uint8Array(1), rank: new Uint8Array(1), light: new Uint8Array(1) };
  const inks = new Uint32Array(256).fill(0xffffffff);
  const { newFarCells } = kit.stages;
  const draw = (grains, wave, light = 1) => {
    const pixels = new Uint32Array(W * H);
    const drawn = PO.drawGrains({ ...GALAXIES.spiral.portrait, grains }, camera, W, H, pixels, newFarCells(100), grains.n, wave, at, light, 0xff000000, inks);
    return { drawn, pixels };
  };
  for (const part of gone) {
    [some.x[0], some.y[0], some.z[0]] = [camera.x + (at.x - camera.x) * part, camera.y + (at.y - camera.y) * part, camera.z + (at.z - camera.z) * part];
    assert.equal(draw(some, 1).drawn, part > 0.4 ? 1 : 0, `a grain ${part} of the way to the sun is ${part > 0.4 ? 'drawn' : 'not'}`);
  }
  // The wave: from the heart out; each comes in over 0.15.
  const light = (pixels) => pixels.reduce((t, v) => Math.max(t, v & 255), 0);
  some.rank[0] = 128;
  assert.equal(draw(some, 0.42).drawn, 0, 'a grain half-way out is not there before the wave is');
  assert.ok(light(draw(some, 0.47).pixels) > 0 && light(draw(some, 0.47).pixels) < light(draw(some, 1).pixels), 'it comes in with it');
  assert.equal(draw(some, 0).drawn, 0, 'none with no wave');
  // Its ink: by its light, and by the galaxy's age.
  const shades = [0, 1, 2].map((n) => {
    some.light[0] = n;
    return light(draw(some, 1).pixels);
  });
  assert.deepEqual(shades.map((v) => Math.round((v / 255) * 100) / 100), [0.28, 0.5, 0.85], "a grain's three lights");
  near(light(draw(some, 1, 0.5).pixels), shades[2] / 2, 1.5, 'half as bright at half the light');
}
{
  const lit = grainsAt(GALAXIES.spiral, 0.6).cells.length;
  const half = grainsAt(GALAXIES.spiral, 0.6, kit.VALUES({ systems: 170 })).cells.length;
  near(half / lit, PO.litShare(170, GALAXIES.spiral.systems.length), 0.08, "a galaxy's grains go by how many of its suns are lit");
  assert.equal(grainsAt(GALAXIES.spiral, 0.6, kit.VALUES({ systems: 20 })).cells.length, 0, 'none in a galaxy whose suns are not lit');
  const sum = (world) => {
    const { cells, picture, bare } = grainsAt(world, 0.6);
    return cells.reduce((t, [x, y]) => t + ((picture[y * W + x] >>> 8) & 255) - ((bare[y * W + x] >>> 8) & 255), 0);
  };
  const part = sum({ ...GALAXIES.spiral, age: 1 }) / sum(GALAXIES.spiral);
  assert.ok(part < 0.7, `a spent galaxy's grains are fainter (${part.toFixed(2)} of a young one's)`);
}
{
  // The band goes as the grains come; the far galaxies stay.
  const band = (p) => {
    const count = [100, 0].map((galaxy) => {
      const values = kit.VALUES({ galaxy, stars: 0 });
      const { state, e } = kit.stateAt(without(GALAXIES.spiral), W, H, values, 40, p);
      return kit.picture(state, values, W, H, e).reduce((t, v) => t + (v !== 0 ? 1 : 0), 0);
    });
    return count[0] - count[1];
  };
  const [inside, going, outside] = [band(0.1), band(0.4), band(0.6)];
  assert.ok(inside > 3000, `the band, from inside (${inside} cells)`);
  assert.ok(going < inside * 0.75 && going > outside, `fainter as the grains come (${going})`);
  assert.ok(outside < inside * 0.05, `gone from outside (${outside})`);
}

/* ---- 5. no jump */
{
  const { state, e } = kit.stateAt(GALAXIES.spiral, W, H, VALUES, 40, 0);
  const look = () => {
    const { camera } = state;
    return { at: [camera.x, camera.y, camera.z], roll: Math.atan2(camera.ry, camera.uy), pitch: Math.asin(camera.fy), p: state.outer.p };
  };
  let was = null;
  const still = (what, most) => {
    const now = look();
    if (was !== null) {
      const moved = Math.hypot(now.at[0] - was.at[0], now.at[1] - was.at[1], now.at[2] - was.at[2]) / Math.hypot(...was.at);
      assert.ok(moved < 0.2, `${what}: the view jumps ${moved.toFixed(2)} of its distance at p ${now.p.toFixed(3)}`);
      assert.ok(Math.abs(now.roll - was.roll) < most, `${what}: the roll jumps ${(now.roll - was.roll).toFixed(3)} at p ${now.p.toFixed(3)}`);
      assert.ok(Math.abs(now.pitch - was.pitch) < most, `${what}: the pitch jumps ${(now.pitch - was.pitch).toFixed(3)} at p ${now.p.toFixed(3)}`);
      assert.ok(Math.abs(now.p - was.p) < most, `${what}: how far out jumps ${(now.p - was.p).toFixed(3)} to ${now.p.toFixed(3)}`);
    }
    was = now;
    return now;
  };
  // The wheel rolled out in 200 even steps.
  for (let n = 0; n <= 200; n += 1) {
    kit.rollTo(state, VALUES, n / 200, e);
    still('rolling out', 0.05);
  }
  near(was.roll, 0.6, 0.03, 'rolled as far as the oval is tilted');
  // Out there, off to another sun: a flight, eased.
  ST.goTo(state, 90, VALUES);
  for (let n = 0; n < 300; n += 1) {
    ST.starfieldplusEngine.step(state, VALUES, e);
    still('flying to another sun', 0.08);
  }
  assert.equal(was.p, 0, 'it ends in the new sun\'s system view');
  assert.equal(was.roll, 0, 'level');
  // And back to the drift from outside.
  for (let n = 0; n <= 200; n += 1) kit.rollTo(state, VALUES, n / 200, e);
  was = null;
  still('back to the drift', 0.08);
  near(was.p, 1, 1e-6, 'outside again');
  ST.leaveVisit(state);
  for (let n = 0; n < 200; n += 1) {
    ST.starfieldplusEngine.step(state, VALUES, e);
    still('back to the drift', 0.08);
  }
  assert.equal(was.p, 0, 'the drift is inside');
  assert.equal(was.roll, 0, 'and level');
}

/* ---- 6. motion off */
{
  const still = { ...kit.env(W, H), still: true };
  const { state, e } = kit.stateAt(GALAXIES.spiral, W, H, VALUES, 40, 0.7);
  const moving = kit.picture(state, VALUES, W, H, e).reduce((t, v) => t + (v !== 0 ? 1 : 0), 0);
  const [a, b] = [kit.picture(state, VALUES, W, H, still), kit.picture(state, VALUES, W, H, still)];
  assert.ok(Buffer.compare(Buffer.from(a.buffer), Buffer.from(b.buffer)) === 0, 'a still picture is the same drawn again');
  near(a.reduce((t, v) => t + (v !== 0 ? 1 : 0), 0) / moving, 1, 0.1, 'and whole');
}

/* ---- 7. its heart (V5's floor, set here) */
for (const kind of ['spiral', 'giant']) {
  const world = GALAXIES[kind];
  const { state, e } = kit.stateAt(world, W, H, VALUES, sun(kind), 0.7);
  const pixels = kit.picture(state, VALUES, W, H, e);
  const { camera } = state;
  near(state.heartKnot, Math.max(3, (0.12 * world.portrait.radius * camera.focal) / Math.hypot(camera.x, camera.y, camera.z)), 1e-6, `${kind}: its glow, at least 0.12 of the galaxy's radius`);
  const light = (x, y) => (pixels[y * W + x] & 255) + ((pixels[y * W + x] >>> 8) & 255) + ((pixels[y * W + x] >>> 16) & 255);
  let best = { sum: -1 };
  for (let y = 2; y < H - 2; y += 1) for (let x = 2; x < W - 2; x += 1) {
    let sum = 0;
    for (let dy = -2; dy <= 2; dy += 1) for (let dx = -2; dx <= 2; dx += 1) sum += light(x + dx, y + dy);
    if (sum > best.sum) best = { sum, x, y };
  }
  const mid = place(camera, 0, 0, 0);
  assert.ok(Math.hypot(best.x + 0.5 - mid.x, best.y + 0.5 - mid.y) <= 3, `${kind}: the brightest patch is its heart (${best.x}, ${best.y})`);
  assert.ok([-1, 0, 1].some((dy) => [-1, 0, 1].some((dx) => light(Math.floor(mid.x) + dx, Math.floor(mid.y) + dy) === 0)), `${kind}: one dark cell in it`);
  // It comes up with the wave: from nothing, never by a jump.
  let was = 0;
  for (let n = 0; n <= 400; n += 1) {
    kit.rollTo(state, VALUES, n / 400, e);
    kit.picture(state, VALUES, W, H, e);
    if (n / 400 <= 0.2) assert.equal(state.heartKnot, 0, `${kind}: no knot inside`);
    else assert.ok(state.heartKnot >= 3 && Math.abs(state.heartKnot - Math.max(was, 3)) < 2, `${kind}: its glow jumps from ${was.toFixed(1)} to ${state.heartKnot.toFixed(1)} cells at p ${n / 400}`);
    was = state.heartKnot;
  }
}

/* ---- 8. CYCLICAL OMEGA's galaxies */
{
  const O = kit.of('cyclical', 'dive.ts');
  const G = kit.of('cyclical', 'galaxies.ts');
  const { STRUCTURE_OF, PORTRAIT_END } = kit.of('cyclical', 'structure.ts');
  const { GRAIN_COUNT } = kit.of('cyclical', 'grains.ts');
  const C = kit.of('cyclical', 'cycle.ts');
  const S = kit.of('cyclical', 'sim.ts');
  const real = C.CYCLE_EPOCH + 24.3 * 60 * 60_000;
  S.CYCLICAL_CLOCK.now = () => real;
  const e = kit.env(W, H);
  const home = O.galaxyOf(G.HOME_SEED, e);
  assert.equal(home.portrait?.grains.n, GRAIN_COUNT.spiral, 'home has a portrait, a spiral');
  assert.equal(ST.newStars(W, H).portrait, null, "STARFIELDPLUS's own sky has none");
  const omega = O.omegaEngine.init(e, VALUES);
  const { cosmos } = omega;
  const { matter } = cosmos.cycle;
  for (const kind of ['dwarf', 'spiral', 'giant']) {
    let dot = -1;
    let seed = 0;
    for (let i = 0; i < matter.n && dot < 0; i += 1) {
      seed = G.galaxySeed(cosmos.u, cosmos.n, matter, i);
      if (seed !== G.HOME_SEED && G.specOfDot(cosmos.cycle, matter, i, seed).kind === kind) dot = i;
    }
    assert.ok(dot >= 0, `a dot that is a ${kind}`);
    O.dive(omega, dot, VALUES, e);
    const { galaxy } = omega;
    assert.equal(galaxy.portrait, STRUCTURE_OF.get(galaxy).portrait, `a ${kind}'s dot: the galaxy's own portrait`);
    assert.equal(galaxy.portrait.grains.n, GRAIN_COUNT[kind], `a ${kind}'s dot: a ${kind}'s grains`);
    assert.equal(galaxy.portrait.endCells, PORTRAIT_END[kind].cells, `a ${kind}'s dot: as big as the cosmos draws one`);
    for (let n = 0; n < 4; n += 1) O.omegaEngine.step(omega, VALUES, e);
    near(galaxy.outer.p, 1, 1e-6, `a ${kind}'s dot: at the far end when it lands`);
  }
}

console.log('check-starfieldplus-portrait: OK (a spiral, a giant and a dwarf, seen from outside)');
