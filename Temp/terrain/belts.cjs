// TERRAIN T1 scratch: zonal mean land wetness and desert share by latitude, for three-belt temperate worlds.
const path = require('node:path');
const dir = path.join(__dirname, '..', 'starfield-terrain-out', 'backdrops', 'starfieldplus');
const T = require(path.join(dir, 'terrain', 'index.js'));
const B = require(path.join(dir, 'bodies.js'));
const U = require(path.join(dir, 'universe.js'));
const all = B.makeBodies(U.makeUniverse());
const ws = [];
for (const e of all) for (const b of e.bodies) { if (b.kind !== 'rocky') continue; const w = T.makeWorld(b, e.suns[0]); if ((w.kind === 'temperate' || w.kind === 'ocean') && Math.round(3 * Math.sqrt(w.spin / 0.08)) === 3) ws.push(w); if (ws.length >= 10) break; }
const rows = {};
for (const w of ws) {
  const m = T.meansOf(w);
  for (let j = 0; j < T.MEAN_LAT; j++) {
    const lat = Math.round(Math.abs(-90 + (j + 0.5) * 180 / T.MEAN_LAT) / 7.5) * 7.5;
    for (let i = 0; i < T.MEAN_LON; i++) { const k = j * T.MEAN_LON + i; if (m.height[k] <= 0) continue; rows[lat] = rows[lat] || [0, 0, 0]; rows[lat][0] += m.wet[k]; rows[lat][1]++; rows[lat][2] += m.heat[k]; }
  }
}
for (const lat of Object.keys(rows).map(Number).sort((a, b) => a - b)) console.log(String(lat).padStart(5), 'wet', (rows[lat][0] / rows[lat][1]).toFixed(3), 'heat', (rows[lat][2] / rows[lat][1]).toFixed(1), 'n', rows[lat][1]);
