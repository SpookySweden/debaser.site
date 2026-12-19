/*
 * A WIDER GALAXY (CYCLICAL OMEGA's, R1207-02: "i want systems separated like they are in pa titans ... and for the observable
 * universe to be larger"; `StarWorld.span` in app/lib/backdrops/starfieldplus/sim.ts). Every distance sized to the galaxy is
 * `span` times longer. Held by a galaxy made eight times bigger in every way (places, suns, orbits, holes): with span 8 its
 * pictures are THE universe's dot for dot, so a distance left behind shows. (Eight is a power of two: the sums come out
 * exactly the same.) And by one whose places alone are eight times wider, as OMEGA's are. RUSH has no span; nothing given is
 * span 1; and the older checks' pinned pictures hold STARFIELDPLUS itself.
 *   npx tsc app/lib/backdrops/starfieldplus/sim.ts app/lib/backdrops/starfieldplus/def.ts app/lib/backdrops/starfieldplus/universe.ts app/lib/backdrops/starfieldplus/powers.ts app/lib/backdrops/engine.ts app/lib/backdrops/knobs.ts --outDir Temp/starfieldplus-span-out --rootDir app/lib --module commonjs --target es2020 --moduleResolution node --skipLibCheck --esModuleInterop
 * Alone (`node Temp/check-starfieldplus-span.cjs [out]`, the mutation proofs): `out` is a compiled copy's folder.
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const given = path.resolve(process.argv[2] ?? path.join(__dirname, 'starfieldplus-span-out'));
const OUT = fs.existsSync(path.join(given, 'backdrops', 'starfieldplus', 'sim.js')) ? path.join(given, 'backdrops') : given;
const ST = require(path.join(OUT, 'starfieldplus/sim.js'));
const U = require(path.join(OUT, 'starfieldplus/universe.js'));
const P = require(path.join(OUT, 'starfieldplus/powers.js'));
const D = require(path.join(OUT, 'starfieldplus/def.js'));
// (OMEGA's suns light the space round them, sized to the view and not to the galaxy: this check is of the galaxy's distances.)
const BL = path.join(OUT, 'starfieldplus/bloom.js');
if (fs.existsSync(BL)) require(BL).BLOOM.on = false;
const E = require(path.join(OUT, 'engine.js'));
const K = require(path.join(OUT, 'knobs.js'));

let count = 0;
const bad = [];
// Every claim is tried, so one run of a broken copy says every claim that caught it.
const ok = (yes, what) => {
  count += 1;
  if (!yes) bad.push(what);
};

const [W, H] = [320, 180];
const SPAN = 8;
const palette = Object.fromEntries(E.DYES.map((name, n) => [name, E.pixel((n * 97 + 20) % 256, (n * 57 + 140) % 256, (n * 151 + 60) % 256)]));
const env = { w: W, h: H, pointer: null, solids: [], random: () => 0.5 };
const vals = (changes = {}) => ({
  ...K.parseValues(D.STARFIELD_PLUS_DEF, { ...D.STARFIELD_PLUS_OLD_DEFAULTS, dust: 0, moments: 0, music: 0, systems: 320, ...changes }),
  // Suns and their systems' places only: a planet's own look has sizes that are its own, not the galaxy's.
  planets: 0,
  moons: false,
});
const engine = ST.starfieldplusEngine;
const picture = (state, values) => {
  const pixels = new Uint32Array(W * H);
  state.glow = null;
  state.glowBase = null;
  engine.render(state, values, pixels, palette, env);
  return pixels;
};
const lit = (pixels) => pixels.reduce((sum, p) => sum + (p !== 0 ? 1 : 0), 0);
const off = (a, b) => a.reduce((sum, p, i) => sum + (p !== b[i] ? 1 : 0), 0);

const born = U.makeUniverse();
const bornHoles = U.makeHoles(born);
const orbit = (o, k) => ({ ...o, a: o.a * k });
const bigger = (s, k) => ({
  ...s,
  x: s.x * k, y: s.y * k, z: s.z * k, radius: s.radius * k, reach: s.reach * k,
  planets: s.planets.map((p) => ({ ...orbit(p, k), radius: p.radius * k, moons: p.moons.map((m) => ({ ...orbit(m, k), radius: m.radius * k })) })),
});
const same = () => ({ systems: born.map((s) => bigger(s, 1)), holes: bornHoles.map((h) => ({ ...h })), atlas: null });
const wide = () => ({ systems: born.map((s) => bigger(s, SPAN)), holes: bornHoles.map((h) => ({ x: h.x * SPAN, y: h.y * SPAN, z: h.z * SPAN, r: h.r * SPAN })), atlas: null, span: SPAN });
const spread = () => ({ ...wide(), systems: born.map((s) => ({ ...s, x: s.x * SPAN, y: s.y * SPAN, z: s.z * SPAN })) });

/** Puts a camera somewhere (in THE universe's units, times `k`), looking along a turn and a tilt. */
const look = (state, k, x, y, z, yaw, pitch) => {
  Object.assign(state.camera, { x: x * k, y: y * k, z: z * k, yaw, pitch, focal: Math.max(W, H) * 0.55 });
  U.aimCamera(state.camera);
};
/** The two galaxies' pictures from the same place and look: how many cells differ, and how many are lit. */
const against = (values, set, worldA = same, worldB = wide) => {
  const a = ST.newStars(W, H, worldA());
  const b = ST.newStars(W, H, worldB());
  set(a, 1);
  set(b, SPAN);
  const [pa, pb] = [picture(a, values), picture(b, values)];
  return { differ: off(pa, pb), lit: lit(pa), a, b };
};

/* ------------------------------------------------------------------ the drift: where it goes, and how fast */
{
  const values = vals();
  for (const along of [0, 0.6, 1.3, 2.9, 4.4, 5.7]) {
    const r = against(values, (s) => {
      s.along = along;
      engine.step(s, { ...values, drift: 0 }, env);
    });
    ok(r.lit > 50 && r.differ === 0, `DRIFT: at ${along} round the loop, eight times wider is the same picture (${r.differ} of ${r.lit} cells differ)`);
    ok(Math.hypot(r.b.camera.x, r.b.camera.z) > 160 * SPAN, `DRIFT: and the loop is eight times as far out (${Math.hypot(r.b.camera.x, r.b.camera.z).toFixed(0)})`);
  }
  // The drift goes as many units a second as before, so it takes eight times as long to go round.
  const ways = [same, wide].map((world) => {
    const s = ST.newStars(W, H, world());
    for (let n = 0; n < 2; n += 1) engine.step(s, { ...values, drift: 100, spin: 0 }, env);
    const [x, y, z, along] = [s.camera.x, s.camera.y, s.camera.z, s.along];
    for (let n = 0; n < 60; n += 1) engine.step(s, { ...values, drift: 100, spin: 0 }, env);
    return { went: Math.hypot(s.camera.x - x, s.camera.y - y, s.camera.z - z), turned: s.along - along };
  });
  ok(Math.abs(ways[1].turned / ways[0].turned - 1 / SPAN) < 1e-9, `DRIFT: round the loop an eighth as fast (${(ways[0].turned / ways[1].turned).toFixed(3)} times slower)`);
  ok(ways[1].went > ways[0].went * 0.7 && ways[1].went < ways[0].went * 1.4, `DRIFT: as fast in units a second (${ways[0].went.toFixed(1)} then ${ways[1].went.toFixed(1)})`);
}

/* ------------------------------------------------------------------ how far things are drawn: in, out, and past the cloud */
{
  // From outside, looking in, farther and farther: the old reach, the far stages, their fade to the floor, their last edge.
  // Nothing but the systems, so a system lost or a shade off is not hidden by anything.
  const bare = vals({ stars: 0, galaxy: 0, nebulae: 0, holes: 0, twinkle: 0, afterglow: 0 });
  const edge = [];
  for (const out of [600, 900, 1100, 1300, 1600, 2000, 2800, 3500, 3700, 3850, 4000, 4150, 4300]) {
    const r = against(bare, (s, k) => look(s, k, 0, 0, -out, 0, 0));
    edge.push(r.lit);
    ok(r.differ === 0, `FAR: from ${out} out, eight times wider is the same picture (${r.differ} of ${r.lit} cells differ)`);
  }
  ok(edge[7] > 100 && edge[10] > 0 && edge[10] < edge[7] && edge[12] < edge[10], `FAR: the edge of the far stages is crossed on the way (${edge.join(', ')} lit)`);
  // With TWINKLE: the distant stars' own, coming in between two of the distances.
  const twinkling = vals({ stars: 0, galaxy: 0, nebulae: 0, holes: 0, twinkle: 100, afterglow: 0 });
  for (const out of [1400, 1700, 2100]) {
    const r = against(twinkling, (s, k) => {
      s.t = 3.3;
      look(s, k, 0, 0, -out, 0, 0);
    });
    const still = against(bare, (s, k) => look(s, k, 0, 0, -out, 0, 0));
    ok(r.differ === 0, `FAR: the twinkle from ${out} out is the same (${r.differ} of ${r.lit} cells differ)`);
    ok(off(picture(r.a, twinkling), picture(still.a, bare)) > 20, `FAR: and it does twinkle there`);
  }
  // Everything on: the far stars, the galaxy, the nebulae, the holes.
  for (const [x, z, yaw] of [[0, -700, 0], [420, 0, -1.6], [-200, 300, 2.4], [0, 0, 1], [80, -260, 0.2]]) {
    const full = vals({ nebulae: 100, holes: 100, twinkle: 0 });
    const r = against(full, (s, k) => look(s, k, x, 12, z, yaw, -0.05));
    ok(r.lit > 100 && r.differ === 0, `FAR: the whole sky from ${x}, ${z} is the same (${r.differ} of ${r.lit} cells differ)`);
  }
  // The nebulae by themselves: they grow with the galaxy, and are there to be seen.
  const clouds = vals({ stars: 0, galaxy: 0, nebulae: 100, holes: 0 });
  let seen = 0;
  for (const yaw of [0, 1, 2, 3, 4, 5]) {
    const r = against({ ...clouds, systems: 0 }, (s, k) => look(s, k, 60, 5, -320, yaw, 0));
    seen += r.lit;
    ok(r.differ === 0, `NEBULAE: looking along ${yaw}, the same clouds (${r.differ} of ${r.lit} cells differ)`);
  }
  ok(seen > 1000, `NEBULAE: they are in sight (${seen} cells)`);
  // Black holes and what POWERS added stop at the old reach, eight times on.
  for (const [out, there] of [[900, true], [1090, true], [1110, false]]) {
    const r = against({ ...bare, holes: 100, systems: 0 }, (s, k) => {
      look(s, k, 0, 0, 0, 0, 0);
      s.holes = [];
      P.addFree(s.sb, P.SUN, { x: 0, y: 0, z: out * k }, { x: 0, y: 0, z: 0 }, 1, 8 * k, 0.2, 0.5);
    });
    ok(r.differ === 0 && r.lit > 0 === there, `FAR: a sun of POWERS' ${out} away is ${there ? 'drawn' : 'not drawn'}, in both (${r.lit} cells, ${r.differ} differ)`);
  }
}

/* ------------------------------------------------------------------ the places alone eight times wider, as OMEGA's are */
{
  // A far stage is picked by a system's size on the screen. Where every system is past telling its size (each one cell), the
  // galaxy spread out is, from eight times as far, cell for cell the one packed close.
  const bare = vals({ stars: 0, galaxy: 0, nebulae: 0, holes: 0, twinkle: 0, afterglow: 0, size: 0 });
  // Small enough that each is past its glint (armReach 0): a reach of 1.
  const small = (world) => () => {
    const w = world();
    for (const s of w.systems) [s.reach, s.planets] = [1, []];
    return w;
  };
  for (const out of [1600, 2400, 3300]) {
    const r = against(bare, (s, k) => look(s, k, 0, 0, -out, 0, 0), small(same), small(spread));
    ok(r.lit > 100 && r.differ === 0, `SPREAD: from ${out} out, systems of their own size eight times as far apart are the same far stars (${r.differ} of ${r.lit} differ)`);
  }
}

/* ------------------------------------------------------------------ the hand: a click, the PULL-BACK, a thrown thing */
{
  const bare = vals({ stars: 0, galaxy: 0, nebulae: 0, holes: 0, twinkle: 0, afterglow: 0 });
  // A sun a little nearer than the old reach is a body to click; past it, its far star is.
  for (const depth of [300, 1000, 1090, 1200, 3000]) {
    const hits = [[same, 1], [wide, SPAN]].map(([world, k]) => {
      const s = ST.newStars(W, H, { ...world(), systems: [{ ...world().systems[0], x: 0, y: 0, z: depth * k }] });
      look(s, k, 0, 0, 0, 0, 0);
      picture(s, bare);
      return ST.bodyUnder(s, W / 2, H / 2);
    });
    ok(hits[0] !== null && hits[0][0] === 0 && hits[1] !== null && hits[1][0] === 0, `CLICK: a sun ${depth} away is under the pointer, in both (${JSON.stringify(hits)})`);
  }
  // The PULL-BACK's end: the whole galaxy a disc of stars round the sun followed.
  const ends = [[same, 1], [wide, SPAN]].map(([world, k]) => {
    const s = ST.newStars(W, H, world());
    look(s, k, 0, 40, -600, 0, 0);
    ST.goTo(s, 3, bare);
    // (10 s in both: past the end of a flight however far, up to 9 s, GRAND 7; and the same time gone in both skies.)
    for (let n = 0; n < 600; n += 1) engine.step(s, bare, env);
    s.visit.zoom = ST.zoomMost(s, s.visit, bare);
    s.visit.shown = s.visit.zoom;
    s.visit.swing = 0;
    for (let n = 0; n < 4; n += 1) engine.step(s, bare, env);
    const sun = s.systems[3];
    // (In the galaxy's numbers: with G1 (SCALE-STRETCH 17.2 rule 2: the camera changes rulers, nothing on the screen moves)'s gear on a sun's visit is in its system's ruler, the galaxy STARS times as far.)
    const c = ST.galaxyCameraOf(s);
    return { away: Math.hypot(sun.x - c.x, sun.y - c.y, sun.z - c.z) / k, lit: lit(picture(s, bare)), s, c, k };
  });
  ok(Math.abs(ends[0].away - ST.PULL_FAR) < ST.PULL_FAR * 0.03, `PULL-BACK: it ends ${ST.PULL_FAR} away (${ends[0].away.toFixed(0)})`);
  ok(Math.abs(ends[1].away - ends[0].away) < 1, `PULL-BACK: and eight times as far in a galaxy eight times wider (${(ends[1].away * SPAN).toFixed(0)})`);
  ok(ends[1].lit === ends[0].lit && ends[1].lit > 100, `PULL-BACK: the whole cloud is in view there, as it is in THE universe (${ends[0].lit} then ${ends[1].lit} cells)`);
  const inView = born.filter((sys) => {
    const at = {};
    U.project(ends[1].c, sys.x * SPAN, sys.y * SPAN, sys.z * SPAN, W, H, at);
    return at.depth > 0 && at.depth < 4000 * SPAN && at.sx > 0 && at.sx < W && at.sy > 0 && at.sy < H;
  }).length;
  ok(inView > born.length * 0.95, `PULL-BACK: ${inView} of ${born.length} systems in the view`);
  // A thing thrown in POWERS is lost where the galaxy ends, not a fifth of the way out.
  for (const [k, world] of [[1, same], [SPAN, wide]]) {
    const s = ST.newStars(W, H, world());
    const at = (x) => P.addFree(s.sb, P.PLANET, { x, y: 0, z: 0 }, { x: 0, y: 0, z: 0 }, 0.06, 0.3, 0.2, 0);
    const [inside, outside] = [at(1400 * k), at(1600 * k)];
    engine.step(s, bare, env);
    ok(inside.alive && !outside.alive, `POWERS: a planet let go ${1400 * k} out is kept and one ${1600 * k} out is lost`);
    ST.actOn(s, 'clear', bare, env);
    const again = at(1400 * k);
    engine.step(s, bare, env);
    ok(again.alive, 'POWERS: and after CLEAR');
  }
}

/* ------------------------------------------------------------------ RUSH, and nothing given */
{
  // RUSH has a cosmos of its own: whatever the span, the same picture, and the same PULL-BACK's end.
  const rush = vals({ mode: 'rush', speed: 40, nebulae: 100, holes: 100, twinkle: 60, flybys: 0 });
  const flown = [1, SPAN].map((span) => {
    const s = ST.newStars(W, H, { ...same(), span });
    look(s, 1, 10, 4, -50, 0.4, 0);
    for (let n = 0; n < 30; n += 1) engine.step(s, rush, env);
    const pixels = picture(s, rush);
    ST.goTo(s, 5, rush);
    const most = ST.zoomMost(s, s.visit, rush);
    return { pixels, most, x: s.camera.x };
  });
  ok(lit(flown[0].pixels) > 100 && off(flown[0].pixels, flown[1].pixels) === 0, `RUSH: no span changes its picture (${off(flown[0].pixels, flown[1].pixels)} cells differ)`);
  ok(flown[0].most === flown[1].most, `RUSH: nor how far out it pulls back (${flown[0].most.toFixed(2)}, ${flown[1].most.toFixed(2)})`);
  for (const span of [undefined, 0, -3, Number.NaN, Number.POSITIVE_INFINITY, 1]) {
    const s = ST.newStars(W, H, span === undefined ? same() : { ...same(), span });
    ok(s.span === 1 && s.sb.edge === 1500, `a span of ${span} is 1`);
  }
  ok(ST.newStars(W, H).span === 1, 'THE universe has a span of 1');
}

if (bad.length > 0) {
  console.error(`check-starfieldplus-span: ${bad.length} of ${count} FAILED`);
  for (const what of bad.slice(0, 12)) console.error(`  - ${what}`);
  process.exit(1);
}
console.log(`check-starfieldplus-span: ${count} passed`);
