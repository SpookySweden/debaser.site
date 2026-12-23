/*
 * R12 PORTRAIT (OMEGA-STRUCTURE GALAXY-VIEW.md V4): a galaxy seen from outside, in app/lib/backdrops/starfieldplus.
 *
 *   1. `p`: 0 at the system view, 1 at the far end, in even wheel steps; the wave, the aim, the pitch and the roll by the
 *      design's table. (From within it is its own body now: Temp/check-starfieldplus-body.cjs.)
 *   2. at p 0.7 a spiral's lit cells lie on its arms, 3 to 1, and its middle is at the screen's.
 *   3. at p 1 the grains fill the oval the cosmos draws for it: as long, as flat, tilted as far; the followed sun is drawn.
 *   4. never more grains than the thinning rule, none near the camera, none swallowed, fainter with age; the band goes as they come.
 *   5. it never jumps: rolling out and back, flying to another sun from outside, going back to the drift.
 *   6. motion off: whole and still.
 *   7. its heart: a white-hot knot with a dark cell in it, the brightest thing there, that comes up with the wave, five cells across and gold past that.
 *   8. CYCLICAL OMEGA's galaxies have theirs: home's, and each dot's by its own kind, at the far end from the moment it lands.
 *   9. its grains thin out to nothing over the last 0.3 of the way, a dwarf's raggedly; those between a spiral's arms lie evenly;
 *  10. the dotted bracket round the sun followed goes as the grains come;
 *  11. at the far end it is the brightest thing on the screen;
 *  12. one with no sun lit yet shows its gas: dim, where its stars will be, with no bright heart and a few embers.
 *
 * With no portrait everything is as before: the pinned pictures in Temp/check-starfieldplus.cjs hold that.
 * Planted bugs: node Temp/omega-crowd/mutate-portrait.cjs. Run: npm run checks -- --only check-starfieldplus-portrait
 */
process.env.NEXT_PUBLIC_OMEGA_HOME = 'on'; // HOME is switched off on the site (home-switch.ts): held here as it is with the switch on
const assert = require('node:assert');
setTimeout(() => process.exit(3), 4 * 60_000).unref();
const kit = require('./omega-crowd/portrait-kit.cjs');
const { PO, ST } = kit;
const L_DWARF = kit.L.RADIUS.dwarf;

const W = 640;
const H = 360;
const MIDDLE = [W / 2, H / 2];
const near = (a, b, by, what) => assert.ok(Math.abs(a - b) <= by, `${what}: ${a.toFixed(3)}, wanted ${b.toFixed(3)} to within ${by}`);
const VALUES = kit.VALUES();
// It comes in NATURAL, and the kit draws it so. (From bec9d547 to 2026-12-22 the kit named no layer and drew WHITE, a look nobody sees: three claims here went red on it.)
{
  const { SEEING } = kit.of('seeing', 'layers.ts');
  const render = ST.starfieldplusEngine.render;
  const drawn = [];
  ST.starfieldplusEngine.render = (...a) => { drawn.push(SEEING.layer); return render(...a); };
  for (const values of [VALUES, kit.VALUES({ colours: 'mix' })]) {
    const { state, e } = kit.stateAt(kit.galaxy('dwarf', 77).world, 64, 36, values, 12, 1);
    kit.picture(state, values, 64, 36, e);
  }
  ST.starfieldplusEngine.render = render;
  assert.deepEqual([...drawn, SEEING.layer], ['natural', 'off', 'off'], 'the pictures are drawn in the look they name, and none is left on');
}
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
/* ---- 2. a spiral's arms, at p 0.7 */
{
  const { cells, state, picture } = grainsAt(GALAXIES.spiral, 0.7);
  const camera = ST.galaxyCameraOf(state); // (G1 (SCALE-STRETCH 17.2 rule 2: the camera changes rulers, nothing on the screen moves): the galaxy's layers are drawn from the galaxy camera; the gear off, the same as the state's own camera)
  const mid = place(camera, 0, 0, 0);
  assert.ok(Math.hypot(mid.x - MIDDLE[0], mid.y - MIDDLE[1]) <= 3, `its middle at the screen's (${mid.x.toFixed(1)}, ${mid.y.toFixed(1)})`);
  assert.ok(cells.length > 2000, `a galaxy of suns (${cells.length} cells)`);
  // Each lit cell, brought back down to the disc: on an arm's line (within 0.2 of a radian), or as near the middle between two.
  // (The arms are `layout.ts`'s own, each with its own winding.)
  const arms = kit.L.armsOf('spiral', 4711);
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
      const turn = Math.atan2(pz, px);
      const lines = Array.from({ length: arms.arms }, (_, k) => {
        const past = (turn - kit.L.armAngle(arms, k, r, g)) / (Math.PI * 2);
        return (past - Math.floor(past)) * Math.PI * 2;
      }).sort((one, two) => one - two);
      // How far past the last arm's line, and how far before the next one's.
      const [after, before] = [lines[0], Math.PI * 2 - lines[lines.length - 1]];
      if (Math.min(after, before) <= 0.2) on += 1;
      else if (Math.abs(after - before) <= 0.4 && after + before > 1.2) off += 1;
    }
  }
  assert.ok(on >= 3 * off && on > 1200, `lit cells on the arms against between them: ${on} to ${off}`);
}

/* ---- 3. the far end: the cosmos's oval */
for (const [kind, world] of Object.entries(GALAXIES)) {
  const { cells, state } = grainsAt(world, 1, VALUES, sun(kind));
  const { endCells, endFlat, endTilt } = world.portrait;
  near(state.outer.p, 1, 1e-6, `${kind}: at the far end`);
  const mid = place(ST.galaxyCameraOf(state), 0, 0, 0);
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
  // Its grains thin out to nothing on the way (9), as the cosmos's own light does: its suns go all the way.
  // (A spiral's few by themselves far past its edge are no part of its oval.)
  for (const s of world.systems) {
    if (kind === 'spiral' && Math.hypot(s.x, s.z) > world.portrait.radius) continue;
    const at = place(ST.galaxyCameraOf(state), s.x, s.y, s.z);
    const [dx, dy] = [at.x - mid.x, at.y - mid.y];
    along = Math.max(along, Math.abs(dx * Math.cos(endTilt) + dy * Math.sin(endTilt)));
    across = Math.max(across, Math.abs(dy * Math.cos(endTilt) - dx * Math.sin(endTilt)));
  }
  near(along, endCells, 2, `${kind}: as long as the cosmos's oval`);
  // (A dwarf's suns alone nearly fill its oval there.)
  assert.ok(cells.length >= (kind === 'dwarf' ? 3 : endCells), `${kind}: drawn (${cells.length} cells)`);
  if (kind === 'dwarf') {
    // A dwarf is two lumps: no long way of its own.
    assert.ok(across <= Math.max(along, endCells), `${kind}: no taller than it is long (${across.toFixed(1)} of ${endCells.toFixed(1)}, ${along.toFixed(1)} long)`);
  } else {
    near(across, endCells * endFlat, 2, `${kind}: as flat as the cosmos's oval`);
    const lean = Math.atan2(2 * xy, xx - yy) / 2 - endTilt;
    if (endFlat < 1) near(((lean - Math.PI * Math.round(lean / Math.PI)) * 180) / Math.PI, 0, 8, `${kind}: tilted as the cosmos's oval is, in degrees`);
  }
  // The sun followed, with the grains away.
  const bare = kit.stateAt(without(world), W, H, VALUES, sun(kind), 1);
  const at = place(ST.galaxyCameraOf(bare.state), bare.state.outer.sun.x, bare.state.outer.sun.y, bare.state.outer.sun.z);
  const lit = kit.picture(bare.state, VALUES, W, H, bare.e)[Math.round(at.y - 0.5) * W + Math.round(at.x - 0.5)];
  const bright = Math.max(lit & 255, (lit >>> 8) & 255, (lit >>> 16) & 255);
  assert.ok(bright >= 100, `${kind}: the sun followed is drawn (${bright})`);
}

/* ---- 4. how many, how near, how bright */
for (const [kind, world] of Object.entries(GALAXIES)) {
  for (const p of [0.55, 0.7, 0.85, 0.95, 1]) {
    const { cells, state } = grainsAt(world, p, VALUES, sun(kind));
    // The oval by itself: the hull of where every grain is on the screen, roughly (how far any is each way from the middle).
    const camera = ST.galaxyCameraOf(state); // (G1 (SCALE-STRETCH 17.2 rule 2: the camera changes rulers, nothing on the screen moves): the galaxy's layers are drawn from the galaxy camera; the gear off, the same as the state's own camera)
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
  const camera = ST.galaxyCameraOf(state); // (G1 (SCALE-STRETCH 17.2 rule 2: the camera changes rulers, nothing on the screen moves): the galaxy's layers are drawn from the galaxy camera; the gear off, the same as the state's own camera)
  const at = state.outer.sun;
  const gone = [0.1, 0.39, 0.41, 0.9, 1.5];
  const some = { n: 1, x: new Float32Array(1), y: new Float32Array(1), z: new Float32Array(1), heat: new Uint8Array(1), rank: new Uint8Array(1), light: new Uint8Array(1) };
  const inks = new Uint32Array(256).fill(0xffffffff);
  const { newFarCells } = kit.stages;
  const draw = (grains, wave, light = 1, small = 0) => {
    const pixels = new Uint32Array(W * H);
    const drawn = PO.drawGrains({ ...GALAXIES.spiral.portrait, grains }, camera, W, H, pixels, newFarCells(100), grains.n, wave, at, light, small, 0xff000000, 0xffffffff, inks);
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
  assert.equal(grainsAt({ ...GALAXIES.spiral, age: 1 }, 0.6, kit.VALUES({ systems: 20 })).cells.length, 0, 'none in a galaxy whose suns are all gone');
  const sum = (world) => {
    const { cells, picture, bare } = grainsAt(world, 0.6);
    return cells.reduce((t, [x, y]) => t + ((picture[y * W + x] >>> 8) & 255) - ((bare[y * W + x] >>> 8) & 255), 0);
  };
  const part = sum({ ...GALAXIES.spiral, age: 1 }) / sum(GALAXIES.spiral);
  assert.ok(part < 0.7, `a spent galaxy's grains are fainter (${part.toFixed(2)} of a young one's)`);
}
{
  // No painted band in a galaxy with a body of its own (OMEGA GRAND part 2); the far galaxies stay.
  // (The cells it changes: its nebulae can light much of the sky inside it, and a far galaxy over them is a change all the same.)
  const band = (p) => {
    const [one, two] = [100, 0].map((galaxy) => {
      const values = kit.VALUES({ galaxy, stars: 0 });
      const { state, e } = kit.stateAt(without(GALAXIES.spiral), W, H, values, 40, p);
      return kit.picture(state, values, W, H, e);
    });
    return one.reduce((t, v, i) => t + (v !== two[i] ? 1 : 0), 0);
  };
  // (Without the suns' glow, which lies over the same sky: bloom.ts.)
  const { BLOOM } = kit.of('starfieldplus', 'bloom.ts');
  BLOOM.on = false;
  // (0.48, not 0.5, 2026-12-22: the last far galaxy leaves this picture between 0.50 and 0.51, 3 cells of it at 0.50 on main, and the true width puts the same p a hair farther out;
  // at 0.48 there were 51 on main.)
  const [inside, going, outside] = [band(0.1), band(0.4), band(0.48)];
  assert.ok([inside, going, outside].every((cells) => cells > 0 && cells < 400), `no band, and the far galaxies (${inside}, ${going}, ${outside} cells)`);
  BLOOM.on = true;
}

/* ---- 5. no jump */
{
  const { state, e } = kit.stateAt(GALAXIES.spiral, W, H, VALUES, 40, 0);
  const look = () => {
    const camera = ST.galaxyCameraOf(state); // (G1 (SCALE-STRETCH 17.2 rule 2: the camera changes rulers, nothing on the screen moves): the galaxy's layers are drawn from the galaxy camera; the gear off, the same as the state's own camera)
    return { at: [camera.x, camera.y, camera.z], roll: Math.atan2(camera.ry, camera.uy), pitch: Math.asin(camera.fy), p: state.outer.p };
  };
  let was = null;
  const still = (what, most) => {
    const now = look();
    if (was !== null) {
      const moved = Math.hypot(now.at[0] - was.at[0], now.at[1] - was.at[1], now.at[2] - was.at[2]) / Math.hypot(...was.at);
      assert.ok(moved < 0.25, `${what}: the view jumps ${moved.toFixed(2)} of its distance at p ${now.p.toFixed(3)}`);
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
  for (let n = 0; n < 600; n += 1) {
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
  const camera = ST.galaxyCameraOf(state); // (G1 (SCALE-STRETCH 17.2 rule 2: the camera changes rulers, nothing on the screen moves): the galaxy's layers are drawn from the galaxy camera; the gear off, the same as the state's own camera)
  near(state.heartKnot, Math.max(3, (0.12 * world.portrait.radius * camera.focal) / Math.hypot(camera.x, camera.y, camera.z)), 1e-6, `${kind}: its glow, at least 0.12 of the galaxy's radius`);
  const lightOn = (px) => (x, y) => (px[y * W + x] & 255) + ((px[y * W + x] >>> 8) & 255) + ((px[y * W + x] >>> 16) & 255);
  const light = lightOn(pixels);
  const mid = place(camera, 0, 0, 0);
  // (In NATURAL, and in the free colours.)
  const free = kit.VALUES({ colours: 'mix' });
  const other = kit.stateAt(world, W, H, free, sun(kind), 0.7);
  for (const [look, of] of [['NATURAL', light], ['free colours', lightOn(kit.picture(other.state, free, W, H, other.e))]]) {
    let best = { sum: -1 };
    for (let y = 2; y < H - 2; y += 1) for (let x = 2; x < W - 2; x += 1) {
      let sum = 0;
      for (let dy = -2; dy <= 2; dy += 1) for (let dx = -2; dx <= 2; dx += 1) sum += of(x + dx, y + dy);
      if (sum > best.sum) best = { sum, x, y };
    }
    assert.ok(Math.hypot(best.x + 0.5 - mid.x, best.y + 0.5 - mid.y) <= 3, `${kind}, ${look}: the brightest patch is its heart (${best.x}, ${best.y})`);
  }
  assert.ok([-1, 0, 1].some((dy) => [-1, 0, 1].some((dx) => light(Math.floor(mid.x) + dx, Math.floor(mid.y) + dy) === 0)), `${kind}: one dark cell in it`);
  // It comes up with the wave: from nothing, never by a jump.
  let was = 0;
  for (let n = 0; n <= 400; n += 1) {
    kit.rollTo(state, VALUES, n / 400, e);
    kit.picture(state, VALUES, W, H, e);
    if (n === 80) continue; // (p is 0.2 there, give or take a rounding.)
    if (n < 80) assert.equal(state.heartKnot, 0, `${kind}: no knot inside`);
    else assert.ok(state.heartKnot >= 3 && Math.abs(state.heartKnot - Math.max(was, 3)) < 2, `${kind}: its glow jumps from ${was.toFixed(1)} to ${state.heartKnot.toFixed(1)} cells at p ${n / 400}`);
    was = state.heartKnot;
  }
}

{
  // The middle of it, by itself: white no wider than five cells, gold past that, one dark cell in it; out of the black disc by no jump.
  const { drawHeart } = kit.of('starfieldplus', 'heart.ts');
  const N = 65;
  const M = 32;
  const black = kit.E.pixel(0, 0, 0);
  const ch = (c) => [c & 255, (c >>> 8) & 255, (c >>> 16) & 255];
  const camera = { x: 0, y: 0, z: -100, rx: 1, ry: 0, rz: 0, ux: 0, uy: 1, uz: 0, fx: 0, fy: 0, fz: 1, focal: 300 };
  const heart = (r, risen, knot = 25) => {
    const px = new Uint32Array(N * N);
    drawHeart(px, N, N, { cx: M + 0.5, cy: M + 0.5, r, camera, clock: 1, colour: kit.palette.tangerine, white: kit.palette.white, black, light: 0, knot, risen });
    return px;
  };
  // How white a cell is: its blue, which the gold has little of.
  const blue = (px, dx, dy) => ch(px[(M + dy) * N + M + dx])[2];
  for (const [r, knot] of [[0.3, 25], [0.3, 12], [0.1, 60]]) {
    const px = heart(r, 1, knot);
    let wide = 0;
    for (let dy = -20; dy <= 20; dy += 1) for (let dx = -20; dx <= 20; dx += 1) if (blue(px, dx, dy) > 190) wide = Math.max(wide, Math.abs(dx), Math.abs(dy));
    assert.equal(wide, 2, `a knot of ${knot}: its white is five cells across (${2 * wide + 1})`);
    assert.equal(px[M * N + M], black, `a knot of ${knot}: one dark cell in it`);
    let gold = 0;
    for (let dx = 3; dx <= 12; dx += 1) if (px[M * N + M + dx] !== 0) gold += 1;
    assert.ok(gold >= 4, `a knot of ${knot}: gold past its white (${gold} cells in ten)`);
  }
  for (const risen of [1, 0.6]) {
    let before = null;
    for (let r = 3; r > 0.15; r -= 0.02) {
      const px = heart(r, risen);
      let sum = 0;
      for (let dy = -5; dy <= 5; dy += 1) for (let dx = -5; dx <= 5; dx += 1) sum += ch(px[(M + dy) * N + M + dx]).reduce((t, v) => t + v, 0);
      assert.ok(before === null || Math.abs(sum - before) < 6000, `its middle jumps from ${before} to ${sum} as its disc shrinks past ${r.toFixed(2)}`);
      before = sum;
    }
  }
  assert.ok(blue(heart(0.3, 0.05), 1, 0) < 130 && blue(heart(0.3, 0.5), 1, 0) < blue(heart(0.3, 1), 1, 0) - 30, 'its white comes up from nothing');
  // In the sky: with the wave (its gold too; the galaxy's other suns, as gold, away).
  const { state, e } = kit.stateAt(without(GALAXIES.spiral), W, H, VALUES, 40, 0);
  // (Looking at its middle, from wherever that sun is laid.)
  const from = GALAXIES.spiral.systems[40];
  const round = (p) => {
    Object.assign(state.visit, { yaw: Math.atan2(-from.x, -from.z), pitch: 0 });
    kit.rollTo(state, VALUES, p, e);
    kit.rollTo(state, VALUES, p, e);
    const mid = place(ST.galaxyCameraOf(state), 0, 0, 0);
    assert.ok(mid.x > 20 && mid.x < W - 20 && mid.y > 20 && mid.y < H - 20, `its middle in view at ${p} (${mid.x.toFixed(0)}, ${mid.y.toFixed(0)})`);
    const px = kit.picture(state, VALUES, W, H, e);
    const at = place(ST.galaxyCameraOf(state), 0, 0, 0);
    let [sum, many] = [0, 0];
    for (let dy = -12; dy <= 12; dy += 1) for (let dx = -12; dx <= 12; dx += 1) {
      const c = ch(px[(Math.floor(at.y) + dy) * W + Math.floor(at.x) + dx]);
      if (c[0] > 90 && c[0] > c[2]) [sum, many] = [sum + c[2] / c[0], many + 1];
    }
    return sum / many;
  };
  // (Of this heart; the giant hole, GRAND, that is there until it comes is check-starfieldplus-grand's.)
  const { GRAND } = kit.of('starfieldplus', 'grand.ts');
  GRAND.on = false;
  // (Read either side of the wave's start, 0.2, and no farther: since LIVING SKY the near wisps and clouds drift in front of
  // the middle, so the reading moves by 0.02 to 0.04 over any camera step of 0.006, wave or none; 0.199 and 0.205 read that
  // drift, not the gold. A gold that comes at once still jumps here, at the first cell of the wave.)
  // (TRUE BODIES, 2026-12-22: first a few readings where it stands: the camera was put here from the system's own view, 40 notches away, and with the true width the suns' glow takes
  // four pictures to settle after that (0.611, then 0.693 and steady); settled, the wave's start moves it by 0.003.)
  for (let n = 0; n < 6; n += 1) round(0.1999);
  const [inside, just] = [round(0.1999), round(0.2001)];
  GRAND.on = true;
  assert.ok(Math.abs(just - inside) < 0.02, `its gold comes up with the wave (${inside.toFixed(3)}, then ${just.toFixed(3)})`);
}

/* ---- 8. CYCLICAL OMEGA's galaxies */
{
  const O = kit.of('cyclical', 'dive.ts');
  const G = kit.of('cyclical', 'galaxies.ts');
  const { STRUCTURE_OF, ovalOf } = kit.of('cyclical', 'structure.ts');
  const { traitsOf: traits, sizeStepOf } = kit.of('cyclical', 'sim.ts');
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
  // (Each dot is drawn its own size: a small one of each kind and a big one; of the few giants, any not the plain size.)
  for (const [kind, steps] of [['dwarf', [1]], ['dwarf', [7]], ['spiral', [1]], ['spiral', [7]], ['giant', [1, 2, 3, 5, 6, 7]]]) {
    let dot = -1;
    let seed = 0;
    for (let i = 0; i < matter.n && dot < 0; i += 1) {
      seed = G.galaxySeed(cosmos.u, cosmos.n, matter, i);
      if (seed !== G.HOME_SEED && G.specOfDot(cosmos.cycle, matter, i, seed).kind === kind && steps.includes(sizeStepOf(traits(cosmos.cycle)[i]))) dot = i;
    }
    assert.ok(dot >= 0, `a dot that is a ${kind}`);
    O.dive(omega, dot, VALUES, e);
    const { galaxy } = omega;
    assert.equal(galaxy.portrait, STRUCTURE_OF.get(galaxy).portrait, `a ${kind}'s dot: the galaxy's own portrait`);
    assert.equal(galaxy.portrait.grains.n, GRAIN_COUNT[kind], `a ${kind}'s dot: a ${kind}'s grains`);
    // The oval the cosmos draws: its own cells, painted alone at the deepest zoom, as long and as tall as the portrait says.
    const trait = traits(cosmos.cycle)[dot];
    const zoom = S.ZOOM.most;
    const painted = new Uint32Array(101 * 101);
    S.shapeAt(painted, 101, 101, 50.5, 50.5, S.smudgeRadius(zoom, trait), kit.E.pixel(255, 255, 255), trait, zoom, S.longOf(zoom));
    const { endCells, endFlat, endTilt } = galaxy.portrait;
    let [long, tall] = [0, 0];
    painted.forEach((v, i) => {
      if (v === 0) return;
      const [dx, dy] = [(i % 101) - 50, Math.floor(i / 101) - 50];
      long = Math.max(long, Math.abs(dx * Math.cos(endTilt) + dy * Math.sin(endTilt)));
      tall = Math.max(tall, Math.abs(dy * Math.cos(endTilt) - dx * Math.sin(endTilt)));
    });
    // (Its edge is dithered away, so it stops a little short.)
    assert.ok(long > 0.65 * endCells && long <= endCells, `a ${kind}'s dot: as long as the cosmos draws it (${long.toFixed(1)} of ${endCells.toFixed(1)})`);
    assert.ok(tall > 0.65 * endCells * endFlat && tall <= endCells * endFlat, `a ${kind}'s dot: as tall as the cosmos draws it, turned as far (${tall.toFixed(1)} of ${(endCells * endFlat).toFixed(1)})`);
    assert.equal(endCells, ovalOf(kind, sizeStepOf(trait)).cells, `a ${kind}'s dot: its own kind's, its own size`);
    for (let n = 0; n < 4; n += 1) O.omegaEngine.step(omega, VALUES, e);
    near(galaxy.outer.p, 1, 1e-6, `a ${kind}'s dot: at the far end when it lands`);
  }
}

/* ---- 9. where the grains are */
{
  const { makeGrains } = kit.of('cyclical', 'grains.ts');
  let [roughDwarf, roughGiant] = [0, 0];
  for (const seed of [5, 91, 815]) {
    // A giant: how many to a part of space, by the share of the way out.
    const gi = makeGrains('giant', seed, 2600, 10);
    const R = Math.max(...Array.from(gi.x, (x, i) => Math.hypot(x, gi.y[i] / 0.6, gi.z[i])));
    const part = (from, to) => Array.from(gi.x).filter((x, i) => {
      const q = Math.hypot(x, gi.y[i] / 0.6, gi.z[i]) / 2600;
      return q >= from && q < to;
    }).length / (to ** 3 - from ** 3);
    assert.ok(R <= 2600.5 && R > 2600 * 0.93, `a giant's grains go out to its radius (${R.toFixed(0)})`);
    const [inner, mid, outer] = [part(0.6, 0.7), part(0.8, 0.9), part(0.9, 1)];
    assert.ok(mid < inner * 0.5 && outer < inner * 0.12, `a giant's grains thin out over the last of the way (${inner.toFixed(0)}, ${mid.toFixed(0)}, ${outer.toFixed(0)} to a part)`);
    // How ragged: the edge each of so many ways (past nine grains in ten that way), and how much that varies. 12 ways: over the half round that faces along x.
    const rough = (points, many) => {
      const ways = Array.from({ length: many }, () => []);
      for (const [x, z] of points) {
        const way = many === 12 ? Math.atan2(z, x) / Math.PI + 0.5 : Math.atan2(z, x) / (2 * Math.PI) + 0.5;
        ways[Math.min(many - 1, Math.floor(way * many))].push(Math.hypot(x, z));
      }
      const edges = ways.map((w) => w.sort((a, b) => a - b)[Math.floor(w.length * 0.9)]);
      const mean = edges.reduce((t, v) => t + v, 0) / many;
      return Math.sqrt(edges.reduce((t, v) => t + (v - mean) ** 2, 0) / many) / mean;
    };
    // A dwarf's, from each of its two lumps, over the half of it that faces out (the other half runs into the other lump).
    const dw = makeGrains('dwarf', seed, 980, 0);
    const all = Array.from(dw.x, (x, i) => [x, dw.z[i]]);
    let [xx, xz, zz] = [0, 0, 0];
    for (const [x, z] of all) [xx, xz, zz] = [xx + x * x, xz + x * z, zz + z * z];
    const turn = Math.atan2(2 * xz, xx - zz) / 2;
    const [c, s] = [Math.cos(turn), Math.sin(turn)];
    const at = 340 * (980 / L_DWARF);
    const faces = [1, -1].map((side) => rough(all.map(([x, z]) => [(x * c + z * s) * side - at, z * c - x * s]).filter(([along]) => along > 0), 12));
    roughDwarf += (faces[0] + faces[1]) / 2;
    roughGiant += rough(Array.from(gi.x, (x, i) => [x, gi.z[i]]), 24);
    // Between a spiral's arms: as many at every turn from them.
    const sp = makeGrains('spiral', seed, 2200, 10);
    const turns = new Array(6).fill(0);
    let many = 0;
    for (let i = 0; i < sp.n; i += 1) {
      if ((i * 0.6180339887498949 + 0.31) % 1 < 0.85) continue;
      const r = Math.hypot(sp.x[i], sp.z[i]);
      const t = (Math.atan2(sp.z[i], sp.x[i]) - Math.log(r / 400) / Math.tan(Math.PI / 10)) / Math.PI;
      turns[Math.floor((t - Math.floor(t)) * 6)] += 1;
      many += 1;
    }
    assert.ok(turns.every((c) => Math.abs(c / many - 1 / 6) < 0.04), `the grains between a spiral's arms lie evenly round them (${turns.join(', ')})`);
  }
  // Without its waves a dwarf's is 0.05, with them 0.17; a giant's 0.09 (its streams).
  assert.ok(roughDwarf / 3 > 0.11 && roughDwarf > 2 * roughGiant, `a dwarf's edge is more ragged than a giant's (${(roughDwarf / 3).toFixed(3)} against ${(roughGiant / 3).toFixed(3)})`);
}

/* ---- 10. the dotted bracket round the sun followed goes as the grains come */
{
  // (2026-12-22: with no clouds, wisps, grains or far galaxies before it: at the true width the view stands a hair elsewhere, and there a bright cloud lay over all twelve dots.)
  const clear = { ...VALUES, stars: 0, galaxy: 0, glow: 0 };
  const bracketAt = (laid, p) => {
    const world = laid.portrait === undefined ? laid : { ...without(laid), portrait: { ...without(laid).portrait, clouds: [], field: undefined } };
    const { state, e } = kit.stateAt(world, W, H, clear, 40, p);
    const px = kit.picture(state, clear, W, H, e);
    const s = world.systems[40];
    const at = place(ST.galaxyCameraOf(state), s.x, s.y, s.z);
    // (Where the render puts it: the sun followed is G1 (SCALE-STRETCH 17.2 rule 2: the camera changes rulers, nothing on the screen moves)'s ruler, as it is in the frame's numbers, so by the camera the frame draws
    // from; the galaxy camera can put it 179.99999999999997 down against 180, a rounding tie a row away.)
    const drawn = place(state.camera, s.x, s.y, s.z);
    const [dx, dy] = [drawn.x, drawn.y];
    // Its ink is a grey.
    // (2026-12-22: the sun is held on the middle, a tie between two cells, and which it takes goes by the last digit of the ruler's numbers: of the cells the tie allows, the
    // bracket is at the one whose twelve dots are all one ink, and that ink is the answer; at none, it is not there.)
    const tie = (v) => [...new Set([Math.round(v - 0.5 - 1e-6), Math.round(v - 0.5 + 1e-6)])];
    let best = 0;
    for (const cy of tie(dy)) for (const cx of tie(dx)) {
      const inks = new Map();
      for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const [a, b] of [[4, 4], [2, 4], [4, 2]]) {
        const c = px[(cy + sy * b) * W + cx + sx * a];
        inks.set(c, (inks.get(c) ?? 0) + 1);
      }
      const [ink, most] = [...inks].sort((q, r) => r[1] - q[1])[0];
      if (process.env.DEBUG) console.log(p, cx, cy, [...inks].map(([c, n]) => `${n}x${c & 255},${(c >>> 8) & 255},${(c >>> 16) & 255}`).join(' '));
      if (most === 12) best = Math.max(best, Math.min(ink & 255, (ink >>> 8) & 255, (ink >>> 16) & 255));
    }
    return best;
  };
  for (const kind of ['spiral', 'giant', 'dwarf']) {
    const [inside, half, gone] = [bracketAt(GALAXIES[kind], 0.15), bracketAt(GALAXIES[kind], 0.375), bracketAt(GALAXIES[kind], 0.6)];
    assert.ok(inside > 90, `${kind}: the bracket, from inside (${inside})`);
    assert.ok(half > inside * 0.2 && half < inside * 0.8, `${kind}: fainter as the grains come (${half} of ${inside})`);
    assert.ok(gone < 30, `${kind}: gone by 0.6 of the way out (${gone})`);
    assert.ok(Math.abs(bracketAt({ ...GALAXIES[kind], portrait: undefined }, 0.6) - inside) < 60, `${kind}: with no portrait it stays`);
  }
}

/* ---- 11. the brightest thing at the far end */
{
  const lightOf = (p) => (p === 0 ? 0 : Math.max(0, lum(p) - lum(kit.ground)));
  const lum = (p) => (p & 255) * 0.3 + ((p >>> 8) & 255) * 0.59 + ((p >>> 16) & 255) * 0.11;
  const N = 9;
  // (In NATURAL, as OMEGA comes, and in the free colours it came in until 2026-12-22, by the same numbers.)
  for (const [kind, seed, age] of [['dwarf', 77, 0.4], ['dwarf', 5, 0.4], ['dwarf', 91, 0.9], ['spiral', 4711, 0.4], ['spiral', 12, 0.9], ['giant', 815, 0.4], ['giant', 3, 0.9]]) {
    for (const [tilt, look] of [[0.6, 'true'], [-0.9, 'true'], [0.6, 'mix'], [-0.9, 'mix']]) {
      const values = kit.VALUES({ colours: look });
      const world = { ...kit.galaxy(kind, seed, { tilt }).world, age };
      const { state, e } = kit.stateAt(world, W, H, values, sun(kind), 1);
      const px = kit.picture(state, values, W, H, e);
      // The brightest patch, N cells a side: the galaxy's, and the sky's.
      let [its, sky] = [0, 0];
      for (let y = 0; y + N <= H; y += 3) {
        for (let x = 0; x + N <= W; x += 3) {
          let sum = 0;
          for (let b = 0; b < N; b += 1) for (let a = 0; a < N; a += 1) sum += lightOf(px[(y + b) * W + x + a]);
          const away = Math.hypot(x + N / 2 - W / 2, y + N / 2 - H / 2);
          if (away < 26) its = Math.max(its, sum);
          else if (away > 36) sky = Math.max(sky, sum);
        }
      }
      assert.ok(its > 4.5 * sky, `${kind} ${seed} (age ${age}, ${look === 'true' ? 'NATURAL' : 'free colours'}): the brightest thing at its far end (${its.toFixed(0)} against ${sky.toFixed(0)})`);
    }
  }
  // In the sky too: more of it near white at the far end than on the way.
  const whiteAt = (p) => {
    const { state, e } = kit.stateAt(GALAXIES.dwarf, W, H, VALUES, 12, p);
    const px = kit.picture(state, VALUES, W, H, e);
    let [white, many] = [0, 0];
    for (let y = -40; y <= 40; y += 1) for (let x = -60; x <= 60; x += 1) {
      const c = px[(H / 2 + y) * W + W / 2 + x];
      if (c === 0) continue;
      many += 1;
      if (Math.min(c & 255, (c >>> 8) & 255, (c >>> 16) & 255) > 75) white += 1;
    }
    return white / many;
  };
  const [way, end] = [whiteAt(0.7), whiteAt(1)];
  assert.ok(end > way + 0.05, `a dwarf whitens on the way to its far end (${way.toFixed(3)} to ${end.toFixed(3)})`);
  // Its grains gather light on the way there.
  const { newFarCells } = kit.stages;
  const { portrait } = GALAXIES.dwarf;
  const { state } = kit.stateAt(GALAXIES.dwarf, W, H, VALUES, 12, 1);
  const inks = new Uint32Array(256).fill(kit.E.pixel(0, 0, 255));
  const at = state.outer.sun;
  const [plain, bright] = [0, 1].map((small) => {
    const px = new Uint32Array(W * H);
    PO.drawGrains(portrait, ST.galaxyCameraOf(state), W, H, px, newFarCells(12_000), PO.grainCount(portrait, ST.galaxyCameraOf(state), 1), 1, at, 1, small, kit.E.pixel(0, 0, 0), kit.palette.white, inks);
    return { sum: px.reduce((t, p) => t + ((p >>> 16) & 255), 0), whitest: px.reduce((t, p) => Math.max(t, p & 255), 0) };
  });
  assert.ok(bright.sum > plain.sum * 1.25, `its grains gain light on the way to the far end (${plain.sum.toFixed(0)} to ${bright.sum.toFixed(0)})`);
  assert.ok(plain.whitest === 0 && bright.whitest > 70, `and the brightest whiten (${bright.whitest})`);
}

/* ---- 12. no sun lit yet: its gas */
{
  const UNLIT = kit.VALUES({ systems: 20 });
  const lum = (p) => (p & 255) * 0.3 + ((p >>> 8) & 255) * 0.59 + ((p >>> 16) & 255) * 0.11;
  const N = 9;
  /** The brightest patch, N cells a side, in the middle and in the sky: how far its cells stand off the ground. */
  const patches = (px, ground, off) => {
    let [its, sky] = [0, 0];
    for (let y = 0; y + N <= H; y += 3) {
      for (let x = 0; x + N <= W; x += 3) {
        let sum = 0;
        for (let b = 0; b < N; b += 1) for (let a = 0; a < N; a += 1) sum += off(px[(y + b) * W + x + a] || ground, ground);
        const away = Math.hypot(x + N / 2 - W / 2, y + N / 2 - H / 2);
        if (away < 26) its = Math.max(its, sum);
        else if (away > 36) sky = Math.max(sky, sum);
      }
    }
    return [its, sky];
  };
  const brighter = (p, ground) => Math.max(0, lum(p) - lum(ground));
  const seen = (world, values, k, p, ground = kit.ground) => {
    const { state, e } = kit.stateAt(world, W, H, values, k, p, { ground });
    return kit.picture(state, values, W, H, e);
  };
  for (const [kind, seed] of [['dwarf', 77], ['dwarf', 5], ['spiral', 4711], ['spiral', 12], ['giant', 815], ['giant', 3]]) {
    const { world } = kit.galaxy(kind, seed, { tilt: 0.6 });
    const called = `${kind} ${seed}, no sun lit`;
    // (The sun followed is one of its twenty.)
    const px = seen(world, UNLIT, 7, 1);
    const [its, sky] = patches(px, kit.ground, brighter);
    const [lit] = patches(seen({ ...world, age: 0.4 }, VALUES, 7, 1), kit.ground, brighter);
    // (The brightest thing there, half again the brightest far galaxy: 1.5 since the arms were laid anew, 2026-12-11.)
    assert.ok(its > 1.5 * sky, `${called}: what there is to see at its far end (${its.toFixed(0)} against ${sky.toFixed(0)})`);
    const [itsFree, skyFree] = patches(seen(world, { ...UNLIT, colours: 'mix' }, 7, 1), kit.ground, brighter);
    assert.ok(itsFree > 1.5 * skyFree, `${called}, in the free colours: what there is to see at its far end (${itsFree.toFixed(0)} against ${skyFree.toFixed(0)})`);
    assert.ok(its < 0.75 * lit, `${called}: far dimmer than when its suns are lit (${its.toFixed(0)} against ${lit.toFixed(0)})`);
    // (A lit one is brighter in NATURAL than in the free colours, so the free ones are the harder.)
    const [litFree] = patches(seen({ ...world, age: 0.4 }, kit.VALUES({ colours: 'mix' }), 7, 1), kit.ground, brighter);
    assert.ok(itsFree < 0.75 * litFree, `${called}, in the free colours: far dimmer than when its suns are lit (${itsFree.toFixed(0)} against ${litFree.toFixed(0)})`);
    // Where its stars will be, and nowhere else.
    for (const p of [0.6, 1]) {
      const gas = grainsAt(world, p, UNLIT, 7);
      const stars = grainsAt(world, p, VALUES, 7);
      const same = gas.cells.filter(([x, y]) => stars.picture[y * W + x] !== 0).length;
      assert.ok(gas.cells.length > 40 && same > 0.9 * gas.cells.length && gas.cells.length > 0.8 * stars.cells.length, `${called}: its gas lies where its stars will be, at ${p} (${same} of ${gas.cells.length}; ${stars.cells.length} stars)`);
      // In two or three quiet tones of one ink, no white.
      const tones = new Set(gas.cells.map(([x, y]) => gas.picture[y * W + x]));
      const loud = gas.cells.filter(([x, y]) => lum(gas.picture[y * W + x]) > 125).length;
      assert.ok(loud < 0.03 * gas.cells.length + 2, `${called}: quiet, at ${p} (${loud} loud of ${gas.cells.length})`);
      assert.ok(tones.size > 1, `${called}: more than one tone (${tones.size})`);
      // No bright heart.
      assert.equal(gas.state.heartKnot, 0, `${called}: its heart has no glow of its own, at ${p}`);
      let most = 0;
      for (let dy = -3; dy <= 3; dy += 1) for (let dx = -3; dx <= 3; dx += 1) if (dx !== 0 || dy !== 0) most = Math.max(most, lum(gas.bare[(H / 2 + dy) * W + W / 2 + dx]));
      if (p === 1) assert.ok(most < 125, `${called}: no bright core (${most.toFixed(0)})`);
    }
    // Seen from inside its few suns are whole: they go down to embers only as the view rises out of it.
    const few = kit.VALUES({ systems: 20, galaxy: 0, stars: 0 });
    const [unlit, begun] = [undefined, 0].map((age) => { const at = kit.stateAt({ ...without(world), age }, W, H, few, 7, 0.1); return kit.picture(at.state, few, W, H, at.e); });
    assert.equal(unlit.reduce((t, v, i) => t + (v !== begun[i] ? 1 : 0), 0), 0, `${called}: from inside its suns are as bright as any galaxy's`);
    // A few embers.
    const quiet = kit.VALUES({ systems: 20, galaxy: 0, stars: 0 });
    const bare = kit.stateAt(without(world), W, H, quiet, 7, 1);
    const dark = kit.picture(bare.state, quiet, W, H, bare.e);
    let embers = 0;
    let faint = 0;
    for (let dy = -40; dy <= 40; dy += 1) for (let dx = -40; dx <= 40; dx += 1) {
      const l = lum(dark[(H / 2 + dy) * W + W / 2 + dx]);
      if (l > 45) embers += 1;
      if (l > 0) faint += 1;
    }
    // (None bright enough is allowed since the haze thins near a hole, BODY 2026-12-11 (giant 3: the brightest cell there 33, was 52): what must hold is that the middle is not empty, and that no more than nine are lit as embers.)
    assert.ok(embers <= 9 && faint >= 10, `${called}: a handful of embers at most (${embers}), the middle not empty (${faint} faint cells)`);
  }
  // On every theme's ground: it stands off it.
  const T = kit.of('theme.ts');
  const apart = (a, b) => Math.hypot((a & 255) - (b & 255), ((a >>> 8) & 255) - ((b >>> 8) & 255), ((a >>> 16) & 255) - ((b >>> 16) & 255));
  for (const theme of Object.keys(T.THEME_TUNES)) {
    for (const on of [true, false]) {
      const ground = T.themeGround(theme, on);
      const [its] = patches(seen(GALAXIES.dwarf, UNLIT, 7, 1, ground), ground || kit.E.pixel(0, 0, 0), apart);
      assert.ok(its > N * N * 25, `a dwarf's gas shows on ${theme}'s ground (${(its / N / N).toFixed(0)} a cell)`);
    }
  }
}

console.log('check-starfieldplus-portrait: OK (a spiral, a giant and a dwarf, seen from outside)');
