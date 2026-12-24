// SOFT LANDING 2's bench for my timing copy: `old` (and `old:again`) is live main's own files (Temp/soft-main), and orbit.cjs prints its raw times.   node soft2-patch.cjs <lib in> <lib out> <orbit in> <orbit out>
const fs = require('fs');
const [, , li, lo, oi, oo] = process.argv;
const put = (s, a, b) => { if (s.split(a).length !== 2) throw new Error(`not there once: ${a.slice(0, 90)}`); return s.replace(a, () => b); };
let lib = fs.readFileSync(li, 'utf8').replace(/\r\n/g, '\n');
lib = put(lib, "const plants = which.startsWith('old') ? [...WAS, ...more] : more;", 'const plants = more; void WAS;');
const from = lib.indexOf("let code = (/^(main|git:)/.test(which) && own ? "), mid = lib.indexOf(" : fs.readFileSync(file, 'utf8'))", from);
if (from < 0 || mid < 0) throw new Error('the reading line');
lib = `${lib.slice(0, from)}const mains = path.join(ROOT, 'Temp', 'soft-main', path.relative(ROOT, file));\n    let code = (which.startsWith('old') && own && fs.existsSync(mains) ? fs.readFileSync(mains, 'utf8')${lib.slice(mid)}`;
fs.writeFileSync(lo, lib);
let o = fs.readFileSync(oi, 'utf8').replace(/\r\n/g, '\n');
o = put(o, 'const plants = /^(main|git:)/.test(which) ? []', 'const plants = /^(main|git:|old)/.test(which) ? []');
o = put(o, "  if (process.argv.includes('--keep'))", "  for (const q of all) console.log(`RAW ${JSON.stringify({ kind: q.kind, wait: q.wait, which: q.which, practised: q.practised, flight: q.flight.slice(-120).map((x) => +x.toFixed(1)), orbit: q.orbit.map((x) => +x.toFixed(1)), fall: q.fall.map((x) => +x.toFixed(1)) })}`);\n  if (process.argv.includes('--keep'))");
fs.writeFileSync(oo, o);
console.log('patched');
