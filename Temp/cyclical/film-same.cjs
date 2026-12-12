// The dive meter filmed twice, plainly and with the timer wild (film-wild.cjs); the two films' records must be the same.
const { execFileSync } = require('child_process');
const fs = require('fs');
const args = ['--nostrip', '--dots', process.argv[2] ?? '1'];
const film = (script, json) => {
  let out = '';
  try {
    out = execFileSync('node', [script, ...args, '--json', json], { encoding: 'utf8', maxBuffer: 1 << 28 });
  } catch (e) {
    out = e.stdout || '';
  }
  return out.split('\n').filter((l) => /^(PASS|FAIL|warn)/.test(l)).join('\n');
};
const a = film('scripts/omega-dive-film.cjs', 'Temp/cyclical/film-plain.json');
const b = film('Temp/cyclical/film-wild.cjs', 'Temp/cyclical/film-wild.json');
// (The wall time each scenario took is the one thing that may differ.)
const bare = (file) => fs.readFileSync(file, 'utf8').replace(/"ms":[0-9.]+,/g, '');
const [ja, jb] = [bare('Temp/cyclical/film-plain.json'), bare('Temp/cyclical/film-wild.json')];
console.log('plain:\n' + a + '\nwild:\n' + b);
console.log(ja === jb ? `SAME: the two films' records are byte for byte alike (${ja.length} bytes)` : `DIFFER: ${ja.length} and ${jb.length} bytes`);
if (ja !== jb) {
  let n = 0;
  while (n < ja.length && ja[n] === jb[n]) n += 1;
  console.log('first difference at', n, ja.slice(Math.max(0, n - 120), n + 80));
  process.exitCode = 1;
}
