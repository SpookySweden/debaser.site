// Originals left, ours right, the same size, and under each the same rope enlarged. node beside.cjs <out.png> 3,4
"use strict";
const P = require("./png.cjs"), { lay } = require("./lay.cjs"), O = require("./over.cjs"), W = require("./woven.cjs"), L = require("./lights.cjs"), rows = [];
const line = (n, r) => console.log(`| ${n} | ${r.threads.toFixed(1)} | ${((10 * r.threads) / r.across).toFixed(2)} | ${r.width.toFixed(2)} | ${r.gap.toFixed(2)} | ${r.along.toFixed(0)} | ${r.over.toFixed(2)} |`);
console.log("| | threads on a cut | in ten cells | width | gaps | followed | over 0.9 in 100 |\n|---|---|---|---|---|---|---|");
for (const k of process.argv[3].split(",").map(Number)) { const a = P.small(P.read(`${__dirname}/../../docs/lanes/web-fidelity/target/fall-${k}.png`), 4), b = O.paint(k, lay(k), L[k]); line(`original ${k}`, W.woven(a)); line(`ours ${k}`, W.woven(b)); rows.push([P.scale(a, 3), P.scale(b, 3)]); if (L.cut[k]) rows.push([P.scale(P.cut(a, ...L.cut[k][0]), 9), P.scale(P.cut(b, ...L.cut[k][1]), 9)].map((p) => P.cut(p, 0, 0, 1152, p.h))); }
P.write(process.argv[2], P.sheet(rows));
