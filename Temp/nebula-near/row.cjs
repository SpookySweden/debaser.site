/*
 * THE PAGE AGAINST THE TRUTH, still by still, on the way into the cloud of `ride.cjs`: how much other it is than the truth of this stop (by blocks of 6 cells) and than that of the stop before, how much of the truth's fine edges it has (a cell whose red is over 40 of 255 apart from the one two cells on), its red, how much of the clear dust.
 *   node Temp/nebula-near/row.cjs truth [rolls=27-38] [every=..]           the truths, on all the computer's hands; kept in Temp/shots/near/truth-<...>/ (some minutes, once; made anew when march.ts has changed)
 *   node Temp/nebula-near/row.cjs page as=<name> [cure=<swaps file>] [tree=<other tree>] [every=..]   the page's own ride beside them; writes <name>.json and <name>.rgb there
 *   node Temp/nebula-near/row.cjs sheet as=<name,name> [n=28,30]            Temp/shots/near/row.png: truth, then each
 */
const { spawn } = require('node:child_process'), { createHash } = require('node:crypto'), fs = require('node:fs'), os = require('node:os'), path = require('node:path');
const { ride, truthOf } = require('./ride.cjs'), { ROOT } = require('../nebula-body/world.cjs'), { png } = require('../NEBULAE/png.cjs');
const [what, ...rest] = process.argv.slice(2), opt = Object.fromEntries(rest.map((a) => a.split('=')));
const [n0, n1] = (opt.rolls ?? '27-38').split('-').map(Number), [W, H] = [600, 323], way = { told: '0', ...(opt.every ? { every: opt.every } : {}), ...(opt.cloud ? { cloud: opt.cloud } : {}), ...(opt.galaxy ? { galaxy: opt.galaxy } : {}), ...(opt.kind ? { kind: opt.kind } : {}), ...(opt.stop ? { stop: opt.stop } : {}), ...(opt.rest ? { rest: opt.rest, rests: 3 } : {}) };
const ways = createHash('sha256').update(JSON.stringify([way, ...['march.ts', 'volume.ts', 'makers.ts', 'air.ts'].map((f) => fs.readFileSync(path.join(ROOT, 'app/lib/backdrops/starfieldplus/nebula', f), 'utf8'))])).digest('hex').slice(0, 8);
const OUT = path.join(ROOT, 'Temp', 'shots', 'near'), DIR = opt.truths ?? path.join(OUT, `truth-${ways}`);
/** What a picture is by blocks, its fine edges and its red (shares of the cells). */
function told(px) {
  const B = 6, light = [];
  let [edges, red, n] = [0, 0, 0];
  for (let j = 0; j + B <= H; j += B) for (let i = 0; i + B <= W; i += B) { const s = [0, 0, 0]; for (let y = 0; y < B; y += 1) for (let x = 0; x < B; x += 1) { const q = px[(j + y) * W + i + x]; s[0] += q & 255; s[1] += (q >>> 8) & 255; s[2] += (q >>> 16) & 255; } light.push(...s); }
  for (let j = 0; j < H; j += 1) for (let i = 0; i + 2 < W; i += 1) { const q = px[j * W + i]; n += 1; if (Math.abs((q & 255) - (px[j * W + i + 2] & 255)) > 40) edges += 1; if ((q & 255) - Math.max((q >>> 8) & 255, (q >>> 16) & 255) > 60) red += 1; }
  return { light, edges: (100 * edges) / n, red: (100 * red) / n };
}
const apart = (a, b) => (100 * a.reduce((n, q, k) => n + Math.abs(q - b[k]), 0)) / b.reduce((n, q) => n + q, 0);
const read = (f) => { const b = fs.readFileSync(f); return new Uint32Array(b.buffer, b.byteOffset, b.length / 4); };
if (what === 'truth' && opt.part === undefined) {
  fs.mkdirSync(DIR, { recursive: true });
  const hands = Number(opt.hands ?? os.cpus().length);
  let left = hands;
  for (let k = 0; k < hands; k += 1) spawn(process.execPath, [__filename, ...process.argv.slice(2), `part=${k}/${hands}`], { stdio: 'inherit' }).on('exit', (c) => { if (c !== 0) process.exitCode = 1; if ((left -= 1) === 0) console.log(`truths in ${DIR}`); });
} else if (what === 'truth') {
  const [k, of] = opt.part.split('/').map(Number);
  ride({ ...way, blind: '1' }, (p, i) => {
    if (i.n < n0 || i.n > n1 || i.n % of !== k || fs.existsSync(path.join(DIR, `${i.n}.px`))) return;
    const px = truthOf(p);
    fs.writeFileSync(path.join(DIR, `${i.n}.json`), JSON.stringify({ off: i.off, eye: p.eyeAt() }));
    fs.writeFileSync(path.join(DIR, `${i.n}.px`), Buffer.from(px.buffer));
  });
  process.exit(0);
} else if (what === 'page') {
  const rows = [], film = [];
  let was = null, from = Date.now();
  const took = [];
  ride({ ...way, thin: opt.thin ?? 5, ...(opt.last ? { rolls: opt.last } : {}), met: opt.met ?? 'near,inside', ...(opt.slow ? { slow: opt.slow } : {}), ...(opt.tree ? { tree: path.resolve(opt.tree) } : {}), swaps: opt.cure ? require(path.resolve(opt.cure)) : [], clock: (ms) => took.push(ms) }, (p, i) => {
    const f = path.join(DIR, `${i.n}.px`);
    if (!fs.existsSync(f)) return;
    const eye = p.eyeAt(), its = JSON.parse(fs.readFileSync(path.join(DIR, `${i.n}.json`), 'utf8')), px = Uint32Array.from(p.px, (q) => ((q & 0xffffff) === 0 ? p.env.ground : q)), [a, b] = [told(px), told(read(f))];
    if (Math.hypot(eye.x - its.eye.x, eye.y - its.eye.y, eye.z - its.eye.z) > 1e-4) throw new Error(`roll ${i.n}: another place than the truth's`);
    const r = { n: i.n, off: i.off, other: apart(a.light, b.light), before: was === null ? null : apart(a.light, was.light), edges: a.edges, truthEdges: b.edges, red: a.red, truthRed: b.red, stages: i.stages };
    rows.push(r); film.push(Buffer.from(px.buffer)); was = b;
    console.log(`${i.n}: ${i.off.toFixed(2)} off | other ${r.other.toFixed(0)}%${r.before === null ? '' : `, than the stop before ${r.before.toFixed(0)}%${r.before < r.other ? ' <- NEARER TO THAT' : ''}`} | edges ${r.edges.toFixed(1)} of ${r.truthEdges.toFixed(1)} | red ${r.red.toFixed(1)} of ${r.truthRed.toFixed(1)} | ${i.stages}`);
  });
  const mean = (f) => rows.reduce((s, r) => s + f(r), 0) / rows.length;
  console.log(`${opt.as}: other ${mean((r) => r.other).toFixed(1)}%, edges ${(100 * mean((r) => r.edges / r.truthEdges)).toFixed(0)}% of the truth's, nearer to the stop before ${rows.filter((r) => r.before !== null && r.before < r.other).length} of ${rows.length - 1}; ${((Date.now() - from) / 1000).toFixed(0)} s`);
  if (opt.as) { fs.writeFileSync(path.join(DIR, `${opt.as}.json`), JSON.stringify(rows)); fs.writeFileSync(path.join(DIR, `${opt.as}.rgb`), Buffer.concat(film)); }
  process.exit(0);
} else if (what === 'sheet') {
  const names = opt.as.split(','), all = JSON.parse(fs.readFileSync(path.join(DIR, `${names[0]}.json`), 'utf8')).map((r) => r.n), want = opt.n ? opt.n.split(',').map(Number) : all, cards = want.map((n) => read(path.join(DIR, `${n}.px`)));
  for (const name of names) { const f = read(path.join(DIR, `${name}.rgb`)); for (const n of want) cards.push(f.slice(all.indexOf(n) * W * H, (all.indexOf(n) + 1) * W * H)); }
  const flip = opt.down === '1' ? want.flatMap((_, k) => [0, ...names.map((_q, m) => m + 1)].map((m) => cards[m * want.length + k])) : cards;
  png(path.join(OUT, `${opt.to ?? 'row'}.png`), flip, opt.down === '1' ? names.length + 1 : want.length, W, H, Number(opt.big ?? 1), 0xff202020);
}
