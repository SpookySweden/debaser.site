// The dive film check's clean run with all it prints (the check's log keeps only its first line). No --commit, so nothing is unpacked.
const { spawnSync } = require('child_process');
const path = require('path');
const ROOT = path.join(__dirname, '..', '..', '..');
const r = spawnSync(process.execPath, [path.join(ROOT, 'scripts', 'omega-dive-film.cjs'), '--web', '--dots', '1', '--scenarios', 'steady', '--rest', '0.15', '--jump', '0.6', '--nostrip'], { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 28 });
console.log(`${r.stdout}${r.stderr}\nMETER exit ${r.status}`);
process.exit(r.status ?? 1);
