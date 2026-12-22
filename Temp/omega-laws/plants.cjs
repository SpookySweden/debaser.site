/*
 * THE LAWS' own proof (`node Temp/check-omega-laws.cjs --plants`, or `--plants 0,3`): each law broken on purpose in the script the BROWSER is given,
 * never in a file, on cells that hold today. Every one must turn red, or the law could be broken and nobody told.
 */
const swap = (find, put) => (source) => {
  const out = source.replace(find, put);
  if (out !== source) module.exports.done = true;
  return out;
};
const PLANTS = [
  { law: 'near', what: "a far galaxy as large as it was (Luke's picture)", only: '0.45/burning/world/near', put: swap('Math.min(SMALL.cells, g.long * focal * look.grow)', '(g.long * 3.2 * focal * look.grow)') },
  { law: 'before', what: 'far galaxies in the sky before any galaxy is lit', only: '0.05/unlit/world/before', put: swap(/galaxies: smooth\(HOURS\.suns, HOURS\.lit, at\)/, 'galaxies: 1') },
  { law: 'before', what: 'a galaxy with none lit has its suns', only: '0.15/unlit/end/before', put: swap(/const starless = [^;]+;/, 'const starless = false;') },
  { law: 'moment', what: 'the sky handed an hour of its own', only: '0.45/burning/star/moment', put: swap(/(\["farSky"\]\.hour) = shareNow\(state\.cosmos, values\);/, '$1 = shareNow(state.cosmos, values) + 0.1;') },
  { law: 'moment', what: 'a galaxy that never ages', only: '0.72/fading/star/moment', put: swap(/\n(\s*)phase\.age = age;\n/, '\n$1phase.age = age; age;\n') },
  { law: 'jump', what: 'the camera left standing when the galaxy is left for the web', only: '0.45/burning/out/jump', put: swap('root.cam = camForDot(cosmos, state.dot, z,', 'root.cam = camForDot(cosmos, state.dot, z * 0.5,') },
  { law: 'dark', what: 'a faint far sun mixed toward black', only: '0.45/burning/star/dark', put: swap(/\(black, base, \(0\.15 \+ 0\.4 \* \(tone \* 13 % 1\)\) \* flicker\)/, '(black, base, 0.01)') },
  { law: 'still', what: 'the web goes on when paused', only: '0.45/web/web/still', put: swap('const at = clock.paused ? clock.anchorReal : real;', 'const at = real; if (clock.paused) return clock.anchorSim + (real - clock.anchorReal) * 60;') },
  { law: 'steady', what: 'the dither that picks the ground runs with the pictures', only: null, put: (source) => source },
];

async function run(which) {
  const { CELLS, LAWS, measureAll, red } = require('../check-omega-laws.cjs');
  let bad = 0;
  for (const [n, plant] of PLANTS.entries()) {
    if (which && !which.split(',').includes(String(n))) continue;
    const list = CELLS.filter((c) => c.name === plant.only);
    const { cells, failed } = await measureAll(list, 1, n);
    const got = cells.get(plant.only);
    const caught = got !== undefined && red(plant.only, got.value);
    if (!caught) bad += 1;
    console.log(`${caught ? 'caught' : 'MISSED'} ${n} ${LAWS[plant.law].word}: ${plant.what}: ${plant.only} is ${got?.value ?? '?'} ${LAWS[plant.law].unit}${got?.note ? ` (${got.note})` : ''} ${failed.join(' ')}`);
  }
  console.log(`check-omega-laws --plants: ${bad === 0 ? 'every one is caught' : `${bad} missed`}`);
  return bad === 0 ? 0 : 1;
}

module.exports = { PLANTS, run, done: false };
