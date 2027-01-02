/* One galaxy of the web from among its suns, in line 0 or in line 1 (its number with one cause more: the number of the last galaxy the centre of its universe takes). node Temp/THROUGH/galaxy.cjs 0|1 <dir> */
'use strict';
const fs = require('node:fs'), path = require('node:path'), { stand } = require('../every-speck/kit.cjs'), { engine } = require('../SOUP-2/load.cjs');
const [line, out] = [Number(process.argv[2]), process.argv[3]], N = 420;
function causeOf() {
  const e = engine(), R = e.lib('cyclical/rails.ts'), G = e.lib('cyclical/galaxies.ts'), cycle = R.makeCycle(0, N), lives = R.patchRailsOf(cycle), centre = e.lib('cyclical/drawing-in.ts').heaviestOf(cycle);
  let last = -1;
  for (let i = 0; i < lives.swallow.length; i += 1) if (lives.owner[i] === centre && Number.isFinite(lives.swallow[i]) && (last < 0 || lives.swallow[i] > lives.swallow[last])) last = i;
  return G.patchSeed(0, N, last % G.PATCHES[0], Math.floor(last / G.PATCHES[0]));
}
const was = 'const seed = hash(CYCLICAL_SEED, 12, u, n, c, r);', cause = line === 0 ? 0 : causeOf();
const T = stand('middle', line === 0 ? {} : { lay: [['cyclical/galaxies.ts', was, `const seed = hash(hash(CYCLICAL_SEED, 12, u, n, c, r), ${cause});`]] });
T.off(3000, 60);
fs.writeFileSync(path.join(out, `line-${line}.raw`), T.shown());
console.log(JSON.stringify({ line, cause, dot: T.who.dot, number: T.g.seed ?? null, suns: T.g.systems.length, firstSun: [T.g.systems[0].x, T.g.systems[0].y, T.g.systems[0].z].map((v) => +v.toFixed(3)), lightYears: +T.far().toFixed(0) }));
