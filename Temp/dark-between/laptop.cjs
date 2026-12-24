#!/usr/bin/env node
/*
 * THE DARK BETWEEN GALAXIES: what a picture costs, `main` against this tree, for the laptop to say. In plain node (a browser adds its own drawing); two minutes at the most.
 *   node Temp/dark-between/laptop.cjs [--against origin/main] [--screen 384x216] [--pictures 160]
 * `old`: the commit's app/lib taken out of git and compiled. `off` and `on`: this tree, its switch off and on. The three take turns, 20 pictures each, at the same places over the same
 * galaxy. A picture is two steps and a drawing, as the page has it. Says the middle one, the slow one (1 in 20 is slower) and the worst, ms. It judges nothing but this: the middle
 * and the slow picture in the dark against the DEAREST place of the web today.
 */
'use strict';
const path = require('node:path');
const K = require('./kit.cjs');
const opt = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i < 0 ? d : process.argv[i + 1]; };
const [w, h] = opt('screen', '384x216').split('x').map(Number);
const many = Math.max(40, Number(opt('pictures', 160)));
const OLD = path.join(__dirname, 'out', 'old-tree');
if (!process.argv.includes('--built')) {
  K.build();
  K.treeOf(opt('against', 'origin/main'), OLD);
  K.build(OLD, path.join(OLD, 'out'));
}
const sides = [['old', K.open({ out: path.join(OLD, 'out') })], ['off', K.open({})], ['on', K.open({ rolls: Infinity })]].map(([name, M]) => {
  const at = K.stage(M, { w, h });
  return { name, at, dot: K.dotsOf(at, 1, 9)[4] };
});
const told = new Map();
const picture = ({ at }) => { const t = performance.now(); at.step(2); at.draw(); return performance.now() - t; };
const say = (what, name, times) => {
  const s = [...times].sort((a, b) => a - b);
  const row = { mid: s[Math.floor(s.length / 2)], slow: s[Math.floor(s.length * 0.95)], most: s[s.length - 1] };
  told.set(`${what}/${name}`, row);
  console.log(`${what.padEnd(26)} ${name.padEnd(4)} ${row.mid.toFixed(2).padStart(6)} ${row.slow.toFixed(2).padStart(6)} ${row.most.toFixed(1).padStart(6)}`);
};
console.log(`${w}x${h}, ${many} pictures each${' '.repeat(6)}  middle   slow  worst  (ms)`);
const place = (what, z, names) => {
  const mine = sides.filter((s) => names.includes(s.name));
  const times = new Map(mine.map((s) => [s.name, []]));
  for (const s of mine) { K.over(s.at, s.dot, z); if (s.at.cos.root.toward !== undefined || s.name === 'on') s.at.cos.root.toward = { dot: s.dot, n: s.at.cos.n }; for (let k = 0; k < 25; k += 1) picture(s); }
  for (let k = 0; k < many; k += 20) for (const s of mine) for (let q = 0; q < 20; q += 1) times.get(s.name).push(picture(s));
  for (const s of mine) say(what, s.name, times.get(s.name));
};
for (const z of [1, 8, 16, 30, 46]) place(`the web, zoom ${z}`, z, ['old', 'off', 'on']);
for (const z of [200, 1500, 9000]) place(`the dark, zoom ${z}`, z, ['on']);
// The way itself: rolled in from the map, a roll every fourteen steps, until inside.
const ways = new Map(sides.map((s) => [s.name, []]));
for (const s of sides) K.over(s.at, s.dot, 5);
for (let r = 0; r < 60; r += 1) for (const s of sides) {
  if (s.at.state.rung === 'galaxy') continue;
  s.at.act('wheel-in');
  for (let k = 0; k < 7; k += 1) ways.get(s.name).push(picture(s));
}
for (const s of sides) say('rolling in, all the way', s.name, ways.get(s.name));
const dear = (k) => Math.max(...[1, 8, 16, 30, 46].map((z) => told.get(`the web, zoom ${z}/old`)[k]));
const dark = (k) => Math.max(...[200, 1500, 9000].map((z) => told.get(`the dark, zoom ${z}/on`)[k]));
console.log(`the dark at its dearest ${dark('mid').toFixed(2)} (slow ${dark('slow').toFixed(2)}); the web today at its dearest ${dear('mid').toFixed(2)} (slow ${dear('slow').toFixed(2)}): ${dark('mid') <= dear('mid') * 1.05 ? 'NO DEARER' : 'DEARER'}`);
