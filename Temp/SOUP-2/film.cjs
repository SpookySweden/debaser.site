/*
 * SOUP 2's clip: OMEGA's own engine (soup.ts switched on) at Luke's setup (600 by 323 cells, CYCLE 10, DETAIL HIGH, SIGNAL's ground),
 * the map alone, at the real pace, large words over it.
 *   node Temp/SOUP-2/film.cjs --still out.png --at 3:00,3:30      moments of the default hour, two across, half size
 *   node Temp/SOUP-2/film.cjs --sheet out.png --at ... --say "a|b" one large picture under another, with its words
 *   node Temp/SOUP-2/film.cjs --mp4 out.mp4                       needs ffmpeg
 *   node Temp/SOUP-2/film.cjs --prove                             the frames before and after against the engine with the soup off
 */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');
const { engine, png, random } = require('./load.cjs');
const opt = (name) => (process.argv.includes(`--${name}`) ? process.argv[process.argv.indexOf(`--${name}`) + 1] : null);
const [CW, CH] = [600, 323];
const FPS = 30;
const N = Number(opt('cycle') ?? 40);

function start(on) {
  const e = engine();
  const { SOUP } = e.lib('cyclical/soup.ts');
  SOUP.on = on;
  e.lib('cyclical/map-marks.ts').MAP_MARKS.on = false;
  const ground = e.lib('theme.ts').themeGround('signal', true);
  const values = e.values();
  e.clock.now = e.moment(N, 0.03);
  const env = { w: CW, h: CH, pointer: null, solids: [], random: random(7), ground };
  const state = e.O.omegaEngine.init(env, values);
  e.D.pourOf(state.cosmos.cycle, 60_000);
  return { e, SOUP, frame: (f) => {
    const pixels = new Uint32Array(CW * CH);
    const was = e.clock.now;
    e.clock.now = e.moment(N, f);
    const dt = e.clock.now - was;
    e.O.omegaEngine.step(state, values, env, dt);
    e.O.omegaEngine.render(state, values, pixels, e.palette, env);
    for (let i = 0; i < pixels.length; i += 1) if (pixels[i] === 0) pixels[i] = ground;
    return pixels;
  } };
}
const minuteOf = (text) => { const [m, s] = text.split(':').map(Number); return (m + s / 60) / 60; };
/** The clip: 2:42 to 5:06 of the hour, at the pace of his ten-minute cycle (24 seconds). */
const [FROM, TO] = [0.045, 0.085];
const SECONDS = (TO - FROM) * 600;
const luma = (p) => 0.2126 * (p & 255) + 0.7152 * ((p >>> 8) & 255) + 0.0722 * ((p >>> 16) & 255);

if (opt('still') !== null) {
  const run = start(!process.argv.includes('--off'));
  const at = opt('at').split(',').map(minuteOf);
  const cols = Number(opt('cols') ?? 2);
  const sheet = new Uint32Array(CW * cols * CH * Math.ceil(at.length / cols));
  at.forEach((f, n) => {
    const p = run.frame(f);
    let sum = 0;
    for (const c of p) sum += luma(c);
    console.log(opt('at').split(',')[n], 'mean light', (sum / p.length / 255).toFixed(3));
    for (let y = 0; y < CH; y += 1) sheet.set(p.subarray(y * CW, y * CW + CW), (Math.floor(n / cols) * CH + y) * CW * cols + (n % cols) * CW);
  });
  png(opt('still'), sheet, CW * cols, CH * Math.ceil(at.length / cols));
}
module.exports = { start, minuteOf, luma, FROM, TO, SECONDS, CW, CH, FPS, opt, png, fs, path, spawn };
