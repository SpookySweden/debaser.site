/*
 * WHY THE HAZE ENDS IN A STRAIGHT LINE: one moment as the page shows it, and the same with every grain of dust that is gone into a hole painted where it would stand (each hole its own ink; those that are left in white).
 *   node Temp/ending/cut-december.cjs <out> --n 4117 --at 49 [--w 400 --h 225]
 */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { engine, png, random } = require('../THE-VIEW/load.cjs');
const opt = (name, or) => (process.argv.includes(`--${name}`) ? process.argv[process.argv.indexOf(`--${name}`) + 1] : or);
const out = process.argv[2];
const [W, H, N, m] = [Number(opt('w', 400)), Number(opt('h', 225)), Number(opt('n', 4117)), Number(opt('at', 49))];
const e = engine(null, { watch: 'real' });
const law = e.lib('cyclical/drawing-in.ts');
law.MASS.on = true;
e.lib('cyclical/one-hole.ts').ONE_HOLE.on = true;
const holes = e.lib('cyclical/mass-holes.ts');
let now = null;
const own = holes.nowOf;
holes.nowOf = (...a) => (now = own(...a));
const ground = e.lib('theme.ts').themeGround('signal', true);
const env = { w: W, h: H, pointer: null, solids: [], random: random(7), ground };
const values = e.values({ minutes: 10 });
fs.mkdirSync(out, { recursive: true });
e.clock.now = e.moment(N, m / 60, 10) - 30 * (1000 / 60);
const state = e.V.surveyEngine.init(env, values);
const px = new Uint32Array(W * H);
for (let k = 0; k < 30; k += 1) {
  e.clock.now += 1000 / 60;
  e.V.surveyEngine.step(state, values, env);
  px.fill(0);
  e.V.surveyEngine.render(state, values, px, e.palette, env);
}
png(path.join(out, `cut-${N}-${m}-page.png`), px, W, H, 4, ground);
const { cycle } = state.cosmos;
const rails = state.cosmos.rails.raw ?? state.cosmos.rails;
const { MASS, fallen, massFar } = law;
const { slide } = holes;
const HIGH = e.lib('cyclical/rails.ts').H;
const inks = [0xff5050ff, 0xff50ff50, 0xffff7050, 0xff50ffff, 0xffff50ff, 0xffffff50, 0xff3090ff, 0xffb060ff, 0xff60b060, 0xffb0b060];
const [left, gone] = [new Uint32Array(W * H), new Uint32Array(W * H)];
const count = { left: 0, hole: 0, edge: 0 };
for (let i = 0; i < cycle.goo.n; i += 1) {
  for (let row = -2; row <= 2; row += 1) {
    const Y = rails.gooY[i] - HIGH / 2 + row * HIGH;
    let X = massFar(now.side, rails.gooX[i]) + slide(Y);
    X -= Math.floor(X - 3.6);
    for (; X <= MASS.end; X += 1) {
      if (X <= now.shell) continue;
      const r = fallen(X, now.t);
      const x = Math.floor(r * now.s + now.at);
      const y = Math.floor(((Y * r) / X) * now.s + now.down);
      if (!(x >= 0 && x < W && y >= 0 && y < H)) continue;
      const at = y * W + (now.side === 1 ? x : W - 1 - x);
      if (cycle.gooOwn !== undefined ? cycle.gooOwn[i] <= rails.f : rails.gooIn[i] === 1 && cycle.gooBy[i] === law.BY_HOLE) { count.hole += 1; gone[at] = inks[(cycle.goo.owner?.[i] ?? cycle.gooOwner?.[i] ?? 0) % inks.length]; }
      else { count.left += 1; left[at] = 0xffffffff; }
    }
  }
}
png(path.join(out, `cut-${N}-${m}-who.png`), gone.map((v, i) => left[i] || v), W, H, 4, ground);
console.log(JSON.stringify(count), 'keys of goo:', Object.keys(cycle.goo).join(' '), '| of cycle:', Object.keys(cycle).filter((k) => /goo|own/i.test(k)).join(' '));
