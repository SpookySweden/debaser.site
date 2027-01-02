/** A galaxy's chronicle: node Temp/PEOPLES/tell.cjs kept.json 0 [--lines 30] [--cast 6] */
const { load } = require('./load.cjs');
const opt = (n, d) => (process.argv.includes(n) ? Number(process.argv[process.argv.indexOf(n) + 1]) : d);
const H = load('app/lib/life/galaxy/history'), C = load('app/lib/life/galaxy/chronicle'), W = load('app/lib/life/galaxy/words'), R = load('app/lib/life/galaxy/realm');
for (const i of process.argv[3].split(',').map(Number)) {
  const { kind, galaxy } = JSON.parse(require('node:fs').readFileSync(process.argv[2], 'utf8'))[i];
  const n = { history: H.historyOf(galaxy, { years: opt('--years', 1e6) }), suns: galaxy.suns.map((s) => s.name), places: R.realmOf(galaxy, 450e6).places };
  const cast = C.castOf(n.history, opt('--cast', 6));
  console.log(`\n## ${kind} ${galaxy.seed}: ${cast.map((p) => W.peopleName(n, p)).join(', ')}`);
  for (const l of C.chronicleOf(n, opt('--lines', 30), cast)) console.log(`**${(Math.round(l.year / 1000) * 1000).toLocaleString('en-GB')}** ${l.text}`);
}
