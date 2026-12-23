/* SOUP 2's common part: OMEGA's own engine at Luke's setup, the soup on or off, drawn at any moment. */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { engine, png, random } = require('./load.cjs');
const opt = (name) => (process.argv.includes(`--${name}`) ? process.argv[process.argv.indexOf(`--${name}`) + 1] : null);
const [CW, CH] = [600, 323];
const FPS = 30;
const N = Number(opt('cycle') ?? 40);

function start(on) {
  const e = engine();
  const { SOUP } = e.lib('cyclical/soup.ts');
  SOUP.on = on;
  if (opt('way') !== null) e.lib('cyclical/clearing.ts').CLEARING.way = Number(opt('way'));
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
/** The clip: 2:44 to 5:13 of the hour, at the pace of his ten-minute cycle (25 seconds). */
const [FROM, TO] = [0.0455, 0.087];
const SECONDS = (TO - FROM) * 600;
const luma = (p) => 0.2126 * (p & 255) + 0.7152 * ((p >>> 8) & 255) + 0.0722 * ((p >>> 16) & 255);

module.exports = { opt, CW, CH, FPS, N, start, minuteOf, FROM, TO, SECONDS, luma, png, fs, path };
