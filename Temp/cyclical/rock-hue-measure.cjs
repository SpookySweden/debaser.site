/**
 * The rock-hue case (coordinator-1211, 2026-12-13): an airless rock's colour from afar against what it shows close up, under a
 * dim red sun. Reads every airless world check-cyclical-true-colour reads in NIGROSINE (RAINBOW), each of the four galaxies,
 * with that check's own helpers: its share (what of its close-up is its colour from afar), its far hue, its close-up's hue,
 * and its sun's colour. `TRUE_COLOUR_OUT` names the compiled tree.
 *
 *   node Temp/cyclical/rock-hue-measure.cjs
 */
const path = require('node:path');
process.env.TRUE_COLOUR_OUT ??= path.join(__dirname, '..', 'cyclical-true-colour-out');
const T = require('../check-cyclical-true-colour.cjs');
const { G, PL, O, values, env, planetStages, shareOf, hueOf } = T;
const GL = require(path.join(process.env.TRUE_COLOUR_OUT, 'backdrops/starfieldplus/terrain/globe.js'));

const GALAXIES = [{ name: 'HOME', seed: G.HOME_SEED }];
for (const [name, seed, age] of [['spiral', 90210, 0.2], ['giant', 60606, 0.9], ['dwarf', 31337, 0.6]]) {
  G.rememberGalaxy(seed, { kind: name, heart: PL.heartOf(name, seed) });
  GALAXIES.push({ name, seed, age });
}
const v = values({ colours: 'rainbow' });
const e = env(0);
const rgb = (c) => [c & 255, (c >>> 8) & 255, (c >>> 16) & 255];
const hue = (q) => (q === null ? '-' : `${Math.round((q.h + 360) % 360)}/${q.c.toFixed(2)}`);
let least = 1;
for (const galaxy of GALAXIES) {
  const sky = O.galaxyOf(galaxy.seed, e, galaxy.age);
  const some = sky.systems.map((_, k) => k).filter((k) => sky.systems[k].planets.length > 0 && sky.sb.how[k] === 0).slice(0, 8);
  for (const k of some) {
    sky.systems[k].planets.slice(0, 2).forEach((planet, p) => {
      if (planet.radius > 0.36) return;
      const kind = GL.terrainWorld(sky.terrain, sky.systems, k, p)?.kind;
      if (!(process.env.KINDS ?? 'airless').split(',').includes(kind)) return;
      const stages = planetStages(galaxy, k, p, v, e);
      const share = shareOf(stages);
      const far = stages.filter((s) => / (halo|dot|disc) /.test(s.stage)).map((s) => hue(s.q));
      const near = stages.filter((s) => / (close|orbit) /.test(s.stage)).map((s) => `${s.stage.split(' ')[1]} ${hue(s.q)}`);
      const sun = sky.systems[k].colour ?? sky.systems[k].tint;
      if (share !== null) least = Math.min(least, share.share);
      console.log(`${galaxy.name} ${k}.${p} ${kind}: share ${share === null ? '-' : `${(share.share * 100).toFixed(0)}% at ${share.stage} (far ink ${Math.round((share.ink.h + 360) % 360)})`}; heat ${sky.systems[k].heat?.toFixed(2)} sun ${sun === undefined ? '?' : rgb(sun).join(',')}`);
      console.log(`    far ${far.slice(0, 6).join(' ')}  |  near ${near.slice(0, 5).join('  ')}`);
    });
  }
}
console.log(`least share ${(least * 100).toFixed(0)}%`);
void hueOf;
