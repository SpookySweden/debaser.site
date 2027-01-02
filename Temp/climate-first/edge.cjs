/** HOW MUCH EDGE THE CLOUD HAS FOR ITS COVER, as there is more of it: eight sea worlds, each with little, middling and much water in its air, at two hours; asked through the one door (`cloudAt`). And how much of the cloud is thin. TORN='{"much":0}' sets its numbers.
 *  node Temp/climate-first/edge.cjs */
const path = require('node:path'); const { makeLoader, TERRAIN } = require('../terrain-bake2/loader.cjs'); const SF = path.join(TERRAIN, '..');
function table(torn = null, over = undefined) {
  const get = makeLoader(over), F = get(path.join(TERRAIN, 'climate-first.ts')).CLIMATE_FIRST, G = get(path.join(TERRAIN, 'globe.ts')), C = get(path.join(SF, 'climate.ts')), P = get(path.join(TERRAIN, 'planet.ts')), K = get(path.join(TERRAIN, 'kept.ts')); F.seas = F.winds = true; if (torn !== null) { Object.assign(G.BROKEN, torn); Object.assign(C.FILLS, torn.fills ?? {}); }
  const systems = get(path.join(SF, 'universe.ts')).makeUniverse(), all = get(path.join(SF, 'layers.ts')).bodiesOf(systems), rows = new Map(), W = 720, H = 300; let n = 0;
  for (const sys of all) for (const b of sys.bodies) {
    if (n >= 8 || b.moon !== -1 || b.kind !== 'rocky' || !(b.air > 0) || b.locked === true || K.isKept(`1998:${b.id}`)) continue; const facts = P.worldBasics(b, sys.suns[0]); if (facts.kind !== 'ocean' && !(facts.kind === 'temperate' && n % 2 === 1)) continue; n += 1;
    const d = G.detailOf(P.makeWorld(b, sys.suns[0])), own = C.ownSeas(C.conditionsOf(systems, b.system, b.planet), { left: 1e9 });
    for (const gives of [0.6, 1, 1.35, 1.7]) for (const from of [30000, 36000]) {
      const c = { ...own, gives, shut: 0 }, g = C.startClimate(c, from, 0); for (let k = 0; k < 300; k += 1) C.stepClimate(g, c, 0); const sky = { cloud: g.cloud, storm: g.storm, rows: C.LAT, cols: C.LON, sunAt: g.sunAt };
      const at = new Float32Array(W * H); let cloud = 0, thin = 0, area = 0, edge = 0;
      for (let j = 0; j < H; j += 1) { const lat = 1.25 - ((j + 0.5) / H) * 2.5, cl = Math.cos(lat), y = Math.sin(lat); for (let i = 0; i < W; i += 1) { const lon = (i / W) * Math.PI * 2, v = G.cloudAt(sky, d, cl * Math.cos(lon), y, cl * Math.sin(lon), 0, 0); at[j * W + i] = v; area += cl; if (v > 0) { cloud += cl; if (v < 0.22) thin += cl; } if (i > 0 && at[j * W + i] > 0 !== at[j * W + i - 1] > 0) edge += 1; if (j > 0 && at[j * W + i] > 0 !== at[(j - 1) * W + i] > 0) edge += cl; } }
      const row = rows.get(gives) ?? { cover: [], edge: [], thin: [] }; rows.set(gives, row); row.cover.push(cloud / area); row.edge.push(edge / cloud); row.thin.push(thin / Math.max(1, cloud));
    }
  }
  const mid = (l) => l.reduce((a, v) => a + v, 0) / l.length; return [...rows].map(([gives, r]) => ({ gives, cover: mid(r.cover), edge: mid(r.edge), thin: mid(r.thin) }));
}
module.exports = { table };
if (require.main === module) for (const [name, torn] of [['as it was', { level: 9 }], ['as shipped', null], ...(process.argv[2] ? JSON.parse(process.argv[2]).map((v) => [JSON.stringify(v), v]) : [])]) console.log(`EDGE ${name}: ${table(torn).map((r) => `water ${r.gives}: cover ${(100 * r.cover).toFixed(0)}, edge for it ${r.edge.toFixed(3)}, thin ${(100 * r.thin).toFixed(0)}`).join(' | ')}`);
