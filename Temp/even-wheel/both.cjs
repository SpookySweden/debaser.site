/* One check on this tree, or on it with the wheel off, everything else alike: node Temp/even-wheel/both.cjs on|off <check> [all] [<file under app/lib/backdrops> <what is there> <the fault put there>]
 * The checks that leave out their speed verdict on SERVER leave it out here. all: every red told, not the first alone (a check whose `ok` stops at the first). In a throwaway copy: what is changed is put back at the end. */
const { spawnSync } = require('node:child_process'), fs = require('node:fs'), path = require('node:path'), ROOT = path.join(__dirname, '../..');
let [, , how, name, ...more] = process.argv; const all = more[0] === 'all'; if (all) more = more.slice(1);
const own = new Map(), change = (file, from, to) => { const text = fs.readFileSync(file, 'utf8'); if (!own.has(file)) own.set(file, text); if (text.split(from).length !== 2) throw new Error(`not there once: ${from}`); fs.writeFileSync(file, text.replace(from, () => to)); }, lib = (f) => path.join(ROOT, 'app/lib/backdrops', f);
try {
  if (how === 'off') change(lib('even-wheel.ts'), '{ on: true as boolean }', '{ on: false as boolean }');
  if (more.length === 3) change(lib(more[0]), more[1], more[2]);
  if (all) { const file = path.join(ROOT, 'Temp', name), text = fs.readFileSync(file, 'utf8'); own.set(file, text); fs.writeFileSync(file, text.replace(/const ok = \(([\w]+), ([\w]+)\) => \{/, (line, a, b) => `${line} if (!${a}) { console.log('RED ' + ${b}); return; }`)); }
  const quiet = path.join(require('node:os').tmpdir(), 'quiet.cjs'); fs.writeFileSync(quiet, "require('node:os').hostname = () => 'SERVER';");
  const r = all ? (spawnSync(process.execPath, ['scripts/run-checks.cjs', '--names', name], { cwd: ROOT }), spawnSync(process.execPath, ['--require', quiet, path.join('Temp', name)], { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 28 })) : spawnSync(process.execPath, ['scripts/run-checks.cjs', '--names', name], { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 28, env: { ...process.env, NODE_OPTIONS: `--require ${quiet}` } });
  console.log(`${how}: ${r.stdout.slice(-6000)}${r.stderr.slice(-1500)}`); process.exitCode = r.status;
} finally { for (const [file, text] of own) fs.writeFileSync(file, text); }
