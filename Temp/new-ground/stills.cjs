// THE NEW GROUND: stills to be looked at one by one, at full size (each cell four by four). Four at once.
//   node Temp/new-ground/stills.cjs outdir name=kind:nth:away[:sunHigh[:path:picture:seconds]] ... [--ways paper,A,new] [--size 480x270] [--zoom 4] [--side]
// `paper`: paper as it was; `A`: the net without B's light; `B`: without C's steps and dunes; `C`: without D's inks; `new`: all that is built; or a planted fault (plants.cjs). path trip: the film's own flight, at that picture (60 a second). --side: the ways side by side in one file.
const { Worker, isMainThread, workerData } = require('node:worker_threads');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs'), path = require('node:path');
const args = process.argv.slice(2), opt = (n, d) => { const i = args.indexOf('--' + n); return i < 0 ? d : args[i + 1]; };
const [W, H] = opt('size', '480x270').split('x').map(Number), Z = Number(opt('zoom', 4)), ways = opt('ways', 'new').split(','), out = args[0], side = args.includes('--side');
if (isMainThread) {
  fs.mkdirSync(out, { recursive: true });
  const jobs = args.slice(1).filter((a) => /^[^-].*=/.test(a)), lots = [0, 1, 2, 3].map((k) => jobs.filter((_, i) => i % 4 === k));
  for (const lot of lots) if (lot.length) new Worker(__filename, { argv: args, workerData: lot }).on('error', (e) => { console.error(e); process.exitCode = 1; });
} else {
  const { load, fly } = require('../terrain-readable/lib.cjs');
  const png = (px, w, file) => execFileSync('ffmpeg', ['-y', '-v', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${w}x${H}`, '-i', '-', '-vf', `scale=${w * Z}:${H * Z}:flags=neighbor`, '-frames:v', '1', file], { input: Buffer.from(px.buffer) });
  const libs = ways.map((way) => { const L = load({ plants: require('./plants.cjs')[way] ?? [] }); L.FIN.READ.on = L.PAPER.on = true; if (L.Air?.EVENING) L.Air.EVENING.on = false; /* (The sky that is live, not the new evening's, which waits for Luke.) */ if (way !== 'paper') L.GROUND.on = true; if (way === 'A') L.GROUND.light = false; if (way === 'B' || way === 'A') L.GROUND.great = L.GROUND.folds = L.GROUND.inks = false; if (way === 'C') L.GROUND.inks = false; return L; });
  for (const job of workerData) {
    const [name, spec] = job.split('='), [kind, nth, away, sun = '0.62', way = 'drag', at = '0', seconds = '10'] = spec.split(':');
    const got = libs.map((L) => {
      let px = null;
      const o = way === 'trip' ? { path: 'trip', frames: Number(seconds) * 60, upto: Number(at) + 1, every: 2, pace: 3 } : { path: 'drag', frames: 1, skip: 40 };
      fly(L, { kind, nth: Number(nth), away: Number(away), sunHigh: Number(sun), W, H, clouds: args.includes('--clouds'), ...o }, (f) => { px = f.px.slice(); });
      for (let i = 0; i < px.length; i += 1) if (px[i] === 0) px[i] = 0xff000000;
      return px;
    });
    if (side) {
      const w = W * got.length, all = new Uint32Array(w * H);
      got.forEach((px, n) => { for (let y = 0; y < H; y += 1) all.set(px.subarray(y * W, y * W + W), y * w + n * W); });
      png(all, w, path.join(out, `${name}.png`));
    } else got.forEach((px, n) => png(px, W, path.join(out, `${name}-${ways[n].replace(/\W+/g, '-')}.png`)));
  }
}
