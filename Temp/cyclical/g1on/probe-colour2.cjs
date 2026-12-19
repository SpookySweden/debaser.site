/**
 * CYCLICAL OMEGA: TRUE COLOUR (Luke, 2026-12-11: "the lods also need some work because some planets and stars are changing
 * colour entirely at a distance, its okay sometimes for that to happen tho, like yellow to white"). A sun, a planet and a moon
 * keep one colour at every distance: its hue stays in its family, it may only pale, brighten or darken.
 *
 * Real systems of four galaxies (HOME, a spiral, a giant, a dwarf; young and old) are drawn by the sky itself at every stage,
 * from farthest to closest and back out (a distant star, SPARK, HALO, one dot, the small disc, close up, met from orbit, in
 * the air), each body's colour read off the picture, and the hue of every stage held against every other's, in each of
 * COLOURS' sets. A world of many colours blends to grey, so its colour from afar must also be a fair share of what it is close
 * up (`shareOf`). Then a planet set loose, and a system (sun, planets, moons) taken off its rails by EDIT.
 *
 * THE LIMIT (`MOST_TURN`): 48 degrees of hue in OKLCH, where evenly coloured steps look even. The site's dyes that people call by
 * different names lie 50 or more apart there (red 22, orange 60, yellow 110, green 145, cyan 195, blue 265, purple 310, pink 355);
 * orange to yellow is 45 to 50 at its worst and is Luke's own "yellow to white" kind of change, blue to green or red to
 * purple is 80 and more. A colour paler than `GREY` has no hue to speak of (white, grey, ash) and matches anything: that is
 * what paling is. Reads are averaged over the body's lit cells, at full brightness, so dimming and shading count for nothing.
 * A planet's close-up (sea, land and cloud together) counts only where its blend is clearly coloured (`CLEAR`), and every
 * planet is read at THE FOUR TURNS (`EXTRAS`: turned a further quarter at a time), so the side it shows can't decide it.
 *
 * `node Temp/check-cyclical-true-colour.cjs --measure` prints every break's table and fails nothing.
 *
 * Compiled fresh on every run:
 *   npx tsc app/lib/backdrops/cyclical/dive.ts app/lib/backdrops/cyclical/def.ts app/lib/backdrops/cyclical/edit-live.ts app/lib/backdrops/starfieldplus/def.ts app/lib/backdrops/knobs.ts app/lib/backdrops/engine.ts app/lib/ui/themes.ts --outDir Temp/cyclical-true-colour-out --rootDir app/lib --module commonjs --target es2020 --moduleResolution node --skipLibCheck --esModuleInterop --strict
 */
const assert = require('node:assert/strict');
const path = require('node:path');

// TRUE_COLOUR_OUT: only for the before-and-after sheet and the plants, never set by `npm run checks`.
const ROOT = path.join(__dirname, '..', '..', 'cyclical-true-colour-out');
const at = (file) => require(path.join(ROOT, 'backdrops', file));
// A planet's own colour is read with the suns' glow off (bloom.ts). The glow is drawn on the empty sky and the faint stars and is kept
// off every planet and moon (sim.ts, `BLOOM_DOTS`, 2026-12-11: it once tinted a one-cell planet's own dot from blue to purple, and the
// mend is held by Temp/OMEGA-GRAND/true-colour-suns.cjs, which reads the planet's own cell); but a one-cell dot is read together with
// the cells beside it, and those carry the sky's glow (orange beside a blue planet), which is not the planet's colour. Portrait and
// grand read it the same way.
at('starfieldplus/bloom.js').BLOOM.on = false;
const O = at('cyclical/dive.js');
const G = at('cyclical/galaxies.js');
const PL = at('cyclical/places.js');
const ST = at('starfieldplus/sim.js');
const U = at('starfieldplus/universe.js');
const P = at('starfieldplus/powers.js');
const K = at('knobs.js');
const EL = at('cyclical/edit-live.js');
// (Not in code from before it: the red proof.)
const TC = (() => { try { return at('starfieldplus/true-colour.js'); } catch { return null; } })();
const GL = at('starfieldplus/terrain/globe.js');
const E = at('engine.js');
const { CYCLICAL_DEF } = at('cyclical/def.js');
const { DYES } = require(path.join(ROOT, 'ui/themes.js'));
// THE FOUR TURNS: the sky asks TURNS for each planet's frame (sim.ts reads `planetFrame` off the module each time); here it is
// turned a further `extra` round the planet's own axis (its frame's middle row): longitude 0 (the first row) toward the third,
// the third made square to both again. Only the frame paints the colours read here (closeup.ts and the terrain take it in place
// of `spin`). (Not in code from before TURNS: one turn, as it was.)
const TU = (() => { try { return at('starfieldplus/turns.js'); } catch { return null; } })();
let extra = 0;
if (TU !== null && typeof TU.planetFrame === 'function') {
  const frameOf = TU.planetFrame;
  TU.planetFrame = (out, i, ...rest) => {
    const turned = frameOf(out, i, ...rest);
    if (extra === 0) return turned;
    const [c, s] = [Math.cos(extra), Math.sin(extra)];
    for (let n = 0; n < 3; n += 1) out[i + n] = out[i + n] * c + out[i + 6 + n] * s;
    out[i + 6] = out[i + 1] * out[i + 5] - out[i + 2] * out[i + 4];
    out[i + 7] = out[i + 2] * out[i + 3] - out[i] * out[i + 5];
    out[i + 8] = out[i] * out[i + 4] - out[i + 1] * out[i + 3];
    return turned + extra;
  };
}

const MEASURE = process.argv.includes('--measure');
const MOST_TURN = 48;
const GREY = 0.07;
/**
 * A planet close up or met from orbit shows its sea, its land and its clouds together, and their blend is nearly grey: its hue
 * counts only where the blend is clearly coloured. (coordinator-1211, 2026-12-12: "a planet showing its green continent close up
 * is right, not a fault". Under TURNS a world turns its own side to the camera: a blue world's blend over its green continent
 * read 144/0.07 against its 264/0.18 from afar, and every such close-up read 0.07 to 0.09, where its far dot reads 0.15 to 0.19.)
 * A real flip is a clearly coloured close-up of another colour (the code from before TRUE COLOUR: a pink dot, a green world).
 */
const CLEAR = 0.1;
/** THE FOUR TURNS: every planet turned a further quarter at a time (radians), so the side it shows the camera can't decide it. */
const EXTRAS = [0, Math.PI / 2, Math.PI, (3 * Math.PI) / 2];
/**
 * The least of a close-up's coloured cells that are its colour from afar: a fifth, about what a blue world's forests are. All
 * round: the mean of a planet's least at THE FOUR TURNS (one side alone may be its continent).
 */
const LEAST_SHARE = 0.2;
const W = 176;
const H = 112;

/* ------------------------------------------------------------------ colour */
const linear = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
/** A linear colour at full brightness, as OKLCH's chroma and hue (degrees). */
function hueOf([r, g, b]) {
  const top = Math.max(r, g, b);
  if (!(top > 0)) return null;
  [r, g, b] = [r / top, g / top, b / top];
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  return { c: Math.hypot(A, B), h: ((Math.atan2(B, A) * 180) / Math.PI + 360) % 360, rgb: [r, g, b] };
}
const channels = (p) => [p & 255, (p >>> 8) & 255, (p >>> 16) & 255];
/** The average colour of some cells (their light, as the eye blends them from afar), leaving out the unlit ones. */
function blend(cells) {
  const most = Math.max(0, ...cells.map((p) => Math.max(...channels(p))));
  const lit = cells.filter((p) => Math.max(...channels(p)) >= most * 0.35);
  if (lit.length === 0 || most < 12) return null;
  const sum = [0, 0, 0];
  for (const p of lit) channels(p).forEach((v, n) => (sum[n] += linear(v / 255)));
  return hueOf(sum.map((v) => v / lit.length));
}
/** How far apart two colours' hues are, in degrees; 0 where either is too pale to have one. */
const turn = (a, b) => (a === null || b === null || a.c < GREY || b.c < GREY ? 0 : Math.abs(((a.h - b.h + 540) % 360) - 180));
const words = (q) => (q === null ? 'dark' : `${q.c < GREY ? 'grey' : Math.round(q.h)}/${q.c.toFixed(2)}`);

const kebab = (name) => name.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);
const all = Object.fromEntries(Object.entries(DYES).map(([name, hex]) => [kebab(name), E.pixelFromHex(hex)]));
const palette = Object.fromEntries(E.DYES.map((name) => [name, all[name]]));
for (const name of E.DYES) assert.ok(typeof palette[name] === 'number', `the dye ${name}`);

/* ------------------------------------------------------------------ the sky, with one body in it */
const BARE = { stars: 0, galaxy: 0, nebulae: 0, moments: 0, dust: 0, holes: 0, flybys: 0, drift: 0, spin: 0, twinkle: 0, afterglow: 0, dustlight: 0, crowd: 0, orbits: 0, moons: false, time: 0, size: 5 };
const env = (ground = 0) => ({ w: W, h: H, pointer: null, solids: [], random: () => 0.5, ground, still: true });
// (NEBULAE left OMEGA's window with LIVING SKY part 2, so parsing drops it and the sky's default would draw: set here.)
const values = (changes) => ({ ...K.parseValues(CYCLICAL_DEF, { ...BARE, ...changes }), nebulae: 0 });

/**
 * System `k` of galaxy `seed`, alone: every other gone, and of its planets only `only` near (-1: none). With a planet, its sun
 * is a pinprick: a planet is often inside its sun's flames, whose colour over it is the sun's, not its own.
 */
function alone(galaxy, k, only, e) {
  const sky = O.galaxyOf(galaxy.seed, e, galaxy.age);
  sky.portrait = null;
  sky.holes = [];
  sky.holesBorn = [];
  sky.systems = sky.systems.map((s, n) => (n !== k ? s : { ...s, radius: only < 0 ? s.radius : 0.02, planets: s.planets.map((p, m) => (m === only ? p : { ...p, a: 1e6 })) }));
  for (let n = 0; n < sky.systems.length; n += 1) if (n !== k) sky.sb.how[n] = P.GONE;
  return sky;
}
const seen = { sx: 0, sy: 0, depth: 0 };
const pixels = new Uint32Array(W * H);
const spot = { x: 0, y: 0, z: 0 };

function stand(sky, v, e, zoom, frames = 1) {
  sky.visit.arrive = 1;
  for (let n = 0; n < frames; n += 1) {
    sky.visit.zoom = sky.visit.shown = zoom;
    sky.visit.swing = 0;
    ST.stepStars(sky, v, e);
  }
  sky.visit.zoom = sky.visit.shown = zoom;
  ST.renderStars(sky, v, pixels, palette, e);
}
/**
 * The cells in a ring round a spot on the screen. `others`: where the other suns of its pair were drawn (TWO SUNS, `pairDrawn`):
 * a cell nearer one of them than this spot is that sun's, not this one's (a tie stays this one's, so another sun drawn over
 * it still counts against it).
 */
function within(cx, cy, r0, r1, others = []) {
  const out = [];
  for (let y = Math.max(0, Math.floor(cy - r1)); y <= Math.min(H - 1, Math.ceil(cy + r1)); y += 1)
    for (let x = Math.max(0, Math.floor(cx - r1)); x <= Math.min(W - 1, Math.ceil(cx + r1)); x += 1) {
      const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy);
      if (others.some(([, ox, oy]) => Math.hypot(x + 0.5 - ox, y + 0.5 - oy) < d)) continue;
      if (d >= r0 && d <= r1 && pixels[y * W + x] !== 0) out.push(pixels[y * W + x]);
    }
  return out;
}

/** A sun's colour at every stage: rolled in from the galaxy's far end to its face, then out again. */
function sunStages(galaxy, k, v, e) {
  const sky = alone(galaxy, k, -1, e);
  const system = sky.systems[k];
  ST.goTo(sky, k, v);
  stand(sky, v, e, 1, 2);
  const steps = [];
  for (let z = Math.min(400, ST.zoomMost(sky, sky.visit, v)); z > 0.2; z *= 0.72) steps.push(z);
  steps.push(0.2);
  const out = [];
  const read = (z, way) => {
    stand(sky, v, e, z);
    U.project(sky.camera, system.x, system.y, system.z, W, H, seen);
    const r = (system.radius * 3 * sky.camera.focal) / seen.depth;
    // TWO SUNS: a dealt pair's other suns are drawn beside it (a far cell, a disc on its rail): their cells are theirs.
    const others = typeof ST.pairDrawn === 'function' ? ST.pairDrawn().filter(([pk]) => pk === k) : [];
    if (r < 1.2) {
      out.push({ stage: `${way} ${seen.depth > 1100 * sky.span ? 'distant' : 'dot'} ${seen.depth.toFixed(0)}`, q: blend(within(seen.sx, seen.sy, 0, 1.2, others)) });
    } else out.push({ stage: `${way} ${r > 8 ? 'close' : 'disc'} r${r.toFixed(1)}`, q: blend(within(seen.sx, seen.sy, 0, r, others)) });
    if (r > 10 && r < 60) out.push({ stage: `${way} its flames r${r.toFixed(1)}`, q: blend(within(seen.sx, seen.sy, r * 1.04, r * 1.3, others)) });
  };
  for (const z of steps) read(z, 'in');
  for (const z of [...steps].reverse()) read(z, 'out');
  return out;
}

/** A planet's (or with `moon`, its first moon's) colour at every stage: from its sun's far zooms, then followed to the ground, and back. */
function planetStages(galaxy, k, p, v, e) {
  const sky = alone(galaxy, k, p, e);
  const system = sky.systems[k];
  const planet = system.planets[p];
  const out = [];
  const read = (way, z, frames) => {
    stand(sky, v, e, z, frames);
    U.placeOnOrbit(planet, ST.simTime(sky), spot);
    const followed = sky.visit.planet >= 0;
    U.project(sky.camera, system.x + spot.x, system.y + spot.y, system.z + spot.z, W, H, seen);
    const { sx, sy, depth } = seen;
    const r = (planet.radius * 3 * sky.camera.focal) / depth;
    if (!followed) {
      // A dot out beside its sun: the cell it is in (or the next), never the sun's.
      U.project(sky.camera, system.x, system.y, system.z, W, H, seen);
      const sunR = Math.max(1.6, (system.radius * 3 * sky.camera.focal) / seen.depth);
      if (Math.hypot(sx - seen.sx, sy - seen.sy) < sunR * 2.2 + 2.5 + r || sx < 2 || sy < 2 || sx > W - 2 || sy > H - 2) return;
      const halo = (system.reach * sky.camera.focal) / depth < 2.5;
      out.push({ stage: `${way} ${halo ? 'halo' : r < 0.9 ? 'dot' : 'disc'} ${depth.toFixed(0)}`, q: blend(within(sx, sy, 0, Math.max(1.1, r))) });
      return;
    }
    const away = Math.hypot(system.x + spot.x - sky.camera.x, system.y + spot.y - sky.camera.y, system.z + spot.z - sky.camera.z) / (planet.radius * 3);
    const big = away < 2.4 ? H / 2 : Math.max(1.1, r);
    const cells = within(sx, sy, 0, big);
    out.push({ ...(r > 5 ? { cells } : {}), stage: `${way} ${r > 5 ? (away < 2.4 ? 'orbit' : 'close') : 'disc'} r${r.toFixed(1)}`, q: blend(cells) });
  };
  ST.goTo(sky, k, v);
  stand(sky, v, e, 1, 2);
  const far = [12, 8, 5, 3, 2, 1.4, 1];
  for (const z of far) read('in', z, 1);
  ST.goTo(sky, k, v, p);
  stand(sky, v, e, 1, 2);
  const least = ST.zoomLeast(sky, sky.visit, v);
  const near = [6, 4, 2.5, 1.6, 1.1, 0.8, 0.55];
  for (const z of near) read('in', z, 2);
  if (least < 0.4) read('in', Math.max(least * 1.6, 0.3), 12);
  for (const z of [...near].reverse()) read('out', z, 2);
  ST.goTo(sky, k, v);
  stand(sky, v, e, 1, 2);
  for (const z of [...far].reverse()) read('out', z, 1);
  return out;
}

/** The two stages of a body whose hues are farthest apart (`planet`: its close-ups count only clearly coloured, `CLEAR`). */
function worstOf(stages, planet = false) {
  const counts = (s) => !planet || !/ (close|orbit) /.test(s.stage) || (s.q !== null && s.q.c >= CLEAR);
  let worst = { turn: 0, a: stages[0], b: stages[0] };
  for (let i = 0; i < stages.length; i += 1) for (let j = 0; j < i; j += 1) {
    if (!counts(stages[i]) || !counts(stages[j])) continue;
    const t = turn(stages[i].q, stages[j].q);
    if (t > worst.turn) worst = { turn: t, a: stages[j], b: stages[i] };
  }
  return worst;
}
/**
 * How much of a planet's close-up shows the colour it was from afar, of what is coloured there: a world of many colours
 * blends to grey, which matches anything, so its blend alone would let a pink dot turn out a green and blue world. The least
 * over its close stages (null: no colour from afar, or a close-up with hardly any: paling).
 */
function shareOf(stages) {
  const far = stages.filter((s) => / (halo|dot|disc) /.test(s.stage) && s.q !== null && s.q.c >= GREY);
  if (far.length === 0) return null;
  const a = far.reduce((sum, s) => sum + Math.cos((s.q.h * Math.PI) / 180), 0);
  const b = far.reduce((sum, s) => sum + Math.sin((s.q.h * Math.PI) / 180), 0);
  const ink = { c: 1, h: (Math.atan2(b, a) * 180) / Math.PI };
  let least = null;
  for (const s of stages) {
    if (s.cells === undefined) continue;
    const most = Math.max(0, ...s.cells.map((p) => Math.max(...channels(p))));
    const lit = s.cells.filter((p) => Math.max(...channels(p)) >= most * 0.35).map((p) => hueOf(channels(p).map((v) => linear(v / 255))));
    const coloured = lit.filter((q) => q.c >= GREY);
    if (lit.length < 60 || coloured.length < lit.length * 0.5) continue;
    const share = coloured.filter((q) => turn(q, ink) <= MOST_TURN).length / coloured.length;
    if (least === null || share < least.share) least = { share, stage: s.stage, ink };
  }
  return least;
}
module.exports = { shareOf, alone, stand, sunStages, planetStages, worstOf, values, env, palette, pixels, W, H, G, PL, O, ST, U, P, E, K, hueOf, blend, turn, words };
if (require.main !== module) return;


const SR = at('starfieldplus/stretch.js');
const [, , lookName, kk, zz, cut] = process.argv;
if (cut === 'websky0') at('cyclical/websky.js').WEBSKY.most = 0;
G.rememberGalaxy(31337, { kind: 'dwarf', heart: PL.heartOf('dwarf', 31337) });
const v = values({ colours: lookName });
const e = env(0);
const k = Number(kk);
const z = Number(zz);
const pics = {};
for (const g of [false, true]) {
  SR.gearStars(g);
  const sky = alone({ name: 'dwarf', seed: 31337, age: 0.6 }, k, -1, e);
  ST.goTo(sky, k, v);
  stand(sky, v, e, 1, 2);
  stand(sky, v, e, z);
  U.project(sky.camera, sky.systems[k].x, sky.systems[k].y, sky.systems[k].z, W, H, seen);
  const r = (sky.systems[k].radius * 3 * sky.camera.focal) / seen.depth;
  pics[g] = { px: pixels.slice(), sx: seen.sx, sy: seen.sy, r, ruler: JSON.stringify(sky.ruler), pair: JSON.stringify(sky.systems[k].companions ?? null), planets: sky.systems[k].planets.length, under: [[46,20],[59,23]].map(([x,y]) => JSON.stringify(ST.bodyUnder(sky, x, y))).join(' '), drawn: JSON.stringify(typeof ST.pairDrawn === 'function' ? ST.pairDrawn() : 'none') };
}
const a = pics[false];
const b = pics[true];
console.log('off: centre', a.sx.toFixed(1), a.sy.toFixed(1), 'r', a.r.toFixed(1), a.ruler, '| on: centre', b.sx.toFixed(1), b.sy.toFixed(1), 'r', b.r.toFixed(1), b.ruler);
const diff = [];
for (let i = 0; i < W * H; i += 1) if (a.px[i] !== b.px[i]) diff.push(i);
console.log('cells that differ', diff.length); console.log('companions', a.pair, 'planets', b.planets, 'bodyUnder at the two cells, gear on:', b.under, '| off:', a.under); console.log('pairDrawn off', a.drawn, '| on', b.drawn);
const hex = (p) => '#' + channels(p).map((c) => c.toString(16).padStart(2, '0')).join('');
const rings = {};
for (const i of diff) { const x = i % W; const y = (i - x) / W; const d = Math.hypot(x + 0.5 - b.sx, y + 0.5 - b.sy) / b.r; const band = d < 1 ? 'inside' : d < 1.04 ? 'edge' : d <= 1.3 ? 'flames ring' : 'beyond'; rings[band] = (rings[band] || 0) + 1; }
console.log('where', JSON.stringify(rings));
for (const i of diff.slice(0, 12)) { const x = i % W; const y = (i - x) / W; console.log(' ', x, y, 'd/r', (Math.hypot(x + 0.5 - b.sx, y + 0.5 - b.sy) / b.r).toFixed(2), 'off', hex(a.px[i]), 'on', hex(b.px[i])); }
