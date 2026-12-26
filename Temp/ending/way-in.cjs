/*
 * THE WAY INTO THE NEW ENDING (docs/lanes/one-hole/FEEDBACK.md, 26 December, 10a to 10c): what a picture costs from 35:00 on, by a page that has been open for thirty seconds, live against new, each in a process of its own, as a page comes to it by itself. The ENGINE's time in plain node; what a helper
 * takes is not counted, and each answer is there for the next picture. A cycle of 10 minutes, DETAIL HIGH, 600 x 323, the resting view, 60 pictures a second.
 *   node Temp/ending/way-in.cjs [--rounds 3] [--root <another checkout>] [--to 38]      the 60 pictures round 36:00, those to 36:42, and those after 36:50; middle, 95th in 100, how many over 35 ms, the worst
 */
'use strict';
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const opt = (name, or) => (process.argv.includes(`--${name}`) ? process.argv[process.argv.indexOf(`--${name}`) + 1] : or);
const ROOT = opt('root', path.join(__dirname, '../..'));
const TO = Number(opt('to', 37.6));
const PARTS = [['35:00 to 35:57', 35, 35.95], ['round 36:00', 35.95, 36.05], ['to 36:42', 36.05, 36.7], ...(TO > 37.6 ? Array.from({ length: Math.ceil(TO - 37) }, (_, k) => [`${37 + k}:00`, 37 + k, 38 + k]) : [['36:50 on', 36.84, TO]])];
if (!process.argv.includes('--kind')) {
  const all = {};
  for (let round = 0; round < Number(opt('rounds', 3)); round += 1) for (const kind of round % 2 ? ['new', 'live'] : ['live', 'new']) {
    const said = JSON.parse(execFileSync(process.execPath, [__filename, ...process.argv.slice(2), '--kind', kind], { encoding: 'utf8', maxBuffer: 1 << 28 }));
    for (const [m, ms] of said) ((all[kind] ??= []).push([m, ms]));
  }
  console.log("| From | Today's: middle / 95th | over 35 ms | worst | New, both helpers | over 35 ms | worst |\n|---|---|---|---|---|---|---|");
  for (const [name, from, to] of PARTS) {
    const said = ['live', 'new'].map((kind) => {
      const list = all[kind].filter(([m]) => m >= from && m < to).map(([, ms]) => ms).sort((a, b) => a - b);
      if (list.length === 0) return '- | - | -';
      return `${list[list.length >> 1].toFixed(1)} / ${list[Math.floor(list.length * 0.95)].toFixed(1)} | ${list.filter((ms) => ms > 35).length} of ${list.length} | ${list[list.length - 1].toFixed(0)}`;
    });
    console.log(`| ${name} | ${said.join(' | ')} |`);
  }
  return;
}
const fresh = opt('kind') === 'new';
const { engine, random } = require(path.join(ROOT, 'Temp/THE-VIEW/load.cjs'));
const e = engine();
// (By the real stopwatch: what a page makes ahead is held to its few ms by it, and the loader's own only counts how often it is asked.)
const watch = e.lib('cyclical/sim.ts').CYCLICAL_CLOCK;
watch.perf = () => performance.now();
e.lib('starfieldplus/grand.ts').CARE.now = watch.perf;
e.lib('cyclical/aim-path.ts').AIM_CLOCK.now = watch.perf;
const law = e.lib('cyclical/drawing-in.ts');
[law.DRAWN.from, law.MASS.on] = [0, fresh];
e.lib('cyclical/one-hole.ts').ONE_HOLE.on = fresh;
const line = [];
const [dust, rings] = [['mass-dust-helper', 'dustThread'], ['mass-rings-helper', 'ringsThread']].map(([file, name]) => e.lib(`cyclical/${file}.ts`)[name]);
const env = { w: 600, h: 323, pointer: null, solids: [], random: random(7), ground: e.lib('theme.ts').themeGround('signal', true) };
const values = e.values({ minutes: 10 });
const { V, clock, palette } = e;
const at = (m) => e.moment(456, m / 60, 10);
const thread = (hand) => () => { const it = { onmessage: null, onerror: null, terminate() {}, postMessage(said) { const mine = structuredClone(said); line.push(() => it.onmessage?.({ data: hand(mine) })); } }; return it; };
if (fresh) {
  dust.start = thread(engine().lib('cyclical/mass-dust-hand.ts').dustHand());
  rings.start = thread(engine().lib('cyclical/mass-rings-hand.ts').ringsHand());
}
const px = new Uint32Array(600 * 323);
clock.now = at(Number(opt('from', 32)));
const state = V.surveyEngine.init(env, values);
const took = [];
for (let k = 0; clock.now < at(TO); k += 1) {
  for (const job of line.splice(0)) job();
  clock.now += 1000 / 60;
  const from = performance.now();
  V.surveyEngine.step(state, values, env);
  px.fill(0);
  V.surveyEngine.render(state, values, px, palette, env);
  took.push([(clock.now - at(0)) / 10000, performance.now() - from]);
}
console.log(JSON.stringify(took));
