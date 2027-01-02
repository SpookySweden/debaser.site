/**
 * ONE GALAXY'S PEOPLES, told in some thirty lines, each with its why (app/lib/life/galaxy/): who woke, whom they met, what they fought over and left.
 *   node scripts/life-peoples.cjs spiral:16838 giant:50000 [--lines 30] [--cast 6] [--years 1000000]
 * The same galaxy tells the same story on every machine. Nothing is written or changed.
 */
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');

const READS = ['app/lib/life/galaxy/worlds.ts', 'app/lib/life/galaxy/history.ts', 'app/lib/life/galaxy/chronicle.ts', 'app/lib/life/galaxy/realm.ts', 'app/lib/life/galaxy/words.ts', 'app/lib/backdrops/cyclical/structure.ts'];
const cache = new Map();
function load(base) {
  const file = [base, `${base}.ts`, path.join(base, 'index.ts')].find((f) => fs.existsSync(f) && fs.statSync(f).isFile());
  if (cache.has(file)) return cache.get(file).exports;
  const mod = { exports: {} };
  cache.set(file, mod);
  const text = fs.readFileSync(file, 'utf8');
  if (file.endsWith('.json')) return (mod.exports = JSON.parse(text));
  const js = ts.transpileModule(text, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true } }).outputText;
  new Function('module', 'exports', 'require', js)(mod, mod.exports, (name) => (name.startsWith('.') ? load(path.resolve(path.dirname(file), name)) : require(name)));
  return mod.exports;
}
const [W, H, C, R, N, ST] = READS.map((f) => load(path.join(__dirname, '..', f)));
const opt = (n, d) => (process.argv.includes(n) ? Number(process.argv[process.argv.indexOf(n) + 1]) : d);
const asked = process.argv.slice(2).filter((a) => /^(spiral|giant|dwarf):\d+$/.test(a));
for (const one of asked.length > 0 ? asked : ['spiral:16838']) {
  const [kind, seed] = [one.split(':')[0], Number(one.split(':')[1])];
  const galaxy = W.galaxyFacts(seed, ST.buildGalaxy(seed, { kind, heart: null }));
  const history = H.historyOf(galaxy, { years: opt('--years', 1_000_000) });
  const names = { history, suns: galaxy.suns.map((s) => s.name), places: R.realmOf(galaxy, history.from).places };
  const cast = C.castOf(history, opt('--cast', 6));
  console.log(`\n${kind} ${seed}: ${cast.map((p) => N.peopleName(names, p)).join(', ')}`);
  for (const line of C.chronicleOf(names, opt('--lines', 30), cast)) console.log(`${(Math.round(line.year / 1000) * 1000).toLocaleString('en-GB').padStart(9)}  ${line.text}`);
}
