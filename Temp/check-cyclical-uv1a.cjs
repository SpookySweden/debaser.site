/**
 * CYCLICAL UV1a GALAXIES IN THEIR OWN GRAINS, the hook (GALAXY-LIFE 15.2, 16.5; the card's proof): `cyclical/sim.ts`'s crowd draws a
 * shaped galaxy through its stamp (`cyclical/stamps.ts`) in the same oval, through the live ink. The real engine
 * (the universe view at a knot, through Temp/api-lane/bounce-r5/motion-harness.cjs), this lib against BASE: today's own map with the hook
 * taken out at its two lines, so that what differs is the grains alone, whatever else the map has come to draw. (Till 2026-12-25 BASE was
 * `sim.ts` as it stood at 5c687ab9, a hundred changes ago. The last 45 cells between that and today's with the grains off were a black hole's warm rim,
 * which has come little by little since 3a10cd789: with the old rim put back, none. Temp/GRAINS/where-off.cjs --old-rim.) Held:
 *   1. STAMPS OFF is the old picture: with `STAMPS.on` false, frames at zoom 12, 20, 32 and 48 at two moments are BASE's cell for cell;
 *   2. ON, it is there and only in the galaxies: stamps are put down, the picture differs from BASE, and every cell that differs lies
 *      in some galaxy's reach; round a lone stamped galaxy its halo is the oval's own (cell for cell) and its core the core's colour
 *      or white (two tones above the stamp behind it);
 *   3. ITS OWN GALAXY: every stamp put down is the seed the dive enters (`galaxySeed`, worked out here), the look of its kind, a
 *      spiral's dealt arm count, bar and tilt (`armsOf`, the trait's turn), and the kind the dive would make (`specOfDot`, seats apart);
 *   4. THE LIVE INK: every cell a lone stamped galaxy's stamp lights gets the galaxy's own colour for its tone and age (worked out
 *      here from the colour table, its burn and its light), a spiral is read older inside (its core and swell), and the oval's
 *      body is not drawn under it (the cells it leaves dark are not the body's colours);
 *   (A claim that does not hold says RED, and the rest are asked all the same; anything else that stops this is a crash, not a claim.)
 *   5. BY ITSELF ALONE (2026-12-25): in the thickest knots, at rest and while the view pans fast, every galaxy large enough to read and not
 *      edge-on has its grains, however many there are, and none smaller; and NO BLINKING: on a slow roll into the thickest knot no galaxy in view
 *      loses the grains it has, or changes more than once (till then the 64 biggest had them: 7 went back and forth here, on the page up to 18 times);
 *   6. COMING NEAR: rolled in on three knots, every stamp is handed its galaxy's own part (the blend from a plain smudge) and lights about that
 *      share of its cells;
 *   7. NO POP: from zoom 10.5 to 17 a quarter step at a time, no step changes more of the screen than twice BASE's most;
 *   8. COST: the frame at the busiest knot, at zoom 24 and 40, stamps on against BASE (median of 30): printed, and on stays under
 *      1.6 times BASE plus 3 ms.
 * UV1A_LIB names a planted copy of app/lib (Temp/cyclical/uv1a/mutate-uv1a.cjs). Run through heavy-step: node Temp/check-cyclical-uv1a.cjs
 */
process.env.NEXT_PUBLIC_OMEGA_HOME = 'on'; // HOME is switched off on the site (home-switch.ts): held here as it is with the switch on
const assert = require('node:assert/strict');
const { inTime } = require('./speed.cjs');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const ROOT = path.join(__dirname, '..');
const LIB = process.env.UV1A_LIB || path.join(ROOT, 'app', 'lib');
const TMP = path.join(ROOT, 'Temp', 'uv1a-tmp' + (process.env.UV1A_LIB ? '-plant' : ''));
const tsc = path.join(ROOT, 'node_modules', 'typescript', 'bin', 'tsc');

function compile(lib, out) {
  fs.rmSync(out, { recursive: true, force: true });
  const files = ['sim.ts', 'def.ts', 'dive.ts'].map((f) => path.join(lib, 'backdrops', 'cyclical', f));
  const r = spawnSync(process.execPath, [tsc, ...files, '--outDir', out, '--rootDir', lib, '--module', 'commonjs', '--target', 'es2020', '--moduleResolution', 'node', '--skipLibCheck', '--esModuleInterop'], { cwd: ROOT, encoding: 'utf8' });
  assert.ok(fs.existsSync(path.join(out, 'backdrops', 'cyclical', 'sim.js')), `the compile made nothing: ${(r.stdout || '') + (r.stderr || '')}`.slice(0, 700));
}
fs.rmSync(TMP, { recursive: true, force: true });
fs.mkdirSync(TMP, { recursive: true });
const baseLib = path.join(TMP, 'base-lib');
fs.cpSync(path.join(ROOT, 'app', 'lib'), baseLib, { recursive: true });
{
  const f = path.join(baseLib, 'backdrops', 'cyclical', 'sim.ts');
  const text = fs.readFileSync(f, 'utf8');
  // (Its two lines: a galaxy's, and one's the edge of the dark is reaching.)
  const hooks = ['const stamp = ink === null ? null : stampFor(c, j, ink);', 'const stamp = own > 0 ? stampFor(c, j, ink) : null;'];
  assert.ok(hooks.every((hook) => text.split(hook).length === 2), "the hook's two lines are where they were");
  fs.writeFileSync(f, hooks.reduce((now, hook) => now.replace(hook, () => 'const stamp = null as Stamp | null;'), text));
}
const baseOut = path.join(TMP, 'base-out');
const mineOut = path.join(TMP, 'mine-out');
compile(baseLib, baseOut);
compile(LIB, mineOut);
const rel = (o) => path.relative(ROOT, o);
const harness = require(path.join(ROOT, 'Temp', 'api-lane', 'bounce-r5', 'motion-harness.cjs'));
const SIZE = [320, 180];
const CYCLE = 1169;
const hB = harness(rel(baseOut), CYCLE, SIZE);
const hM = harness(rel(mineOut), CYCLE, SIZE);
const lib = (out, f) => require(path.join(out, 'backdrops', 'cyclical', f));
// (ONE BLACK HOLE on, whichever way it ships: what is asked of a hole here is asked of the new one.)
for (const out of [baseOut, mineOut]) lib(out, 'one-hole.js').ONE_HOLE.on = true;
const ST = lib(mineOut, 'stamps.js');
const S = lib(mineOut, 'sim.js');
const G = lib(mineOut, 'galaxies.js');
const L = lib(mineOut, 'layout.js');
const P = lib(mineOut, 'places.js');
const E = require(path.join(mineOut, 'backdrops', 'engine.js'));
// (The dwarfs' sparkle and the galaxies that meet have colours and grains of their own, and checks of their own: off here in both.)
for (const out of [baseOut, mineOut]) {
  lib(out, 'dwarfs.js').DWARFS.on = false;
  lib(out, 'pair-map.js').MEET.on = false;
}
const [W, H] = SIZE;

let claims = 0;
let red = 0;
const ok = (yes, words) => {
  claims += 1;
  if (yes) return;
  red += 1;
  console.log(`RED ${words}`);
};
/** One the rest stands on: without it nothing more can be asked. */
const must = (yes, words) => {
  ok(yes, words);
  if (yes) return;
  console.log(`check-cyclical-uv1a: ${red} of ${claims} claims RED, the rest not asked`);
  process.exit(1);
};
const say = (words) => console.log(`  ${words}`);
const differ = (a, b) => {
  let n = 0;
  for (let i = 0; i < a.length; i += 3) if (a[i] !== b[i] || a[i + 1] !== b[i + 1] || a[i + 2] !== b[i + 2]) n += 1;
  return n;
};
const rgbOf = (frame, i) => frame[i * 3] | (frame[i * 3 + 1] << 8) | (frame[i * 3 + 2] << 16);
const rgbPx = (p) => p & 0xffffff;

/** Both copies to the same moment, the camera at (x, y) zoom z, at rest; `frames` more frames drawn. */
function both(f, x, y, z, frames = 3) {
  const out = [];
  for (const hh of [hB, hM]) {
    hh.at(f);
    const root = hh.state.cosmos.root;
    const to = { ...root.cam, x, y, z };
    Object.assign(root, { cam: { ...to }, camTo: { ...to }, glide: null, roamed: true });
    let px = null;
    for (let k = 0; k < frames; k += 1) px = hh.frame(16);
    out.push(px);
  }
  return out;
}
/** The densest knot: the cell of a 24 by 12 grid over the universe with the most galaxies. */
function knotAt(f) {
  hM.at(f);
  const { rails, cycle } = hM.state.cosmos;
  const n = cycle.matter.n;
  const grid = new Float64Array(24 * 12);
  for (let i = 0; i < n; i += 1) {
    if (rails.matterIn[i] === 1) continue;
    const gx = Math.min(23, Math.max(0, Math.floor((rails.matterX[i] / 1) * 24)));
    const gy = Math.min(11, Math.max(0, Math.floor((rails.matterY[i] / 0.5) * 12)));
    grid[gy * 24 + gx] += 1;
  }
  let best = 0;
  for (let g = 1; g < grid.length; g += 1) if (grid[g] > grid[best]) best = g;
  return { x: ((best % 24) + 0.5) / 24, y: (Math.floor(best / 24) + 0.5) / 24, count: grid[best] };
}

const F1 = 0.35;
const F2 = 0.6;
const knot1 = knotAt(F1);
const knot2 = knotAt(F2);
// (An early moment, its galaxies with fuel left: the busiest knot of the twelve moments cost-uv1a.cjs looks over.)
const F0 = 0.155;
const knot0 = knotAt(F0);
say(`knots: ${JSON.stringify(knot0)} at ${F0}, ${JSON.stringify(knot1)} at ${F1}, ${JSON.stringify(knot2)} at ${F2}`);

/* ------------------------------------------------------------------ 1. off is the old picture */
ST.STAMPS.on = false;
{
  let worst = 0;
  let shaped = 0;
  for (const [f, k] of [[F1, knot1], [F2, knot2]]) {
    for (const z of [12, 20, 32, 48]) {
      const [b, m] = both(f, k.x, k.y, z);
      worst = Math.max(worst, differ(b, m));
      shaped += hM.state.cosmos.crowd.shaped;
    }
  }
  ok(shaped > 0, `1. (the views have shaped galaxies: ${shaped} cells)`);
  ok(worst === 0, `1. STAMPS OFF: the picture is BASE's cell for cell at zoom 12, 20, 32, 48 (most cells apart ${worst})`);
}
ST.STAMPS.on = true;

/* ------------------------------------------------------------------ 2. on: there, and only in the galaxies */
const crowdNow = () => hM.state.cosmos.crowd;
const reachOf = (c, j) => c.r[j] * S.longOf(c.zoom[j]) * S.SMUDGE.halo + 2;
/** Crowd member of dot `dot` drawn whole on the screen with no other galaxy's reach over its own, or -1. */
function loneOf(c, dot) {
  for (let j = 0; j < c.n; j += 1) {
    if (c.dot[j] !== dot) continue;
    const r = reachOf(c, j);
    if (c.x[j] - r < 0 || c.y[j] - r < 0 || c.x[j] + r >= W || c.y[j] + r >= H) continue;
    let alone = true;
    for (let o = 0; alone && o < c.n; o += 1) {
      if (o === j || c.colour[o] === 0) continue;
      alone = Math.hypot(c.x[o] - c.x[j], c.y[o] - c.y[j]) > r + reachOf(c, o);
    }
    if (alone) return j;
  }
  return -1;
}
/** Whether a hole bends what is seen at (`x`, `y`): a galaxy's light comes from elsewhere there (ONE BLACK HOLE, 1 January 2027). */
const OH = lib(mineOut, 'one-hole.js');
const OM = lib(mineOut, 'one-hole-map.js');
const bentAt = (x, y) => OM.LAST.shown.some(({ lenses }) => lenses.some((l) => Math.hypot(x - l.x, y - l.y) <= l.r * OH.BENDS + 1));
let bent = 0;
/** And the galaxies a hole bends, held back from the crowd and laid one by one (`one-hole-deep.ts`): where each stands, and how far it reaches. */
const OD = lib(mineOut, 'one-hole-deep.js');
const { layHeld } = OD;
let held = [];
OD.layHeld = (px, all, i, x, y, off, reach, draw) => { held.push([x, y, reach + 1]); return layHeld(px, all, i, x, y, off, reach, draw); };
const views = [];
{
  let stamped = 0;
  let outside = 0;
  let apart = 0;
  for (const [f, k] of [[F0, knot0], [F1, knot1], [F2, knot2]]) {
    for (const z of [20, 32]) {
      held = [];
      const [b, m] = both(f, k.x, k.y, z);
      const c = crowdNow();
      stamped += c.stamped;
      apart += differ(b, m);
      for (let i = 0; i < W * H; i += 1) {
        if (rgbOf(b, i) === rgbOf(m, i)) continue;
        const x = (i % W) + 0.5;
        const y = Math.floor(i / W) + 0.5;
        let inside = false;
        for (let j = 0; !inside && j < c.n; j += 1) inside = Math.hypot(x - c.x[j], y - c.y[j]) <= reachOf(c, j);
        for (const [hx, hy, reach] of held) inside ||= Math.hypot(x - hx, y - hy) <= reach;
        if (!inside && bentAt(x, y)) bent += 1;
        else if (!inside) outside += 1;
      }
      views.push({ f, k, z, b, m, c: { ...c, pot: Float32Array.from(c.dot.slice(0, c.n), (d) => (d >= 0 ? hM.state.cosmos.rails.potential[d] : 0)), dot: c.dot.slice(0, c.n), x: c.x.slice(0, c.n), y: c.y.slice(0, c.n), r: c.r.slice(0, c.n), zoom: c.zoom.slice(0, c.n), trait: c.trait.slice(0, c.n), colour: c.colour.slice(0, c.n), light: c.light.slice(0, c.n), stampedDots: (c.stampedDots ?? []).slice(0, c.stamped), stampedStamps: (c.stampedStamps ?? []).slice(0, c.stamped) } });
    }
  }
  ok(stamped > 0 && apart > 0, `2. STAMPS ON: galaxies are stamped (${stamped} over four views) and the picture changes (${apart} cells)`);
  ok(outside === 0, `2. and only inside the galaxies: every changed cell is in some galaxy's reach, or where a hole bends a galaxy's light to (${bent}; ${outside} outside)`);
  ok(bent < apart * 0.05, `2. and few are bent there (${bent} of ${apart})`);
}
// A lone stamped galaxy: its halo is the oval's, its core the core's colour.
let lone = null;
// (One with fuel left first, two age steps of it at least, so its older colours are not all the same; else the biggest.)
for (const fuelled of [true, false]) {
  for (const v of views) {
    for (let s = 0; s < v.c.stampedDots.length; s += 1) {
      const j = loneOf(v.c, v.c.stampedDots[s]);
      if (j < 0 || (v.c.trait[j] & 3) === 0 || v.c.zoom[j] < S.SMUDGE.shapeFrom) continue;
      if (fuelled && Math.round(v.c.pot[j] * 31) < 2 * S.STAMP_LOOK.age) continue;
      const size = v.c.r[j] * S.longOf(v.c.zoom[j]);
      if (size >= 6 && (lone === null || size > lone.size)) lone = { v, j, stamp: v.c.stampedStamps[s], dot: v.c.stampedDots[s], size };
    }
  }
  if (lone !== null) break;
}
must(lone !== null, '2. (a lone, fully shaped stamped galaxy at least 6 cells long is in view)');
{
  const { v, j } = lone;
  const c = v.c;
  const trait = c.trait[j];
  const kind = trait & 3;
  const long = S.longOf(c.zoom[j]);
  const a = kind === 1 ? c.r[j] * long : c.r[j];
  const bb = kind === 1 ? c.r[j] * S.SMUDGE.flat : c.r[j];
  const angle = (((trait >> 3) & 31) * Math.PI) / 32;
  const halo = kind === 0 ? 1 : S.SMUDGE.halo;
  let ring = 0;
  let ringApart = 0;
  let core = 0;
  let coreWrong = 0;
  const coreColour = rgbPx(E.mix(c.colour[j], E.pixel(255, 255, 255), S.SMUDGE.core));
  const across = a >= 7 ? 3 : a >= 3.5 ? 2 : 1;
  const ix = Math.floor(c.x[j]) - ((across - 1) >> 1);
  const iy = Math.floor(c.y[j]) - ((across - 1) >> 1);
  for (let y = 0; y < H; y += 1) {
    for (let x = 0; x < W; x += 1) {
      const dx = x + 0.5 - c.x[j];
      const dy = y + 0.5 - c.y[j];
      const u = (dx * Math.cos(angle) + dy * Math.sin(angle)) / a;
      const w2 = (dy * Math.cos(angle) - dx * Math.sin(angle)) / bb;
      const q = u * u + w2 * w2;
      const i = y * W + x;
      if (q >= 1.2 && q < halo * halo * 0.92) {
        ring += 1;
        if (rgbOf(v.b, i) !== rgbOf(v.m, i)) ringApart += 1;
      }
      if (kind !== 0 && x >= ix && x < ix + across && y >= iy && y < iy + across) {
        core += 1;
        const p = rgbOf(v.m, i);
        const heart = (trait & 4) !== 0 && x === Math.floor(c.x[j]) && y === Math.floor(c.y[j]);
        if (!heart && p !== coreColour && p !== 0xffffff) coreWrong += 1;
      }
    }
  }
  say(`lone: dot ${lone.dot}, kind ${kind}, ${a.toFixed(1)} cells long, ring ${ring} (${ringApart} apart), core ${core} (${coreWrong} neither the core's colour nor white)`);
  ok(ring > 10 && ringApart === 0, `2. its halo is the oval's own, cell for cell (${ringApart} of ${ring} ring cells apart)`);
  ok(kind === 0 || (core > 0 && coreWrong === 0), `2. and its core is the core's colour or white, drawn over the stamp (${coreWrong} of ${core} neither)`);
}

/* ------------------------------------------------------------------ 3. its own galaxy */
{
  let seen = 0;
  let wrong = [];
  let spirals = 0;
  let seats = 0;
  for (const v of views) {
    const { cycle, u, n } = hM.state.cosmos;
    const places = P.placesOf(cycle);
    for (let s = 0; s < v.c.stampedDots.length; s += 1) {
      const dot = v.c.stampedDots[s];
      const stamp = v.c.stampedStamps[s];
      let trait = 0;
      for (let j = 0; j < v.c.dot.length; j += 1) if (v.c.dot[j] === dot) trait = v.c.trait[j];
      const kind = P.KIND_IDS[trait & 3];
      const seed = G.galaxySeed(u, n, cycle.matter, dot);
      seen += 1;
      if (stamp.seed !== seed) wrong.push(`seed ${stamp.seed} for ${seed}`);
      if (stamp.look !== ST.lookOf(kind)) wrong.push(`look ${stamp.look} for ${kind}`);
      const patch = P.patchIndexOf(cycle.matter.qx[dot], cycle.matter.qy[dot]);
      if (places.seat[patch] >= 0) seats += 1;
      else if (G.specOfDot(cycle, cycle.matter, dot, seed).kind !== kind) wrong.push(`the dive makes a ${G.specOfDot(cycle, cycle.matter, dot, seed).kind} of a ${kind}`);
      if (kind === 'spiral') {
        spirals += 1;
        const arms = L.armsOf('spiral', seed);
        if (stamp.arms !== arms.arms || stamp.bar !== arms.bar > 0) wrong.push(`arms ${stamp.arms}/${stamp.bar} for ${arms.arms}/${arms.bar > 0}`);
        const step = (trait >> 3) & 31;
        if (Math.abs(stamp.tilt - (step * Math.PI) / 32) > 1e-9) wrong.push(`tilt ${stamp.tilt} for step ${step}`);
      }
    }
    // (The views read the cosmos as it is now: the last moment drawn. Each view's dots are read at its own moment.)
  }
  say(`stamps: ${seen} put down (${spirals} spirals, ${seats} on seats); wrong: ${wrong.slice(0, 4).join('; ')}`);
  ok(seen > 0 && spirals > 0, `3. (spirals were stamped: ${spirals})`);
  ok(wrong.length === 0, `3. ITS OWN GALAXY: every stamp is the dive's seed, look, kind, arms, bar and tilt (${wrong.length} wrong: ${wrong.slice(0, 3).join('; ')})`);
}

/* ------------------------------------------------------------------ 4. the live ink */
{
  // The lone galaxy again, at its own moment, with stampAt watched: every cell its stamp lights asks the ink for (tone, shift); the
  // colour it gets must be the galaxy's own, worked out here from the colour table (its fuel step aged by shift, its burn, its light).
  const { v, j, dot } = lone;
  const real = ST.stampAt;
  const asked = [];
  let litCells = 0;
  let litAt = new Set();
  ST.stampAt = (pixels, w, h, cx, cy, stamp, cells, ink, young, part) => {
    if (Math.abs(cx - v.c.x[j]) > 1e-3 || Math.abs(cy - v.c.y[j]) > 1e-3) return real(pixels, w, h, cx, cy, stamp, cells, ink, young, part);
    const before = pixels.slice();
    asked.length = 0;
    const n = real(pixels, w, h, cx, cy, stamp, cells, (t, s) => {
      const p = ink(t, s);
      asked.push([t, s, p]);
      return p;
    }, young, part);
    litCells = n;
    litAt = new Set();
    for (let i = 0; i < pixels.length; i += 1) if (pixels[i] !== before[i]) litAt.add(i);
    return n;
  };
  let now;
  try {
    now = both(v.f, v.k.x, v.k.y, v.z)[1];
  } finally {
    ST.stampAt = real;
  }
  const cosmos = hM.state.cosmos;
  const { rails } = cosmos;
  const lut = cosmos.matterLut;
  const k = Math.round(rails.potential[dot] * 31);
  const m = Math.round(Math.min(1, Math.sqrt(rails.friction[dot] / 0.6)) * 7);
  const light = v.c.light[j];
  const floor = cosmos.ground === 0 ? E.pixel(0, 0, 0) : cosmos.ground;
  const lit = (ink) => (light < 0 ? ink : light < 1 ? E.mix(floor, ink, light) : E.shade(ink, Math.min(light, 255 / Math.max(1, ink & 255, (ink >>> 8) & 255, (ink >>> 16) & 255))));
  const want = (t, s) => {
    const base = lit(lut[Math.min(31, Math.max(0, k - s * S.STAMP_LOOK.age)) * 8 + m]);
    return t === 1 ? base : E.mix(base, E.pixel(255, 255, 255), t === 2 ? S.SMUDGE.middle : S.STAMP_LOOK.bright);
  };
  const wrong = asked.filter(([t, s, p]) => rgbPx(p) !== rgbPx(want(t, s)));
  const shifts = [...new Set(asked.map((q) => q[1]))].sort();
  say(`ink: fuel step ${k}, burn step ${m}, light ${light}; ${asked.length} cells asked (${litCells} lit), shifts ${shifts}; ${wrong.length} wrong${wrong.length ? `: ${wrong.slice(0, 3).map(([t, s, p]) => `${t}/${s} ${rgbPx(p).toString(16)} for ${rgbPx(want(t, s)).toString(16)}`)}` : ''}`);
  ok(asked.length > 20 && asked.length === litCells, `4. (the lone galaxy's stamp lit ${litCells} cells)`);
  ok(wrong.length === 0, `4. THE LIVE INK: every cell is the galaxy's own colour, its fuel aged by the cell's shift, its burn and light (${wrong.length} of ${asked.length} not)`);
  const kind = v.c.trait[j] & 3;
  ok(kind !== 1 || shifts.some((s) => s > 0), `4. and a spiral is read older inside, its core and swell (shifts ${shifts})`);
  // Under the stamp, no body: the oval's unlit cells, the core's aside, are not its edge or middle colour.
  const c = v.c;
  const edge = rgbPx(c.colour[j]);
  const middle = rgbPx(E.mix(c.colour[j], E.pixel(255, 255, 255), S.SMUDGE.middle));
  const a = kind === 1 ? c.r[j] * S.longOf(c.zoom[j]) : c.r[j];
  const bb = kind === 1 ? c.r[j] * S.SMUDGE.flat : c.r[j];
  const angle = (((c.trait[j] >> 3) & 31) * Math.PI) / 32;
  const across = a >= 7 ? 3 : a >= 3.5 ? 2 : 1;
  const ix = Math.floor(c.x[j]) - ((across - 1) >> 1);
  const iy = Math.floor(c.y[j]) - ((across - 1) >> 1);
  let dark = 0;
  let bodyCells = 0;
  for (let y = 0; y < H; y += 1) {
    for (let x = 0; x < W; x += 1) {
      const dx = x + 0.5 - c.x[j];
      const dy = y + 0.5 - c.y[j];
      const u = (dx * Math.cos(angle) + dy * Math.sin(angle)) / a;
      const w2 = (dy * Math.cos(angle) - dx * Math.sin(angle)) / bb;
      if (u * u + w2 * w2 >= 0.95) continue;
      const i = y * W + x;
      if (litAt.has(i) || (x >= ix - 1 && x <= ix + across && y >= iy - 1 && y <= iy + across)) continue;
      dark += 1;
      const p = rgbOf(now, i);
      if (p === edge || p === middle) bodyCells += 1;
    }
  }
  say(`under the stamp: ${dark} oval cells it leaves dark, ${bodyCells} of them the body's colour`);
  ok(dark > 10 && bodyCells <= dark * 0.05, `4. and no body under the stamp: of the ${dark} oval cells it leaves dark, ${bodyCells} are the body's colour`);
}

/* ------------------------------------------------------------------ 5. by itself alone */
{
  const sizeOf = (c, j) => ((c.trait[j] & 3) === 1 ? c.r[j] * S.longOf(c.zoom[j]) : c.r[j]);
  /** Of the crowd as it was last drawn: how many should have their grains, how many of those have not, and how many have that should not. */
  const asked = () => {
    const c = crowdNow();
    const on = new Set((c.stampedDots ?? []).slice(0, c.stamped));
    let [should, without, wrongly] = [0, 0, 0];
    for (let j = 0; j < c.n; j += 1) {
      if (c.dot[j] < 0 || c.colour[j] === 0 || j === c.stood || S.goingNow(hM.state.cosmos, c.dot[j]).shown < 1) continue;
      const spiral = (c.trait[j] & 3) === 1;
      // (A giant or a dwarf is drawn sun by sun, `giants.ts`, from a smaller size on: it needs no arms to be told apart.)
      const yes = sizeOf(c, j) >= (spiral ? ST.STAMPS.least : S.SWARM_FROM) && !(spiral && S.SMUDGE.flat / S.longOf(c.zoom[j]) < ST.STAMPS.edgeOn);
      if (yes) should += 1;
      if (yes && !on.has(c.dot[j])) without += 1;
      if (!yes && on.has(c.dot[j])) wrongly += 1;
    }
    return { should, without, wrongly };
  };
  const seen = { most: 0, without: 0, wrongly: 0 };
  const note = (a) => Object.assign(seen, { most: Math.max(seen.most, a.should), without: seen.without + a.without, wrongly: seen.wrongly + a.wrongly });
  for (const [f, k] of [[F0, knot0], [F1, knot1], [F2, knot2]]) for (const z of [16, 32, 48]) {
    both(f, k.x, k.y, z);
    note(asked());
  }
  say(`by itself: up to ${seen.most} galaxies at once that should have grains; ${seen.without} without, ${seen.wrongly} that should not`);
  ok(seen.most > 150 && seen.without === 0, `5. BY ITSELF ALONE: in a thick knot every galaxy large enough has its grains (up to ${seen.most} at once; ${seen.without} without)`);
  ok(seen.wrongly === 0, `5. and none too small to read or edge-on has (${seen.wrongly})`);
  // A fast pan: the camera a twentieth of the screen a frame.
  hM.at(F1);
  const root = hM.state.cosmos.root;
  const z = 32;
  let to = { ...root.cam, x: knot1.x, y: knot1.y, z };
  Object.assign(root, { cam: { ...to }, camTo: { ...to }, glide: null, roamed: true });
  hM.frame(16);
  let panned = 0;
  let bare = 0;
  for (let k = 0; k < 6; k += 1) {
    to = { ...to, x: to.x + 1 / (z * 20) };
    Object.assign(root, { cam: { ...to }, camTo: { ...to } });
    hM.frame(16);
    const a = asked();
    panned += a.should;
    bare += a.without;
  }
  ok(panned > 100 && bare === 0, `5. nor does a fast pan take them away (${bare} of ${panned} without)`);
  // No blinking: over a slow roll in at the busiest knot no galaxy in view loses its grains, and none goes between its oval and them more than once.
  {
    const was = new Map();
    const flips = new Map();
    let lost = 0;
    hM.at(F0);
    let roll = { ...hM.state.cosmos.root.cam, x: knot0.x, y: knot0.y, z: 22 };
    Object.assign(hM.state.cosmos.root, { cam: { ...roll }, camTo: { ...roll }, glide: null, roamed: true });
    hM.frame(16);
    for (let k = 0; k < 240; k += 1) {
      roll = { ...roll, z: roll.z * 1.004 };
      Object.assign(hM.state.cosmos.root, { cam: { ...roll }, camTo: { ...roll } });
      hM.frame(16);
      const cr = crowdNow();
      const now = new Set((cr.stampedDots ?? []).slice(0, cr.stamped));
      const here = new Set();
      for (let j = 0; j < cr.n; j += 1) {
        const d = cr.dot[j];
        // (Not the one whose own sky takes the oval's place, nor one the edge of the dark is reaching: those go for a reason of their own.)
        if (d < 0 || cr.colour[j] === 0 || j === cr.stood || S.goingNow(hM.state.cosmos, d).shown < 1) continue;
        here.add(d);
        const on = now.has(d);
        if (was.has(d) && was.get(d) !== on) flips.set(d, (flips.get(d) ?? 0) + 1);
        if (was.get(d) === true && !on) lost += 1;
        was.set(d, on);
      }
      for (const d of [...was.keys()]) if (!here.has(d)) was.delete(d);
    }
    const most2 = Math.max(0, ...flips.values());
    const blinkers = [...flips.values()].filter((n) => n > 1).length;
    say(`slow roll (240 frames, zoom 22 to ${roll.z.toFixed(1)}): ${flips.size} galaxies changed, ${blinkers} more than once (the most ${most2}), ${lost} times grains were lost`);
    ok(flips.size > 20 && blinkers === 0 && lost === 0, `5. NO BLINKING: over a slow roll in no galaxy loses the grains it has, or changes more than once (${lost} times lost; ${blinkers} of ${flips.size} more than once, the most ${most2} times)`);
  }
}

/* ------------------------------------------------------------------ 6. coming near, grain by grain */
{
  // At a zoom where galaxies blend from plain smudges into their shapes, stampAt watched: what part each stamp is handed, and how many
  // of its cells it lights against the whole stamp's.
  const real = ST.stampAt;
  const calls = [];
  const watched = (pixels, w, h, cx, cy, stamp, cells, ink, young, part) => {
    const n = real(pixels, w, h, cx, cy, stamp, cells, ink, young, part);
    calls.push({ cx, cy, part, n, full: real(new Uint32Array(w * h), w, h, cx, cy, stamp, cells, ink, young, 1) });
    return n;
  };
  let checked = 0;
  const wrongPart = [];
  let blended = 0;
  const offShare = [];
  // (Each galaxy has a zoom of its own, by its depth: rolled in on, one after the other comes through the blend. Which moments and knots have some
  // is the map's: asked of three knots, five ways in.)
  for (const [f, k, zoom] of [[F0, knot0], [F1, knot1], [F2, knot2]].flatMap(([a, b]) => [13.5, 16, 19, 22, 26].map((z) => [a, b, z]))) {
    calls.length = 0;
    ST.stampAt = watched;
    try {
      both(f, k.x, k.y, zoom);
    } finally {
      ST.stampAt = real;
    }
    const c = crowdNow();
    for (const call of calls) {
      let j = -1;
      for (let q = 0; q < c.n && j < 0; q += 1) if (Math.abs(c.x[q] - call.cx) < 1e-3 && Math.abs(c.y[q] - call.cy) < 1e-3) j = q;
      // (Not one the edge of the dark is reaching: its part is the drawing in's, check-omega-drawing-in's.)
      if (j < 0 || j === c.stood || S.goingNow(hM.state.cosmos, c.dot[j]).shown < 1) continue;
      const z = c.zoom[j];
      const want = z >= S.SMUDGE.shapeFrom ? 1 : (z - S.SMUDGE.blend) / (S.SMUDGE.shapeFrom - S.SMUDGE.blend);
      checked += 1;
      if (call.part === undefined || Math.abs(call.part - want) > 1e-6) wrongPart.push(`${call.part} for ${want.toFixed(3)}`);
      if (want < 0.9 && call.full >= 16) {
        blended += 1;
        if (Math.abs(call.n / call.full - want) > 0.25) offShare.push(`${call.n} of ${call.full} at ${want.toFixed(2)}`);
      }
    }
  }
  say(`blending: ${checked} stamps matched, ${blended} part-shown with 16 cells or more; part wrong ${wrongPart.slice(0, 3)}; share off ${offShare.slice(0, 3)}`);
  ok(checked >= 50 && wrongPart.length === 0, `6. COMING NEAR: every stamp is handed its galaxy's own part (${wrongPart.length} of ${checked} not: ${wrongPart.slice(0, 3)})`);
  ok(blended >= 12 && offShare.length === 0, `6. and lights about that share of its cells (${offShare.length} of ${blended} off by more than a quarter: ${offShare.slice(0, 3)})`);
}

/* ------------------------------------------------------------------ 7. no pop */
{
  let worstB = 0;
  let worstM = 0;
  let at = 0;
  const step = (hh, z) => {
    const root = hh.state.cosmos.root;
    const to = { ...root.cam, z };
    Object.assign(root, { cam: { ...to }, camTo: { ...to }, glide: null });
    return hh.frame(16);
  };
  both(F1, knot1.x, knot1.y, 10.5, 2);
  let pb = step(hB, 10.5);
  let pm = step(hM, 10.5);
  for (let z = 10.75; z <= 17; z += 0.25) {
    const b = step(hB, z);
    const m = step(hM, z);
    worstB = Math.max(worstB, differ(pb, b));
    const dm = differ(pm, m);
    if (dm > worstM) {
      worstM = dm;
      at = z;
    }
    pb = b;
    pm = m;
  }
  say(`zoom steps: BASE's most ${worstB}, stamps' most ${worstM} (at ${at})`);
  ok(worstM <= 2 * worstB, `7. NO POP coming near: no quarter step changes more than twice BASE's most (${worstM} against ${worstB}, at zoom ${at})`);
}

/* ------------------------------------------------------------------ 8. cost */
{
  const timed = (hh, z) => {
    const root = hh.state.cosmos.root;
    const to = { ...root.cam, x: knot1.x, y: knot1.y, z };
    Object.assign(root, { cam: { ...to }, camTo: { ...to }, glide: null, roamed: true });
    hh.frame(16);
    hh.frame(16);
    const ms = [];
    for (let k = 0; k < 30; k += 1) {
      const t0 = process.hrtime.bigint();
      hh.frame(0);
      ms.push(Number(process.hrtime.bigint() - t0) / 1e6);
    }
    ms.sort((p, q) => p - q);
    return ms[15];
  };
  hB.at(F1);
  hM.at(F1);
  const line = [];
  let fair = true;
  for (const z of [24, 40]) {
    const b = timed(hB, z);
    const m = timed(hM, z);
    line.push(`zoom ${z}: BASE ${b.toFixed(2)} ms, stamps ${m.toFixed(2)} ms (${crowdNow().stamped} stamped)`);
    if (!(m <= 1.6 * b + 3)) fair = false;
  }
  say(`cost at the busiest knot: ${line.join('; ')}`);
  ok(inTime(fair), `8. COST: stamps under 1.6 times BASE plus 3 ms (${line.join('; ')})`);
}

console.log(red === 0 ? `check-cyclical-uv1a: ${claims} claims passed` : `check-cyclical-uv1a: ${red} of ${claims} claims RED`);
process.exit(red === 0 ? 0 : 1);
