/*
 * THE HEART (CYCLICAL OMEGA's, R1207-02; Luke, 2026-12-07: "some black holes like galactic centre supermassive ones to feel
 * truly supermassive"): a galaxy's giant black hole (`Hole.giant`; app/lib/backdrops/starfieldplus/heart.ts, drawn by
 * sim.ts). Held: it is drawn from anywhere, whatever BLACK HOLES says; its disc never passes 0.3 of the height; what is in
 * front of it shows and what is behind does not; its sky is bent before it is drawn, so its rim is whole; its rings turn as
 * they should; the caller's light brightens its rim and nothing else; and a sky with no giant in it knows nothing of it
 * (STARFIELDPLUS itself is held by the older checks' pinned pictures).
 *   npx tsc app/lib/backdrops/starfieldplus/sim.ts app/lib/backdrops/starfieldplus/def.ts app/lib/backdrops/starfieldplus/universe.ts app/lib/backdrops/starfieldplus/powers.ts app/lib/backdrops/engine.ts app/lib/backdrops/knobs.ts --outDir Temp/starfieldplus-heart-out --rootDir app/lib --module commonjs --target es2020 --moduleResolution node --skipLibCheck --esModuleInterop
 * Since OMEGA GRAND (2026-12-11) a heart seen from inside its own galaxy is drawn by grand.ts, held by
 * check-starfieldplus-grand.cjs; this holds heart.ts's drawing, as a heart is still seen from any other sky: GRAND.on off.
 * Alone (`node Temp/check-starfieldplus-heart.cjs [out]`, the mutation proofs): `out` is a compiled copy's folder.
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const given = path.resolve(process.argv[2] ?? path.join(__dirname, 'starfieldplus-heart-out'));
const OUT = fs.existsSync(path.join(given, 'backdrops', 'starfieldplus', 'sim.js')) ? path.join(given, 'backdrops') : given;
const ST = require(path.join(OUT, 'starfieldplus/sim.js'));
const U = require(path.join(OUT, 'starfieldplus/universe.js'));
const P = require(path.join(OUT, 'starfieldplus/powers.js'));
const D = require(path.join(OUT, 'starfieldplus/def.js'));
const E = require(path.join(OUT, 'engine.js'));
const K = require(path.join(OUT, 'knobs.js'));
const SR = require(path.join(OUT, 'starfieldplus/stretch.js'));
const LENS = require(path.join(OUT, 'starfieldplus/lensing.js'));
const G = require(path.join(OUT, 'starfieldplus/galaxy.js'));
require(path.join(OUT, 'starfieldplus/grand.js')).GRAND.on = false;

let count = 0;
const bad = [];
const ok = (yes, what) => {
  count += 1;
  if (!yes) bad.push(what);
};

const [W, H] = [320, 180];
const FOCAL = Math.max(W, H) * 0.55;
const palette = Object.fromEntries(E.DYES.map((name, n) => [name, E.pixel((n * 97 + 20) % 256, (n * 57 + 140) % 256, (n * 151 + 60) % 256)]));
const BLACK = E.pixel(0, 0, 0);
const env = { w: W, h: H, pointer: null, solids: [], random: () => 0.5 };
const vals = (changes = {}) => K.parseValues(D.STARFIELD_PLUS_DEF, { ...D.STARFIELD_PLUS_OLD_DEFAULTS, dust: 0, moments: 0, music: 0, nebulae: 0, galaxy: 0, glow: 0, stars: 20, systems: 320, ...changes });
const engine = ST.starfieldplusEngine;
const bright = (p) => (p & 255) + ((p >>> 8) & 255) + ((p >>> 16) & 255);

/** A sky with these systems and holes, its camera at (0, 0, -away) looking along +z at the middle. */
const sky = (systems, holes, away, span = 1) => {
  const state = ST.newStars(W, H, { systems, holes, atlas: null, span });
  Object.assign(state.camera, { x: 0, y: 0, z: -away, yaw: 0, pitch: 0, focal: FOCAL });
  U.aimCamera(state.camera);
  if (state.camera.fz < 0.99) {
    state.camera.yaw = Math.PI;
    U.aimCamera(state.camera);
  }
  assert.ok(state.camera.fz > 0.99, 'the camera looks at the middle');
  return state;
};
const picture = (state, values = vals()) => {
  const pixels = new Uint32Array(W * H);
  state.glow = null;
  state.glowBase = null;
  engine.render(state, values, pixels, palette, env);
  return pixels;
};
const giant = (r, at = {}) => ({ x: 0, y: 0, z: 0, r, giant: true, ...at });
const plain = (r, at = {}) => ({ x: 0, y: 0, z: 0, r, ...at });
const differ = (a, b) => {
  const cells = [];
  for (let i = 0; i < a.length; i += 1) if (a[i] !== b[i]) cells.push(i);
  return cells;
};
/** How far a cell is from the middle of the picture. */
const from = (i) => Math.hypot((i % W) + 0.5 - W / 2, Math.floor(i / W) + 0.5 - H / 2);
const born = U.makeUniverse();
/** A system of THE universe's at a place, with no planets unless asked. */
const at = (n, x, y, z, planets = []) => ({ ...born[n], x, y, z, planets });
/** Its black disc, measured along the picture's middle row: cells of true black out from the middle. */
const discOf = (pixels) => {
  const row = Math.floor(H / 2) * W;
  let n = 0;
  while (n < W / 2 && [pixels[row + W / 2 + n], pixels[row + W / 2 - 1 - n]].some((p) => p === BLACK)) n += 1;
  return n;
};

/* ------------------------------------------------------------------ drawn from anywhere */
{
  for (const away of [5000, 20000]) {
    const none = picture(sky([], [], away));
    const heart = differ(none, picture(sky([], [giant(26)], away)));
    const other = differ(none, picture(sky([], [plain(26)], away)));
    ok(heart.length >= 9, `FROM AFAR: at ${away} a giant is drawn (${heart.length} cells)`);
    ok(other.length === 0, `FROM AFAR: a plain hole of the same size is not (${other.length} cells)`);
    ok(heart.every((i) => from(i) < 16), `FROM AFAR: all of it round its own place`);
  }
  const none = picture(sky([], [], 5000));
  const afar = picture(sky([], [giant(26)], 5000));
  const middle = afar[(H / 2) * W + W / 2];
  ok(bright(middle) > 300 || middle === BLACK, 'FROM AFAR: a bright cell, or a dark middle, is at its place');
  ok(Math.max(...differ(none, afar).map((i) => bright(afar[i]))) > 300, 'FROM AFAR: something of it is bright');
  // A wider galaxy's is no fainter.
  ok(differ(picture(sky([], [], 20000, 8)), picture(sky([], [giant(26)], 20000, 8))).length >= 9, 'FROM AFAR: in a galaxy eight times wider too');
  // Never off at an edge: it only ever grows as you near it.
  let last = 0;
  for (let away = 24000; away > 200; away *= 0.8) {
    const cells = differ(picture(sky([], [], away), vals({ holes: 0 })), picture(sky([], [giant(26)], away), vals({ holes: 0 }))).length;
    ok(cells >= 9 && cells > last * 0.72, `FROM AFAR: nearing it, at ${away.toFixed(0)} it has not gone (${cells} cells, ${last} before)`);
    last = cells;
  }
}

/* ------------------------------------------------------------------ its disc: how big, and never too big */
{
  for (const away of [1000, 500, 290, 180, 120, 60, 30]) {
    const want = Math.min((26 * FOCAL) / away, H * 0.3);
    const got = discOf(picture(sky([], [giant(26)], away), vals({ holes: 0 })));
    ok(Math.abs(got - want) <= 1.5, `DISC: at ${away} it is ${want.toFixed(1)} cells in radius (${got})`);
  }
  // SIZE swells the suns and planets, never a heart.
  ok(Math.abs(discOf(picture(sky([], [giant(26)], 290), vals({ holes: 0, size: 5 }))) - (26 * FOCAL) / 290) <= 1.5, 'DISC: SIZE does not swell it');
}

/* ------------------------------------------------------------------ in front, behind */
{
  const away = 290;
  // A sun's own cells, in front of the disc and behind it, either side of the middle.
  const spot = (z) => {
    const heart = picture(sky([], [giant(26)], away));
    const depth = z + away;
    const both = picture(sky([at(3, (6 * depth) / FOCAL, 0, z)], [giant(26)], away));
    return differ(heart, both).filter((i) => from(i) < (26 * FOCAL) / away - 1).length;
  };
  ok(spot(-90) > 0, `IN FRONT: a sun between you and it shows on its disc (${spot(-90)} cells)`);
  ok(spot(90) === 0, `BEHIND: a sun past it does not (${spot(90)} cells)`);

  // The orbits of a system in front cross its disc. (At ratio 1: with G1 (SCALE-STRETCH 17.1: a system drawn STARS 211 times smaller, 24 rolls more)'s gear on a system 140 off is truly STARS times as far,
  // its orbits too small to draw at all; the order is the claim.)
  const gear = SR.RATIOS.STARS;
  SR.gearStars(false);
  const wide = born.find((s) => s.planets.length >= 5);
  const front = { ...wide, x: 0, y: 0, z: -150 };
  const r = (26 * FOCAL) / away;
  const orbits = vals({ orbits: 100, planets: 7, moons: false });
  const blank = vals({ orbits: 0, planets: 7, moons: false });
  // The dots that lie on the empty sky of its disc, by the same system with no heart behind it.
  const bare = picture(sky([front], [], away), orbits);
  const dots = differ(bare, picture(sky([front], [], away), blank)).filter((i) => from(i) < r - 1);
  const over = picture(sky([front], [giant(26)], away), orbits);
  const kept = dots.filter((i) => over[i] === bare[i]).length;
  SR.RATIOS.STARS = gear;
  ok(dots.length > 10 && kept >= dots.length * 0.9, `IN FRONT: the orbits before it are drawn over its disc (${kept} of ${dots.length} dots)`);
}

/* ------------------------------------------------------------------ BLACK HOLES, and the sky it bends */
{
  const calls = { rim: 0, sky: 0 };
  const [rim, bendSky] = [LENS.bendRim, LENS.bendSky];
  LENS.bendRim = (...args) => {
    calls.rim += 1;
    return rim(...args);
  };
  LENS.bendSky = (...args) => {
    calls.sky += 1;
    return bendSky(...args);
  };
  const dotted = { stars: 600 };
  const tally = (holes, values, away = 290) => {
    [calls.rim, calls.sky] = [0, 0];
    const p = picture(sky([], holes, away), values);
    return { p, ...calls };
  };
  const none = picture(sky([], [], 290), vals({ ...dotted, holes: 0 }));
  const off = tally([giant(26)], vals({ ...dotted, holes: 0 }));
  const on = tally([giant(26)], vals({ ...dotted, holes: 50 }));
  const r = (26 * FOCAL) / 290;
  ok(off.rim === 0 && off.sky === 0, `BLACK HOLES 0: nothing is bent (${off.rim + off.sky} bends)`);
  ok(Math.abs(discOf(off.p) - r) <= 1.5, 'BLACK HOLES 0: the heart is drawn all the same');
  ok(differ(none, off.p).every((i) => from(i) < r * 3.4), 'BLACK HOLES 0: not a cell past its own rings is touched');
  ok(on.rim === 1 && on.sky === 0, `BENT: its sky is bent once, round its rim (${on.rim} and ${on.sky})`);
  ok(differ(none, on.p).some((i) => from(i) > r * 3.6), 'BENT: past its rings the stars are moved');

  // Among many holes it is bent first (only so many are).
  const crowd = Array.from({ length: 12 }, (_, n) => plain(9, { x: (n - 6) * 22, y: 30, z: -120 }));
  const many = tally([...crowd, giant(8, { z: 400 })], vals({ holes: 100 }));
  ok(many.rim === 1 && many.sky >= 1, `BENT: one of many, it is still bent (${many.rim} rim, ${many.sky} others)`);
  // And the plain holes shown are as many as they were, wherever it is in the list.
  const without = tally(crowd.slice(0, 5), vals({ holes: 10 }), 600).sky;
  ok(without >= 1 && tally([giant(8, { z: 4000 }), ...crowd.slice(0, 5)], vals({ holes: 10 }), 600).sky === without, `BENT: it takes no plain hole's turn (${without} shown either way)`);
  LENS.bendRim = rim;
  LENS.bendSky = bendSky;

  // Bent before it is drawn, never after: its rim is whole at every distance.
  let broken = 0;
  for (let n = 0; n < 60; n += 1) {
    const away = 200 + n * 7.31;
    const p = picture(sky([], [giant(26)], away), vals({ stars: 600 }));
    const disc = (26 * FOCAL) / away;
    // The same as with nothing bent: its disc and its rim.
    const flat = picture(sky([], [giant(26)], away), vals({ stars: 600, holes: 0 }));
    for (let i = 0; i < p.length; i += 1) if (from(i) < disc + 1 && p[i] !== flat[i]) broken += 1;
  }
  ok(broken === 0, `RIM: whole at 60 distances, its sky bent before it is drawn (${broken} broken cells)`);
}

/* ------------------------------------------------------------------ the light the caller sets, and its age */
{
  for (const away of [290, 120, 5000]) {
    const state = sky([], [giant(26)], away);
    ok(state.heartLight === 0, 'LIGHT: none until it is set');
    const dark = picture(state, vals());
    state.heartLight = 1;
    const lit = picture(state, vals());
    const r = Math.min((26 * FOCAL) / away, H * 0.3);
    const cells = differ(dark, lit);
    ok(cells.length > 0 && cells.every((i) => Math.abs(from(i) - r) <= 1.6), `LIGHT: at ${away} only its rim changes (${cells.length} cells)`);
    ok(cells.every((i) => bright(lit[i]) > bright(dark[i])), `LIGHT: and is brighter`);
    state.heartLight = Number.NaN;
    ok(differ(dark, picture(state, vals())).length === 0, 'LIGHT: junk is none');
  }
  const state = sky([], [giant(10), plain(3, { x: 500 })], 290);
  const young = discOf(picture(state, vals({ holes: 0 })));
  ST.ageStars(state, 1);
  const old = discOf(picture(state, vals({ holes: 0 })));
  ok(state.holes[0].giant === true && state.holes[1].giant === undefined, 'AGE: it is still the giant');
  ok(Math.abs(old / young - state.holes[0].r / 10) < 0.25 && old > young * 1.8, `AGE: it grows with its galaxy (${young} cells, then ${old})`);
}

/* ------------------------------------------------------------------ in RUSH it grows in, never pops */
{
  const rushing = (away) => {
    const at = (holes) => {
      const state = sky([], holes, away);
      state.rushing = true;
      return picture(state, vals({ drift: 0, holes: 0 }));
    };
    return differ(at([]), at([giant(26)])).length;
  };
  const sizes = [];
  for (let away = 460; away > 100; away -= 10) sizes.push(rushing(away));
  const first = sizes.findIndex((n) => n > 0);
  ok(first > 0 && sizes[first] < 260, `RUSH: nothing, then a little (${sizes.slice(0, first + 3).join(', ')} cells)`);
  ok(sizes[sizes.length - 1] > 2000, 'RUSH: near, all of it');
}

/* ------------------------------------------------------------------ how it is drawn (heart.ts alone) */
const heartFile = path.join(OUT, 'starfieldplus/heart.js');
ok(fs.existsSync(heartFile), 'heart.ts draws it');
if (fs.existsSync(heartFile)) {
  const HEART = require(heartFile);
  const [w, h, r] = [400, 400, 50];
  const colour = E.pixel(255, 147, 104);
  const white = E.pixel(255, 255, 255);
  const camera = (yaw, pitch) => {
    const c = { x: 0, y: 0, z: 0, yaw, pitch, focal: 200 };
    U.aimCamera(c);
    return c;
  };
  // On a filled sky (a colour it never uses), so the glow, which lights empty sky alone, is not drawn: only rings, rim and disc.
  const FILL = E.pixel(1, 2, 3);
  const draw = (look, fill = FILL, ink) => {
    const pixels = new Uint32Array(w * h).fill(fill);
    HEART.drawHeart(pixels, w, h, { cx: w / 2, cy: h / 2, r, camera: camera(0, 0), clock: 0, colour, white, black: BLACK, light: 0, ...look }, ink);
    return pixels;
  };
  const cellsOf = (pixels, fill = FILL) => {
    const list = [];
    for (let i = 0; i < pixels.length; i += 1) if (pixels[i] !== fill) list.push({ x: (i % w) + 0.5 - w / 2, y: Math.floor(i / w) + 0.5 - h / 2, p: pixels[i] });
    return list;
  };
  const far = (c) => Math.hypot(c.x, c.y);

  // The camera that looks straight down on the rings: the one whose rings are roundest.
  let best = { round: 0, yaw: 0, pitch: 0 };
  for (let yaw = -Math.PI; yaw < Math.PI; yaw += 0.1) {
    for (let pitch = -1.5; pitch <= 1.5; pitch += 0.1) {
      const c = camera(yaw, pitch);
      const reach = [];
      // Only by looking: the shortest reach of the outermost ring in eight directions, on a coarse draw.
      const list = cellsOf(draw({ camera: c }));
      for (let k = 0; k < 8; k += 1) reach.push(Math.max(0, ...list.filter((q) => Math.abs(Math.atan2(q.y, q.x) - (k * Math.PI) / 4 + Math.PI * 0.75) < 0.15).map(far)));
      const round = Math.min(...reach);
      if (round > best.round) best = { round, yaw, pitch };
      if (round > r * 3.1) break;
    }
    if (best.round > r * 3.1) break;
  }
  ok(best.round > r * 2.7, `RINGS: looked straight down on, they are round (${best.round.toFixed(0)} cells)`);
  const top = camera(best.yaw, best.pitch);
  const ringsAt = [1.45, 1.85, 2.3, 2.75, 3.2];
  const ringPart = (pixels, out) => cellsOf(pixels).filter((c) => far(c) > r * out * 0.93 && far(c) < r * out * 1.07);
  ok(ringsAt.every((out) => ringPart(draw({ camera: top }), out).length > 150), 'RINGS: five of them, up close');
  const between = cellsOf(draw({ camera: top })).filter((c) => far(c) > r * 1.06 && ringsAt.every((out) => Math.abs(far(c) / r - out) > out * 0.09));
  ok(between.length < cellsOf(draw({ camera: top })).filter((c) => far(c) > r * 1.06).length * 0.1, `RINGS: dark between them (${between.length} cells)`);
  const kinds = (size) => ringsAt.filter((out) => cellsOf(draw({ camera: top, r: size })).some((c) => far(c) > size * out * 0.96 - 1 && far(c) < size * out * 1.04 + 1 && far(c) > size + 2)).length;
  ok(kinds(1) === 0 && kinds(50) === 5, 'RINGS: none on a single cell, five on a big disc');

  // Each goes round, the inner faster: how far its pattern of bright and faint has turned in a moment.
  const turned = (out) => {
    const bins = 360;
    const pattern = (clock) => {
      const b = new Float64Array(bins);
      for (const c of ringPart(draw({ camera: top, clock }), out)) b[Math.floor(((Math.atan2(c.y, c.x) + Math.PI) / (2 * Math.PI)) * bins) % bins] += bright(c.p);
      // Smoothed, so its clumps are followed and not its dots.
      return b.map((_, k) => Array.from({ length: 31 }, (__, j) => b[(k + j - 15 + bins) % bins]).reduce((sum, v) => sum + v, 0));
    };
    const [a, b] = [pattern(0), pattern(0.6)];
    let [most, shift] = [-Infinity, 0];
    for (let s = -34; s <= 34; s += 1) {
      let sum = 0;
      for (let k = 0; k < bins; k += 1) sum += a[k] * b[(k + s + bins) % bins];
      if (sum > most) [most, shift] = [sum, s];
    }
    return shift;
  };
  const turns = [turned(1.45), turned(2.3), turned(3.2)];
  ok(Math.abs(turns[2]) >= 2 && Math.abs(turns[0]) > Math.abs(turns[2]) * 1.5, `RINGS: they turn, the inner faster (${turns.join(', ')} degrees in a moment)`);
  ok(Math.sign(turns[0]) === Math.sign(turns[2]) && Math.sign(turns[0]) === Math.sign(turns[1]), 'RINGS: all the same way');

  // Seen from the side: far half behind the disc, near half across it; brighter on the side coming toward you.
  for (const yaw of [0.3, 1.4, 2.5, 3.9, 5.1]) {
    const p = draw({ camera: camera(yaw, 0.1) });
    const list = cellsOf(p);
    const across = list.filter((c) => far(c) < r - 1 && c.p !== BLACK);
    ok(list.filter((q) => far(q) < r - 1 && q.p === BLACK).length > 5000, `DISC: black at ${yaw}`);
    const turnsOf = across.map((c) => Math.atan2(c.y, c.x)).sort((a, b) => a - b);
    let gap = 0;
    for (let k = 0; k < turnsOf.length; k += 1) gap = Math.max(gap, k + 1 < turnsOf.length ? turnsOf[k + 1] - turnsOf[k] : turnsOf[0] + 2 * Math.PI - turnsOf[k]);
    if (across.length > 8) ok(gap > 2.4, `RINGS: only their near half crosses the disc, from ${yaw} (a gap of ${gap.toFixed(2)})`);
    // The near half: the part of the rings' plane (square to the camera that sees them round) that leans toward you.
    const c = camera(yaw, 0.1);
    const facing = c.fx * top.fx + c.fy * top.fy + c.fz * top.fz;
    const near = [facing * top.fx - c.fx, facing * top.fy - c.fy, facing * top.fz - c.fz];
    const nx = near[0] * c.rx + near[1] * c.ry + near[2] * c.rz;
    const ny = -(near[0] * c.ux + near[1] * c.uy + near[2] * c.uz);
    const leans = across.reduce((sum, q) => sum + q.x * nx + q.y * ny, 0);
    if (across.length > 8 && Math.abs(facing) > 0.2) ok(leans > 0, `RINGS: and it is the near half that does, from ${yaw}`);
    const half = { l: [], r: [] };
    for (const c of list) if (far(c) > r * 1.5) half[c.x < 0 ? 'l' : 'r'].push(bright(c.p));
    const mean = (a) => a.reduce((s, v) => s + v, 0) / Math.max(1, a.length);
    const [a, b] = [mean(half.l), mean(half.r)];
    ok(Math.max(a, b) > Math.min(a, b) * 1.5, `RINGS: brighter on the side coming toward you, from ${yaw} (${a.toFixed(0)} and ${b.toFixed(0)})`);
  }

  // The glow: on empty sky alone, fading out over about its own radius.
  const empty = new Uint32Array(w * h);
  const glowing = draw({ camera: top }, 0);
  const glow = cellsOf(glowing, 0).filter((c) => far(c) > r + 1.5 && far(c) < r * 1.25);
  ok(glow.length > 200, `GLOW: lit round it (${glow.length} cells)`);
  ok(cellsOf(glowing, 0).filter((c) => far(c) > r * 3.4).length === 0 && empty.length > 0, 'GLOW: and nothing past its rings');
  const count2 = (a, b) => cellsOf(glowing, 0).filter((c) => far(c) >= r * a && far(c) < r * b).length / (b * b - a * a);
  ok(count2(1.03, 1.2) > count2(1.95, 2.1) * 2, 'GLOW: fading outward');
  const filled = cellsOf(draw({ camera: top })).filter((c) => far(c) > r + 1.5 && far(c) < r * 1.25);
  ok(filled.length === 0, `GLOW: nothing already drawn is lit (${filled.length} cells)`);

  // Off the screen, or nothing: no harm.
  for (const look of [{ cx: -500 }, { cy: 900 }, { r: 0 }, { r: Number.NaN }, { cx: 2, cy: 399 }]) {
    let threw = false;
    try {
      draw(look);
    } catch {
      threw = true;
    }
    ok(!threw, `HARMLESS: ${JSON.stringify(look)}`);
  }
  // What it says it drew is what it drew (an orbit's dot in front goes over those cells).
  const ink = new Set();
  const said = draw({ camera: top }, 0, ink);
  ok(cellsOf(said, 0).every((c) => ink.has(c.p)), 'INK: every colour it drew is told');
}

/* ------------------------------------------------------------------ the galaxy's band, bent as an even dither */
{
  // Looking at the band's heart from where it fills the view, a giant in the middle: the band's glow and nothing else.
  const A = G.BAND_FRAME.A;
  const across = (holes, values = {}) => {
    const state = ST.newStars(W, H, { systems: [], holes, atlas: null });
    Object.assign(state.camera, { x: -A.x * 600, y: -A.y * 600, z: -A.z * 600, focal: FOCAL });
    let best = null;
    for (let yaw = 0; yaw < 6.2832; yaw += 0.02) for (let pitch = -1.5; pitch < 1.5; pitch += 0.02) {
      Object.assign(state.camera, { yaw, pitch });
      U.aimCamera(state.camera);
      const facing = A.x * state.camera.fx + A.y * state.camera.fy + A.z * state.camera.fz;
      if (best === null || facing > best[0]) best = [facing, yaw, pitch];
    }
    Object.assign(state.camera, { yaw: best[1], pitch: best[2] });
    U.aimCamera(state.camera);
    return picture(state, vals({ galaxy: 100, stars: 0, systems: 0, holes: 100, ...values }));
  };
  const flat = across([]);
  const bent = across([giant(20)]);
  const dyes = [];
  G.glowColours(dyes);
  const glow = new Set(dyes);
  const cells = (p) => [...p.keys()].filter((i) => glow.has(p[i]) && Math.hypot((i % W) + 0.5 - W / 2, Math.floor(i / W) + 0.5 - H / 2) > 14);
  const inPattern = (i) => {
    const y = Math.floor(i / W);
    return (y & 1) === 0 && ((i % W) & 1) === ((y >> 1) & 1);
  };
  ok(differ(flat, bent).length > 2000, `BAND: the giant bends it (${differ(flat, bent).length} cells)`);
  ok(cells(flat).length > 3000 && cells(bent).length > cells(flat).length * 0.4, `BAND: lit before and after (${cells(flat).length}, ${cells(bent).length})`);
  const off = cells(bent).filter((i) => !inPattern(i)).length;
  // (A band star's own colour is now and then one of the glow's.)
  const strays = cells(flat).filter((i) => !inPattern(i)).length;
  ok(off <= strays * 1.3, `BAND: its dither stays even, every lit cell in its own place (${off} out of it, ${strays} unbent)`);
  // Each cell lit by its own threshold still: no two neighbours of the pattern further apart than the dither's own runs.
  const run = (p) => {
    let most = 0;
    for (let y = 0; y < H; y += 2) {
      let n = 0;
      for (let x = (y >> 1) & 1; x < W; x += 2) {
        const r = Math.hypot(x + 0.5 - W / 2, y + 0.5 - H / 2);
        n = r > 14 && r < 90 && !glow.has(p[y * W + x]) ? n + 1 : 0;
        if (Math.abs(y - H / 2) < 60) most = Math.max(most, n);
      }
    }
    return most;
  };
  ok(run(bent) > 0, 'BAND: and has its dark places still');
  // What is behind it is really moved: the dark lane's line is not where it was, within the bend.
  ok(cells(bent).filter((i) => !glow.has(flat[i])).length > 100, 'BAND: the bent band is not the flat one');

  // By hand: a sky of one glow, and one star, through bendRim itself.
  const [w, h] = [200, 200];
  const inks = [11, 1029, 70000, 12345678];
  const skyOf = (put) => {
    const p = new Uint32Array(w * h);
    for (let y = 0; y < h; y += 2) for (let x = (y >> 1) & 1; x < w; x += 2) p[y * w + x] = inks[(x + y) % 4];
    put?.(p);
    return p;
  };
  const full = skyOf();
  LENS.bendRim(full, w, h, 100, 100, 8, inks);
  let wrong = 0;
  for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) {
    const r = Math.hypot(x + 0.5 - 100, y + 0.5 - 100);
    // Past the edge of the picture is empty sky: only where the sky read is inside it.
    if (r < 9 || r > 85 || Math.abs(1600 / r - r) > 85) continue;
    const lit = (y & 1) === 0 && (x & 1) === ((y >> 1) & 1);
    if ((full[y * w + x] !== 0) !== lit) wrong += 1;
  }
  ok(wrong === 0, `BAND: a whole sky of the dither bends to a whole sky of it (${wrong} wrong)`);
  // As faint as it was: a sky with one cell in sixteen of the pattern lit is bent to one lit in those same places.
  const faint = new Uint32Array(w * h);
  const one = (x, y) => (y & 7) === 0 && (x & 7) === 0;
  for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) if (one(x, y)) faint[y * w + x] = inks[0];
  LENS.bendRim(faint, w, h, 100, 100, 8, inks);
  const lit = [...faint.keys()].filter((i) => faint[i] !== 0);
  ok(lit.length > 100 && lit.every((i) => one(i % w, Math.floor(i / w))), `BAND: as faint bent as it was (${lit.filter((i) => !one(i % w, Math.floor(i / w))).length} cells too many of ${lit.length})`);
  const before = skyOf();
  LENS.bendRim(before, w, h, 100, 100, 8);
  const plainly = skyOf();
  LENS.bendRim(plainly, w, h, 100, 100, 8, []);
  ok(differ(before, plainly).length === 0, 'BAND: and with no dither told of, as before');
  // Near the picture's edge, what would be seen from past it is empty.
  const cut = skyOf();
  for (let k = 0; k < 2; k += 1) {
    if (k === 0) LENS.bendRim(skyOf(), w, h, 100, 100, 8, inks);
    else LENS.bendRim(cut, w, h, 100, 20, 8, inks);
  }
  let past = 0;
  for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) {
    const r = Math.hypot(x + 0.5 - 100, y + 0.5 - 20);
    if (r < 9 || r > 63) continue;
    const k = 1 - 1600 / (r * r);
    if (20 + (y + 0.5 - 20) * k < -6 && cut[y * w + x] !== 0) past += 1;
  }
  ok(past === 0, `BAND: from past the picture's edge, nothing (${past} cells)`);
  // A star among it keeps its bent shape, as it would on an empty sky.
  const star = 0xff336699;
  const at = (p) => [...p.keys()].filter((i) => p[i] === star);
  const alone = new Uint32Array(w * h);
  const spot = (p) => {
    for (let y = 100; y < 103; y += 1) for (let x = 112; x < 115; x += 1) p[y * w + x] = star;
  };
  spot(alone);
  LENS.bendRim(alone, w, h, 100, 100, 8);
  const among = skyOf(spot);
  LENS.bendRim(among, w, h, 100, 100, 8, inks);
  // (Told of a dither, the bend is worked out once per four cells, so a cell or two lands next door.)
  const near = (i, list) => list.some((j) => Math.abs((i % w) - (j % w)) <= 1 && Math.abs(Math.floor(i / w) - Math.floor(j / w)) <= 1);
  ok(at(alone).length > 20 && Math.abs(at(alone).length - at(among).length) <= 2 && at(alone).every((i) => near(i, at(among))) && at(among).every((i) => near(i, at(alone))),
    `BAND: a star in front of it keeps its cells (${at(alone).length}, ${at(among).length})`);
  // The same of a whole sky of stars, at every size of hole: each cell lit either way is lit or next door to it, and few move.
  for (const r of [1, 3, 8, 12.7, 13, 25, 50, 108]) {
    const stars = new Uint32Array(W * H);
    for (let n = 0; n < 900; n += 1) stars[(n * 7919 + 13) % (W * H)] = star;
    const told = stars.slice();
    LENS.bendRim(stars, W, H, W / 2 + 0.3, H / 2 - 0.2, r);
    LENS.bendRim(told, W, H, W / 2 + 0.3, H / 2 - 0.2, r, inks);
    let out = 0;
    let swap = 0;
    for (let i = W + 1; i < W * H - W - 1; i += 1) if ((stars[i] === star) !== (told[i] === star)) {
      swap += 1;
      const p = stars[i] === star ? told : stars;
      let by = false;
      for (let oy = -W; oy <= W; oy += W) for (let ox = -1; ox <= 1; ox += 1) if (p[i + oy + ox] === star) by = true;
      if (!by) out += 1;
    }
    const lit = [...stars.keys()].filter((i) => stars[i] === star).length;
    ok(lit > 500 && swap <= lit * 0.1 && out <= lit * 0.02, `BAND: at ${r} the stars bend as they did (${swap} of ${lit} swapped, ${out} of them gone or come)`);
  }
  // At the right of the picture, nothing spills into the left of it.
  const side = new Uint32Array(W * H).fill(star);
  LENS.bendRim(side, W, H, W - 2.3, H / 2, 12, inks);
  ok([...side.keys()].every((i) => i % W > 40 || side[i] === star), 'BAND: bent at the right edge, the left edge is as it was');
  // Told of next time with other colours, the last ones are forgotten.
  LENS.bendRim(skyOf(), w, h, 100, 100, 8, inks);
  const next = skyOf();
  LENS.bendRim(next, w, h, 100, 100, 8, [5, 6]);
  const none = skyOf();
  LENS.bendRim(none, w, h, 100, 100, 8, [5, 6]);
  ok([...next.keys()].every((i) => next[i] === 0 || next[i] === none[i]), 'BAND: the colours of one bend are not the next one\'s');
}

/* ------------------------------------------------------------------ the knot: seen from outside its galaxy */
{
  const away = 60000;
  const seen = (knot, r = 26, systems = []) => {
    const state = sky(systems, [giant(r)], away);
    state.heartKnot = knot;
    return picture(state);
  };
  ok(ST.newStars(W, H, { systems: [], holes: [giant(26)], atlas: null }).heartKnot === 0, 'KNOT: none as a sky is made');
  ok(differ(seen(0), picture(sky([], [giant(26)], away))).length === 0, 'KNOT: none at 0');
  // How unlike two colours are.
  const apart = (a, b) => Math.abs((a & 255) - (b & 255)) + Math.abs(((a >>> 8) & 255) - ((b >>> 8) & 255)) + Math.abs(((a >>> 16) & 255) - ((b >>> 16) & 255));
  const middle = Math.floor(H / 2) * W + W / 2;
  for (const knot of [5, 8, 11, 30]) {
    const p = seen(knot);
    ok(p[middle] === BLACK, `KNOT: at ${knot} one dark cell at its centre`);
    const round = [middle - 1, middle + 1, middle - W, middle + W];
    ok(round.every((i) => apart(p[i], palette.white) < apart(palette.tangerine, palette.white) * 0.4), `KNOT: at ${knot} white-hot round it`);
    // The brightest patch of five cells by five in the picture is at the heart.
    const others = p.slice();
    let best = [-1, 0];
    for (let y = 2; y < H - 2; y += 1) for (let x = 2; x < W - 2; x += 1) {
      let sum = 0;
      for (let oy = -2; oy <= 2; oy += 1) for (let ox = -2; ox <= 2; ox += 1) sum += bright(others[(y + oy) * W + x + ox]);
      if (sum > best[0]) best = [sum, y * W + x];
    }
    ok(Math.hypot((best[1] % W) - W / 2, Math.floor(best[1] / W) - H / 2) <= 3 + knot * 0.25, `KNOT: at ${knot} the brightest patch is at the heart`);
  }
  const without = seen(0);
  for (const knot of [0.1, 1, 3, 4.9]) ok(seen(knot)[middle] !== BLACK, `KNOT: at ${knot} too small for a dark cell`);
  const base = picture(sky([], [], away));
  const reach = (p) => Math.max(0, ...differ(base, p).map(from));
  ok(reach(without) < 14 && reach(seen(30)) > 20 && reach(seen(30)) <= 31, `KNOT: at 30 it reaches about 30 (${reach(seen(30)).toFixed(1)})`);
  ok(reach(seen(0.1)) >= 5, 'KNOT: however small, it reaches its own few cells');
  ok(Math.max(...differ(base, seen(11)).map((i) => bright(seen(11)[i]))) > Math.max(...differ(base, without).map((i) => bright(without[i]))) * 0.95, 'KNOT: as bright as its one cell was');
  // Its light lies on empty sky; its middle covers what is behind.
  ok(seen(11, 26)[middle + 2] !== BLACK, 'KNOT: no gap round the dark cell');
  // Off the edge of the picture by less than it reaches, it still shows.
  const edge = (knot) => {
    const state = sky([], [giant(26)], away);
    state.heartKnot = knot;
    state.camera.yaw += Math.atan((W / 2 + 20) / FOCAL);
    U.aimCamera(state.camera);
    const bare = sky([], [], away);
    Object.assign(bare.camera, { yaw: state.camera.yaw });
    U.aimCamera(bare.camera);
    return differ(picture(bare), picture(state)).length;
  };
  ok(edge(0) === 0 && edge(40) > 5, `KNOT: just off the picture its light still comes in (${edge(40)} cells)`);
  // Big, the black disc is the dark in it.
  ok(discOf(seen(0, 26)) === 0 && discOf(picture(Object.assign(sky([], [giant(26)], 200), { heartKnot: 30 }))) > 8, 'KNOT: close, its disc is black still');
}

if (bad.length > 0) assert.fail(`${bad.length} of ${count} failed:\n${bad.join('\n')}`);
console.log(`check-starfieldplus-heart: ${count} passed`);
void P;
