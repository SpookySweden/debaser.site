// What reading a fire's ground costs: 40 countries of one world, alone on the machine: node Temp/fire-and-time/land-time.cjs [nth]
const { load, worldOf } = require('../terrain-readable/lib.cjs'); const L = load(); L.LIFE.GROWN.on = true; const F = L.get('grown/fire.ts'), FL = L.get('grown/fire-land.ts');
const { w } = worldOf(L, 'temperate', Number(process.argv[2] ?? 1)); const net = L.T.makeRivers(w); L.T.bakeRiversSome(net, Infinity); const land = FL.grownLand(w, net), all = [];
for (let c = 0; c < 40; c += 1) { const p = land.page(F.countryOf(1, 8 + (c % 8) * 5, 10 + (c >> 3) * 9)); const t0 = performance.now(); for (let b = 0; b < 64; b += 1) p.read(b); all.push([performance.now() - t0, p.take.reduce((s, v) => s + (v > 0 ? 1 : 0), 0) / 163.84]); }
const s = all.slice(8).filter((v) => v[1] > 30).map((v) => v[0]).sort((a, b) => a - b); console.log(`${s.length} countries with something to burn: middle ${s[s.length >> 1].toFixed(0)} ms, most ${s.at(-1).toFixed(0)} ms`);
