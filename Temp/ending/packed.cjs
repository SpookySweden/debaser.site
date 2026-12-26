/*
 * A HELPER'S THREAD THAT ANSWERS AS SOON AS A PAGE'S DOES (NEBULA BODY's advice, 2026-12-26; the trick is Temp/gas-air/flight.cjs's). A page's worker gets finished code; `thread.cjs` had each thread translate the whole engine's TypeScript first, for seconds, and a helper
 * that doesn't answer for so long gives up for good. Here the hand's own files alone are translated and packed into one string, once, before any page is opened, and the thread starts from that.
 *   const { hand } = require('./packed.cjs'), w = hand('mass-dust-hand');      it says 'ready', then answers { data, took } to each asking; { memory: clear } is answered with { memory }: the lists it holds (bytes)
 */
'use strict';
const fs = require('node:fs'), path = require('node:path'), { Worker } = require('node:worker_threads'), ts = require('typescript'), LIB = path.join(__dirname, '../../app/lib/backdrops'), CODE = new Map();
function pack(entry) {
  const files = new Map(), take = (file) => {
    if (files.has(file)) return; files.set(file, '');
    const js = ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText, names = {};
    for (const [, spec] of js.matchAll(/require\("(\.[^"]+)"\)/g)) { const to = [`${path.resolve(path.dirname(file), spec)}.ts`, path.join(path.resolve(path.dirname(file), spec), 'index.ts')].find((f) => fs.existsSync(f)); if (to === undefined) throw new Error(`${spec} from ${file}`); names[spec] = to; take(to); }
    files.set(file, `[${JSON.stringify(file)}, [${JSON.stringify(names)}, function (module, exports, require) {${js}\n}]]`);
  };
  take(entry); return `const FILES = new Map([${[...files.values()].join(',\n')}]), MADE = new Map(), load = (file) => { if (MADE.has(file)) return MADE.get(file).exports; const [names, run] = FILES.get(file), mod = { exports: {} }; MADE.set(file, mod); run(mod, mod.exports, (spec) => load(names[spec])); return mod.exports; };`;
}
/** The code of hand `name`, packed once. (`tablesMade`: slow-why.cjs counts in one of the files.) */
function code(name) {
  if (!CODE.has(name)) { const file = path.join(LIB, 'cyclical', `${name}.ts`); CODE.set(name, `'use strict'; globalThis.tablesMade = { n: 0, ms: 0 }; const { parentPort } = require('node:worker_threads'); ${pack(file)}
const hand = load(${JSON.stringify(file)}).${name === 'mass-dust-hand' ? 'dustHand' : 'ringsHand'}();
parentPort.on('message', (said) => { if (said?.memory !== undefined) { if (said.memory && globalThis.gc) { gc(); gc(); } parentPort.postMessage({ memory: process.memoryUsage().arrayBuffers }); return; } const t = performance.now(), data = hand(said); parentPort.postMessage({ data, took: performance.now() - t }); });
parentPort.postMessage('ready');`); }
  return CODE.get(name);
}
const hand = (name) => new Worker(code(name), { eval: true });
module.exports = { code, hand, pack };
if (require.main === module) (async () => { for (const name of ['mass-dust-hand', 'mass-rings-hand']) { const t0 = performance.now(), n = code(name).length, t1 = performance.now(); for (const [how, start] of [['packed', () => hand(name)], ['as thread.cjs', () => new Worker(path.join(__dirname, 'thread.cjs'), { workerData: name })], ['packed', () => hand(name)]]) { const t = performance.now(), w = start(); await new Promise((ok, no) => { w.once('message', ok); w.once('error', no); }); console.log(`PACKED ${name}, ${how}: ready after ${(performance.now() - t).toFixed(0)} ms${how === 'packed' ? ` (${(n / 1024).toFixed(0)} KB, packed in ${(t1 - t0).toFixed(0)})` : ''}`); await w.terminate(); } } })();
