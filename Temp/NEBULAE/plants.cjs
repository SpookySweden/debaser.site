/* Each planted fault turns its check red (and the check without one is green): node Temp/NEBULAE/plants.cjs [only these, by name] */
const { spawnSync } = require('node:child_process');
const path = require('node:path');
const run = (check, ...args) => spawnSync(process.execPath, [path.join(__dirname, '..', check), ...args], { encoding: 'utf8' });
let bad = 0;
for (const [check, plants] of [['check-omega-nebulae.cjs', ['hollow', 'fizz', 'guess', 'light', 'shadow', 'early', 'lives', 'gas', 'rolled', 'short', 'flood', 'smother', 'near', 'page', 'mixed', 'smeared', 'lumps', 'stones', 'wall', 'crumbs', 'rows', 'bare', 'ball', 'flat']], ['check-omega-nebula-live.cjs', ['jump', 'wait', 'own', 'still', 'frame', 'stale', 'undimmed', 'twice', 'lost', 'holes', 'double', 'busy', 'blink', 'slows', 'darker', 'stuck', 'kept', 'behind', 'passed', 'gaps', 'dropped', 'edited', 'zips', 'again', 'wiped', 'blackout', 'stripes', 'silent', 'hand', 'impatient', 'halt', 'strip', 'comb', 'beside', 'veil', 'wax', 'coast', 'toosoon', 'tilted', 'boxes', 'builds', 'atonce']]]) {
  const only = process.argv.slice(2), mine = plants.filter((p) => only.length === 0 || only.includes(p));
  if (only.length === 0 && run(check).status !== 0) { bad += 1; console.log(`FAIL ${check} is red by itself`); }
  // (Caught only by a claim that is not red without it: by its words, whatever its figures.)
  const words = (l) => l.replace(/[\d.%]+/g, '#'), before = mine.length === 0 ? new Set() : new Set(run(check).stdout.split('\n').filter((l) => l.startsWith('FAIL')).map(words));
  if (before.size > 0) console.log(`(${check}: ${before.size} red by itself, not counted)`);
  for (const plant of mine) { const r = run(check, '--plant', plant), red = r.stdout.split('\n').find((l) => l.startsWith('FAIL') && !before.has(words(l))); if (r.status !== 1 || red === undefined) bad += 1; console.log(`${red === undefined ? 'FAIL not seen' : 'ok   seen red'}: ${plant}: ${(red ?? r.stderr.split('\n').find((l) => /rror/.test(l)) ?? '').slice(0, 170)}`); }
}
process.exit(bad === 0 ? 0 : 1);
