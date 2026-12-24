/* This tree's app/lib in the machine's own temporary folder, with push 1's patch in its `nebulae.ts` (`tree=fix`); run by itself: type-checked. */
const fs = require('node:fs'), os = require('node:os'), path = require('node:path'), { execFileSync } = require('node:child_process');
const make = () => {
  const root = path.join(os.tmpdir(), `nebula-fix-${process.pid}`), file = path.join(root, 'app/lib/backdrops/starfieldplus/nebulae.ts');
  fs.cpSync(path.join(__dirname, '..', '..', 'app', 'lib'), path.join(root, 'app', 'lib'), { recursive: true });
  process.on('exit', () => fs.rmSync(root, { recursive: true, force: true }));
  execFileSync(process.execPath, [path.join(__dirname, 'livefix.cjs'), file, file]);
  return root;
};
module.exports = make;
if (require.main === module) {
  const ts = require('typescript'), file = path.join(make(), 'app/lib/backdrops/starfieldplus/nebulae.ts');
  const prog = ts.createProgram([file], { strict: true, noEmit: true, noUnusedLocals: true, target: 9, module: 99, moduleResolution: 100, skipLibCheck: true, lib: ['lib.es2023.d.ts', 'lib.dom.d.ts', 'lib.dom.iterable.d.ts'], types: [] });
  const bad = ts.getPreEmitDiagnostics(prog).filter((d) => d.file && path.resolve(d.file.fileName) === path.resolve(file));
  for (const d of bad) console.log(`${d.file.getLineAndCharacterOfPosition(d.start).line + 1}: ${ts.flattenDiagnosticMessageText(d.messageText, ' ')}`);
  console.log(`the live fix: ${bad.length} type faults`);
}
