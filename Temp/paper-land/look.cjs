// PAPER LAND's stills: many views in one run, several at once.  node Temp/paper-land/look.cjs outdir kind:nth:away[:path[:sun]] ... [--off] [--clouds] [--W 480]
const { Worker, isMainThread, workerData } = require('node:worker_threads');
const path = require('node:path');
if (isMainThread) {
  const args = process.argv.slice(2);
  const flags = args.filter((a) => a.startsWith('--'));
  const [dir, ...views] = args.filter((a) => !a.startsWith('--'));
  require('node:fs').mkdirSync(dir, { recursive: true });
  for (let n = 0; n < Math.min(4, views.length); n += 1) new Worker(__filename, { workerData: { dir, flags, views: views.filter((_, k) => k % 4 === n) } }).on('error', (e) => { console.error(e); process.exit(1); });
} else {
  const { load, fly } = require('../terrain-readable/lib.cjs');
  const sharp = require('sharp');
  const { rgb } = require('../terrain-readable/film.cjs');
  const { dir, flags, views } = workerData;
  const L = load(process.env.REV ? { rev: process.env.REV } : {});
  L.FIN.READ.on = true;
  L.PAPER.on = !flags.includes('--off');
  (async () => {
    for (const view of views) {
      const [kind, nth, away, way = 'still', sun = '0.62', skip = '0'] = view.split(':');
      let px = null;
      fly(L, { kind, nth: Number(nth), away: Number(away), path: way, frames: 1, skip: Number(skip), clouds: flags.includes('--clouds'), sunHigh: Number(sun) }, (f) => { px = f.px.slice(); });
      await sharp(rgb(px, 480, 270, 4), { raw: { width: 1920, height: 1080, channels: 3 } }).png().toFile(path.join(dir, `${view.replaceAll(':', '_')}${flags.includes('--off') ? '-off' : ''}.png`));
    }
  })();
}
