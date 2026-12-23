/*
 * THE LAWS: the cells known red, and the lane that is mending each (`docs/lanes/look-at-it/FAULTS.md` on claude/look-at-it says who holds what).
 * `cell`: moment/stage/place/law, each part a word, several with | between, or * for any. `but`: those among them that hold today.
 * `Temp/check-omega-laws.cjs` fails on a red cell that is not here, and on one here that is mended: the lane that mends it takes its line out (or
 * adds what still stands), in the same push. A new line is for a fault somebody has looked at, with its number in docs/lanes/laws-check/TABLE.md.
 */
module.exports = [
  // (`but`: its pattern is there too, but where one stands in that cell it asks 3.8 to 4.6% of the ground, under the limit of 5.)
  { cell: '*/young|burning|fading/air|ground/steady', but: ['0.45/burning/ground/steady'], lane: 'claude/terrain-readable', why: 'the pattern that picks the ground stands on the screen, not on the ground' },
  { cell: '0.3/burning/gulf/still', lane: 'nobody yet', why: "two near wisps come in by the viewer's own clock while time is paused; 0.500 before clouds stayed where they are (2026-12-23), 0.629 after: the same two patches, on brighter gas (docs/lanes/nebula-body-live/REPORT.md)" },
];
