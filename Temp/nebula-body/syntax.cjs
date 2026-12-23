/* The prototype's four files read for slips of the pen only (a second; the type check is `tree.cjs`, on a worker). */
const ts = require('typescript'), fs = require('fs'), path = require('path');
const dir = path.join(require('./proto.cjs')(process.env.PARTS?.split(',')), 'app/lib/backdrops/starfieldplus/nebula');
let bad = 0;
for (const n of ['march', 'kept', 'helper', 'live']) { const code = fs.readFileSync(path.join(dir, `${n}.ts`), 'utf8'), out = ts.transpileModule(code, { reportDiagnostics: true, compilerOptions: { target: 9, module: 1 } }); try { new (require('vm').Script)(out.outputText); } catch (e) { bad += 1; console.log(`${n}.ts: ${e.message}`); } for (const d of out.diagnostics) { bad += 1; const at = code.slice(0, d.start).split('\n').length; if (bad < 6) console.log(`${n}.ts:${at} ${ts.flattenDiagnosticMessageText(d.messageText, ' ')} | ${code.split('\n').slice(at - 2, at + 1).join(' // ').slice(0, 300)}`); } }
console.log(`${bad} slips`);
