/*
 * WHICH PICTURES OF THE ENDING ARE THE DEAR ONES, and why: of each picture how long it took, and what it had to work out itself because what a helper thread had made did not fit its moment (the dust's layer, the rings, how the light behind the holes is bent), or because there
 * was still something to make that is made once (who meets whom, `great.ts`). In plain node, by whichever state of the site this file lies in; what the helpers work out is done between the pictures and not counted.
 *   node Temp/ending/dear.cjs <name> [--n 3950] [--at 46,47.5] [--pictures 400] [--clock even|page|beat] [--late 0.1] [--beat 16.7]
 *   --clock even   every picture a sixtieth of a second after the last, to the last bit (as THE ENDING's own bench has it)
 *           page   as on a page today: whole milliseconds, and each picture half a millisecond early or late at most
 *           beat   the screen's even beat as the universe's clock: a page's clock, but each picture takes the moment of its beat (never more than half a beat from the clock, and it does not drift)
 *   --late 0.1     one answer in ten comes a picture later than it should (a computer with few cores)
 * Hold together only what one machine said.
 */
'use strict';
const { engine, random } = require('../THE-VIEW/load.cjs');
const opt = (name, or) => (process.argv.includes(`--${name}`) ? process.argv[process.argv.indexOf(`--${name}`) + 1] : or);
const name = process.argv[2], [W, H, N, pictures, late, limit] = [600, 323, Number(opt('n', 3950)), Number(opt('pictures', 400)), Number(opt('late', 0)), Number(opt('beat', 16.7))], clock = opt('clock', 'page');
const e = engine(null, { watch: 'real' }), law = e.lib('cyclical/drawing-in.ts'), HOLE = e.lib('cyclical/one-hole.ts');
law.MASS.on = true;
HOLE.ONE_HOLE.on = true;
const chance = random(3), slow = random(5), line = [];
const thread = (hand) => () => {
  const it = { onmessage: null, onerror: null, terminate() {}, postMessage(said, give = []) { const mine = structuredClone(said, { transfer: give }); line.push({ due: late > 0 && slow() < late ? 2 : 1, job: () => it.onmessage?.({ data: hand(mine) }) }); } };
  return it;
};
// (All that is this engine's is asked for BEFORE the helpers' own engines are made: `lib` gives what was loaded last.)
const env = { w: W, h: H, pointer: null, solids: [], random: random(7), ground: e.lib('theme.ts').themeGround('signal', true) };
const [dust, rings, great] = ['mass-dust-helper', 'mass-rings-helper', 'great'].map((file) => e.lib(`cyclical/${file}.ts`));
dust.dustThread.start = thread(engine(null, { watch: 'real' }).lib('cyclical/mass-dust-hand.ts').dustHand());
rings.ringsThread.start = thread(engine(null, { watch: 'real' }).lib('cyclical/mass-rings-hand.ts').ringsHand());
/** What this picture did itself. */
let did = {};
for (const [what, lib, ready] of [['dust', dust, 'dustReady'], ['rings', rings, 'ringsReady']]) {
  const own = lib[ready];
  lib[ready] = (...a) => { const got = own(...a); if (got === null) did[what] = true; return got; };
}
if (typeof great.meetingsSoon === 'function') {
  const own = great.meetingsSoon;
  great.meetingsSoon = (...a) => { const t = performance.now(), got = own(...a); did.meets = (did.meets ?? 0) + performance.now() - t; return got; };
}
const values = e.values({ minutes: 10 }), px = new Uint32Array(W * H), BEAT = 1000 / 60;
const at = (list, u) => (list.length ? [...list].sort((a, b) => a - b)[Math.min(list.length - 1, Math.floor(u * list.length))].toFixed(1) : '-');
for (const m of opt('at', '46,47.5').split(',').map(Number)) {
  const from = e.moment(N, m / 60, 10) - (pictures / 2) * BEAT;
  e.clock.now = from;
  const state = e.V.surveyEngine.init(env, values), all = [];
  let most = 0;
  for (let k = 1; k <= pictures + 30; k += 1) {
    for (const one of line.splice(0)) if ((one.due -= 1) > 0) line.push(one); else one.job();
    const even = from + k * BEAT, page = Math.round(even + (chance() * 2 - 1) * 0.5);
    // (The beat nearest to what the page's clock says, counted from the first: so it can't drift from it.)
    e.clock.now = clock === 'even' ? even : clock === 'page' ? page : from + Math.round((page - from) / BEAT) * BEAT;
    most = Math.max(most, Math.abs(e.clock.now - page));
    did = {};
    const here = HOLE.BEND_AHEAD?.here ?? 0, t = performance.now();
    e.V.surveyEngine.step(state, values, env);
    px.fill(0);
    e.V.surveyEngine.render(state, values, px, e.palette, env);
    const ms = performance.now() - t;
    if (k > 30) all.push({ ms, ...did, bend: HOLE.BEND_AHEAD !== undefined && HOLE.BEND_AHEAD.here > here });
  }
  const ms = all.map((one) => one.ms), over = all.filter((one) => one.ms > limit);
  console.log(`DEAR ${name} ${N} minute ${m}, clock ${clock}${late ? `, ${late} late` : ''}: middle ${at(ms, 0.5)}, one in twenty ${at(ms, 0.95)}, over ${limit} ms ${((100 * over.length) / all.length).toFixed(1)} in 100; at most ${most.toFixed(2)} ms off the page's clock`);
  for (const [what, is] of [['nothing itself', (o) => !o.bend && !o.dust && !o.rings], ['only the bend itself', (o) => o.bend && !o.dust && !o.rings], ['the rings itself', (o) => o.rings && !o.dust], ['the dust itself', (o) => o.dust]]) {
    const some = all.filter(is);
    console.log(`   ${what}: ${some.length} of ${all.length} pictures; middle ${at(some.map((o) => o.ms), 0.5)}, one in twenty ${at(some.map((o) => o.ms), 0.95)}; over the beat ${some.filter((o) => o.ms > limit).length}`);
  }
  const meets = all.filter((o) => (o.meets ?? 0) > 0.05);
  console.log(`   who meets whom still made in ${meets.length} pictures, ${at(meets.map((o) => o.meets), 0.5)} ms in the middle`);
}
