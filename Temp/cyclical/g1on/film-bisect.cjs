// The dive meter (scripts/omega-dive-film.cjs, as it is in this tree) run on the engine of each commit given, in turn, with the
// dive-film check's own clean arguments: prints each one's verdict line, to find where FOLLOW on the web's stretch went red.
//   node Temp/cyclical/g1on/film-bisect.cjs <commit> [<commit> ...]
const { spawnSync } = require('node:child_process');
const path = require('node:path');
const TOOL = path.join(__dirname, '..', '..', '..', 'scripts', 'omega-dive-film.cjs');
for (const commit of process.argv.slice(2)) {
  const r = spawnSync(process.execPath, [TOOL, '--commit', commit, '--web', '--dots', '1', '--scenarios', 'steady', '--rest', '0.15', '--jump', '0.6'], { encoding: 'utf8', timeout: 8 * 60_000 });
  const out = `${r.stdout}${r.stderr}`;
  const lines = out.split('\n').filter((l) => /^(FAIL|OMEGA DIVE|PASS|ok|Error)/.test(l) || /all rules held|passes/.test(l));
  console.log(`== ${commit}: exit ${r.status}`);
  for (const l of lines.slice(0, 4)) console.log(`   ${l.slice(0, 260)}`);
}
