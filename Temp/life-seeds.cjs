// Three years of some villages: node Temp/life-seeds.cjs 1 2 3 4   (one process a seed; people at each year's end, and why they went)
const { spawn } = require('node:child_process');
const fs = require('node:fs'), path = require('node:path'), os = require('node:os');
const [first, ...rest] = process.argv.slice(2);
if (first !== '--one') {
  const ts = require('typescript');
  const from = path.join(__dirname, '../app/lib/life'), to = fs.mkdtempSync(path.join(os.tmpdir(), 'seeds-'));
  const build = (d) => { for (const e of fs.readdirSync(path.join(from, d), { withFileTypes: true })) { const f = path.join(d, e.name); if (e.isDirectory()) build(f); else { fs.mkdirSync(path.join(to, d), { recursive: true }); const t = fs.readFileSync(path.join(from, f), 'utf8'); fs.writeFileSync(path.join(to, f.replace(/\.ts$/, '.js')), f.endsWith('.ts') ? ts.transpileModule(t, { compilerOptions: { module: 1, target: 7, esModuleInterop: true } }).outputText : t); } } };
  build('');
  let bad = 0;
  for (const s of [first, ...rest]) spawn(process.execPath, [__filename, '--one', to, s], { stdio: 'inherit' }).on('close', (c) => { if (c) { bad = 1; process.exitCode = 1; } });
} else {
  const [dir, seed] = rest;
  const { Village } = require(path.join(dir, 'village.js'));
  const v = new Village(Number(seed));
  const ends = [v.everyone.length], gone = {}; let born = 0, came = 0, most = v.everyone.length, emptyOn = null;
  v.brain.log.on((e) => { if (e.type === 'gone') gone[e.detail.cause] = (gone[e.detail.cause] ?? 0) + 1; if (e.type === 'born') born++; if (e.type === 'arrived') came++; });
  for (let d = 1; d <= 1095; d++) { v.step(1440); most = Math.max(most, v.everyone.length); if (!v.everyone.length && emptyOn === null) emptyOn = d; if (d % 365 === 0) ends.push(v.everyone.length); }
  console.log(`SEED ${seed} food ${v.foodSpots.length} people ${ends.join(' > ')} most ${most} born ${born} came ${came} gone ${JSON.stringify(gone)} empty ${emptyOn ?? 'never'}`);
}
