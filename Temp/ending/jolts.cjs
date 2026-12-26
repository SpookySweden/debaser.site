/*
 * THE NEW ENDING, what a middle doesn't show: the live ending (both switches off) against the new one with both helper threads, and against the new one whose helpers answer late every third time (a whole picture later than they would).
 * The ENGINE's time in plain node, not the page's; what a helper takes is not counted (its thread has a processor of its own). A cycle of 10 minutes, DETAIL HIGH, the whole view, 60 pictures a second.
 * Six rounds by turns, a hundred pictures at a time; every picture counts but those before the first is drawn and those until the helpers have made their cycle (their own first answers). For each: the middle, the 95th in 100, how many over 35 ms, the worst.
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
  const law = e.lib('cyclical/drawing-in.ts');
  [law.DRAWN.from, law.MASS.on] = [0, kind !== 'live'];
  e.lib('cyclical/one-hole.ts').ONE_HOLE.on = kind !== 'live';
  const line = [];
  let picture = 0;
  const thread = (hand) => () => {
    let asked = 0;
    const it = { onmessage: null, onerror: null, terminate() { line.length = 0; }, postMessage(said) { asked += 1; const due = picture + (kind === 'late' && asked % 3 === 0 ? 1 : 0); const mine = structuredClone(said); line.push({ due, go: () => it.onmessage?.({ data: hand(mine) }) }); } };
    return it;
  };
  if (kind === 'helped' || kind === 'late') {
    e.lib('cyclical/mass-dust-helper.ts').dustThread.start = thread(engine().lib('cyclical/mass-dust-hand.ts').dustHand());
    e.lib('cyclical/mass-rings-helper.ts').ringsThread.start = thread(engine().lib('cyclical/mass-rings-hand.ts').ringsHand());
  } else for (const [file, name] of [['mass-dust-helper', 'dustThread'], ['mass-rings-helper', 'ringsThread']]) e.lib(`cyclical/${file}.ts`)[name].on = false;
  const env = { w, h, pointer: null, solids: [], random: random(7), ground: e.lib('theme.ts').themeGround('signal', true) };
  const values = e.values({ minutes: 10 });
  const px = new Uint32Array(w * h);
  e.clock.now = e.moment(N, m / 60, 10);
  const state = e.V.surveyEngine.init(env, values);
  e.V.surveyEngine.action(state, 'survey', values, { ...env, still: true });
  const go = () => {
    // (What a helper answers comes between two pictures.)
    for (const job of line.splice(0)) if (job.due < picture) job.go(); else line.push(job);
    picture += 1;
    e.clock.now += 1000 / 60;
    const t = performance.now();
    e.V.surveyEngine.step(state, values, env);
    px.fill(0);
    e.V.surveyEngine.render(state, values, px, e.palette, env);
    return performance.now() - t;
  };
  for (let k = 0; k < (kind === 'live' ? 1 : 12); k += 1) go();
  return { px, go, took: [], ground: env.ground };
}
const sizes = opt('size', '384x216,480x258,600x323').split(',').map((v) => v.split('x').map(Number));
const at = (list, p) => [...list].sort((a, b) => a - b)[Math.floor(list.length * p)].toFixed(1);
if (process.argv.includes('--true')) {
  let bad = 0;
  for (const m of opt('at', '44,46,47,47.8,49,50.2').split(',').map(Number)) {
    const [truth, ...those] = ['alone', 'helped', 'late'].map((kind) => sky(kind, [600, 323], m));
    const [lum, said] = [(p) => 0.3 * (p & 255) + 0.59 * ((p >>> 8) & 255) + 0.11 * ((p >>> 16) & 255), those.map(() => ({ cells: 0, light: 0 }))];
    for (let k = 0; k < 60; k += 1) {
      for (const one of [truth, ...those]) one.go();
      those.forEach(({ px }, n) => {
        let [off, a, b] = [0, 0, 0];
        for (let i = 0; i < px.length; i += 1) { a += lum(truth.px[i]); b += lum(px[i]); if (px[i] !== truth.px[i]) off += 1; }
        said[n].cells = Math.max(said[n].cells, (100 * off) / px.length);
        said[n].light = Math.max(said[n].light, 100 * Math.abs(b / a - 1));
      });
    }
    if (!(said[1].cells <= said[0].cells + 1 && said[1].light <= 2)) bad += 1;
    console.log(`${clock(m)}: at the most ${said.map((v, n) => `${n ? 'late' : 'in time'} ${v.cells.toFixed(2)} cells in 100 and ${v.light.toFixed(2)} in 100 of the light`).join(', ')} are other than without a helper`);
  }
  process.exit(bad ? 1 : 0);
}
console.log("| Window | Moment | Today's: middle / 95th | over 35 ms | worst | New, both helpers | over 35 ms | worst | New, late every third time | over 35 ms | worst |\n|---|---|---|---|---|---|---|---|---|---|---|");
for (const size of sizes) for (const m of opt('at', '44,46,47,47.8,49,50.2').split(',').map(Number)) {
  const sides = ['live', 'helped', 'late'].map((kind) => sky(kind, size, m));
  for (let round = 0; round < ROUNDS; round += 1) for (const side of round % 2 ? [...sides].reverse() : sides) for (let k = 0; k < LONG; k += 1) side.took.push(side.go());
  console.log(`| ${size.join(' x ')} | ${clock(m)} | ${sides.map(({ took }) => `${at(took, 0.5)} / ${at(took, 0.95)} | ${took.filter((ms) => ms > SLOW).length} | ${Math.max(...took).toFixed(0)}`).join(' | ')} |`);
  if (process.argv.includes('--which')) sides.forEach(({ took }, n) => console.log(`   ${['today', 'new', 'late'][n]}: ${took.map((ms, k) => [ms, k]).filter(([ms]) => ms > SLOW).map(([ms, k]) => `${k}: ${ms.toFixed(0)}`).join(', ')}`));
}
