/* Why "the sky round you is whole" is slow: the live check, saying after every tenth picture how many cells are lit in that one scene. */
const fs = require('node:fs'), path = require('node:path'), { spawnSync } = require('node:child_process');
const at = path.join(__dirname, '..', 'check-omega-nebula-live.cjs'), copy = path.join(__dirname, '..', 'diag-nebula-live.cjs');
const s = fs.readFileSync(at, 'utf8'), mark = 'const whole = p.lit(), from = shares.findIndex(';
if (s.split(mark).length !== 2) throw new Error('the check has changed');
fs.writeFileSync(copy, s.replace(mark, `console.log('SCENE bare ' + (100 * bare).toFixed(1) + '% ends at ' + (100 * p.lit()).toFixed(1) + '%; lit cells after each tenth picture: ' + shares.filter((_, n) => n % 10 === 9).map((l) => (100 * l).toFixed(1)).join(' ')); ${mark}`));
const r = spawnSync(process.execPath, [copy], { encoding: 'utf8' }); fs.unlinkSync(copy);
console.log((r.stdout + r.stderr).split('\n').filter((l) => /SCENE|FAIL|Error/.test(l)).join('\n'));
