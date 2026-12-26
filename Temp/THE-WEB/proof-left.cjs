/* What proof-leaps.cjs can leave out: [file, line, instead]. */
'use strict';
module.exports = {
  /** A picture of the same patch and turn comes in as slowly as another's. */
  quick: [['web-near.ts', 'inked: [3, 15]', 'inked: [15, 15]'], ['web-near.ts', 'const WAITS = { under: 4 };', 'const WAITS = { under: 15 };']],
  /** The seam's limit on how fast a patch may slide (cells a step). */
  limit: [['under-pane.ts', 'slides: 0.08,', 'slides: 1e9,']],
  /** No patch slides for the galaxy steered at. */
  slide: [['under-pane.ts', 'const MOVES = [0.035, 0.05]', 'const MOVES = [0, 0]']],
  /** None slides in depth, only across. */
  depth: [['under-pane.ts', 'const MOVES = [0.035, 0.05]', 'const MOVES = [0.035, 0]']],
  /** The leaves lie by the depth one is at, never earlier. */
  early: [['under-pane.ts', 'early: [0.15, 0.3]', 'early: [0, 0]']],
};
