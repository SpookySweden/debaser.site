/**
 * PAUSE HOLDS THE VIEW TOO (2026-12-23). The low camera slides on over the land by itself after eight seconds with hands off, and the view round a sun or a world
 * turns slowly by itself; both went on while SANDBOX was paused. In OMEGA, by the sky's own steps:
 *   1  hands off for a minute while paused: not one number of the camera changes, low over a world, at the world, and at a star
 *   2  begun already as he pauses, each comes softly to rest: no step of it is a jerk, and it does come to rest
 *   3  time running again, the low slide counts its eight seconds afresh, and then goes; the turn at a world goes on
 *   4  paused, a hand still turns the view
 * STARFIELDPLUS has no pause (and `same-sky.cjs` holds it cell for cell).
 */
const path = require('node:path');
const X = require('./SPLIT-OMEGA/same-sky.cjs');

const L = X.loader(path.join(__dirname, '..'));
const S = L.of('cyclical/sim.ts');
const B = L.of('cyclical/sandbox.ts');
const { IDLE_AFTER } = L.of('starfieldplus/terrain/camera.ts');
const bad = [];
const claim = (what, ok, told) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}${told === undefined ? '' : `: ${told}`}`); if (!ok) bad.push(what); };

let t = 0;
/** Every number of the camera that is drawn from. */
const eyes = (p) => { const c = p.sky().camera; const out = {}; for (const key of Object.keys(c)) if (typeof c[key] === 'number') out[key] = c[key]; return out; };
/** (A spring at rest still comes a millionth of a millionth nearer: no cell is drawn from that.) */
const apart = (a, b) => Object.keys(a).filter((key) => !(Math.abs(a[key] - b[key]) < 1e-9));
/** How far the view turned between two of them, in all. */
const turned = (a, b) => Math.hypot(a.fx - b.fx, a.fy - b.fy, a.fz - b.fz) + Math.hypot(a.ux - b.ux, a.uy - b.uy, a.uz - b.uz);
/**
 * What the view does of its own, apart from what carries it: low down where it is over the land and which way it faces (the land turns under it, and stops with
 * time, at once), else its way round what it follows.
 */
const own = (p) => { const { visit } = p.sky(); return visit.terrain ? [...visit.terrain.c.g, ...visit.terrain.c.t] : [visit.yaw, visit.pitch]; };
const went = (a, b) => Math.hypot(...a.map((v, n) => v - b[n]));

function there(place) {
  const p = X.omega(L, { twinkle: 0 }, {});
  // (On from the moment it was come into at.)
  t = S.CYCLICAL_CLOCK.now();
  S.CYCLICAL_CLOCK.now = () => t;
  const go = (n) => { for (let k = 0; k < n; k += 1) { t += 1000 / 60; p.skip(1); } };
  /** The same, drawn: a world's ground is made as it is seen. */
  const see = (n) => { for (let k = 0; k < n; k += 1) { t += 1000 / 60; p.run(1, 99); } };
  // (SANDBOX as its window has it: opened at 1 HOUR/S, then its own [ || ].)
  const box = (clock) => p.act(`sandbox ${JSON.stringify({ on: true, clock, tool: 'look' })}`);
  const its = () => p.state.cosmos.root.sandbox.clock;
  const clock = (paused) => { if (!its().own) box(B.openSlow(its(), t, 60)); if (its().paused !== paused) box(B.togglePause(its(), t)); if (its().paused !== paused) throw new Error('SANDBOX did not take it'); };
  const g = p.sky();
  const k = X.pick(g, (s) => X.rocky(s) >= 0);
  if (place === 'a star') X.SIM(L).goTo(g, k, p.gv());
  else X.SIM(L).goTo(g, k, p.gv(), X.rocky(g.systems[k]));
  clock(false);
  go(400);
  if (place === 'low over a world') for (let n = 0; n < 54; n += 1) { p.act('zoom-in'); if (n % 4 === 3) see(6); else go(6); }
  // (At a world a hand on it first: till then it is kept to the day side, and has no turn of its own.)
  if (place === 'a world') p.act('left');
  see(60);
  const low = (p.sky().visit?.terrain ?? null) !== null;
  if (low !== (place === 'low over a world')) throw new Error(`${place}: not there (${low})`);
  return { p, go, clock, low };
}

for (const place of ['low over a world', 'a world', 'a star']) {
  // 1. Paused before anything has begun; then hands off for a minute.
  {
    const { go, clock, p } = there(place);
    if (place === 'low over a world') p.act('zoom-in');
    go(120);
    clock(true);
    go(300);
    const from = eyes(p);
    let most = null;
    for (let n = 0; n < 60 && most === null; n += 1) { go(60); const off = apart(from, eyes(p)); if (off.length > 0) most = `${off.join(' ')} after ${n + 1} s`; }
    claim(`1. paused and hands off for a minute, ${place}: the camera stands`, most === null, most ?? 'not one number changed');
  }
  // 2. Paused with the view already moving by itself.
  const { go, clock, p, low } = there(place);
  const pace = () => { const was = own(p); go(1); return went(was, own(p)); };
  go(Math.ceil((IDLE_AFTER + 6) * 60));
  const before = pace();
  claim(`2. time running, ${place}: the view moves by itself`, before > 1e-6, before.toExponential(2));
  clock(true);
  let [last, jerk] = [before, 0];
  for (let n = 0; n < 600; n += 1) { const now = pace(); jerk = Math.max(jerk, Math.abs(now - last) / before); last = now; }
  claim(`2. paused, ${place}: it comes softly to rest`, jerk < 0.12 && last < before * 1e-4, `the most it changes in a step ${(jerk * 100).toFixed(1)}% of its pace, at the end ${(last / before).toExponential(1)} of it`);
  // 4. A hand still turns it.
  if (!low) { const was = eyes(p); p.act('left'); go(30); claim(`4. paused, ${place}: a hand still turns the view`, turned(was, eyes(p)) > 1e-3, turned(was, eyes(p)).toExponential(2)); }
  // 3. Time runs again.
  go(600);
  clock(false);
  go(1);
  let begins = Infinity;
  for (let n = 0; n < 60 * (IDLE_AFTER + 6) && begins === Infinity; n += 1) if (pace() > before * 0.05) begins = n / 60;
  if (low) claim('3. time running again, low over a world: the slide counts its seconds afresh, then goes', begins > IDLE_AFTER - 0.2 && begins < IDLE_AFTER + 3, `after ${begins.toFixed(1)} s`);
  else claim(`3. time running again, ${place}: the turn goes on`, begins < 1, `after ${begins.toFixed(1)} s`);
}
console.log(bad.length === 0 ? 'check-omega-pause-view: all hold' : `check-omega-pause-view: ${bad.length} broken`);
process.exit(bad.length === 0 ? 0 : 1);
