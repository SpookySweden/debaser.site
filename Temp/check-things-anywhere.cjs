// THINGS ANYWHERE (docs/lanes/things-anywhere/BRIEF.md): what stands and lies where one lands, made square by square. node Temp/check-things-anywhere.cjs [CLAIM ...] [--plants: each claim's planted fault, which must be seen]
// Needs the bench's land once: the head of docs/lanes/things-anywhere/REPORT.md says how. Every claim runs in a process of its own, side by side.
const { fork } = require('node:child_process'), os = require('node:os'), args = process.argv.slice(2), only = args.filter((a) => /^[A-Z]+$/.test(a));
const PLANTS = [
  { red: 'PORT', what: 'gravel sorted by another size', at: [['things-made.ts', '[ON.GRAVEL]: [0.75, 0.75, 0.6, 0.28,', '[ON.GRAVEL]: [0.75, 0.75, 0.6, 0.3,']] },
  { red: 'PORT', what: 'a branch lets go a little later', at: [['things-made.ts', '/ count[side[k]] < 0.17)', '/ count[side[k]] < 0.15)']] },
  { red: 'SAME', what: 'a tree shaded only by those already grown', at: [['things-made.ts', 'g = grow(t, crowns(land.trees, t));', 'g = grow(t, crowns(land.trees.filter((q) => kept.has(q.own ?? q.no)), t));']] },
  { red: 'SAME', what: 'grown trees remembered by a number two of them may have', at: [['things-made.ts', 'own = t.own ?? t.no;', 'own = t.no;']] },
  { red: 'SAME', what: 'a square read out of its neighbour', at: [['land-helper.ts', 'S = this.square(GROWN, f, a, b); if (S === null) continue;', 'S = this.square(GROWN, f, a, b); this.square(GROWN, f, a + 1, b); if (S === null) continue;']] },
  { red: 'BORDER', what: "a square's far side counted in", at: [['things-made.ts', 'x >= b.x0 && x < b.x1', 'x >= b.x0 && x < b.x1 + 0.3']] },
  { red: 'BORDER', what: 'a strip belongs to nobody', at: [['things-made.ts', 'y >= b.y0 && y < b.y1', 'y >= b.y0 && y < b.y1 - 0.2']] },
  { red: 'STANDS', what: 'nobody hears of the river', at: [['things-made.ts', 'found = list.length > 0 && among(N, knots, u + 16, v + 16, list)', 'found = false']] },
];
if (args[0] === '--one') { (async () => { const [, claim, plant] = args, all = { ...require('./things-anywhere/claims.cjs') }; const t = Date.now(); let r; try { r = await all[claim](plant ? PLANTS[+plant].at : []); } catch (e) { r = { ok: false, broke: true, say: String(e.stack ?? e).slice(0, 400) }; } process.send({ ...r, ms: Date.now() - t }, () => process.exit(0)); })(); }
else (async () => {
  const CLAIMS = ['PORT', 'SAME', 'BORDER', 'STANDS'].filter((c) => !only.length || only.includes(c)), jobs = args.includes('--plants') ? PLANTS.flatMap((p, k) => (CLAIMS.includes(p.red) ? [{ c: p.red, k, what: p.what }] : [])) : CLAIMS.map((c) => ({ c })); let bad = 0; const began = Date.now();
  await Promise.all(Array.from({ length: Math.min(4, os.cpus().length) }, async () => { for (let j = jobs.shift(); j; j = jobs.shift()) { const r = await new Promise((ok) => { const p = fork(__filename, ['--one', j.c, ...(j.k === undefined ? [] : [String(j.k)])], { silent: true }); let said = null, err = ''; p.stderr.on('data', (d) => { err += d; }); p.on('message', (m) => { said = m; }); p.on('exit', () => ok(said ?? { ok: false, broke: true, say: `ended without a word: ${err.slice(0, 300)}` })); }); const good = j.k === undefined ? r.ok : !r.ok && !r.broke; if (!good) bad += 1; console.log(`${good ? 'ok  ' : 'FAIL'} ${j.c}${j.what ? ` (planted: ${j.what}${good ? '; seen' : r.broke ? '; BROKE' : '; NOT SEEN'})` : ''}: ${r.say} [${r.ms} ms]`); } }));
  console.log(bad ? `${bad} FAILED` : 'all hold', `${Date.now() - began} ms`); process.exit(bad ? 1 : 0);
})();
