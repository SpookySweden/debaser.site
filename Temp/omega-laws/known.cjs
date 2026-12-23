/*
 * THE LAWS: the cells known red, and the lane that is mending each (`docs/lanes/look-at-it/FAULTS.md` on claude/look-at-it says who holds what).
 * `cell`: moment/stage/place/law, each part a word, several with | between, or * for any. `but`: those among them that hold today.
 * `Temp/check-omega-laws.cjs` fails on a red cell that is not here, and on one here that is mended: the lane that mends it takes its line out (or
 * adds what still stands), in the same push. A new line is for a fault somebody has looked at, with its number in docs/lanes/laws-check/TABLE.md.
 */
const NOBODY = 'nobody yet';
module.exports = [
  { cell: '0.002|0.05|0.15/unlit/gulf/before', lane: NOBODY, why: 'far galaxies in the sky of an unlit galaxy (up to 149) while the map has none lit; its own suns, shooting stars and flares are gone from there since OUT BEFORE THE END' },
  { cell: '0.3|0.72/young|fading/air|ground/steady', but: ['0.3/*/ground/*'], lane: 'claude/terrain-readable', why: 'the pattern that picks the ground stands on the screen, not on the ground' },
  { cell: '*/*/in/jump', but: ['0.002|0.05|0.15|0.45|0.72/unlit/*/*', '*/young/*/*', '0.72/burning/*/*', '0.45/fading/*/*'], lane: 'claude/smooth-rolls', why: "LOOK AT IT's number 5, what is left of it since SMOOTH ROLLS 2: rolled in past the great hole, the view is thrown back out" },
  { cell: '0.3/young/out/jump', lane: NOBODY, why: 'on the way out, the view stands all but still and is swung away at full speed in one picture, as it lets go of a world or a little after' },
  { cell: '0.45/burning|fading/out/jump', lane: NOBODY, why: 'on the way out, the view stands all but still and is swung away at full speed in one picture, as it lets go of a world or a little after' },
  { cell: '0.3/burning/in|out/cut', lane: NOBODY, why: "standing on a world, its whole ground changes colour in one picture and stays so" },
];
