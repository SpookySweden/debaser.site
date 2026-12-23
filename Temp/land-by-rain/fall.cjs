// A fall in Node: node Temp/land-by-rain/fall.cjs [seconds,...] : the site's own tiles and land wanted by a camera coming down in so long, two helper threads; no picture drawn. When each fineness is whole, from touching the ground.
const path = require('node:path');
const { load, worldOf, spots, TERRAIN } = require('./lib.cjs');
const { makeShim } = require('./shim.cjs');
async function fall(L, w, q, seconds, { log = null, cold = false, plants = [] } = {}) {
  const Bake = L.of(path.join(TERRAIN, 'bake-thread.ts')); const Tiles = L.of(path.join(TERRAIN, 'tiles.ts'));
  const Shim = makeShim({ log, plants }); const hand = L.live.makeLandHand(); const pool = Bake.createBakePool(() => hand.tap(new Shim()), { idleMs: 60_000 });
  Tiles.bakeHand.start = () => pool; const wt = Tiles.makeWorldTiles(w); const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const from = performance.now(); const see = (high) => hand.see(w, wt, { x: q[0], y: q[1], z: q[2], high });
  see(3); while (!hand.landOf(w)?.world) { await sleep(5); see(3); } const world = performance.now() - from;
  const t0 = performance.now(); const whole = [0, null, null, null]; const land = hand.landOf(w); const end = L.live.wantedAt(q, 0.014);
  for (let f = 0; f < 2000 && whole.slice(1).includes(null); f += 1) {
    const t = (performance.now() - t0) / 1000; const s = Math.min(1, t / seconds);
    // (Evenly by the power of ten, as the wheel comes down.)
    see(cold ? 0.014 : 3 * (0.014 / 3) ** s);
    for (const l of [1, 2, 3]) if (whole[l] === null && end.filter((n) => L.ball.whereIs(n).l === l).every((n) => land.kept.has(n))) whole[l] = t - (cold ? 0 : seconds);
    await sleep(8);
  }
  const told = { ...hand.told }; pool.end(); return { world, whole, told, count: [1, 2, 3].map((l) => end.filter((n) => L.ball.whereIs(n).l === l).length) };
}
module.exports = { fall };
if (require.main === module) (async () => {
  const L = load(); const w = worldOf(L, 'temperate', 11); const land = L.pieces.makeLand(w); land.world = L.pieces.whole(L.pieces.worldSteps(w)); const [q] = spots(L, land, 1);
  const s = (r) => [1, 2, 3].map((l) => `${L.ball.NAMES[l]} (${r.count[l - 1]}) ${r.whole[l]?.toFixed(2)} s`).join(', ') + `; ${r.told.grown} grown at ${(r.told.ms / Math.max(1, r.told.grown)).toFixed(0)} ms, ${r.told.dropped} dropped`;
  const c = await fall(L, w, q, 1, { cold: true }); console.log(`WORLD in ${c.world.toFixed(0)} ms from the first picture (the helpers' start in it); FROM COLD: ${s(c)}`);
  for (const sec of (process.argv[2] ?? '2,3').split(',').map(Number)) console.log(`DOWN IN ${sec} s, from touching the ground: ${s(await fall(L, w, q, sec))}`);
  process.exit(0);
})();
