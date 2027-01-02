/*
 * THE ONE CENTRE (`?ending=1`): moments of the map by the site's own engine (no browser), as PNGs, every cell `--by` dots.
 *   node Temp/ending/centre.cjs out-folder map [--edge 0.33]: one map across, as it is at the turn, level with the centre, the dark's edge so far from the left (how the strips of 24 December look at it)
 *   node Temp/ending/centre.cjs out-folder rest|whole|<zoom> [--n 4100] [--at 36.5,40,44] [--off] [--holes] [--x 0.5 --y 0.25] [--w 600 --h 323] [--by 2] [--minutes 10] [--frames 3]
 * Says what a picture took on this machine: by that and --off beside it one sees only whether something is dear.
 */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { engine, png, random } = require('../THE-VIEW/load.cjs');
const opt = (name, or) => (process.argv.includes(`--${name}`) ? process.argv[process.argv.indexOf(`--${name}`) + 1] : or);
const [CW, CH, N, MIN] = [Number(opt('w', 600)), Number(opt('h', 323)), Number(opt('n', 4100)), Number(opt('minutes', 10))];
const e = engine(null, { watch: 'real' });
const { V, clock, palette } = e;
e.lib('cyclical/ending-switch.ts').ONE_CENTRE.on = !process.argv.includes('--off');
e.lib('cyclical/one-hole.ts').ONE_HOLE.on = process.argv.includes('--holes');
// (--december: the law of 24 December, `MASS`, its centre five map widths off the map; the one centre off.)
if (process.argv.includes('--december')) {
  e.lib('cyclical/ending-switch.ts').ONE_CENTRE.on = false;
  Object.assign(e.lib('cyclical/drawing-in.ts').MASS, { on: true });
  e.lib('cyclical/drawing-in.ts').DRAWN.from = 0;
}
const GROUND = e.lib('theme.ts').themeGround('signal', true);
const [out, view] = process.argv.slice(2);
fs.mkdirSync(out, { recursive: true });
const values = e.values({ minutes: MIN, detail: opt('detail', 'high') });
const env = { w: CW, h: CH, pointer: null, solids: [], random: random(7), ground: GROUND };
for (const m of opt('at', '36.5,40,42,44,46,47,48,49,50').split(',').map(Number)) {
  const frames = Number(opt('frames', 3));
  clock.now = e.moment(N, m / 60, MIN) - frames * (1000 / 60);
  const made = performance.now();
  const state = V.surveyEngine.init(env, values);
  const ready = performance.now() - made;
  if (view === 'whole') V.surveyEngine.action(state, 'survey', values, { ...env, still: true });
  else if (view === 'map') {
    const { root, cycle, rails } = state.cosmos, dark = e.lib('cyclical/drawing-in.ts').darkAt(cycle, rails.f), z = 1 / e.lib('cyclical/drawing-out.ts').mapSpread(cycle.n, rails.f);
    const x = dark === null ? 0.5 : (((dark.x + dark.reach + 0.5 - Number(opt('edge', 0.33))) % 1) + 1) % 1;
    root.cam = { x, y: dark?.y ?? 0.25, z, lift: 0 };
    root.camTo = { ...root.cam };
    root.roamed = true;
    console.log(`cycle ${N}, minute ${m}: one map across, the eye at ${x.toFixed(3)}, ${(dark?.y ?? 0.25).toFixed(3)} of the map; the dark reaches ${dark?.reach.toFixed(3)} and holds ${((dark?.inside ?? 0) * 100).toFixed(0)} in 100 of everything`);
  } else if (view !== 'rest') {
    const { root } = state.cosmos;
    root.cam = { x: Number(opt('x', 0.5)), y: Number(opt('y', 0.25)), z: Number(view), lift: 0 };
    root.camTo = { ...root.cam };
    root.roamed = true;
  }
  const px = new Uint32Array(CW * CH);
  const spent = [];
  for (let k = 0; k < frames; k += 1) {
    clock.now += 1000 / 60;
    const t = performance.now();
    V.surveyEngine.step(state, values, env);
    px.fill(0);
    V.surveyEngine.render(state, values, px, palette, env);
    spent.push(performance.now() - t);
  }
  const at = Math.round(m * 60);
  const file = path.join(out, `${view}-${N}${process.argv.includes('--off') ? '-off' : ''}${process.argv.includes('--december') ? '-december' : ''}-${Math.floor(at / 60)}-${String(at % 60).padStart(2, '0')}.png`);
  png(file, px, CW, CH, Number(opt('by', 2)), GROUND);
  spent.sort((a, b) => a - b);
  console.log(path.basename(file), `made in ${ready.toFixed(0)} ms, ${spent[spent.length >> 1].toFixed(1)} ms a picture (middle of ${frames})`);
}
