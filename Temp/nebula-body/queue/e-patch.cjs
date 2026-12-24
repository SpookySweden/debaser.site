const fs = require('fs'); const [, , li, lo, hi, ho, ti, to] = process.argv;
const put = (s, a, b) => { if (s.split(a).length !== 2) throw new Error(`not there once (${s.split(a).length - 1}): ${a.slice(0, 90)}`); return s.replace(a, () => b); };
let l = fs.readFileSync(li, 'utf8').replace(/\r\n/g, '\n');
// (`main`: this very code with its switch off, as visitors have it: cell for cell main's, by the lane's own proof. No readable ground, no evening.)
l = put(l, 'const WAYS = { net: { ground: true },', 'const WAYS = { main: { main: true }, net: { ground: true },');
l = put(l, '  L.FIN.READ.on = true;\n', '  L.FIN.READ.on = WAYS[way].main !== true;\n');
l = put(l, 'const Shim = makeShim();', "process.env.HELPER_SLOW = opt('slow', '1');\nconst Shim = makeShim();");
fs.writeFileSync(lo, l);
let h = fs.readFileSync(hi, 'utf8').replace(/\r\n/g, '\n');
h = put(h, "opt('hours', 'noon,low,set,night')", "opt('hours', 'noon,moon,two,two low,down at noon,down at dusk,down by moon')");
fs.writeFileSync(ho, h);
let t = fs.readFileSync(ti, 'utf8').replace(/\r\n/g, '\n');
t = put(t, '  const out = handle(msg);\n', '  const from = performance.now();\n  const out = handle(msg);\n  // (TIMING COPY: a slower core, HELPER_SLOW times as long.)\n  for (const until = performance.now() + (Number(process.env.HELPER_SLOW ?? 1) - 1) * (performance.now() - from); performance.now() < until;);\n');
fs.writeFileSync(to, t); console.log('patched');
