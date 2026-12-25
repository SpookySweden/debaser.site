/**
 * FLY THE LAND (docs/lanes/fly-the-land/BRIEF.md).      node Temp/check-fly-the-land.cjs [--only SAME,QUIET,...] [--plants]
 *   SAME    without the key: six journeys, 1,008 pictures, cell for cell those of `main` (each tree of files plays them by itself, on the same clock and dice)
 *   QUIET   without the key: the page's own thread file in a real browser asks for the files main's asks for and the one switch, no more, starts as many threads, and no hand is made
 *   BENCH   with it, over the prepared world: the page's picture and the bench's at the same eye, sun and moment differ in under 1 cell of 100 at five heights
 *   LAND    a fall by the wheel: no picture without land once it is in; the card lost: today's ground in that very picture; no card: words and today's ground
 *   ANY     land grown in the page's own threads: the bench's squares to the last bit (GROWN); another living world from orbit to the ground, no picture without land or with a hole
 * `--plants` spoils one line for each claim, in a copy, and wants it red. Main's own pictures are kept in the machine's temporary folder by their commit.
 */
const fs = require('node:fs'), http = require('node:http'), os = require('node:os'), path = require('node:path'), ts = require('typescript'), { execFileSync, spawn } = require('node:child_process');
const { NAMES, EACH } = require('./fly-the-land/journeys.cjs'), { findChrome, GL_ARGS } = require('../scripts/browser.cjs'), ROOT = path.join(__dirname, '..');
const arg = (n) => { const i = process.argv.indexOf(n); return i < 0 ? null : process.argv[i + 1]; }, only = arg('--only')?.split(',') ?? null, wants = (n) => only === null || only.includes(n), PLANTS = process.argv.includes('--plants');
let reds = 0; const claim = (good, words) => { if (!good) reds += 1; console.log(`${good ? 'ok  ' : 'RED '} ${words}`); };
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'fly-')); process.on('exit', () => fs.rmSync(TMP, { recursive: true, force: true }));
const git = (...a) => execFileSync('git', a, { cwd: ROOT }).toString().trim();
let mainAt = null; const mainTree = () => { if (mainAt) return mainAt; mainAt = path.join(TMP, 'main'); fs.mkdirSync(mainAt); execFileSync('sh', ['-c', `git archive ${BASE} app/lib | tar -x -C "${mainAt}"`], { cwd: ROOT }); return mainAt; };
const BASE = git('merge-base', 'HEAD', 'origin/main');
/** This tree with one line spoiled. */
function spoiled(tag, file, from, to) { const at = path.join(TMP, tag); fs.cpSync(path.join(ROOT, 'app/lib'), path.join(at, 'app/lib'), { recursive: true }); const f = path.join(at, 'app/lib/backdrops', file), t = fs.readFileSync(f, 'utf8'); if (t.split(from).length !== 2) throw new Error(`not once in ${file}: ${from}`); fs.writeFileSync(f, t.replace(from, () => to)); return at; }
const play = (name, root) => new Promise((ok, no) => { const c = spawn(process.execPath, [path.join(__dirname, 'fly-the-land/journeys.cjs'), name, root], { cwd: ROOT }); let out = '', err = ''; c.stdout.on('data', (d) => { out += d; }); c.stderr.on('data', (d) => { err += d; }); c.on('exit', (e) => (e === 0 ? ok(Object.assign(JSON.parse(out).prints, { ground: JSON.parse(out).ground })) : no(new Error(`${name}: ${err.slice(-400)}`)))); });
const many = async (jobs, room = Math.max(1, os.cpus().length)) => { const out = []; let k = 0; await Promise.all(Array.from({ length: room }, async () => { while (k < jobs.length) { const n = k++; out[n] = await jobs[n](); } })); return out; };

async function same() {
  const keep = path.join(os.tmpdir(), `fly-main-${BASE.slice(0, 12)}-${EACH}.json`), known = fs.existsSync(keep) ? JSON.parse(fs.readFileSync(keep)) : null, bad = PLANTS ? spoiled('same', 'starfieldplus/terrain/globe.ts', 'LAND.hand === null || warming ? null', 'LAND.hand === null || warming ? 0') : null;
  if (known === null) mainTree();
  const got = await many([...NAMES.map((n) => () => play(n, ROOT)), ...(known ? [] : NAMES.map((n) => () => play(n, mainTree()))), ...(bad ? [() => play('ground', bad)] : [])]), main = known ?? Object.fromEntries(NAMES.map((n, k) => [n, got[NAMES.length + k]])); if (known === null) fs.writeFileSync(keep, JSON.stringify(main));
  claim(['orbit', 'ground', 'walk'].every((n) => got[NAMES.indexOf(n)].ground >= EACH / 4), `SAME: worlds with ground stand in them: drawn ${['orbit', 'ground', 'walk'].map((n) => got[NAMES.indexOf(n)].ground).join(', ')} times`);
  const off = NAMES.map((n, k) => got[k].filter((p, i) => p !== main[n][i]).length), sum = NAMES.length * EACH;
  claim(off.every((v) => v === 0) && NAMES.every((n, k) => got[k].length === EACH && main[n].length === EACH && new Set(main[n]).size > EACH * 0.9), `SAME: ${sum} pictures of ${NAMES.length} journeys (${NAMES.join(', ')}): ${off.reduce((a, b) => a + b, 0)} differ from main's (${BASE.slice(0, 9)}) in any cell`);
  if (bad) { const n = got.at(-1).filter((p, i) => p !== main.ground[i]).length; claim(n > 0, `  planted, the card asked for with no key: ${n} of ${EACH} pictures on the way to the ground differ`); }
}

/** The site's thread file out of a tree, module by module as the browser asks. */
const compiled = new Map(), code = (root, name) => { const file = path.join(root, 'app/lib', name.replace(/\.js$/, '.ts')); if (!name || !fs.existsSync(file)) return null; if (!compiled.has(file)) compiled.set(file, ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText.replace(/((?:from|import)\s*\(?\s*)(['"])(\.[^'"]*)\2/g, (_, a, q, to) => `${a}${q}${to}${fs.existsSync(path.join(path.dirname(file), `${to}.ts`)) ? '' : '/index'}.js${q}`).replace(/(new URL\((['"])[^'"]*)\.ts\2/g, '$1.js$2').replace(/new Worker\((new URL\([^)]*\))\)/g, "new Worker($1, { type: 'module' })")); return compiled.get(file); };
async function serve(trees) {
  const asked = {}, busy = new Set(); const server = http.createServer((q, a) => {
    const [, tree, ...rest] = q.url.split('?')[0].split('/'), name = rest.join('/'); let body = null, type = 'text/javascript';
    if (tree === '') { body = '<!doctype html><title>fly</title>'; type = 'text/html'; } else if (tree === 'land') { const f = path.join(ROOT, 'public/land', name); body = fs.existsSync(f) ? fs.readFileSync(f) : null; type = 'application/octet-stream'; (asked.land ??= []).push(name); }
    else if (name === 'thread.js' || name === 'on.js') body = fs.readFileSync(path.join(__dirname, 'fly-the-land', name)); else { (asked[tree] ??= []).push(name); body = code(trees[tree] ?? ROOT, name); }
    a.writeHead(body === null ? 404 : 200, { 'content-type': type });
    // (FLY_MBIT: the land's files come over one line of so many megabits, as they would to somebody's house.)
    if (tree === 'land' && process.env.FLY_MBIT && body !== null) { const each = (+process.env.FLY_MBIT * 1e6) / 8 / 50; let at = 0; const more = () => { const share = Math.max(1, busy.size); if (at >= body.length) { busy.delete(a); a.end(); return; } a.write(body.subarray(at, at + each / share)); at += each / share; setTimeout(more, 20); }; busy.add(a); more(); return; }
    a.end(body ?? ''); });
  await new Promise((r) => server.listen(0, '127.0.0.1', r)); return { url: `http://127.0.0.1:${server.address().port}/`, asked, close: () => server.close() };
}
const browser = async () => require('./round-ground/player.cjs').chromium.launch({ executablePath: findChrome(), args: [...GL_ARGS, '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
/** A job played by thread.js in a worker of its own. */
const thread = (page, tree, job) => page.evaluate(([t, j]) => new Promise((ok, no) => { const w = new Worker(`/${t}/thread.js`, { type: 'module' }), c = document.createElement('canvas').transferControlToOffscreen(); w.onmessage = (e) => { if (e.data?.done) { ok(e.data.done); w.terminate(); } }; w.onerror = (e) => no(new Error(e.message)); w.postMessage({ ...j, canvas: c }, [c]); }), [tree, job]);

async function quiet() {
  const trees = { mine: ROOT, main: mainTree(), ...(PLANTS ? { bad: spoiled('quiet', 'backdrops.worker.ts'.replace('backdrops', 'backdrop'), 'if (message.land !== undefined) sendForLand(message.land', "if (message.land !== undefined || true) sendForLand(message.land ?? 'card'") } : {}) }, S = await serve(trees), B = await browser();
  try {
    const out = Object.fromEntries(await Promise.all(Object.keys(trees).map(async (t) => { const page = await B.newPage(); await page.goto(S.url); const r = await thread(page, t, { w: 192, h: 108, steps: 60 }); return [t, r]; })));
    // (Main and this tree differ by the whole of the line's own files too; what is asked for is held against what this tree's files name by themselves when the switch file isn't there.)
    const extra = (t) => S.asked[t].filter((n) => /fly-the-land|terrain\/round\/|^backdrops\/last-hand\.js/.test(n)), mine = [...new Set(extra('mine'))];
    claim(mine.length === 1 && mine[0] === 'backdrops/fly-the-land.js' && (S.asked.land ?? []).length === (PLANTS ? S.asked.land?.length ?? 0 : 0) && out.mine.hand === false && out.mine.threads === out.main.threads && out.mine.failed.length === 0, `QUIET: of the land's files the thread has ${mine.join(', ')} alone; threads ${out.mine.threads} (main's ${out.main.threads}); no hand is made; new files besides, none of them the land's: ${S.asked.mine.filter((n) => !S.asked.main.includes(n) && !extra('mine').includes(n)).length}`);
    if (PLANTS) claim(extra('bad').length > 1, `  planted, sent for without the key: ${new Set(extra('bad')).size} files`);
  } finally { await B.close(); S.close(); }
}
/** One height: the page's picture beside the bench's (Temp/round-ground/stage.cjs), at the page's own eye, light and sky. */
async function beside(up) {
  const { open } = require('./fly-the-land/see.cjs'), { stage } = require('./round-ground/stage.cjs'), T = await open({ w: 320, h: 180 });
  try {
    await T.ask('ready', { things: true }); await T.ask('watch'); await T.ask('at', { up }); const told = await T.ask('whole', { most: 260 }).then(async (r) => { await T.ask('near', { anew: true }); await T.ask('steps', { n: up < 400 ? 90 : 40, hold: 0.1 }); return r; }), mine = await T.cells(), sky = await T.raw('behind'), { eye, look } = await T.ask('eye'); await T.close();
    const W = require('./round-ground/world.cjs'); W.OUT = path.join(__dirname, 'fly-the-land/out/lists'); const B = await stage({ w: 320, h: 180, look }); try { await require('./fly-the-land/lists.cjs').squares(B.page); await B.things(); /* (settled as the page is: its near things come in by a hundredth a picture, its shadows in shares) */ const draw = async (e) => { const px = new Uint8Array(sky); await B.picture(e, { whole: true, sky: px, blind: true }); const on = async (n) => { for (let k = 0; k < n; k += 1) await B.picture(e, { sky: px, blind: true, dt: 0.1 }); }; if (up < 400) await on(30); await B.page.evaluate(() => { round.near.shade = null; }); /* (the sun's squares laid anew here with all there is, as in the page: else each has them where and when it came in) */ await on(up < 400 ? 40 : 2); return (await B.picture(e, { sky: px, dt: 0.1 })).px; }, theirs = await draw(eye);
      const count = (a, b) => { let n = 0; for (let k = 0; k < a.length; k += 3) if (Math.max(Math.abs(a[k] - b[k]), Math.abs(a[k + 1] - b[k + 1]), Math.abs(a[k + 2] - b[k + 2])) > 8) n += 1; return (100 * n) / (a.length / 3); };
      const { png } = require('./world-ladder/lib.cjs'), dir = path.join(__dirname, 'fly-the-land/out'); fs.mkdirSync(dir, { recursive: true }); png(path.join(dir, `page-${up}.png`), mine, 320, 180); png(path.join(dir, `bench-${up}.png`), theirs, 320, 180);
      const bad = PLANTS ? count(mine, await draw({ ...eye, at: eye.at.map((v, k) => v + eye.right[k] * Math.max(0.05, up * 0.01)) })) : null; return { up, off: count(mine, theirs), bad, turns: told.turns }; } finally { await B.close(); }
  } catch (e) { return { up, off: 100, bad: 0, wrong: String(e).slice(0, 300) }; }
}
async function bench() {
  require('./fly-the-land/lists.cjs').asBench(); // (The bench reads the page's own files, squares and lists, by its own unpacker: the question is who draws, not how they are rounded.)
  const HEIGHTS = [400000, 40000, 4000, 160, 1.7], got = await many(HEIGHTS.map((up) => () => new Promise((ok) => { const c = spawn(process.execPath, [__filename, '--height', up, ...(PLANTS ? ['--plants'] : [])], { cwd: ROOT }); let out = ''; c.stdout.on('data', (d) => { out += d; }); c.on('exit', () => { try { ok(JSON.parse(out.split('\n').find((l) => l.startsWith('{')))); } catch { ok({ up, off: 100, bad: 0, wrong: out.slice(-300) }); } }); })), 3);
  claim(got.every((g) => g.off < 1), `BENCH: the page's picture and the bench's at one eye, sun and moment: cells of 100 that differ by over 8 steps of 255: ${got.map((g) => `${g.up} m ${g.off.toFixed(2)}${g.wrong ? ` (${g.wrong})` : ''}`).join(', ')}`);
  if (PLANTS) claim(got.every((g) => g.bad >= 1), `  planted, the eye a hundredth of its height aside: ${got.map((g) => g.bad.toFixed(1)).join(', ')}`);
}
/** A fall by the wheel, land not waited for by the check. `bare`: pictures with next to no land; `holes`: with a cell at the foot that nothing of the land covers. */
async function wheel(T, rolls, until = 0) {
  await T.ask('watch'); await T.ask('kinds'); let bare = 0, holes = 0, seen = 0, low = null; const t = Date.now(), where = [];
  for (let roll = 0; roll < rolls || (until > 0 && !(low?.up < 3) && Date.now() - t < until); roll += 1) for (let k = 0; k < 4; k += 1) {
    low = await T.ask('steps', { n: 1, each: 3, act: k === 0 && roll < rolls ? 'wheel-in' : null, hold: 0.05 }); const a = await T.cells(), s = await T.cells('behind'); let same = 0, hole = 0;
    for (let i = 0; i < a.length; i += 3) { const other = a[i] !== s[i] || a[i + 1] !== s[i + 1] || a[i + 2] !== s[i + 2]; if (!other && i / 3 >= 240 * 100) hole += 1; if (other) same += 1; } /* (what the page itself put there is seen: no land over it) */
    seen += 1; if (same < 240 * 135 * 0.2) bare += 1; if (roll > 6 && hole > 0) { holes += 1; where.push({ roll, k, up: +low.up?.toFixed(1), cells: hole, ground: await T.ask('ground') }); if (where.length < 3) { fs.mkdirSync(path.join(__dirname, 'fly-the-land/out/holes'), { recursive: true }); const { png } = require('./world-ladder/lib.cjs'), name = path.join(__dirname, 'fly-the-land/out/holes', `${process.pid}-${Date.now()}`); png(`${name}.png`, a, 240, 135); png(`${name}-behind.png`, s, 240, 135); fs.writeFileSync(`${name}.json`, JSON.stringify(await T.ask('pieces'))); } }
  }
  if (where.length) console.log('     holes:', JSON.stringify(where.slice(0, 6)));
  return { bare, holes, seen, low, kinds: await T.ask('kinds') };
}
const ON = 'fly-the-land-on.ts', see = (o) => require('./fly-the-land/see.cjs').open({ w: 240, h: 135, ...o }), planted = (tag, from, to, file = ON) => ({ tree: 'bad', trees: { bad: spoiled(tag, file, from, to) } });
async function fallOne(o = {}) { const T = await see(o); try { await T.ask('ready'); return { ...(await wheel(T, 27)), T }; } catch (e) { await T.close(); throw e; } }
const lose = async (T) => { await T.ask('kinds'); await T.ask('lose'); const after = await T.ask('steps', { n: 3, each: 1 }), kinds = await T.ask('kinds'), px = await T.cells(); let lit = 0; for (let i = 240 * 100 * 3; i < px.length; i += 3) if (px[i] + px[i + 1] + px[i + 2] > 0) lit += 1; return { after, kinds, lit: (100 * lit) / (240 * 35) }; };
const fine = (f) => f.bare === 0 && f.holes === 0 && f.kinds.every((k) => k === 'shown');
/** From orbit nothing of the land stands out into the sky, from the first picture with land on: cells of it more than a cell outside the ball. */
async function rays(o = {}) { const T = await see({ w: 320, h: 180, ...o }); try { await T.ask('ready'); await T.ask('watch'); let most = 0; for (let k = 0; k < 30; k += 1) { await T.ask('steps', { n: 1, each: 2 }); const c = await T.cells(), s = await T.cells('behind'); let n = 0; for (let y = 0; y < 180; y += 1) for (let x = 0; x < 320; x += 1) { const i = (y * 320 + x) * 3; if (Math.hypot(x + 0.5 - 160, y + 0.5 - 90) > 86 && (c[i] !== s[i] || c[i + 1] !== s[i + 1] || c[i + 2] !== s[i + 2])) n += 1; } most = Math.max(most, n); } return most; } finally { await T.close(); } }
async function fall() {
  const coarse = PLANTS ? planted('rays', 'drawer.drawn.length > 0 && drawer.drawn.every((d) => d.node.g > 0)', 'drawer.drawn.length > 0') : null; if (coarse) { const f = path.join(coarse.trees.bad, 'app/lib/backdrops', ON), t = fs.readFileSync(f, 'utf8'); fs.writeFileSync(f, t.replace('const steps = Math.min(KNOBS.stepCells, ', 'const steps = Math.max(40, ')); }
  const [r0, r1] = await Promise.all([rays(), coarse ? rays(coarse) : null]); claim(r0 === 0, `RIM: 30 pictures from orbit, the first with land on: ${r0} cells of land outside the ball`); if (r1 !== null) claim(r1 > 0, `  planted, a whole face of the ball drawn at once: ${r1} cells`);
  const f = await fallOne(); claim(fine(f) && f.low.up < 3, `LAND: a fall by the wheel in ${f.seen} pictures, to ${f.low.up?.toFixed(1)} m: ${f.bare} without land, ${f.holes} with a hole at the foot, ${f.kinds.filter((k) => k !== 'shown').length} not by the card`);
  const l = await lose(f.T); await f.T.close(); claim(l.kinds[0] === 'again' && l.after.words.at(-1) === "THE GRAPHICS CARD WAS LOST: TODAY'S GROUND" && l.after.failed.length === 0 && l.lit > 90, `LOST: the card taken away at the foot: that very picture is drawn again with today's ground (${l.lit.toFixed(0)} of 100 cells at the foot), and says "${l.after.words.at(-1)}"`);
  const none = async (o) => { const N = await see({ land: 'card', ...o }); try { return await N.ask('ready', { most: 30000 }); } finally { await N.close(); } }, r = await none(); claim(!r.land && r.words.at(-1).startsWith('NO GRAPHICS CARD') && r.failed.length === 0, `NONE: only a card the processor imitates: "${r.words.at(-1)}", no error`);
  if (!PLANTS) return;
  const b = await fallOne(planted('land', 'drawer.draw(gl, it); });', 'if (SEEN.pictures % 9 !== 8) drawer.draw(gl, it); });')); await b.T.close(); claim(!fine(b), `  planted, every ninth picture's land left out: ${b.bare} without land`);
  const c = await see(planted('lost', "if (dead || picture === null) return owed ? 'again' : 'old';", "if (dead || picture === null) return 'old';")); await c.ask('ready'); await c.ask('watch'); await c.ask('at', { up: 100 }); await c.ask('steps', { n: 4 }); await c.ask('kinds'); await c.ask('lose'); await c.ask('steps', { n: 1 }); const bad = await c.ask('kinds'); await c.close(); claim(bad[0] !== 'again', `  planted, that picture put there as it was: "${bad[0]}"`);
  const n = await none(planted('none', "CARE.soft = key === 'soft';", 'CARE.soft = true;')); claim(n.land, '  planted, the imitated card taken for a real one: it draws');
}
/** Land grown in the page's own threads: the bench's to the last bit; and another living world from orbit to the ground. */
const grown = (...a) => new Promise((ok, no) => { const c = spawn(process.execPath, [path.join(__dirname, 'fly-the-land/grown.cjs'), ...a], { cwd: ROOT }); let out = ''; c.stdout.on('data', (d) => { out += d; }); c.on('exit', () => { try { ok(JSON.parse(out.trim().split('\n').at(-1))); } catch { no(new Error(out.slice(-300))); } }); });
async function any(times = 0) {
  const one = async (o = {}) => { const T = await see(o); try { await T.ask('ready'); const w = await T.ask('visit', { kind: 'temperate', nth: 1 }), was = (await T.ask('say')).pictures; let r = null; for (let k = 0; k < 600; k += 1) { r = await T.ask('steps', { n: 1, hold: 0.05 }); if (r.pictures > was + 1) break; } await T.ask('day'); await T.ask('steps', { n: 10 }); const f = await wheel(T, 26, 70000); return { ...f, w, grown: await T.ask('grown'), failed: r.failed }; } finally { await T.close(); } };
  // BURST: all that is grown comes free in one picture, as happens when a coarse square is the last to be done, and the threads that make it ready for the card take a second and a half.
  const burst = (tag, cured) => { const o = planted(tag, 'if (S.l < least) {', 'if (least === 99) {'), at = path.join(o.trees.bad, 'app/lib/backdrops'), change = (file, from, to) => { const f = path.join(at, file), t = fs.readFileSync(f, 'utf8'); if (t.split(from).length !== 2) throw new Error(`not once in ${file}: ${from}`); fs.writeFileSync(f, t.replace(from, () => to)); };
    change('starfieldplus/terrain/round/land-helper.ts', 't.onmessage = (e) => this.hear(e.data, k);', 't.onmessage = (e) => { setTimeout(() => this.hear(e.data, k), 1500); };'); if (!cured) change(ON, 'Math.log(least), late);', 'Math.log(least));'); return o; };
  const bursts = async () => { const [s0, s1] = await Promise.all([one(burst('burst', true)), PLANTS ? (async () => { let f = null, n = 0; do { n += 1; f = await one(burst(`burst-off-${n}`, false)); } while (fine(f) && n < 4); return { ...f, falls: n }; })() : null]); claim(fine(s0) && s0.low.up < 5000, `BURST: many levels grown come free at once: ${s0.seen} pictures down to ${s0.low.up?.toFixed(1)} m, ${s0.bare} without land, ${s0.holes} with a hole at the foot`); if (s1) claim(!fine(s1), `  planted, the fall not waiting for what is drawn (it hangs on chance: up to four falls), in fall ${s1.falls}: ${s1.holes} pictures with a hole at the foot, ${s1.bare} without land, down to ${s1.low.up?.toFixed(1)} m`); };
  if (times < 0) return bursts();
  for (let k = 0; k < times; k += 1) { const f = await one(); claim(fine(f), `FALLS: ${k + 1}: ${f.seen} pictures down to ${f.low.up?.toFixed(1)} m, ${f.bare} without land, ${f.holes} with a hole at the foot`); } if (times > 0) return; /* (what is rare: `--only FALLS`, several of these side by side) */
  const [g, bad] = await Promise.all([grown(), PLANTS ? grown('plant') : null]); claim(g.out.length === 7 && g.out.every((q) => q.off === 0), `GROWN: squares of the page's own grower beside the bench's, levels ${g.out.map((q) => q.name[0]).join(', ')}: ${g.out.reduce((a, q) => a + q.off, 0)} numbers differ; ${g.out.map((q) => q.ms).join(', ')} ms`);
  if (bad) claim(bad.out.some((q) => q.off > 0), `  planted, one size of wood a kilometre wider: ${bad.out.reduce((a, q) => a + q.off, 0)} numbers differ`);
  const f = await one(); claim(fine(f) && f.low.up < 3 && f.grown.grown > 50 && f.failed.length === 0, `ANY: another living world (${f.w.kind ?? 'temperate'}, its sun ${f.w.heat.toFixed(2)}), by the wheel to ${f.low.up?.toFixed(1)} m in ${f.seen} pictures: ${f.bare} without land, ${f.holes} with a hole at the foot; ${f.grown.grown} squares grown on the way`);
  await bursts();
  if (PLANTS) { const b = await one(planted('any', 'Math.max(asked, Math.log(least), late);', 'asked;')); claim(!fine(b), `  planted, the fall not waiting for its land: ${b.holes} pictures with a hole at the foot`); }
}
module.exports = { serve, browser, thread, spoiled, claim, ROOT, many };
if (require.main === module) if (arg('--height')) beside(+arg('--height')).then((r) => { console.log(JSON.stringify(r)); process.exit(0); }); else (async () => { const t = Date.now(); if (wants('SAME')) await same(); if (wants('QUIET')) await quiet(); if (wants('BENCH')) await bench(); if (wants('LAND')) await fall(); if (wants('ANY')) await any(); if (only?.includes('FALLS')) await any(6); if (only?.includes('BURST')) await any(-1); console.log(`${reds === 0 ? 'HOLDS' : `${reds} RED`}, ${((Date.now() - t) / 1000).toFixed(0)} s`); process.exit(reds === 0 ? 0 : 1); })().catch((e) => { console.error(e); process.exit(2); });
