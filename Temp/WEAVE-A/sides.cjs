// One rope of a depth from several sides: 0, 30, 60, 90 degrees, and from near its end (looked at along it, 20 degrees off). node sides.cjs <depth> <out.png>
"use strict";
const P = require("./png.cjs"), { lay, WHERE } = require("./lay.cjs"), O = require("./over.cjs"), W = require("./woven.cjs"), L = require("./lights.cjs"), k = Number(process.argv[2]), way = WHERE[k].way, got = [];
const views = [0, 30, 60, 90].map((turn) => [`${turn}`, { turn }]);
if (way) { const { viewOf } = require("./lay.cjs"); let best = null; for (let turn = 0; turn < 360; turn += 5) for (const tip of [0, 15, -15, 30, -30, 45, -45]) { const a = viewOf(k, { turn, tip }).ahead, off = Math.abs(Math.acos(Math.min(1, Math.abs(a[0] * way[0] + a[1] * way[1] + a[2] * way[2]))) - 0.35); if (!best || off < best.off) best = { off, turn, tip }; } views.push(["end", { turn: best.turn, tip: best.tip }]); }
for (const [name, how] of views) { const p = O.paint(k, lay(k, how), L[k]), r = W.woven(p); console.log(`| ${k}, ${name} | ${r.threads.toFixed(1)} | ${((10 * r.threads) / r.across).toFixed(2)} | ${r.width.toFixed(2)} | ${r.gap.toFixed(2)} | ${r.along.toFixed(0)} | ${r.over.toFixed(2)} |`); got.push(P.scale(p, 2)); }
const rows = []; while (got.length) rows.push(got.splice(0, 2)); P.write(process.argv[3], P.sheet(rows));
