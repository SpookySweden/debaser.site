/*
 * The films, picture by exact picture: OMEGA's own engine without a browser (`bench.cjs`), 480 by 270 cells (DOT SIZE 4 at 1920 by 1080), CYCLE 10, SIGNAL's page, DETAIL HIGH.
 *   node Temp/OPENING-INSIDE/film.cjs --part a|map|map-before|map-new|b|c|sheet|out --out <folder> [--no-soup]       needs ffmpeg
 * a: 9:40 to 0:35 of the next, inside, and beside it the same minutes on the map. b: 0:45 to 1:00. c: its first light. (In the clouds of a lit galaxy the page's own helper thread draws more than this can.)
 */
'use strict';
const { spawn, execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const { bench, png } = require('./bench.cjs');
const arg = (name, or) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : or);
const out = arg('--out', path.join(__dirname, 'out'));
const part = arg('--part', 'a');
const soup = !process.argv.includes('--no-soup');
const [w, h, FPS] = [480, 270, 30];
fs.mkdirSync(out, { recursive: true });
const b = bench({ w, h, soup, on: !part.startsWith('map'), coast: part !== 'map-before' });
const N = b.N;
const reel = (name, wide, tall, scale) => {
  const file = path.join(out, `${name}.mp4`);
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${wide}x${tall}`, '-r', String(FPS), '-i', '-', '-vf', `${scale},format=yuv420p`, '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '24', '-maxrate', '4M', '-bufsize', '8M', '-movflags', '+faststart', file], { stdio: ['pipe', 'inherit', 'inherit'] });
  return { put: async (cells) => { if (!ff.stdin.write(Buffer.from(cells.buffer.slice(0)))) await new Promise((done) => ff.stdin.once('drain', done)); }, end: () => new Promise((done) => { ff.on('exit', () => { console.log(name, (fs.statSync(file).size / 1e6).toFixed(1), 'MB'); done(); }); ff.stdin.end(); }) };
};
/** From share `from` to `to` (over 1: the next cycle), a picture each thirtieth of a second, two steps between. */
const run = async (state, from, to, each) => {
  const [a, z] = [b.moment(N, from), b.moment(N, to)];
  b.go(state, N, from, 200);
  const all = Math.round(((z - a) / 1000) * FPS);
  for (let k = 0; k < all; k += 1) {
    b.step(state, 2, 1000 / 60);
    const px = b.draw(state);
    for (let i = 0; i < px.length; i += 1) if (px[i] === 0) px[i] = b.ground;
    await each(px, k);
  }
};
const big = `scale=1920:1080:flags=neighbor`;
(async () => {
  if (part === 'a' || part === 'map') {
    const state = b.stay(N, 0.94);
    if (part === 'map') b.E.action(state, 'left', b.values, b.env); // a hand on the map: a map viewer
    if (part === 'map') b.E.action(state, 'right', b.values, b.env);
    const film = reel(part === 'a' ? 'a-inside' : 'a-map', w, h, big);
    await run(state, 0.9667, 1.0584, (px) => film.put(px));
    await film.end();
  } else if (part === 'map-before' || part === 'map-new') {
    // MOMENTUM: the map, 0:00 to 3:30, as it was and as it is.
    const state = b.stay(N, 0.94);
    b.go(state, N, 0.9999, 100);
    b.D.pourOf(state.cosmos.next.cycle, Infinity);
    const film = reel(part, w, h, big);
    await run(state, 1.00001, 1.0584, (px) => film.put(px));
    await film.end();
  } else if (part === 'b' || part === 'c') {
    const state = b.stay();
    b.go(state, N + 1, 0.0001);
    if (soup) b.makeSoup(state);
    const lights = state.phase.life.fate[0];
    const film = reel(part === 'b' ? 'b-clearing' : 'c-lights', w, h, big);
    if (part === 'b') await run(state, 1.075, 1.1, (px) => film.put(px));
    else await run(state, 1 + lights - 0.05, 1 + lights + 0.025, (px) => film.put(px));
    await film.end();
  } else {
    const dir = fs.mkdtempSync(path.join(out, 'shots-'));
    const items = [];
    const shot = (state, label, f) => { if (f !== undefined) b.go(state, N, f, 100); const px = b.draw(state); const file = path.join(dir, `${items.length}.png`); png(file, px, w, h, 2, b.ground); items.push(`${label}=${file}`); };
    const state = b.stay(N, 0.94);
    if (part === 'sheet') {
      shot(state, '59:30 the crunch', 0.9917);
      shot(state, '59:59 its last point', 0.9998);
      b.D.pourOf(state.cosmos.next.cycle, Infinity);
      for (const [label, f] of [['0:01 the turn', 1.0003], ['0:04 the rush', 1.0011], ['0:07 the rush', 1.002], ['0:11 it slows', 1.00305], ['0:36 in the colour', 1.01], ['1:48 they pour', 1.03], ['2:59 before the soup', 1.0498]]) shot(state, label, f);
      if (soup) b.makeSoup(state);
      const lights = state.phase.life.fate[0];
      const s = Math.floor((lights + 0.004) * 3600);
      for (const [label, f] of [['3:34 the soup', 1.05945], ['10:00 dark, waiting', 1.1667], [`${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')} it lights`, 1 + lights + 0.004]]) { b.go(state, N, f, 200); b.step(state, 61); shot(state, label); }
    } else {
      b.D.pourOf(state.cosmos.next.cycle, Infinity);
      shot(state, 'inside, in the rush', 1.002);
      for (const [label, rolls, n] of [['one roll, 1/3 s', 1, 8], ['1/2 s', 0, 10], ['1 s', 0, 30], ['2 s', 0, 60], ['4 s', 0, 120]]) {
        for (let k = 0; k < rolls; k += 1) { b.E.action(state, 'wheel-out', b.values, b.env); b.step(state, 12); }
        b.step(state, n); shot(state, `${label}, ${state.rung === 'cosmos' ? 'the map' : 'inside'}`);
      }
    }
    execFileSync('python3', [path.join(__dirname, 'sheet.py'), path.join(out, part === 'sheet' ? 'sheet-twelve-moments.png' : 'sheet-wheel-out.png'), '3', '960', ...items]);
    fs.rmSync(dir, { recursive: true });
  }
})();
