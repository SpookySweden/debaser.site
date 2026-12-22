/* AUTO EVERYWHERE: does a step jump? The most cells that change by more than 24 in one frame, before a step, and in the frames after it, at a place. node Temp/AUTO-EVERYWHERE/pops.cjs star */
const P = require('../NIGHT-SKY/pictures.cjs'); const K = P.L.of('starfieldplus/skydial.ts');
const p = P.into(); const k = P.near(p.sky, 0.45);
({ star: () => P.stand(p, k, { zoom: 0.02 }), system: () => P.stand(p, k), ground: () => P.ground(p, k, 0.5), out: () => { P.stand(p, k); p.sky.visit.zoom = p.sky.visit.shown = 30; } })[process.argv[2]]();
const was = K.shedOf; let over = {}; K.shedOf = (l) => ({ ...was(0), ...over });
let old = new Uint32Array(0);
const step = () => { p.sky.gov.level = 0; p.skip(1); p.draw(); let n = 0; if (old.length) for (let i = 0; i < p.px.length; i += 1) { const [a, b] = [p.px[i], old[i]]; if (a !== b && Math.max(Math.abs((a & 255) - (b & 255)), Math.abs(((a >> 8) & 255) - ((b >> 8) & 255)), Math.abs(((a >> 16) & 255) - ((b >> 16) & 255))) > 24) n += 1; } old = p.px.slice(); return n; };
const most = (n) => { let m = 0; for (let i = 0; i < n; i += 1) m = Math.max(m, step()); return m; };
most(60);
for (const [name, o] of Object.entries({ wisps: { wisps: 0 }, flow: { flow: false }, samples: { samples: 2 / 3 }, stars: { starRank: 0.7 } })) { over = {}; most(150); const calm = most(40); over = o; const first = step(); const rest = most(80); console.log(process.argv[2], name.padEnd(8), 'calm', calm, 'the step', first, 'after', rest); }
