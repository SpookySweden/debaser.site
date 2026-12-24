// SCALE STRETCH L1, THE BEACONS (OMEGA-STRUCTURE's SCALE-STRETCH.md sections 17.2 and 20, card 4): the tiers' weights and the
// GLARE's cross (app/lib/backdrops/starfieldplus/beacons.ts), pure numbers, before the sky reads them.
//   node Temp/check-starfieldplus-beacons.cjs
// Held: (1) with STARS at 1 the ladder is today's exactly (no GLARE, `stages.ts`'s weights); (2) with STARS at 211 a sun's
// SPARK, GLARE and OPEN sum to 1, each in 0..1, smooth (no step of a thousandth of a roll moves one by more than 1%), the
// GLARE whole across the fall, a crowd not switching together; (3) the GLARE by its light, never its disc: equal light, equal
// cross; a hot giant's arms longer than a cool dwarf's; longer and brighter every roll nearer; (4) a world's BEACON and DISC
// sum to 1, smooth, a beacon never fainter than its floor however small; (5) the MOON HALO smooth, none while the moons sit
// in the beacon, all once open.
// Its plants (each must turn it red): BEACONS_PLANT=switch (the GLARE a hard switch), disc (the glare sized by the disc, not
// the light), floor (a beacon fading to nothing when small), sum (the GLARE not taken from the SPARK), unwired (the sky not
// drawing the BEACON), nohalo (the sky not drawing the MOON HALO). (6) the sky draws the BEACON and the MOON HALO in OMEGA.
const fs = require('node:fs');
const path = require('node:path');
const Module = require('node:module');
const assert = require('node:assert');
const ts = require('typescript');

const APP = path.join(__dirname, '..', 'app', 'lib', 'backdrops', 'starfieldplus');
const PLANT = process.env.BEACONS_PLANT || '';
const PLANTS = {
  switch: ['beacons.ts', '  const spark = stars <= 1 ? before : sparkWeight(r * stars, k);', '  const spark = stars <= 1 ? before : r * stars < SPARK_AT * (1 + offsetOf(k)) ? 1 : 0;'],
  disc: ['beacons.ts', '  const light = lightOfSun(radius, kelvin);', '  const light = radius * radius;'],
  floor: ['beacons.ts', '  return BEACON_FLOOR + (1 - BEACON_FLOOR) * clamp01(rho / DISC_FROM);', '  return clamp01(rho / DISC_FROM);'],
  sum: ['beacons.ts', '  return { spark, glare: before - spark, open: 1 - before };', '  return { spark, glare: before, open: 1 - before };'],
  // (6, the sky: the BEACON not drawn; the MOON HALO not drawn.)
  unwired: ['sim.ts', 'if (BEACONS.on && state.features.omega && rad < DISC_FULL * 1.5)', 'if (false)'],
  nohalo: ['sim.ts', 'if (BEACONS.on && moons && rad < 0.6 && state.features.omega', 'if (false && moons && rad < 0.6 && state.features.omega'],
};
for (const p of Object.values(PLANTS)) require('./omega-sim.cjs').moved(APP, p); // (sim.ts's lines: in the piece that holds them now)
const cache = new Map();
function load(file) {
  if (cache.has(file)) return cache.get(file).exports;
  let source = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
  const plant = PLANTS[PLANT];
  if (plant !== undefined && path.basename(file) === plant[0] && path.dirname(file) === APP) {
    assert.ok(source.includes(plant[1]), `the plant ${PLANT} finds its place`);
    source = source.replace(plant[1], plant[2]);
  }
  const js = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, esModuleInterop: true } }).outputText;
  const mod = { exports: {} };
  cache.set(file, mod);
  const near = Module.createRequire(file);
  const req = (spec) => {
    if (!spec.startsWith('.')) return near(spec);
    const base = path.resolve(path.dirname(file), spec);
    for (const f of [`${base}.ts`, `${base}.tsx`, path.join(base, 'index.ts'), base]) if (fs.existsSync(f) && fs.statSync(f).isFile()) return f.endsWith('.json') ? near(f) : load(f);
    throw new Error(`cannot resolve ${spec} from ${file}`);
  };
  new Function('module', 'exports', 'require', js)(mod, mod.exports, req);
  return mod.exports;
}
const B = load(path.join(APP, 'beacons.ts'));
const S = load(path.join(APP, 'stages.ts'));

let held = 0;
const failed = [];
const ok = (condition, message) => {
  if (condition) held += 1;
  else failed.push(message);
};
const STARS = 211;
const ROLL = 1.25;
// A log grid of sizes on the screen, a thousandth of a roll apart, from far past the gulf to well open.
const grid = (from, to) => {
  const out = [];
  for (let r = from; r <= to; r *= ROLL ** 0.001) out.push(r);
  return out;
};
const SIZES = grid(1e-4, 4);
const CROWD = Array.from({ length: 40 }, (_, k) => k * 7 + 3);

// 1. STARS at 1: today's ladder exactly.
{
  let worst = 0;
  for (const k of CROWD) {
    for (const r of SIZES.filter((_, n) => n % 50 === 0)) {
      const t = B.sunTiers(r, k, 1);
      worst = Math.max(worst, t.glare, Math.abs(t.spark - S.sparkWeight(r, k)), Math.abs(t.open - (1 - S.sparkWeight(r, k))));
    }
  }
  ok(worst === 0, `1. STARS 1: no GLARE and today's SPARK and HALO (worst difference ${worst})`);
  console.log(`1. STARS at 1: today's ladder exactly, no GLARE (worst difference ${worst})`);
}

// 2. STARS at 211: the weights.
{
  let sumOff = 0;
  let outside = 0;
  let jump = 0;
  let jumpAt = '';
  let glareRolls = 0;
  let together = 0;
  for (const k of CROWD) {
    let was = null;
    let whole = 0;
    for (const r of SIZES) {
      const t = B.sunTiers(r, k, STARS);
      sumOff = Math.max(sumOff, Math.abs(t.spark + t.glare + t.open - 1));
      for (const w of [t.spark, t.glare, t.open]) if (!(w >= -1e-12 && w <= 1 + 1e-12)) outside += 1;
      if (was !== null) {
        const d = Math.max(Math.abs(t.spark - was.spark), Math.abs(t.glare - was.glare), Math.abs(t.open - was.open));
        if (d > jump) [jump, jumpAt] = [d, `system ${k} at ${r.toExponential(3)} cells`];
      }
      if (t.glare > 0.999) whole += 1;
      was = t;
    }
    glareRolls = Math.max(glareRolls, whole / 1000);
    if (k === CROWD[0]) continue;
  }
  // A crowd: at one size between the gulf's hand-over, not every system the same.
  for (const r of SIZES.filter((_, n) => n % 200 === 0)) {
    const ws = CROWD.map((k) => B.sunTiers(r, k, STARS).glare);
    if (ws.some((w) => w > 0.01 && w < 0.99)) together += 1;
  }
  ok(sumOff < 1e-12, `2. SPARK + GLARE + OPEN is 1 (worst ${sumOff})`);
  ok(outside === 0, `2. every weight in 0..1 (${outside} outside)`);
  ok(jump < 0.01, `2. smooth: a thousandth of a roll moves no weight by 1% (worst ${jump.toFixed(4)}, ${jumpAt})`);
  const gulf = Math.log(STARS) / Math.log(ROLL);
  ok(glareRolls > gulf - 4, `2. the GLARE is whole across the fall: ${glareRolls.toFixed(1)} rolls of the gulf's ${gulf.toFixed(1)}`);
  ok(together > 0, `2. a crowd at one size is caught mid hand-over, not all switching together (${together} sizes)`);
  let falls = 0;
  for (const k of CROWD) {
    let last = -1;
    for (const r of SIZES) {
      const f = B.fallOf(r, k, STARS);
      if (f < last - 1e-12) falls += 1;
      last = f;
    }
  }
  ok(falls === 0, `2. the fall only goes on as you near (${falls} steps back)`);
  console.log(`2. STARS at ${STARS}: SPARK + GLARE + OPEN = 1 (worst ${sumOff.toExponential(1)}), each 0..1, worst step ${jump.toFixed(4)} a thousandth of a roll; GLARE whole for ${glareRolls.toFixed(1)} of the gulf's ${gulf.toFixed(1)} rolls`);
}

// 3. The GLARE by its light.
{
  const giant = B.glareOf(8, 12_000, 0.5);
  const sun = B.glareOf(1, 5772, 0.5);
  const dwarf = B.glareOf(0.3, 3300, 0.5);
  // (SCALE-STRETCH 23.4 rule 1, nearness leads: the light now sets 0.45 to 1 of the arm, so at one nearness the classes are ordered by a quarter cell or more, no longer a whole one; and the cell's light goes by nearness alone, equal at equal nearness whatever the light.)
  ok(giant.arm > sun.arm + 0.25 && sun.arm > dwarf.arm + 0.25 && giant.light === sun.light && sun.light === dwarf.light, `3. a hot giant's arms (${giant.arm.toFixed(2)}) longer than the Sun's (${sun.arm.toFixed(2)}), longer than a cool dwarf's (${dwarf.arm.toFixed(2)})`);
  // Equal light, different discs: a small hot sun and a big cool one.
  const big = B.glareOf(4, 5772 / 2, 0.7);
  const small = B.glareOf(1, 5772, 0.7);
  ok(Math.abs(B.lightOfSun(4, 5772 / 2) - B.lightOfSun(1, 5772)) < 1e-12, '3. (the two suns are of equal light)');
  ok(Math.abs(big.arm - small.arm) < 1e-9 && Math.abs(big.light - small.light) < 1e-9, `3. equal light, equal glare whatever the disc (${big.arm.toFixed(3)} and ${small.arm.toFixed(3)})`);
  let back = 0;
  for (const [radius, kelvin] of [[8, 12_000], [1, 5772], [0.3, 3300]]) {
    let was = null;
    for (let f = 0; f <= 1.0000001; f += 0.01) {
      const g = B.glareOf(radius, kelvin, f);
      if (was !== null && (g.arm < was.arm - 1e-12 || g.light < was.light - 1e-12)) back += 1;
      if (g.arm < B.ARM_LEAST - 1e-12 || g.arm > B.ARM_MOST + 1e-12) back += 1;
      was = g;
    }
    const first = B.glareOf(radius, kelvin, 0);
    const last = B.glareOf(radius, kelvin, 1);
    ok(last.arm > first.arm && last.light > first.light, `3. ${radius} suns' size at ${kelvin} K: longer (${first.arm.toFixed(2)} to ${last.arm.toFixed(2)}) and brighter (${first.light.toFixed(2)} to ${last.light.toFixed(2)}) through the fall`);
  }
  ok(back === 0, `3. every roll nearer the cross is no shorter and no fainter, inside ${B.ARM_LEAST}..${B.ARM_MOST} cells (${back} not)`);
  console.log(`3. the GLARE by its light: arms ${giant.arm.toFixed(2)} (hot giant), ${sun.arm.toFixed(2)} (the Sun), ${dwarf.arm.toFixed(2)} (cool dwarf) half way in; equal light, equal glare; growing every roll`);
}

// 4. A world's BEACON and DISC.
{
  let sumOff = 0;
  let jump = 0;
  let dim = Infinity;
  const ids = Array.from({ length: 40 }, (_, n) => n * 13 + 1);
  for (const id of ids) {
    let was = null;
    for (const rho of grid(1e-5, 5)) {
      const t = B.worldTiers(rho, id);
      sumOff = Math.max(sumOff, Math.abs(t.beacon + t.disc - 1));
      if (was !== null) jump = Math.max(jump, Math.abs(t.disc - was.disc));
      if (t.beacon > 0) dim = Math.min(dim, B.beaconLight(rho));
      was = t;
    }
    ok(B.worldTiers(0.2, id).beacon === 1 && B.worldTiers(3, id).disc === 1, `4. world ${id}: all BEACON at 0.2 cells, all DISC at 3`);
  }
  ok(sumOff < 1e-12, `4. BEACON + DISC is 1 (worst ${sumOff})`);
  ok(jump < 0.01, `4. smooth (worst step ${jump.toFixed(4)})`);
  ok(dim >= B.BEACON_FLOOR - 1e-12, `4. a beacon is never fainter than ${B.BEACON_FLOOR} however small (least ${dim.toFixed(3)})`);
  console.log(`4. BEACON and DISC sum to 1, worst step ${jump.toFixed(4)}; a beacon's cell never under ${dim.toFixed(3)} of its ink, down to a hundred-thousandth of a cell`);
}

// 5. The MOON HALO.
{
  let jump = 0;
  for (const id of [1, 14, 27, 40]) {
    let was = null;
    for (const reach of grid(1e-3, 5)) {
      const w = B.moonHaloWeight(reach, id);
      if (was !== null) jump = Math.max(jump, Math.abs(w - was));
      was = w;
    }
    ok(B.moonHaloWeight(0.5, id) === 0 && B.moonHaloWeight(2.5, id) === 1, `5. world ${id}: no MOON HALO at half a cell, all of it at 2.5`);
  }
  ok(jump < 0.01, `5. the MOON HALO comes in smoothly (worst step ${jump.toFixed(4)})`);
  console.log(`5. the MOON HALO: none inside the beacon, all once open, worst step ${jump.toFixed(4)}`);
}

// 6. The sky draws them, WHERE THE WORLDS AND MOONS ARE (the drawing's own list of bodies says where: `scratch`, `moonPick`): every small world with its
// night side to you is one cell in its own ink, never its dim night side; every moon of a world too small to draw them is a cell round it; nothing is
// dimmer but the far arcs of orbits; STARFIELDPLUS's own sky (not OMEGA) is untouched. Plants: unwired (the BEACON not drawn), nohalo.
// (Restated 2026-12-22. It compared the sky with BEACONS on and off and counted brighter and newly lit cells anywhere; since READABLE AT TRUE SIZE,
// 2026-12-19, that switch turns on the orbits' wakes and near arcs too, and those dots alone passed it with no BEACON and no MOON HALO drawn; at its zoom
// 8 there was no world or moon in the picture at all. So each is now taken out ALONE, by its own weight, and what goes must be at the worlds' and moons' places.)
{
  const ST = load(path.join(APP, 'sim.ts'));
  const D = load(path.join(APP, 'def.ts'));
  const E = load(path.join(APP, '..', 'engine.ts'));
  const K = load(path.join(APP, '..', 'knobs.ts'));
  const DL = load(path.join(APP, 'draw-lists.ts'));
  const [W, H] = [320, 180];
  const palette = Object.fromEntries(E.DYES.map((name, n) => [name, E.pixel((n * 97 + 20) % 256, (n * 57 + 140) % 256, (n * 151 + 60) % 256)]));
  const V = K.parseValues(D.STARFIELD_PLUS_DEF, { ...D.STARFIELD_PLUS_OLD_DEFAULTS, spin: 0, dust: 0, moments: 0, music: 0, nebulae: 0, galaxy: 0, glow: 0, stars: 0, systems: 160, detail: 'low', twinkle: 0 });
  const env = { w: W, h: H, pointer: null, solids: [], random: () => 0.5 };
  const L = (p) => (p & 255) + ((p >>> 8) & 255) + ((p >>> 16) & 255);
  const sky = (on, omega, zoom, planet = -1) => {
    B.BEACONS.on = on;
    const engine = ST.starfieldplusEngine;
    const state = omega ? ST.newStars(W, H, { atlas: null }) : ST.newStars(W, H);
    engine.step(state, V, env, 1 / 60);
    const k = state.systems.findIndex((s, i) => i < V.systems && s.planets.length >= 4 && s.planets.some((p) => p.moons.length >= 3));
    ST.goTo(state, k, V, -1);
    const arrive = () => {
      for (let n = 0; n < 900 && state.visit.arrive < 1; n += 1) engine.step(state, V, env, 1 / 60);
    };
    arrive();
    if (planet >= 0) {
      ST.goTo(state, k, V, planet);
      arrive();
    }
    for (let n = 0; n < 30; n += 1) {
      state.visit.zoom = zoom;
      state.visit.shown = zoom;
      engine.step(state, V, env, 1 / 60);
    }
    const px = new Uint32Array(W * H);
    engine.render(state, V, px, palette, env);
    return px;
  };
  /** The same sky with one of the beacons' weights always `none`: that thing alone is not drawn. */
  const without = (name, none, draw) => {
    const own = B[name];
    B[name] = () => none;
    try {
      return draw();
    } finally {
      B[name] = own;
    }
  };
  const rgb = (p) => [p & 255, (p >>> 8) & 255, (p >>> 16) & 255];
  /** The share of `ink` a cell is (least squares over black), and how far off that ink's line it is. */
  const shareOf = (cell, ink) => {
    const [a, b] = [rgb(cell), rgb(ink)];
    const f = (a[0] * b[0] + a[1] * b[1] + a[2] * b[2]) / (b[0] ** 2 + b[1] ** 2 + b[2] ** 2);
    return [f, Math.max(...a.map((v, i) => Math.abs(v - b[i] * f)))];
  };
  const cellAt = (x, y) => (x >= 0 && x < W && y >= 0 && y < H ? y * W + x : -1);
  /** The cells that differ between two skies. */
  const changed = (a, b) => [...a.keys()].filter((i) => a[i] !== b[i]);
  const said = [];
  // THE BEACONS, round a sun.
  for (const zoom of [1, 3]) {
    const bare = without('worldTiers', { beacon: 0, disc: 1 }, () => sky(true, true, zoom));
    const full = sky(true, true, zoom);
    const s = DL.scratch;
    const places = new Set();
    let [dark, wrong, least] = [0, '', Infinity];
    for (let n = 0; n < DL.drawnLast.is; n += 1) {
      if (s.kind[n] !== 1 || B.worldTiers(s.rad[n], s.which[n]).beacon < 1) continue;
      const i = cellAt(Math.round(s.sx[n] - 0.5), Math.round(s.sy[n] - 0.5));
      if (i < 0) continue;
      places.add(i);
      const [share, off] = shareOf(full[i], s.colour[n]);
      least = Math.min(least, share);
      // (Lit or dark side to you, its cell is its own ink; the dark ones are what the BEACON is for.)
      if (share < B.BEACON_FLOOR - 0.01 || off > 3) wrong += ` world ${s.which[n]} ${share.toFixed(2)} of its ink, ${off.toFixed(0)} off it;`;
      if (s.lz[n] < 0.35) continue;
      dark += 1;
      if (L(full[i]) < 2 * L(bare[i])) wrong += ` world ${s.which[n]}'s night side ${L(bare[i])} -> ${L(full[i])};`;
    }
    const strays = changed(bare, full).filter((i) => !places.has(i)).length;
    ok(dark >= 4, `6. at ${zoom}: at least 4 small worlds with their night side to you are in the picture (${dark})`);
    ok(wrong === '', `6. at ${zoom}: every small world's cell is its own ink, never under ${B.BEACON_FLOOR} of it, at least twice its night side's light:${wrong}`);
    ok(strays === 0, `6. at ${zoom}: the BEACON lights no cell but the worlds' own (${strays})`);
    said.push(`at ${zoom}: ${places.size} small worlds, ${dark} dark side on, each lit in its own ink (least ${least.toFixed(2)})`);
  }
  // THE MOON HALO, a world followed and rolled out from: its neighbour's moons (8), its own (60), and between them (20).
  // (Between them since ROLL JUMP, 2026-12-24: he looks at the world from its day side now, where the view was still 60 degrees and more off it, and from there the same
  // three moons share two cells at 8 and at 60: four in all, where the claim below wants five to have been seen.)
  let moonCells = 0;
  for (const zoom of [8, 20, 60]) {
    const bare = without('moonHaloWeight', 0, () => sky(true, true, zoom, 3));
    const full = sky(true, true, zoom, 3);
    const s = DL.scratch;
    const places = new Set();
    let [moons, unlit] = [0, 0];
    for (let m = 0; m < DL.moonPick.n; m += 1) {
      const [k, p, , x, y] = DL.moonPick.at.subarray(m * 6, m * 6 + 6);
      const n = Array.from({ length: DL.drawnLast.is }, (_, q) => q).find((q) => s.kind[q] === 1 && s.which[q] === k * 16 + p + 1);
      if (n === undefined || s.rad[n] >= 0.6) continue; // (Open enough for its moons to be drawn as bodies.)
      // Its place: where it is, or a cell out from its world if it is nearer than that.
      let [dx, dy] = [x - s.sx[n], y - s.sy[n]];
      const gap = Math.hypot(dx, dy);
      if (gap < 1) [dx, dy] = [dx / gap, dy / gap];
      const i = cellAt(Math.round(s.sx[n] - 0.5 + dx), Math.round(s.sy[n] - 0.5 + dy));
      if (i < 0) continue;
      moons += 1;
      places.add(i);
      if (L(full[i]) === 0 || L(full[i]) < 2 * L(bare[i])) unlit += 1;
    }
    const lit = changed(bare, full);
    const strays = lit.filter((i) => !places.has(i)).length;
    moonCells += lit.length - strays;
    ok(moons >= 3 && unlit === 0, `6. rolled out ${zoom} from a world: every moon of a world too small to draw them is a lit cell (${moons} moons, ${unlit} not lit)`);
    ok(strays === 0, `6. rolled out ${zoom} from a world: the MOON HALO lights no cell but the moons' own (${strays})`);
    said.push(`rolled out ${zoom} from a world: ${moons} moons in ${places.size} cells`);
  }
  ok(moonCells >= 5, `6. moons shown as cells round worlds too small to draw them (${moonCells} cells)`);
  for (const zoom of [3, 8]) {
    const [a, b] = [sky(false, true, zoom), sky(true, true, zoom)];
    const dimmer = [...a.keys()].filter((i) => L(b[i]) < L(a[i])).length;
    // (2026-12-19, RT2 rule 5: with the beacons on, the FAR half of a dotted orbit is lit at half the light of the near half (`arcLight`): those dots, a few tens of cells on the orbits in view, are dimmer
    // by design; a cell that is not on an orbit dimmer would still show as more than this.)
    ok(dimmer <= 24, `6. rolled out ${zoom}: nothing dimmer with the beacons but the far arcs of orbits (${dimmer} of at most 24)`);
    said.push(`rolled out ${zoom}: ${dimmer} dimmer`);
  }
  const [fa, fb] = [sky(false, false, 8), sky(true, false, 8)];
  ok(fa.every((p, i) => p === fb[i]), '6. STARFIELDPLUS\'s own sky is untouched by the beacons');
  B.BEACONS.on = true;
  console.log(`6. the sky: ${said.join('; ')}; STARFIELDPLUS untouched`);
}

if (failed.length > 0) {
  for (const f of failed) console.log(`FAIL ${f}`);
  console.log(`check-starfieldplus-beacons: ${failed.length} of ${held + failed.length} failed${PLANT ? ` (plant ${PLANT})` : ''}`);
  process.exit(1);
}
console.log(`check-starfieldplus-beacons: ${held} claims held${PLANT ? ` (plant ${PLANT})` : ''}`);
