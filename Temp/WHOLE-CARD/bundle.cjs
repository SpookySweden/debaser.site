/* The site's own files for a bare page: transpiled as they stand, with all they ask for, and `load(name)` to fetch one. `change(name, text)` may put a fault in. */
'use strict';
const fs = require('node:fs'), path = require('node:path');
const ROOT = path.join(__dirname, '../..'), SITE = path.join(ROOT, 'app/lib/backdrops/cyclical');
const CHROME = [process.env.CHROME, '/usr/bin/google-chrome', '/usr/bin/chromium', 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'].find((f) => f && fs.existsSync(f));
function bundle(entries, change = (name, text) => text) {
  const ts = require(require.resolve('typescript', { paths: [ROOT, path.join(ROOT, '..', '..', '..')] })), mods = {};
  const add = (file) => {
    const name = path.relative(SITE, file).replace(/\\/g, '/');
    if (mods[name]) return;
    const code = ts.transpileModule(change(name, fs.readFileSync(`${file}.ts`, 'utf8')), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
    mods[name] = code;
    for (const [, to] of code.matchAll(/require\("(\.[^"]+)"\)/g)) add(path.resolve(path.dirname(file), to));
  };
  for (const e of entries) add(path.join(SITE, e));
  return `const MODS = ${JSON.stringify(mods).replace(/</g, '\\u003c')}, HELD = {}; const load = (name) => { if (HELD[name]) return HELD[name].exports; const m = (HELD[name] = { exports: {} }); new Function('module', 'exports', 'require', MODS[name])(m, m.exports, (n) => { const way = name.split('/').slice(0, -1); for (const p of n.split('/')) if (p === '..') way.pop(); else if (p !== '.') way.push(p); return load(way.join('/')); }); return m.exports; };`;
}
module.exports = { bundle, CHROME };
