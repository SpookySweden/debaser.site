// Commits C8's values, then merges origin/main for the C6 + C8 push.
const { execFileSync } = require('child_process');
const git = (...a) => execFileSync('git', a, { stdio: 'inherit' });
git('add', '-f', 'app/lib/backdrops/cyclical/cosmology.ts', 'app/lib/backdrops/cyclical/phase-layer.ts', 'app/lib/backdrops/cyclical/dive.ts', 'app/lib/backdrops/cyclical/sim.ts', 'Temp/check-omega-seeds.cjs', 'Temp/cyclical/c6-same.cjs', 'Temp/cyclical/c6-plants.cjs');
git('add', '-f', 'Temp/cyclical/jump-rebase.cjs', 'Temp/cyclical/c8-commit.cjs');
git('commit', '-q', '-m', `OMEGA cosmology C8, the values inside an unlit galaxy (COSMOLOGY.md): starless and heart for STARFIELD's drawing

- cosmology.ts heartShareAt: the share of its full radius a galaxy's heart is drawn, lensed and pulls at: 0 until its well
  locks, to 0.12 through the rush, 1 when grown (f 0.30 for a carried hole), never falling. From the shared clock.
- phase-layer.ts lays \`starless\` (true while unlit) and \`heart\` over the values; HOME's answer stays the reader's own
  (read a missing starless as false, a missing heart as 1). dive.ts gives each place its share (heartSeedOf, shared with
  the hover's heartLine in sim.ts). Nothing is drawn differently until STARFIELD reads them.
- check-omega-seeds 7 and 8: green; red on the full heart before lock, HOME starless, a lit stage starless (and C6's five).

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`);
git('merge', '-q', '--no-edit', 'origin/main');
git('log', '--oneline', '-3');
