// Which worlds are lost that should stay on their orbits, and to what: one world of each system blown up or taken away, ten seconds on. node Temp/editor-lost.cjs <age 0..1> <remove|nova|speed> [minutes of the cycle's clock]
'use strict';
const L = require('./THE-VIEW/load.cjs');
const [age, how] = [Number(process.argv[2]), process.argv[3]];
const own = L.engine(null), at = (n) => own.lib(`${n}.ts`);
const [E, EL, O, GX, P, ST, LY] = ['cyclical/edit-model', 'cyclical/edit-live', 'cyclical/dive', 'cyclical/galaxies', 'starfieldplus/powers', 'starfieldplus/sim', 'starfieldplus/layers'].map(at);
let clock = 0; EL.UNDO.now = () => (clock += 5000);
const env = { w: 120, h: 80, pointer: null, solids: [], random: () => 0.5, ground: 0, still: true };
const v = own.values({ time: 1 });
const sky = O.galaxyOf(GX.HOME_SEED, env, age);
const bodies = LY.bodiesOf(sky.systems);
const step = (n, f = () => {}) => { for (let i = 0; i < n; i += 1) { ST.stepStars(sky, v, env); f(i); } };
step(3);
let [done, lost, worlds, off] = [0, 0, 0, 0];

const why = {};
const told = sky.sb.onCrash;
let events = [];
sky.sb.onCrash = (e) => { events.push(e); told?.(e); };
for (let k = 0; k < sky.systems.length && done < 45; k += 1) {
  const s = sky.systems[k];
  if (s.planets.length < 3 || bodies[k].suns.length !== 1 || sky.sb.how[k] === P.GONE) continue;
  const p = s.planets.length - 1;
  const live = { k, id: `s${k}p${p}`, es: E.makeEditState(sky.systems, bodies, k, ST.simTime(sky)), taken: false, bound: new Map(), was: null, version: 1, sent: 0, since: 0, hold: null };
  if (how === 'speed') EL.editLive(live, sky, 'speed', 400); else EL.editLive(live, sky, 'end', how);
  if (!live.taken) continue;
  done += 1;
  const madeA = E.makeEditState(sky.systems, bodies, k, 0).book.made.filter((b) => b.role === 'planet').map((b) => b.orbit.a);
  const names = s.planets.map((_, q) => q).filter((q) => q !== p);
  worlds += names.length;
  const last = new Map();
  events = [];
  step(600, (i) => {
    if (i === 200) { const sun = live.bound.get(`s${k}`); if (sun) sun.m *= 1.003; }
    if (i % 10 === 0) for (const q of names) { const f = live.bound.get(`s${k}p${q}`); if (f) f.m *= 1.002; }
    for (const q of names) {
      const f = live.bound.get(`s${k}p${q}`);
      if (f === undefined || last.get(q)?.gone) continue;
      const was = last.get(q);
      if (f.alive && f.rail !== undefined) { last.set(q, { kept: true }); continue; }
      if (was?.free && f.alive) continue;
      const sun = live.bound.get(`s${k}`);
      const e = events.filter((x) => x.a.body === f || x.b.body === f).map((x) => `${x.outcome} a${x.a.kind}${x.a.body === f ? '*' : ''}:${x.a.body?.part?.p ?? 'x'} b${x.b.kind}${x.b.body === f ? '*' : ''}:${x.b.body?.part?.p ?? 'x'}`).join(';');
      const say = `${f.alive ? 'let go' : was?.kept ? 'killed while kept' : 'killed after letting go'} ${e || 'no crash told'}${sun?.alive ? '' : ' (its sun is gone)'}`;
      if (!f.alive) lost += 1;
      why[say] = (why[say] ?? 0) + 1;
      if (Object.keys(why).length < 6 && why[say] === 1) console.log(`FLOWS lost s${k}p${q} at step ${i}: ${say}; r ${f.r.toFixed(3)} sun ${sun?.r.toFixed(3)} m ${f.m.toFixed(3)}/${f.railM ?? '-'} a ${s.planets[q].a.toFixed(2)} e ${s.planets[q].e.toFixed(2)}`);
      last.set(q, f.alive ? { free: true } : { gone: true });
    }
  });
  // (How far round its orbit's shape has changed: farthest out against as made.)
  for (const q of names) { const f = live.bound.get(`s${k}p${q}`); if (f?.rail) off = Math.max(off, Math.abs(f.rail.a / madeA[q] - 1)); }
  EL.resetLive(live, sky);
  step(1);
}
console.log(`FLOWS lost age ${age} ${how}: ${done} systems, ${lost} of ${worlds} others lost; an orbit ${(100 * off).toFixed(2)} in 100 wider or narrower at the most; ${JSON.stringify(why)}`);
