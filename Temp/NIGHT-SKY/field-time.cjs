/*
 * What the faint field costs a picture: one view, the field on and off in turns, picture by picture; and off against off (the control).
 *   node Temp/NIGHT-SKY/field-time.cjs     never a verdict from SERVER: a GitHub computer or the Google worker
 */
const os = require('node:os');
const P = require('./pictures.cjs'); const { L } = P; const N = L.of('starfieldplus/nightsky.ts'); const FULL = N.FIELD.count;
const p = P.into(); const g = p.sky; const k = P.near(g, 0.45);
const mid = (v) => [...v].sort((a, b) => a - b)[v.length >> 1];
const one = (count) => { N.FIELD.count = count; const t = process.hrtime.bigint(); p.draw(); return Number(process.hrtime.bigint() - t) / 1e6; };
const say = (name) => { for (let n = 0; n < 60; n += 1) { p.skip(1); one(FULL); one(0); } const [on, off, a, b] = [[], [], [], []]; for (let n = 0; n < 200; n += 1) { p.skip(1); const four = n % 2 ? [[on, FULL], [off, 0], [a, 0], [b, 0]] : [[b, 0], [a, 0], [off, 0], [on, FULL]]; for (const [into, count] of four) into.push(one(count)); } N.FIELD.count = FULL; console.log(name.padEnd(16), 'with', mid(on).toFixed(2), 'without', mid(off).toFixed(2), 'costs', (mid(on) - mid(off)).toFixed(2), 'ms | control', (mid(a) - mid(b)).toFixed(2)); };
console.log('the faint field on', os.cpus()[0].model.trim());
P.stand(p, k, { zoom: 0.05 }); say('a star');
P.ground(p, k, 0); say('ground, no air');
const a = P.airy(g); P.ground(p, a.k, 0, a.n); say('ground, air');
