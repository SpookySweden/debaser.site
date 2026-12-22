// EYE WORLDS (terrain/eye.ts; Luke, 2026-12-12: "EYE worlds (Recommended)"): a world with air that keeps one face to its sun is
// burnt under it, green round the twilight line and ice behind. Files it reads and plants on (named in full so checks:changed
// picks it up): app/lib/backdrops/starfieldplus/terrain/eye.ts, planet.ts, biome.ts, tiles.ts, globe.ts, hue.ts, climate.ts,
// turns.ts, bodies.ts, app/lib/backdrops/cyclical/home-arrival.ts.
//   AIMED   every plant's target text is still in its file, once
//   WHICH   the locked rocky worlds with air are EYE worlds, all of them and no other (6 of the universe's 1675 bodies), and the
//           same world made twice is the same world
//   OTHERS  no world of another kind changed: every one's first facts, and the ground, climate, tiles and two drawn frames of
//           three worlds of each kind, are the ones main had before EYE worlds (pinned from main's source at d38a58d8)
//   SUN     the eye is under its sun, seen from the ground's own frame: at TIME forwards, stopped and backwards, near and far on
//           its orbit, within a hundredth of a degree
//   RINGS   on every EYE world: the middle is burnt rock, sand and pans with no water at all; the ring's land is mostly green; the
//           back is ice, snow, cold rock and frozen sea
//   RIVERS  rivers run in the ring; none crosses the burnt middle
//   WHOLE   where the seas dry away the height has no step, and the slope said is the height's own wherever it was before the drying
//   SAME    a place is the same ring from orbit to the ground
//   CLOUDS  the clouds stand over the ring, and it is nearly clear under the sun
//   JUMP    in the sky itself (sim.ts, app/lib/backdrops/starfieldplus/draw-bodies.ts), one world from one place, drawn as the plain disc and as
//           the ground that takes over from it: both have their cloud over the ring, about as much of it, and none over the middle, so none jumps on the way down
//   REACH   a visitor gets to one: at its system, looking at its sun, a click on it takes the view to it, and so does rolling in over it
//           (hands-picks.ts; FOLLOW skips it: keys.ts)
//   GREEN   the hue rule never tints the ring, and the hot middle's own colour is never near the ring's green (app/lib/backdrops/starfieldplus/terrain/palette.ts)
//   WHITE   its colours are the same when the page hands over no white, as the built site does (#fff is not read): sunlit sand is never dark
//   EDIT    set turning by hand its eye closes (belts and poles on the same land); RESET gives the very same world back;
//           one first made while an edit has it turning (a page loaded with the edit) is an EYE world too, and RESET opens its eye
//   WORDS   the hover line and the body card (app/lib/backdrops/cyclical/edit-model.ts) call it an EYE WORLD, and no other world; the card
//           says ROCKY once it is set turning, and still does when its SPIN is put back (its eye stays closed till RESET)
// Run: npm run checks -- --names check-terrain-eye.cjs   (or: node Temp/check-terrain-eye.cjs; --plants runs every plant)
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { spawn } = require('node:child_process');

const SF = path.join(__dirname, '..', 'app', 'lib', 'backdrops', 'starfieldplus');
const HOME = path.join(SF, '..', 'cyclical', 'home-arrival.ts');
const CARD = path.join(SF, '..', 'cyclical', 'edit-model.ts');
const at = (f) => (f === 'home-arrival.ts' ? HOME : f === 'edit-model.ts' ? CARD : path.join(SF, f));
const PLANTS = [
  { n: 1, red: 'WHICH', file: 'terrain/planet.ts', from: "if (body.locked === true || HELD.has(body)) return 'eye';", to: "if (body.locked === true && roll < 0.5) return 'eye';" },
  { n: 2, red: 'OTHERS', file: 'terrain/planet.ts', from: "const eye = w.kind === 'eye';", to: "const eye = w.kind === 'eye' || w.kind === 'temperate';" },
  { n: 3, red: 'SUN', file: 'turns.ts', from: 'if (body.locked !== true) return body.spin * clock;', to: 'return body.spin * clock;' },
  { n: 4, red: 'RINGS', file: 'terrain/eye.ts', from: 'export const eyeMu = (x: number): number => -x;', to: 'export const eyeMu = (x: number): number => x;' },
  { n: 5, red: 'RIVERS', file: 'terrain/tiles.ts', from: "if (RO.lake > 0.5 && w.kind === 'eye' && SCORCHED.has(t.biome[k])) {", to: 'if (false) {' },
  { n: 6, red: 'WHOLE', file: 'terrain/planet.ts', from: 'cx = cx * DRY[0] - DRY[1];', to: 'cx = cx * DRY[0];' },
  { n: 7, red: 'CLOUDS', file: 'terrain/globe.ts', from: 'asked.weather !== null && isEyed(w) ? { ...asked, weather: eyeSky(asked.weather) } : asked', to: 'asked' },
  { n: 8, red: 'GREEN', file: 'terrain/hue.ts', from: "field = w.kind === 'eye' ? 'eye' : 'angle';", to: "field = 'angle';" },
  { n: 9, red: 'EDIT', file: 'terrain/globe.ts', from: "locked !== isEyed(made) ? { ...made, locked } : made", to: 'false ? { ...made, locked } : made' },
  { n: 11, red: 'EDIT', file: 'turns.ts', from: 'if (body.locked === true) HELD.add(body);', to: '' },
  { n: 12, red: 'WORDS', file: 'edit-model.ts', from: "eyeOpen(b) ? 'EYE WORLD' : TYPE_WORDS[b.type]", to: 'TYPE_WORDS[b.type]' },
  { n: 13, red: 'JUMP', file: 'draw-bodies.ts', from: 'if (climate === null || !isEyeBody(turnBody(state.systems, system, planet))) return climate;', to: 'if (climate === null || !isEyeBody(undefined)) return climate;' },
  { n: 15, red: 'GREEN', file: 'terrain/palette.ts', from: "H.field !== 'eye' || huesApart", to: 'true || huesApart' },
  { n: 16, red: 'WORDS', file: 'edit-model.ts', from: 'b.spin = (number * 2 * Math.PI) / 60;\n      delete b.eye;', to: 'b.spin = (number * 2 * Math.PI) / 60;' },
  { n: 17, red: 'WHITE', file: 'terrain/palette.ts', from: "w.kind === 'eye' && given.white === undefined", to: "given.white === null" },
  { n: 14, red: 'REACH', file: 'hands-picks.ts', from: 'const best = pickedInVisit(state, visit, x, y);', to: 'const best = -2;' },
  { n: 10, red: 'WORDS', file: 'home-arrival.ts', from: "...(p.kind === 'eye' ? { eye: true as const } : {})", to: '' },
];
const read = (f) => fs.readFileSync(at(f), 'utf8').replace(/\r\n/g, '\n');

if (process.argv.includes('--plants')) {
  // (Four at a time: each is its own run of this file.)
  const list = [...PLANTS];
  let bad = 0;
  const one = async () => {
    for (let p = list.shift(); p !== undefined; p = list.shift()) {
      const out = await new Promise((done) => {
        let text = '';
        const c = spawn(process.execPath, [__filename], { env: { ...process.env, EYE_PLANT: String(p.n) } });
        c.stdout.on('data', (d) => (text += d));
        c.stderr.on('data', (d) => (text += d));
        c.on('close', () => done(text));
      });
      const red = out.split('\n').filter((l) => l.startsWith('FAIL')).map((l) => l.split(/\s+/)[1]);
      const ok = red.includes(p.red);
      if (!ok) bad += 1;
      console.log(`PLANT ${p.n} (${p.red}): ${ok ? 'red as wanted' : 'NOT RED'} [${red.join(' ')}]${ok ? '' : `\n${out.slice(-600)}`}`);
    }
  };
  Promise.all([one(), one(), one(), one()]).then(() => {
    console.log(bad === 0 ? 'every plant turned its claim red' : `${bad} plant(s) not red`);
    process.exit(bad === 0 ? 0 : 1);
  });
  return;
}

let failed = 0;
/** A plant's run asks only the claim it must turn red. */
const ask = (...names) => (process.env.EYE_ONLY ? names.includes(process.env.EYE_ONLY) : process.env.EYE_PLANT === undefined || names.includes(PLANTS.find((p) => p.n === Number(process.env.EYE_PLANT)).red));
const claim = (name, ok, text) => {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name.padEnd(7)} ${text}`);
  if (!ok) failed += 1;
};
{
  const lost = PLANTS.filter((p) => read(p.file).split(p.from).length !== 2).map((p) => p.n);
  claim('AIMED', lost.length === 0, `each of ${PLANTS.length} plants finds its place once${lost.length ? ` (lost: ${lost})` : ''}`);
}
const { makeLoader } = require('./terrain-bake2/loader.cjs');
const overrides = {};
const plant = PLANTS.find((p) => p.n === Number(process.env.EYE_PLANT ?? 0));
if (plant !== undefined) {
  const f = path.join(os.tmpdir(), `eye-plant-${process.pid}.ts`);
  fs.writeFileSync(f, read(plant.file).replace(plant.from, () => plant.to));
  process.on('exit', () => fs.rmSync(f, { force: true }));
  overrides[at(plant.file)] = f;
}
const load = makeLoader(overrides);
const T = load(at('terrain/index.ts'));
const TL = load(at('terrain/tiles.ts'));
const EY = load(at('terrain/eye.ts'));
const HU = load(at('terrain/hue.ts'));
const U = load(at('universe.ts'));
const L = load(at('layers.ts'));
const TU = load(at('turns.ts'));
const HA = load(HOME);
const P = load(at('terrain/planet.ts'));
TL.bakeHand.start = null;
const B = T.BIOME;
const NAMES = T.BIOME_NAMES;
const systems = U.makeUniverse();
const list = L.bodiesOf(systems);

/* ------------------------------------------------------------------ WHICH */
const eyes = [];
let wrong = 0;
let bodies = 0;
for (const e of list) for (const b of e.bodies) {
  bodies += 1;
  const q = P.worldBasics(b, e.suns[0]);
  const should = b.locked === true && b.kind === 'rocky' && b.air > 0;
  if ((q.kind === 'eye') !== should) wrong += 1;
  if (q.kind === 'eye') eyes.push({ b, sun: e.suns[0], w: T.makeWorld(b, e.suns[0]), again: T.makeWorld(b, e.suns[0]) });
}
const PTS = T.fibonacci(6000);
const placeAt = (n) => [PTS[n * 3], PTS[n * 3 + 1], PTS[n * 3 + 2]];
const biomeOf = (w, [x, y, z], fp = 0.004) => {
  T.sample(w, x, y, z, T.BIOME_FOOTPRINT, true);
  const s = T.slopeOfOut();
  const h = T.sample(w, x, y, z, fp, true);
  return [T.biomeAt(w, x, y, z, h, s, 0.5), h];
};
let twice = 0;
for (const { w, again } of eyes) for (let n = 0; n < 6000; n += 37) if (biomeOf(w, placeAt(n)).join() !== biomeOf(again, placeAt(n)).join()) twice += 1;
claim('WHICH', wrong === 0 && eyes.length === 6 && twice === 0, `${eyes.length} EYE worlds of ${bodies} bodies (${eyes.map((e) => e.b.id).join(' ')}), ${wrong} wrongly named, ${twice} places differ on a second making`);

/* ------------------------------------------------------------------ OTHERS */
if (ask('OTHERS')) {
  const pinned = JSON.parse(fs.readFileSync(path.join(__dirname, 'terrain-eye-others.json'), 'utf8'));
  // (Main's own frames, from before TERRAIN READABLE: held with its switch off, which is that ground to the bit. The look since is check-terrain-readable's.)
  const { READ } = load(path.join(SF, 'terrain', 'finish.ts'));
  READ.on = false;
  const now = require('./eye-digest.cjs').digest(undefined, 3, load);
  READ.on = true;
  const off = Object.keys({ ...pinned.worlds, ...now.worlds }).filter((k) => pinned.worlds[k] !== now.worlds[k]);
  claim('OTHERS', off.length === 0 && now.facts === pinned.facts && now.counted === pinned.counted, `${now.counted} other bodies' facts ${now.facts === pinned.facts ? 'as they were' : 'MOVED'}, ${Object.keys(now.worlds).length} worlds' ground, tiles and frames as they were${off.length ? ` but for ${off.join(', ')} (another ground change meant? pin again: node Temp/eye-digest.cjs > Temp/terrain-eye-others.json)` : ''}`);
}

/* ------------------------------------------------------------------ SUN */
if (ask('SUN')) {
  const FACE = { rx: 1, ry: 0, rz: 0, ux: 0, uy: 1, uz: 0, fx: 0, fy: 0, fz: 1 };
  const M = new Float64Array(9);
  const o = { x: 0, y: 0, z: 0 };
  let worst = 0;
  let spread = 0;
  for (const { b } of eyes) {
    const orbit = systems[b.system].planets[b.planet];
    let [near, far] = [Infinity, 0];
    for (const t of [0, 0, 1.7, 40, 41, 40, 39, 12345.6, 9e5, -3, -777.7]) {
      TU.planetFrame(M, 0, systems, b.system, b.planet, t, t, FACE);
      U.placeOnOrbit(orbit, t, o);
      const d = Math.hypot(o.x, o.y, o.z);
      [near, far] = [Math.min(near, d), Math.max(far, d)];
      // Toward its sun, in the facing frame (y down), brought to the ground's own: the eye is where x is -1.
      const s = [-o.x / d, o.y / d, -o.z / d];
      const g = [0, 3, 6].map((r) => M[r] * s[0] + M[r + 1] * s[1] + M[r + 2] * s[2]);
      worst = Math.max(worst, (Math.atan2(Math.hypot(g[1], g[2]), -g[0]) * 180) / Math.PI);
    }
    spread = Math.max(spread, far / near);
  }
  claim('SUN', worst < 0.01, `the eye is ${worst.toFixed(5)} degrees from under its sun at worst (orbits stretched up to ${spread.toFixed(2)} to 1)`);
}

/* ------------------------------------------------------------------ RINGS, SAME */
// (COLD_DESERT: the bare tops of the middle's high mountains.)
const BURNT = new Set([B.BASALT, B.SALT, B.DUNES, B.HOT_DESERT, B.ROCK, B.COLD_DESERT]);
const GREEN = new Set([B.GRASS, B.SAVANNA, B.FOREST, B.BOREAL, B.JUNGLE, B.WETLAND]);
const COLD = new Set([B.ICE, B.SNOW, B.SEA_ICE, B.ROCK, B.COLD_DESERT, B.TUNDRA]);
if (ask('RINGS', 'SAME')) {
  const worst = { hot: 1, green: 1, cold: 1, same: 1 };
  let wet = 0;
  const said = [];
  for (const { b, w } of eyes) {
    const c = { hot: [0, 0], green: [0, 0], cold: [0, 0], same: [0, 0] };
    for (let n = 0; n < 6000; n += 3) {
      const p = placeAt(n);
      const mu = -p[0];
      const [biome] = biomeOf(w, p);
      const add = (k, yes) => { c[k][0] += yes ? 1 : 0; c[k][1] += 1; };
      if (mu > 0.75) { add('hot', BURNT.has(biome)); if (T.isSea(biome)) wet += 1; }
      if (mu > 0.24 && mu < 0.44 && !T.isSea(biome)) add('green', GREEN.has(biome));
      if (mu < -0.25) add('cold', COLD.has(biome));
      if (n % 33 === 0) add('same', biomeOf(w, p, 0.00005)[0] === biome);
    }
    const share = Object.fromEntries(Object.entries(c).map(([k, [a, all]]) => [k, a / all]));
    for (const k of Object.keys(worst)) worst[k] = Math.min(worst[k], share[k]);
    said.push(`${b.id} ${['hot', 'green', 'cold'].map((k) => Math.round(share[k] * 100)).join('/')}`);
  }
  claim('RINGS', wet === 0 && worst.hot > 0.97 && worst.green > 0.6 && worst.cold > 0.97, `burnt / green / cold, % of each ring: ${said.join(', ')}; ${wet} places of water under the sun`);
  claim('SAME', worst.same > 0.9, `the same ground from orbit and from the ground at ${Math.round(worst.same * 100)}% of places or more`);
}

/* ------------------------------------------------------------------ RIVERS */
if (ask('RIVERS')) {
  let ring = 0;
  let burnt = 0;
  let looked = 0;
  for (const { w } of eyes) {
    const wt = T.makeWorldTiles(w, true);
    const spots = [];
    for (let n = 0; n < 6000; n += 1) {
      const p = placeAt(n);
      const mu = -p[0];
      if ((mu > 0.8 && n % 3 === 0) || (mu > 0.2 && mu < 0.46 && n % 6 === 0)) spots.push(p);
    }
    for (const p of spots) {
      T.faceOf(p[0], p[1], p[2]);
      const [face, a, b] = T.FA;
      const level = 3;
      let t = null;
      for (let n = 0; n < 20; n += 1) { t = T.finest(wt, face, a, b, level, 1); if (t.level >= level) break; T.bakeSome(wt, 0, 1e9, () => 0, 1); }
      t.seenBy ??= true;
    }
    const walk = (t) => {
      if (t.level === 3) for (let k = 0; k < t.biome.length; k += 1) {
        const P3 = new Float64Array(3);
        const n = T.TILE - 1;
        T.facePoint(t.face, t.a0 + ((k % T.TILE) / n) * t.side, t.b0 + (Math.floor(k / T.TILE) / n) * t.side, P3);
        const mu = -P3[0];
        const river = t.biome[k] === B.SHELF && T.sample(w, P3[0], P3[1], P3[2], 0.01, false) > 0.004;
        looked += 1;
        if (river && mu > 0.8) burnt += 1;
        if (river && mu > 0.2 && mu < 0.46) ring += 1;
      }
      for (const c of t.children) if (c !== null) walk(c);
    };
    for (const r of wt.roots) walk(r);
  }
  claim('RIVERS', ring > 200 && burnt === 0, `${ring} cells of river and lake in the rings, ${burnt} in the burnt middles, of ${looked} looked at`);
}

/* ------------------------------------------------------------------ WHOLE */
if (ask('WHOLE')) {
  // The drying alone, as one function of height and sun; then the planet's own slope against its height (the noise ground, no planes).
  let step = 0;
  for (let mu = -1; mu <= 1; mu += 0.01) for (let l = -1.2; l < 1; l += 0.002) step = Math.max(step, Math.abs(EY.dryMiddle(l + 0.002, mu) - EY.dryMiddle(l, mu)), Math.abs(EY.dryMiddle(l, mu + 0.002) - EY.dryMiddle(l, mu)));
  let off = 0;
  let count = 0;
  // (Its erosion off: that layer's slope is held still on every world, planet.ts, and would hide what is asked here.)
  const w = { ...eyes[0].w, eight: false, erosion: 0 };
  const undried = { ...w, kind: 'temperate' };
  let gate = 0;
  for (let n = 0; n < 6000; n += 1) {
    const p = placeAt(n);
    const mu = -p[0];
    if (mu < 0.44 || mu > 0.66) continue;
    // (Along the ground, away from the sun: the way the drying changes.)
    const d = [1 - p[0] * p[0], -p[0] * p[1], -p[0] * p[2]];
    const dl = Math.hypot(...d);
    const u = d.map((v) => v / dl);
    const astray = (one) => {
      T.sample(one, p[0], p[1], p[2], 0.05, true);
      const said = T.OUT[1] * u[0] + T.OUT[2] * u[1] + T.OUT[3] * u[2];
      const go = (s) => { const q = p.map((v, i) => v + u[i] * s); const l = Math.hypot(...q); return T.sample(one, q[0] / l, q[1] / l, q[2] / l, 0.05, false); };
      const real = (go(1e-5) - go(-1e-5)) / 2e-5;
      return Math.abs(real - said) > 0.004 + 0.06 * Math.abs(real);
    };
    if (T.sample(w, p[0], p[1], p[2], 0.05, false) < 0.0005) continue;
    count += 1;
    const before = astray(undried);
    if (before) gate += 1;
    else if (astray(w)) off += 1;
  }
  claim('WHOLE', step < 0.02 && count > 100 && off <= 2, `no step over ${step.toFixed(4)} as the seas dry; of ${count} places there, the drying puts the slope wrong at ${off} (${gate} were rough before it)`);
}

/* ------------------------------------------------------------------ CLOUDS */
if (ask('CLOUDS')) {
  // Drawn: the same world with a sky wholly of cloud, and with none, from over the middle and over the ring.
  const E = load(path.join(SF, '..', 'engine.ts'));
  const themes = load(path.join(SF, '..', '..', 'ui', 'themes.ts'));
  const palette = {};
  // (The engine's own dyes, all a visitor's page hands the sky, CanvasBackdrop.tsx: a theme's new dye must not move a world here.)
  for (const [name, hex] of Object.entries(themes.DYES)) if (E.DYES.includes(name.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`))) palette[name.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)] = E.pixelFromHex(hex);
  const full = { rows: 16, cols: 32, sunAt: Math.PI, cloud: new Float32Array(512).fill(0.8), storm: new Float32Array(512) };
  const ts = Object.assign(T.makeTerrainState(), { riversOff: true });
  const shot = (weather) => {
    const px = new Uint32Array(120 * 120);
    // (Looking along +x from the sun: the middle of the disc is right under it. Rows: the planet's axes in the facing frame.)
    for (let n = 0; n < 40; n += 1) { px.fill(0); if (T.terrainDraw(ts, eyes[0].w, px, 120, 120, { cx: 60, cy: 60, r: 54, away: 60, lx: 0, ly: 0, lz: -1, spin: 0, tilt: 0, frame: [0, 0, 1, 0, -1, 0, 1, 0, 0], colour: palette.coral, sun: palette.white, airHeight: 0.04, palette, clock: 50, manmade: false, weather, bakeMs: 1e6 }).wanted === 0) break; }
    return px;
  };
  const [clear, cloudy] = [shot(null), shot(full)];
  const n = { middle: [0, 0], ring: [0, 0] };
  for (let y = 0; y < 120; y += 1) for (let x = 0; x < 120; x += 1) {
    const rr = Math.hypot(x + 0.5 - 60, y + 0.5 - 60) / 54;
    const mu = rr < 1 ? Math.sqrt(1 - rr * rr) : -1;
    const k = mu > 0.75 ? 'middle' : mu > 0.18 && mu < 0.45 ? 'ring' : null;
    if (k === null) continue;
    n[k][1] += 1;
    if (clear[y * 120 + x] !== cloudy[y * 120 + x]) n[k][0] += 1;
  }
  const [m, r] = [n.middle[0] / n.middle[1], n.ring[0] / n.ring[1]];
  claim('CLOUDS', r > 0.25 && m < 0.05, `under one same cloudy climate, cloud over ${Math.round(r * 100)}% of the ring and ${Math.round(m * 100)}% of the middle`);
}

/* ------------------------------------------------------------------ JUMP */
if (ask('JUMP')) {
  const ST = load(at('sim.ts'));
  const DF = load(at('def.ts'));
  const E = load(path.join(SF, '..', 'engine.ts'));
  const K = load(path.join(SF, '..', 'knobs.ts'));
  const C = load(at('climate.ts'));
  const [W, H] = [320, 180];
  const px = new Uint32Array(W * H);
  const palette = Object.fromEntries(E.DYES.map((name, n) => [name, E.pixel((n * 97 + 20) % 256, (n * 57 + 140) % 256, (n * 151 + 60) % 256)]));
  const V = K.parseValues(DF.STARFIELD_PLUS_DEF, { ...DF.STARFIELD_PLUS_OLD_DEFAULTS, dust: 0, moments: 0, music: 0, nebulae: 0, galaxy: 0, glow: 0, stars: 20, systems: 320 });
  const env = { w: W, h: H, pointer: null, solids: [], random: () => 0.5 };
  const engine = ST.starfieldplusEngine;
  const said = [];
  let good = true;
  for (const k of [43, 224]) {
    const rings = [];
    const s = ST.newStars(W, H, { atlas: null });
    ST.goTo(s, k, V, 0);
    for (let n = 0; n < 900 && s.visit.arrive < 1; n += 1) engine.step(s, V, env, 1 / 60);
    for (let n = 0; n < 240; n += 1) engine.step(s, V, env, 1 / 60);
    engine.render(s, V, px, palette, env);
    // (Near enough to see its rings, far enough that the disc is read as a flat one: nearer in, the edge of what is seen is not the edge of the ball.)
    for (let n = 0; n < 40 && !(s.pickR[0] >= 32); n += 1) {
      engine.action(s, 'wheel-in', V, { ...env, pointer: { x: s.pickX[0], y: s.pickY[0], down: false } });
      for (let q = 0; q < 12; q += 1) engine.step(s, V, env, 1 / 60);
      engine.render(s, V, px, palette, env);
    }
    const shot = (terrain, weather) => {
      s.features.terrain = terrain;
      C.WEATHER.on = weather;
      // (Every tile this view wants baked first: ground still sharpening between two shots would read as cloud.)
      for (let n = 0; n < 40; n += 1) {
        engine.render(s, V, px, palette, env);
        let wanted = 0;
        for (const seen of s.terrain.seen.values()) {
          wanted += seen.tiles.wanted.length + seen.tiles.stale.length + (seen.tiles.rivers.baked ? 0 : 1);
          T.bakeRiversSome(seen.tiles.rivers, Infinity);
          TL.bakeSome(seen.tiles, 0, 1e9, () => 0, s.terrain.frame);
        }
        if (n > 1 && wanted === 0) break;
      }
      C.WEATHER.on = true;
      return px.slice();
    };
    const o = U.placeOnOrbit(s.systems[k].planets[0], ST.simTime(s), { x: 0, y: 0, z: 0 });
    const c = s.camera;
    const l = Math.hypot(o.x, o.y, o.z);
    const S = [-(o.x * c.rx + o.y * c.ry + o.z * c.rz) / l, (o.x * c.ux + o.y * c.uy + o.z * c.uz) / l, -(o.x * c.fx + o.y * c.fy + o.z * c.fz) / l];
    for (const [name, terrain] of [['disc', false], ['ground', true]]) {
      const cloudy = shot(terrain, true);
      const clear = shot(terrain, false);
      const again = shot(terrain, true);
      const n = { middle: [0, 0], ring: [0, 0] };
      let restless = 0;
      for (let y = 0; y < H; y += 1) for (let x = 0; x < W; x += 1) {
        const nx = (x + 0.5 - s.pickX[0]) / s.pickR[0];
        const ny = (y + 0.5 - s.pickY[0]) / s.pickR[0];
        const q = nx * nx + ny * ny;
        if (q > 0.85) continue;
        const i = y * W + x;
        const mu = nx * S[0] + ny * S[1] - Math.sqrt(1 - q) * S[2];
        if (cloudy[i] !== again[i]) restless += 1;
        const where = mu > 0.78 ? 'middle' : mu > 0.16 && mu < 0.44 ? 'ring' : null;
        if (where === null) continue;
        n[where][1] += 1;
        if (cloudy[i] !== clear[i]) n[where][0] += 1;
      }
      const [m, g] = [n.middle[0] / n.middle[1], n.ring[0] / n.ring[1]];
      good = good && n.middle[1] > 300 && n.ring[1] > 300 && restless === 0 && m < 0.03 && g > 0.15;
      rings.push(g);
      said.push(`s${k}p0 ${name} ${(m * 100).toFixed(1)}/${Math.round(g * 100)}${restless ? ` (${restless} cells not still)` : ''}${n.middle[1] > 300 && n.ring[1] > 300 ? '' : ` (too little of it seen: ${n.middle[1]} cells of the middle, ${n.ring[1]} of the ring)`}`);
    }
    // (Within a quarter of the ring: the two draw their clouds each in their own way, on every world.)
    good = good && Math.abs(rings[0] - rings[1]) < 0.25;
  }
  claim('JUMP', good, `cloud over the middle/ring, %: ${said.join(', ')}`);
}

/* ------------------------------------------------------------------ REACH */
if (ask('REACH')) {
  const ST = load(at('sim.ts'));
  const DF = load(at('def.ts'));
  const E = load(path.join(SF, '..', 'engine.ts'));
  const K = load(path.join(SF, '..', 'knobs.ts'));
  const [W, H] = [456, 256];
  const px = new Uint32Array(W * H);
  const palette = Object.fromEntries(E.DYES.map((name, n) => [name, E.pixel((n * 97 + 20) % 256, (n * 57 + 140) % 256, (n * 151 + 60) % 256)]));
  const V = K.parseValues(DF.STARFIELD_PLUS_DEF, { ...DF.STARFIELD_PLUS_OLD_DEFAULTS, dust: 0, moments: 0, music: 0, nebulae: 0, galaxy: 0, glow: 0, stars: 20, systems: 320 });
  const engine = ST.starfieldplusEngine;
  const handAt = (x, y) => ({ w: W, h: H, pointer: x === null ? null : { x, y, down: false }, solids: [], random: () => 0.5 });
  const said = [];
  let least = 1;
  for (const { b } of eyes) {
    const n = { click: 0, roll: 0, seen: 0, times: 0 };
    for (let turn = 0; turn < 6; turn += 1) for (const how of ['click', 'roll']) {
      const s = ST.newStars(W, H, { atlas: null });
      ST.goTo(s, b.system, V, -1);
      for (let k = 0; k < 900 && s.visit.arrive < 1; k += 1) engine.step(s, V, handAt(null), 1 / 60);
      // (Six moments through its year: in front of its sun, beside it, behind it.)
      for (let k = 0; k < 40 + turn * 110; k += 1) engine.step(s, V, handAt(null), 1 / 60);
      engine.render(s, V, px, palette, handAt(null));
      const [x, y] = [s.pickX[b.planet], s.pickY[b.planet]];
      if (how === 'click') n.times += 1;
      if (!Number.isFinite(x) || x < 0 || y < 0 || x >= W || y >= H) continue;
      if (how === 'click') { n.seen += 1; engine.press(s, x, y, V, handAt(x, y)); for (const down of [true, false]) engine.step(s, V, { ...handAt(x, y), pointer: { x, y, down } }, 1 / 60); } else engine.action(s, 'wheel-in', V, handAt(x, y));
      if (s.visit !== null && s.visit.system === b.system && s.visit.planet === b.planet) n[how] += 1;
    }
    least = Math.min(least, n.click / n.times);
    said.push(`${b.id} ${n.click}/${n.roll} of ${n.times}${n.seen < n.times ? ` (${n.seen} in view)` : ''}`);
  }
  claim('REACH', least >= 0.5, `a click on it / rolling in over it took the view there, at so many of the moments tried: ${said.join(', ')}`);
}

/* ------------------------------------------------------------------ GREEN, EDIT, WORDS */
{
  const most = Math.max(...eyes.map(({ w }) => HU.shareAt(HU.hueOf(w), 0.2, 0.45)));
  const graded = eyes.filter(({ w }) => HU.hueOf(w).look === 'graded').length;
  const middle = Math.min(...eyes.filter(({ w }) => HU.hueOf(w).look === 'graded').map(({ w }) => HU.shareAt(HU.hueOf(w), 0.2, 0.9)));
  // With the site's own dyes, whatever ink and sun the sky gives it: the sand's colour against the forest's.
  const PA = load(at('terrain/palette.ts'));
  const E = load(path.join(SF, '..', 'engine.ts'));
  const themes = load(path.join(SF, '..', '..', 'ui', 'themes.ts'));
  const palette = {};
  for (const [name, hex] of Object.entries(themes.DYES)) if (E.DYES.includes(name.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`))) palette[name.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)] = E.pixelFromHex(hex);
  let near = 360;
  let tried = 0;
  for (const { w } of eyes) for (const world of ['mint', 'light-blue', 'salmon', 'tangerine', 'ash', 'orchid', 'daffodil', 'coral', 'lime', 'emerald']) for (const sun of ['salmon', 'tangerine', 'daffodil', 'vellum', 'white', 'light-blue']) {
    if (HU.hueOf(w).look !== 'graded') continue;
    const p = PA.huedPaletteOf(w, palette, { world: palette[world], sun: palette[sun] });
    near = Math.min(near, HU.huesApart(p[(B.DUNES + T.BIOMES) * T.TONES + 2], p[B.FOREST * T.TONES + 2]));
    tried += 1;
  }
  const { white: _white, black: _black, ...asBuilt } = palette;
  let dark = 0;
  let same = 0;
  for (const { w } of eyes) {
    const inks = { world: palette.salmon, sun: palette.salmon };
    const [full, short] = [PA.huedPaletteOf(w, palette, inks), PA.huedPaletteOf(w, asBuilt, inks)];
    for (let k = 0; k < full.length; k += 1) if (full[k] === short[k]) same += 1; else dark += 1;
  }
  claim('WHITE', dark === 0 && same > 1000, `${same} colours the same without the page's white, ${dark} not`);
  claim('GREEN', most === 0 && graded > 0 && middle === 1 && tried > 100 && near >= 75, `none of the ring takes the world's own colour, the middle of ${graded} all of it; the hot sand ${Math.round(near)} degrees of hue from the ring's green at the nearest, over ${tried} inks and suns`);
}
{
  const { b } = eyes[1];
  const ts = T.makeTerrainState();
  let now = 0;
  ts.timeNow = () => now;
  ts.riversOff = true;
  const get = () => {
    let w = null;
    for (let n = 0; n < 4; n += 1) { w = T.terrainWorld(ts, systems, b.system, b.planet); now += 400; for (let k = 0; ts.retune !== undefined && k < 1e5; k += 1) if (ts.retune.steps.next().done) ts.retune = undefined; }
    return w;
  };
  const first = get();
  const pole = [0.02, Math.sqrt(1 - 0.0008), 0.02];
  const noon = [-1, 0, 0];
  const heat = (w, p) => { T.climateAt(w, p[0], p[1], p[2], 0.01); return T.CLIMATE[0]; };
  const was = [heat(first, noon), heat(first, [1, 0, 0])];
  // (Its very own rate and lean, only no longer held: the hardest case.)
  TU.setTurning(systems, b.system, b.planet, b.spin, b.axis);
  const turned = get();
  const open = EY.isEyed(first) && !EY.isEyed(turned);
  const evened = Math.abs(heat(turned, noon) - heat(turned, [1, 0, 0]));
  let land = 0;
  for (let n = 0; n < 6000; n += 23) if (T.sample(first, ...placeAt(n), 0.01, false) !== T.sample(turned, ...placeAt(n), 0.01, false)) land += 1;
  const poles = heat(turned, noon) - heat(turned, pole);
  // (A page loaded with the edit: the world made for the first time while it turns.)
  const late = T.makeTerrainState();
  Object.assign(late, { timeNow: () => now, riversOff: true });
  const lateGet = () => { let w = null; for (let n = 0; n < 4; n += 1) { w = T.terrainWorld(late, systems, b.system, b.planet); now += 400; for (let k = 0; late.retune !== undefined && k < 1e5; k += 1) if (late.retune.steps.next().done) late.retune = undefined; } return w; };
  const lateTurned = lateGet();
  TU.resetTurning(systems, b.system);
  const lateBack = lateGet();
  let lateOff = lateTurned.kind === 'eye' && !EY.isEyed(lateTurned) && EY.isEyed(lateBack) ? 0 : 1;
  for (let n = 0; n < 6000; n += 97) if (biomeOf(lateBack, placeAt(n)).join() !== biomeOf(first, placeAt(n)).join()) lateOff += 1;
  const back = get();
  claim('EDIT', open && was[0] - was[1] > 80 && evened < 35 && poles > 10 && land === 0 && back === first && lateOff === 0, `day and night sides ${Math.round(was[0] - was[1])} degrees apart, ${Math.round(evened)} once it turns, its poles ${Math.round(poles)} colder, ${land} heights moved; RESET: ${back === first ? 'the very same world' : 'ANOTHER world'}; made while turning, then RESET: ${lateOff} differences`);
}
{
  const line = (kind) => HA.worldLine(HA.homeWorldFacts({ seed: 5, light: 1.4, kind, water: 0.3, thick: 0.5 }), true);
  const others = ['temperate', 'ocean', 'desert', 'ice', 'volcanic', 'metal', 'airless'].filter((k) => /EYE/.test(line(k)));
  const CD = load(CARD);
  const cards = (k) => { const s = CD.makeEditState(systems, list, k, 0); return s.bodies.map((b) => [b.id, CD.cardOf(s, b.id).line]); };
  const said = [];
  for (let k = 0; k < systems.length; k += 1) for (const [id, l] of cards(k)) if (/EYE/.test(l)) said.push(id);
  const { b } = eyes[0];
  TU.setTurning(systems, b.system, b.planet, b.spin * 3, b.axis);
  const turning = cards(b.system).find(([id]) => id === b.id)[1];
  TU.resetTurning(systems, b.system);
  // SPIN touched on the card and put back to the very number.
  const card = CD.makeEditState(systems, list, b.system, 0);
  const spin = CD.rowsOf(card, b.id).find((row) => row.key === 'spin');
  const away = CD.applyEdit(card, b.id, 'spin', spin.value + 5);
  const backAgain = CD.cardOf({ ...away, bodies: away.bodies.map((one) => (one.id === b.id ? { ...one, spin: b.spin } : one)) }, b.id).line;
  claim('WORDS', !/EYE/.test(backAgain) && /^AN EYE WORLD/.test(line('eye')) && others.length === 0 && said.sort().join() === eyes.map((e) => e.b.id).sort().join() && !/EYE/.test(turning), `"${line('eye')}"; no other kind says it; the card says EYE WORLD on ${said.join(' ')} and no other, and "${turning}" once one turns`);
}
void NAMES;
console.log(failed === 0 ? 'check-terrain-eye: all claims held' : `check-terrain-eye: ${failed} claim(s) failed`);
process.exit(failed === 0 ? 0 : 1);
