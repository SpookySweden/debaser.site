/*
 * THE DARK FROM ONE SIDE, from inside: the same galaxy, sun and way of looking on both sides, by the engine itself (`dive.ts` `dive`, no browser). Looking along the way the dark comes from
 * (`turn`: so many degrees round from it). `world`: from beside a world of that galaxy instead of a little out from its sun.
 */
'use strict';
const { side, HERE } = require('./side.cjs');

/** The seats, by universe: the galaxy's dot, its sun, and that sun's world. Found by `seat.cjs`. */
const SEATS = require('./seats.json');
let wayKept = null;
/** The way and the date are this lane's own, so both sides are told them by the branch's code. */
function wayOf(n, minutes, from, dot) {
  if (wayKept?.key !== `${n} ${dot}`) {
    const s = dived(HERE, { n, minutes, from, seat: { ...SEATS[n], dot } });
    wayKept = { key: `${n} ${dot}`, way: s.state.skyWay };
  }
  return wayKept.way;
}
function dived(dir, { n, minutes, from, seat, great = {}, w, h, planted = null }) {
  const s = side(dir, { n, minutes, view: 'rest', from: from - 0.002, great, planted, ...(w === undefined ? {} : { w, h }) });
  const { e, state, values, env } = s;
  // (From right over it, as one who rolls in is: from farther off its neighbours would all lie in one heap.)
  e.S.centreOnDot(state.cosmos, seat.dot, e.S.ZOOM.most);
  e.O.dive(state, seat.dot, values, env);
  s.steps(40, 1000 / 60);
  if (state.rung !== 'galaxy') throw new Error('never got in');
  return s;
}
function inside(dir, { n, minutes = 10, from, turn = 0, world = false, great = {}, seat = SEATS[n], zoom = null, planted = null }) {
  const way = wayOf(n, minutes, Math.min(from, 0.5), seat.dot);
  const s = dived(dir, { n, minutes, from: Math.min(from, 0.5), seat, great, planted });
  const { e, state, values } = s;
  const g = state.galaxy;
  const Fly = e.lib('starfieldplus/sim.ts');
  g.turns = 0;
  Fly.goTo(g, seat.system, values, world ? seat.planet : -1);
  // (Looking that way, turned about the sky's own upright.)
  const yaw = Math.atan2(way.x, way.z) + (turn * Math.PI) / 180;
  const pitch = Math.asin(way.y);
  const hold = () => {
    if (state.galaxy === null || state.galaxy.visit === null) return;
    Object.assign(state.galaxy.visit, { yaw, pitch, arrive: 1 });
    const z = zoom ?? (world ? seat.near ?? 1.6 : seat.zoom ?? 2.4);
    Object.assign(state.galaxy.visit, { zoom: z, shown: z });
  };
  hold();
  for (let k = 0; k < 120; k += 1) { hold(); s.steps(1, 1000 / 60); }
  const at = s.at;
  return { ...s, way, seat, at: (f, put, k) => { hold(); return at(f, null, k); } };
}
module.exports = { inside, dived, SEATS };
