/* HEARTH: one tree of the code (a folder, or a commit of this repository) packed as one script for a real browser: no bundler, each file as TypeScript turns it to plain JavaScript. `__load(name)` gives a file under app/lib/backdrops. */
'use strict';
const fs = require('node:fs'), path = require('node:path'), { execFileSync } = require('node:child_process'), ts = require('typescript');
const ROOT = path.join(__dirname, '..', '..');
/** (`also`: files nothing above leads to.) */
function pack(root, as, also = []) {
  const here = fs.existsSync(path.join(root, 'app', 'lib')), files = new Map();
  if (here) { const walk = (d) => { for (const f of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, f.name); if (f.isDirectory()) walk(p); else if (/\.ts$/.test(f.name)) files.set(path.relative(root, p).replace(/\\/g, '/'), () => fs.readFileSync(p, 'utf8')); } }; walk(path.join(root, 'app', 'lib')); }
  else { const git = (args, input) => execFileSync('git', args, { cwd: ROOT, input, maxBuffer: 1 << 30 }), names = git(['ls-tree', '-r', '--name-only', root, 'app/lib']).toString().split('\n').filter((n) => n.endsWith('.ts')), out = git(['cat-file', '--batch'], names.map((n) => `${root}:${n}\n`).join('')); let o = 0; for (const name of names) { const end = out.indexOf(10, o), size = Number(out.subarray(o, end).toString().split(' ')[2]), text = out.subarray(end + 1, end + 1 + size).toString('utf8'); files.set(name, () => text); o = end + 2 + size; } }
  const done = new Map(), queue = ['cyclical/sim.ts', 'cyclical/dive.ts', 'cyclical/def.ts', 'knobs.ts', 'engine.ts', 'starfieldplus/body.ts', 'starfieldplus/sim.ts', 'starfieldplus/hearth.ts', 'starfieldplus/hearth-live.ts', 'cyclical/hearth-map.ts', 'cyclical/hearth-gas.ts', 'starfieldplus/hearth-helper.ts', 'starfieldplus/hearth.worker.ts', 'starfieldplus/nebula/nebula.worker.ts', 'starfieldplus/nebula/live.ts', 'starfieldplus/whereabouts.ts', 'cyclical/galaxies.ts', 'cyclical/cycle.ts', ...also].map((n) => `app/lib/backdrops/${n}`).filter((n) => files.has(n));
  for (const f of ['hand.ts', 'ring-hand.ts']) if (files.has(`app/lib/backdrops/starfieldplus/gas/${f}`)) queue.push(`app/lib/backdrops/starfieldplus/gas/${f}`);
  if (files.has('app/lib/backdrops/starfieldplus/arms-suns.ts')) queue.push('app/lib/backdrops/starfieldplus/arms-suns.ts');
  while (queue.length) {
    const name = queue.pop(); if (done.has(name)) continue;
    let js = ts.transpileModule(files.get(name)().replace(/\r\n/g, '\n'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
    js = js.replace(/require\("(\.[^"]*)"\)/g, (_, spec) => { const base = path.posix.join(path.posix.dirname(name), spec), at = [`${base}.ts`, `${base}/index.ts`].find((f) => files.has(f)); if (!at) return `(()=>{throw new Error("no ${base}")})()`; if (/boot\.ts$/.test(at)) return '({})'; queue.push(at); return `require("${at}")`; });
    done.set(name, js);
  }
  return `var process={env:{}};var ${as}=(()=>{const F={${[...done].map(([n, js]) => `${JSON.stringify(n)}:function(module,exports,require){${js}\n}`).join(',\n')}},C={};const req=(n)=>{if(C[n])return C[n].exports;const m=C[n]={exports:{}};if(!F[n])throw new Error('not packed: '+n);F[n](m,m.exports,req);return m.exports;};return (n)=>req('app/lib/backdrops/'+n);})();`;
}
module.exports = { pack, ROOT };
