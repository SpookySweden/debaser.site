// LANDS TOGETHER 2's bench (docs/lanes/lands-together-2/): LANDS TOGETHER's, with the five that joined: seas that shrink, beds and cuts, ice, reefs, deltas. Every switch by name; a world's land with its hooks; its deltas made.
const path = require('node:path'); const A = require('../lands-together/lib.cjs');
/** In the order of causes: rain and its rivers, the seas' level, beds and cuts, ice, who lives where (with sand and thirst), what rivers and coral build. */
const LANDS = ['rain', 'seas', 'beds', 'ice', 'life', 'dunes', 'thirst', 'dry', 'deltas', 'reefs'];
const NEW = ['seas', 'beds', 'ice', 'reefs', 'deltas'];
function open(on = 'all', opts = {}) {
  const has = on === 'all' ? LANDS : on === 'none' ? [] : on === 'five' ? LANDS.filter((n) => !NEW.includes(n)) : on.split(',');
  const L = A.open(has.filter((n) => A.LANDS.includes(n)).join(',') || 'none', opts); const of = (n) => L.get(path.join(L.bench.TERRAIN, 'grown', `${n}.ts`));
  for (const [n, f] of [['SEAS', 'seas'], ['BEDS', 'bedded'], ['ICE', 'ice'], ['FROST', 'frost'], ['REEFS', 'reefs'], ['DELTAS', 'deltas'], ['MAKE', 'deltas-make'], ['LAKES', 'lakes']]) L[n] = of(f);
  L.SEAS.GROWN.seas = has.includes('seas'); L.BEDS.GROWN.beds = has.includes('beds'); L.FROST.GROWN.ice = has.includes('ice'); L.REEFS.GROWN.reefs = has.includes('reefs'); L.DELTAS.GROWN.deltas = has.includes('deltas');
  L.has = has; return L;
}
/** LAND FOR EVERYBODY: `real:60-501`, the body of a real universe that Temp/land-for-all/choose.cjs chose (out/chosen/60-501.json), as the page itself makes it: from its own numbers, and with its old seas, for the page's switch for those is off. */
function real(L, which) { const c = JSON.parse(require('node:fs').readFileSync(path.join(__dirname, '..', 'land-for-all', 'out', 'chosen', `${which.split('-').slice(0, 2).join('-')}.json`))), { body, sun, seed, age } = c.made, was = L.SEAS.GROWN.seas; L.SEAS.GROWN.seas = false; try { return { w: L.T.makeWorld(body, sun, seed, age), body, system: c.system, planet: c.planet, sun }; } finally { L.SEAS.GROWN.seas = was; } }
/** A world with its land begun; `fans`: how many of its deltas are made at once (the strongest first), all by default. */
function world(L, name, { fans = 99 } = {}) {
  const [kind, nth] = name.split(':'); const got = kind === 'real' ? real(L, nth) : nth === undefined ? L.bench.worldOf(L, null, 0, kind) : L.bench.worldOf(L, kind, +nth); const W = got.w;
  const land = L.has.includes('rain') && L.pieces.isGrown(W) ? L.pieces.makeLand(W) : null; if (land !== null) land.world = L.pieces.whole(L.pieces.worldSteps(W));
  const U = L.TL.landUnder; const mine = (w) => land !== null && w.key === W.key; U.read = land === null ? null : (w, x, y, z, wide) => mine(w) && L.ground.groundAt(land, x, y, z, wide); U.water = land === null || L.banks === null ? null : (w, x, y, z, h, fp) => (mine(w) ? L.banks.banksAt(land, x, y, z, h, fp) : null);
  U.ice = L.has.includes('ice') && land !== null ? { kind: L.ICE.iceKind, frozen: L.ICE.lakeFrozen } : null; U.bed = land === null ? null : (w, x, y, z, wide, h) => (!mine(w) ? null : h === undefined ? L.ground.bedAt(land, x, y, z, wide) : L.ground.bedOf(land, x, y, z, h));
  const at = { ...got, land, id: got.body.id, name }; if (land !== null && W.deltas !== undefined) for (let k = 0; k < Math.min(fans, (land.world.mouths?.length ?? 0) / L.MAKE.EACH); k += 1) { const fan = L.pieces.whole(L.MAKE.fanSteps(land, k)); if (fan !== null) W.deltas.fans.push(fan); }
  U.turn += 1; return at;
}
/** Every piece of land in a fineness (REGION: 1) of the whole world, grown. */
const all = (L, land, l) => { const pts = L.T.fibonacci(l === 1 ? 3000 : 40000); for (let k = 0; k < pts.length; k += 3) L.pieces.whole(L.pieces.pieceSteps(land, L.ball.pieceAt(l, pts[k], pts[k + 1], pts[k + 2]))); L.TL.landUnder.turn += 1; };
module.exports = { ...A, LANDS, NEW, open, world, all };
