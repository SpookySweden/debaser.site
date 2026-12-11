/**
 * CYCLICAL OMEGA: COLOURS MIX's RAINBOW SYSTEMS (Luke, 2026-12-11: "one in 50 systems, rainbow and much more common inside
 * black hole vaults"). `app/lib/backdrops/starfieldplus/mix.ts`. MIX itself is check-starfieldplus-omega's.
 *
 * What the sky draws, not what the code says. Each system of four galaxies, alone (its sun, planets and moons), close up and
 * from afar: drawn in MIX it is SKY's picture or RAINBOW's, cell for cell, never a blend of the two (a rainbow sun with SKY
 * planets), and the same one close and far. About one in 50 is RAINBOW's; in a galaxy marked as inside a sealed vault
 * (`inVault`) about one in four.
 *
 * Compiled fresh on every run:
 *   npx tsc app/lib/backdrops/cyclical/dive.ts app/lib/backdrops/cyclical/def.ts app/lib/backdrops/starfieldplus/def.ts app/lib/backdrops/starfieldplus/mix.ts app/lib/backdrops/knobs.ts app/lib/backdrops/engine.ts app/lib/ui/themes.ts --outDir Temp/cyclical-mix-out --rootDir app/lib --module commonjs --target es2020 --moduleResolution node --skipLibCheck --esModuleInterop --strict
 */
const assert = require('node:assert/strict');
const path = require('node:path');

// MIX_OUT: only for the plants and the pictures, never set by `npm run checks`.
const ROOT = process.env.MIX_OUT || path.join(__dirname, 'cyclical-mix-out');
const at = (file) => require(path.join(ROOT, 'backdrops', file));
const O = at('cyclical/dive.js');
const G = at('cyclical/galaxies.js');
const PL = at('cyclical/places.js');
const ST = at('starfieldplus/sim.js');
const P = at('starfieldplus/powers.js');
const K = at('knobs.js');
const E = at('engine.js');
const M = at('starfieldplus/mix.js');
const { CYCLICAL_DEF } = at('cyclical/def.js');
const { DYES } = require(path.join(ROOT, 'ui/themes.js'));

const W = 160;
const H = 100;
const kebab = (name) => name.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);
const all = Object.fromEntries(Object.entries(DYES).map(([name, hex]) => [kebab(name), E.pixelFromHex(hex)]));
const palette = Object.fromEntries(E.DYES.map((name) => [name, all[name]]));
const env = { w: W, h: H, pointer: null, solids: [], random: () => 0.5, ground: 0, still: true };

assert.equal(K.parseValues(CYCLICAL_DEF, {}).colours, 'mix', 'OMEGA starts on MIX');

/* ------------------------------------------------------------------ the sky */
const BARE = { stars: 0, galaxy: 0, nebulae: 0, moments: 0, dust: 0, holes: 0, flybys: 0, drift: 0, spin: 0, twinkle: 0, afterglow: 0, dustlight: 0, crowd: 0, orbits: 0, time: 0, size: 5 };
const values = (colours, more = {}) => K.parseValues(CYCLICAL_DEF, { ...BARE, ...more, colours });
const GALAXIES = [{ name: 'HOME', seed: G.HOME_SEED }];
for (const [kind, seed, age] of [['spiral', 90210, 0.2], ['giant', 60606, 0.9], ['dwarf', 31337, 0.6]]) {
  G.rememberGalaxy(seed, { kind, heart: PL.heartOf(kind, seed) });
  GALAXIES.push({ name: kind, seed, age });
}
const same = (a, b) => a.length === b.length && a.every((p, n) => p === b[n]);
const lit = (a) => a.reduce((sum, p) => sum + (p !== 0 ? 1 : 0), 0);

/** The picture of `sky` in each of COLOURS' looks, each from a fresh copy of the same moment. */
function pictures(make, more, step) {
  const out = {};
  for (const colours of ['sky', 'rainbow', 'mix']) {
    const sky = make();
    const v = values(colours, more);
    step(sky, v);
    const pixels = new Uint32Array(W * H);
    ST.renderStars(sky, v, pixels, palette, env);
    out[colours] = pixels;
  }
  return out;
}

/* ------------------------------------------------------------------ each system, close and far */
function census(galaxy, vault) {
  const base = O.galaxyOf(galaxy.seed, env, galaxy.age);
  const n = base.systems.length;
  let wild = 0;
  let told = 0;
  for (let k = 0; k < n; k += 1) {
    const make = () => {
      const sky = O.galaxyOf(galaxy.seed, env, galaxy.age);
      sky.portrait = null;
      sky.holes = [];
      for (let m = 0; m < sky.systems.length; m += 1) if (m !== k) sky.sb.how[m] = P.GONE;
      if (vault) M.inVault(sky, true);
      return sky;
    };
    const kinds = [];
    for (const zoom of [1, 9]) {
      const p = pictures(make, {}, (sky, v) => {
        ST.goTo(sky, k, v);
        sky.visit.arrive = 1;
        for (let f = 0; f < 2; f += 1) {
          sky.visit.zoom = sky.visit.shown = zoom;
          sky.visit.swing = 0;
          ST.stepStars(sky, v, env);
        }
        sky.visit.zoom = sky.visit.shown = zoom;
      });
      if (lit(p.mix) === 0 || same(p.sky, p.rainbow)) continue;
      const kind = same(p.mix, p.sky) ? 'sky' : same(p.mix, p.rainbow) ? 'rainbow' : 'neither';
      assert.notEqual(kind, 'neither', `${galaxy.name} system ${k} at zoom ${zoom}: MIX draws it as neither SKY nor RAINBOW`);
      kinds.push(kind);
    }
    if (kinds.length === 0) continue;
    assert.ok(kinds.every((kind) => kind === kinds[0]), `${galaxy.name} system ${k}: ${kinds.join(' close, ')} far (it changes look with distance)`);
    told += 1;
    if (kinds[0] === 'rainbow') wild += 1;
  }
  return { wild, told };
}

let wild = 0;
let told = 0;
for (const galaxy of GALAXIES) {
  const one = census(galaxy, false);
  console.log(`  ${galaxy.name}: ${one.wild} of ${one.told} systems RAINBOW`);
  wild += one.wild;
  told += one.told;
}
assert.ok(told > 500, `enough systems told apart (${told})`);
const share = wild / told;
assert.ok(share > 1 / 120 && share < 1 / 22, `about one system in 50 is RAINBOW (${wild} of ${told}, one in ${(told / Math.max(1, wild)).toFixed(0)})`);
console.log(`MIX: ${wild} of ${told} systems RAINBOW (one in ${(told / Math.max(1, wild)).toFixed(0)}), the rest SKY, close and far alike`);

const vault = census(GALAXIES[0], true);
const vaultShare = vault.wild / vault.told;
assert.ok(vaultShare > 0.15 && vaultShare < 0.38, `inside a vault about one in four (${vault.wild} of ${vault.told})`);
console.log(`In a vault: ${vault.wild} of ${vault.told} RAINBOW (one in ${(vault.told / Math.max(1, vault.wild)).toFixed(1)})`);
console.log('check-cyclical-mix: ok');
