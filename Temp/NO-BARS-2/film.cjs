/*
 * NO BARS 2: a film of WHOLE through OMEGA's own engine, 30 pictures a second: roll out, stand, drag, roll in.
 *   node Temp/NO-BARS-2/film.cjs out.mp4 [--root folder] [--size 1920x1080] [--theme signal] [--at 0.5] [--cell 4] [--by 2] [--way folder: only the way's pictures, as PNGs]
 */
'use strict';
const path = require('node:path');
const { spawn } = require('node:child_process');
const opt = (name, or) => (process.argv.includes(`--${name}`) ? process.argv[process.argv.indexOf(`--${name}`) + 1] : or);
const { engine, png, random } = require(path.join(path.resolve(opt('root', path.join(__dirname, '..', '..'))), 'Temp', 'THE-VIEW', 'load.cjs'));
const e = engine();
const { V, clock } = e;
const T = e.lib('theme.ts');
const CELL = Number(opt('cell', 4)), BY = Number(opt('by', 2));
const [w, h] = opt('size', '1920x1080').split('x').map((v) => Math.ceil(Number(v) / CELL));
const theme = opt('theme', 'signal');
const ground = T.themeGround(theme, true);
const values = e.values({ minutes: 60, pointer: 'ignore' });
const palette = T.themePalette(theme, 'cyclical', e.palette, true);
const env = { w, h, pointer: null, solids: [], random: random(7), ground };
clock.now = e.moment(Number(opt('n', 460)), Number(opt('at', 0.5)), 60);
const state = V.surveyEngine.init(env, values);
const px = new Uint32Array(w * h);
const act = (name) => V.surveyEngine.action(state, name, values, env);
const way = opt('way', '');
const film = way ? null : spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${w}x${h}`, '-r', '30', '-i', '-', '-vf', `scale=${w * BY}:${h * BY}:flags=neighbor,pad=ceil(iw/2)*2:ceil(ih/2)*2`, '-pix_fmt', 'yuv420p', '-crf', '16', process.argv[2]], { stdio: ['pipe', 'inherit', 'inherit'] });
let n = 0;
const picture = async () => {
  for (let k = 0; k < 2; k += 1) { clock.now += 1000 / 60; V.surveyEngine.step(state, values, env); }
  px.fill(0);
  V.surveyEngine.render(state, values, px, palette, env);
  for (let i = 0; i < px.length; i += 1) if (px[i] === 0) px[i] = ground;
  if (way) png(path.join(way, `${String(n).padStart(3, '0')}.png`), px, w, h, 1, ground);
  else if (!film.stdin.write(Buffer.from(px.buffer.slice(0)))) await new Promise((go) => film.stdin.once('drain', go));
  n += 1;
};
(async () => {
  // Out from the resting view, with the key's one move or, `--rolls`, roll by roll.
  for (let k = 0; k < (way ? 1 : 45); k += 1) await picture();
  if (process.argv.includes('--rolls')) for (let k = 0; k < 12 && !V.surveying(state); k += 1) { act('wheel-out'); for (let j = 0; j < 4; j += 1) await picture(); }
  else act('survey');
  for (let k = 0; k < (way ? 24 : 120); k += 1) await picture();
  if (!way) {
    // The hand takes the universe across and down, lets go, and it glides on.
    const from = [w * 0.62, h * 0.4], to = [w * 0.3, h * 0.66];
    env.pointer = { x: from[0], y: from[1], down: true };
    V.surveyEngine.press(state, ...from, values, env, false);
    for (let k = 0; k <= 130; k += 1) { const u = k / 130, s = u * u * (3 - 2 * u); env.pointer = { x: from[0] + (to[0] - from[0]) * s, y: from[1] + (to[1] - from[1]) * s, down: true }; await picture(); }
    env.pointer = { ...env.pointer, down: false };
    for (let k = 0; k < 50; k += 1) await picture();
    env.pointer = { x: w * 0.45, y: h * 0.5, down: false };
    for (let k = 0; k < 4; k += 1) { act('wheel-in'); for (let j = 0; j < 5; j += 1) await picture(); }
    while (n < 450) await picture();
    film.stdin.end();
    await new Promise((go) => film.on('close', go));
  }
  console.log(n, 'pictures');
})();
