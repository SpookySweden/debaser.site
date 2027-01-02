// THINGS ANYWHERE (docs/lanes/things-anywhere/BRIEF.md): what stands and lies where one lands, made square by square. node Temp/check-things-anywhere.cjs [CLAIM ...] [--plants: each claim's planted fault, which must be seen]
// Makes the bench's land itself, what of it is missing (some minutes on a fresh computer, kept in Temp/round-ground/out/), before any claim starts. Every claim runs in a process of its own, side by side.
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
  { red: 'STANDS', what: 'a fallen tree lies by foot and tip alone', at: [['things-made.ts', 'q < 16 && least > 0.4;', 'q < 1;']] },
  { red: 'WATER', what: 'each stretch laid across by itself', at: [['things-made.ts', 'was === null ? one(here_) : mid(was, here_)', 'one(here_)'], ['things-made.ts', 'to = mid(here_, next)', 'to = one(here_)']] },
  { red: 'WATER', what: 'a stretch that is in the square with its lower end', at: [['things-made.ts', 'mine = inside(B, (knots[o] - 16 + X0) * UNIT, (knots[o + 1] - 16 + Y0) * UNIT)', 'mine = inside(B, (knots[p] - 16 + X0) * UNIT + 9, (knots[p + 1] - 16 + Y0) * UNIT)']] },
  { red: 'LOST', what: 'the land leaves its rivers to water that never came', at: [['things-held.ts', 'const w = this.wants.get(\'W\'); if (w === undefined) return 0;', 'const w = this.wants.get(\'W\'); if (w !== null) return 300;']] },
  { red: 'SEEN', what: 'only the tiles there are at the start are known to the list', at: [['call-up.ts', 'const room = Math.max(cut.tiles, cut.big.length);', 'const room = cut.tiles;']] },
  { red: 'BACK', what: 'what was turned away is wished for again', at: [['things-held.ts', 'w === undefined ? 1e9 :', 'w !== null ? 1e9 :']] },
  { red: 'BACK', what: 'the old frame kept for good', at: [['things-held.ts', '- d * d)) < FRAME) return now;', '- d * d)) < 1e9) return now;']] },
  { red: 'BACK', what: 'a frame that stays level as it was where one began', at: [['near.ts', 'this.held !== null ? this.held.stand(eye, this.F) :', 'this.held === undefined ? [0, 0, 0] :']] },
  { red: 'BACK', what: 'the dice thrown by the frame', at: [['things-made.ts', 'const c = name[1] as Class, [l,', '(land as any).seed = 7 + (Math.abs(Math.round(at[0] * 1e6)) % 9973); const c = name[1] as Class, [l,']] },
  { red: 'LATE', what: 'far trees before what lies at one\'s feet', at: [['things-held.ts', 'A: [0.5, 3.5], B: [-0.25, 1], C: [0.2, 1.7], D: [0.35, 0.85], E: [0.4, 0.5], F: [0.5, 0.35]', 'A: [-9, 3], B: [-0.25, 1], C: [0.2, 1.7], D: [0.35, 0.85], E: [0.4, 0.5], F: [0.5, 0.35]']] },
  { red: 'THREAD', what: 'all classes looked round for in every picture', at: [['things-held.ts', '- v.r > reach) this.go(v); break;', '- v.r > reach) this.go(v);'], ['things-held.ts', 'CLASSES[c].reach * 0.1)', '-1)'], ['things-held.ts', 'if (this.frame % 2 === 1 && this.wants.size > 0) { this.wish(); return; }', 'this.wish();']] },
];
/** THE BENCH'S LAND, made here and only what is missing, before the claims fork. A fresh computer has none of it: LOST, SEEN and BACK ended on a list that wasn't there, WATER looked into 1 great square of 5 and crossed no border, and claims side by side each
 *  began the ball and the rivers anew. What is made: the ball and the great rivers; the fall's squares and their list (as check-calm-meadow); the great squares two each way round the landing (WATER, STANDS); the ground LATE and THREAD move over; what stands at the landing (SEEN). */
async function land() {
  const fs = require('node:fs'), path = require('node:path'), t = Date.now(), W = require('./round-ground/world.cjs'), C = W.code(), q = W.river(), F = require('./round-ground/fall.cjs');
  await require('./land-record/ball.cjs').ready(W); await require('./ball-map/courses.cjs').ready(W);
  const LIST = path.join(W.OUT, 'fall-squares.json'); if (!fs.existsSync(LIST)) { const { need } = require('./round-ground/need.cjs'); fs.writeFileSync(LIST, JSON.stringify(await need(C, F.eyes(C, q, 90)))); }
  const { round8, way } = require('./things-anywhere/late.cjs'), { place } = require('./things-anywhere/claims.cjs'), p = place(C, q.at), i = Math.floor(p.a), j = Math.floor(p.b), around = []; for (let b = -2; b <= 2; b += 1) for (let a = -2; a <= 2; a += 1) around.push(`8/${p.f}/${i + a}/${j + b}`);
  const made = await W.many([...JSON.parse(fs.readFileSync(LIST)), ...around, ...round8(C, [q.at, way(q.at, q.yaw)(150)], 720)]); W.rest();
  const things = !fs.existsSync(path.join(W.OUT, 'things.json')); if (things) require('node:child_process').execFileSync(process.execPath, [path.join(__dirname, 'round-ground', 'things.cjs')], { stdio: 'ignore' });
  console.log(`the bench's land: ${made} squares made${things ? ', and what stands at the landing' : ''} [${Date.now() - t} ms]`);
}
/** (Timed ones run by themselves, after the others.) */
const ALONE = ['LATE', 'THREAD'];
if (args[0] === '--one') { (async () => { const [, claim, plant] = args, all = { ...require('./things-anywhere/claims.cjs') }; const t = Date.now(); let r; try { r = await all[claim](plant ? PLANTS[+plant].at : []); } catch (e) { r = { ok: false, broke: true, say: String(e.stack ?? e).slice(0, 400) }; } process.send({ ...r, ms: Date.now() - t }, () => process.exit(0)); })(); }
else (async () => {
  const CLAIMS = ['PORT', 'SAME', 'BORDER', 'STANDS', 'WATER', 'LOST', 'SEEN', 'BACK', 'LATE', 'THREAD'].filter((c) => !only.length || only.includes(c)), jobs = args.includes('--plants') ? PLANTS.flatMap((p, k) => (CLAIMS.includes(p.red) ? [{ c: p.red, k, what: p.what }] : [])) : CLAIMS.map((c) => ({ c })); let bad = 0; await land(); const began = Date.now();
  const go = (jobs, wide) => Promise.all(Array.from({ length: wide }, async () => { for (let j = jobs.shift(); j; j = jobs.shift()) { const r = await new Promise((ok) => { const p = fork(__filename, ['--one', j.c, ...(j.k === undefined ? [] : [String(j.k)])], { silent: true }); let said = null, err = ''; p.stderr.on('data', (d) => { err += d; }); p.on('message', (m) => { said = m; }); p.on('exit', () => ok(said ?? { ok: false, broke: true, say: `ended without a word: ${err.slice(0, 300)}` })); }); const good = j.k === undefined ? r.ok : !r.ok && !r.broke; if (!good) bad += 1; console.log(`${good ? 'ok  ' : 'FAIL'} ${j.c}${j.what ? ` (planted: ${j.what}${good ? '; seen' : r.broke ? '; BROKE' : '; NOT SEEN'})` : ''}: ${r.say} [${r.ms} ms]`); } })); await go(jobs.filter((j) => !ALONE.includes(j.c)), Math.min(4, os.cpus().length)); await go(jobs.filter((j) => ALONE.includes(j.c)), 1);
  console.log(bad ? `${bad} FAILED` : 'all hold', `${Date.now() - began} ms`); process.exit(bad ? 1 : 0);
})();
