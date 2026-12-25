/*
 * THE LAWS: the cells known red, and the lane that is mending each (`docs/lanes/look-at-it/FAULTS.md` on claude/look-at-it says who holds what).
 * `cell`: moment/stage/place/law, each part a word, several with | between, or * for any. `but`: those among them that hold today.
 * `Temp/check-omega-laws.cjs` fails on a red cell that is not here, and on one here that is mended: the lane that mends it takes its line out (or
 * adds what still stands), in the same push. A new line is for a fault somebody has looked at, with its number in docs/lanes/laws-check/TABLE.md.
 */
module.exports = [
  // (One cell stood here as mended, at 0.45: the air, or the ground before the map gathered gently. It went by where one comes down, not by the pattern: on main's own code the air there is
  // anything from 1.5% to 85% of the ground as the way down is begun some pictures later: ROLL JUMP, 2026-12-24. So all of them are the one fault, till it is mended.)
  { cell: '*/young|burning|fading/air|ground/steady', lane: 'claude/terrain-readable', why: 'the pattern that picks the ground stands on the screen, not on the ground' },
];
