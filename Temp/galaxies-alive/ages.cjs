/*
 * GALAXIES THAT LIVE, one galaxy at an age of its life, drawn by the page's own hand (its disc, heart and dots: `hearthNow`), from where the bench's sheet stood: 38 degrees over its disc, 3.6 of its radii off.
 * Run: node Temp/galaxies-alive/ages.cjs <out folder> [--cycle 456 --patch 5974] [--x 0.2: burn times since its first suns] [--name young] [--page: as it lies on the page, no look from the sheet's place]
 * It says: the cycle, the minute, how much lies across the picture and from where.
 */
'use strict';
const path = require('node:path'), fs = require('node:fs'), { side, into, png } = require('../hearth/kit.cjs');
const ROOT = path.join(__dirname, '..', '..'), argv = process.argv.slice(2), opt = (n, or) => { const i = argv.indexOf(n); return i < 0 ? or : argv[i + 1]; };
const out = argv[0], hour = Number(opt('--cycle', 456)), patch = Number(opt('--patch', 5974)), x = Number(opt('--x', 0.2)), name = opt('--name', `x${x}`), [w, h] = [600, 338];
fs.mkdirSync(out, { recursive: true });
const dotIn = (me) => { const { cycle } = me.state.cosmos, m = cycle.matter, R = me.L('cyclical/rails.ts'); for (let i = 0; i < m.n; i += 1) if (R.patchAt(m.qx[i], m.qy[i]) === patch) return i; throw new Error('no such patch'); };
const open = (f) => { const me = side(ROOT, { f, hour, w, h, hearth: true }); me.L('cyclical/galaxies-switch.ts').GALAXIES_LIVE.on = true; for (let k = 0; k < 4; k += 1) { me.step(); me.draw(); } return me; };
const { ignite, tau } = (() => { const me = side(ROOT, { f: 0.5, hour, w: 60, h: 34, hearth: true }), i = dotIn(me), { cycle } = me.state.cosmos; console.log(`cycle ${me.state.cosmos.n}, dot ${i}: first suns at ${cycle.ignite[i].toFixed(3)}, burns ${cycle.tau[i].toFixed(3)}, gone at ${cycle.swallow[i].toFixed(3)}`); return { ignite: cycle.ignite[i], tau: cycle.tau[i] }; })();
const f = ignite + x * tau, me = open(f), dot = dotIn(me), V = me.L('starfieldplus/hearth-live.ts'), own = V.hearthNow;
let last = null;
V.hearthNow = (...a) => { last = a; return own(...a); };
into(me, dot);
for (let roll = 0; roll < 16 && (last === null || last[6].wave < 1 || roll < 9); roll += 1) { me.act('wheel-in'); for (let j = 0; j < 12; j += 1) { me.step(); if (j > 9) me.draw(); } }
for (let j = 0; j < 420; j += 1) { me.step(); me.draw(); }
png(path.join(out, `age-${name}-page.png`), me.px, w, h, 2);
if (last === null) throw new Error('hearthNow was never asked');
const [state, portrait, , , , , ask] = [last[0], last[1], 0, 0, 0, 0, last[6]], unit = me.L('cyclical/hearth-map.ts').unitOf('spiral', portrait.radius);
const rad = (d) => (d * Math.PI) / 180, [up, turn, far, lift] = [rad(38), rad(20), 3.6, 0.1], from = [far * Math.cos(up) * Math.cos(turn), far * Math.sin(up), far * Math.cos(up) * Math.sin(turn)], to = [lift * Math.cos(turn), 0, lift * Math.sin(turn)];
let fw = to.map((v, k) => v - from[k]); { const l = Math.hypot(...fw); fw = fw.map((v) => v / l); }
let r = [fw[2], 0, -fw[0]]; { const l = Math.hypot(...r); r = r.map((v) => v / l); }
const u = [fw[1] * r[2] - fw[2] * r[1], fw[2] * r[0] - fw[0] * r[2], fw[0] * r[1] - fw[1] * r[0]], [c, s] = [Math.cos(rad(-16)), Math.sin(rad(-16))], R = r.map((v, k) => v * c + u[k] * s), U = u.map((v, k) => v * c - r[k] * s);
const camera = { x: from[0] * unit, y: from[1] * unit, z: from[2] * unit, yaw: 0, pitch: 0, focal: 0.345 * far * w, fx: fw[0], fy: fw[1], fz: fw[2], rx: R[0], ry: R[1], rz: R[2], ux: U[0], uy: U[1], uz: U[2] };
const px = new Uint32Array(w * h);
for (let k = 0; k < 2; k += 1) { px.fill(0); own(state, portrait, camera, px, w, h, { ...ask, wave: 1, still: true }).draw(); }
png(path.join(out, `age-${name}-sheet.png`), px, w, h, 2);
const form = me.S.formNow(me.state.cosmos, dot);
console.log(`${name}: cycle ${hour}, minute ${(f * 10).toFixed(2)} of 10 (${x} burn times), size ${form.size.toFixed(2)} lumps ${form.rag.toFixed(2)} arms ${form.arms.toFixed(2)} round ${form.round.toFixed(2)}; ${(1 / 0.345).toFixed(1)} of its full radii across, seen from 38 degrees over its disc, 3.6 radii off`);
