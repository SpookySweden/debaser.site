// node make.cjs <folder with app/lib/backdrops> <out>: the engine made ready for node, nothing else needed to run it (turns.cjs on another computer).
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');
const [root, out] = process.argv.slice(2).map((p) => path.resolve(p));
const base = path.join(root, 'app', 'lib', 'backdrops');
const done = new Set();
(function go(file) {
  if (done.has(file)) return;
  done.add(file);
  const js = ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: 'commonjs', target: 'es2020', esModuleInterop: true } }).outputText;
  const to = path.join(out, path.relative(base, file)).replace(/\.ts$/, '.js');
  fs.mkdirSync(path.dirname(to), { recursive: true });
  fs.writeFileSync(to, js);
  for (const m of js.matchAll(/require\("(\.[^"]+)"\)/g)) go(`${path.resolve(path.dirname(file), m[1])}.ts`);
})(path.join(base, 'cyclical', 'sim.ts'));
fs.copyFileSync(path.join(root, 'app', 'theme', 'tokens.css'), path.join(out, 'tokens.css'));
