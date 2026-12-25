/*
 * THE SLOW RIDES, kept: a galaxy's maps, what it has left, and the camera of every picture of ten slow rolls in and out (as `inside.cjs` goes), so that the suns can be drawn and counted alone, in seconds.
 *   node Temp/posts2/rides.cjs <folder> --age young|old --nth 0 [--size 384x216]      `rideOf(age, nth, size)` gives one, made if it is not there yet (in the computer's own scratch folder)
 */
'use strict';
const fs = require('node:fs'), path = require('node:path'), os = require('node:os'), { spawnSync } = require('node:child_process'), KEEP = path.join(os.tmpdir(), 'galaxy-suns-rides');
const AGES = { young: [0.3, ['young', 'burning']], old: [0.66, ['fading', 'ember', 'spent', 'burning']] }, PER = 48, ROLLS = 10;
function make(file, age, nth, w, h) {
  const { side, dotOf, into } = require('../hearth/kit.cjs'), { CURES } = require('./within.cjs'), [f, stages] = AGES[age], ROOT = path.join(__dirname, '..', '..');
  const plants = [...CURES, ['starfieldplus/hearth-live.ts', '      if (deep <= 0 || share <= 0) return;\n', '      globalThis.__ride?.(camera, unit, look, share * deep, leftNow(look, ask));\n      if (deep <= 0 || share <= 0) return;\n']];
  const me = side(ROOT, { hearth: true, w, h, f, plants }); me.L('starfieldplus/posts.ts').POSTS.on = true;
  const g = into(me, dotOf(me, 'spiral', nth, stages)), W = me.L('starfieldplus/whereabouts.ts'), R = g.portrait.radius, far = () => { const c = W.galaxyCameraOf(g); return Math.hypot(c.x, c.y, c.z) / R; };
  const roll = (dir, n, each = 4) => { me.act(dir); for (let j = 0; j < n; j += 1) { me.step(); if (j % each === 0) me.draw(); } };
  for (let n = 0; n < 60; n += 1) me.step(); for (let k = 0; k < 40 && far() > 1.55 * 1.1; k += 1) roll('wheel-in', 12); me.env.pointer = { x: 0.45 * w, y: 0.62 * h, down: false }; for (let k = 0; k < 200; k += 1) { me.step(); if (k % 4 === 0) me.draw(); }
  me.act('wheel-in'); me.step(); let had = null; globalThis.__ride = (camera, unit, look, share, left) => { had = { unit, share, left, seed: look.seed, map: look.lit ?? look.map, how: look.lit ? 'lit' : 'map' }; }; me.draw();
  const cams = []; for (let n = 0; n < 2 * PER * ROLLS; n += 1) { const v = g.visit, by = 1.25 ** ((n < PER * ROLLS ? -1 : 1) / PER); v.zoom = v.shown * by; v.shown = v.zoom; me.step(); if (n % 160 === 80) me.draw(); const c = W.galaxyCameraOf(g), u = had.unit; cams.push([c.x / u, c.y / u, c.z / u, c.fx, c.fy, c.fz, c.rx, c.ry, c.rz, c.ux, c.uy, c.uz, c.focal].map((x) => +x.toPrecision(12))); }
  fs.mkdirSync(KEEP, { recursive: true }); const m = had.map, d = new Float32Array(m); fs.writeFileSync(`${file}.map`, Buffer.from(d.buffer)); fs.writeFileSync(`${file}.part`, JSON.stringify({ age, nth, w, h, R, unit: had.unit, share: had.share, left: had.left, seed: had.seed, how: had.how, cams })); fs.renameSync(`${file}.part`, file);
}
function rideOf(age, nth, size = '384x216') {
  const file = path.join(KEEP, `${age}-${nth}-${size}.json`); if (!fs.existsSync(file)) { const r = spawnSync(process.execPath, [__filename, file, '--age', age, '--nth', String(nth), '--size', size], { encoding: 'utf8' }); if (r.status !== 0) throw new Error(r.stderr); }
  const ride = JSON.parse(fs.readFileSync(file, 'utf8')), b = fs.readFileSync(`${file}.map`); ride.map = new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length));
  ride.cam = (n) => { const c = ride.cams[n]; return { x: c[0], y: c[1], z: c[2], fx: c[3], fy: c[4], fz: c[5], rx: c[6], ry: c[7], rz: c[8], ux: c[9], uy: c[10], uz: c[11], focal: c[12] }; }; return ride;
}
module.exports = { rideOf, PER, ROLLS };
if (require.main === module) { const opt = (n, or) => { const i = process.argv.indexOf(`--${n}`); return i < 0 ? or : process.argv[i + 1]; }, [w, h] = opt('size', '384x216').split('x').map(Number); make(process.argv[2], opt('age', 'young'), Number(opt('nth', 0)), w, h); }
