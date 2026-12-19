/**
 * THE GAS GIANTS FROM LOW DOWN (STARFIELD DESCENT push 7b on OMEGA, `starfieldplus/giants.ts`, SPEC-starfield-descent.md section 7;
 * Luke, 2026-12-04: "All three their own way (Recommended)"), the engine itself, no browser. First built 2026-12-06 in
 * check-starfieldplus-descent's PUSH 7b part; its claims carried over, and these added for OMEGA:
 *
 *  1. CLOUD TOPS: the same moment the same picture; over the giant only; none at part 0 and rippling in from its middle; belts (the
 *     clouds change more across them than along them); carried by jets; dark oval storms; its night side dim, never flat; another
 *     giant other clouds; laid on the world (turn the world and they go with it).
 *  2. THE ODD WORLD: one in HOME, its pattern one of eight, each its own, in its own two or three tones; it closes up toward the
 *     horizon; it slides; its night side dim.
 *  3. THE RING: across the sky only, with its gap, going round; none at part 0.
 *  4. ON OMEGA, by the real engine: HOME's giants followed and rolled down to: at the bottom cloud tops whole (the odd world: its
 *     pattern; a ringed one: its ring across the sky), never a rocky ground, and nothing drawn under them for nothing; partway they
 *     ripple; ESC takes them away. Time runs slow there, so the clouds do not race past. A hand on the view is never turned.
 *  5. STARFIELDPLUS is frozen: rolled to the bottom of a giant there, none of this.
 *
 * Planted bugs: node Temp/gasgiants/mutate.cjs. Run: npm run checks -- --only check-omega-gas-giants
 */
'use strict';
setTimeout(() => process.exit(3), 6 * 60_000).unref();
const kit = require('./omega-crowd/portrait-kit.cjs');
const world = require('./gasgiants/world.cjs');
const { E, ST } = kit;
const G = kit.of('starfieldplus', 'giants.ts');
const GR = kit.of('starfieldplus', 'ground.ts');
const C = kit.of('starfieldplus', 'closeup.ts');

let fail = 0;
let passed = 0;
const must = (ok, what) => {
  if (ok) passed += 1;
  else {
    fail += 1;
    console.error('FAIL: ' + what);
  }
};
const changed = (a, b) => {
  let n = 0;
  for (let i = 0; i < a.length; i += 1) if (a[i] !== b[i]) n += 1;
  return n;
};
const same = (a, b) => changed(a, b) === 0;

/* ---- a low view, made here: looking north from 20 degrees, the horizon a third of the way down. */
const [W, H] = [300, 162];
const [black, white] = [E.pixel(0, 0, 0), E.pixel(255, 255, 255)];
const colour = E.pixel(190, 140, 96);
const night = E.pixel(14, 12, 22);
const FOCAL = W * 0.55;
const AWAY = 1.03;
const R = FOCAL / Math.sqrt(AWAY * AWAY - 1);
const TOP = 52;
const [CX, CY] = [W / 2, TOP + R];
/** The world's frame as the view facing it sees it: its pole `lat` degrees round, turned `turn` radians. */
const frameOf = (lat, turn) => {
  const a = (lat * Math.PI) / 180;
  const pole = [0, -Math.cos(a), -Math.sin(a)];
  const side = [0, Math.sin(a), -Math.cos(a)];
  const lon = [Math.cos(turn), Math.sin(turn) * side[1], Math.sin(turn) * side[2]];
  return [...lon, ...pole, lon[1] * pole[2] - lon[2] * pole[1], lon[2] * pole[0] - lon[0] * pole[2], lon[0] * pole[1] - lon[1] * pole[0]];
};
const DAY = [0.2, -0.3, -0.93];
const NIGHT = [0.1, 0.2, 0.97];
const look = (more = {}) => ({ colour, night, white, which: 53, bands: 5, lx: DAY[0], ly: DAY[1], lz: DAY[2], frame: frameOf(20, 0.6), away: AWAY, focal: FOCAL, air: 0.017, day: 1, clock: 300, ...more });
const dark = { lx: NIGHT[0], ly: NIGHT[1], lz: NIGHT[2], day: 0 };
const tops = (more = {}, part = 1) => {
  const px = new Uint32Array(W * H);
  G.cloudTops(px, W, H, CX, CY, R, part, look(more));
  return px;
};
const onDisc = (i) => Math.hypot((i % W) + 0.5 - CX, Math.floor(i / W) + 0.5 - CY) <= R;
const light = (c) => ((c & 255) + ((c >>> 8) & 255) + ((c >>> 16) & 255)) / 3;
const near = (a, b, most) => [0, 8, 16].every((k) => Math.abs(((a >>> k) & 255) - ((b >>> k) & 255)) <= most);
const DIM = Math.ceil(0.16 * 255) + 1;
/** The picture's light in 4 x 4 blocks (the dither evened out), from row `from` down. */
const blocks = (px, from) => {
  const out = [];
  for (let y = from; y + 4 <= H; y += 4) {
    const row = [];
    for (let x = 0; x + 4 <= W; x += 4) {
      let sum = 0;
      for (let j = 0; j < 4; j += 1) for (let k = 0; k < 4; k += 1) sum += light(px[(y + j) * W + x + k]);
      row.push(sum / 16);
    }
    out.push(row);
  }
  return out;
};

/* ---- 1. the cloud tops. */
const full = tops();
must(same(full, tops()), 'cloud tops: the same moment, the same clouds, cell for cell');
must([...full.keys()].every((i) => full[i] === 0 || onDisc(i)) && full.filter((c) => c !== 0).length > W * (H - TOP) * 0.8, 'over the giant only, and over all of it');
must(tops({}, 0).every((c) => c === 0), 'part 0: nothing drawn');
{
  const counts = [0.2, 0.5, 0.8, 1].map((part) => tops({}, part).filter((c) => c !== 0).length);
  must(counts.every((n, k) => k === 0 || n > counts[k - 1]), `they ripple in from its middle out (${counts})`);
}
must(changed(full, tops({ which: 60 })) > W * H * 0.2, 'another giant, other clouds');
{
  // Belts: looking north they run across the view, so the clouds change more down it than across it (over 24 giants).
  let [along, acrossIt] = [0, 0];
  for (let which = 1; which <= 24; which += 1) {
    const b = blocks(tops({ which, frame: frameOf(20, which) }), 96);
    for (let j = 0; j + 1 < b.length; j += 1) for (let k = 0; k + 1 < b[0].length; k += 1) {
      along += Math.abs(b[j][k + 1] - b[j][k]);
      acrossIt += Math.abs(b[j + 1][k] - b[j][k]);
    }
  }
  must(acrossIt > along * 2, `belts: the clouds change ${(acrossIt / along).toFixed(2)} times as much across them as along them`);
}
{
  const later = changed(full, tops({ clock: 330 }));
  must(later > W * H * 0.03, `the jets carry the clouds: ${later} cells differ half a minute on`);
  const turned = changed(full, tops({ frame: frameOf(20, 0.62) }));
  must(turned > W * H * 0.1, `they lie on the world: turned a degree, ${turned} cells differ`);
}
{
  // Storms: in most skies, and dark: the darkest tones are far commoner where one fills the view than where none does.
  const deep = new Set([E.mix(black, colour, 0.4)]);
  const [big, none] = [[], []];
  let some = 0;
  for (let which = 1; which <= 60; which += 1) {
    const px = tops({ which, frame: frameOf(20, which) });
    const share = px.filter((c) => deep.has(c)).length / px.length;
    if (G.cloudLights.storm > 0) some += 1;
    if (G.cloudLights.storm > 250) big.push(share);
    if (G.cloudLights.storm < 15) none.push(share);
  }
  const mean = (list) => list.reduce((sum, v) => sum + v, 0) / Math.max(1, list.length);
  must(some >= 40 && big.length >= 5, `storms: in ${some} of 60 skies, filling ${big.length}`);
  must(none.length >= 3 && mean(big) > mean(none) * 2, `and dark: the deepest tone takes ${(mean(big) * 100).toFixed(0)}% of those skies, ${(mean(none) * 100).toFixed(0)}% with none`);
}
{
  const px = tops(dark);
  const cells = [...px.keys()].filter((i) => px[i] !== 0);
  must(cells.length > 10000 && cells.every((i) => near(px[i], night, DIM + 24)) && new Set(cells.map((i) => px[i])).size >= 4, 'its night side is dim, and not flat');
}

/* ---- 2. the odd world's pattern. */
const deck = (pattern, more = {}, part = 1) => {
  const px = new Uint32Array(W * H);
  G.anomalyGround(px, W, H, CX, CY, R, part, { ...look({ air: 0, ...more }), pattern });
  return px;
};
{
  const views = G.PATTERN_NAMES.map((_, p) => deck(p));
  must(views.length === 8 && deck(-1).every((c) => c === 0), 'eight families, and nothing for a world with no pattern');
  let distinct = 0;
  for (let a = 0; a < 8; a += 1) for (let b = a + 1; b < 8; b += 1) if (changed(views[a], views[b]) > W * 12) distinct += 1;
  must(distinct === 28, `each its own: ${distinct} of 28 pairs differ`);
  const tones = [E.mix(black, colour, 0.42), colour, E.mix(colour, white, 0.45)];
  must(views.every((v) => [...v.keys()].every((i) => v[i] === 0 || tones.includes(v[i])) && new Set(v).size >= 3), 'only its own two or three tones: a pattern, never a picture');
  must(views.every((v, p) => changed(v, deck(p, { clock: 304.5 })) > W * H * 0.02), 'every family slides with the clock');
  // Stripes by latitude, looking north: down each column they come closer together toward the horizon.
  const edges = (from, to) => {
    let n = 0;
    for (let x = 0; x < W; x += 3) for (let y = from; y < to; y += 1) if (views[0][y * W + x] !== views[0][(y - 1) * W + x]) n += 1;
    return n / ((W / 3) * (to - from));
  };
  const [far, close] = [edges(TOP + 12, TOP + 34), edges(H - 40, H)];
  must(close > 0.01 && far > close * 1.5, `it closes up toward the horizon: ${(far * 100).toFixed(0)} edges a hundred rows far off, ${(close * 100).toFixed(0)} close by`);
  const px = deck(3, dark);
  must([...px.keys()].every((i) => px[i] === 0 || near(px[i], night, DIM)) && new Set(px).size >= 4, 'its night side is dim, the pattern still on it');
}

/* ---- 3. the ring. */
const ring = (more = {}, part = 1) => {
  const px = new Uint32Array(W * H);
  // From 50 degrees south, looking north to the equator.
  G.ringNear(px, W, H, CX, CY, R, part, look({ frame: frameOf(-50, 0.4), ...more }));
  return px;
};
{
  const px = ring();
  const lit = [...px.keys()].filter((i) => px[i] !== 0);
  must(lit.length > 1500 && lit.every((i) => !onDisc(i)), `the ring stands across the sky and never over the clouds (${lit.length} cells)`);
  must(same(px, ring()), 'the same moment, the same ring');
  must(changed(px, ring({ clock: 310 })) > lit.length * 0.2, 'its particles go round');
  must(ring({}, 0).every((c) => c === 0) && G.ringNearLights.dots === 0, 'part 0: none of it');
  // The gap: straight up the middle of the sky the ring stops and starts again (runs of three rows or more with none).
  let gaps = 0;
  const rows = [];
  const over = ring({ frame: frameOf(-58, 0.4) });
  for (let y = 0; y < TOP; y += 1) rows.push(over.subarray(y * W + W / 2 - 6, y * W + W / 2 + 6).filter((c) => c !== 0).length);
  const first = rows.findIndex((n) => n > 0);
  for (let y = first + 1; y + 1 < TOP; y += 1) if (rows[y] === 0 && rows[y + 1] === 0 && rows.slice(y).some((n) => n > 0)) gaps += 1;
  must(first >= 0 && gaps > 0, `its gap shows (${gaps} empty rows inside it)`);
}

/* ---- 4. OMEGA, by the real engine. */
const seen = { cloud: [], odd: [], ring: [], ground: 0, under: 0 };
const kept = { cloudTops: G.cloudTops, anomalyGround: G.anomalyGround, ringNear: G.ringNear };
const keptGround = GR.groundView;
const keptDisc = C.bandedDisc;
let followedR = Infinity;
G.cloudTops = (...a) => (seen.cloud.push(a[6]), kept.cloudTops(...a));
G.anomalyGround = (...a) => (seen.odd.push(a[6]), kept.anomalyGround(...a));
G.ringNear = (...a) => (kept.ringNear(...a), seen.ring.push(G.ringNearLights.dots));
GR.groundView = (...a) => ((seen.ground += 1), keptGround(...a));
C.bandedDisc = (...a) => ((seen.under += a[5] >= followedR ? 1 : 0), keptDisc(...a));
const clear = () => Object.assign(seen, { cloud: [], odd: [], ring: [], ground: 0, under: 0 });
const w = world.open(W, H);
const list = world.giants(w);
const frame = (state) => {
  world.run(w, state, 1);
  const px = new Uint32Array(W * H);
  clear();
  ST.starfieldplusEngine.render(state, w.values, px, kit.palette, w.env);
  return px;
};
let sky = null;
/** Followed, rolled to the bottom a notch at a time; the parts seen on the way. */
const descend = (one) => {
  const state = world.follow(w, one.k, one.p, (sky ??= w.make()));
  const atTop = (frame(state), seen.cloud.length + seen.odd.length + seen.ring.length);
  const parts = [];
  for (let n = 0; n < 80 && world.notch(w, state); n += 1) {
    if (world.away(state) > 1.06) continue;
    for (let m = 0; m < 3; m += 1) (frame(state), parts.push(...seen.cloud, ...seen.odd));
  }
  for (let n = 0; n < 20; n += 1) (frame(state), parts.push(...seen.cloud, ...seen.odd));
  world.run(w, state, 200);
  followedR = R * 0.7;
  frame(state);
  return { state, atTop, parts };
};
{
  const odd = list.filter((one) => one.kind === 'anomaly');
  must(odd.length === 1 && odd[0].pattern >= 0 && odd[0].pattern < 8, `one odd world in HOME: ${odd.map((one) => `${one.name} planet ${one.p + 1}, ${G.PATTERN_NAMES[one.pattern]}`)}`);

  const gas = descend(list.find((one) => one.kind === 'gas' && !one.ring));
  must(gas.atTop === 0, 'arrived at a giant: none of it yet');
  must(seen.cloud.length === 1 && seen.cloud[0] === 1 && seen.odd.length === 0 && seen.ground === 0, `rolled to the bottom of a gas giant: its cloud tops, whole, and no ground (${JSON.stringify(seen)})`);
  must(seen.under === 0, `and nothing drawn under them for nothing (${seen.under} discs)`);
  must(gas.parts.some((part) => part > 0 && part < 1), 'on the way down they rippled in');
  must(gas.state.ease > 0 && gas.state.ease < 0.015, `time runs slow there (${gas.state.ease.toFixed(3)} of full speed)`);
  {
    // So from one second to the next the clouds have hardly moved (evened out in blocks).
    const a = blocks(frame(gas.state), 100);
    world.run(w, gas.state, 59);
    const b = blocks(frame(gas.state), 100);
    let moved = 0;
    for (let j = 0; j < a.length; j += 1) for (let k = 0; k < a[0].length; k += 1) if (Math.abs(a[j][k] - b[j][k]) > 12) moved += 1;
    must(moved < a.length * a[0].length * 0.25, `and the clouds drift, they do not race (${moved} of ${a.length * a[0].length} blocks changed in a second)`);
  }
  followedR = Infinity;
  ST.starfieldplusEngine.action(gas.state, 'wide', w.values, w.env);
  world.run(w, gas.state, 300);
  frame(gas.state);
  frame(gas.state);
  must(seen.cloud.length === 0, 'ESC back up: the cloud tops gone again');

  if (odd.length === 1) {
    descend(odd[0]);
    must(seen.odd.length === 1 && seen.odd[0] === 1 && seen.cloud.length === 0 && seen.ground === 0, `the odd world at the bottom: its pattern, whole, and no ground (${JSON.stringify(seen)})`);
    followedR = Infinity;
  }

  const ringed = list.filter((one) => one.kind === 'gas' && one.ring);
  const shown = [];
  let last = null;
  for (const one of ringed.filter((_, n) => n % 3 === 1).slice(0, 5)) {
    last = descend(one);
    followedR = Infinity;
    shown.push(seen.ring[0] ?? 0);
    must(last.atTop === 0 && seen.ring.length === 1, `${one.name}: no ring of particles from orbit, one at the bottom`);
  }
  must(shown.filter((n) => n > 400).length >= 3, `ringed giants rolled down to with no hand on the view: their ring across the sky in ${shown.filter((n) => n > 400).length} of ${shown.length} (${shown} cells)`);
  if (last !== null) {
    // Turned by hand it stays where the hand left it.
    const { visit } = last.state;
    visit.yaw += 0.4;
    const pitch = (visit.pitch -= 0.3);
    world.run(w, last.state, 120);
    must(Math.abs(visit.pitch - pitch) < 1e-6, `a hand on the view is never turned back (${(visit.pitch - pitch).toFixed(4)})`);
  }
}

/* ---- 5. STARFIELDPLUS, frozen. */
{
  const state = ST.newStars(W, H);
  must(state.features.omega === false, 'STARFIELDPLUS is not OMEGA');
  world.run(w, state, 2);
  const k = state.systems.findIndex((sys) => sys.planets[0] !== undefined && sys.planets.some((planet, p) => p < 7 && planet.radius > 0.36));
  const p = state.systems[k].planets.findIndex((planet) => planet.radius > 0.36);
  ST.goTo(state, k, w.values, p);
  world.run(w, state, 400);
  let drawn = 0;
  for (let n = 0; n < 80 && world.notch(w, state); n += 1) if (world.away(state) < 1.06) (frame(state), (drawn += seen.cloud.length + seen.ring.length));
  world.run(w, state, 200);
  frame(state);
  must(state.visit.planet === p && world.away(state) < 1.035 && drawn + seen.cloud.length + seen.ring.length === 0 && state.ease === 1, `frozen: a giant there rolled to the bottom is as it was (${drawn} drawn, ${world.away(state).toFixed(3)} radii)`);
}

if (fail > 0) {
  console.error(`${fail} failed, ${passed} passed`);
  process.exit(1);
}
console.log(`ok: ${passed} claims (HOME has ${list.filter((one) => one.kind === 'gas').length} gas giants, ${list.filter((one) => one.ring).length} ringed, and one odd world)`);
