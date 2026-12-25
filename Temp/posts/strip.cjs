/* THE POSTS, looked at: the way down, roll by roll, as the engine draws it. node Temp/posts/strip.cjs <out.png> [--off] [--nth 6] [--at 0.55,0.52] [--rolls 10] [--cols 3] */
'use strict';
const { open, png } = require('./kit.cjs'), opt = (n, or) => { const i = process.argv.indexOf(`--${n}`); return i < 0 ? or : process.argv[i + 1]; };
const [w, h] = opt('size', '384x216').split('x').map(Number), me = open({ on: !process.argv.includes('--off'), nth: Number(opt('nth', 6)), w, h }), cols = Number(opt('cols', 3)), rolls = Number(opt('rolls', 11)), rows = Math.ceil((rolls + 1) / cols), all = new Uint32Array(w * cols * h * rows), keep = (n) => { me.draw(); for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) all[((Math.floor(n / cols) * h) + y) * w * cols + (n % cols) * w + x] = me.px[y * w + x] || me.ground; };
me.point(...opt('at', '0.55,0.52').split(',').map((v, k) => Number(v) * [w, h][k])); for (let k = 0; k < 150; k += 1) { me.step(); if (k % 3 === 0) me.draw(); } keep(0);
for (let n = 1; n <= rolls; n += 1) { me.roll(1, 26, (j) => { if (j % 2) me.draw(); }); keep(n); const c = me.cam(), v = me.g.visit, to = v.spot ?? me.g.systems[v.system]; console.log(n, `away ${(Math.hypot(to.x - c.x, to.y - c.y, to.z - c.z) / me.R).toFixed(3)} height ${(c.y / me.R).toFixed(4)}`); }
png(process.argv[2], all, w * cols, h * rows, Number(opt('by', 1)));
