// A sheet of stills: a row a world, a column a height.  node Temp/terrain-readable/sheet.cjs out.png --worlds ice:0,temperate:0 --aways 2.2,1.3,1.05,1.012 [--rev X] [--sun .62] [--scale 1]
const sharp = require('sharp');
const { load, fly } = require('./lib.cjs');
const { rgb } = require('./film.cjs');
const args = process.argv.slice(2);
const opt = (n, d) => { const i = args.indexOf('--' + n); return i < 0 ? d : args[i + 1]; };
(async () => {
  const worlds = opt('worlds', 'ice:0,temperate:0,desert:0,airless:0').split(',');
  const aways = opt('aways', '2.2,1.3,1.05,1.012').split(',').map(Number);
  const revs = opt('revs', opt('rev', 'now')).split(',');
  const S = Number(opt('scale', 1));
  const [W, H] = [480, 270];
  const parts = [];
  let row = 0;
  for (const spec of worlds) for (const rev of revs) {
    const L = load({ rev: rev === 'now' ? undefined : rev });
    const [kind, nth] = spec.split(':');
    for (let c = 0; c < aways.length; c += 1) {
      let last = null;
      fly(L, { kind, nth: Number(nth ?? 0), path: 'still', away: aways[c], frames: 1, sunHigh: Number(opt('sun', 0.62)), clouds: !args.includes('--no-clouds'), white: !args.includes('--no-white'), step: Number(opt('step', 0)) }, (f) => { last = f.px.slice(); });
      parts.push({ input: rgb(last, W, H, S), raw: { width: W * S, height: H * S, channels: 3 }, left: c * (W * S + 4), top: row * (H * S + 4) });
    }
    row += 1;
  }
  await sharp({ create: { width: aways.length * (W * S + 4), height: row * (H * S + 4), channels: 3, background: '#fff' } }).composite(parts).png().toFile(args[0]);
})();
