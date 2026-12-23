// The sand and eye worlds, how each is coloured and how much sand it has: node Temp/dunes/worlds.cjs
const B = require('./lib.cjs'); const L = B.load();
for (const kind of ['desert', 'eye']) for (const w of B.worldsOf(L, kind, 14)) { let n = 0, m = 0; for (const q of B.spread(L, 500)) { m++; if (B.sandAt(L, w, q) > 0.9) n++; } console.log(kind, w.nth, L.HUE.hueOf(w).look, 'belts', L.BI.beltsOf(w.spin), 'sand', (n / m).toFixed(2), 'air', w.thick.toFixed(2), 'heat', w.sunHeat.toFixed(2)); }
