/* AUTO EVERYWHERE: one tree's frame at a place, whole (AUTO off, nothing shed): run by turns for two trees. NIGHT_SKY_TREE=<tree> node Temp/AUTO-EVERYWHERE/old-new.cjs heart|star|galaxy */
const P = require('../NIGHT-SKY/pictures.cjs'); const p = P.into(); const k = P.near(p.sky, 0.45);
({ star: () => P.stand(p, k, { zoom: 0.02 }), galaxy: () => { P.stand(p, k); p.sky.visit.zoom = p.sky.visit.shown = 30; }, heart: () => { p.act('to-heart'); if (!p.sky.visit?.heart) P.L.of('starfieldplus/sim.ts').goToHeart(p.sky, 0, p.gv()); p.skip(700); } })[process.argv[2]]();
const t = []; for (let n = 0; n < 300; n += 1) { const a = process.hrtime.bigint(); p.skip(1); p.draw(); if (n >= 60) t.push(Number(process.hrtime.bigint() - a) / 1e6); }
t.sort((a, b) => a - b); console.log(process.argv[2], t[60].toFixed(2), t[120].toFixed(2));
