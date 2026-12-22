// What the soup costs a picture, against the even glow, at Luke's size. Never on SERVER.   node Temp/NIGHT-SKY/soup-time.cjs
const P = require('./pictures.cjs');
const N = P.L.of('starfieldplus/nightsky.ts'), E = P.L.of('engine.ts');
const { performance } = require('node:perf_hooks');
const palette = Object.fromEntries(E.DYES.map((name, n) => [name, E.pixel(250 - n, 200 - n, 100 + n)]));
const cam = { x: 0, y: 0, z: 0, focal: 330, fx: 0, fy: 0, fz: 1, rx: 1, ry: 0, rz: 0, ux: 0, uy: 1, uz: 0 };
const ground = E.pixel(3, 7, 5), hour = N.skyHour(4 / 60), px = new Uint32Array(P.W * P.H);
const time = (draw) => { const ms = []; for (let n = 0; n < 700; n += 1) { px.fill(0); for (let i = 0; i < px.length; i += 11) px[i] = 0xff303020; const t = performance.now(); draw(n / 60); if (n >= 100) ms.push(performance.now() - t); } ms.sort((a, b) => a - b); return `middle ${ms[300].toFixed(2)} ms, 95th ${ms[570].toFixed(2)} ms`; };
console.log('even glow', time(() => N.drawGlow(px, P.W, P.H, ground, N.glowInk(hour, palette), hour.glow, true)));
console.log('the soup ', time((t) => N.drawSoup(px, P.W, P.H, ground, cam, { hour, palette, clock: t, light: 1 })));
