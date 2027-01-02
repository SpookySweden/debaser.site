/* THE TRUE WEB's bench (numbers only, nothing of it is on the site). The site's own TypeScript run in plain node; the web files of the branch `claude/way-into-the-web` stand beside it in `web/`, unchanged. */
'use strict';
const fs = require('node:fs'), path = require('node:path');
const REPO = path.join(__dirname, '..', '..'), SITE = path.join(REPO, 'app/lib/backdrops/cyclical');
const ts = require(require.resolve('typescript', { paths: [REPO, path.join(REPO, '..', '..', '..')] }));
const cache = new Map();
function find(from, spec) {
  const bases = [path.resolve(path.dirname(from), spec)];
  if (path.dirname(from) === path.join(__dirname, 'web')) bases.push(path.resolve(SITE, spec));
  for (const b of bases) for (const f of [`${b}.ts`, `${b}.tsx`, path.join(b, 'index.ts')]) if (fs.existsSync(f)) return f;
  throw Error(`no ${spec} from ${from}`);
}
/** ES2015: `a ** b` becomes Math.pow, which one sine for everybody can reach. */
const compile = (file) => ts.transpileModule(fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2015, jsx: ts.JsxEmit.ReactJSX } }).outputText;
function load(file) {
  if (cache.has(file)) return cache.get(file).exports;
  const mod = { exports: {} }; cache.set(file, mod);
  new Function('module', 'exports', 'require', compile(file))(mod, mod.exports, (s) => (s.startsWith('.') ? load(find(file, s)) : require(s)));
  return mod.exports;
}
const site = (n) => load(path.join(SITE, `${n}.ts`)), web = (n) => load(path.join(__dirname, 'web', `${n}.ts`));
const opt = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i < 0 ? d : process.argv[i + 1]; };
const at = (list, q) => { const s = Float64Array.from(list).sort(); return s.length ? s[Math.min(s.length - 1, Math.floor(q * s.length))] : NaN; };
const say = (...a) => console.log(`${(performance.now() / 1000).toFixed(1)} s `, ...a);
module.exports = { REPO, SITE, compile, find, load, site, web, opt, at, say };
