/*
 * DOTS AND GLOW: what it adds to a picture, and nothing else: in one engine, from one place, HEARTH drawn with the glow and without it, in turns, 600 times. The surest of the timings: two whole engines beside each other differ by a
 * tenth even when they are the same code. node Temp/glow/paired.cjs [--windows 384x216,480x258,600x323] [--of 5979@38,14424@24] [--glow 0.05,0.5] [--most 9500]        some 10 s each
 */
'use strict';
const { at } = require('./kit.cjs'), opt = (n, or) => { const i = process.argv.indexOf(`--${n}`); return i < 0 ? or : process.argv[i + 1]; };
console.log('window, galaxy, glow: ms HEARTH without / with, the middle of 600; the whole picture; what is added, in 100 of it');
for (const win of opt('windows', '384x216,480x258,600x323').split(',')) for (const of of opt('of', '5979@38').split(',')) {
  const [w, h] = win.split('x').map(Number), [patch, minute] = of.split('@').map(Number), me = at(patch, minute, { w, h, up: 38, glow: false }), H = me.L('starfieldplus/hearth-live.ts'), D = me.L('starfieldplus/hearth-dots.ts'), cam = { ...me.L('starfieldplus/whereabouts.ts').galaxyCameraOf(me.g) }, px = new Uint32Array(w * h), v = me.O.galaxyValues(me.state, me.v);
  if (opt('most')) D.DOTS.most = Number(opt('most'));
  const whole = []; for (let k = 0; k < 200; k += 1) { const t = performance.now(); me.step(); me.draw(); whole.push(performance.now() - t); }
  const mid = (a) => [...a].sort((p, q) => p - q)[a.length >> 1], ask = (mist) => ({ wave: 1, palette: me.palette, still: false, ground: me.ground, age: 0.9, gas: v.gasShare, young: v.youngShare, mist });
  for (const glow of opt('glow', '0.05,0.5').split(',').map(Number)) {
    const took = [[], []]; let n = 0; const was = D.drawDots; D.drawDots = (...a) => { n = 1; was(...a); };
    // (Twenty of each: a look goes from one to the other, so the first ten, in which it dresses anew, aren't counted; the dressing is the same work as an age's step.)
    for (let round = 0; round < 60; round += 1) for (const k of [0, 1]) { H.forgetHearth(); for (let j = 0; j < 20; j += 1) { px.fill(0); const t = performance.now(), it = H.hearthNow(me.g, me.g.portrait, cam, px, w, h, ask(k ? { gas: glow / 2, dust: glow / 3, glow } : null)); it.draw(); if (j >= 10) took[k].push(performance.now() - t); } }
    D.drawDots = was; const [a, b] = took.map(mid), all = mid(whole); console.log(`${win} ${of} ${glow}: ${a.toFixed(2)} / ${b.toFixed(2)}; ${all.toFixed(2)}; ${b >= a ? '+' : ''}${(((b - a) / all) * 100).toFixed(1)}${n ? '' : ' NO DOTS DRAWN'}`);
  }
}
