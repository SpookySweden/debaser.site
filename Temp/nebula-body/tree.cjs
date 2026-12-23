/* The prototype's tree type-checked and shown as a diff: node Temp/nebula-body/tree.cjs <out.diff> */
const { spawnSync } = require('node:child_process'), path = require('node:path'), fs = require('node:fs');
const ts = require('typescript');
const root = require('./proto.cjs')(process.env.PARTS?.split(',')), dir = path.join(root, 'app/lib/backdrops/starfieldplus/nebula');
const files = ['march', 'kept', 'helper', 'live'].map((n) => path.join(dir, `${n}.ts`));
const prog = ts.createProgram(files, { strict: true, noEmit: true, target: 9, module: 99, moduleResolution: 100, skipLibCheck: true, lib: ['lib.es2023.d.ts', 'lib.dom.d.ts', 'lib.dom.iterable.d.ts'], types: [] });
const bad = ts.getPreEmitDiagnostics(prog).filter((d) => d.file && files.some((f) => path.resolve(d.file.fileName) === path.resolve(f)));
for (const d of bad) console.log(`${path.basename(d.file.fileName)}:${d.file.getLineAndCharacterOfPosition(d.start).line + 1} ${ts.flattenDiagnosticMessageText(d.messageText, ' ')}`);
const diff = spawnSync('git', ['diff', '--no-index', '--ignore-space-at-eol', 'app/lib/backdrops/starfieldplus/nebula', dir], { encoding: 'utf8', maxBuffer: 1 << 26 }).stdout;
if (process.argv[2]) fs.writeFileSync(process.argv[2], diff.split(dir.replace(/\\/g, '/')).join('b'));
console.log(`${bad.length} type faults; ${diff.split('\n').length} lines of diff`);
