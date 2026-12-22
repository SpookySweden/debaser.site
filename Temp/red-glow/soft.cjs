/** RED GLOW 2: a check run on past its reds, each said once (to see them all): `node Temp/red-glow/soft.cjs Temp/check-x.cjs`. Not a verdict. */
const Module = require('node:module');
const path = require('node:path');
const file = path.resolve(process.argv[2]);
const real = require('node:assert/strict');
const seen = new Map();
const soft = (fn) => (...a) => { try { return fn(...a); } catch (e) { if (e.code !== 'ERR_ASSERTION') throw e; const said = String(e.message).split('\n')[0].slice(0, 260); const at = (new Error().stack.split('\n').find((l) => l.includes(path.basename(file)) && !l.includes('soft.cjs')) || '').match(/:(\d+):\d+/)?.[1]; const n = (seen.get(at) || 0) + 1; seen.set(at, n); if (n <= 2) console.log(`RED line ${at}: ${said}`); return undefined; } };
const fake = soft(real);
for (const k of Object.keys(real)) fake[k] = typeof real[k] === 'function' && k !== 'AssertionError' ? soft(real[k]) : real[k];
fake.strict = fake;
const load = Module._load;
Module._load = (id, parent, main) => (id === 'node:assert/strict' || id === 'assert' || id === 'node:assert' ? fake : load(id, parent, main));
process.argv.splice(1, 2, file);
process.on('exit', () => console.log(`${seen.size} lines red${[...seen].map(([l, n]) => ` ${l}x${n}`).join('')}`));
require(file);
