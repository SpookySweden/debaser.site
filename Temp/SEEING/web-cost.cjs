/*
 * WEIGHT on the web: where a picture's time goes, in turns on one machine: the whole picture, laying the sheet (by the REAL clock, and the
 * universe going on 16 ms a picture, as on the page: in the other tools both stand still, so there no sheet is ever laid while they time) and the rest. node Temp/SEEING/web-cost.cjs [cell, 4] [zoom, 1.7] [minutes a cycle, 60]
 */
process.env.SEEING_CELL = process.argv[2] ?? '4';
process.env.ZOOM = process.argv[3] ?? '1.7';
const P = require('./pictures.cjs');
const O = P.L.of('cyclical/dive.ts'), Q = P.L.of('seeing/weigh-web.ts'), D = P.L.of('cyclical/darksheet.ts');
const real = () => Number(process.hrtime.bigint()) / 1e6;
Q.SLICE.now = real;
let laying = 0, begun = 0, idle = 0;
const { layingSheet } = D;
D.layingSheet = (...a) => { begun += 1; const g = layingSheet(...a); return { [Symbol.iterator]() { return this; }, next: () => { const t = real(); const got = g.next(); laying += real() - t; return got; } }; };
const p = P.SCENES.web();
const run = (v, n) => { const took = [], laid = []; for (let k = 0; k < n; k += 1) { P.L.tick(16); now += 16 * slow; O.omegaEngine.step(p.st, v, p.env); laying = 0; const t = real(); O.omegaEngine.render(p.st, v, p.px, P.palette, p.env); took.push(real() - t); laid.push(laying); if (laying === 0) idle += 1; } return [took, laid]; };
const S = P.L.of('cyclical/sim.ts');
let now = S.CYCLICAL_CLOCK.now();
S.CYCLICAL_CLOCK.now = () => now;
// (The scene is at its hour of a ten-minute cycle; so many minutes long, it goes by so much slower.)
const slow = 10 / Number(process.argv[4] ?? 60);
const mid = (a) => [...a].sort((x, y) => x - y)[a.length >> 1], mean = (a) => a.reduce((s, x) => s + x, 0) / a.length;
const [off, on] = [{ ...p.v, colours: 'mix' }, { ...p.v, colours: 'true', layer: 'weight' }];
run(off, 60); run(on, 60);
const sum = { off: [], on: [], laid: [] };
begun = idle = 0;
for (let r = 0; r < 4; r += 1) { run(off, 10); sum.off.push(...run(off, 60)[0]); run(on, 10); begun = idle = 0; const [a, b] = run(on, 120); sum.on.push(...a); sum.laid.push(...b); }
console.log(`DOT SIZE ${process.argv[2] ?? 4}: before ${mid(sum.off).toFixed(2)} ms, WEIGHT ${mid(sum.on).toFixed(2)} (mean ${mean(sum.on).toFixed(2)}): laying ${mean(sum.laid).toFixed(2)}, the rest ${(mean(sum.on) - mean(sum.laid)).toFixed(2)}; in the last 120 pictures ${begun} sheets begun, ${idle} pictures laid nothing`);
process.exit(0);
