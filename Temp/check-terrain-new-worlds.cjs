// NEW WORLDS: DROWNED, SALT and SHATTERED on the new ground (docs/lanes/new-worlds/). Files it reads and plants on (named in full so checks:changed picks it
// up): app/lib/backdrops/starfieldplus/terrain/planet.ts, read.ts, salt.ts, shattered.ts, drowned.ts, globe.ts, app/lib/backdrops/cyclical/edit-model.ts.
//   AIMED   every plant's target text is still in its file, once
//   AGREE   on every planet of the 320 systems the EDIT card names the kind the ground is made of, whatever kind it is
//   ONE     no world could be two of the three; an EYE world stays one at any age; at a middling age none of the three is ever made
//   LIP     each step of a SALT world has one lit edge: over the dark rock of its face the lip, a seventh lighter than the sand or more; pan, sand and rock are clearly three
//   PALE    a DROWNED world's shallows are a fifth lighter than an ocean world's and never near white
//   SEAM    a SHATTERED world's seam is one orange by day, and never fills the picture as you arrive (a quarter of the land in view at most, over the worst seam place)
//   POP     nothing jumps where the close look's rays begin (0.03 radii up): or where that look itself begins (0.045): the ground just over and just under each height is the same picture but for a twentieth
//   STEADY  the three stay put as the view moves: dragged low, coming down, standing still, by the new ground's own meter
// Run: npm run checks -- --names check-terrain-new-worlds.cjs   (--plants runs every plant)
// (What this asks about is behind switches that are off: they are turned on in memory here, in every process it starts.)
{ const S = require('./terrain-bake2/loader.cjs'); S.switchOn(...S.KINDS_ON, 'READ.on'); }
const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');
const { load, fly, paletteOf, TERRAIN, text } = require('./terrain-readable/lib.cjs');
const { measure } = require('./terrain-readable/flicker.cjs');
const CARD = path.join(__dirname, '..', 'app', 'lib', 'backdrops', 'cyclical', 'edit-model.ts');
const PLANTS = [
  { n: 1, red: 'AGREE', at: ['edit-model.ts', "shattered: 'SHATTERED WORLD', ", ''] },
  { n: 2, red: 'ONE', at: ['planet.ts', "if (body.locked === true || HELD.has(body)) return 'eye';", "if (body.locked === true && age > 0.06) return 'eye';"] },
  { n: 3, red: 'LIP', at: ['read.ts', 'const LIP = 0.5;', 'const LIP = 0;'] },
  { n: 4, red: 'LIP', at: ['read.ts', "(w.kind === 'salt' && family === DRY)", 'false'] },
  { n: 5, red: 'LIP', at: ['salt.ts', "if (ON_STEP[0] === 2) return 'SAND';", ''] },
  { n: 6, red: 'PALE', at: ['read.ts', 'const PALE_SHALLOWS = [0.12, 0.2, 0.3, 0.34, 0.38];', 'const PALE_SHALLOWS = [0, 0, 0, 0, 0];'] },
  { n: 7, red: 'SEAM', at: ['read.ts', 'if (n > 0) for (const b of [BIOME.LAVA, BIOME.RUST])', 'if (n > 9) for (const b of [BIOME.LAVA, BIOME.RUST])'] },
  { n: 8, red: 'SEAM', at: ['shattered.ts', '0.45 * fp', '4 * fp'] },
  { n: 10, red: 'POP', at: ['globe.ts', 'closeIn = 1e-6;', 'closeIn = 0;'] },
  { n: 11, red: 'POP', at: ['globe.ts', 'if (clean) MARKS', 'if (false) MARKS'] },
  { n: 9, red: 'STEADY', at: ['globe.ts', 'const biome = read ? KINDS[((y - ys) << 3) | (x - xs)] : sBiome[s];', 'const biome = sBiome[s];'], and: ['globe.ts', 'const DITH = read ? FLAT : BAYER4;', 'const DITH = BAYER4;'], also: ['globe.ts', 'const dithered = !read && (', 'const dithered = ('] },
];
const PLANT = Number(process.env.NEW_WORLDS_PLANT ?? 0);
if (process.argv.includes('--plants')) {
  const list = [...PLANTS];
  let bad = 0;
  const one = async () => {
    for (let p = list.shift(); p !== undefined; p = list.shift()) {
      const out = await new Promise((done) => { let t = ''; const c = spawn(process.execPath, [__filename], { env: { ...process.env, NEW_WORLDS_PLANT: String(p.n) } }); c.stdout.on('data', (d) => (t += d)); c.stderr.on('data', (d) => (t += d)); c.on('close', () => done(t)); });
      const red = out.split('\n').filter((l) => l.startsWith('FAIL')).map((l) => l.split(/\s+/)[1]);
      if (!red.includes(p.red)) bad += 1;
      console.log(`PLANT ${p.n} (${p.red}): ${red.includes(p.red) ? 'red as wanted' : `NOT RED\n${out.slice(-600)}`}`);
    }
  };
  Promise.all([one(), one(), one(), one()]).then(() => { console.log(bad === 0 ? 'check-terrain-new-worlds --plants: every plant turned its claim red' : `${bad} plant(s) did not`); process.exit(bad === 0 ? 0 : 1); });
} else {
  let failed = 0;
  const claim = (name, ok, said) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name.padEnd(7)} ${said}`); if (!ok) failed += 1; };
  const plant = PLANTS.find((p) => p.n === PLANT);
  const asks = (name) => (process.env.NEW_WORLDS_ONLY ? process.env.NEW_WORLDS_ONLY === name : plant === undefined || plant.red === name);
  const swaps = plant === undefined ? [] : [plant.at, plant.and, plant.also].filter(Boolean);
  const lost = PLANTS.flatMap((p) => [p.at, p.and, p.also].filter(Boolean)).filter(([f, from]) => text(f === 'edit-model.ts' ? CARD : path.join(TERRAIN, f)).split(from).length !== 2);
  claim('AIMED', lost.length === 0, lost.length === 0 ? `${PLANTS.length} plants, each text in its file once` : lost.map((l) => l.join(': ')).join('; '));
  const L = load({ plants: swaps.filter(([f]) => f !== 'edit-model.ts') });
  const all = L.Bo.makeBodies(L.systems);
  const planets = all.flatMap((e, k) => e.bodies.filter((b) => b.moon === -1 && b.planet >= 0).map((b) => ({ b, k, sun: e.suns[0] })));
  const light = (c) => 0.3 * (c & 255) + 0.59 * ((c >>> 8) & 255) + 0.11 * ((c >>> 16) & 255);
  const B = L.G_BIOME;
  const pal = paletteOf(L);

  if (asks('AGREE')) {
    // (Its own loader with the card's file, planted in memory where the plant is there.)
    const { makeLoader } = require('./terrain-bake2/loader.cjs');
    const over = {};
    const swap = swaps.find(([f]) => f === 'edit-model.ts');
    if (swap !== undefined) { const at = path.join(fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'card-')), 'edit-model.ts'); fs.writeFileSync(at, text(CARD).replace(swap[1], swap[2])); over[CARD] = at; }
    const get = makeLoader(over);
    const E = get(CARD);
    const P = get(path.join(TERRAIN, 'planet.ts'));
    const WORDS = { temperate: 'TEMPERATE', ocean: 'OCEAN', desert: 'DESERT', ice: 'ICE', volcanic: 'VOLCANIC', metal: 'METAL', airless: 'AIRLESS', eye: 'EYE', drowned: 'DROWNED', salt: 'SALT', shattered: 'SHATTERED' };
    const count = {};
    const off = [];
    for (let k = 0; k < all.length; k += 1) {
      const s = E.makeEditState(L.systems, all, k, 0);
      for (const b of all[k].bodies.filter((one) => one.moon === -1 && one.planet >= 0 && one.kind !== 'gas' && one.kind !== 'anomaly')) {
        const { kind } = P.makeWorld(b, all[k].suns[0]);
        count[kind] = (count[kind] ?? 0) + 1;
        const line = E.cardOf(s, b.id).line;
        if (!line.startsWith(`${WORDS[kind]} WORLD`)) off.push(`${b.id} ${kind}: ${line}`);
      }
    }
    claim('AGREE', off.length === 0 && count.drowned === 10 && count.salt === 10 && count.shattered === 21, off.length > 0 ? `${off.length} cards say another kind than the ground: ${off.slice(0, 3).join('; ')}` : `the card names the ground on all ${Object.values(count).reduce((a, b) => a + b, 0)} (${Object.entries(count).map(([k, n]) => `${k} ${n}`).join(', ')})`);
  }
  if (asks('ONE')) {
    const three = new Set(['drowned', 'salt', 'shattered']);
    let [two, eye, mid, n] = [0, 0, 0, 0];
    for (let l = 0.1; l < 3; l += 0.05) for (let roll = 0.02; roll < 1; roll += 0.05) {
      const kind = (age, locked = false) => L.T.kindOf({ kind: 'rocky', air: 0.01, locked }, l, roll, age);
      const met = new Set([0.05, 0.07, 0.09, 0.11, 0.3, 0.5, 0.6, 0.61, 0.7, 0.85].map((age) => kind(age)));
      if ([...met].filter((k) => k !== 'shattered' && three.has(k)).length > 1) two += 1;
      for (const age of [0.05, 0.5, 0.85]) if (kind(age, true) !== 'eye') eye += 1;
      for (const age of [0.1, 0.3, 0.5, 0.6]) if (three.has(kind(age)) || kind(age) !== kind(0.5)) mid += 1;
      n += 1;
    }
    claim('ONE', two === 0 && eye === 0 && mid === 0, `${n} mixes of sunlight and chance: ${two} could be both old kinds, ${eye} EYE worlds lost to their age, ${mid} of a middling age are other than they were`);
  }
  if (asks('LIP')) {
    const RE = L.READ;
    let [lip, sand, pan, rock, hue] = [9, 0, 9, 9, 999];
    const apart = (a, b) => Math.max(...[0, 8, 16].map((k) => Math.abs(((a >>> k) & 255) * light(b) - ((b >>> k) & 255) * light(a)) / light(b)));
    let [with_, steps] = [0, 0];
    for (const { b, sun } of planets) {
      const w = L.T.makeWorld(b, sun);
      if (w.kind !== 'salt') continue;
      for (const own of ['mint', 'coral', 'royal-blue']) {
        const ink = RE.fourInks(w, L.PAL.huedPaletteOf(w, pal, { world: pal[own], sun: pal.salmon }, true), L.HUE.hueOf(w), RE.kindsOn(w), pal, pal.white);
        const t = (k, n = 2) => light(ink[k * L.T.TONES + n]);
        lip = Math.min(lip, t(B.SAND) / t(B.DUNES), t(B.SAND, 3) / t(B.DUNES, 3), t(B.SAND, 1) / t(B.RUST, 1));
        pan = Math.min(pan, t(B.SALT) / t(B.DUNES));
        hue = Math.min(hue, apart(ink[B.SALT * L.T.TONES + 2], ink[B.DUNES * L.T.TONES + 2]));
        rock = Math.min(rock, t(B.DUNES) / t(B.RUST));
        sand += 1;
      }
      // Out over the first great step, from many places on its foot: the rock is followed by the lip.
      const pts = L.T.fibonacci(700);
      for (let n = 0; n < 700; n += 1) {
        const p = [pts[n * 3], pts[n * 3 + 1], pts[n * 3 + 2]];
        const kindAt = (q) => { const h = L.T.sample(w, ...q, 0.002, true); return L.T.biomeAt(w, ...q, h, L.T.slopeOfOut()); };
        if (kindAt(p) !== B.RUST || L.SALT.OUTWARD[0] >= L.SALT.SHORES * L.SALT.APART) continue;
        const up = [L.SALT.OUTWARD[1], L.SALT.OUTWARD[2], L.SALT.OUTWARD[3]];
        const l = Math.hypot(...up);
        let next = B.RUST;
        for (let s = 1; s < 60 && next === B.RUST; s += 1) { const q = p.map((v, i) => v + (up[i] / l) * s * 0.0007); const r = Math.hypot(...q); next = kindAt(q.map((v) => v / r)); }
        if (next !== B.RUST) { steps += 1; if (next === B.SAND) with_ += 1; }
      }
    }
    claim('LIP', lip >= 1.15 && pan >= 1.08 && hue >= 20 && rock >= 1.5 && steps > 100 && with_ / steps > 0.85, `at ${with_} of ${steps} places the rock of a step ends in its lit lip, ${lip.toFixed(2)} times as light as the sand beside it or more; the pan ${pan.toFixed(2)} times the sand and another colour (${hue.toFixed(0)} of 255 apart at one light), the sand ${rock.toFixed(2)} times the rock, on ${sand} palettes`);
  }
  if (asks('PALE')) {
    const shelf = (w, own) => light(L.READ.fourInks(w, L.PAL.huedPaletteOf(w, pal, { world: pal[own], sun: pal.salmon }, false), L.HUE.hueOf(w), L.READ.kindsOn(w), pal, pal.white)[B.SHELF * L.T.TONES + 2]);
    let [least, most] = [9, 0];
    for (const { b, sun } of planets) {
      const w = L.T.makeWorld(b, sun);
      if (w.kind !== 'drowned') continue;
      for (const own of ['mint', 'coral', 'royal-blue']) { const now = shelf(w, own); least = Math.min(least, now / shelf({ ...w, kind: 'ocean' }, own)); most = Math.max(most, now / 255); }
    }
    claim('PALE', least >= 1.2 && most <= 0.8, `its shallows are ${least.toFixed(2)} times as light as an ocean world's or more, ${most.toFixed(2)} of white at most`);
  }
  if (asks('SEAM')) {
    let worst = 0;
    let oranges = 0;
    const said = [];
    for (const id of ['s12p0', 's240p0', 's37p0']) {
      let glow = 0;
      const seen = new Set();
      fly(L, { id, path: 'down', away: 1.006, frames: 60, every: 6, clouds: false, W: 240, H: 135 }, (f) => {
        const { sBiome, sHit } = f.probe;
        let [lava, land] = [0, 0];
        for (let k = 0; k < f.probe.PROBE_AT.GW * Math.floor(f.H / f.probe.PROBE_AT.SN); k += 1) { if (sHit[k] !== 1 || sBiome[k] === 255) continue; const b = sBiome[k] % L.T.BIOMES; if (b > B.SEA_ICE) { land += 1; if (b === B.LAVA) lava += 1; } }
        if (land > 200) glow = Math.max(glow, lava / land);
      });
      const w = require('./terrain-readable/lib.cjs').worldOf(L, null, 0, id).w;
      const ink = L.READ.fourInks(w, L.PAL.huedPaletteOf(w, pal, { world: pal.mint, sun: pal.salmon }, true), L.HUE.hueOf(w), L.READ.kindsOn(w), pal, pal.white);
      for (const half of [0, L.T.BIOMES]) for (let n = 1; n < L.T.TONES; n += 1) seen.add(ink[(B.LAVA + half) * L.T.TONES + n]);
      oranges = Math.max(oranges, seen.size);
      worst = Math.max(worst, glow);
      said.push(`${id} ${(100 * glow).toFixed(0)}%`);
    }
    claim('SEAM', oranges === 1 && worst <= 0.25 && worst > 0.02, `${oranges} orange by day; on the way down onto a seam at most ${said.join(', ')} of the land in view glows`);
  }
  if (asks('POP')) {
    const said = [];
    let ok = true;
    for (const [kind, id] of [['drowned', 's199p0'], ['salt', 's203p0'], ['shattered', 's12p0']]) {
      const at = (away) => { let px; fly(L, { id, path: 'still', frames: 1, away, clouds: false }, (f) => { px = f.px.slice(); }); return px; };
      const got = [1.045, 1.03].map((high) => {
        const [over, under] = [at(high + 2e-5), at(high - 2e-5)];
        let off = 0;
        for (let n = 0; n < over.length; n += 1) if (over[n] !== under[n]) off += 1;
        return off / over.length;
      });
      if (Math.max(...got) > 0.05) ok = false;
      said.push(`${kind} ${got.map((v) => (100 * v).toFixed(1)).join(' and ')}%`);
    }
    claim('POP', ok, `over and under the heights the close look and its rays begin at, another colour: ${said.join(', ')} of the picture (5 at most)`);
  }
  if (asks('STEADY')) {
    const MOST = { drag: 2.5, down: 17, still: 1.5 };
    const said = [];
    let ok = true;
    for (const [kind, id] of [['drowned', 's199p0'], ['salt', 's203p0'], ['shattered', 's12p0']]) {
      const got = [{ path: 'drag', away: 1.012, frames: 10, skip: 40 }, { path: 'drag', away: 1.05, frames: 10, skip: 40 }, { path: 'down', away: 1.006, frames: 180 }, { path: 'still', away: 1.05, frames: 8, skip: 40 }].map((p) => [p.path, measure(L, { id, ...p }).change]);
      if (got.some(([way, v]) => v > MOST[way])) ok = false;
      said.push(`${kind} ${got.map(([way, v]) => `${way} ${v}`).join(', ')}`);
    }
    claim('STEADY', ok, `% of the ground that changes from one picture to the next: ${said.join('; ')} (at most ${JSON.stringify(MOST)})`);
  }
  console.log(failed === 0 ? 'check-terrain-new-worlds: all claims held' : `${failed} claim(s) failed`);
  process.exit(failed === 0 ? 0 : 1);
}
