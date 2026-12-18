const fs = require('fs');
let f = 'Temp/check-cyclical-tide.cjs';
let s = fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n');
const rep = (a, b) => { if (s.split(a).length !== 2) throw new Error('not once: ' + a.slice(0, 60)); s = s.replace(a, () => b); };
const block = `// ---- 6b. fold and the mean radius are required: a call without one does not compile (20.8 rejects a default) ----
{
  const dir = path.dirname(SRC);
  const snip = path.join(dir, '__tide_calls.ts');
  const code = [
    "import { makeTide, runTide } from './" + path.basename(SRC, '.ts') + "';",
    'const d = { mass: 1, radius: 1, turn: 1 as const, tilt: 0, bearing: 0, seed: 1 };',
    'const p = (_f: number, _o: Float64Array): void => {};',
    'makeTide(d, d, p, 1, 1, [], 1, 1);', // 4: all there: compiles
    'makeTide(d, d, p, 1, 1, [], 1);', // 5: no mean
    'makeTide(d, d, p, 1, 1, []);', // 6: no fold, no mean
    'runTide(d, d, p, 1, [], 1, 1);', // 7: compiles
    'runTide(d, d, p, 1, [], 1);', // 8: no mean
    'runTide(d, d, p, 1, []);', // 9: no fold, no mean
    'runTide(d, d, p, 1);', // 10: no riders
    'makeTide(d, d, p, 1, 1, [], undefined, 1);', // 11: fold left undefined (a default would take it)
    'makeTide(d, d, p, 1, 1, [], 1, undefined);', // 12: mean left undefined
    '',
  ].join('\\n');
  const opts = { noEmit: true, strict: true, target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.ESNext, moduleResolution: ts.ModuleResolutionKind.Bundler, skipLibCheck: true, types: [] };
  const host = ts.createCompilerHost(opts);
  const origRead = host.readFile.bind(host);
  const origGet = host.getSourceFile.bind(host);
  const origExists = host.fileExists.bind(host);
  host.fileExists = (n) => path.resolve(n) === path.resolve(snip) || origExists(n);
  host.readFile = (n) => (path.resolve(n) === path.resolve(snip) ? code : origRead(n));
  host.getSourceFile = (n, lv, ...r) => (path.resolve(n) === path.resolve(snip) ? ts.createSourceFile(n, code, lv) : origGet(n, lv, ...r));
  const prog = ts.createProgram([snip], opts, host);
  const bad = prog.getSemanticDiagnostics(prog.getSourceFile(snip)).map((dg) => ts.getLineAndCharacterOfPosition(dg.file, dg.start).line + 1);
  const lines = [...new Set(bad)].sort((x, y) => x - y);
  say(\`REQUIRED ARGUMENTS: tsc refuses a call that leaves out fold or the mean radius (or passes undefined for one) on lines \${lines.join(' ')} of the scratch file, and accepts the two whole calls (4 and 7)\`);
  assert.deepEqual(lines, [5, 6, 8, 9, 10, 11, 12], 'a make or run that leaves out fold or the mean radius does not compile; one that gives both does');
}

`;
rep("// ---- 7. no clock, no random:", block + "// ---- 7. no clock, no random:");
fs.writeFileSync(f, s.replace(/\n/g, '\r\n'));

console.log('ok');
