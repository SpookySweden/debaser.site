/* eslint-disable */
/**
 * ORBIT TO GROUND, what the fresh read of its landing found (27 December 2026).      node Temp/check-orbit-poles.cjs [--plants]
 * Come up from the ground over a pole the view stands steeper than any hand may tip it. No browser; it reads nothing but the site's own files.
 *   AGAIN     rolled straight in again from there, the look turns in no step by more than 3 degrees till the ground's camera has it, over either pole
 *   KEYS      an arrow key there turns the view by its own share (0.12), never by a leap, and no steeper
 *   NOGROUND  a small world without ground (an anomaly) stands in the middle of the bare patch all the way in: no camera of the ground's will take it, so nothing is let down for one
 * `--plants`: each of the three lines as it was is seen.
 */
const { fork } = require('node:child_process'), { open, angle } = require('./orbit-to-ground/lib.cjs'), i = process.argv.indexOf('--job');
const VISIT = 'starfieldplus/step-visit.ts', PLANTS = {
  again: [[VISIT, 'if (!(visit.pitch > PITCH_MOST_ORBIT && terrainCanFollow(state, visit))) visit.pitch', 'visit.pitch']],
  keys: [['starfieldplus/keys.ts', 'visit.pitch = tipPitch(visit.pitch, visit.pitch - upward);', 'visit.pitch = Math.max(-1.35, Math.min(1.35, visit.pitch - upward));']],
  noground: [[VISIT, ' || deckOf(state.systems, visit.system, visit.planet) !== NO_DECK) return off;', ') return off;']],
};
const at = (spoil, wheel = true) => { const n = 523, E = require('./orbit-to-ground/worlds.json').worlds[n], X = open({ n, f: (E.shines[0] + E.shines[1]) / 2, wheel, spoil }); X.galaxy(E.galaxy); return [X, E]; };
const RUNS = {
  again(spoil) {
    const out = [];
    for (const pole of [1, -1]) {
      const [X, E] = at(spoil); X.go(E.system, E.planet); X.arrive(); X.step(60); const v = X.state.galaxy.visit;
      // (Its ground made: down once and up again; then it stands as a way out over the pole leaves it.)
      for (let k = 0; k < 900 && !(X.ball().ground && X.ball().away < 2); k += 1) { if (k % 30 === 0) X.act('wheel-in'); X.step(); } X.step(120);
      for (let k = 0; k < 900 && !(X.ball().away > 2.6 && !X.ball().ground); k += 1) { if (k % 30 === 0) X.act('wheel-out'); X.step(); } X.step(200);
      v.pitch = v.lean = pole * 1.56; X.step(2); let a = X.ball(), look = 0, where = 0, there = false; const steep = Math.abs(v.pitch);
      for (let k = 0; k < 600 && !there; k += 1) { if (k % 30 === 0) X.act('wheel-in'); X.step(); const b = X.ball(), by = angle(b.look, a.look); if (by > look) [look, where] = [by, b.away]; there = b.ground; a = b; }
      out.push({ steep, look, where, there }); }
    return [out.every((q) => q.steep > 1.5 && q.there && q.look <= 3), `AGAIN: over ${out.map((q, k) => `${k === 0 ? 'one pole' : 'the other'} (${q.steep.toFixed(2)} steep) the look turns by ${q.look.toFixed(2)} degrees in a step at the most (${q.where.toFixed(2)} radii off)${q.there ? '' : ', NEVER AT THE GROUND'}`).join(', ')}`];
  },
  keys(spoil) {
    const [X, E] = at(spoil); X.go(E.system, E.planet); X.arrive(); X.step(60); const v = X.state.galaxy.visit, turns = [];
    for (const [key, own] of [['left', 0], ['right', 0], ['up', 0.12], ['down', 0.12]]) for (const pole of [1, -1]) { v.pitch = v.lean = pole * 1.56; X.act(key); turns.push([key, Math.abs(v.pitch - pole * 1.56), own, Math.abs(v.pitch)]); }
    return [turns.every(([, by, own, steep]) => by <= own + 1e-9 && steep <= 1.56 + 1e-9) && turns.some(([, by]) => by > 0.1), `KEYS: over a pole the arrows tip the view by ${turns.map(([k, by]) => `${k} ${by.toFixed(2)}`).join(', ')}`];
  },
  noground(spoil) {
    const [X, E] = at(spoil), g = X.state.galaxy, body = X.at('backdrops/starfieldplus/layers').bodiesOf(g.systems)[E.system].bodies.find((b) => b.planet === E.planet && b.moon === -1); body.kind = 'anomaly'; body.pattern = 0;
    X.go(E.system, E.planet); X.arrive(); X.step(60); const v = g.visit, from = X.ball().y; let most = 0, near = 9;
    // (Down to where the view begins to tip up to the skyline, 2.4 radii off.)
    for (const to of [4.5, 3.5, 3, 2.7, 2.5, 2.42]) { v.zoom = v.shown = (v.shown * to) / X.ball().away; X.step(3); const b = X.ball(); most = Math.max(most, Math.abs(b.y - from)); near = Math.min(near, b.away); }
    return [near < 2.5 && most <= 1, `NOGROUND: an anomaly's ball stands within ${most.toFixed(2)} rows of row ${from.toFixed(1)} all the way in to ${near.toFixed(2)} radii`];
  },
};
const run = (job) => new Promise((ok, no) => { const p = fork(__filename, ['--job', JSON.stringify(job)]); let got = null; p.on('message', (m) => { got = m; }); p.on('exit', () => (got ? ok(got) : no(new Error(`no answer: ${JSON.stringify(job)}`)))); });
if (i > 0) { const { name, plant } = JSON.parse(process.argv[i + 1]); process.send(RUNS[name](plant ? PLANTS[name] : undefined), () => process.exit(0)); }
else (async () => {
  let reds = 0; const names = Object.keys(RUNS), plants = process.argv.includes('--plants');
  const [now, was] = await Promise.all([Promise.all(names.map((name) => run({ name }))), plants ? Promise.all(names.map((name) => run({ name, plant: true }))) : []]);
  for (const [good, words] of now) { if (!good) reds += 1; console.log(`${good ? 'ok  ' : 'RED '} ${words}`); }
  for (const [good, words] of was) { if (good) reds += 1; console.log(`${good ? 'RED ' : 'ok  '}   planted, its line as it was: ${words}`); }
  process.exit(reds === 0 ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
