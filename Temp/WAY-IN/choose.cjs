// One sheet of many pictures, small, for choosing: node choose.cjs <out.png> <across> <picture>...   (in the order given; each 384 cells wide)
const P = require('./png-a.cjs'), [out, n, ...files] = process.argv.slice(2), all = files.map((f) => P.small(P.read(f), 4));
P.write(out, P.sheet(Array.from({ length: Math.ceil(all.length / n) }, (_, i) => all.slice(i * n, i * n + +n))));
