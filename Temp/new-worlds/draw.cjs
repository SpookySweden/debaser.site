// NEW WORLDS' pictures: DROWNED, SALT and SHATTERED on the new ground, each beside the very world it would have been (the same body, the rule of its
// years taken out of planet.ts in memory). Drawn by Temp/terrain-readable/lib.cjs, the site's own ground code.
//   node Temp/new-worlds/draw.cjs strip out.png --id s203p0 [--sun 0.62] [--no-clouds] [--views 2.2,1.12,1.02,1.006] [--day|--all]
// (What this asks about is behind switches that are off: they are turned on in memory here, in every process it starts.)
{ const S = require('../terrain-bake2/loader.cjs'); S.switchOn(...S.KINDS_ON, 'READ.on'); }
const sharp = require('sharp');
const { load, fly, worldOf } = require('../terrain-readable/lib.cjs');
const { rgb } = require('../terrain-readable/film.cjs');
const YEARS = [['planet.ts', "if (isShattered(age, light, () => kindOf(body, light, roll))) return 'shattered';", ''], ['planet.ts', 'if (age > OLD) return agedKind(kindOf(body, light, roll));', '']];
const NEW = { drowned: 's199p0', salt: 's203p0', shattered: 's12p0' };
const label = (said, big = 34) => Buffer.from(`<svg width="${Math.round(said.length * big * 0.62) + 28}" height="${big + 20}"><rect width="100%" height="100%" fill="black"/><text x="14" y="${big + 4}" font-family="monospace" font-weight="bold" font-size="${big}" fill="white">${said}</text></svg>`);
/** One picture. */
function still(L, conf) {
  let px = null;
  fly(L, { path: 'still', frames: 1, ...conf }, (f) => { px = f.px.slice(); });
  return px;
}
module.exports = { YEARS, NEW, label, still };
if (require.main === module) (async () => {
  const args = process.argv.slice(3);
  const opt = (n, d) => { const i = args.indexOf('--' + n); return i < 0 ? d : args[i + 1]; };
  const id = opt('id', 's203p0');
  const S = Number(opt('scale', 2));
  const views = opt('views', '2.2,1.12,1.02,1.006').split(',').map(Number);
  const suns = opt('suns', '0.62,0.08,-0.5').split(',').map(Number);
  const [W, H] = [480, 270];
  const tries = JSON.parse(opt('plants', '[]'));
  const sides = tries.length > 0 ? [['NEW', load()], ['TRY', load({ plants: tries })]] : args.includes('--one') ? [['NEW', load()]] : [['NEW', load()], ['WOULD HAVE BEEN', load({ plants: YEARS })]];
  const parts = [];
  const over = opt('over') ? JSON.parse(opt('over')) : undefined;
  let row = 0;
  for (const sunHigh of suns) for (const away of views) {
    sides.forEach(([name, L], col) => {
      const at = { id, kind: worldOf(L, null, 0, id).w.kind };
      const px = still(L, { ...at, away, sunHigh, clouds: !args.includes('--no-clouds'), ...(over ? { over } : {}) });
      const [left, top] = [col * (W * S + 8), row * (H * S + 8)];
      parts.push({ input: rgb(px, W, H, S), raw: { width: W * S, height: H * S, channels: 3 }, left, top }, { input: label(`${at.kind} ${away} sun ${sunHigh}`, 22), left: left + 8, top: top + 8 });
    });
    row += 1;
  }
  await sharp({ create: { width: sides.length * (W * S + 8) - 8, height: row * (H * S + 8) - 8, channels: 3, background: '#fff' } }).composite(parts).png({ palette: true }).toFile(process.argv[2]);
})();
