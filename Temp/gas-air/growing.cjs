// @serial: measures speed. How long a world's air takes to grow, piece by piece (Node, one thread), and its cells' sum: `node Temp/gas-air/growing.cjs [seed turn]`
const { G, C, S, kit } = require('../gas-way/kit.cjs'), crypto = require('node:crypto'), ST = kit.of('starfieldplus', 'gas', 'streets.ts'), [seed = '116', turn = '1'] = process.argv.slice(2);
const run = (work) => { const t = performance.now(), each = []; for (;;) { const a = performance.now(), s = work.next(); each.push(performance.now() - a); if (s.done) return { all: performance.now() - t, each, value: s.value }; } };
const c = run(C.curlSteps()), l = run(ST.streetSteps()), g = run(G.growSteps({ seed: +seed, turn: +turn })), t = performance.now(), whole = S.wholeOf(g.value, c.value), w = performance.now() - t;
for (const [n, r] of [['curls', c], ['streets', l], ['air', g]]) console.log(`${n}: ${r.all.toFixed(0)} ms in ${r.each.length} pieces, longest ${Math.max(...r.each).toFixed(0)}`);
console.log(`whole ${w.toFixed(0)} ms; belts ${g.value.belts}; sums ${[g.value.cells, whole].map((b) => crypto.createHash('sha1').update(b).digest('hex').slice(0, 12)).join(' ')}`);
let at = 0; const e = g.each; const stages = [[0, e.length]]; console.log('air, running total every 10 pieces:', e.map((ms) => (at += ms)).filter((_, i) => i % 10 === 9).map((v) => v.toFixed(0)).join(' '));
