/*
 * THE FOLDS WITHIN, truths only (FEEDBACK, 00:45Z and 00:47Z on the 26th, NEBULA FOLDS): the four clouds and stops of `haze.cjs`, a tenth of the thin gas in every row, today's page beside the folds calmed and not, their light brought back, and light through the rims.
 *   node Temp/nebula-near/folds.cjs mean                                    the one number for each calm (`march.ts` NEARER.spent): half the logarithm of by how much the hollow's light grows with the folds, over that with calm 0.5
 *   node Temp/nebula-near/folds.cjs [out=Temp/shots/near/folds] [jobs=4] [laws=1,5] [clouds=3]     cloud-<n>.png and the numbers: darkest fifth / brightest fifth / fine edges
 *   node Temp/nebula-near/folds.cjs as=is out=<folder>       the law as it is built, one row beside today
 *   (scenes as `haze.cjs` makes them: anew after a change to anything but the law.)
 */
const fs = require('node:fs'), path = require('node:path'), v8 = require('node:v8'), { spawn } = require('node:child_process'), { truthOf } = require('./ride.cjs'), { ROOT, loader } = require('../nebula-body/world.cjs'), { png } = require('../NEBULAE/png.cjs');
const opt = Object.fromEntries(process.argv.slice(2).map((a) => a.split('='))), OUT = path.resolve(ROOT, opt.out ?? 'Temp/shots/near/folds'), SCENES = path.join(ROOT, 'Temp/shots/near/haze'), [W, H] = [600, 323], M = 'nebula/march.ts';
/** By how much (its logarithm) the light of the hollow grows with the folds left stronger: over the folds' own block, read as `march.ts` reads it from a middling way off. */
function meanOf(calm) {
  const F = loader(ROOT).of('starfieldplus/nebula/folds.ts'), t = F.foldsTable(), at = (x, y, z) => F.foldsAt(t, x, y, z) - 0.5;
  let [seed, a, b] = [7, 0, 0];
  const dice = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  for (let n = 0; n < 300000; n += 1) {
    const [x, y, z] = [dice() * 2 - 1, dice() * 2 - 1, dice() * 2 - 1];
    const f = at(x * 0.52 + 0.31, y * 0.52 + 0.77, z * 0.52 + 0.13) * 0.6 + at((0.36 * x + 0.48 * y - 0.8 * z) * 2.1, (-0.8 * x + 0.6 * y) * 2.1 + 0.4, (0.48 * x + 0.64 * y + 0.6 * z) * 2.1 + 0.2) * 0.4 + 0.55 * 0.3 * at((0.6 * x + 0.8 * z) * 7.7 + 0.5, y * 7.7 + 0.1, (0.6 * z - 0.8 * x) * 7.7 + 0.8);
    a += Math.exp(14 * (1 - calm) * f);
    b += Math.exp(7 * f);
  }
  return Math.log(a / b) / 2;
}
const LAWS = process.argv.includes('as=is') ? [['as built', null]] : [['calm 0.5 (built now)', 0.5, 0, 0], ['calm 0, light brought back', 0, 1, 0], ['calm 0.25, light brought back', 0.25, 1, 0], ['calm 0, half that light', 0, 1, 0, Math.log(2) / 2], ['calm 0, light back, light through the rims', 0, 1, 1], ['the same, only half the light brought back', 0, 1, 1, -0.556]];
if (process.argv[2] === 'mean') { for (const c of [0, 0.25, 0.5]) console.log(`calm ${c}: ${meanOf(c).toFixed(3)}`); process.exit(0); }
const text = fs.readFileSync(path.join(ROOT, 'app/lib/backdrops/starfieldplus', M), 'utf8'), own = (k) => new RegExp(`\n  ${k}: [\\d.]+,`).exec(text)[0], swap = (k, v) => [M, own(k), `\n  ${k}: ${v},`];
const swapsOf = (law) => (law[1] === null ? [] : swapsFor(law)), swapsFor = ([, calm, back, rims, more = 0]) => [swap('calm', calm), swap('spent', (back ? meanOf(calm) : 0) + more), swap('rims', rims)];
const light = (q) => 0.3 * (q & 255) + 0.59 * ((q >>> 8) & 255) + 0.11 * ((q >>> 16) & 255);
function told(px) {
  const B = 6, l = [];
  let edges = 0;
  for (let j = 0; j + B <= H; j += B) for (let i = 0; i + B <= W; i += B) { let s = 0; for (let y = 0; y < B; y += 1) for (let x = 0; x < B; x += 1) s += light(px[(j + y) * W + i + x]); l.push(s / B / B); }
  for (let j = 0; j < H; j += 1) for (let i = 0; i + 2 < W; i += 1) if (Math.abs((px[j * W + i] & 255) - (px[j * W + i + 2] & 255)) > 40) edges += 1;
  l.sort((a, b) => a - b);
  const n = Math.floor(l.length / 5), mean = (q) => q.reduce((a, b) => a + b, 0) / q.length;
  return [mean(l.slice(0, n)), mean(l.slice(-n)), (100 * edges) / ((W - 2) * H)];
}
const read = (f) => { const b = fs.readFileSync(f); return new Uint32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); };
const scenesOf = (g) => v8.deserialize(fs.readFileSync(path.join(SCENES, `scene-${g}.v8`)));
fs.mkdirSync(OUT, { recursive: true });
if (opt.law !== undefined) {
  const n = Number(opt.law), g = opt.of, L = loader(ROOT, swapsOf(LAWS[n]));
  scenesOf(g).forEach((s, k) => { const px = truthOf({ L, dark: false, inks: s.inks, it: { making: s.making, on: s.on, ageAt: () => s.age }, env: { w: W, h: H, ground: s.ground }, hour: () => 0, eyeAt: () => s.eye }); fs.writeFileSync(path.join(OUT, `${g}-${k}-${n}.px`), Buffer.from(px.buffer)); });
  process.exit(0);
}
(async () => {
  const jobs = [], clouds = (opt.clouds ?? '0,1,2,3').split(','), laws = opt.laws === undefined ? LAWS.map((_, n) => n) : opt.laws.split(',').map(Number);
  if (opt.told !== '1') for (const n of laws) for (const g of clouds) jobs.push([`law=${n}`, `of=${g}`]);
  const go = async () => { for (let j; (j = jobs.shift()) !== undefined; ) await new Promise((done, no) => spawn(process.execPath, [__filename, ...process.argv.slice(2), ...j], { stdio: 'inherit' }).on('exit', (c) => (c === 0 ? done() : no(new Error(j.join(' ')))))); };
  await Promise.all(Array.from({ length: Number(opt.jobs ?? 4) }, go));
  for (const g of clouds) {
    const scenes = scenesOf(g), rows = [['today\'s page', scenes.map((s) => s.px)], ...LAWS.map(([name], n) => [name, n]).filter(([, n]) => fs.existsSync(path.join(OUT, `${g}-3-${n}.px`))).map(([name, n]) => [name, scenes.map((_, k) => read(path.join(OUT, `${g}-${k}-${n}.px`)))])], file = path.join(OUT, `cloud-${g}`);
    png(`${file}.png`, rows.flatMap((r) => r[1]), scenes.length, W, H, 1, scenes[0].ground);
    fs.writeFileSync(`${file}.json`, JSON.stringify({ rows: rows.map((r) => r[0]), offs: scenes.map((s) => s.off) }));
    console.log(`\nCLOUD ${g}: ${scenes.map((s) => s.off.toFixed(2)).join(', ')} of its size off (the last by the star). Darkest fifth / brightest fifth / fine edges`);
    for (const [name, pictures] of rows) console.log(`  ${name.padEnd(44)} ${pictures.map((px) => told(px).map((q) => q.toFixed(1).padStart(5)).join(' /')).join('    ')}`);
  }
})().catch((e) => { console.error(e); process.exit(1); });
