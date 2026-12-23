/*
 * THE LAWS: the cells known red, and the lane that is mending each (`docs/lanes/look-at-it/FAULTS.md` on claude/look-at-it says who holds what).
 * `cell`: moment/stage/place/law, each part a word, several with | between, or * for any. `but`: those among them that hold today.
 * `Temp/check-omega-laws.cjs` fails on a red cell that is not here, and on one here that is mended: the lane that mends it takes its line out (or
 * adds what still stands), in the same push. A new line is for a fault somebody has looked at, with its number in docs/lanes/laws-check/TABLE.md.
 */
const INSIDE = 'claude/inside-at-the-end';
const NOBODY = 'nobody yet';
const CLOCK = 'claude/one-world-clock';
module.exports = [
  { cell: '*/unlit/*/before', lane: INSIDE, why: 'shooting stars, flares and far suns in a galaxy with none lit (its part 5)' },
  { cell: '0.88|0.99|next/taken/*/before', but: ['next/*/end/*'], lane: INSIDE, why: 'you are still at its suns and worlds when every galaxy is gone (its part 1)' },
  { cell: '*/taken/*/moment', lane: INSIDE, why: 'nobody is inside a galaxy the map says is gone (its part 1)' },
  { cell: 'stay/taken/*/end', lane: INSIDE, why: 'out before the end, and the end seen whole (its part 1)' },
  { cell: 'replay/web/back/marked', lane: CLOCK, why: 'the F bar is to be marked as belonging to the moment shown' },
  { cell: '*/young|burning|fading|taken/air|ground/steady', lane: 'claude/terrain-readable', why: 'the pattern that picks the ground stands on the screen, not on the ground' },
  { cell: '0.3|0.45|0.72/young|burning|fading/world/still', but: ['0.45/young/*/*', '0.72/burning/*/*'], lane: 'claude/terrain-readable and claude/storms-land', why: "what still moves on a world when paused, since STORMS landed (the clouds' own drift was most of it; what this is has not been looked into)" },
  { cell: '0.72/fading/ground/still', lane: 'claude/terrain-readable and claude/storms-land', why: "what still moves on a world when paused, since STORMS landed (the clouds' own drift was most of it; what this is has not been looked into)" },
  { cell: '*/young|burning|fading|taken/gulf/still', but: ['0.3|0.72/fading/*/*', '0.72/burning/*/*', '0.45/young/*/*'], lane: CLOCK, why: 'the gas round the great hole goes on when paused' },
  { cell: '0.3/young/star/still', lane: CLOCK, why: 'the gas of the sky goes on when paused' },
  { cell: '0.3|0.45|0.72/fading/star/still', lane: CLOCK, why: 'the gas of the sky goes on when paused' },
  { cell: '*/*/in/jump', but: ['0.002|0.05|0.15|0.45|0.72/unlit/*/*', '*/young/*/*', '0.72/burning/*/*', '0.45/fading/*/*'], lane: 'claude/smooth-rolls', why: "LOOK AT IT's number 5, what is left of it since SMOOTH ROLLS 2: rolled in past the great hole, the view is thrown back out" },
  { cell: '0.3/young|burning/out/jump', lane: NOBODY, why: 'on the way out, the view stands all but still and is swung away at full speed in one picture, as it lets go of a world or a little after' },
  { cell: '0.45/fading/out/jump', lane: NOBODY, why: 'on the way out, the view stands all but still and is swung away at full speed in one picture, as it lets go of a world or a little after' },
  { cell: '0.3/burning/out/cut', lane: NOBODY, why: "standing on a world, its whole ground changes colour in one picture and stays so" },
];
