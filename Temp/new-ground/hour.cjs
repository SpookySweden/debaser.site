// THE NEW GROUND, piece E: stills of any hour, to be looked at one by one at full size. Four at once.
//   node Temp/new-ground/hour.cjs outdir name=kind:nth:away:SUN[,SUN2][;MOON][@heat] ... [--ways new,D] [--size 480x270] [--zoom 4] [--side] [--skip 40] [--plant name]
// SUN: degrees over the horizon / degrees right of the way ahead [/ how bright / its heat] · MOON: degrees up / degrees right / how strong (1 a great full one). @heat: the first sun's (0 to 1; 0.4 is ours).
const { Worker, isMainThread, workerData } = require('node:worker_threads');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs'), path = require('node:path');
const args = process.argv.slice(2), opt = (n, d) => { const i = args.indexOf('--' + n); return i < 0 ? d : args[i + 1]; };
const px3 = (r, g, b) => ((255 << 24) | (b << 16) | (g << 8) | r) >>> 0, fine = (v) => { const l = Math.hypot(...v); return v.map((x) => x / l); };
/** A way so many degrees up and to the right of the way ahead, over the place `g`. */
const wayTo = ({ g, t, right }, high, side) => { const a = (high * Math.PI) / 180, b = (side * Math.PI) / 180; return fine(g.map((v, i) => v * Math.sin(a) + (t[i] * Math.cos(b) + right[i] * Math.sin(b)) * Math.cos(a))); };
/** The site's own colour for a sun of such heat: the light it sends, its strongest part whole. */
const inkOf = (L, heat) => { const l = L.HUE_SUN.lightOfHeat(heat), m = Math.max(...l); return px3(...l.map((v) => Math.round(L.HUE_SUN.un(v / m)))); };
/** What a flight is told of its lights at each picture (Temp/terrain-readable/lib.cjs, `suns`), from the text above; `at(n)` may move them. */
function lights(L, text) {
  const [rest, heat = '0.4'] = text.split('@'), [suns, moon] = rest.split(';'), all = suns.split(',').map((s) => s.split('/').map(Number)), m = moon?.split('/').map(Number);
  return { heat: Number(heat), sunInk: inkOf(L, Number(heat)), suns: (_n, p) => { const at = (s) => { const [x, y, z] = wayTo(p, s[0], s[1] ?? 30); return { x, y, z }; }, one = at(all[0]), two = all[1] && at(all[1]); return { first: [one.x, one.y, one.z], ...(two ? { second: { ...two, lit1: all[0][2] ?? 1, lit2: all[1][2] ?? 0.6, ink: inkOf(L, all[1][3] ?? 0.2), discs: [], suns: [{ ...two, ink: inkOf(L, all[1][3] ?? 0.2), lit: all[1][2] ?? 0.6, heat: all[1][3] ?? 0.2 }] } } : {}), nights: m ? [{ ...at(m), ink: px3(168, 192, 240), strength: m[2] ?? 1 }] : [] }; } };
}
/** The ground's code with the hour on (`new`), as D had it (`D`), or with a fault planted. */
function open(way, bare = false) { const { load } = require('../terrain-readable/lib.cjs'); const L = load({ bare, plants: require('./plants.cjs')[way] ?? [] }); L.FIN.READ.on = L.PAPER.on = true; L.GROUND.on = true; if (way === 'D') L.GROUND.hour = L.GROUND.bands = L.GROUND.shores = false; if (way === 'light') L.GROUND.bands = L.GROUND.shores = false; return L; }
/** One still. */
function still(L, { kind, nth, away, hour, W, H, skip = 40, over = null, clouds = false }, each) { const { heat, ...l } = lights(L, hour); require('../terrain-readable/lib.cjs').fly(L, { kind, nth: Number(nth), away: Number(away), W, H, clouds, path: 'drag', frames: 1, skip, over, turn: [0, { sunHeat: heat }], ...l }, each); }
module.exports = { lights, open, still, wayTo, inkOf };
if (require.main === module || !isMainThread && workerData?.jobs) {
  const [W, H] = opt('size', '480x270').split('x').map(Number), Z = Number(opt('zoom', 4)), ways = opt('ways', 'new').split(','), out = args[0], side = args.includes('--side');
  if (isMainThread) {
    fs.mkdirSync(out, { recursive: true });
    const jobs = args.slice(1).filter((a) => /^[^-].*=/.test(a));
    for (let k = 0; k < 4; k += 1) { const lot = jobs.filter((_, i) => i % 4 === k); if (lot.length) new Worker(__filename, { argv: args, workerData: { jobs: lot } }).on('error', (e) => { console.error(e); process.exitCode = 1; }); }
  } else {
    const png = (px, w, file) => execFileSync('ffmpeg', ['-y', '-v', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${w}x${H}`, '-i', '-', '-vf', `scale=${w * Z}:${H * Z}:flags=neighbor`, '-frames:v', '1', file], { input: Buffer.from(px.buffer) });
    const libs = ways.map((w) => open(w));
    for (const job of workerData.jobs) {
      const at = job.indexOf('='), [kind, nth, away, hour] = job.slice(at + 1).split(':'), name = job.slice(0, at);
      const got = libs.map((L) => { let px = null; still(L, { kind, nth, away, hour, W, H, skip: Number(opt('skip', 40)) }, (f) => { px = f.px.slice(); }); for (let i = 0; i < px.length; i += 1) if (px[i] === 0) px[i] = 0xff000000; return px; });
      if (side) { const w = W * got.length, all = new Uint32Array(w * H); got.forEach((px, n) => { for (let y = 0; y < H; y += 1) all.set(px.subarray(y * W, y * W + W), y * w + n * W); }); png(all, w, path.join(out, `${name}.png`)); }
      else got.forEach((px, n) => png(px, W, path.join(out, `${name}${ways.length > 1 ? '-' + ways[n].replace(/\W+/g, '-') : ''}.png`)));
    }
  }
}
