// The way in, eight pictures: from the galaxy to a world. node Temp/NIGHT-SKY/roll.cjs <out folder> [off]
const P = require('./pictures.cjs');
const { L } = P; const on = process.argv[3] !== 'off';
const p = P.into(); const g = p.sky; const k = P.near(g, 0.45);
P.stand(p, k, { zoom: 1, turn: 0.35 });
const { yaw, pitch } = g.visit; const F = L.of('starfieldplus/faraway.ts').farNow; const S = L.of('starfieldplus/sim.ts');
P.LAW.on = on; const out = [];
const most = S.zoomMost(g, g.visit, p.gv());
const at = (zoom) => { g.visit.zoom = g.visit.shown = zoom; g.visit.yaw = yaw; g.visit.pitch = pitch; p.skip(2); };
const say = (what) => { out.push(P.shot(p, on, 10)); console.log(out.length, what, 'along', F.along.toFixed(2), 'by', F.by.toFixed(1)); };
for (const rolls of [34, 27, 22, 17, 12, 5]) { at(Math.min(most, 1.25 ** rolls)); say(rolls + ' rolls out'); }
const w = P.worldOf(g.systems[k]);
P.stand(p, k, { planet: w, radii: 60 }); say('a world far off');
P.stand(p, k, { planet: w, radii: 5 }); say('a world from orbit');
P.png(require('node:path').join(process.argv[2], on ? 'roll-after.png' : 'roll-before.png'), out, 4, 1, 6);
