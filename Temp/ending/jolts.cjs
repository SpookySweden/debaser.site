/*
 * THE NEW ENDING, what a middle doesn't show: the live ending (both switches off) against the new one with both helper threads, and against the new one whose helpers answer late every third time (a whole picture later than they would).
 * The ENGINE's time in plain node, not the page's; what a helper takes is not counted (its thread has a processor of its own). A cycle of 10 minutes, DETAIL HIGH, the opening view (`--whole`: the whole one), 60 pictures a second.
 * Six rounds by turns, a hundred pictures at a time; every picture counts but those of the first thirty seconds after the page was opened. For each: the middle, the 95th in 100, how many over 35 ms, the worst.
 *   node Temp/ending/jolts.cjs [--size 384x216,480x258,600x323] [--at 44,46,47,47.8,49,50.2] [--n 456] [--which: which pictures]     (nothing else may run)
 *   node Temp/ending/jolts.cjs --true      each picture of a sky whose helpers are late against the same picture of one without any: how many cells differ, and whether one is ever empty or its light gone
 */
'use strict';
const { engine, random } = require('../THE-VIEW/load.cjs');
const opt = (name, or) => (process.argv.includes(`--${name}`) ? process.argv[process.argv.indexOf(`--${name}`) + 1] : or);
const [ROUNDS, LONG, SLOW, N] = [6, 100, 35, Number(opt('n', 456))];
const clock = (m) => `${Math.floor(m)}:${String(Math.round((m % 1) * 60)).padStart(2, '0')}`;
/** `kind`: live; helped: both helpers, each answer there for the next picture; late: every third one a picture after that; alone: the new ending without helpers. */
function sky(kind, [w, h], m) {
  const e = engine();
  // (By the real stopwatch: what a page makes ahead is held to its few ms by it, and the loader's own only counts how often it is asked.)
  const watch = e.lib('cyclical/sim.ts').CYCLICAL_CLOCK;
  watch.perf = () => performance.now();
  e.lib('starfieldplus/grand.ts').CARE.now = watch.perf;
  e.lib('cyclical/aim-path.ts').AIM_CLOCK.now = watch.perf;
  const law = e.lib('cyclical/drawing-in.ts');
  [law.DRAWN.from, law.MASS.on] = [0, kind !== 'live'];
  e.lib('cyclical/one-hole.ts').ONE_HOLE.on = kind !== 'live';
  const line = [];
  // (How many pictures had their dust and their rings from a helper.)
  const taken = { dust: 0, rings: 0 };
  for (const [file, name, what] of [['mass-dust-helper', 'dustReady', 'dust'], ['mass-rings-helper', 'ringsReady', 'rings']]) {
    const lib = e.lib(`cyclical/${file}.ts`);
    const real = lib[name];
    lib[name] = (...given) => { const got = real(...given); if (got) taken[what] += 1; return got; };
  }
  let picture = 0;
  const thread = (hand) => () => {
    let asked = 0;
    const it = { onmessage: null, onerror: null, terminate() { line.length = 0; }, postMessage(said) { asked += 1; const due = picture + (kind === 'late' && asked % 3 === 0 ? 1 : 0); const mine = structuredClone(said); line.push({ due, go: () => it.onmessage?.({ data: hand(mine) }) }); } };
    return it;
  };
  // (All of this engine's own first: the loader's `lib` is that of the engine made last.)
  const [dust, rings] = [['mass-dust-helper', 'dustThread'], ['mass-rings-helper', 'ringsThread']].map(([file, name]) => e.lib(`cyclical/${file}.ts`)[name]);
  const ground = e.lib('theme.ts').themeGround('signal', true);
  dust.on = rings.on = kind === 'helped' || kind === 'late';
  if (dust.on) {
    dust.start = thread(engine().lib('cyclical/mass-dust-hand.ts').dustHand());
    rings.start = thread(engine().lib('cyclical/mass-rings-hand.ts').ringsHand());
  }
  const env = { w, h, pointer: null, solids: [], random: random(7), ground };
  const values = e.values({ minutes: 10 });
  const px = new Uint32Array(w * h);
  // (A page that has been open for thirty seconds.)
  e.clock.now = e.moment(N, m / 60, 10) - 30_000;
  const state = e.V.surveyEngine.init(env, values);
  if (process.argv.includes('--whole')) e.V.surveyEngine.action(state, 'survey', values, { ...env, still: true });
  const go = () => {
    // (What a helper answers comes between two pictures.)
    for (const job of line.splice(0)) if (job.due <= picture) job.go(); else line.push(job);
    picture += 1;
    e.clock.now += 1000 / 60;
    const t = performance.now();
    e.V.surveyEngine.step(state, values, env);
    px.fill(0);
    e.V.surveyEngine.render(state, values, px, e.palette, env);
    return performance.now() - t;
  };
  for (let k = 0; k < 1800; k += 1) go();
  Object.assign(taken, { dust: 0, rings: 0 });
  return { px, go, took: [], taken };
}
const sizes = opt('size', '384x216,480x258,600x323').split(',').map((v) => v.split('x').map(Number));
const at = (list, p) => [...list].sort((a, b) => a - b)[Math.floor(list.length * p)].toFixed(1);
if (process.argv.includes('--true')) {
  let bad = 0;
  for (const m of opt('at', '44,46,47,47.8,49,50.2').split(',').map(Number)) {
    const [truth, ...those] = ['alone', 'helped', 'late'].map((kind) => sky(kind, [600, 323], m));
    const [lum, said] = [(p) => 0.3 * (p & 255) + 0.59 * ((p >>> 8) & 255) + 0.11 * ((p >>> 16) & 255), those.map(() => ({ cells: 0, light: 0 }))];
    // (By what the cells of the true picture change from one to the next: one that is a picture behind differs by that.)
    let [moves, was] = [Infinity, truth.px.slice()];
    for (let k = 0; k < 60; k += 1) {
      for (const one of [truth, ...those]) one.go();
      let changed = 0;
      for (let i = 0; i < was.length; i += 1) if (was[i] !== truth.px[i]) changed += 1;
      moves = Math.min(moves, (100 * changed) / was.length);
      was = truth.px.slice();
      those.forEach(({ px }, n) => {
        let [off, a, b] = [0, 0, 0];
        for (let i = 0; i < px.length; i += 1) { a += lum(truth.px[i]); b += lum(px[i]); if (px[i] !== truth.px[i]) off += 1; }
        said[n].cells = Math.max(said[n].cells, (100 * off) / px.length);
        said[n].light = Math.max(said[n].light, 100 * Math.abs(b / a - 1));
      });
    }
    if (!(said[0].cells < 1 && said[1].cells <= moves && said[1].light <= 2)) bad += 1;
    console.log(`${clock(m)}: ${those.map(({ taken }, n) => `${n ? 'late' : 'in time'}: dust ${taken.dust}, rings ${taken.rings} of 60`).join('; ')}; at the most ${said.map((v, n) => `${n ? 'late' : 'in time'} ${v.cells.toFixed(2)} cells in 100 and ${v.light.toFixed(2)} in 100 of the light`).join(', ')} are other than without a helper; from one picture to the next at the least ${moves.toFixed(2)} change`);
  }
  process.exit(bad ? 1 : 0);
}
console.log("| Window | Moment | Today's: middle / 95th | over 35 ms | worst | New, both helpers | over 35 ms | worst | New, late every third time | over 35 ms | worst |\n|---|---|---|---|---|---|---|---|---|---|---|");
for (const size of sizes) for (const m of opt('at', '44,46,47,47.8,49,50.2').split(',').map(Number)) {
  const sides = ['live', 'helped', 'late'].map((kind) => sky(kind, size, m));
  for (let round = 0; round < ROUNDS; round += 1) for (const side of round % 2 ? [...sides].reverse() : sides) for (let k = 0; k < LONG; k += 1) side.took.push(side.go());
  console.log(`| ${size.join(' x ')} | ${clock(m)} | ${sides.map(({ took }) => `${at(took, 0.5)} / ${at(took, 0.95)} | ${took.filter((ms) => ms > SLOW).length} | ${Math.max(...took).toFixed(0)}`).join(' | ')} |`);
  if (process.argv.includes('--which')) console.log(`   of ${ROUNDS * LONG}: ${sides.slice(1).map(({ taken }, n) => `${n ? 'late' : 'in time'} dust ${taken.dust}, rings ${taken.rings}`).join('; ')}`);
  if (process.argv.includes('--which')) sides.forEach(({ took }, n) => console.log(`   ${['today', 'new', 'late'][n]}: ${took.map((ms, k) => [ms, k]).filter(([ms]) => ms > SLOW).map(([ms, k]) => `${k}: ${ms.toFixed(0)}`).join(', ')}`));
}
