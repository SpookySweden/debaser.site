// SINGLE MOMENTS OF THE FILM, by the film's own ride (`ride.cjs`), as stills of 600 x 323 shown two for one. Drawn from the third second on (near clouds come by the sixth, and what stands there hangs on how one came), or a second and a half before the first of them if that is sooner: the film's cells.
//   node Temp/gas-way/moments.cjs <out folder> <seconds, by commas: 7.4,16.6> [k p] [--raw: each as cells too, 600 x 323 x 4 bytes]
setTimeout(() => process.exit(3), 170_000).unref();
require('./quick.cjs');
const fs = require('node:fs'), path = require('node:path'), P = require('./page.cjs'), { ride, W, H } = require('./ride.cjs'), { kit, WAY, K } = P, args = process.argv.slice(2), raw = args.includes('--raw'), [out, when, k = '7', p = '3'] = args.filter((a) => !a.startsWith('--'));
const want = when.split(',').map((s) => Math.round(+s * 30)).sort((a, b) => a - b), from = Math.min(90, want[0] - 45);
fs.mkdirSync(out, { recursive: true });
ride(P, { k: +k, p: +p, to: want[want.length - 1] + 1, draw: (f) => f >= from, see: async (f, px, state) => {
  if (!want.includes(f)) return;
  const at = Array.from(px, (v) => (v === 0 ? kit.ground : v)), file = path.join(out, `t${(f / 30).toFixed(f % 3 ? 2 : 1)}`);
  await K.png(at, W, H, `${file}.png`, 2); if (raw) fs.writeFileSync(`${file}.raw`, Buffer.from(Uint32Array.from(at).buffer));
  console.log(`${file}.png  zoom ${state.visit.shown.toFixed(4)}  height ${((state.visit.under ?? NaN) / WAY.DEEP).toFixed(2)} of the decks' depth`);
} }).then(() => process.exit(0));
