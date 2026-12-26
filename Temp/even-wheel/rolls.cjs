/* `Temp/check-omega-rolls.cjs` with the glide on (or `--off`), in pieces side by side: node Temp/even-wheel/rolls.cjs [--off] [--only r1,b3] [--jobs 4]
 * r<seed>: one of its random roads. b<n>: one of the fixed rules after them. Its counts of the whole run are not asked. OMEGA_ROLLS_OUT: where it is compiled to (its own first lines say how, `--ignoreDeprecations 5.0` with it). */
const fs = require('node:fs'), path = require('node:path'), { spawn } = require('node:child_process'), Module = require('node:module');
const own = path.join(__dirname, '..', 'check-omega-rolls.cjs'), opt = (n, or = null) => { const i = process.argv.indexOf(n); return i < 0 ? or : process.argv[i + 1]; }, off = process.argv.includes('--off');
const piece = opt('--piece');
if (piece !== null) {
  let n = 0, seen = false;
  const lines = fs.readFileSync(own, 'utf8').split('\n').map((l) => {
    if (l.startsWith('const O = require') && !off) return `require(path.join(OUT, 'even-wheel.js')).EVEN_WHEEL.on = true;\n${l}`;
    // (On its slowest machine a galaxy takes some hundred and twenty pictures to be made, and the web stands meanwhile, today too; the eye is there a few pictures later with the glide: 90 rolls, not 60, before it is said that nobody gets in.)
    if (l.includes('m < 60 && state.rung') && !off) return l.replace('60', '90');
    if (l.startsWith('const ROADS = ')) return `const ROADS = ${piece[0] === 'r' ? `[${piece.slice(1)}]` : '[]'};`;
    if (l.startsWith('for (const seed of ROADS)')) { seen = true; return l; }
    if (l.startsWith('if (frames < 5000')) return `process.exit(problems.size === 0 ? 0 : 1);\n${l}`;
    if (seen && (l === '{' || (l.startsWith('for (') && !l.includes('problems')))) { n += 1; return `if (${JSON.stringify(piece)} === 'b${n}') ${l}`; }
    return l;
  });
  const m = new Module(own, null); m.filename = own; m.paths = Module._nodeModulePaths(path.dirname(own)); m._compile(lines.join('\n'), own);
} else {
  const left = (opt('--only') ?? 'r1,r2,r3,r4,r5,r6,r7,r8,r9,r27,r35,r36,r63,b1,b2,b3,b4,b5,b6,b7,b8,b9,b10').split(',');
  let bad = 0;
  void Promise.all(Array.from({ length: Number(opt('--jobs', '4')) }, async () => { while (left.length > 0) { const p = left.shift(), t = Date.now(); await new Promise((ok) => { const c = spawn(process.execPath, [__filename, '--piece', p, ...(off ? ['--off'] : [])]); let said = ''; c.stdout.on('data', () => {}); c.stderr.on('data', (d) => { said += d; }); c.on('close', (code) => { if (code !== 0) bad += 1; console.log(`${code === 0 ? 'ok    ' : 'BROKEN'} ${p} (${((Date.now() - t) / 1000).toFixed(0)} s) ${said.trim().slice(0, 1200)}`); ok(); }); }); } })).then(() => { console.log(`${bad} broken`); process.exitCode = bad ? 1 : 0; });
}
