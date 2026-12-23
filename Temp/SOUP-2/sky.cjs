/* SOUP 2's common part: OMEGA's own engine at Luke's setup, the soup on or off, drawn at any moment. */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { engine, png, random } = require('./load.cjs');
const opt = (name) => (process.argv.includes(`--${name}`) ? process.argv[process.argv.indexOf(`--${name}`) + 1] : null);
const [CW, CH] = (opt('size') ?? '600x323').split('x').map(Number);
const FPS = 30;
const N = Number(opt('cycle') ?? 40);

/** `--plant name`: a fault put into the code as it is loaded, to see a check catch it. */
const PLANTS = {
  // (For SOUP FAST's own, `Temp/SOUP-FAST/work.cjs`: each takes one saving out.)
  net: ['Math.floor(cells * 0.8)', 'Math.floor(cells * 0.1)'],
  wide: ['Math.floor(cells * 2.5)', 'Math.floor(cells * 0.1)'],
  turn: ['if (round.key === key) return;', ''],
  eighth: ['const EVERY = 8;', 'const EVERY = 1;'],
  loose: ['Math.min(g, SOUP.fizz[1])', 'Math.min(g, SOUP.bubbles[1])'],
  stops: ['Math.min(g, SOUP.sound[1])', 'g'],
  pairs: ["to === wx || to === wy ? 2 : 1", '1'],
  still: ['if (soup === null) return LAST.get(key) ?? null;', 'if (soup === null) return null;'],
  rise: ['now: 0 });\n  else if (!within)', 'now: 1 });\n  else if (!within)'],
  motion: ['(still || (view.tick', '((view.tick'],
  fast: ['view.fast === true', 'false'],
  weight: ["&& SEEING.layer !== 'weight'", ''],
  thread: ['0.5 * soup.thread[i]', '0 * soup.thread[i]'],
  even: ['late[i] = 0.7 * near[i] + 0.75 * crest[i] + 0.2 * far[i] + thin *', 'late[i] = 0.02 *'],
};
function planted(name) {
  if (name === null) return null;
  const [from, to] = PLANTS[name];
  let put = false;
  process.once('exit', () => { if (!put && !process.exitCode) { console.log(`the plant ${name} found no place`); process.exitCode = 3; } });
  return (_, source) => { if (!source.includes(from)) return source; put = true; return source.replace(from, to); };
}
function start(on, over = {}) {
  const e = engine(planted(opt('plant')));
  const { SOUP } = e.lib('cyclical/soup.ts');
  SOUP.on = on;
  // (`--stretch 1`: space standing still, to see what its stretching adds.)
  if (opt('stretch') !== null) e.lib('cyclical/clearing.ts').CLEARING.stretch = Number(opt('stretch'));
  e.lib('cyclical/map-marks.ts').MAP_MARKS.on = false;
  const ground = e.lib('theme.ts').themeGround('signal', true);
  const values = { ...e.values(), ...over };
  e.clock.now = e.moment(N, 0.03);
  const env = { w: CW, h: CH, pointer: null, solids: [], random: random(7), ground };
  const state = e.O.omegaEngine.init(env, values);
  e.D.pourOf(state.cosmos.cycle, 60_000);
  return { e, state, values, env, SOUP, frame: (f) => {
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

module.exports = { opt, planted, CW, CH, FPS, N, start, minuteOf, FROM, TO, SECONDS, luma, png, fs, path };
