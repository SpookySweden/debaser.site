// A LANE'S BASE, AS IT WOULD BE TODAY. Three lanes hold their land, switched off, against the land from before they joined. LANDS TOGETHER 2 has since mended one thing for all of them, whatever is switched on: a water that has no part
// in the coarser land's sea is a pond (`onlySea` in grown/pieces.ts). `mended(dir)` puts just that into a base laid out in `dir`, so that whatever else differs is still the lane's own doing.
const fs = require('node:fs'), path = require('node:path'); const OWN = 'app/lib/backdrops/starfieldplus/terrain/grown/pieces.ts';
exports.mended = (dir) => {
  const now = fs.readFileSync(path.join(__dirname, '../..', OWN), 'utf8'), f = path.join(dir, OWN); let was = fs.readFileSync(f, 'utf8'); if (was.includes('onlySea(')) return;
  const call = now.match(/([^\n]*\n[^\n]*\n)  \/\/ \(LANDS TOGETHER 2: and a water[^\n]*\n(  if \(l > 1\) onlySea\([^\n]*\n)/), law = now.match(/const TODO = [^\n]*\n\/\*\* Of what a piece[^\n]*\nfunction onlySea[\s\S]*?\n\}\n/);
  if (call === null || law === null || was.split(call[1]).length !== 2) throw new Error('base.cjs: onlySea is no longer where it was');
  was = was.replace(call[1], () => call[1] + call[2]).replace("import { coarseOf } from './coarse';", "import { coarseOf, type Coarse } from './coarse';") + law[0]; fs.writeFileSync(f, was);
};
