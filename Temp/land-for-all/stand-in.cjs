// A STAND-IN for the maker's files (choose.cjs, make.cjs), to drive the page by until there are real ones, and to spoil in the check: a living world that is in that universe by itself, with the PREPARED world's land (public/land) laid as if it were its own. Only the body's numbers in the heads are this body's.
//   node Temp/land-for-all/stand-in.cjs [--minutes 10] [--n 145] [--f 0.4] [--out Temp/land-for-all/out/stand-in]        writes <out>/<minutes>/index.json and <out>/<minutes>/<n>/
const fs = require('node:fs'), path = require('node:path'), { createHash } = require('node:crypto'), S = require('../SPLIT-OMEGA/same-sky.cjs'), ROOT = path.join(__dirname, '../..');
const opt = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i < 0 ? d : process.argv[i + 1]; };
/** The living worlds of some galaxies of a universe, their suns alight. */
function living({ minutes = 10, n = 145, f = 0.4, galaxies = 3 } = {}) {
  const L = S.loader(ROOT), of = (m) => L.of(m), { bodiesOf } = of('starfieldplus/layers.ts'), { makeWorld } = of('starfieldplus/terrain/planet.ts'), { sunHere } = of('starfieldplus/sun-now.ts'), { patchOf } = of('cyclical/galaxies.ts'), out = [];
  for (let nth = 0, had = 0; nth < 12 && had < galaxies; nth += 1) {
    const p = S.omega(L, { minutes, detail: 'high', at: ((n + f) * minutes) / 60 - 24 }, { nth: nth * 7 }), { state } = p, g = state.galaxy, m = state.cosmos.cycle.matter; if (state.cosmos.n !== n) throw new Error(`universe ${state.cosmos.n}, not ${n}`);
    for (let k = 0; k < 200 && sunHere(g, 0) === null; k += 1) p.skip(1);
    const all = bodiesOf(g.systems), found = []; all.forEach((sys, k) => { if (k >= 200 || sys.suns.length !== 1 || sunHere(g, k)?.state !== 'shining') return; for (const b of sys.bodies) { if (b.moon !== -1 || b.air <= 0 || !g.systems[k].planets[b.planet]) continue; const w = makeWorld(b, sys.suns[0]); if (w.kind === 'temperate' && w.water > 0) found.push({ galaxy: state.seed, patch: [...patchOf(m.qx[state.dot], m.qy[state.dot])], dot: state.dot, system: k, planet: b.planet, id: w.seed, kind: w.kind, body: b, heat: sys.suns[0].heat, thick: w.thick }); } });
    if (found.length) { had += 1; out.push(...found); }
  }
  return out;
}
/** ...and its files. */
function lay(one, { minutes, n, out }) {
  const from = path.join(ROOT, 'public/land'), to = path.join(out, String(minutes), String(n)), files = {}; fs.mkdirSync(to, { recursive: true });
  const { id, kind, radius, air, spin, axis, starDistance } = one.body, put = (name, b) => { fs.writeFileSync(path.join(to, name), b); files[name] = [b.length, createHash('sha256').update(b).digest('hex').slice(0, 8)]; }; let at = null;
  for (const name of ['small.bin', 'ball.bin', 'paper.bin', 'shares.bin', 'map.bin', 'far.bin', 'middle.bin', 'low.bin', 'near.bin', 'things.bin']) {
    const b = fs.readFileSync(path.join(from, name)); if (name !== 'small.bin' && name !== 'ball.bin') { put(name, b); continue; }
    const long = b.readUInt32LE(0), head = JSON.parse(b.subarray(4, 4 + long)); at = head.place.at; head.place.world = { body: { id, kind, radius, air, spin, axis, starDistance }, sun: { heat: one.heat }, seed: 1998, age: 0.5 };
    const h = Buffer.from(JSON.stringify(head)), l = Buffer.alloc(4); l.writeUInt32LE(h.length); put(name, Buffer.concat([l, h, b.subarray(4 + long)]));
  }
  const entry = { n, patch: one.patch, galaxy: one.galaxy, system: one.system, planet: one.planet, id: one.id, kind: one.kind, at, files }; fs.writeFileSync(path.join(out, String(minutes), 'index.json'), JSON.stringify({ v: 1, minutes, worlds: [entry] })); return entry;
}
module.exports = { living, lay };
if (require.main === module) { const minutes = +opt('minutes', 10), n = +opt('n', 145), f = +opt('f', 0.4), out = path.resolve(opt('out', path.join(__dirname, 'out/stand-in'))), all = living({ minutes, n, f }); for (const w of all) console.log(w.galaxy, 'dot', w.dot, 's', w.system, 'p', w.planet, 'heat', w.heat.toFixed(2), 'air', w.thick.toFixed(2), 'spin', w.body.spin.toFixed(3), 'out', w.body.starDistance.toFixed(1)); const best = all.sort((a, b) => Math.abs(a.thick - 0.8) + Math.abs(a.heat - 0.4) - Math.abs(b.thick - 0.8) - Math.abs(b.heat - 0.4))[0]; console.log('laid', JSON.stringify({ ...lay(best, { minutes, n, out }), files: undefined })); }
