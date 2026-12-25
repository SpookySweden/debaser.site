// The heights this lane looks from: the fall's own way (Temp/round-ground/fall.cjs), by the eye's height.
const F = require('../round-ground/fall.cjs');
/** The ball; the ball turned (so that two sides of it are seen, as in the bar); nearer; the map; lower; coming down. */
const UPS = { ball: 8.6e6, turned: 8.6e6, near: 4.6e6, map: 1.8e6, low: 7.0e5, down: 2.7e5, over: 1.9e5, under: 1.4e5, last: 1.06e5 };
/** Where a view looks: the landing, or (`turned`) a place 75 degrees round the ball from it, toward the sun's side. */
const at = (q, n) => { if (n !== 'turned') return q.at; const a = -75 * Math.PI / 180, [x, y, z] = q.at; return [x * Math.cos(a) + z * Math.sin(a), y, z * Math.cos(a) - x * Math.sin(a)]; };
const all = (C, q, w = 600, h = 323) => Object.fromEntries(Object.entries(UPS).map(([k, up]) => [k, F.eyeAt(C, { ...q, at: at(q, k) }, up, w, h)]));
module.exports = { UPS, all, at };
if (require.main === module) (async () => {
  const W = require('../round-ground/world.cjs'), { need } = require('../round-ground/need.cjs'), t = Date.now(); await require('../land-record/ball.cjs').ready(W);
  const C = W.code(), q = W.river(); console.log('ball and landing', Date.now() - t, 'ms'); const list = await need(C, Object.values(all(C, q)), { say: console.log }), by = {}; for (const n of list) by[n[0]] = (by[n[0]] ?? 0) + 1;
  console.log(list.length, JSON.stringify(by), Date.now() - t, 'ms'); W.rest(); process.exit(0);
})();
