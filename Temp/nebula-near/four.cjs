/*
 * FOUR CLOUDS: today beside new beside the truth on the way in AND out, one star-birth cloud in each of four galaxies (`ride.cjs` galaxy=0..3), so nothing about the look is said of one cloud alone.
 *   node Temp/nebula-near/four.cjs truth [clouds=0,1,2,3] [jobs=4]                     the truths, once (kept in Temp/shots/near/four/truth-<galaxy>-<hash>/; anew when march, volume or makers changes)
 *   node Temp/nebula-near/four.cjs page as=<name> [met=near,inside|none] [clouds=..] [cure=<swaps file>] [tree=<other tree>] [slow=1] [to=<last roll>]   the page's own ride at each stop
 *   node Temp/nebula-near/four.cjs told as=<name,name>                                the numbers side by side
 *   node Temp/nebula-near/four.cjs sheet as=<name,name> clouds=0 at=26,27 [big=1] [to=<name>] [cut=x,y,w,h]     Temp/shots/near/four/<to>.png: a row for each name, the truth last
 * Told of each stop: `other` (by blocks of 6 cells, share of the truth's light), `edges` (cells whose red is over 40 apart from the one two on), `red`, and `wash`: how much brighter than the truth the page is (of 255, the mean of the three dyes) in the blocks where the truth's cloud is dark and thick (it hides over 0.7 of what is behind, and is itself under 40).
 */
const { spawn } = require('node:child_process'), { createHash } = require('node:crypto'), fs = require('node:fs'), path = require('node:path');
const { ride, truthOf } = require('./ride.cjs'), { ROOT } = require('../nebula-body/world.cjs');
const [what, ...rest] = process.argv.slice(2), opt = Object.fromEntries(rest.map((a) => [a.slice(0, a.indexOf('=')), a.slice(a.indexOf('=') + 1)]));
const [W, H] = (opt.size ?? '600x323').split('x').map(Number), clouds = (opt.clouds ?? '0,1,2,3').split(',').map(Number), OUT = path.join(ROOT, 'Temp', 'shots', 'near', 'four');
/** The rolls in, and out (from 101 on): off 3.5, 2.8, 2.1, 1.6, 1.3, 1.0, 0.8, 0.6, 0.45, and the way out by 0.6, 0.8, 1.0, 1.35, 2.2, 3.5 as near as the wheel's stops come. */
const STOPS = { 0: [26, 27, 28, 29, 30, 31, 32, 33, 34], 1: [17, 18, 19, 20, 21, 22, 23, 24, 26, 33], 2: [15, 16, 17, 18, 19, 20, 22, 24, 33], 3: [15, 16, 17, 18, 20, 21, 23, 26, 33] }, LAST = { 0: 34, 1: 33, 2: 33, 3: 33 }, WAY_OUT = 13;
const way = (g) => ({ told: '0', galaxy: String(g), rolls: String(Math.min(LAST[g], Number(opt.to ?? 99))), stop: '0.3', past: '99', size: `${W}x${H}`, ...(opt.to ? {} : { out: String(WAY_OUT) }) });
const law = createHash('sha256').update(JSON.stringify([STOPS, WAY_OUT, W, H, ...['march.ts', 'volume.ts', 'makers.ts'].map((f) => fs.readFileSync(path.join(opt.law ?? ROOT, 'app/lib/backdrops/starfieldplus/nebula', f), 'utf8'))])).digest('hex').slice(0, 8);
const dirOf = (g) => opt.truths ? path.join(opt.truths, `truth-${g}`) : path.join(OUT, `truth-${g}-${law}`), wants = (g, n) => STOPS[g].includes(n) || n > 100;
const read = (f) => { const b = fs.readFileSync(f); return new Uint32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); };
/** (Only where the truth's own cloud stands, blocks where it hides over half of what is behind it: far out all the rest of the screen is the galaxy's, which the truth has none of.) */
function told(px, truth) {
  const B = 6, across = Math.floor(W / B), mine = (i, j) => truth.hides[Math.min(Math.floor(H / B) - 1, Math.floor(j / B)) * across + Math.min(across - 1, Math.floor(i / B))] >= 0.5;
  let [edges, red, n, wash, dark, other, all] = [0, 0, 0, 0, 0, 0, 0];
  for (let j = 0, k = 0; j + B <= H; j += B) for (let i = 0; i + B <= W; i += B, k += 1) {
    if (truth.hides[k] < 0.5) continue;
    const s = [0, 0, 0], t = [0, 0, 0];
    for (let y = 0; y < B; y += 1) for (let x = 0; x < B; x += 1) { const o = (j + y) * W + i + x; for (let c = 0; c < 3; c += 1) { s[c] += (px[o] >>> (8 * c)) & 255; t[c] += (truth.px[o] >>> (8 * c)) & 255; } }
    for (let c = 0; c < 3; c += 1) { other += Math.abs(s[c] - t[c]); all += t[c]; }
    const its = (t[0] + t[1] + t[2]) / 108;
    if (truth.hides[k] >= 0.7 && its <= 40) { dark += 1; wash += (s[0] + s[1] + s[2]) / 108 - its; }
  }
  for (let j = 0; j < H; j += 1) for (let i = 0; i + 2 < W; i += 1) { if (!mine(i, j)) continue; const q = px[j * W + i]; n += 1; if (Math.abs((q & 255) - (px[j * W + i + 2] & 255)) > 40) edges += 1; if ((q & 255) - Math.max((q >>> 8) & 255, (q >>> 16) & 255) > 60) red += 1; }
  return { other: (100 * other) / all, edges: (100 * edges) / n, red: (100 * red) / n, wash: dark === 0 ? 0 : wash / dark };
}
const trueOf = (g, n) => { const f = path.join(dirOf(g), String(n)); if (!fs.existsSync(`${f}.px`)) return null; return { px: read(`${f}.px`), ...JSON.parse(fs.readFileSync(`${f}.json`, 'utf8')) }; };
async function many(jobs, hands) { const go = async () => { for (let j; (j = jobs.shift()) !== undefined; ) await new Promise((done) => spawn(process.execPath, [__filename, ...process.argv.slice(2), ...j], { stdio: 'inherit' }).on('exit', (c) => { if (c !== 0) process.exitCode = 1; done(); })); }; await Promise.all(Array.from({ length: hands }, go)); }
if ((what === 'truth' || what === 'page') && opt.g === undefined) {
  const parts = what === 'truth' ? 4 : 1, jobs = clouds.flatMap((g) => Array.from({ length: parts }, (_, k) => [`g=${g}`, `part=${k}/${parts}`]));
  for (const g of clouds) fs.mkdirSync(dirOf(g), { recursive: true });
  void many(what === 'truth' ? jobs.filter((j) => !(fs.existsSync(path.join(dirOf(Number(j[0].slice(2))), 'done')))) : jobs, Number(opt.jobs ?? 4)).then(() => { if (what === 'truth' && !process.exitCode) for (const g of clouds) fs.writeFileSync(path.join(dirOf(g), 'done'), ''); });
} else if (what === 'truth') {
  const g = Number(opt.g), [k, of] = opt.part.split('/').map(Number);
  let nth = -1;
  ride({ ...way(g), blind: '1' }, (p, i) => {
    if (!wants(g, i.n) || (nth += 1) % of !== k || fs.existsSync(path.join(dirOf(g), `${i.n}.px`))) return;
    const px = truthOf(p), hides = truthOf.hides(p);
    fs.writeFileSync(path.join(dirOf(g), `${i.n}.json`), JSON.stringify({ off: i.off, eye: p.eyeAt(), hides }));
    fs.writeFileSync(path.join(dirOf(g), `${i.n}.px`), Buffer.from(px.buffer));
  });
  process.exit(0);
} else if (what === 'scene') {
  // (What a stop is made of, to look at it by itself: `look-at.cjs`.)
  const g = Number(opt.clouds ?? 0), all = {};
  ride({ ...way(g), blind: '1' }, (p, i) => { if (wants(g, i.n)) all[i.n] = { off: i.off, eye: p.eyeAt(), making: p.it.making, name: p.it.name, size: p.it.size, age: p.it.ageAt(p.hour()), on: [...p.it.on], inks: p.inks, ground: p.env.ground }; });
  fs.writeFileSync(path.join(dirOf(g), 'scene.v8'), require('node:v8').serialize(all));
  process.exit(0);
} else if (what === 'page') {
  const g = Number(opt.g), rows = [], film = [], from = Date.now(), met = opt.met ?? 'near,inside';
  ride({ ...way(g), thin: 5, met: met === 'none' ? '' : met, ...(opt.slow ? { slow: opt.slow } : {}), ...(opt.tree ? { tree: path.resolve(opt.tree) } : {}), swaps: opt.cure ? require(path.resolve(opt.cure)) : [] }, (p, i) => {
    const t = wants(g, i.n) ? trueOf(g, i.n) : null;
    if (t === null) return;
    const eye = p.eyeAt(), px = Uint32Array.from(p.px, (q) => ((q & 0xffffff) === 0 ? p.env.ground : q));
    if (Math.hypot(eye.x - t.eye.x, eye.y - t.eye.y, eye.z - t.eye.z) > 1e-4) throw new Error(`cloud ${g}, roll ${i.n}: another place than the truth's`);
    rows.push({ n: i.n, off: i.off, stages: i.stages }); film.push(Buffer.from(px.buffer));
  });
  fs.writeFileSync(path.join(dirOf(g), `${opt.as}.json`), JSON.stringify(rows)); fs.writeFileSync(path.join(dirOf(g), `${opt.as}.rgb`), Buffer.concat(film));
  console.log(`${opt.as}, cloud ${g}: ${rows.length} stops in ${((Date.now() - from) / 1000).toFixed(0)} s`);
  process.exit(0);
} else if (what === 'told') {
  const names = opt.as.split(',');
  for (const g of clouds) {
    const truths = {}, all = names.map((n) => { const rows = JSON.parse(fs.readFileSync(path.join(dirOf(g), `${n}.json`), 'utf8')), film = read(path.join(dirOf(g), `${n}.rgb`)); return rows.map((r, k) => { const t = (truths[r.n] ??= trueOf(g, r.n)), its = (t.its ??= told(t.px, t)); return { ...r, ...told(film.subarray(k * W * H, (k + 1) * W * H), t), truthEdges: its.edges, truthRed: its.red }; }); });
    console.log(`\nCLOUD ${g}      ${names.map((n) => n.padEnd(27)).join('| ')}\n roll  off  ${names.map(() => 'other edges red   wash      ').join('| ')}| truth edges, red`);
    for (const r of all[0]) { const them = all.map((a) => a.find((q) => q.n === r.n)); console.log(`${String(r.n).padStart(5)} ${r.off.toFixed(2)}  ${them.map((q) => (q === undefined ? '-'.padEnd(27) : `${q.other.toFixed(0).padStart(4)}% ${q.edges.toFixed(1).padStart(4)} ${q.red.toFixed(1).padStart(4)}  ${q.wash.toFixed(1).padStart(5)}      `)).join('| ')}| ${r.truthEdges.toFixed(1).padStart(4)} ${r.truthRed.toFixed(1).padStart(4)}`); }
    console.log(`       mean ${all.map((a) => { const m = (f) => a.reduce((s, r) => s + f(r), 0) / a.length; return `${m((r) => r.other).toFixed(1).padStart(4)}% ${m((r) => r.edges).toFixed(1).padStart(4)} ${m((r) => r.red).toFixed(1).padStart(4)}  ${m((r) => r.wash).toFixed(1).padStart(5)}      `; }).join('| ')}`);
  }
} else if (what === 'sheet') {
  const names = (opt.as ?? '').split(',').filter(Boolean), g = clouds[0], at = opt.at.split(',').map(Number), cut = (opt.cut ?? `0,0,${W},${H}`).split(',').map(Number), cards = [], crop = (px) => { const o = new Uint32Array(cut[2] * cut[3]); for (let j = 0; j < cut[3]; j += 1) for (let i = 0; i < cut[2]; i += 1) o[j * cut[2] + i] = px[(j + cut[1]) * W + i + cut[0]]; return o; };
  for (const n of names) { const all = JSON.parse(fs.readFileSync(path.join(dirOf(g), `${n}.json`), 'utf8')), f = read(path.join(dirOf(g), `${n}.rgb`)); for (const a of at) { const k = all.findIndex((r) => r.n === a); cards.push(crop(f.subarray(k * W * H, (k + 1) * W * H))); } }
  for (const a of at) cards.push(crop(read(path.join(dirOf(g), `${a}.px`))));
  require('../NEBULAE/png.cjs').png(path.join(OUT, `${opt.to ?? 'sheet'}.png`), cards, at.length, cut[2], cut[3], Number(opt.big ?? 1), 0xff202020);
}
