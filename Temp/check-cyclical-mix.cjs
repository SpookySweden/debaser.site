/**
 * CYCLICAL OMEGA: COLOURS MIX's RAINBOW SYSTEMS (Luke, 2026-12-11: "one in 50 systems, rainbow and much more common inside
 * black hole vaults"). `app/lib/backdrops/starfieldplus/mix.ts`. MIX itself is check-starfieldplus-omega's.
 *
 * What the sky draws, not what the code says. Each system of four galaxies, alone (its sun, planets and moons), close up and
 * from afar: drawn in MIX it is SKY's picture or RAINBOW's, cell for cell, never a blend of the two (a rainbow sun with SKY
 * planets), and the same one close and far. About one in 50 is RAINBOW's; in a galaxy marked as inside a sealed vault
 * (`inVault`) about one in four. And on the web: the galaxies inside dark matter's sealed vaults, found here from its own
 * vaults, are the ones `dotInVault` names, and a dive into one lands in a galaxy with one system in four RAINBOW.
 *
 * Compiled fresh on every run:
 *   npx tsc app/lib/backdrops/cyclical/dive.ts app/lib/backdrops/cyclical/def.ts app/lib/backdrops/starfieldplus/def.ts app/lib/backdrops/starfieldplus/mix.ts app/lib/backdrops/knobs.ts app/lib/backdrops/engine.ts app/lib/ui/themes.ts --outDir Temp/cyclical-mix-out --rootDir app/lib --module commonjs --target es2020 --moduleResolution node --skipLibCheck --esModuleInterop --strict
 */
process.env.NEXT_PUBLIC_OMEGA_HOME = 'on'; // HOME is switched off on the site (home-switch.ts): held here as it is with the switch on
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

assert.equal(K.parseValues(CYCLICAL_DEF, {}).colours, 'true', 'OMEGA starts on TRUE (NATURAL, 2026-12-22; it was MIX)');

/* ------------------------------------------------------------------ the sky */
const BARE = { stars: 0, galaxy: 0, nebulae: 0, moments: 0, dust: 0, holes: 0, flybys: 0, drift: 0, spin: 0, twinkle: 0, afterglow: 0, dustlight: 0, crowd: 0, orbits: 0, time: 0, size: 5 };
// (NEBULAE left OMEGA's window with LIVING SKY part 2, so parsing drops it and the sky's default would draw: set here.)
const values = (colours, more = {}) => ({ ...K.parseValues(CYCLICAL_DEF, { ...BARE, ...more, colours }), nebulae: 0 });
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

/* ------------------------------------------------------------------ the vaults on the web, by the dive */
// Which galaxies are in a vault is worked out here from dark matter's own vaults (`vaultsOf`, `vaultAt`, `vaultRing`), then
// dived into the way a click does (`dive`): the galaxy it lands in keeps one system in four RAINBOW, one outside one in 50.
{
  const S = at('cyclical/sim.js');
  const C = at('cyclical/cycle.js');
  const D = at('cyclical/darkmatter.js');
  const R = at('cyclical/rails.js');
  S.CYCLICAL_CLOCK.now = () => C.CYCLE_EPOCH + (158 + 0.3) * 3_600_000;
  const wide = { ...env, w: 640, h: 360 };
  const ov = K.parseValues(CYCLICAL_DEF, {});
  const omega = O.omegaEngine.init(wide, ov);
  S.cyclicalEngine.step(omega.cosmos, ov, wide);
  const { cycle, rails } = omega.cosmos;
  assert.ok(rails.f >= D.OPENING.gone, `the old holes have dissolved at this moment (${rails.f})`);
  const reach = D.vaultRing(1) / Math.max(640 / R.W, 360 / R.H);
  const short = (d, span) => d - span * Math.round(d / span);
  const inside = [];
  const outside = [];
  // (ONE LIFE, 2026-12-22: a galaxy is a vault's by where it first lit and stays so, whoever comes when; so each by where it is at the moment it lights.)
  // (A galaxy's place is its patch's middle's, `patchRailsOf`; the dot drawn for it starts up to half a ring off, elsewhere at each DETAIL.)
  let sealed = [];
  const lives = R.patchRailsOf(cycle);
  for (let f = 0.252; f < 0.45; f += 0.004) {
    const then = R.stateAt(cycle, f);
    sealed = D.vaultsOf(cycle).filter((v) => !(v.wakes >= 0 && then.holeMass[v.wakes] > 0)).map((v) => R.webPlaceAt(cycle, v.qx, v.qy, then.t));
    for (let dot = 0; dot < cycle.matter.n; dot += 1) {
      if (rails.matterIn[dot] === 1 || Math.abs(cycle.ignite[dot] - then.t) > 0.002) continue;
      const p = PL.patchIndexOf(cycle.matter.qx[dot], cycle.matter.qy[dot]);
      const here = R.webPlaceAt(cycle, lives.qx[p], lives.qy[p], then.t - R.LAG);
      const g = Math.min(...sealed.map((a) => Math.hypot(short(here.x - a.x, R.W), short(here.y - a.y, R.H))));
      if (g < reach * 0.8) inside.push(dot);
      else if (g > reach * 3) outside.push(dot);
    }
  }
  assert.ok(sealed.length > 5 && inside.length >= 4, `galaxies lie inside the sealed vaults (${inside.length} in ${sealed.length} vaults)`);
  for (const dot of inside) assert.ok(O.dotInVault(omega.cosmos, dot), `dot ${dot}, inside a vault's ring, is in a vault`);
  for (let n = 0; n < outside.length; n += 97) assert.ok(!O.dotInVault(omega.cosmos, outside[n]), `dot ${outside[n]}, far from every vault, is not in one`);
  const dived = (dots) => {
    let [wild, told] = [0, 0];
    for (const dot of dots) {
      O.dive(omega, dot, ov, wide);
      const sky = omega.galaxy;
      assert.ok(sky !== null, `dived into dot ${dot}`);
      for (const system of sky.systems) {
        told += 1;
        if (M.wildAt(sky, system)) wild += 1;
      }
    }
    return { wild, told };
  };
  const pick = (dots, count) => Array.from({ length: count }, (_, n) => dots[Math.floor(((n + 0.5) / count) * dots.length)]);
  const inVaults = dived(pick(inside, 3));
  const outVaults = dived(pick(outside, 3));
  const [a, b] = [inVaults.wild / inVaults.told, outVaults.wild / outVaults.told];
  assert.ok(a > 0.15 && a < 0.38, `dived into a vault: about one system in four RAINBOW (${inVaults.wild} of ${inVaults.told})`);
  assert.ok(b > 1 / 120 && b < 1 / 22, `dived outside the vaults: about one in 50 (${outVaults.wild} of ${outVaults.told})`);
  console.log(`The web: ${inside.length} galaxies in ${sealed.length} sealed vaults; dived into three, ${inVaults.wild} of ${inVaults.told} systems RAINBOW (one in ${(inVaults.told / Math.max(1, inVaults.wild)).toFixed(1)}); into three outside, ${outVaults.wild} of ${outVaults.told}`);
}
console.log('check-cyclical-mix: ok');
