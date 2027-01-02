// THE LANDS TOGETHER's bench (docs/lanes/lands-together/): the site's own ground with every land's switch on or off, its worlds, and places on them found by the land itself.
const path = require('node:path');
const S = require('../terrain-bake2/loader.cjs');
/** The lands, and how each is switched. SALT is a kind of world: it must be on before the sky is made. */
const LANDS = ['rain', 'life', 'dunes', 'thirst', 'dry'];
/** The site's code with these lands on (`on`: 'all', 'none', or names), READ on (as every film of these lanes has it), `plants` as terrain-readable/lib.cjs takes them. */
function open(on = 'all', { plants = [], read = true } = {}) {
  const has = on === 'all' ? LANDS : on === 'none' ? [] : on.split(',');
  // (A switch of its own, COUNTRY_ON, is none of the lands' and stays as whoever asked has it. It was wiped here: a page put together after any land had grown in the same process stood without the country, and no check that asks for it could be right.)
  process.env.SWITCH_ON = [...(process.env.SWITCH_ON ?? '').split(',').filter((n) => n !== '' && !n.includes('.')), ...(has.includes('dry') ? ['NEW_KINDS.salt', 'GROWN.dry'] : []), ...(read ? ['READ.on'] : [])].join(',');
  const bench = require('../terrain-readable/lib.cjs');
  const L = bench.load({ plants });
  // (The bench has the readable ground on, and the evening sky that goes with it: `read` false is what a visitor has today.)
  L.FIN.READ.on = read; if (!read && L.Air?.EVENING !== undefined) L.Air.EVENING.on = false;
  const of = (n) => L.get(path.join(bench.TERRAIN, 'grown', `${n}.ts`));
  for (const n of ['switch', 'ball', 'grid', 'pieces', 'ask', 'ground', 'live', 'helper', 'dunes', 'thirst', 'life', 'water']) L[n] = of(n);
  try { L.banks = of('banks'); } catch { L.banks = null; }
  L.T.facePoint = L.TL.facePoint; L.SANDS = L.get('dunes.ts'); L.T.CLIMATE = L.get('biome.ts').CLIMATE; L.T.RELIEF = L.PLANET.RELIEF;
  L.LIFE.GROWN.on = has.includes('life'); L.LIFE.GROWN.dunes = has.includes('dunes'); L.LIFE.GROWN.thirst.on = has.includes('thirst'); L.switch.GROWN.rain = has.includes('rain'); L.switch.landHand.asked = true;
  L.has = has; L.bench = bench;
  return L;
}
/** A world by kind and number, or by a body's name (`temperate:3`, `s203p0`), its land begun if rain is on. */
function world(L, name) {
  const [kind, nth] = name.split(':'); const got = nth === undefined ? L.bench.worldOf(L, null, 0, kind) : L.bench.worldOf(L, kind, +nth);
  const land = L.has.includes('rain') && L.pieces.isGrown(got.w) ? L.pieces.makeLand(got.w) : null;
  if (land !== null) land.world = L.pieces.whole(L.pieces.worldSteps(got.w));
  L.TL.landUnder.read = land === null ? null : (w, x, y, z, wide) => w.key === got.w.key && L.ground.groundAt(land, x, y, z, wide);
  L.TL.landUnder.water = land === null || L.banks === null ? null : (w, x, y, z, h, fp) => (w.key === got.w.key ? L.banks.banksAt(land, x, y, z, h, fp) : null);
  return { ...got, land, id: got.body.id };
}
/** The pieces that a camera there would have asked for. */
const grow = (L, land, g, high, round = 1.6) => { if (land !== null) for (const n of L.live.wantedAt(g, high, round)) L.pieces.whole(L.pieces.pieceSteps(land, n)); L.TL.landUnder.turn += 1; };
const unit = (v) => { const l = Math.hypot(...v); return v.map((c) => c / l); };
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const turned = (g, t, a) => { const s = cross(g, t); return t.map((v, i) => v * Math.cos(a) + s[i] * Math.sin(a)); };
/** One still over a place: { px, probe }. */
function still(L, W0, { over, away, W = 480, H = 270, clouds = false, sun = 0.55 }) {
  grow(L, W0.land, over.g, away - 1); let last = null;
  L.bench.fly(L, { id: W0.id, path: 'still', frames: 1, away, over, clouds, W, H, sunHigh: sun }, (f) => { last = f; });
  return last;
}
/** East and north at a place. */
const axes = (g) => { const e = unit([g[2], 0, -g[0]]); return [e, cross(g, e)]; };
module.exports = { axes, LANDS, open, world, grow, still, unit, dot, cross, turned, S };
