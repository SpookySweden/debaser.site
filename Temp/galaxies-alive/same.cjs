/*
 * GALAXIES THAT LIVE, not asked for: every picture is main's, cell for cell. Two trees side by side, one moment a run.
 * Run: node Temp/galaxies-alive/same.cjs --base <commit> --f 0.34 [--kind spiral]
 */
'use strict';
const path = require('node:path'), { createHash } = require('node:crypto'), { side, into } = require('../hearth/kit.cjs'), { dotBy } = require('./stills.cjs');
const ROOT = path.join(__dirname, '..', '..'), argv = process.argv.slice(2), opt = (n, or) => { const i = argv.indexOf(n); return i < 0 ? or : argv[i + 1]; };
const f = Number(opt('--f', 0.34)), kind = opt('--kind', 'spiral');
let tick = 0; performance.now = () => (tick += 0.01);
const film = (root) => {
  tick = 1000;
  const me = side(root, { f, hour: 900, hearth: true }), out = [], keep = () => { me.draw(); out.push(createHash('sha1').update(new Uint8Array(me.px.buffer)).digest('hex').slice(0, 16)); };
  for (let k = 0; k < 4; k += 1) { me.step(); keep(); }
  const dot = dotBy(me, kind, 3);
  for (const z of [1, 4, 13, 24, 44]) { me.S.centreOnDot(me.state.cosmos, dot, z); for (let k = 0; k < 6; k += 1) { me.step(); keep(); } }
  into(me, dot); keep();
  // (A dive arrives at the galaxy as the map has it: in to a sun by the wheel, and out again.)
  for (let k = 0; k < 45; k += 1) { me.act('wheel-in'); for (let j = 0; j < 6; j += 1) me.step(); keep(); }
  for (let k = 0; k < 40; k += 1) { me.step(); keep(); }
  for (let k = 0; k < 110 && me.state.rung === 'galaxy'; k += 1) { me.act('wheel-out'); for (let j = 0; j < 5; j += 1) me.step(); keep(); }
  for (let k = 0; k < 20; k += 1) { me.step(); keep(); }
  return out;
};
const [a, b] = [film(opt('--base', '71caa1fc7')), film(ROOT)];
const off = a.findIndex((v, i) => v !== b[i]);
console.log(off < 0 && a.length === b.length ? `SAME: ${a.length} pictures (${new Set(a).size} different ones) at f ${f}, ${kind}` : `OTHER from picture ${off} of ${a.length}/${b.length}`);
process.exit(off < 0 && a.length === b.length ? 0 : 1);
