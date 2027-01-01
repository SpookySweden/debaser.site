/*
 * ONE HOLE: moments of the map by the site's own engine (no browser), as PNGs, every cell `--by` dots.
 *   node Temp/one-hole/shot.cjs out-folder rest|whole|<zoom> [--n 456] [--at 44,46] [--live: today's ending] [--was: without this lane] [--off: neither] [--x 0.5 --y 0.25] [--w 588 --h 330] [--by 2] [--minutes 60] [--detail high] [--frames 3]
 */
'use strict';
const path = require('node:path');
const { engine, png, random } = require('../THE-VIEW/load.cjs');
const opt = (name, or) => (process.argv.includes(`--${name}`) ? process.argv[process.argv.indexOf(`--${name}`) + 1] : or);
const [CW, CH, N, MIN] = [Number(opt('w', 588)), Number(opt('h', 330)), Number(opt('n', 456)), Number(opt('minutes', 60))];
const e = engine();
const { V, clock, palette } = e;
const law = e.lib('cyclical/drawing-in.ts');
law.DRAWN.from = 0;
law.MASS.on = !process.argv.includes('--off') && !process.argv.includes('--live');
e.lib('cyclical/one-hole.ts').ONE_HOLE.on = !process.argv.includes('--off') && !process.argv.includes('--was');
const GROUND = e.lib('theme.ts').themeGround('signal', true);
const [out, view] = process.argv.slice(2);
const values = e.values({ minutes: MIN, detail: opt('detail', 'high') });
const env = { w: CW, h: CH, pointer: null, solids: [], random: random(7), ground: GROUND };
for (const m of opt('at', '44,46,47.46667,47.8').split(',').map(Number)) {
  const frames = Number(opt('frames', 3));
  clock.now = e.moment(N, m / 60, MIN) - frames * (1000 / 60);
  const state = V.surveyEngine.init(env, values);
  if (view === 'whole') {
    V.surveyEngine.action(state, 'survey', values, { ...env, still: true });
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
    V.surveyEngine.step(state, values, env);
    px.fill(0);
    const t = performance.now();
    V.surveyEngine.render(state, values, px, palette, env);
    spent.push(performance.now() - t);
  }
  const at = Math.round(m * 60);
  const file = path.join(out, `${view}-${N}${['off', 'was', 'live'].filter((v) => process.argv.includes(`--${v}`)).map((v) => `-${v}`).join('')}-${Math.floor(at / 60)}-${String(at % 60).padStart(2, '0')}.png`);
  png(file, px, CW, CH, Number(opt('by', 2)), GROUND);
  if (process.argv.includes('--count')) {
    const M = e.lib('cyclical/one-hole-map.ts');
    const all = M.bodiesOf(state.cosmos?.cycle ?? state.cycle, law.MASS.on ? e.lib('cyclical/mass-draw.ts').GREAT : null);
    console.log('bodies', all.bodies.filter((b) => m / 60 >= b.from && m / 60 < b.to).length, 'of', all.bodies.length, 'unions', all.unions.length, 'most in one', Math.max(...all.bodies.map((b) => b.holes.length)));
  }
  spent.sort((a, b) => a - b);
  console.log(file, `${spent[Math.floor(spent.length / 2)].toFixed(1)} ms a picture (middle of ${frames})`);
}
