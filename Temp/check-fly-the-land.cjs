/**
 * FLY THE LAND (docs/lanes/fly-the-land/BRIEF.md).      node Temp/check-fly-the-land.cjs [--only SAME,QUIET,...] [--plants]
 *   SAME    without the key: six journeys, 1,008 pictures, cell for cell those of `main` (each tree of files plays them by itself, on the same clock and dice)
 *   QUIET   without the key: the page's own thread file in a real browser asks for the files main's asks for and the one switch, no more, starts as many threads, and no hand is made
 *   BENCH   with it, over the prepared world: the page's picture and the bench's at the same eye, sun and moment differ in under 1 cell of 100 at five heights
 *   LAND    a fall by the wheel: no picture without land once it is in; the card lost: today's ground in that very picture; no card: words and today's ground
 *   FIRST   the first visit: no program is asked anything, nor used, before it says that it is done; none that is long writes more than one picture; `close` is drawn with once before any ground is; and until the new land lies over today's the sky's thread never stands still for 200 ms
 *   HAND    (part of FIRST) the same with the hand at rest over the land: from orbit straight down to 450 m, until the words are there and the ring is drawn, no program is asked anything before it is done. Its fault is the real one: the files of 02df50821
 *   GATE    another world, and a picture that is content with coarse ground: the eye may go only as deep as there is ground under it, and comes down all the same, for whoever waits asks
 *   ANY     another living world from orbit to the ground, its land and what lies on it made by the record's two helpers (their squares are held to the bench's in check-record-alive.cjs): no picture without land or with a hole
 *   AWAY    nobody has seen the land for a while: no square, no helper and nothing on the card is left of it; somebody comes back: it is there again as on the first visit, and a fall by the wheel is whole
 *   CLOSED  the land's files are closed while nobody reads them: with all of them shut and the store empty, half way down, the land comes back whole, and not one square that a file has is grown by the helpers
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
/** The files as they were at a commit. */
const asOf = (commit) => { const at = path.join(TMP, `at-${commit}`); if (!fs.existsSync(at)) { fs.mkdirSync(at); execFileSync('sh', ['-c', `git archive ${commit} app/lib | tar -x -C "${at}"`], { cwd: ROOT }); } return at; };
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
  const asked = {}; const server = http.createServer((q, a) => {
    const [, tree, ...rest] = q.url.split('?')[0].split('/'), name = rest.join('/'); let body = null, type = 'text/javascript';
    if (tree === '') { body = '<!doctype html><title>fly</title>'; type = 'text/html'; } else if (tree === 'land') { const f = path.join(ROOT, 'public/land', name); body = fs.existsSync(f) ? fs.readFileSync(f) : null; type = 'application/octet-stream'; (asked.land ??= []).push(name); }
    else if (name === 'thread.js' || name === 'on.js') body = fs.readFileSync(path.join(__dirname, 'fly-the-land', name)); else { (asked[tree] ??= []).push(name); body = code(trees[tree] ?? ROOT, name); }
    a.writeHead(body === null ? 404 : 200, { 'content-type': type }); a.end(body ?? ''); });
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
    const extra = (t) => S.asked[t].filter((n) => /fly-the-land|terrain\/round\/|^backdrops\/last-hand\.js/.test(n)), mine = [...new Set(extra('mine'))].sort();
    claim(mine.join() === 'backdrops/fly-the-land-send.js,backdrops/fly-the-land.js' /* the switch, and the dozen lines that would send for the rest */ && (S.asked.land ?? []).length === (PLANTS ? S.asked.land?.length ?? 0 : 0) && out.mine.hand === false && out.mine.threads === out.main.threads && out.mine.failed.length === 0, `QUIET: of the land's files the thread has ${mine.join(', ')} alone; threads ${out.mine.threads} (main's ${out.main.threads}); no hand is made; new files besides, none of them the land's: ${S.asked.mine.filter((n) => !S.asked.main.includes(n) && !extra('mine').includes(n)).length}`);
    if (PLANTS) claim(extra('bad').length > 1, `  planted, sent for without the key: ${new Set(extra('bad')).size} files`);
  } finally { await B.close(); S.close(); }
}
/** One height: the page's picture beside the bench's (Temp/round-ground/stage.cjs), at the page's own eye, light and sky. */
async function beside(up) {
  const { open } = require('./fly-the-land/see.cjs'), { stage } = require('./round-ground/stage.cjs'), T = await open({ w: 320, h: 180 });
  try {
    await T.ask('ready', { things: true }); await T.ask('watch'); await T.ask('at', { up }); /* (The hand is there, low down, and has done nothing: its ring isn't drawn, for it is no land, and the card is let finish the programs for rocks, for meanwhile the last picture stays.) */ await T.ask('run', { with: up, code: `S.hands.draw = () => {}; if (more < 6000) for (const t = performance.now(); performance.now() - t < 60000 && !S.round.rocksReady;) { step(); await rest(10); } return true;` }); const told = await T.ask('whole', { most: 260 }).then(async (r) => { await T.ask('near', { anew: true }); await T.ask('steps', { n: up < 400 ? 90 : 40, hold: 0.1 }); return r; }), mine = await T.cells(), sky = await T.raw('behind'), { eye, look } = await T.ask('eye'); await T.close();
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
  await T.ask('watch'); await T.ask('kinds'); let bare = 0, holes = 0, seen = 0, low = null; const t = Date.now();
  for (let roll = 0; roll < rolls || (until > 0 && !(low?.up < 3) && Date.now() - t < until); roll += 1) for (let k = 0; k < 4; k += 1) {
    low = await T.ask('steps', { n: 1, each: 3, act: k === 0 && roll < rolls ? 'wheel-in' : null, hold: 0.05 }); const a = await T.cells(), s = await T.cells('behind'); let same = 0, hole = 0;
    for (let i = 0; i < a.length; i += 3) { const other = a[i] !== s[i] || a[i + 1] !== s[i + 1] || a[i + 2] !== s[i + 2]; if (!other && i / 3 >= 240 * 100) hole += 1; if (other) same += 1; } /* (what the page itself put there is seen: no land over it) */
    seen += 1; if (same < 240 * 135 * 0.2) bare += 1; if (roll > 6 && hole > 0) holes += 1;
  }
  return { bare, holes, seen, low, kinds: await T.ask('kinds') };
}
const ON = 'fly-the-land-on.ts', see = (o) => require('./fly-the-land/see.cjs').open({ w: 240, h: 135, ...o }), planted = (tag, from, to, file = ON) => ({ tree: 'bad', trees: { bad: spoiled(tag, file, from, to) } });
async function fallOne(o = {}) { const T = await see(o); try { await T.ask('ready'); return { ...(await wheel(T, 27)), T }; } catch (e) { await T.close(); throw e; } }
const lose = async (T) => { await T.ask('kinds'); await T.ask('lose'); const after = await T.ask('steps', { n: 3, each: 1 }), kinds = await T.ask('kinds'), px = await T.cells(); let lit = 0; for (let i = 240 * 100 * 3; i < px.length; i += 3) if (px[i] + px[i + 1] + px[i + 2] > 0) lit += 1; return { after, kinds, lit: (100 * lit) / (240 * 35) }; };
const fine = (f) => f.bare === 0 && f.holes === 0 && f.kinds.every((k) => k === 'shown');
async function fall() {
  const f = await fallOne(); claim(fine(f) && f.low.up < 3, `LAND: a fall by the wheel in ${f.seen} pictures, to ${f.low.up?.toFixed(1)} m: ${f.bare} without land, ${f.holes} with a hole at the foot, ${f.kinds.filter((k) => k !== 'shown').length} not by the card`);
  const l = await lose(f.T); await f.T.close(); claim(l.kinds[0] === 'again' && l.after.words.at(-1) === "THE GRAPHICS CARD WAS LOST: TODAY'S GROUND" && l.after.failed.length === 0 && l.lit > 90, `LOST: the card taken away at the foot: that very picture is drawn again with today's ground (${l.lit.toFixed(0)} of 100 cells at the foot), and says "${l.after.words.at(-1)}"`);
  const none = async (o) => { const N = await see({ land: 'card', ...o }); try { return await N.ask('ready', { most: 30000 }); } finally { await N.close(); } }, r = await none(); claim(!r.land && r.words.at(-1).startsWith('NO GRAPHICS CARD') && r.failed.length === 0, `NONE: only a card the processor imitates: "${r.words.at(-1)}", no error`);
  if (!PLANTS) return;
  const b = await fallOne(planted('land', 'drawer.draw(gl, it); if (ready)', 'if (SEEN.pictures % 9 !== 8) drawer.draw(gl, it); if (ready)')); await b.T.close(); claim(!fine(b), `  planted, every ninth picture's land left out: ${b.bare} without land`);
  const c = await see(planted('lost', "if (dead || picture === null) return owed ? 'again' : 'old';", "if (dead || picture === null) return 'old';")); await c.ask('ready'); await c.ask('watch'); await c.ask('at', { up: 100 }); await c.ask('steps', { n: 4 }); await c.ask('kinds'); await c.ask('lose'); await c.ask('steps', { n: 1 }); const bad = await c.ask('kinds'); await c.close(); claim(bad[0] !== 'again', `  planted, that picture put there as it was: "${bad[0]}"`);
  const n = await none(planted('none', "CARE.soft = key === 'soft';", 'CARE.soft = true;')); claim(n.land, '  planted, the imitated card taken for a real one: it draws');
}
/** THE FIRST VISIT, from the first picture until the new land lies over today's. By itself (a clock is read): the middle of three goes. */
async function first() {
  const go = async (o = {}) => { const T = await see(o); try { const g = await T.ask('gaps', { ms: 25000, until: 'land' }), p = await T.ask('programs'); return { ...g, early: p.early, wide: p.all.filter((q) => q.outs > 1 && q.lines > 100).map((q) => q.name), used: p.all.filter((q) => q.name !== 'close' && q.use !== null).length }; } finally { await T.close(); } }, middle = (l) => [...l].sort((a, b) => a.gap - b.gap)[l.length >> 1];
  const runs = []; for (let k = 0; k < 3; k += 1) runs.push(await go()); const m = middle(runs), early = [...new Set(runs.flatMap((r) => r.early))], wide = [...new Set(runs.flatMap((r) => r.wide))];
  claim(runs.every((r) => r.landed !== null && r.failed.length === 0) && early.length === 0 && wide.length === 0, `FIRST: ${m.used} programs in use, ${early.length} questions to one that wasn't done${early.length ? ` (${early.slice(0, 3).join(', ')})` : ''}, ${wide.length} long ones that write several pictures`);
  claim(m.gap < 200, `FIRST: the land is there after ${(m.landed / 1000).toFixed(1)} s; until 3 s later the sky's thread stood still for ${runs.map((r) => r.gap.toFixed(0)).join(', ')} ms at the most`);
  /* (The two of the map and the ground's five; in orbit no ground is made.) */ const early_ = (r) => r.landed !== null && r.stores.length >= 7; claim(runs.every(early_), `FIRST: all 7 stores on the card are laid out while one is still in orbit: ${runs.map((r) => r.stores.length).join(', ')}, the last ${runs.map((r) => ((Math.max(...r.stores) - r.landed) / 1000).toFixed(1)).join(', ')} s after the land was shown`);
  if (!PLANTS) return;
  { const k = await go(planted('lay', 'this.lay(c); this.tryClose', 'this.tryClose', 'starfieldplus/terrain/round/round.ts')); claim(!early_(k), `  planted, laid out by the first ground itself: ${k.stores.length} in orbit`); }
  // (These three side by side: a busy machine can't hide any of them.)
  const [b, w, s] = await Promise.all([go(planted('first', 'if (can === null || gl.getProgramParameter(p, can.COMPLETION_STATUS_KHR) === true) {', 'if (true) {', 'starfieldplus/terrain/round/programs.ts')), go(planted('wide', 'layout(location = 0) out highp uvec4 oU; vec4 oA,', 'layout(location = 0) out highp uvec4 oU; layout(location = 1) out highp uvec4 oV; vec4 oA,', 'starfieldplus/terrain/round/words.ts')), go(planted('slice', 'const SLICE = 12;', 'const SLICE = 1e9;'))]);
  claim(b.early.length > 0, `  planted, asked at once how they came out: ${b.early.length} questions too early`); claim(w.wide.length > 0, `  planted, a long program that writes two pictures: ${w.wide.join(', ')}`); claim(s.gap >= 200, `  planted, the prepared world looked for in one go: ${s.gap.toFixed(0)} ms`);
}
/** THE HAND AT REST, straight down from a page just opened: what was asked of a program too early, until the ring has been drawn for a while. */
async function hand() {
  const go = async (o = {}) => { const T = await see(o); try { await T.ask('ready', { things: true, most: 150000 }); await T.ask('at', { up: 450 }); const r = await T.ask('run', { code: `let ring = 0; for (const t = performance.now(); performance.now() - t < 60000 && ring < 10;) { step(); await rest(10); if (lines.at(-1)?.shown === true && S.round.rocksReady) ring += 1; } return { ring, failed: S.failed };` }), p = await T.ask('programs'); return { ...r, early: p.early, used: p.all.filter((q) => q.use !== null).length }; } finally { await T.close(); } };
  const [r, b] = await Promise.all([go(), ...(PLANTS ? [go({ tree: 'bad', trees: { bad: asOf('02df50821') } })] : [])]);
  claim(r.ring === 10 && r.failed === null && r.early.length === 0, `HAND: at rest with words and ring, ${r.used} programs in use: ${r.early.length} questions to one that wasn't done${r.early.length ? ` (${r.early.slice(0, 3).join(', ')})` : ''}`);
  if (b) claim(b.early.length > 0, `  the files of 02df50821, the ring's program asked at its first drawing: ${b.early.length} (${b.early.slice(0, 2).join(', ')})`);
}
/** Another living world from orbit to the ground. `content`: its picture asks for nothing finer than this level. */
const other = async (o = {}) => { const T = await see(o); try { await T.ask('ready'); const w = await T.ask('visit', { kind: 'temperate', nth: 1 }), was = (await T.ask('say')).pictures; let r = null, laid = 0; await T.ask('watch'); void was; /* (Until its land lies there the small ball stands there, drawn by the page: rolled meanwhile, for the hand is not to wait.) */ for (let k = 0; k < 6; k += 1) await T.ask('steps', { n: 1, act: 'wheel-in', hold: 0.05 }); for (const t0 = Date.now(); laid < 5 && Date.now() - t0 < 60000;) { r = await T.ask('steps', { n: 1, hold: 0.05 }); laid += (await T.ask('kinds')).filter((q) => q === 'shown').length; } await T.ask('day'); await T.ask('steps', { n: 10 }); if (o.content) await T.ask('content', { most: o.content }); const f = await wheel(T, 26, o.content ? 50000 : 70000); return { ...f, w, grown: await T.ask('grown'), failed: r.failed }; } finally { await T.close(); } };
async function any() {
  const one = other;
  const f = await one(); claim(fine(f) && f.low.up < 3 && f.grown.grown > 50 && f.failed.length === 0, `ANY: another living world (${f.w.kind ?? 'temperate'}, its sun ${f.w.heat.toFixed(2)}), by the wheel to ${f.low.up?.toFixed(1)} m in ${f.seen} pictures: ${f.bare} without land, ${f.holes} with a hole at the foot; ${f.grown.grown} squares grown on the way`);
  if (PLANTS) { const b = await one(planted('any', 'const WAITS = 9;', 'const WAITS = 0;')); claim(!fine(b), `  planted, the fall not waiting for its land: ${b.holes} pictures with a hole at the foot`); }
}
/** Left, let go, and come back to. */
async function away() {
  const one = async (o = {}, back = true) => { const T = await see(o); try { await T.ask('ready'); await T.ask('watch'); await T.ask('steps', { n: 8, act: 'wheel-in', hold: 0.05 }); const left = await T.ask('leave', { most: back ? 20000 : 4000 }); if (!back) return { left }; const r = await T.ask('ready'), f = await wheel(T, 27); return { left, r, f }; } finally { await T.close(); } };
  const a = await one(), gone = (l) => l.times === 1 && l.card && l.round && l.files && l.hand && l.kept === 0;
  claim(gone(a.left), `AWAY: left alone it lets go of everything: its squares (${a.left.kept} bytes left), its drawer, its files, the hand, the card`); claim(a.r.land && a.r.failed.length === 0 && fine(a.f) && a.f.low.up < 3, `AWAY: come back to, it is there again, and a fall of ${a.f.seen} pictures to ${a.f.low.up?.toFixed(1)} m: ${a.f.bare} without land, ${a.f.holes} with a hole at the foot`);
  if (!PLANTS) return;
  const [c, k, h] = await Promise.all([one(planted('card', 'files?.end(); letGo(); REST.times += 1;', 'files?.end(); REST.times += 1;'), false), one(planted('store', 'files?.end(); letGo(); REST.times += 1;', 'letGo(); REST.times += 1;'), false), one(planted('hand', 'hands.end(); where = null; // (The hand holds', '// (The hand holds'), false)]); claim(!gone(h.left), `  planted, the hand holding on to the drawer: seen (${h.left.hand})`); claim(!gone(c.left), '  planted, the card not handed back: seen'); claim(!gone(k.left), `  planted, the squares kept: ${(k.left.kept / 1e6).toFixed(0)} MB left`);
}
/** The files shut half way down. */
async function closed() {
  const one = async (o = {}) => { const T = await see(o); try { await T.ask('ready'); await T.ask('watch'); await wheel(T, 14); const c = await T.ask('close', {}); await T.ask('kinds'); const f = await wheel(T, 13, 60000); await T.ask('steps', { n: 60, hold: 0.05 }); const was = (await T.ask('grown')).opened; await T.ask('steps', { n: 120, hold: 0.05 }); return { c, f, again: (await T.ask('grown')).opened - was }; } finally { await T.close(); } }, good = (r) => r.c.shut === r.c.books && r.c.books > 3 && r.c.open > 0 && r.c.asked.length === 0 && fine(r.f) && r.f.low.up < 3;
  const a = await one(); claim(a.again <= 4, `CLOSED: at rest at the bank, 120 pictures: ${a.again} squares opened anew`); claim(good(a), `CLOSED: ${a.c.shut} of ${a.c.books} files shut half way down, ${a.c.open} open again soon after; ${a.c.asked.length} of their squares asked of the helpers${a.c.asked.length ? ` (${a.c.asked.join(', ')})` : ''}; on to ${a.f.low.up?.toFixed(1)} m: ${a.f.bare} pictures without land, ${a.f.holes} with a hole at the foot`);
  if (!PLANTS) return;
  const [g, n] = await Promise.all([one(planted('grown', 'this.deep?.ask(names.filter((n) => !this.packed.has(rootOf(n))));', 'this.deep?.ask(names);')), one(planted('shut', 'this.opening = true; this.unpack()', 'this.opening = true; new Promise<ArrayBuffer>(() => undefined)', 'fly-the-land-book.ts')).catch((e) => ({ c: { shut: 0, books: 9 }, wrong: String(e).slice(0, 80) }))]); claim(!good(g), `  planted, a closed file's squares grown: ${g.c.asked.length} and more asked of the helpers`); claim(!good(n), '  planted, a file that never opens again: seen');
}
module.exports = { serve, browser, thread, spoiled, asOf, claim, ROOT, many };
/** THE FALL WAITS ONLY FOR WHAT IS ASKED FOR. (Left to chance, two flights in sixteen stood still for good, where the picture had enough.) */
async function gate() {
  const f = await other({ content: 3 }); claim(f.low.up < 3 && f.failed.length === 0, `GATE: the picture content with level 3: down to ${f.low.up?.toFixed(1)} m in ${f.seen} pictures`);
  if (!PLANTS) return; const b = await other({ content: 3, ...planted('gate', 'this.foot = p === null ? null :', 'this.foot = p !== null || p === null ? null :') }); claim(b.low.up > 100, `  planted, nobody asks for what the fall waits for: it stands still at ${b.low.up?.toFixed(0)} m`);
}
if (require.main === module) if (arg('--height')) beside(+arg('--height')).then((r) => { console.log(JSON.stringify(r)); process.exit(0); }); else (async () => { const t = Date.now(); if (wants('SAME')) await same(); if (wants('QUIET')) await quiet(); if (wants('BENCH')) await bench(); if (wants('LAND')) await fall(); if (wants('FIRST')) await first(); if (wants('FIRST') || wants('HAND')) await hand(); if (wants('ANY')) await any(); if (wants('GATE')) await gate(); if (wants('AWAY')) await away(); if (wants('CLOSED')) await closed(); console.log(`${reds === 0 ? 'HOLDS' : `${reds} RED`}, ${((Date.now() - t) / 1000).toFixed(0)} s`); process.exit(reds === 0 ? 0 : 1); })().catch((e) => { console.error(e); process.exit(2); });
