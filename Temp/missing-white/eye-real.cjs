// The EYE worlds drawn by the real sky (sim.ts) with the site's own dyes: a sheet, and the very colours its ground was given.
// node Temp/eye-real.cjs <out.png> [systems, comma separated]
const fs = require('node:fs');
const path = require('node:path');
const D = require('./eye-draw.cjs');
const { T, TL, E, palette, load, SF } = D;
TL.bakeHand.start = null;
const ST = load(path.join(SF, 'sim.ts'));
const DF = load(path.join(SF, 'def.ts'));
const K = load(path.join(SF, '..', 'knobs.ts'));
const [W, H] = [320, 180];
const px = new Uint32Array(W * H);
const V = K.parseValues(DF.STARFIELD_PLUS_DEF, { ...DF.STARFIELD_PLUS_OLD_DEFAULTS, dust: 0, moments: 0, music: 0, nebulae: 0, galaxy: 0, glow: 0, stars: 20, systems: 320 });
const env = { w: W, h: H, pointer: null, solids: [], random: () => 0.5 };
const engine = ST.starfieldplusEngine;
const hex = (c) => `#${[c & 255, (c >>> 8) & 255, (c >>> 16) & 255].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
const pics = [];
for (const k of (process.argv[3] ?? '43,59,115,153,224,263').split(',').map(Number)) {
  const s = ST.newStars(W, H, { atlas: null });
  s.features.terrain = true;
  ST.goTo(s, k, V, 0);
  for (let n = 0; n < 900 && s.visit.arrive < 1; n += 1) engine.step(s, V, env, 1 / 60);
  engine.render(s, V, px, palette, env);
  for (let n = 0; n < 40 && !(s.pickR[0] >= 60); n += 1) {
    engine.action(s, 'wheel-in', V, { ...env, pointer: { x: s.pickX[0], y: s.pickY[0], down: false } });
    for (let q = 0; q < 12; q += 1) engine.step(s, V, env, 1 / 60);
    engine.render(s, V, px, palette, env);
  }
  for (let n = 0; n < 40; n += 1) {
    engine.render(s, V, px, palette, env);
    for (const seen of s.terrain.seen.values()) {
      T.bakeRiversSome(seen.tiles.rivers, Infinity);
      TL.bakeSome(seen.tiles, 0, 1e9, () => 0, s.terrain.frame);
    }
  }
  pics.push(px.slice());
  for (const [key, seen] of s.terrain.seen) {
    const tones = (b, half) => [0, 1, 2, 3, 4].map((n) => hex(seen.pal[(b + half * T.BIOMES) * T.TONES + n])).join(' ');
    console.log(`REAL ${key} made ${seen.made.split(':').slice(0, 2).map((c) => hex(Number(c))).join(' sun ')}`);
    for (const b of ['DUNES', 'BASALT', 'SALT', 'HOT_DESERT']) console.log(`REAL   ${b.padEnd(10)} natural ${tones(T.BIOME[b], 0)} | own ${tones(T.BIOME[b], 1)}`);
  }
}
const S = D.sheet(pics, W, H, 3, 2);
fs.mkdirSync(path.dirname(process.argv[2]), { recursive: true });
fs.writeFileSync(process.argv[2], D.png(S.w, S.h, S.out));
void E;
