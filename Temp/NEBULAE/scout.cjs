/* A sheet of clouds to choose from: each seen from a star beside it, and from its own sun. node Temp/NEBULAE/scout.cjs <out folder> [which=0,1,2] [most=5] [minute=24] */
const path = require('node:path'), { loader } = require('./loader.cjs'), { png } = require('./png.cjs'), { home, clouds, lookAt, ROOT } = require('./fly.cjs');
const out = process.argv[2], opt = Object.fromEntries(process.argv.slice(3).map((a) => a.split('='))), [w, h] = [384, 216], minute = Number(opt.minute ?? 24);
const which = Number(opt.which ?? 0), L = loader(ROOT), H = L.of('starfieldplus/nebula/helper.ts'), Y = L.of('starfieldplus/nebula/live.ts');
const line = []; H.nebulaThread.start = () => { const said = [], helper = H.makeHelper((m) => said.push(m), () => 0), it = { onmessage: null, terminate() {}, postMessage: (m) => line.push(() => { helper.take(m); for (let k = 0; k < 60 && helper.more(); k += 1) helper.goOn(); while (said.length > 0) it.onmessage?.({ data: said.shift() }); }) }; return it; };
const p = home(L, { w, h, minute, cycle: 60, which }), g = p.sky(), all = clouds(p)(minute / 60), heart = g.holes.find((q) => q.giant), off = (s, n) => Math.hypot(s.x - n.x, s.y - n.y, s.z - n.z) / n.size, px = [];
const run = (n) => { for (let k = 0; k < n; k += 1) { p.step(); while (line.length > 0) line.shift()(); p.draw(); } };
const good = all.filter((n) => n.kind === 'birth' && n.age > 0.1 && n.age < 0.85 && (heart === undefined || off(heart, n) > 4)).map((n) => ({ n, from: g.systems.map((s, k) => [off(s, n), k]).filter(([d, k]) => d > 1.35 && d < 2.2 && k !== n.sun && all.every((o) => o === n || off(g.systems[k], o) > 1.2)).sort((a, b) => a[0] - b[0])[0] })).filter((q) => q.from !== undefined).sort((a, b) => b.n.size - a.n.size).slice(0, Number(opt.most ?? 5));
console.log(`spiral ${which}: ${all.length} clouds, ${good.length} to show`);
for (const { n, from: [d, k] } of good) { for (const sun of [k, n.sun]) { p.P.goTo(g, sun, p.gv()); for (let q = 0; q < 900 && !(g.visit?.arrive >= 1); q += 1) p.step(); g.visit.zoom = g.visit.shown = 0.05; lookAt(p, n); run(170); px.push(p.keep()); } console.log(`${px.length / 2}: seed ${n.seed}, age ${n.age.toFixed(2)}, size ${n.size.toFixed(0)}, from sun ${k} ${d.toFixed(2)} off, its sun ${n.sun} ${off(g.systems[n.sun], n).toFixed(2)} off`); }
png(path.join(out, `scout-${which}.png`), px, 4, w, h, 1, p.env.ground);
process.exit(0);
