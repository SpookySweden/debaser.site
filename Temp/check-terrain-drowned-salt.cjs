// DROWNED and SALT WORLDS (terrain/drowned.ts, terrain/salt.ts; Luke, 2026-12-12: "DROWNED worlds,SALT worlds"): an ocean world of an old
// system is sea from pole to pole with only stacks and ring islands; a desert world of one is white pans with a flight of benches round them.
// Files it reads and plants on (named in full so checks:changed picks it up): app/lib/backdrops/starfieldplus/terrain/drowned.ts, salt.ts,
// planet.ts, biome.ts, tiles.ts, rivers.ts, finish.ts, palette.ts, hue.ts, app/lib/backdrops/starfieldplus/true-colour.ts,
// app/lib/backdrops/cyclical/edit-model.ts.
//   AIMED   every plant's target text is still in its file, once
//   WHICH   ten DROWNED and ten SALT worlds, those of the brief, the same from afar as on the ground, and the same made twice; no EYE among them
//   OTHERS  every other world as main has it (Temp/terrain-eye-others.json, pinned from main's source by Temp/eye-digest.cjs)
//   LAND    on every DROWNED world the land is small, in many pieces, none large, and no ice on its sea; both stacks and lagoons are there
//   DRY     no sea, river or lake anywhere on a SALT world, in its places or its baked tiles; its pans are wide
//   BENCHES climbing from a pan one crosses level treads and steps between, and the treads lie at the world's own shores, all round it
//   WHOLE   the slope said is the height's own, on both kinds
//   SAME    a place is the same ground from orbit and from close to, and no flat planes are cut in it (finish.ts: they made pyramids of stacks)
//   FAR     from afar a DROWNED world has its sea's hue and a SALT world its salt's; its salt is white under any world's colour
//   WORDS   the body card says DROWNED WORLD and SALT WORLD, and of no other world; edited out of it it does not; put back, or RESET, it does
// Run: npm run checks -- --names check-terrain-drowned-salt.cjs   (or: node Temp/check-terrain-drowned-salt.cjs; --plants runs every plant)
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawn } = require('node:child_process');

const SF = path.join(__dirname, '..', 'app', 'lib', 'backdrops', 'starfieldplus');
const CARD = path.join(SF, '..', 'cyclical', 'edit-model.ts');
const at = (f) => (f === 'edit-model.ts' ? CARD : path.join(SF, f));
const PLANTS = [
  { n: 1, red: 'WHICH', file: 'terrain/drowned.ts', from: 'export const OLD = 0.6;', to: 'export const OLD = 0.5;' },
  { n: 2, red: 'WHICH', file: 'true-colour.ts', from: 'hueAge({ key: `${UNIVERSE_SEED}:${body.id}`, age: 0.5 })', to: '0.5' },
  { n: 3, red: 'OTHERS', file: 'terrain/planet.ts', from: "const drowned = w.kind === 'drowned';", to: "const drowned = w.kind === 'drowned' || w.kind === 'ocean';" },
  { n: 4, red: 'LAND', file: 'terrain/drowned.ts', from: 'const FLOOR_TOP = -0.13;', to: 'const FLOOR_TOP = 0.13;' },
  { n: 5, red: 'LAND', file: 'terrain/biome.ts', from: '  drowned: [20, 28],\n', to: '' },
  { n: 6, red: 'DRY', file: 'terrain/planet.ts', from: '  salt: [0, 0],\n', to: '  salt: [0.04, 0.12],\n' },
  { n: 7, red: 'BENCHES', file: 'terrain/salt.ts', from: 'const TREAD = 0.2;', to: 'const TREAD = 2.6;' },
  { n: 8, red: 'WHOLE', file: 'terrain/drowned.ts', from: 'AT[1] = AT[1] * (1 - k1) + dk * ox + a * FB[1];', to: 'AT[1] = AT[1] * (1 - k1) + dk * ox;' },
  { n: 9, red: 'WHOLE', file: 'terrain/salt.ts', from: 'STANDS + k * (STEP[1] - STANDS)', to: 'STANDS + 0 * (STEP[1] - STANDS)' },
  { n: 10, red: 'SAME', file: 'terrain/drowned.ts', from: 'const h0 = hash32(cx, cy, hash32(cz, n + 71, w.seed));', to: 'const h0 = hash32(cx, cy, hash32(cz, n + 71, w.seed + (fp < 0.001 ? 1 : 0)));' },
  { n: 11, red: 'FAR', file: 'true-colour.ts', from: 'salt: [[[BIOME.SALT, 1]]]', to: 'salt: [[[BIOME.JUNGLE, 1]]]' },
  { n: 12, red: 'FAR', file: 'terrain/palette.ts', from: "w.kind === 'salt' && (k <", to: "w.kind === 'eye' && (k <" },
  { n: 13, red: 'WORDS', file: 'edit-model.ts', from: 'parts[0] = oldWords(state, b) ?? parts[0];', to: '' },
  { n: 14, red: 'WORDS', file: 'edit-model.ts', from: "kind: 'rocky', air: b.air, starDistance: b.orbit.a }, sun)", to: "kind: 'rocky', air: 0.008, starDistance: b.orbit.a }, sun)" },
  { n: 15, red: 'SAME', file: 'terrain/finish.ts', from: "w.kind === 'drowned' || w.kind === 'salt' ? 0 :", to: '' },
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
        const c = spawn(process.execPath, [__filename], { env: { ...process.env, OLD_PLANT: String(p.n) } });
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
const plant = PLANTS.find((p) => p.n === Number(process.env.OLD_PLANT ?? 0));
/** A plant's run asks only the claim it must turn red. */
const ask = (name) => plant === undefined || plant.red === name;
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
if (plant !== undefined) {
  const f = path.join(os.tmpdir(), `old-plant-${process.pid}.ts`);
  fs.writeFileSync(f, read(plant.file).replace(plant.from, () => plant.to));
  process.on('exit', () => fs.rmSync(f, { force: true }));
  overrides[at(plant.file)] = f;
}
const load = makeLoader(overrides);
const T = load(at('terrain/index.ts'));
const TL = load(at('terrain/tiles.ts'));
const P = load(at('terrain/planet.ts'));
const HU = load(at('terrain/hue.ts'));
const PA = load(at('terrain/palette.ts'));
const SA = load(at('terrain/salt.ts'));
const TC = load(at('true-colour.ts'));
const U = load(at('universe.ts'));
const L = load(at('layers.ts'));
const EM = load(CARD);
TL.bakeHand.start = null;
const B = T.BIOME;
const systems = U.makeUniverse();
const list = L.bodiesOf(systems);
const WANT = {
  drowned: 's14p2 s132p1 s159p1 s191p1 s192p1 s198p1 s199p0 s238p1 s252p2 s259p0',
  salt: 's63p0 s128p0 s129p0 s130p0 s138p0 s192p0 s203p0 s207p0 s238p0 s248p0',
};
const N = 40000;
const PTS = T.fibonacci(N);
const placeAt = (n) => [PTS[n * 3], PTS[n * 3 + 1], PTS[n * 3 + 2]];
const biomeOf = (w, p, fp = 0.004) => {
  T.sample(w, ...p, T.BIOME_FOOTPRINT, true);
  const s = T.slopeOfOut() * 3;
  const h = T.sample(w, ...p, fp, true);
  return [T.biomeAt(w, ...p, h, s, 0.5), h];
};
const pct = (v) => `${(v * 100).toFixed(1)}%`;

/* ------------------------------------------------------------------ WHICH */
const got = { drowned: [], salt: [] };
{
  let afar = 0;
  let eyes = 0;
  const TS = T.makeTerrainState();
  for (const e of list) for (const b of e.bodies) {
    const { kind } = P.worldBasics(b, e.suns[0]);
    if (b.moon === -1 && b.kind !== 'gas' && b.kind !== 'anomaly' && TC.worldKindOf(TS, systems, b.system, b.planet) !== kind) afar += 1;
    if (got[kind] === undefined) continue;
    if (b.locked === true) eyes += 1;
    got[kind].push({ b, sun: e.suns[0], w: null });
  }
  const names = (k) => got[k].map((o) => o.b.id).join(' ');
  let twice = 0;
  if (ask('WHICH')) for (const k of ['drowned', 'salt']) for (const o of got[k]) {
    const [one, two] = [T.makeWorld(o.b, o.sun), T.makeWorld(o.b, o.sun)];
    if (one.kind !== k) twice += 1;
    for (let n = 0; n < N; n += 331) if (biomeOf(one, placeAt(n)).join() !== biomeOf(two, placeAt(n)).join()) twice += 1;
  }
  claim('WHICH', names('drowned') === WANT.drowned && names('salt') === WANT.salt && afar === 0 && eyes === 0 && twice === 0, `${got.drowned.length} DROWNED (${names('drowned')}), ${got.salt.length} SALT (${names('salt')}); ${afar} of another kind from afar, ${eyes} of them EYES, ${twice} places differ on a second making`);
}
for (const k of ['drowned', 'salt']) for (const o of got[k]) o.w = T.makeWorld(o.b, o.sun);

/* ------------------------------------------------------------------ OTHERS */
if (ask('OTHERS')) {
  const pinned = JSON.parse(fs.readFileSync(path.join(__dirname, 'terrain-eye-others.json'), 'utf8'));
  const now = require('./eye-digest.cjs').digest(undefined, 3, load);
  const off = Object.keys({ ...pinned.worlds, ...now.worlds }).filter((k) => pinned.worlds[k] !== now.worlds[k]);
  claim('OTHERS', off.length === 0 && now.facts === pinned.facts && now.counted === pinned.counted, `${now.counted} other bodies' facts ${now.facts === pinned.facts ? 'as they were' : 'MOVED'}, ${Object.keys(now.worlds).length} worlds' ground, tiles and frames as they were${off.length ? ` but for ${off.join(', ')}` : ''}`);
}

/* ------------------------------------------------------------------ LAND */
if (ask('LAND')) {
  // The land's pieces: places of land within a step and a half of one another are one piece.
  const near = Math.sqrt((4 * Math.PI) / N) * 1.5;
  let [most, big, fewest, ice, stacks, lagoons] = [0, 0, Infinity, 0, Infinity, Infinity];
  for (const { w } of got.drowned) {
    const land = [];
    let [tall, pale] = [0, 0];
    for (let n = 0; n < N; n += 1) {
      const p = placeAt(n);
      const h = T.sample(w, ...p, 0.004, true);
      const biome = T.biomeAt(w, ...p, h, T.slopeOfOut() * 3, 0.5);
      if (h >= 0) land.push(p);
      if (h > 0.5) tall += 1;
      if (biome === B.SHELF) pale += 1;
      if (biome === B.SEA_ICE) ice += 1;
    }
    const cells = new Map();
    const key = (x, y, z) => `${Math.floor(x / near)},${Math.floor(y / near)},${Math.floor(z / near)}`;
    land.forEach((p, i) => { const k = key(...p); cells.set(k, [...(cells.get(k) ?? []), i]); });
    const seen = new Uint8Array(land.length);
    let pieces = 0;
    for (let i = 0; i < land.length; i += 1) {
      if (seen[i]) continue;
      pieces += 1;
      let size = 0;
      const todo = [i];
      seen[i] = 1;
      while (todo.length) {
        const p = land[todo.pop()];
        size += 1;
        for (let a = -1; a < 2; a += 1) for (let b = -1; b < 2; b += 1) for (let c = -1; c < 2; c += 1) for (const j of cells.get(key(p[0] + a * near, p[1] + b * near, p[2] + c * near)) ?? []) {
          if (seen[j] || Math.hypot(land[j][0] - p[0], land[j][1] - p[1], land[j][2] - p[2]) > near) continue;
          seen[j] = 1;
          todo.push(j);
        }
      }
      big = Math.max(big, size / N);
    }
    most = Math.max(most, land.length / N);
    fewest = Math.min(fewest, pieces);
    stacks = Math.min(stacks, tall);
    lagoons = Math.min(lagoons, pale / N);
  }
  claim('LAND', most > 0 && most < 0.06 && big < 0.004 && fewest >= 60 && stacks > 0 && lagoons > 0.02 && ice / N / 10 < 0.005, `land ${pct(most)} of a DROWNED world at most, in ${fewest} pieces or more, the largest ${pct(big)}; tall rock on all, shallows ${pct(lagoons)} or more, ice ${pct(ice / N / 10)}`);
}

/* ------------------------------------------------------------------ DRY */
if (ask('DRY')) {
  let [wet, looked, least, most] = [0, 0, 1, 0];
  for (const { w } of got.salt) {
    let pan = 0;
    for (let n = 0; n < N; n += 4) {
      const [biome, h] = biomeOf(w, placeAt(n));
      if (T.isSea(biome)) wet += 1;
      if (h < 0) pan += 4 / N;
    }
    least = Math.min(least, pan);
    most = Math.max(most, pan);
    // Its tiles, with whatever rivers it has made first: every root, and one deep tile a face.
    const wt = T.makeWorldTiles(w, true);
    T.bakeRiversSome(wt.rivers, Infinity);
    for (let face = 0; face < 6; face += 1) for (const level of [0, 5]) {
      for (let n = 0; n < 12; n += 1) { const t = T.finest(wt, face, 0.1, 0.1, level, 1); if (t.level >= level) break; T.bakeSome(wt, 0, 1e9, () => 0, 1); }
      const t = T.finest(wt, face, 0.1, 0.1, level, 1);
      for (const biome of t.biome) { looked += 1; if (T.isSea(biome)) wet += 1; }
    }
  }
  claim('DRY', wet === 0 && looked > 20000 && least > 0.25 && most < 0.7, `${wet} places of water on the SALT worlds (${looked} cells of tiles looked at too); pans over ${pct(least)} to ${pct(most)} of each`);
}

/* ------------------------------------------------------------------ BENCHES */
if (ask('BENCHES')) {
  // Along great circles through each world, fine enough for a step: how level the ground is in the bench country. A flight is level
  // for most of its way and climbs on little of it; ordinary slopes spread their rise over all of it.
  let least = 1;
  let few = Infinity;
  for (const { w } of got.salt) {
    const shores = SA.shoresOf(w);
    const top = shores[SA.BENCHES] * SA.STANDS;
    const rises = [];
    const treads = new Set();
    for (let c = 0; c < 24; c += 1) {
      const [a, b] = [placeAt(c * 877 + 5), placeAt(c * 1201 + 9000)];
      const d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
      const u = b.map((v, i) => v - d * a[i]);
      const l = Math.hypot(...u);
      let was = null;
      for (let t = 0; t < 3; t += 0.0005) {
        const h = T.sample(w, ...a.map((v, i) => v * Math.cos(t) + (u[i] / l) * Math.sin(t)), 0.0005, false);
        if (was !== null && h > 0 && h < top && was > 0 && was < top) {
          rises.push(Math.abs(h - was));
          if (Math.abs(h - was) < 0.0015) for (let n = 0; n < SA.BENCHES; n += 1) if (h >= shores[n] * SA.STANDS && h < shores[n] * SA.STANDS + 0.35 * (shores[n + 1] - shores[n])) treads.add(n);
        }
        was = h;
      }
    }
    rises.sort((x, y) => y - x);
    const all = rises.reduce((x, y) => x + y, 0);
    let sum = 0;
    for (let n = 0; n < rises.length * 0.3; n += 1) sum += rises[n];
    least = Math.min(least, sum / all);
    few = Math.min(few, treads.size);
  }
  claim('BENCHES', least > 0.75 && few === SA.BENCHES, `${pct(least)} or more of the climbing is done on the steepest three tenths of the way; level ground at ${few} of ${SA.BENCHES} old shores or more on every SALT world`);
}

/* ------------------------------------------------------------------ WHOLE */
if (ask('WHOLE')) {
  // (The noise ground, its erosion and its ranges off: those layers' slopes are held still in part on every world, planet.ts, and would hide what is asked here.)
  const said = [];
  let good = true;
  for (const k of ['drowned', 'salt']) {
    let [off, count, step] = [0, 0, 0];
    for (const { w: made } of got[k].slice(0, 4)) {
      const w = { ...made, eight: false, erosion: 0, rangeAmp: 0 };
      for (let n = 0; n < N; n += 1) {
        const p = placeAt(n);
        if (k === 'drowned' && T.sample(w, ...p, 0.002, false) < -0.06) continue;
        if (k === 'salt' && n % 12 !== 0) continue;
        T.sample(w, ...p, 0.002, true);
        const g = [T.OUT[1], T.OUT[2], T.OUT[3]];
        // Along one direction of its own, not the slope's (a slope wrong across it would pass).
        const d = placeAt((n * 7919) % N);
        const out = d[0] * p[0] + d[1] * p[1] + d[2] * p[2];
        const u = d.map((v, i) => v - out * p[i]);
        const l = Math.hypot(...u);
        if (l < 0.01) continue;
        const go = (s) => { const q = p.map((v, i) => v + (u[i] / l) * s); const m = Math.hypot(...q); return T.sample(w, q[0] / m, q[1] / m, q[2] / m, 0.002, false); };
        const real = (go(2e-7) - go(-2e-7)) / 4e-7;
        const told = (g[0] * u[0] + g[1] * u[1] + g[2] * u[2]) / l;
        count += 1;
        step = Math.max(step, Math.abs(go(1e-9) - go(-1e-9)));
        if (Math.abs(real - told) > 0.05 + 0.03 * Math.abs(real)) off += 1;
      }
    }
    good = good && count > 2000 && off / count < 0.01 && step < 0.0001;
    said.push(`${k} ${off} of ${count} places wrong, no step over ${step.toExponential(0)}`);
  }
  claim('WHOLE', good, `the slope against the height: ${said.join('; ')}`);
}

/* ------------------------------------------------------------------ SAME */
if (ask('SAME')) {
  const said = [];
  let good = true;
  let planes = 0;
  const SEA = new Set([B.DEEP, B.SEA, B.SHELF, B.SEA_ICE]);
  for (const k of ['drowned', 'salt']) {
    let least = 1;
    let gone = 0;
    let land = 0;
    for (const { w } of got[k]) {
      let [same, all] = [0, 0];
      const plain = { ...w, eight: false };
      for (let n = 0; n < N; n += 9) {
        const p = placeAt(n);
        // (Of a DROWNED world, its islands and shallows only: its open sea would hide them.)
        const [far, h] = biomeOf(w, p, 0.004);
        if (k === 'drowned' && h < -0.07) continue;
        const [close, hc] = biomeOf(w, p, 0.00005);
        if (Math.abs(hc - T.sample(plain, ...p, 0.00005, false)) > 1e-9) planes += 1;
        all += 1;
        if (k === 'drowned' ? SEA.has(far) === SEA.has(close) : h < 0 === hc < 0) same += 1;
        if (h > 0.3) { land += 1; if (hc < 0) gone += 1; }
      }
      least = Math.min(least, same / all);
    }
    good = good && least > 0.85 && land > 20 && gone / land < 0.03;
    said.push(`${k} ${pct(least)} or more (${gone} of ${land} high places gone)`);
  }
  claim('SAME', good && planes === 0, `land and sea, pan and shore the same from orbit as from the ground: ${said.join('; ')}; ${planes} places cut flat`);
}

/* ------------------------------------------------------------------ FAR */
if (ask('FAR')) {
  const { palette } = require('./old-draw.cjs');
  let sea = 0;
  let salt = 0;
  let tinted = 0;
  for (const k of ['drowned', 'salt']) for (const { b, sun } of got[k]) for (const own of ['mint', 'light-blue', 'salmon', 'tangerine', 'orchid', 'daffodil', 'coral']) {
    const hw = P.hueWorldOf(b, sun);
    const pal = PA.huedPaletteOf(hw, palette, { world: palette[own], sun: palette.vellum });
    const natural = PA.paletteOf(hw, palette, { world: palette[own], sun: palette.vellum });
    const ink = TC.faceInk(k, palette, palette[own], palette.vellum, hw);
    const main = natural[(k === 'salt' ? B.SALT : B.SEA) * T.TONES + 2];
    // (Salt too near grey to have a hue leaves a world its own ink.)
    const apart = ink === palette[own] ? 0 : HU.huesApart(ink, main);
    if (k === 'salt') {
      salt = Math.max(salt, apart);
      for (const half of [0, T.BIOMES]) for (const on of [B.SALT, B.SAND]) for (let n = 0; n < T.TONES; n += 1) if (pal[(on + half) * T.TONES + n] !== natural[on * T.TONES + n]) tinted += 1;
    } else sea = Math.max(sea, apart);
  }
  claim('FAR', sea < 25 && salt < 25 && tinted === 0, `from afar at most ${Math.round(sea)} degrees of hue from the sea, ${Math.round(salt)} from the salt; ${tinted} tones of salt or its dust in a world's own colour`);
}

/* ------------------------------------------------------------------ WORDS */
if (ask('WORDS')) {
  let [right, wrong] = [0, 0];
  const want = new Map([...got.drowned.map((o) => [o.b.id, 'DROWNED WORLD']), ...got.salt.map((o) => [o.b.id, 'SALT WORLD'])]);
  for (let k = 0; k < systems.length; k += 1) {
    const s = EM.makeEditState(systems, list, k);
    for (const b of s.bodies) {
      const line = EM.cardOf(s, b.id).line;
      const name = want.get(b.id);
      if (name !== undefined ? line.startsWith(name) : /DROWNED|SALT/.test(line)) name !== undefined ? (right += 1) : (wrong += 1);
    }
  }
  const says = (s, id) => EM.cardOf(s, id).line.split(' · ')[0];
  const turns = [];
  for (const id of ['s14p2', 's63p0']) {
    const s = EM.makeEditState(systems, list, Number(/\d+/.exec(id)[0]));
    const air = s.bodies.find((b) => b.id === id).air * 100;
    // (Its air taken away, on its rails: a look's edit. Then given back; then RESET.)
    const rails = (v) => ({ ...s, bodies: s.bodies.map((b) => (b.id === id ? { ...b, air: v / 100 } : b)) });
    const metal = { ...s, bodies: s.bodies.map((b) => (b.id === id ? { ...b, type: 'metal' } : b)) };
    const far = { ...s, bodies: s.bodies.map((b) => (b.id === id ? { ...b, orbit: { ...b.orbit, a: b.orbit.a * 6 } } : b)) };
    turns.push([says(s, id), says(rails(0), id), says(rails(air), id), says(metal, id), says(far, id), says(EM.reset(metal), id)]);
  }
  const ok = turns.every(([made, bare, back, metal, far, reset]) => /DROWNED|SALT/.test(made) && !/DROWNED|SALT/.test(bare) && back === made && !/DROWNED|SALT/.test(metal) && !/DROWNED|SALT/.test(far) && reset === made);
  claim('WORDS', right === 20 && wrong === 0 && ok, `${right} cards say it, ${wrong} say it wrongly; as made, without air, air back, made metal, far out, RESET: ${turns.map((t) => t.join(' / ')).join(' and ')}`);
}

console.log(failed === 0 ? 'DROWNED and SALT worlds: all claims hold' : `${failed} claim(s) failed`);
process.exit(failed === 0 ? 0 : 1);
