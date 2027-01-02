/**
 * NIGHT ON THE WAY IN (FEEDBACK.md, 16:35Z, 2): to worlds by the wheel and out again, by a slow hand (a roll every 0.7 s), a quick one (0.25 s) and one that stops to look (1.5 s). At each step the angle, at the world,
 * between where one stands and its sun: 0 full day, 90 half lit, over that night; told where its disc is over 2 cells in radius.
 *   node Temp/near-ways/day-way.cjs <case> [worlds, 4] [hands, 0.7,0.25,1.5] [rolls: every roll told] [first sun]      WORLDS=1: true worlds too
 */
const { stand } = require('./kit.cjs');
const deg = (a, b) => (Math.acos(Math.max(-1, Math.min(1, (a[0] * b[0] + a[1] * b[1] + a[2] * b[2]) / Math.hypot(...a) / Math.hypot(...b)))) * 180) / Math.PI;
/** `see(T, told)` after every roll. `deep`: down to so many radii over the ground; `ground`: the ground's camera counts too. */
function daysOn(which, { hands = [0.7, 0.25, 1.5], many = 4, first = null, only = null, worlds = process.env.WORLDS === '1', plant = null, w = 300, h = 162, say = console.log, rolls = false, see = null, deep = 1.5, out: back = true } = {}) {
  const T = stand(which, { w, h, plant, worlds }), { g, who } = T, S = T.K.at('starfieldplus/state'), Sn = T.K.at('starfieldplus/sun-now');
  T.N.dust = see !== null; if (see === null) T.N.band = false;
  const list = []; if (first === null) list.push([who.sun, who.planet]);
  for (let k = first ?? 3; k < g.systems.length && list.length < 40; k += 11) { const n = g.systems[k].planets.length; if (n > 1 && k !== who.sun && S.sunOn(g, k, Number(T.gv().systems)) && g.sb.how[k] === 0 && (Sn.sunHere(g, k)?.state ?? 'shining') === 'shining') list.push([k, list.length % n]); }
  const all = { worlds: 0, rides: 0, steps: 0, night: 0, worst: 0, over70: 0, turn: 0, lost: 0, list: [] };
  for (const [k, m] of only ?? list) {
    if (all.worlds >= many) break; if (g.systems[k].planets[m].gone) continue;
    let rode = false;
    for (const hand of hands) {
      const gap = Math.round(hand * 60), q = g.systems[k].planets[m];
      T.point(null); T.atSun(k); let p = T.spot(k, m), s = T.spot(k, -1);
      for (let n = 0; n < 14 && p !== null && s !== null && Math.hypot(p.x - s.x, p.y - s.y) < 13 + g.sunR; n += 1) { T.point(s); T.act('wheel-in'); T.go(40, 10); p = T.spot(k, m); s = T.spot(k, -1); }
      if (p === null || p.x < 3 || p.x > T.w - 3 || p.y < 3 || p.y > T.h - 3) continue;
      T.point(p); const R = T.Fr.radiusOf(g, { ...g.visit, planet: m }, T.gv()), told = []; let steps = 0, night = 0, worst = 0, over70 = 0, turn = 0, last = null, at = null, way = 'in', where = '', whirl = '';
      const step = () => { const a = T.away(k, m), sun = T.away(k, -1).v, u = a.d / R, ang = deg(a.v, a.v.map((v, i) => v - sun[i])), r = g.camera.focal / Math.max(1e-6, Math.sqrt(Math.max(1e-9, u * u - 1))); if (last !== null && deg(last, a.f) > turn) [turn, whirl] = [deg(last, a.f), `${way} at ${u.toFixed(1)}`]; last = a.f; at = { u, ang, r, ground: (g.visit?.terrain ?? null) !== null }; if (r < 2 || g.visit === null || g.visit.planet !== m) return; steps += 1; if (ang >= 90) night += 1; if (ang >= 70) over70 += 1; if (ang > worst) [worst, where] = [ang, `${way} at ${u.toFixed(1)} radii`]; };
      for (let n = 0; n < 70 && !(at !== null && at.u < deep); n += 1) { T.act('wheel-in'); T.go(gap, see === null ? 1e9 : 3, step); if (n === 0 && g.visit.planet !== m) break; told.push(`${at.u.toFixed(at.u < 10 ? 1 : 0)}:${at.ang.toFixed(0)}`); if (see !== null) see(T, { way, n, hand, ...at }); }
      if (g.visit.planet !== m) continue; rode = true;
      way = 'out'; for (let n = 0; back && n < 90 && g.visit.planet >= 0; n += 1) { T.act('wheel-out'); T.go(gap, see === null ? 1e9 : 3, step); told.push(`^${at.u.toFixed(at.u < 10 ? 1 : 0)}:${at.ang.toFixed(0)}`); if (see !== null) see(T, { way, n, hand, ...at }); }
      // (The rides take minutes of the universe's own time: its galaxy may be over by now, and nothing in it moves any more.)
      if (T.state.rung !== 'galaxy' || T.state.galaxy !== g) { say(`   (out of its galaxy, ${T.state.rung}: the ride is not counted)`); return all; }
      if (back && (g.visit.planet >= 0 || g.visit.system !== k)) { all.lost += 1; say(`   not back at its sun: at ${g.visit.system}/${g.visit.planet}, zoom ${g.visit.zoom}`); }
      all.rides += 1; all.steps += steps; all.night += night; all.over70 += over70; all.worst = Math.max(all.worst, worst); all.turn = Math.max(all.turn, turn); all.list.push({ k, m, hand, worst });
      say(`${which} ${k}/${m} ${T.K.at('starfieldplus/turns').turnBody(g.systems, k, m)?.kind ?? '?'} goes ${((q.n * (g.simRate ?? 1) * 180) / Math.PI).toFixed(1)} deg/s, hand ${hand}: worst ${worst.toFixed(0)} ${where}; ${((100 * night) / Math.max(1, steps)).toFixed(0)}% night, ${((100 * over70) / Math.max(1, steps)).toFixed(0)}% over 70; turned ${turn.toFixed(2)} a step (${whirl})${rolls ? ` | ${told.join(' ')}` : ''}`);
    }
    if (rode) all.worlds += 1;
  }
  return all;
}
module.exports = { daysOn };
if (require.main === module) {
  const [which, many = '4', hands = '0.7,0.25,1.5', rolls, first] = process.argv.slice(2);
  const a = daysOn(which, { many: Number(many), hands: hands.split(',').map(Number), rolls: rolls === 'rolls', first: first === undefined ? null : Number(first) });
  console.log(`${which}: ${a.worlds} worlds, ${a.rides} rides (${a.lost} not back at their sun): ${a.night} of ${a.steps} steps by night, ${a.over70} over 70 degrees, the worst ${a.worst.toFixed(0)}; the view turned ${a.turn.toFixed(2)} degrees in a step at the most`);
}
