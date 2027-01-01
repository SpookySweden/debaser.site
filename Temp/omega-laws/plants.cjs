/*
 * THE LAWS' own proof (`node Temp/check-omega-laws.cjs --plants`, or `--plants 0,3`): each law broken on purpose in the script the BROWSER is given,
 * never in a file, and measured beside the same cell unbroken. Each must turn red that wasn't,
 * or the law could be broken and nobody told. (STEADY, THE END and STILL inside a galaxy are red on today's `main` by themselves: TABLE.md.)
 */
const swap = (find, put) => (source) => {
  const out = source.replace(find, put);
  return out;
};
const PLANTS = [
  { law: 'near', what: "far galaxies as large as they were (Luke's picture)", on: '0.45/burning/world/near', put: swap(/const long = Math\.min\(SMALL\.cells, /, 'const long = 3.2 * Math.min(SMALL.cells, ') },
  { law: 'before', what: 'a galaxy still there when every one is gone', on: '0.88/web/web/before', put: swap(/(state\.matterIn\[i\] = )1;/, '$1i % 9 === 0 ? 0 : 1;') }, // (Not by a later LAST_SWALLOW: THE DRAWING IN's clock stands from POINT B on.)
  { law: 'before', what: 'far galaxies in the sky before any is lit', on: '0.05/unlit/star/before', says: /far galaxies, and the map has none lit/, put: swap(/[\w$]+\["farSky"\]\.share \?\? hour\.galaxies/, '1') },
  { law: 'moment', what: 'the sky handed an hour of its own', on: '0.45/burning/star/moment', put: swap(/(\["farSky"\]\.hour) = shareNow\(state\.cosmos, values\);/, '$1 = shareNow(state.cosmos, values) + 0.1;') },
  { law: 'moment', what: 'the suns of a galaxy that never ages', on: '0.45/taken/star/moment', says: /its suns are drawn at age/, put: swap(/(phase\.age = age;\s*)\(0, [\w$]+\["ageStars"\]\)\(galaxy, age\);/, '$1') },
  { law: 'still', what: 'the web goes on when paused', on: '0.45/web/web/still', put: swap('const at = clock.paused ? clock.anchorReal : real;', 'if (clock.paused) return clock.anchorSim + (real - clock.anchorReal) * 3;\n    const at = real;') },
  { law: 'jump', what: 'the camera left at another depth as a galaxy is left for the web', on: '0.3/fading/out/jump', put: swap(/(root\.cam = \(0, [\w$]+\["camForDot"\]\)\(cosmos, state\.dot, z)(?=,)/, '$1 * 0.5') },
  { law: 'jump', what: 'rolled in, the view thrown back a third now and then', on: '0.45/young/in/jump', says: /and thrown back/, put: swap(/(visit\.shown = Math\.exp\(now \+ Math\.max\(-most, Math\.min\(most, next - now\)\)\);)/, '$1\n    if (visit.planet < 0 && (globalThis.__backAt = (globalThis.__backAt ?? 0) + 1) % 40 === 0) visit.shown *= 1.3;') },
  { law: 'dark', what: 'the page never told to the lights that fade', on: '0.45/young/gulf/dark', put: swap(/(\w+|[\w$]+\["PAGE"\])\.ink = [^;]+;/, '$1.ink = 0;') },
  { law: 'dark', what: "a hole's black four cells wider than the hole", on: '0.45/web/web/dark', put: swap(/const \{ x: mx, y: my, r \} = discs\[0\];/, 'const { x: mx, y: my } = discs[0]; const r = discs[0].r + 4;') },
  { law: 'cut', what: 'now and then a picture of something else on the way down', on: '0.45/burning/in/cut', put: swap(/\n(\s*)roomWatch\(state, galaxy\);/, '\n$1roomWatch(state, galaxy);\n$1if (galaxy.visit?.terrain && (globalThis.__cutAt = (globalThis.__cutAt ?? 0) + 1) % 50 === 0) pixels.fill(0xff808080);') },
  { law: 'many', what: 'forty far galaxies with a shape, not four', on: '0.45/burning/star/many', put: swap(/shapes: 4,/, 'shapes: 40,') },
  { law: 'replay', what: 'the strip dragged back into the cycle before', on: 'replay/web/back/replay', put: swap('Math.min(1 - 1e-9, Math.max(0, f))', '(f < 0.001 ? -0.05 : f)') },
  // One meter blind, by a line that has moved or by a piece drawn another way: it says so, and the other laws go on.
  { law: 'many', what: 'the piece that draws the far galaxies has another name', on: '0.45/burning/star/many', blind: true, put: swap(/\bdrawSmall\b/g, 'drawThem') },
  { law: 'many', what: 'the piece that draws the far galaxies still there, and nothing calls it', on: '0.45/burning/star/many', blind: true, put: swap(/\(0, [\w$]+\["drawSmall"\]\)\(pixels/, '(() => 0)(pixels') },
  { law: 'many', what: 'the far galaxies drawn in a way nobody hears', on: '0.45/burning/star/many', blind: true, put: swap(/if \(look\.share <= 0\) return drawn;/, 'pixels.fill(0, 0, 0);') },
];

async function run(which) {
  const { CELLS, LAWS, measureAll, red } = require('../check-omega-laws.cjs');
  const asked = PLANTS.map((plant, n) => ({ ...plant, n })).filter(({ n }) => !which || which.startsWith('--') || which.split(',').includes(String(n)));
  // (One mock server for all of them: Next lets only one stand in a folder.)
  const server = await require('./page.cjs').serve(process.env.LOOK_BASE);
  process.env.LOOK_BASE = server.base;
  const all = await measureAll(CELLS.filter((c) => asked.some((plant) => plant.on === c.name)), 4);
  let bad = 0;
  const left = [...asked];
  const one = async (plant) => {
    const { cells, failed } = await measureAll(CELLS.filter((c) => c.name === plant.on || (plant.blind === true && c.name === plant.on.replace(/\w+$/, 'moment'))), 1, plant.n);
    const [was, is] = [all.cells.get(plant.on), cells.get(plant.on)];
    const seen = (got) => got !== undefined && red(plant.on, got.value) && (plant.says === undefined || plant.says.test(got.note));
    const other = plant.on.replace(/\w+$/, 'moment');
    const caught = was !== undefined && (plant.blind === true ? is === undefined && failed.some((what) => / is blind: /.test(what)) && cells.has(other) : !seen(was) && seen(is));
    if (!caught) bad += 1;
    console.log(`${caught ? 'caught' : 'MISSED'} ${plant.n} ${LAWS[plant.law].word}: ${plant.what}. ${plant.on} was ${was?.value ?? '?'}, is ${is?.value ?? '?'} ${LAWS[plant.law].unit}${is?.note ? ` (${is.note})` : ''} ${failed.join(' ')}`);
  };
  await Promise.all(Array.from({ length: 4 }, async () => {
    while (left.length > 0) await one(left.shift());
  }));
  console.log(`check-omega-laws --plants: ${bad === 0 ? `all ${asked.length} are caught` : `${bad} missed`}`);
  server.stop();
  return bad === 0 ? 0 : 1;
}

module.exports = { PLANTS, run };
