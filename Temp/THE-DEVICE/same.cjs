/*
 * Without the device's address every picture is as it was: one ride with today's dive.ts and one with main's (`--main <folder>`, its files' text), cell for cell, and the readings too.
 *   sh Temp/THE-DEVICE/same.sh
 */
'use strict';
const fs = require('node:fs');
const at = process.argv[process.argv.indexOf('--main') + 1];
const FILES = ['cyclical/dive.ts', 'starfieldplus/draw-behind.ts', 'starfieldplus/state.ts', 'starfieldplus/body.ts'];
const load = require('../SOUP-2/load.cjs');
const { bench } = require('../OPENING-INSIDE/bench.cjs');
const ride = (old) => {
  if (old) for (const name of FILES) load.borrow(name, fs.readFileSync(`${at}/${name.split('/')[1]}`, 'utf8').replace(/\r\n/g, '\n'));
  const b = bench({ w: 320, h: 180, N: 60 });
  const said = [], pictures = [];
  const take = (state) => { pictures.push(b.draw(state)); said.push(JSON.stringify([b.E.meters(state, b.values, b.env), b.E.scene(state) ?? null])); };
  const state = b.inside(0.7, 0.8);
  take(state);
  for (const key of ['wheel-in', 'wheel-in', 'wheel-in', 'left', 'wheel-out']) { b.E.action(state, key, b.values, b.env); b.step(state, 20); take(state); }
  b.E.press(state, 160, 90, b.values, b.env, false);
  b.step(state, 90);
  take(state);
  b.go(state, 60, 0.84);
  take(state);
  b.step(state, 400);
  take(state);
  b.go(state, 61, 0.002);
  take(state);
  b.go(state, 61, 0.3, 400);
  take(state);
  for (let k = 0; k < 40; k += 1) { b.E.action(state, 'wheel-out', b.values, b.env); b.step(state, 6); }
  take(state);
  return { said, pictures };
};
const now = ride(false), was = ride(true);
let bad = 0;
now.pictures.forEach((px, i) => { const off = px.reduce((n, c, k) => n + (c !== was.pictures[i][k] ? 1 : 0), 0), lit = px.reduce((n, c) => n + (c !== 0 ? 1 : 0), 0); if (off > 0 || now.said[i] !== was.said[i]) bad += 1; console.log(`${off === 0 && now.said[i] === was.said[i] ? 'ok  ' : 'FAIL'} picture ${i}: ${off} cells differ (${lit} lit), readings ${now.said[i] === was.said[i] ? 'the same' : 'OTHER'}`); });
console.log(bad ? 'RED' : `GREEN: ${now.pictures.length} pictures the same as main's`);
process.exit(bad ? 1 : 0);
