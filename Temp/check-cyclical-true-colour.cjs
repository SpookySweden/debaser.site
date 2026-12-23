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
process.env.NEXT_PUBLIC_OMEGA_HOME = 'on'; // HOME is switched off on the site (home-switch.ts): held here as it is with the switch on
const assert = require('node:assert/strict');
const path = require('node:path');

// TRUE_COLOUR_OUT: only for the before-and-after sheet and the plants, never set by `npm run checks`.
const ROOT = process.env.TRUE_COLOUR_OUT || path.join(__dirname, 'cyclical-true-colour-out');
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
/**
 * Bodies with a limit of their own, by the name this check prints; anybody else over MOST_TURN is red (the coordinator, 2026-12-22). One: a temperate world whose
 * ground TERRAIN READABLE draws in the colours Luke has films of; on one of its four sides it goes from violet far off to a pinker violet close up, 48 degrees and a
 * fraction. A name that no body has any more is red too, so a line is taken out when it has had its day.
 */
const OWN_TURN = new Map([['NIGROSINE (RAINBOW), giant, planet 1.0 (temperate), turned 180 more', 49]]);
const owned = new Set();
const GREY = 0.07;
/**
 * A planet close up or met from orbit shows its sea, its land and its clouds together, and their blend is nearly grey: its hue
 * counts only where the blend is clearly coloured. (coordinator-1211, 2026-12-12: "a planet showing its green continent close up
 * is right, not a fault". Under TURNS a world turns its own side to the camera: a blue world's blend over its green continent
 * read 144/0.07 against its 264/0.18 from afar, and every such close-up read 0.07 to 0.09, where its far dot reads 0.15 to 0.19.)
 * A real flip is a clearly coloured close-up of another colour (the code from before TRUE COLOUR: a pink dot, a green world).
 * (TRUE BODIES, 2026-12-19: with bodies at their true size a pale banded giant's close-up reads 0.100 to 0.105 here (the same 152/0.10 it always read at its
 * nearest close stage, 221/0.15 from afar: a 68-degree gap that was never counted), where at the old size it read 0.09: the gate sat on its edge. 0.12 keeps the
 * paling out and still counts every real flip, which read 0.15 and over.)
 */
// (TRUE BODIES, 2026-12-19, 0.12 to 0.14: with the width growing the compact stages show a paling giant as a halo cell and its orbit stage reads 0.12 against 0.24 from afar, 52 degrees off: the same paling, at the gate's new edge, not a flip; a flip reads 0.15 and over, so 0.14 still counts every one.)
const CLEAR = 0.14;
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
// Where a body the check hides is put: so far from its sun that it is out of sight in either ruler. (G1, 2026-12-18: at 1e6, with the
// star gulf on (SCALE-STRETCH 17.3: a system's drawing divided by STARS x SUN in the galaxy's ruler), a dwarf's far planets came back as
// two lone cells beside its sun at the closest zooms, and the flames ring read them; at 1e9 the gear on and off draw the same picture.)
const FAR = 1e9;
function alone(galaxy, k, only, e) {
  const sky = O.galaxyOf(galaxy.seed, e, galaxy.age);
  sky.portrait = null;
  sky.holes = [];
  sky.holesBorn = [];
  sky.systems = sky.systems.map((s, n) => (n !== k ? s : { ...s, radius: only < 0 ? s.radius : 0.02, planets: s.planets.map((p, m) => (m === only ? p : { ...p, a: FAR })) }));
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
    const r = (system.radius * sky.drawnSize * sky.camera.focal) / seen.depth;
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
    // (TRUE BODIES, 2026-12-19: where the world is DRAWN, which the rulers move from its orbit's place; and the size it is drawn at, `drawnSize`: 3 at SIZE 5 as this check always had, 1 at true size.)
    ST.planetPlace(sky, k, p, spot);
    const size = sky.drawnSize;
    const followed = sky.visit.planet >= 0;
    U.project(sky.camera, spot.x, spot.y, spot.z, W, H, seen);
    const { sx, sy, depth } = seen;
    const r = (planet.radius * size * sky.camera.focal) / depth;
    if (!followed) {
      // A dot out beside its sun: the cell it is in (or the next), never the sun's.
      U.project(sky.camera, system.x, system.y, system.z, W, H, seen);
      const sunR = Math.max(1.6, (system.radius * size * sky.camera.focal) / seen.depth);
      if (Math.hypot(sx - seen.sx, sy - seen.sy) < sunR * 2.2 + 2.5 + r || sx < 2 || sy < 2 || sx > W - 2 || sy > H - 2) return;
      const halo = (system.reach * sky.camera.focal) / depth < 2.5;
      out.push({ stage: `${way} ${halo ? 'halo' : r < 0.9 ? 'dot' : 'disc'} ${depth.toFixed(0)}`, q: blend(within(sx, sy, 0, Math.max(1.1, r))) });
      return;
    }
    const away = Math.hypot(spot.x - sky.camera.x, spot.y - sky.camera.y, spot.z - sky.camera.z) / (planet.radius * size);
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

/* ------------------------------------------------------------------ every body */
const GALAXIES = [{ name: 'HOME', seed: G.HOME_SEED }];
for (const [name, seed, age] of [['spiral', 90210, 0.2], ['giant', 60606, 0.9], ['dwarf', 31337, 0.6]]) {
  G.rememberGalaxy(seed, { kind: name, heart: PL.heartOf(name, seed) });
  GALAXIES.push({ name, seed, age });
}
const LOOKS = [
  { name: 'NIGROSINE (RAINBOW)', colours: 'rainbow', ground: 0 },
  { name: 'SKY', colours: 'sky', ground: 0 },
  { name: 'WARM', colours: 'warm', ground: 0 },
  { name: 'DEBASER (DYES)', colours: 'dyes', ground: 0 },
];
let bodies = 0;
let reads = 0;
const breaks = [];
const shares = [];
// (Each planet at THE FOUR TURNS; the suns, which TURNS doesn't touch, at the first. Code from before TURNS: the first alone.)
for (const more of TU !== null && typeof TU.planetFrame === 'function' ? EXTRAS : [0]) {
  extra = more;
  const turned = more === 0 ? '' : `, turned ${Math.round((more * 180) / Math.PI)} more`;
  for (const look of LOOKS) {
    const v = values({ colours: look.colours });
    const e = env(look.ground);
    for (const galaxy of GALAXIES) {
      const counts = { sun: [0, 0, 0], planet: [0, 0, 0] };
      const take = (what, name, stages) => {
        const worst = worstOf(stages, what === 'planet');
        const shows = what === 'planet' ? shareOf(stages) : null;
        if (shows !== null) shares.push({ name: `${look.name}, ${galaxy.name}, ${name}`, turned, ...shows });
        bodies += 1;
        reads += stages.length;
        counts[what][0] += 1;
        const whole = `${look.name}, ${galaxy.name}, ${name}${turned}`;
        if (OWN_TURN.has(whole)) owned.add(whole);
        const most = OWN_TURN.get(whole) ?? MOST_TURN;
        counts[what][1] += worst.turn > most ? 1 : 0;
        counts[what][2] = Math.max(counts[what][2], worst.turn);
        if (worst.turn > most) breaks.push({ what, name: whole, ...worst });
      };
      const sky = O.galaxyOf(galaxy.seed, e, galaxy.age);
      const some = sky.systems.map((_, k) => k).filter((k) => sky.systems[k].planets.length > 0 && sky.sb.how[k] === 0).slice(0, look.colours === 'rainbow' ? 8 : 5);
      for (const k of some) {
        if (more === 0) take('sun', `sun ${k}`, sunStages(galaxy, k, v, e));
        sky.systems[k].planets.slice(0, 2).forEach((_, p) => take('planet', `planet ${k}.${p} (${sky.systems[k].planets[p].radius > 0.36 ? 'gas' : GL.terrainWorld(sky.terrain, sky.systems, k, p)?.kind})`, planetStages(galaxy, k, p, v, e)));
      }
      console.log(`  ${look.name.padEnd(20)} ${galaxy.name.padEnd(7)}${more === 0 ? ` suns ${counts.sun[1]} of ${counts.sun[0]} broken (worst ${counts.sun[2].toFixed(0)}),` : turned.slice(1).padEnd(17)} planets ${counts.planet[1]} of ${counts.planet[0]} (worst ${counts.planet[2].toFixed(0)})`);
    }
  }
}
extra = 0;
breaks.sort((a, b) => b.turn - a.turn);
for (const b of breaks.slice(0, MEASURE ? 80 : 12)) console.log(`    ${b.turn.toFixed(0)} degrees: ${b.name}: ${b.a.stage} ${words(b.a.q)} -> ${b.b.stage} ${words(b.b.q)}`);
console.log(`  ${bodies} bodies at ${reads} stages, ${breaks.length} turn more than ${MOST_TURN} degrees of hue`);
// What a planet is from afar against what it is all round: its least share at each of THE FOUR TURNS, their mean. (One side
// alone can be its continent: 7% of a blue temperate world's side turned 180 more is its sea, 52% of the side it showed.)
const round = new Map();
for (const s of shares) {
  if (!round.has(s.name)) round.set(s.name, []);
  round.get(s.name).push(s);
}
const planets = [...round].map(([name, sides]) => {
  const least = sides.reduce((a, b) => (b.share < a.share ? b : a));
  return { name, share: sides.reduce((sum, s) => sum + s.share, 0) / sides.length, sides: sides.length, least };
});
planets.sort((a, b) => a.share - b.share);
for (const s of planets.slice(0, MEASURE ? 60 : 12))
  console.log(`    ${(s.share * 100).toFixed(0)}% of ${s.name}${s.sides > 1 ? ` all round (${s.sides} sides; least ${(s.least.share * 100).toFixed(0)}%${s.least.turned})` : ''} at ${s.least.stage} is its colour from afar (${Math.round((s.least.ink.h + 360) % 360)})`);
if (!MEASURE) {
  assert.equal(breaks.length, 0, 'every sun and planet keeps its colour at every distance');
  assert.deepEqual([...OWN_TURN.keys()].filter((name) => !owned.has(name)), [], 'every body with a limit of its own (OWN_TURN) is still there');
  assert.ok(planets.length > 40 && planets[0].share >= LEAST_SHARE, 'what a planet is from afar is a fair share of what it is close up');
}

/* ------------------------------------------------------------------ off its rails: set loose, or taken by EDIT */
{
  const v = values({ colours: 'rainbow', time: 1, moons: true });
  const e = env();
  let held = 0;
  let seenLoose = 0;
  const wrong = [];
  for (const k of [1, 2, 3, 5, 8]) {
    const sky = O.galaxyOf(G.HOME_SEED, e);
    const system = sky.systems[k];
    ST.goTo(sky, k, v);
    stand(sky, v, e, 1, 2);
    let live = null;
    for (let y = 1; y < H && live === null; y += 2) for (let x = 1; x < W && live === null; x += 2) {
      const hit = EL.pickAt(sky, x, y);
      if (hit !== null && hit.k === k) live = EL.openEdit(sky, x, y, null);
    }
    assert.ok(live !== null, `system ${k} is there to press`);
    // (BODY EDITOR B1 and B2: a SIZE or MASS edit stays on the rails; a sun made a dwarf, a world made a black hole, takes it.)
    // (Its sun's heat as made: off its rails its system is drawn with the heat the edit gave it, `starfieldplus/loose.ts`.)
    const madeHeat = system.heat;
    EL.editLive(live, sky, 'type', /p[0-9]+/.test(live.id) ? 'hole' : 'dwarf');
    assert.ok(live.taken, 'the edit takes the system');
    for (const [id, f] of live.bound) {
      const [, p, m] = /^s[0-9]+b?(?:p([0-9]+))?(?:m([0-9]+))?$/.exec(id) ?? [];
      const planet = p === undefined ? null : system.planets[Number(p)];
      if (planet === undefined || (m !== undefined && planet.moons[Number(m)] === undefined)) continue;
      const tone = planet === null ? (madeHeat * 7.3) % 1 : m === undefined ? planet.tone : planet.moons[Number(m)].tone * 0.3 + 0.55;
      held += 1;
      if (Math.abs(f.tone - tone) > 1e-9) wrong.push(`EDIT's ${id}: tone ${f.tone.toFixed(2)}, the sky's ${tone.toFixed(2)}`);
      if (planet !== null && m === undefined && f.of !== k * 16 + Number(p)) wrong.push(`EDIT's ${id} forgets which planet it is`);
    }
    const other = O.galaxyOf(G.HOME_SEED, e);
    other.sb.free = [];
    P.releasePlanets(other.sb, system, k, 10, 0, 1);
    assert.ok(other.sb.free.length > 0 && other.sb.free.every((b, p) => b.of === undefined || b.of === k * 16 + p));
    if (other.sb.free.some((b) => b.of === undefined)) wrong.push(`system ${k}'s planets set loose forget which they are`);
    // And drawn loose, each is the colour it is on its rails (its sun and the rest gone, the same camera).
    for (let p = 0; p < Math.min(3, system.planets.length); p += 1) {
      const drawn = (loose) => {
        const one = alone({ seed: G.HOME_SEED }, k, p, e);
        const bare = values({ colours: 'rainbow' });
        ST.goTo(one, k, bare);
        stand(one, bare, e, 1, 2);
        if (loose) {
          const whole = { ...one.systems[k], planets: one.systems[k].planets.map((planet, n) => ({ ...planet, a: n === p ? planet.a : 1 })) };
          P.releasePlanets(one.sb, whole, k, 10, ST.simTime(one), 0);
          one.sb.free = [one.sb.free[p]];
          one.systems[k].planets[p] = { ...one.systems[k].planets[p], a: FAR };
          stand(one, bare, e, 0.6);
          const b = one.sb.free[0];
          return blend(within(b.sx, b.sy, 0, Math.max(1.2, b.sr)));
        }
        stand(one, bare, e, 0.6);
        return blend(within(one.pickX[p], one.pickY[p], 0, Math.max(1.2, one.pickR[p])));
      };
      const [on, off] = [drawn(false), drawn(true)];
      held += 1;
      if (on === null || off === null) continue;
      if (turn(on, off) > 20) wrong.push(`planet ${k}.${p} set loose: ${words(on)} on its rails, ${words(off)} off them`);
      seenLoose += 1;
    }
  }
  for (const one of wrong.slice(0, 8)) console.log(`    ${one}`);
  if (!MEASURE) assert.equal(wrong.length, 0, 'a body off its rails keeps its colour');
  assert.ok(seenLoose >= 6, 'planets are seen set loose');
  console.log(`  ${held} bodies off their rails, ${wrong.length} of another colour`);
}
// A planet's far colour goes by the kind of world TERRAIN makes of it.
if (TC !== null) {
  const sky = O.galaxyOf(G.HOME_SEED, env());
  let n = 0;
  for (let k = 0; k < 60; k += 1) sky.systems[k].planets.forEach((planet, p) => {
    const world = planet.radius > 0.36 ? null : GL.terrainWorld(sky.terrain, sky.systems, k, p);
    if (world === null) return;
    n += 1;
    assert.equal(TC.worldKindOf(sky.terrain, sky.systems, k, p), world.kind, `planet ${k}.${p}'s kind`);
  });
  console.log(`  ${n} worlds are the kind from afar that they are close up`);
}
console.log('ok check-cyclical-true-colour');
