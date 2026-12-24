// NEW GROUND D3's laptop.cjs and helper thread for my timing copy.   node d3-patch.cjs <laptop in> <laptop out> <helper in> <helper out>
// D2 lies in the commit (Temp/new-ground-d2); `--slow 2`: each piece of a helper's work takes twice as long, as on a slower core.
const fs = require('fs');
const [, , li, lo, hi, ho] = process.argv;
const put = (s, a, b) => { if (s.split(a).length !== 2) throw new Error(`not there once: ${a.slice(0, 100)}`); return s.replace(a, () => b); };
let l = fs.readFileSync(li, 'utf8').replace(/\r\n/g, '\n');
l = put(l, 'D: { ground: true, tree: process.env.D_TREE }', 'D: { ground: true, tree: true }');
l = put(l, '...require(`${at}/Temp/terrain-readable/lib.cjs`)', "...require('../new-ground-d2/Temp/terrain-readable/lib.cjs')");
l = put(l, 'require(`${at}/Temp/terrain-bake2/shim.cjs`)', "require('../new-ground-d2/Temp/terrain-bake2/shim.cjs')");
l = put(l, 'const Shim = makeShim();', "process.env.HELPER_SLOW = opt('slow', '1');\nconst Shim = makeShim();");
fs.writeFileSync(lo, l);
let h = fs.readFileSync(hi, 'utf8').replace(/\r\n/g, '\n');
h = put(h, '  const out = handle(msg);\n', '  const from = performance.now();\n  const out = handle(msg);\n  // (TIMING COPY: a slower core, HELPER_SLOW times as long.)\n  for (const until = performance.now() + (Number(process.env.HELPER_SLOW ?? 1) - 1) * (performance.now() - from); performance.now() < until;);\n');
fs.writeFileSync(ho, h);
console.log('patched');
