/*
 * SOFT LANDING on Luke's laptop: the falls, 384 x 216, the ground before beside the ground now, in turns in one run, about five minutes (the flight there is played too: the ground is practised on it):
 *   node Temp/soft-landing/laptop.cjs            (nothing beside it; another size: --size 600x323; longer: --rounds 2)
 *   node Temp/soft-landing/orbit.cjs --kinds green --rounds 4      SOFT LANDING 2: the seconds in orbit before it, two and a half minutes (`--fall 0,1`: the wheel at once, and after a second)
 * Everything is in this folder and in the repository's own code: nothing is fetched and no tool is called but node.
 * What to read: `one in twenty` and `worst` on each `new` line against the `old` one above it; and `last tile`, which must be no later.
 */
const at = (n) => process.argv.includes(n);
if (!at('--wait')) process.argv.push('--wait', '130');
if (!at('--rounds')) process.argv.push('--rounds', '1');
if (!at('--orbit')) process.argv.push('--orbit');
require('./falls.cjs');
