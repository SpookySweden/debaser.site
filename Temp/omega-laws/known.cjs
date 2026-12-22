/*
 * THE LAWS: the cells known red, and the lane that is mending each (`docs/lanes/look-at-it/FAULTS.md` on claude/look-at-it says who holds what).
 * `cell`: moment/stage/place/law, each part a word, several with | between, or * for any. `but`: those among them that hold today.
 * `Temp/check-omega-laws.cjs` fails on a red cell that is not here, and on one here that is mended: the lane that mends it takes its line out (or
 * adds what still stands), in the same push. A new line is for a fault somebody has looked at, with its number in docs/lanes/laws-check/TABLE.md.
 */
const INSIDE = 'claude/inside-at-the-end';
const NOBODY = 'nobody yet';
module.exports = [
  { cell: '*/*/star|world|air|ground/many', but: ['0.002|0.05|0.15/unlit/*/*', '*/fading/*/*', '0.88|0.99|next/taken/*/*'], lane: "the night sky's lane", why: 'every far galaxy is drawn at least three cells long (`nightsky.ts`, the floor of 1.5)' },
  { cell: '*/unlit/*/before', lane: INSIDE, why: 'shooting stars, flares and far suns in a galaxy with none lit (its part 5)' },
  { cell: '0.88|0.99|next/taken/*/before', but: ['*/*/end/*'], lane: INSIDE, why: 'you are still at its suns and worlds when every galaxy is gone (its part 1)' },
  { cell: '*/taken/*/moment', lane: INSIDE, why: 'nobody is inside a galaxy the map says is gone (its part 1)' },
  { cell: 'stay/taken/*/end', lane: INSIDE, why: 'out before the end, and the end seen whole (its part 1)' },
  { cell: '0.002|0.05|0.15|0.3/unlit/gulf/dark', lane: 'claude/never-darker-1222', why: 'a far sun or a trail that fades to black, not to the page' },
  { cell: '0.72/young|burning/gulf/dark', lane: 'claude/never-darker-1222', why: 'a far sun or a trail that fades to black, not to the page' },
  { cell: '0.45/taken/gulf/dark', lane: 'claude/never-darker-1222', why: 'a far sun or a trail that fades to black, not to the page' },
  { cell: '0.88|0.99|next/taken/star/dark', lane: 'claude/never-darker-1222', why: 'a far sun or a trail that fades to black, not to the page' },
  { cell: 'replay/web/back/replay', lane: 'ONE WORLD CLOCK', why: 'the F bar is to be marked as belonging to the moment shown; no cycle before is seen today' },
  { cell: '*/young|burning|fading|taken/air|ground/steady', lane: 'claude/terrain-readable', why: 'the pattern that picks the ground stands on the screen, not on the ground' },
  { cell: '*/young|burning|fading|taken/world|air|ground/still', lane: 'claude/terrain-readable and claude/storms-land', why: "the clouds' own drift goes on when paused (it goes by the sky's clock, not the world's)" },
  { cell: '0.45/unlit/world/still', lane: NOBODY, why: 'the gas of the sky goes on when paused' },
  { cell: '*/*/gulf/still', but: ['0.002|0.05|0.15|0.72/unlit/*/*', '0.3|0.45|0.72/fading/*/*'], lane: NOBODY, why: 'the gas round the great hole goes on when paused' },
  { cell: '0.3/unlit/star/still', lane: NOBODY, why: 'the gas of the sky goes on when paused' },
  { cell: '0.3/young/star/still', lane: NOBODY, why: 'the gas of the sky goes on when paused' },
  { cell: '0.3|0.45|0.72/fading/star/still', lane: NOBODY, why: 'the gas of the sky goes on when paused' },
  { cell: '*/*/in/jump', but: ['0.72/unlit/*/*', '0.72/young/*/*', '0.45|0.72/burning/*/*', '0.3/fading/*/*'], lane: NOBODY, why: "LOOK AT IT's number 5: rolled in past the great hole, the view plunges and is thrown back out" },
  { cell: '0.3|0.45/unlit/out/jump', lane: NOBODY, why: 'rolling off a world, the first picture whips the whole sky round, with no easing in' },
];
