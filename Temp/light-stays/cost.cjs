/*
 * What a picture costs on the way in, roll by roll, in plain node (`node Temp/light-stays/cost.cjs --age young [--tree origin/main] [--size 600x323]`): 40 pictures at each roll, the camera still turning, the real clock:
 * the middle one and one in twenty; and how much of it the suns take (`drawStays` alone). The last word is a browser's: `browser.cjs`.
 */
'use strict';
const { ride } = require('./ride.cjs'), opt = (n, or) => { const i = process.argv.indexOf(`--${n}`); return i < 0 ? or : process.argv[i + 1]; }, age = opt('age', 'young'), [w, h] = opt('size', '600x323').split('x').map(Number), tree = opt('tree');
const all = [], mid = (l, q) => [...l].sort((a, b) => a - b)[Math.floor(l.length * q)];
ride({ age, w, h, tree, rolls: Number(opt('rolls', 24)), marks: false, each: (r, me) => {
  if (r.says === 'whole' || Number(r.says.split(' ')[1]) < 8) return;
  const T = tree ? null : me.L('starfieldplus/light-stays.ts'), list = [];
  for (let k = 0; k < 40; k += 1) { me.step(); const t = performance.now(); me.O.omegaEngine.render(me.state, me.v, me.px, me.palette, me.env); list.push(performance.now() - t); }
  all.push(...list); console.log(`${age} ${tree ?? 'here'} ${w}x${h} ${r.says.padEnd(6)} ${mid(list, 0.5).toFixed(1)} (${mid(list, 0.95).toFixed(1)}) ms${T ? `; ${T.staysSeen.asked} suns asked, ${T.staysSeen.drawn} drawn` : ''}`);
} });
console.log(`${age} ${tree ?? 'here'} ${w}x${h} all: ${mid(all, 0.5).toFixed(1)} (${mid(all, 0.95).toFixed(1)}; ${mid(all, 0.999).toFixed(1)}) ms`);
