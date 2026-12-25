/*
 * SAME FOR ALL, the three depths: a galaxy at rest, a system (a sun with worlds), near the ground of a world; at one moment, come to several ways.
 *   node Temp/same-for-all/depths.cjs --place galaxy|system|ground [--minutes 10] [--at 32] [--ways <beginnings,...>] [--plants <name,...>] [--from 60] [--late 20.4] [--root <commit>] [--alone] [--values twinkle=0,moments=0,...]
 * The way there is the engine's own: into the galaxy by `dive`, to its star and its world by `goTo`, down by rolls of the zoom key. A scout goes first and says where it stands; from `HOLD` s before the
 * moment on every visitor is held just there (the view turns slowly by itself for as long as one rests, so whose view is whose is another question: the ways called "own view" are not held, and say how far off it is).
 */
'use strict';
const B = require('./bench.cjs');
const fs = require('node:fs');
const path = require('node:path');
const arg = (n, or) => (process.argv.includes(n) ? process.argv[process.argv.indexOf(n) + 1] : or);
const DOT = Number(arg('--dot', 40));
const HOLD = { galaxy: 8, system: 8, ground: 10 };
/** The rolls come down to so many radii of the world's middle. */
const DOWN = 1.02;
/** ...and the galaxy is looked at from so many of its radii. */
const NEAR = 1.7;

/** Where one stands, as plain numbers. (What it points at in the galaxy is the same in each.) */
const poseOf = (g) => {
  const { terrain, heart, ...visit } = g.visit;
  return structuredClone({ visit, terrain: terrain ?? null, aim: g.aim, outer: g.outer, hours: { orbit: g.t, day: g.clock - g.heldClock } });
};
/** By the ground each has hours of their own (time runs slow down there, `followLine`): put at the scout's, so that the picture it draws falls on them. */
function sameHours(g, pose, back, steps) {
  const at = (back + steps / 60) * g.ease;
  const orbit = pose.hours.orbit - at - g.t;
  g.t += orbit;
  g.heldT -= orbit;
  g.heldClock -= pose.hours.day - at - (g.clock - g.heldClock);
}
function stand(g, pose) {
  const p = structuredClone(pose);
  const { terrain } = g.visit;
  Object.assign(g.visit, p.visit);
  Object.assign(g.aim, p.aim);
  Object.assign(g.outer, p.outer);
  if (p.terrain !== null) {
    if (terrain) Object.assign(terrain, p.terrain, { sun: null, late: 0 }); else g.visit.terrain = p.terrain;
    // (Left alone the camera slides on over the ground: here it stands.)
    g.visit.terrain.c.idle = 0;
  }
  g.waits = true;
  g.turns = 0;
}
/** The star gone to, and its world (the first of that galaxy with ground and weather). */
const TO = [Number(arg('--system', 0)), Number(arg('--world', 1))];
/**
 * The page's helper threads (the clouds', the galaxy's gas, the bright band's), in this same thread: each answer comes `late` ms after it was asked, on the bench's clock, however long it took here.
 * `--alone`: none of them, as in a check that gives them none (then the old clouds stand in for the page's own).
 */
function helpers(late) {
  return (L) => {
    const thread = (make) => () => {
      const it = { onmessage: null, onerror: null, onmessageerror: null, terminate() { it.onmessage = null; } };
      const hand = make((made) => void setTimeout(() => it.onmessage?.({ data: made }), late));
      it.postMessage = (m) => { const kept = structuredClone(m); setTimeout(() => { hand.take(kept); while (hand.more === undefined || hand.more()) if (hand.goOn() === false) break; }, 0); };
      return it;
    };
    const { nebulaThread, makeHelper } = L('starfieldplus/nebula/helper.ts');
    nebulaThread.start = thread((post) => makeHelper(post, () => 0));
    L('starfieldplus/hearth-helper.ts').hearthThread.start = thread(L('starfieldplus/hearth-hand.ts').gasHand);
    L('starfieldplus/band-helper.ts').bandThread.start = thread((post) => L('starfieldplus/band-hand.ts').skyHand(post, () => 0));
  };
}
function visitor({ place, arrived = 60, pose = null, hours = true, late = 250, go = () => {}, ...how }) {
  let leg = 0; let next = Infinity;
  const r = B.come({
    before: arrived + 1, ...(process.argv.includes('--alone') ? {} : { set: helpers(late) }), ...how,
    go(me) {
      const O = me.L('cyclical/dive.ts');
      const { state } = me;
      const { goTo } = me.L('starfieldplus/flights.ts');
      if (leg === 0 && me.back <= arrived) { O.dive(state, DOT, me.v, me.env); leg = 1; }
      const g = state.galaxy;
      if (state.rung === 'galaxy') {
        const gv = O.galaxyValues(state, me.v);
        if (leg === 1 && place !== 'galaxy') {
          goTo(g, TO[0], gv, place === 'system' ? -1 : TO[1]);
          leg = 2;
        } else if (leg === 2 && place === 'ground' && g.visit.arrive >= 1 && next >= me.back) {
          const away = me.L('starfieldplus/step-ground.ts').terrainAway(g);
          if (away !== null && away < DOWN) leg = 3; else { me.act('zoom-in'); next = me.back - 0.1; }
        }
        // (Into the middle of the picture, and near enough that the galaxy fills it.)
        else if (leg === 1 && next >= me.back) {
          const c = me.L('starfieldplus/whereabouts.ts').galaxyCameraOf(g);
          g.visit.off = { x: 0, y: 0 };
          if (Math.hypot(c.x, c.y, c.z) < NEAR * g.portrait.radius) leg = 2; else { me.act('zoom-in'); next = me.back - 0.1; }
        }
        if (pose !== null && me.back <= HOLD[place]) {
          stand(g, pose);
          if (hours && place === 'ground') sameHours(g, pose, me.back, Math.max(1, Math.round(60 / (how.fps ?? 60))));
        }
      }
      go(me);
    },
  });
  const g = r.state.galaxy;
  const { simTime, worldClock, airClock } = r.me.L('starfieldplus/state.ts');
  if (r.state.rung !== 'galaxy') throw new Error(`not in the galaxy: ${r.state.rung}`);
  if (place === 'ground' && !g.visit.terrain) throw new Error('not over the ground');
  const c = g.camera;
  return { ...r, to: TO, pose: poseOf(g), away: r.me.L('starfieldplus/step-ground.ts').terrainAway(g),
    clocks: { own: g.clock, gasOwn: g.t + g.heldT, orbit: simTime(g), day: worldClock(g), air: airClock(g), hour: r.f, age: r.state.phase.age, late: (r.t0 ?? 0) },
    eye: [c.x, c.y, c.z], way: [c.fx, c.fy, c.fz] };
}
const WAYS = {
  'the same again': {},
  'arrived late': { arrived: Number(arg('--late', 20.4)) },
  '30 pictures a second': { fps: 30 },
  '144 pictures a second': { fps: 144 },
  'other dice, slower machine': { seed: 7, tick: 0.09, late: 1200 },
  'hidden from 40 s to 10 s before': { hidden: [40, 10] },
  'its own hours, arrived late': { hours: false, arrived: Number(arg('--late', 20.4)) },
  'own view, the same': { pose: null },
  'own view, arrived late': { pose: null, arrived: Number(arg('--late', 20.4)) },
};
/** For a check: [cells that differ, lit cells] in a small picture at `place`, between one who came 60 s ago and draws 30 pictures a second and one who came 20 s ago at 60; both held where a scout stood. `how`: anything `come` takes (`plants`). */
function depth(place, how = {}) {
  const all = { place, t: B.moment(2484, 32, 10), minutes: 10, w: 300, h: 162, ...how };
  const { pose } = visitor({ ...all, arrived: 20 });
  const [a, b] = [visitor({ ...all, pose, arrived: 60, fps: 30 }), visitor({ ...all, pose, arrived: 20 })];
  const { cells, lit } = B.differ(a.px, b.px, a.w, a.h);
  return [cells, lit];
}
module.exports = { visitor, WAYS, poseOf, stand, depth };

if (require.main === module) {
  const place = arg('--place', 'galaxy');
  const minutes = Number(arg('--minutes', 10));
  const at = Number(arg('--at', 32));
  const arrived = Number(arg('--from', 60));
  const out = arg('--out', path.join(__dirname, 'out'));
  const only = arg('--ways', null);
  const name = `depth-${place}-${minutes}${arg('--tag', '')}`;
  const t = B.moment(2484, at, minutes);
  const { LEAVE = {} } = fs.existsSync(path.join(__dirname, 'depths-leave.cjs')) ? require('./depths-leave.cjs') : {};
  const plants = (arg('--plants', '') || '').split(',').filter(Boolean).flatMap((n) => LEAVE[n]);
  fs.mkdirSync(out, { recursive: true });
  // (`--root <commit>`: the engine as it was then, read out of git.)
  const all = { place, t, minutes, arrived, plants, root: arg('--root', B.ROOT), values: Object.fromEntries((arg('--values', '') || '').split(',').filter(Boolean).map((v) => [v.split('=')[0], Number(v.split('=')[1])])) };
  // (The scout stands there as the late one would: no farther round than anybody comes.)
  const scout = visitor({ ...all, arrived: Math.min(arrived, 25) });
  const pose = scout.pose;
  const first = visitor({ ...all, pose });
  const own = only === null || only.includes('own') ? visitor({ ...all }) : null;
  console.log(`${place}, ${minutes} min, ${at}:00; to ${scout.to}; ${(first.ms / first.drawn).toFixed(1)} ms a picture; ${scout.away === null ? '' : `${scout.away.toFixed(4)} radii`}`);
  console.log(`  clocks ${JSON.stringify(first.clocks)}`);
  B.png(path.join(out, `${name}-picture.png`), first.px, first.w, first.h, 2);
  const rows = [];
  for (const [way, how] of Object.entries(WAYS)) {
    if (only !== null && !only.split(',').some((o) => way.startsWith(o))) continue;
    if (way === 'own view, the same' || (way.startsWith('its') && place !== 'ground')) continue;
    const r = visitor({ ...all, pose, ...how });
    const a = way.startsWith('own') ? own : first;
    const d = B.differ(a.px, r.px, r.w, r.h);
    const off = Object.fromEntries(Object.entries(r.clocks).map(([k, v]) => [k, +(v - a.clocks[k]).toPrecision(3)]));
    const turned = (Math.acos(Math.min(1, a.way.reduce((s, v, i) => s + v * r.way[i], 0))) * 180) / Math.PI;
    const moved = Math.hypot(...a.eye.map((v, i) => v - r.eye[i]));
    rows.push({ way, ...d, off, turned, moved });
    console.log(`  ${way.padEnd(34)} ${String(d.cells).padStart(6)} differ of ${d.lit} lit; mean ${d.mean.toFixed(1)}, most ${d.most.toFixed(0)}; view turned ${turned.toFixed(3)} deg, moved ${moved.toExponential(1)}; clocks ${JSON.stringify(off)}`);
    if (d.cells > 0) B.png(path.join(out, `${name}-${way.replace(/\W+/g, '-')}.png`), B.difference(a.px, r.px), r.w, r.h, 2);
  }
  fs.writeFileSync(path.join(out, `${name}.json`), JSON.stringify(rows));
}
