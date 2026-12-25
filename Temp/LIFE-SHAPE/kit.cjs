/* THE LIFE OF THE SHAPE, the bench: one cycle's round whole made once and kept (`kept/`, never committed), its points at a minute, and a picture of them from outside. */
'use strict';
const fs = require('node:fs'), path = require('node:path'), v8 = require('node:v8'), crypto = require('node:crypto'), view = require('../THE-VIEW/load.cjs');
const opt = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i < 0 ? d : process.argv[i + 1]; }, KEPT = path.join(__dirname, 'kept'), APP = path.join(__dirname, '../../app/lib/backdrops/cyclical'), t0 = Date.now(), say = (s) => console.log(`${((Date.now() - t0) / 1000).toFixed(1)} s  ${s}`);
const FILES = ['life-ripples.ts', 'life-block.ts', 'life-once.ts', 'life-cloth.ts', 'life-round-kernel.ts', 'web-ripples.ts', 'web-gather.ts', 'web-gather-kernel.ts', 'web-points.ts', 'web-points-fast.ts', 'web-points-kernel.ts', 'web-cloth.ts'];
/** The bench on the site's own files. `set`: numbers of `ROUND` and `CHART` changed for a try. */
function bench({ n = 480, set = {}, planted = null } = {}) {
  const e = view.engine(planted), lib = (f) => e.lib(`cyclical/${f}`), P = lib('life-ripples.ts'), C = lib('life-cloth.ts'), D = lib('life-dark.ts'), B = lib('life-block.ts'), K = lib('life-look.ts'), W = lib('web-paint.ts'); Object.assign(P.ROUND, set.round); Object.assign(C.CHART, set.chart);
  fs.mkdirSync(KEPT, { recursive: true }); const key = crypto.createHash('sha1').update(FILES.map((f) => { const at = path.join(APP, f), s = fs.readFileSync(at, 'utf8'); return planted === null ? s : planted(at, s); }).join() + JSON.stringify([n, P.ROUND, C.CHART])).digest('hex').slice(0, 10);
  const kept = (what, make) => { const f = path.join(KEPT, `${key}-${what}`); if (fs.existsSync(f)) return v8.deserialize(fs.readFileSync(f)); const t = Date.now(), got = make(); fs.writeFileSync(`${f}.${process.pid}`, v8.serialize(got)); fs.renameSync(`${f}.${process.pid}`, f); say(`${what} made in ${((Date.now() - t) / 1000).toFixed(1)} s`); return got; };
  /** The ripples, the centre, the map's piece in them, the pushes. */
  let round = null; const ripples = () => { if (round !== null) return round; const t = Date.now(); round = lib('life-once.ts').makeLife({ u: 0, n }); say(`made once: ${((Date.now() - t) / 1000).toFixed(1)} s; the block unlike by ${round.unlike.map((v) => v.toFixed(2)).join(', then ')}`); return round; };
  const points = (minute, more = {}, name = '') => kept(`points-${minute}${name}`, () => { const { r, pushes } = ripples(); return C.roundCloth(r, pushes, minute, more); });
  return { e, lib, P, C, D, B, K, W, n, ripples, points, kept, key };
}
module.exports = { bench, opt, say, view };
