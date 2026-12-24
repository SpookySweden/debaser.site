/*
 * The block's film, about 30 seconds as a reader sees it (CYCLE 10, DETAIL HIGH, 2400 by 1292): the map, turning, another cut at rest, on to a
 * second, into a galaxy on it that is not on the map, back out, home. Its stills alone; as a film: `film-encode.cjs`.
 *   node Temp/BLOCK/film-b3.cjs [--sheet Temp/shots/block-b3.png] [--n 2779] [--f 0.42]
 */
'use strict';
const { block, png, sky } = require('./run.cjs');
const { put, CW, CH, BLACK } = require('./draw.cjs');
const opt = (name, fallback) => (process.argv.includes(`--${name}`) ? process.argv[process.argv.indexOf(`--${name}`) + 1] : fallback);
const FOOT = 23;
const FPS = 30;
const e = block();
const { B, BLOCK, S, V, blockLines } = e;
const G = e.lib('cyclical/galaxies.ts');
const GROUND = e.lib('theme.ts').themeGround('signal', true);
const run = sky(e, { n: Number(opt('n', 2779)), f: Number(opt('f', 0.42)), minutes: 10, w: CW, h: CH, ground: GROUND, solids: [{ x0: 0, y0: CH - FOOT, x1: CW, y1: CH }] });
const { state, env } = run;
run.step(2);
run.act(BLOCK.on);
run.step(140);
const b = B.blockOf(state);
let last = run.says();

const by = 2;
const [w, h] = [CW * by, CH * by];
const frame = new Uint32Array(w * h);
const stills = [];
let [frames, held] = [0, null];
async function show(seconds, each = () => undefined) {
  for (let k = 0; k < Math.round(seconds * FPS); k += 1) {
    if (each(k) === false) return;
    run.step(2);
    last = run.says() ?? last;
    const picture = run.draw();
    for (let i = 0; i < picture.length; i += 1) if (picture[i] === 0) picture[i] = GROUND;
    put(frame, w, picture, 0, 0, by, blockLines(last), held);
    if (frames % 45 === 0) stills.push([frames / FPS, picture]);
    frames += 1;
    if (film !== null) await film.add(frame);
  }
}
const say = (what) => console.log(`${(frames / FPS).toFixed(1)} s  ${what}: angle ${b.angle.toFixed(1)}, cut ${b.cut !== null}, rung ${state.rung}, whole ${V.surveying(state)}`);

/** Drawn from end to end; `made`: what takes the pictures one by one (none: the stills alone, on any machine). */
let film = null;
async function draw(made = null) {
  film = made;
  await show(2.2);
  say('the map');
  run.act(BLOCK.turn);
  held = 't';
  await show(3.2);
  run.act(BLOCK.turnStop);
  held = null;
  await show(3.6);
  say('a first cut');
  run.act(BLOCK.turn);
  held = 't';
  await show(2.4);
  run.act(BLOCK.turnStop);
  held = null;
  await show(3.2);
  say('a second cut');
  // Into a galaxy near the middle that is not on the map: rolled in, a notch every sixth of a second.
  const { cycle, rails } = state.cosmos;
  let [i, least] = [-1, Infinity];
  for (let k = 0; k < cycle.matter.n; k += 1) {
    if (rails.matterIn[k] === 1 || b.cut.map.cells[k] < 0 || !(cycle.ignite[k] < 0.4) || !(cycle.swallow[k] > 0.62)) continue;
    const kind = e.lib('cyclical/places.ts').placesOf(cycle).kind[e.R.patchAt(cycle.matter.qx[k], cycle.matter.qy[k])];
    const d = Math.hypot(rails.matterX[k] - 0.5, rails.matterY[k] - 0.24) + (kind === 1 ? 0 : 0.2);
    if (d < least) [i, least] = [k, d];
  }
  const seed = G.galaxySeed(state.cosmos.u, state.cosmos.n, cycle.matter, i);
  const box = V.fitBox(CW, CH, env.solids);
  const at = S.dotAt(state.cosmos, i, { ...env, w: box.bw, h: box.bh, solids: [] });
  env.pointer = { x: at.x + box.x0, y: at.y + box.y0, down: false };
  await show(0.5);
  await show(9, (k) => {
    if (state.rung === 'galaxy') return false;
    if (state.rung === 'cosmos' && k % 5 === 0) {
      if (!V.surveying(state) && !V.charted(state)) {
        const q = S.dotAt(state.cosmos, i, env);
        env.pointer = { x: q.x, y: q.y, down: false };
      }
      run.act('wheel-in');
    }
    return true;
  });
  say('in');
  env.pointer = { x: CW / 2, y: CH / 2, down: false };
  await show(3.2, (k) => {
    if (k % 8 === 0 && k < 70) run.act('wheel-in');
    return true;
  });
  say(state.seed === seed ? 'inside the galaxy pointed at' : `INSIDE ANOTHER: ${state.seed} for ${seed}`);
  env.pointer = null;
  run.act('survey');
  await show(2.6);
  say('the whole again');
  run.act(BLOCK.map);
  held = 'b';
  await show(0.5);
  held = null;
  await show(6, () => !(b.angle === 0 && b.off <= 0 && b.cut === null));
  await show(1.4);
  say('home');
  const told = film === null ? 'not asked for' : await film.end();
  const sheet = opt('sheet', 'Temp/shots/block-b3.png');
  const [cols, small] = [4, 1];
  const rows = Math.ceil(stills.length / cols);
  const all = new Uint32Array(CW * small * cols * CH * small * rows).fill(BLACK);
  stills.forEach(([, picture], n) => {
    for (let y = 0; y < CH; y += 1) all.set(picture.subarray(y * CW, (y + 1) * CW), (Math.floor(n / cols) * CH + y) * CW * cols + (n % cols) * CW);
  });
  png(sheet, all, CW * cols, CH * rows);
  stills.forEach(([t, picture]) => png(`Temp/shots/film/${String(t.toFixed(1)).padStart(5, '0')}.png`, picture, CW, CH, 2));
  console.log(`${(frames / FPS).toFixed(1)} seconds, ${stills.length} stills on ${sheet}; film ${told}`);
  if (state.seed !== seed || b.angle !== 0) process.exitCode = 1;
}
module.exports = { draw, w, h, FPS, opt };
if (require.main === module) draw();
