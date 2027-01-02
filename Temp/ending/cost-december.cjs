/*
 * WHAT THE ENDING (`MASS` with `ONE_HOLE`) COSTS A PICTURE, in plain node, by whichever state of the site this file lies in. What the page's helper threads work out is worked out between the pictures and not counted.
 *   node Temp/ending/cost-december.cjs <name> on|off|holes [--n 4100] [--at 42,46,47.5,48.5,50] [--w 600 --h 323] [--pictures 150]
 * Two numbers a moment: the middle picture and the one in twenty, in milliseconds. Hold together only what one machine said.
 */
'use strict';
const { engine, random } = require('../THE-VIEW/load.cjs');
const opt = (name, or) => (process.argv.includes(`--${name}`) ? process.argv[process.argv.indexOf(`--${name}`) + 1] : or);
const [name, which] = process.argv.slice(2);
const [W, H, N, pictures] = [Number(opt('w', 600)), Number(opt('h', 323)), Number(opt('n', 4100)), Number(opt('pictures', 150))];
const e = engine(null, { watch: 'real' });
const law = e.lib('cyclical/drawing-in.ts');
law.MASS.on = which === 'on';
e.lib('cyclical/one-hole.ts').ONE_HOLE.on = which !== 'off';
const line = [];
const thread = (hand) => () => {
  const it = { onmessage: null, onerror: null, terminate() {}, postMessage(said, give = []) { const mine = structuredClone(said, { transfer: give }); line.push(() => it.onmessage?.({ data: hand(mine) })); } };
  return it;
};
// (All that is this engine's is asked for BEFORE the helpers' own engines are made: `lib` gives what was loaded last. Asked for after, the rings' helper was nobody's, and the picture made its rings itself.)
const env = { w: W, h: H, pointer: null, solids: [], random: random(7), ground: e.lib('theme.ts').themeGround('signal', true) };
const HOLE = e.lib('cyclical/one-hole.ts');
const helpers = [['dust', 'mass-dust-helper', 'dustReady'], ['rings', 'mass-rings-helper', 'ringsReady']].map(([what, file, ready]) => [what, ready, e.lib(`cyclical/${file}.ts`)]);
helpers[0][2].dustThread.start = thread(engine(null, { watch: 'real' }).lib('cyclical/mass-dust-hand.ts').dustHand());
helpers[1][2].ringsThread.start = thread(engine(null, { watch: 'real' }).lib('cyclical/mass-rings-hand.ts').ringsHand());
// (How many pictures took what the helpers had made.)
const used = { dust: 0, rings: 0 };
for (const [what, ready, lib] of helpers) {
  const own = lib[ready];
  lib[ready] = (...a) => { const got = own(...a); if (got !== null) used[what] += 1; return got; };
}
const values = e.values({ minutes: 10 });
const px = new Uint32Array(W * H);
// (`--shake 0.5`: each picture's moment so many milliseconds early or late at most, and in whole ones, as `Date.now` has it on a page.)
const shake = Number(opt('shake', 0)), chance = random(3);
const { BEND_AHEAD } = HOLE;
const said = [];
for (const m of opt('at', '42,46,47.5,48.5,50').split(',').map(Number)) {
  e.clock.now = e.moment(N, m / 60, 10);
  const state = e.V.surveyEngine.init(env, values);
  const spent = [];
  Object.assign(used, { dust: 0, rings: 0 });
  let even = e.clock.now;
  if (BEND_AHEAD) BEND_AHEAD.taken = 0;
  for (let k = 0; k < pictures + 30; k += 1) {
    for (const job of line.splice(0)) job();
    even += 1000 / 60;
    e.clock.now = shake > 0 ? Math.round(even + (chance() * 2 - 1) * shake) : e.clock.now + 1000 / 60;
    const t = performance.now();
    e.V.surveyEngine.step(state, values, env);
    px.fill(0);
    e.V.surveyEngine.render(state, values, px, e.palette, env);
    if (k >= 30) spent.push(performance.now() - t);
  }
  spent.sort((a, b) => a - b);
  said.push(`${m} ${spent[spent.length >> 1].toFixed(1)}/${spent[Math.floor(spent.length * 0.95)].toFixed(1)}${which === 'on' ? ` (helped: dust ${used.dust}, rings ${used.rings}${BEND_AHEAD ? `, bend ${BEND_AHEAD.taken}` : ''} of ${pictures + 30})` : ''}`);
}
console.log(`COST ${name} ${which}: ${said.join(' · ')}`);
