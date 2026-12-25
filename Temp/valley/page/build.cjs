// THE VALLEY'S PAGE put together: every file it needs, wrapped and written into one page (page/out/, never committed). Our own forty lines, for it needs no more: node Temp/valley/page/build.cjs
const fs = require('node:fs'), path = require('node:path'), ts = require('typescript');
const HERE = __dirname, ROOT = path.join(HERE, '..', '..', '..'), LOADER = path.join(ROOT, 'Temp', 'terrain-bake2', 'loader.cjs');
function bundle(entry) {
  const files = new Map(), ids = new Map();
  const add = (file) => {
    if (ids.has(file)) return ids.get(file); const id = ids.size; ids.set(file, id); let code = fs.readFileSync(file, 'utf8');
    if (file.endsWith('.ts')) code = ts.transpileModule(code, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, removeComments: true } }).outputText;
    // (sky.cjs reads the site's own files through a loader; here they are simply part of the page.)
    if (path.basename(file) === 'sky.cjs') { const T = path.join(ROOT, 'app', 'lib', 'backdrops', 'starfieldplus', 'terrain'); code = code.replace(/const path = require\('node:path'\);/, '').replace(/const \{ makeLoader[^\n]*\n/, '').replace(/const get = [^\n]*themes\.ts'\)\);\n/, `const A = require(${JSON.stringify(path.join(T, 'atmosphere.ts'))}), S = require(${JSON.stringify(path.join(T, 'sunair.ts'))}), E = require(${JSON.stringify(path.join(ROOT, 'app/lib/backdrops/engine.ts'))}), D = require(${JSON.stringify(path.join(T, 'dither.ts'))}), themes = require(${JSON.stringify(path.join(ROOT, 'app/lib/ui/themes.ts'))});\n`); if (code.includes('makeLoader')) throw new Error('sky.cjs has changed: its loader is still there'); }
    code = code.replace(/\brequire\((['"])([^'"]+)\1\)/g, (all, q, spec) => {
      if (spec.startsWith('node:')) return '({})'; const base = path.isAbsolute(spec) ? spec : path.resolve(path.dirname(file), spec), hit = [base, `${base}.ts`, `${base}.tsx`, path.join(base, 'index.ts')].find((f) => fs.existsSync(f) && fs.statSync(f).isFile()); if (!hit) { if (!spec.startsWith('.')) return '({})'; throw new Error(`${spec} from ${file}`); }
      return `require(${add(hit)})`;
    });
    files.set(id, code); return id;
  };
  const first = add(entry); void LOADER;
  return `(() => { const M = {}, F = {\n${[...files].map(([id, code]) => `${id}: function (module, exports, require) {\n${code}\n}`).join(',\n')}\n}; const require = (id) => { if (!M[id]) { M[id] = { exports: {} }; F[id](M[id], M[id].exports, require); } return M[id].exports; }; require.main = null; require(${first}); })();`;
}
function build() {
  const safe = (s) => s.replace(/<\/script/gi, '<\\/script'), html = fs.readFileSync(path.join(HERE, 'page.html'), 'utf8'), helper = bundle(path.join(HERE, 'helper.cjs')), main = bundle(path.join(HERE, 'main.cjs'));
  for (const code of [helper, main]) new Function(code); // (a slip of the pen is told here and not in the browser)
  return html.replace('<!--CODE-->', () => `<script>window.STAMP = ${JSON.stringify(require('node:crypto').createHash('sha1').update(['num.cjs', 'make.cjs', 'quick/make.cjs', 'quick/sums.wasm.cjs', 'worlds.cjs', 'other.cjs'].map((f) => fs.readFileSync(path.join(HERE, '..', f), 'utf8')).join()).digest('hex').slice(0, 10))}; window.HELPER = ${safe(JSON.stringify(helper))};</script>\n<script>${safe(main)}</script>`);
}
/** Written down as one file, which a browser opens by itself, without any server. */
const write = (file = path.join(HERE, 'out', 'valley.html')) => { fs.mkdirSync(path.dirname(file), { recursive: true }); const h = build(); fs.writeFileSync(file, h); return `${path.basename(file)}, ${Math.round(h.length / 1024)} kB`; };
module.exports = { build, bundle, write };
if (require.main === module) console.log(write(process.argv[2] && path.resolve(process.argv[2])));
