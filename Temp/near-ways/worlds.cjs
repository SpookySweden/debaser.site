/** A hand rolls at worlds and out again, and clicks on them: what is the worst? node Temp/near-ways/worlds.cjs <case> [how many worlds, 8] [today] */
const { stand } = require('./kit.cjs');
const [which, many = '8', today] = process.argv.slice(2);
const T = stand(which, { near: today !== 'today', w: 300, h: 162 }), { g, St } = T;
T.N.dust = false;
const EVERY = 18; let done = 0;
const deg = (a, b) => (Math.acos(Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2])) * 180) / Math.PI;
const watch = (sun, m) => { let last = null; const w = { near: 0, turn: 0, sun: Infinity, side: 0 }; const r = g.systems[sun].radius; w.see = () => { const q = T.away(sun, m), s = T.away(sun, -1); if (last !== null) { w.near = Math.max(w.near, last.d / q.d); w.turn = Math.max(w.turn, deg(last.f, q.f)); } w.sun = Math.min(w.sun, s.d / r); last = q; }; return w; };
for (let k = 3; k < g.systems.length && done < Number(many); k += 11) {
  if (!T.K.at('starfieldplus/state').sunOn(g, k, Number(T.gv().systems)) || g.sb.how[k] !== 0) continue;
  const planets = g.systems[k].planets; if (planets.length < 2) continue;
  const m = done % planets.length;
  if (planets[m].gone || (T.K.at('starfieldplus/sun-now').sunHere(g, k)?.state ?? 'shining') !== 'shining') continue;
  T.atSun(k); let p = T.spot(k, m), s = T.spot(k, -1);
  for (let n = 0; n < 14 && p !== null && s !== null && Math.hypot(p.x - s.x, p.y - s.y) < 13 + g.sunR; n += 1) { T.point(s); T.act('wheel-in'); T.go(40, 10); p = T.spot(k, m); s = T.spot(k, -1); }
  if (p === null || p.x < 0 || p.x > T.w || p.y < 0 || p.y > T.h) { console.log(`world ${k}/${m}: out of the picture`); continue; }
  done += 1;
  const from = { zoom: g.visit.zoom, dir: T.away(k, -1).v }, W = watch(k, m); W.see();
  T.point(p); let n = 0, worst = 0, before = T.away(k, m).d; const log = [];
  for (; n < 60 && (g.visit.planet !== m || g.visit.zoom > (g.visit.first ?? 1) * 1.01); n += 1) { T.act('wheel-in'); T.go(EVERY, 9, W.see); const d = T.away(k, m).d; worst = Math.max(worst, before / d); before = d; if (g.visit.planet >= 0 && g.visit.planet !== m) { log.push('another world!'); break; } }
  const inZoom = g.visit.zoom;
  T.go(60, 20); let out = 0; const O = watch(k, m);
  for (; out < 90 && g.visit.planet >= 0; out += 1) { T.act('wheel-out'); T.go(EVERY, 9, O.see); }
  T.go(100, 20, O.see);
  const dir = T.away(k, -1).v, l = Math.hypot(...dir), l0 = Math.hypot(...from.dir);
  const swung = deg(dir.map((v) => v / l), from.dir.map((v) => v / l0));
  const q = planets[m];
  console.log(`world ${k}/${m} a ${(q.a).toFixed(1)} turns ${(q.n * (g.simRate ?? 1)).toFixed(3)}/s: in ${n} rolls, out ${out}; a roll nearer ${worst.toFixed(2)} at most; zoom ${from.zoom.toFixed(4)} > ${inZoom.toFixed(3)} > ${g.visit.zoom.toFixed(4)} on ${g.visit.planet}, the view turned about the sun ${swung.toFixed(0)}; in: nearer ${W.near.toFixed(3)} a step, turned ${W.turn.toFixed(1)}, sun ${W.sun.toFixed(0)} radii; out: turned ${O.turn.toFixed(1)}, sun ${O.sun.toFixed(0)} ${log.join(' ')}`);
  // By a click.
  T.atSun(k); const C = watch(k, m); C.see(); St.goTo(g, k, T.gv(), m); let t = 0; for (; t < 900 && g.visit.arrive < 1; t += 1) T.go(1, 3, C.see); T.go(60, 10, C.see);
  const o = (m + 1) % planets.length, H = watch(k, o); let line = '';
  if (!planets[o].gone) { H.see(); St.goTo(g, k, T.gv(), o); let u = 0; for (; u < 900 && g.visit.arrive < 1; u += 1) T.go(1, 3, H.see); T.go(60, 10, H.see); line = `; on to the next world ${(u / 60).toFixed(1)} s, nearer ${H.near.toFixed(3)}, turned ${H.turn.toFixed(1)}, sun ${H.sun.toFixed(0)}`; }
  console.log(`   click ${(t / 60).toFixed(1)} s: nearer ${C.near.toFixed(3)} a step, turned ${C.turn.toFixed(1)}, sun ${C.sun.toFixed(0)} radii${line}`);
}
