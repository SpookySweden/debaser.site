/*
 * THE LAWS' own proof (`node Temp/check-omega-laws.cjs --plants`, or `--plants 0,3`): each law broken on purpose in the script the BROWSER is given,
 * never in a file, and measured beside the same cell unbroken. Each must turn red that wasn't,
 * or the law could be broken and nobody told. (TOO MANY, STEADY, THE END and STILL inside a galaxy are red on today's `main` by themselves: TABLE.md.)
 */
const swap = (find, put) => (source) => {
  const out = source.replace(find, put);
  return out;
};
const PLANTS = [
  { law: 'near', what: "far galaxies as large as they were (Luke's picture)", on: '0.45/burning/world/near', put: swap('Math.min(SMALL.cells, g.long * focal * look.grow)', '(g.long * 3.2 * focal * look.grow)') },
  { law: 'before', what: 'a galaxy still there when every one is gone', on: '0.88/web/web/before', put: swap(/const LAST_SWALLOW = [\d.]+;/, 'const LAST_SWALLOW = 0.95;') },
  { law: 'before', what: 'far galaxies in the sky before any is lit', on: '0.05/unlit/star/before', says: /far galaxies, and the map has none lit/, put: swap(/galaxies: smooth\(HOURS\.suns, HOURS\.lit, at\)/, 'galaxies: 1') },
  { law: 'moment', what: 'the sky handed an hour of its own', on: '0.45/burning/star/moment', put: swap(/(\["farSky"\]\.hour) = shareNow\(state\.cosmos, values\);/, '$1 = shareNow(state.cosmos, values) + 0.1;') },
  { law: 'moment', what: 'the suns of a galaxy that never ages', on: '0.45/taken/star/moment', says: /its suns are drawn at age/, put: swap(/(phase\.age = age;\s*)\(0, [\w$]+\["ageStars"\]\)\(galaxy, age\);/, '$1') },
  { law: 'still', what: 'the web goes on when paused', on: '0.45/web/web/still', put: swap('const at = clock.paused ? clock.anchorReal : real;', 'if (clock.paused) return clock.anchorSim + (real - clock.anchorReal) * 3;\n    const at = real;') },
  { law: 'jump', what: 'the camera left at another depth as a galaxy is left for the web', on: '0.3/fading/out/jump', put: swap(/(root\.cam = \(0, [\w$]+\["camForDot"\]\)\(cosmos, state\.dot, z)(?=,)/, '$1 * 0.5') },
  { law: 'dark', what: 'the far suns mixed toward black', on: '0.45/burning/gulf/dark', put: swap(/(\(0\.15 \+ 0\.4 \* \(tone \* 13 % 1\)\)) \* flicker/, '$1 * 0.01') },
  { law: 'cut', what: 'one picture on the way down looks the other way', on: '0.45/burning/in/cut', put: swap(/\n(\s*)ts\.frame \+= 1;/, '\n$1ts.frame += 1; if (ts.frame % 97 === 0 && now.camera) now = { ...now, camera: { ...now.camera, fx: -now.camera.fx, fy: -now.camera.fy, fz: -now.camera.fz } };') },
  { law: 'many', what: 'far galaxies in a sky that has none', on: '0.05/unlit/star/many', put: swap(/galaxies: smooth\(HOURS\.suns, HOURS\.lit, at\)/, 'galaxies: 1') },
  { law: 'replay', what: 'the strip dragged back into the cycle before', on: 'replay/web/back/replay', put: swap('Math.min(1 - 1e-9, Math.max(0, f))', '(f < 0.001 ? -0.05 : f)') },
];

async function run(which) {
  const { CELLS, LAWS, measureAll, red } = require('../check-omega-laws.cjs');
  const asked = PLANTS.map((plant, n) => ({ ...plant, n })).filter(({ n }) => !which || which.startsWith('--') || which.split(',').includes(String(n)));
  const all = await measureAll(CELLS.filter((c) => asked.some((plant) => plant.on === c.name)), 4);
  let bad = 0;
  const left = [...asked];
  const one = async (plant) => {
    const { cells, failed } = await measureAll(CELLS.filter((c) => c.name === plant.on), 1, plant.n);
    const [was, is] = [all.cells.get(plant.on), cells.get(plant.on)];
    const seen = (got) => got !== undefined && red(plant.on, got.value) && (plant.says === undefined || plant.says.test(got.note));
    const caught = !seen(was) && was !== undefined && seen(is);
    if (!caught) bad += 1;
    console.log(`${caught ? 'caught' : 'MISSED'} ${plant.n} ${LAWS[plant.law].word}: ${plant.what}. ${plant.on} was ${was?.value ?? '?'}, is ${is?.value ?? '?'} ${LAWS[plant.law].unit}${is?.note ? ` (${is.note})` : ''} ${failed.join(' ')}`);
  };
  await Promise.all(Array.from({ length: 4 }, async () => {
    while (left.length > 0) await one(left.shift());
  }));
  console.log(`check-omega-laws --plants: ${bad === 0 ? `all ${asked.length} are caught` : `${bad} missed`}`);
  return bad === 0 ? 0 : 1;
}

module.exports = { PLANTS, run };
