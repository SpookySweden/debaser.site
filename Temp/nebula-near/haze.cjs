/*
 * THE HAZE WITHIN, truths only (FEEDBACK, 00:25Z on the 26th, point 1): all four clouds of `ride.cjs` at 0.6, 0.5 and 0.45 of their size and by the star, today's page beside the law as it is and with less and less thin gas between the threads. No page, no speed: each cell looked at by itself.
 *   node Temp/nebula-near/haze.cjs [out=Temp/shots/near/haze] [jobs=4]     <out>/cloud-<n>.png: a column for each stop, a row for each law; and the numbers: the darkest fifth of the picture (its mean light, of 255), and fine edges (in 100 cells)
 * The law's own numbers changed, nothing else (`march.ts` NEARER): `gas`: so much of `between`, `least` and `dust`; `calm`; `sun`: and that gas only where a sun's light still is (by its share squared).
 */
const fs = require('node:fs'), path = require('node:path'), v8 = require('node:v8'), { spawn } = require('node:child_process'), { ride, truthOf } = require('./ride.cjs'), { ROOT, loader } = require('../nebula-body/world.cjs'), { png } = require('../NEBULAE/png.cjs');
const opt = Object.fromEntries(process.argv.slice(2).map((a) => a.split('='))), OUT = path.resolve(ROOT, opt.out ?? 'Temp/shots/near/haze'), [W, H] = [600, 323], M = 'nebula/march.ts', STOPS = [0.62, 0.52, 0.46];
const LAWS = [['as it is', 1, 0.5], ['a third of the gas', 1 / 3, 0.5], ['a third, near suns alone', 1 / 3, 0.5, true], ['a tenth', 0.1, 0.5], ['none', 0, 0.5], ['none, folds not calmed', 0, 0], ['a third near suns, folds not calmed', 1 / 3, 0, true]];
const text = fs.readFileSync(path.join(ROOT, 'app/lib/backdrops/starfieldplus/nebula/march.ts'), 'utf8'), own = (k) => Number(new RegExp(`\\n  ${k}: ([\\d.]+),`).exec(text)[1]);
const swapsOf = ([, gas, calm, sun]) => [...['between', 'least', 'dust'].map((k) => [M, `\n  ${k}: ${own(k)},`, `\n  ${k}: ${own(k) * gas},`]), [M, `\n  calm: ${own('calm')},`, `\n  calm: ${calm},`], ...(sun ? [[M, 'rim * (NEARER.least +', 'rim * near * near * (NEARER.least +'], [M, 'haze += (rim * NEARER.dust', 'haze += (rim * Math.max(0, Math.min(1, here[2])) ** 2 * NEARER.dust']] : [])];
const light = (q) => 0.3 * (q & 255) + 0.59 * ((q >>> 8) & 255) + 0.11 * ((q >>> 16) & 255);
function told(px) {
  const B = 6, l = [];
  let edges = 0;
  for (let j = 0; j + B <= H; j += B) for (let i = 0; i + B <= W; i += B) { let s = 0; for (let y = 0; y < B; y += 1) for (let x = 0; x < B; x += 1) s += light(px[(j + y) * W + i + x]); l.push(s / B / B); }
  for (let j = 0; j < H; j += 1) for (let i = 0; i + 2 < W; i += 1) if (Math.abs((px[j * W + i] & 255) - (px[j * W + i + 2] & 255)) > 40) edges += 1;
  l.sort((a, b) => a - b);
  const n = Math.floor(l.length / 5);
  return { dark: l.slice(0, n).reduce((a, b) => a + b, 0) / n, edges: (100 * edges) / ((W - 2) * H) };
}
const read = (f) => { const b = fs.readFileSync(f); return new Uint32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); };
const plain = (px, ground) => Uint32Array.from(px, (q) => ((q & 0xffffff) === 0 ? ground : q));
fs.mkdirSync(OUT, { recursive: true });
if (opt.scene !== undefined) {
  const got = [], g = opt.scene;
  let was = null;
  const one = (p, i) => ({ off: i.off, eye: p.eyeAt(), making: p.it.making, age: p.it.ageAt(p.hour()), on: [...p.it.on], inks: p.inks, ground: p.env.ground, px: plain(p.px, p.env.ground) });
  ride({ told: '0', galaxy: g, stop: 0.01, past: 999, rolls: { 0: 40, 1: 38, 2: 38, 3: 38 }[g], thin: 5, rest: 1.4 }, (p, i) => { if (got.length < 3 && i.off <= STOPS[got.length]) got.push(one(p, i)); was = [p, i]; });
  got.push(one(...was));
  fs.writeFileSync(path.join(OUT, `scene-${g}.v8`), v8.serialize(got));
  process.exit(0);
}
if (opt.law !== undefined) {
  const n = Number(opt.law), g = opt.of, L = loader(ROOT, swapsOf(LAWS[n]));
  v8.deserialize(fs.readFileSync(path.join(OUT, `scene-${g}.v8`))).forEach((s, k) => { const px = truthOf({ L, dark: false, inks: s.inks, it: { making: s.making, on: s.on, ageAt: () => s.age }, env: { w: W, h: H, ground: s.ground }, hour: () => 0, eyeAt: () => s.eye }); fs.writeFileSync(path.join(OUT, `${g}-${k}-${n}.px`), Buffer.from(px.buffer)); });
  process.exit(0);
}
(async () => {
  const run = async (jobs) => { const go = async () => { for (let j; (j = jobs.shift()) !== undefined; ) await new Promise((done, no) => spawn(process.execPath, [__filename, ...process.argv.slice(2), ...j], { stdio: 'inherit' }).on('exit', (c) => (c === 0 ? done() : no(new Error(j.join(' ')))))); }; await Promise.all(Array.from({ length: Number(opt.jobs ?? 4) }, go)); };
  const clouds = ['0', '1', '2', '3'];
  await run(clouds.filter((g) => !fs.existsSync(path.join(OUT, `scene-${g}.v8`))).map((g) => [`scene=${g}`]));
  await run(clouds.flatMap((g) => LAWS.map((_, n) => [`law=${n}`, `of=${g}`])).filter(([n, g]) => !fs.existsSync(path.join(OUT, `${g.slice(3)}-3-${n.slice(4)}.px`))));
  for (const g of clouds) {
    const scenes = v8.deserialize(fs.readFileSync(path.join(OUT, `scene-${g}.v8`))), rows = [['today\'s page', scenes.map((s) => s.px)], ...LAWS.map(([name], n) => [name, scenes.map((_, k) => read(path.join(OUT, `${g}-${k}-${n}.px`)))])];
    png(path.join(OUT, `cloud-${g}.png`), rows.flatMap((r) => r[1]), scenes.length, W, H, 1, scenes[0].ground);
    console.log(`\nCLOUD ${g}: ${scenes.map((s) => s.off.toFixed(2)).join(', ')} of its size off (the last by the star). Darkest fifth / fine edges`);
    for (const [name, pictures] of rows) console.log(`  ${name.padEnd(36)} ${pictures.map((px) => { const t = told(px); return `${t.dark.toFixed(1).padStart(5)} / ${t.edges.toFixed(1).padStart(4)}`; }).join('    ')}`);
  }
})().catch((e) => { console.error(e); process.exit(1); });
