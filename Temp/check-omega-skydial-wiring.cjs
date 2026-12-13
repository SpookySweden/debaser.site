/**
 * LIVING SKY part 9 wired (`LIVING-SKY.md` PART 9): the SKY dial's clouds and wisps, and what the governor sheds, as the drawing
 * and the sim use them (`skydial.ts` itself is `check-omega-skydial`).
 *  1. Wisps: at 50 the 96 places are what they were, dot for dot; SPARSE asks for half of them (a part of the same set), RICH for
 *     144 (the same 96 and more); turning it fades, never pops; the governor's share halves and empties them.
 *  2. Clouds: at 50 the galaxy's own list itself; under it some of the same, over it all of them and new ones, each set inside the
 *     next; the one at the line part shown; the gas's age still thins them; the extra ones dealt once, only when asked for.
 *  3. The drawing keeps to the governor's share of samples.
 *  4. The real sim: the dial reaches the clouds and the wisps, and each level of the governor sheds what the design says.
 * Planted bugs: node Temp/LIVING-SKY/mutate-skydial-wiring.cjs. Run: npm run checks -- --only check-omega-skydial-wiring
 */
const assert = require('node:assert');
setTimeout(() => process.exit(3), 4 * 60_000).unref();
const kit = require('./omega-crowd/portrait-kit.cjs');
const N = kit.of('starfieldplus', 'nebulae.ts');
const WI = kit.of('starfieldplus', 'wisps.ts');
const C = kit.of('cyclical', 'clouds.ts');
const SD = kit.of('starfieldplus', 'skydial.ts');
kit.of('starfieldplus', 'bloom.ts').BLOOM.on = false;
const facts = [];
const R = 3000;
const [W, H] = [480, 270];
const cam = (x, y, z) => ({ x, y, z, rx: 1, ry: 0, rz: 0, ux: 0, uy: 1, uz: 0, fx: 0, fy: 0, fz: 1, focal: 300 });

/* ---- 1. wisps */
{
  const old = WI.makeWisps(1998);
  const most = WI.makeWisps(1998, WI.WISPS.most);
  assert.equal(old.count, 96);
  assert.equal(most.count, 144, 'RICH has 144 places');
  assert.deepEqual([...most.rank.slice(0, 96)], [...old.rank], 'the first 96 have the ranks they had');
  assert.deepEqual([...most.home.slice(0, 96 * 3)], [...old.home], 'and the places');
  assert.deepEqual([...most.shape.slice(0, old.shape.length)], [...old.shape], 'and the shapes');
  const extra = [...most.rank.slice(96)].sort((a, b) => a - b);
  assert.ok(extra[0] < 1 / 24 && extra[47] > 23 / 24 && extra.every((r, i) => r >= i / 48 && r < (i + 1) / 48), 'the extra 48 are ranked over the whole range, one a stratum');

  // (A tiny screen: the sample cap never bites here, so only the dial and the share decide.)
  const step = (w, places, more = {}) => WI.stepWisps(w, { camera: cam(0, 0, 0), dt: 0.1, width: 40, height: 24, motion: true, gasAt: () => 0.3, stir: false, ...(places === undefined ? {} : { places }), ...more });
  const settle = (w, places, more) => {
    for (let k = 0; k < 30; k += 1) step(w, places, more);
    return w;
  };
  const a = settle(WI.makeWisps(1998));
  const b = settle(WI.makeWisps(1998, 144), 96);
  for (let i = 0; i < 96; i += 1) assert.deepEqual(b.list[i], a.list[i], `at 50 wisp ${i} is what it was`);
  assert.ok(b.list.slice(96).every((x) => x.light === 0), 'and none of the extra ones is lit');
  const lit = (w) => new Set(w.list.map((x, i) => (x.light > 0 ? i : -1)).filter((i) => i >= 0));
  const s = lit(settle(WI.makeWisps(1998, 144), 48));
  const m = lit(b);
  const r = lit(settle(WI.makeWisps(1998, 144), 144));
  facts.push(`wisps lit in thin gas: ${s.size} at SPARSE, ${m.size} at 50, ${r.size} at RICH`);
  assert.ok([...s].every((i) => m.has(i)) && [...m].every((i) => r.has(i)), 'each set is inside the next');
  assert.ok(s.size > m.size * 0.35 && s.size < m.size * 0.65, `SPARSE about half (${s.size} of ${m.size})`);
  assert.ok(r.size > m.size * 1.3 && r.size < m.size * 1.7, `RICH about half as many again (${r.size} of ${m.size})`);
  // Turned from RICH to SPARSE and back: no wisp's light moves by more than its fade a step (the camera still).
  const w = settle(WI.makeWisps(1998, 144), 144);
  let jump = 0;
  for (const places of [48, 144]) {
    for (let k = 0; k < 20; k += 1) {
      const before = w.list.map((x) => x.light);
      step(w, places);
      w.list.forEach((x, i) => (jump = Math.max(jump, Math.abs(x.light - before[i]))));
    }
  }
  const pace = (WI.WISPS.light * 0.1) / WI.WISPS.fadeSeconds;
  assert.ok(jump > 0 && jump <= pace * 1.5, `the dial turns them by fading: at most ${jump.toFixed(3)} a step (a fade is ${pace.toFixed(3)})`);
  assert.deepEqual(lit(w), r, 'and RICH again is the same set');
  // A place once asked for stays asked for all the way up.
  for (let p = 48; p < 144; p += 1) for (let i = 0; i < 144; i += 1) assert.ok(!WI.placeIn(i, p, 144) || WI.placeIn(i, p + 1, 144), `place ${i} drops out between ${p} and ${p + 1}`);
  // A big screen in thick gas, where the 96 alone spend the samples: RICH still keeps every wisp of 50, and those turned down
  // fade even with no room for them.
  {
    const thick = { width: W, height: H, gasAt: () => 1 };
    const big = (places) => settle(WI.makeWisps(1998, 144), places, thick);
    const [mid, rich] = [big(96), big(144)];
    assert.ok(mid.samples > WI.WISPS.mostSamples * 0.95, `the 96 alone spend the samples here (${mid.samples})`);
    assert.ok([...lit(mid)].every((i) => lit(rich).has(i)), 'RICH keeps every one of 50 when there is not room for all');
    const counts = [lit(mid).size, lit(rich).size];
    let drop = 0;
    let full = 0;
    for (let k = 0; k < 20; k += 1) {
      const before = rich.list.map((x) => x.light);
      // (A `most` under the 96: the places are all taken before a turned-down one is reached, so it has no room for certain.)
      step(rich, 96, { ...thick, most: 20 });
      full = Math.max(full, rich.fading);
      rich.list.forEach((x, i) => (drop = WI.placeIn(i, 96, 144) ? drop : Math.max(drop, before[i] - x.light)));
    }
    facts.push(`thick gas on a big screen: ${counts[0]} lit at 50, ${counts[1]} at RICH; turned down with no room, ${full} still fading`);
    assert.ok(full > 0 && drop > 0 && drop <= pace * 1.5, `those turned down fade, room or none (at most ${drop.toFixed(3)} a step)`);
  }
  // The governor's share.
  const half = lit(settle(WI.makeWisps(1998, 144), 96, { gasAt: () => 1, share: 0.5 }));
  const full = lit(settle(WI.makeWisps(1998, 144), 96, { gasAt: () => 1 }));
  assert.ok(half.size <= 48 && full.size > 60, `shed to half: ${half.size} of ${full.size}`);
  assert.equal(lit(settle(w, 144, { share: 0 })).size, 0, 'shed entirely');
}

/* ---- 2. clouds */
const { world } = kit.galaxy('spiral', 1998, { home: true });
const clouds = world.portrait.clouds;
{
  const n = clouds.length;
  assert.equal(typeof world.portrait.moreClouds, 'function', 'a portrait can give the extra ones');
  const extra = world.portrait.moreClouds();
  assert.equal(world.portrait.moreClouds(), extra, 'dealt once');
  assert.equal(extra.length, Math.ceil(n * C.MORE_SHARE), 'three tenths of its own');
  assert.ok(extra.every((e) => clouds.every((c) => Math.hypot(c.x - e.x, c.y - e.y, c.z - e.z) > 1)), 'none where one of its own is');
  const at = (f, gas = 1) => N.cloudsAt(clouds, gas, gas, f, world.portrait.moreClouds);
  assert.equal(at(1), clouds, "at 50 the galaxy's own list itself");
  assert.equal(N.cloudsAt(clouds, 1, 1), clouds, 'and with no dial asked');
  const [s, r] = [at(SD.cloudsFactor(0)), at(SD.cloudsFactor(100))];
  facts.push(`clouds: ${s.length} at SPARSE, ${n} at 50, ${r.length} at RICH`);
  assert.ok(Math.abs(s.length - n * 0.6) <= 1.5 && Math.abs(r.length - n * 1.3) <= 1.5, `0.6 and 1.3 times (${s.length}, ${r.length} of ${n})`);
  const where = (list) => list.map((c) => `${c.x},${c.y},${c.z}`);
  const own = new Set(where(clouds));
  assert.ok(where(s).every((p) => own.has(p)), 'SPARSE is some of its own');
  assert.deepEqual(r.slice(0, n), [...clouds], 'RICH keeps every one of its own untouched');
  const [down, up] = [where(at(0.8)), where(at(1.15))];
  assert.ok(where(s).every((p) => down.includes(p)) && up.every((p) => where(r).includes(p)), 'each set inside the next');
  assert.ok(Math.abs(at(1.15).length - n * 1.15) <= 1.5, `half way up, half of the extra ones (${at(1.15).length} of ${n})`);
  const edge = at((n - 2.5) / n);
  const last = edge[edge.length - 1];
  const same = clouds.find((c) => c.x === last.x && c.z === last.z);
  assert.ok(last.strength < same.strength && last.strength > 0, 'the one at the line is part shown');
  assert.ok(extra.every((e) => e.extra === true) && clouds.every((c) => c.extra !== true), 'the extra ones are marked');
  assert.ok(at(1.3, 0.3).length < r.length, "the gas's age still thins them");
  assert.ok(at(1.3).length === r.length, 'and they come back');
  // Not dealt until the dial asks.
  let dealt = 0;
  N.cloudsAt(clouds, 0.5, 0.5, 1, () => ((dealt += 1), []));
  N.cloudsAt(clouds, 1, 1, 0.6, () => ((dealt += 1), []));
  assert.equal(dealt, 0, 'at 50 and under, none are dealt');
}

/* ---- 3. the drawing keeps to the share */
{
  const draw = (samples) => {
    const pixels = new Uint32Array(1920 * 1080);
    // From inside the thick of them, a big screen: more asked for than a picture may work out.
    N.drawClouds(pixels, 1920, 1080, cam(0, 200, -world.portrait.radius * 0.6), clouds, { thick: 1, palette: kit.palette, colours: 'dyes', ground: kit.ground, clock: 0, radius: world.portrait.radius, endCells: world.portrait.endCells, suns: [], sunColour: () => 0, sun: null, sky: null, ...(samples === undefined ? {} : { samples }) });
    return N.CLOUDS_DREW.samples;
  };
  const [all, third] = [draw(), draw(2 / 3)];
  facts.push(`samples worked out: ${all}, shed ${third}`);
  assert.ok(all > N.MOST_SAMPLES * 0.75, `the scene asks for more than the shed share (${all})`);
  assert.ok(third <= N.MOST_SAMPLES * (2 / 3) && third > 0, `shed to two thirds (${third})`);
}

/* ---- 3b. with too many for the picture, the galaxy's own are given it first */
{
  const big = clouds.filter((c) => c.kind !== 'dark').sort((a, b) => b.r - a.r)[0];
  // (Which were laid: the drawing reads a laid cloud's newborn stars at the end.)
  const laid = new Set();
  const at = (k, extra) => Object.defineProperty({ ...big, x: k * 40, y: 0, z: 0, ...(extra ? { extra: true, r: big.r * 1.2, reach: big.reach * 1.2 } : {}) }, 'stars', { get: () => (laid.add(k), new Float32Array(0)) });
  const own = [0, 1, 2].map((k) => at(k, false));
  const more = Array.from({ length: 30 }, (_, k) => k + 3).map((k) => at(k, true));
  const draw = (list) => {
    laid.clear();
    N.drawClouds(new Uint32Array(1920 * 1080), 1920, 1080, cam(160, 0, -big.reach * 1.3), list, { thick: 1, palette: kit.palette, colours: 'dyes', ground: kit.ground, clock: 0, radius: world.portrait.radius, endCells: world.portrait.endCells, suns: [], sunColour: () => 0, sun: null, sky: null });
    return [...laid].sort((a, b) => a - b);
  };
  const [alone, both] = [draw(own), draw([...own, ...more])];
  facts.push(`own clouds laid: ${alone.join(' ')}; with thirty more: ${both.join(' ')}`);
  assert.ok(both.length < own.length + more.length, `the scene does not fit (${both.length} laid)`);
  assert.ok(alone.length > 0 && alone.every((k) => both.includes(k)), "every one of the galaxy's own laid alone is still laid under the extra ones");
}

/* ---- 4. the real sim */
{
  const seen = {};
  const [cloudsAt, drawClouds, stepWisps] = [N.cloudsAt, N.drawClouds, WI.stepWisps];
  N.cloudsAt = (...a) => ((seen.factor = a[3]), (seen.more = a[4]), cloudsAt(...a));
  N.drawClouds = (...a) => ((seen.look = a[5]), drawClouds(...a));
  WI.stepWisps = (w, input) => ((seen.wisps = input), (seen.places = w.count), stepWisps(w, input));
  const run = (sky, level) => {
    const values = kit.VALUES({ orbits: 0, sky });
    const { state, e } = kit.stateAt(world, W, H, values, 40, 0);
    state.gov.level = level;
    for (const k of Object.keys(seen)) delete seen[k];
    kit.picture(state, values, W, H, e);
    assert.ok(seen.look !== undefined && seen.wisps !== undefined, 'the sim draws clouds and steps wisps');
    return { factor: seen.factor, more: seen.more, samples: seen.look.samples, flow: seen.look.flow, places: seen.wisps.places, share: seen.wisps.share, held: seen.places };
  };
  const [low, mid, high] = [run(0, 0), run(50, 0), run(100, 0)];
  assert.ok(Math.abs(low.factor - 0.6) < 1e-9 && mid.factor === 1 && Math.abs(high.factor - 1.3) < 1e-9, `the dial reaches the clouds (${low.factor}, ${mid.factor}, ${high.factor})`);
  assert.equal(high.more, world.portrait.moreClouds, 'with the extra ones to hand');
  assert.deepEqual([low.places, mid.places, high.places], [48, 96, 144], 'and the wisps');
  assert.equal(mid.held, 144, 'whose places are there to turn up');
  assert.ok(mid.share === 1 && mid.samples === 1 && mid.flow, 'nothing shed at level 0');
  const at = [1, 2, 3, 4].map((level) => run(50, level));
  assert.deepEqual(at.map((x) => x.share), [0.5, 0, 0, 0], 'level 1 wisps to half, 2 none');
  assert.deepEqual(at.map((x) => Boolean(x.flow)), [true, true, false, false], 'level 3 the flow off');
  assert.deepEqual(at.map((x) => Math.round(x.samples * 3)), [3, 3, 3, 2], "level 4 the clouds' samples down a third");
  Object.assign(N, { cloudsAt, drawClouds });
  WI.stepWisps = stepWisps;
  facts.push('the sim: the dial and every level of the governor reach the drawing');
}

for (const fact of facts) console.log('  ' + fact);
console.log('check-omega-skydial-wiring: ok');
