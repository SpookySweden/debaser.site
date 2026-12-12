const { execFileSync } = require('child_process');
const git = (...a) => execFileSync('git', a, { stdio: 'inherit' });
git('add', 'app/lib/backdrops/cyclical/rails.ts');
git('add', '-f', 'Temp/check-omega-scars.cjs', 'Temp/cyclical/c7-apply.cjs', 'Temp/cyclical/c7-plants.cjs', 'Temp/cyclical/c7-measure.cjs', 'Temp/cyclical/c7-check-edit.cjs', 'Temp/cyclical/c7-commit.cjs');
git('commit', '-q', '-m', `OMEGA cosmology C7, THE SCARS (COSMOLOGY.md): each web grows along the last

rails.ts makeRipples: from cycle 192 (2026-12-13 00:00Z at the default hour) a cycle's random field is its own and the seven
before it, weighted 0.5 ^ age and set back to spread 1, so each web keeps about 0.62 of the last one's pattern (0.38 before,
from the old holes' bumps alone). Knots, threads and voids keep their shares (10.5 / 42.7 / 46.8% against 10.3 / 41.0 / 48.7).
A cycle before 192 is the same to the bit (Temp/cyclical/c7-plants.cjs against main). A reader with a shorter cycle is past
192 already: their web changes at their next load.

check-omega-scars: green; red on no memory (0.39), equal weights (0.79), the memory before cycle 192 (0.63 before).

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`);
execFileSync('git', ['log', '--oneline', '-1'], { stdio: 'inherit' });
