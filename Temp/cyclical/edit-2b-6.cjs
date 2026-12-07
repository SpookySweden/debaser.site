// Push 2b: the dive check's section 7 runs right after section 2 (before the timed hand-over), so a seed plant is caught by
// its own promise and not by a slow frame; mutate-dive takes MUTATE_ONLY (a word of a plant's name) to run some plants alone.
const fs = require('node:fs');
const CHECK = 'Temp/check-cyclical-dive.cjs';
let s = fs.readFileSync(CHECK, 'utf8').replace(/\r\n/g, '\n');
const seven = '/* ------------------------------------------------------------------ 7. a galaxy of its own per dot */';
const six = '/* ------------------------------------------------------------------ 6. the thread runs the wrapper */';
const oneB = '/* ------------------------------------------------------------------ 1b. inside, it is STARFIELDPLUS, step for step */';
const a = s.indexOf(seven);
const b = s.indexOf(six);
if (a < 0 || b < a || s.indexOf(oneB) < 0) throw new Error('sections not found');
const block = s.slice(a, b);
s = s.slice(0, a) + s.slice(b);
s = s.replace(oneB, () => block + oneB);
fs.writeFileSync(CHECK, s);

const MUT = 'Temp/cyclical/mutate-dive.cjs';
let m = fs.readFileSync(MUT, 'utf8').replace(/\r\n/g, '\n');
const loop = 'for (const plant of PLANTS) {';
if (!m.includes(loop)) throw new Error('loop not found');
m = m.replace(loop, () => `// MUTATE_ONLY: run only the plants whose name holds it (the clean run still follows).
const ONLY = process.env.MUTATE_ONLY;
for (const plant of PLANTS.filter((p) => ONLY === undefined || p.name.includes(ONLY))) {`);
fs.writeFileSync(MUT, m);
console.log('ok');
