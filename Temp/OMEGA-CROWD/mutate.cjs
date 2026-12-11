// Plants bugs in a copy of one crowd source file; its check (run with <ENV>=<copy>) must go red on each. Unplanted: green first.
// Run: node Temp/OMEGA-CROWD/mutate.cjs seed|wave|wreckage
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
setTimeout(() => process.exit(3), 10 * 60_000).unref();
const which = process.argv[2];
const set = require(`./plants-${which}.cjs`);
const REAL = path.join(__dirname, '..', '..', 'app', 'lib', 'backdrops', 'cyclical', 'crowd', `${which}.ts`);
const CHECK = path.join(__dirname, '..', set.check);
const source = fs.readFileSync(REAL, 'utf8');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), `crowd-${which}-`));
const copy = path.join(dir, `${which}.ts`);
const run = (src) => spawnSync(process.execPath, [CHECK], { encoding: 'utf8', env: { ...process.env, [set.env]: src } });
fs.writeFileSync(copy, source);
const first = run(copy);
if (first.status !== 0) {
  console.log('UNPLANTED IS RED:\n' + first.stdout + first.stderr);
  process.exit(1);
}
console.log('unplanted: green');
let bad = 0;
for (const p of set.plants) {
  if (!source.includes(p.from)) {
    console.log(`PLANT NOT APPLIED: ${p.name}`);
    bad += 1;
    continue;
  }
  fs.writeFileSync(copy, source.replace(p.from, p.to));
  const r = run(copy);
  const red = r.status !== 0;
  if (!red) bad += 1;
  const why = red ? (r.stderr.match(/AssertionError[^\n]*: ([^\n]{0,110})/) || r.stderr.match(/Error: ([^\n]{0,110})/) || [, ''])[1] : '';
  console.log(`${red ? 'red  ' : 'GREEN'} ${p.name}${red ? '  [' + why + ']' : '   <-- NOT CAUGHT'}`);
}
fs.rmSync(dir, { recursive: true, force: true });
console.log(bad === 0 ? `all ${set.plants.length} plants red` : `${bad} problems`);
process.exit(bad === 0 ? 0 : 1);
