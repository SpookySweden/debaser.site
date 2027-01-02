/*
 * WHICH PICTURES OF THE ENDING ARE THE DEAR ONES, and why: of each picture how long it took, and what it had to work out itself because what a helper thread had made did not fit its moment (the dust's layer, the rings, how the light behind the holes is bent), or because there
 * was still something to make that is made once (who meets whom, `great.ts`). In plain node, by whichever state of the site this file lies in; what the helpers work out is done between the pictures and not counted.
 *   node Temp/ending/dear.cjs <name> [--n 3950] [--at 46,47.5] [--pictures 400] [--clock even|page|beat] [--late 0.1] [--beat 16.7]
 *   --clock even   every picture a sixtieth of a second after the last, to the last bit (as THE ENDING's own bench has it)
 *           page   as on a page today: whole milliseconds, and each picture half a millisecond early or late at most
 *           beat   the screen's even beat as the universe's clock: a page's clock, but each picture takes the moment of its beat (never more than half a beat from the clock, and it does not drift)
 *   --late 0.1     one answer in ten comes a picture later than it should (a computer with few cores)
 *   --prof         of the pictures in which the helpers did everything: what the dearest fifth does and the cheaper half does not, by function (milliseconds of its own a picture), and how far apart the dear ones come
 *   --alloc        who takes fresh memory, by function (megabytes a picture; the helpers' own work is in it too: `*Hand`, `bendMade` and what they call); clearing that up falls on single pictures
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
const prof = process.argv.includes('--prof'), alloc = process.argv.includes('--alloc'), session = prof || alloc ? new (require('node:inspector').Session)() : null, post = (what, more = {}) => { let got; session.post(what, more, (error, result) => { if (error) throw error; got = result; }); return got; };
if (session !== null) session.connect();
if (prof) { post('Profiler.enable'); post('Profiler.setSamplingInterval', { interval: 200 }); }
if (alloc) post('HeapProfiler.enable');
function taking({ head }, many) {
  const own = new Map(), walk = (node) => { const c = node.callFrame, name = `${c.functionName || 'nameless'}:${c.lineNumber + 1}`; own.set(name, (own.get(name) ?? 0) + node.selfSize); node.children.forEach(walk); };
  walk(head);
  const all = [...own.values()].reduce((a, b) => a + b, 0) / many / 1e6;
  console.log(`   ALLOC ${all.toFixed(2)} MB a picture in all`);
  for (const [name, size] of [...own].sort((a, b) => b[1] - a[1]).slice(0, 18)) console.log(`   ALLOC ${name}: ${(size / many / 1e6).toFixed(3)}`);
}
/** (The profiler's clock and this one are the same: microseconds since the machine began.) */
const micros = () => Number(process.hrtime.bigint() / 1000n);
/** What the dear ones do and the cheap ones don't. */
function apart({ nodes, samples, timeDeltas, startTime }, all) {
  const names = new Map(nodes.map(({ id, callFrame: c }) => [id, `${c.functionName || 'nameless'}:${c.lineNumber + 1}`])), plain = all.filter((o) => !o.bend && !o.rings && !o.dust), by = [...plain].sort((a, b) => a.ms - b.ms);
  const cheap = new Set(by.slice(0, by.length >> 1)), dear = new Set(by.slice(Math.floor(by.length * 0.8))), own = new Map();
  let [t, k] = [startTime, 0];
  for (let i = 0; i < samples.length; i += 1) {
    t += timeDeltas[i];
    while (k < all.length && all[k].to < t) k += 1;
    if (k >= all.length) break;
    if (t < all[k].from) continue;
    const which = dear.has(all[k]) ? 1 : cheap.has(all[k]) ? 0 : -1;
    if (which < 0) continue;
    const name = names.get(samples[i]), one = own.get(name) ?? [0, 0];
    one[which] += (timeDeltas[i + 1] ?? 0) / 1000;
    own.set(name, one);
  }
  const mean = (set) => ([...set].reduce((s, o) => s + o.ms, 0) / Math.max(1, set.size)).toFixed(1);
  console.log(`   PROF the dearest fifth ${mean(dear)} ms a picture, the cheaper half ${mean(cheap)}`);
  for (const [name, [c, d]] of [...own].map(([name, [c, d]]) => [name, [c / cheap.size, d / dear.size]]).sort((a, b) => b[1][1] - b[1][0] - a[1][1] + a[1][0]).slice(0, 16)) console.log(`   PROF ${name}: ${d.toFixed(2)} where the cheap have ${c.toFixed(2)}`);
  const where = plain.map((o, i) => (dear.has(o) ? i : -1)).filter((i) => i >= 0), gaps = new Map();
  where.slice(1).forEach((v, i) => gaps.set(v - where[i], (gaps.get(v - where[i]) ?? 0) + 1));
  console.log(`   PROF from one dear picture to the next: ${[...gaps].sort((a, b) => b[1] - a[1]).slice(0, 8).map(([gap, n]) => `${gap} (${n} times)`).join(', ')}`);
}
const at = (list, u) => (list.length ? [...list].sort((a, b) => a - b)[Math.min(list.length - 1, Math.floor(u * list.length))].toFixed(1) : '-');
for (const m of opt('at', '46,47.5').split(',').map(Number)) {
  const from = e.moment(N, m / 60, 10) - (pictures / 2) * BEAT;
  e.clock.now = from;
  const state = e.V.surveyEngine.init(env, values), all = [];
  let most = 0;
  if (prof) post('Profiler.start');
  if (alloc) post('HeapProfiler.startSampling', { samplingInterval: 8192, includeObjectsCollectedByMajorGC: true, includeObjectsCollectedByMinorGC: true });
  for (let k = 1; k <= pictures + 30; k += 1) {
    for (const one of line.splice(0)) if ((one.due -= 1) > 0) line.push(one); else one.job();
    const even = from + k * BEAT, page = Math.round(even + (chance() * 2 - 1) * 0.5);
    // (The beat nearest to what the page's clock says, counted from the first: so it can't drift from it.)
    e.clock.now = clock === 'even' ? even : clock === 'page' ? page : from + Math.round((page - from) / BEAT) * BEAT;
    most = Math.max(most, Math.abs(e.clock.now - page));
    did = {};
    const here = HOLE.BEND_AHEAD?.here ?? 0, began = micros(), t = performance.now();
    e.V.surveyEngine.step(state, values, env);
    px.fill(0);
    e.V.surveyEngine.render(state, values, px, e.palette, env);
    const ms = performance.now() - t;
    if (k > 30) all.push({ ms, from: began, to: micros(), ...did, bend: HOLE.BEND_AHEAD !== undefined && HOLE.BEND_AHEAD.here > here });
  }
  if (prof) apart(post('Profiler.stop').profile, all);
  if (alloc) taking(post('HeapProfiler.stopSampling').profile, pictures + 30);
  const ms = all.map((one) => one.ms), over = all.filter((one) => one.ms > limit);
  console.log(`DEAR ${name} ${N} minute ${m}, clock ${clock}${late ? `, ${late} late` : ''}: middle ${at(ms, 0.5)}, one in twenty ${at(ms, 0.95)}, over ${limit} ms ${((100 * over.length) / all.length).toFixed(1)} in 100; at most ${most.toFixed(2)} ms off the page's clock`);
  for (const [what, is] of [['nothing itself', (o) => !o.bend && !o.dust && !o.rings], ['only the bend itself', (o) => o.bend && !o.dust && !o.rings], ['the rings itself', (o) => o.rings && !o.dust], ['the dust itself', (o) => o.dust]]) {
    const some = all.filter(is);
    console.log(`   ${what}: ${some.length} of ${all.length} pictures; middle ${at(some.map((o) => o.ms), 0.5)}, one in twenty ${at(some.map((o) => o.ms), 0.95)}; over the beat ${some.filter((o) => o.ms > limit).length}`);
  }
  const meets = all.filter((o) => (o.meets ?? 0) > 0.05);
  console.log(`   who meets whom still made in ${meets.length} pictures, ${at(meets.map((o) => o.meets), 0.5)} ms in the middle`);
}
