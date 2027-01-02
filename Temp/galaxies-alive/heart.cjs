/*
 * GALAXIES THAT LIVE, what stands across a spiral's heart (two small orange cones): is it its jets? The same picture with and without them, and how many of their grains are drawn.
 * Run: node Temp/galaxies-alive/heart.cjs <out folder> [--f 0.45 --nth 7 --rolls 12] [--off: as today]
 */
'use strict';
const path = require('node:path'), fs = require('node:fs'), { side, into, png } = require('../hearth/kit.cjs'), { dotBy } = require('./stills.cjs');
const ROOT = path.join(__dirname, '..', '..'), argv = process.argv.slice(2), opt = (n, or) => { const i = argv.indexOf(n); return i < 0 ? or : argv[i + 1]; };
const out = argv[0], [w, h] = [600, 323]; fs.mkdirSync(out, { recursive: true });
const me = side(ROOT, { f: Number(opt('--f', 0.45)), hour: 900, w, h, hearth: true });
me.L('cyclical/galaxies-switch.ts').GALAXIES_LIVE.on = !argv.includes('--off');
for (let k = 0; k < 4; k += 1) { me.step(); me.draw(); }
const J = me.L('starfieldplus/jets.ts'), own = J.drawJets; let [drawn, shut, r] = [0, false, 0];
J.drawJets = (px, a, b, cam, look) => { if (shut) return 0; const n = own(px, a, b, cam, look); drawn += n; r = look.heart.r; return n; };
into(me, dotBy(me, 'spiral', Number(opt('--nth', 7))));
for (let k = 0; k < Number(opt('--rolls', 12)); k += 1) { me.act('wheel-in'); for (let j = 0; j < 12; j += 1) me.step(); }
for (let j = 0; j < 120; j += 1) { me.step(); me.draw(); }
drawn = 0; me.draw(); const first = Uint32Array.from(me.px); png(path.join(out, 'heart-with.png'), me.px, w, h, 2);
shut = true; me.draw(); png(path.join(out, 'heart-without.png'), me.px, w, h, 2);
let differs = 0; for (let i = 0; i < first.length; i += 1) if (first[i] !== me.px[i]) differs += 1;
console.log(`jets: a heart of ${r} (they begin at ${J.JETS_FROM}), ${drawn} grains drawn; ${differs} cells differ without them; holes ${me.state.holes.filter((x) => x.giant).map((x) => x.r)}`);
