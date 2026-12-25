// A string where the land is grown by rain too (grown/switch.ts), both ON: does what each says of a place still agree?  node Temp/reefs/with-rain.cjs out.png [--id s18p1] [--isle 1] [--aways 1.4,1.12,1.03,1.012] [--coast]
const D = require('./lib.cjs'), V = require('../land-by-rain/view.cjs'), sharp = require('sharp');
const { overString, overCoast } = require('./look.cjs');
const arg = (n, d) => { const i = process.argv.indexOf('--' + n); return i < 0 ? d : process.argv[i + 1]; };
(async () => {
  D.switchOn(true);
  const L = V.withLand(), id = arg('id', 's18p1'), { w } = V.bench.worldOf(L, null, 0, id), land = L.pieces.makeLand(w);
  land.world = L.pieces.whole(L.pieces.worldSteps(w));
  const over = process.argv.includes('--coast') ? overCoast(L, w) : overString(L, w, 0, Number(arg('isle', 1))), [W, H, S] = [480, 270, 2], parts = [];
  for (const [k, away] of arg('aways', '1.4,1.12,1.03,1.012').split(',').map(Number).entries()) {
    for (const n of L.live.wantedAt(over.g, away - 1, 1.6)) L.pieces.whole(L.pieces.pieceSteps(land, n));
    V.readBy(L, land);
    let px;
    V.bench.fly(L, { id, path: 'still', frames: 1, W, H, away, over, clouds: false }, (f) => { px = f.px.slice(); });
    parts.push({ input: V.rgb(px, W, H, S), raw: { width: W * S, height: H * S, channels: 3 }, left: (k % 2) * (W * S + 6), top: (k >> 1) * (H * S + 6) });
  }
  await sharp({ create: { width: 2 * W * S + 6, height: 2 * H * S + 6, channels: 3, background: '#fff' } }).composite(parts).png().toFile(process.argv[2]);
})();
