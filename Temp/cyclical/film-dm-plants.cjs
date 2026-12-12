// The dive meter on DARK MATTER's tip (36bda3d9, the grey gone) with the check's new-look limits: plain, then each plant the
// check uses, which must each still be caught. Run: node Temp/cyclical/film-dm-plants.cjs [commit]
const { spawnSync } = require('child_process');
const commit = process.argv[2] || '36bda3d9';
const base = ['scripts/omega-dive-film.cjs', '--web', '--nostrip', '--dots', '1', '--scenarios', 'steady', '--rest', '0.15', '--jump', '0.6', '--commit', commit];
for (const plant of ['', 'drop-rolls', 'step', 'jump', 'both', 'veil', 'flash', 'oval']) {
  const r = spawnSync(process.execPath, plant === '' ? base : [...base, '--plant', plant], { encoding: 'utf8', timeout: 10 * 60_000 });
  const out = `${r.stdout}${r.stderr}`;
  const lines = out.split('\n').filter((l) => /^(PASS|FAIL)/.test(l)).map((l) => l.slice(0, 170));
  console.log(`${plant || 'plain'}: exit ${r.status} | ${lines.join(' || ') || out.slice(-300)}`);
}
