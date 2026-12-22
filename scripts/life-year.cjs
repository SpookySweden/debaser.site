/*
 * One seeded village's year, in words (app/lib/life, LIFE-LAYER.md card 5):
 *   node scripts/life-year.cjs 42                 prints the year of village 42
 *   node scripts/life-year.cjs 42 --out A-YEAR.md  writes it to a file instead
 *   node scripts/life-year.cjs 42 --days 30        only its first 30 days
 * The same number gives the same year, always. A year takes two to four minutes. Nothing here is on any page: it compiles
 * the pure village (app/lib/life/tell.ts) into a folder of its own, runs it, and removes the folder.
 */
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const ts = require('typescript');

const args = process.argv.slice(2);
const option = (name) => (args.includes(name) ? args[args.indexOf(name) + 1] : undefined);
const seed = Number(args[0]);
const days = Number(option('--days') ?? 365);
if (!Number.isInteger(seed) || seed < 0 || !Number.isInteger(days) || days < 1) {
  console.error('Say which village, by a whole number: node scripts/life-year.cjs 42 [--days 30] [--out file.md]');
  process.exit(1);
}

const from = path.join(__dirname, '..', 'app', 'lib', 'life');
const to = fs.mkdtempSync(path.join(os.tmpdir(), 'life-year-'));
const build = (dir) => {
  for (const e of fs.readdirSync(path.join(from, dir), { withFileTypes: true })) {
    const file = path.join(dir, e.name);
    if (e.isDirectory()) build(file);
    else {
      const text = fs.readFileSync(path.join(from, file), 'utf8');
      const js = file.endsWith('.ts');
      fs.mkdirSync(path.join(to, dir), { recursive: true });
      fs.writeFileSync(
        path.join(to, js ? file.replace(/\.ts$/, '.js') : file),
        js ? ts.transpileModule(text, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, esModuleInterop: true } }).outputText : text,
      );
    }
  }
};
try {
  build('');
  const { tellYear } = require(path.join(to, 'tell.js'));
  const text = tellYear(seed, days, (d) => {
    if (d % 30 === 0) process.stderr.write(`day ${d} of ${days}\n`);
  });
  const out = option('--out');
  if (out) fs.writeFileSync(out, text);
  else process.stdout.write(text);
} finally {
  fs.rmSync(to, { recursive: true, force: true });
}
