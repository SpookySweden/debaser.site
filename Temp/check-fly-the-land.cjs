/**
 * FLY THE LAND (docs/lanes/fly-the-land/BRIEF.md).      node Temp/check-fly-the-land.cjs [--only SAME,QUIET,...] [--plants]
 *   SAME    without the key: six journeys, 1,008 pictures, cell for cell those of `main` (each tree of files plays them by itself, on the same clock and dice)
 *   QUIET   without the key: the page's own thread file in a real browser asks for the files main's asks for and the one switch, no more, starts as many threads, and no hand is made
 *   BENCH   with it, over the prepared world: the page's picture and the bench's at the same eye, sun and moment differ in under 1 cell of 100 at five heights
 *   LAND    a fall by the wheel: no picture without land once it is in; the card lost: today's ground in that very picture; no card: words and today's ground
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
  const asked = {}; const server = http.createServer((q, a) => {
    const [, tree, ...rest] = q.url.split('?')[0].split('/'), name = rest.join('/'); let body = null, type = 'text/javascript';
    if (tree === '') { body = '<!doctype html><title>fly</title>'; type = 'text/html'; } else if (tree === 'land') { const f = path.join(process.env.LAND_FILES ?? path.join(ROOT, 'public/land'), name); body = fs.existsSync(f) ? fs.readFileSync(f) : null; type = 'application/octet-stream'; (asked.land ??= []).push(name); }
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
/** A fall by the wheel at the page's own pace, land not waited for: every picture has land; then the card taken away. */
async function fall() {
  const { open } = require('./fly-the-land/see.cjs'), T = await open({ w: 240, h: 135 });
  try {
    await T.ask('ready'); await T.ask('watch'); await T.ask('kinds'); let bare = 0, seen = 0, skies = 0;
    for (let roll = 0; roll < 27; roll += 1) for (let k = 0; k < 4; k += 1) { await T.ask('steps', { n: 1, each: 3, act: k === 0 ? 'wheel-in' : null, hold: 0.05 }); const a = await T.cells(), s = await T.cells('behind'); let same = 0, dark = 0; for (let i = 0; i < a.length; i += 3) { if (s[i] + s[i + 1] + s[i + 2] === 0 && a[i] + a[i + 1] + a[i + 2] === 0 && i / 3 >= 240 * 100) dark += 1; if (a[i] !== s[i] || a[i + 1] !== s[i + 1]) same += 1; } seen += 1; if (same < 240 * 135 * 0.2) bare += 1; if (roll > 6 && dark > 0) skies += 1; }
    const kinds = await T.ask('kinds'), low = await T.ask('say');
    claim(bare === 0 && skies === 0 && kinds.every((k) => k === 'shown') && low.up < 3, `LAND: a fall by the wheel in ${seen} pictures, to ${low.up?.toFixed(1)} m: ${bare} without land, ${skies} with a hole at the foot, ${kinds.filter((k) => k !== 'shown').length} not by the card`);
    await T.ask('lose'); const after = await T.ask('steps', { n: 3, each: 1 }), k2 = await T.ask('kinds'), px = await T.cells(); let lit = 0; for (let i = 240 * 100 * 3; i < px.length; i += 3) if (px[i] + px[i + 1] + px[i + 2] > 0) lit += 1;
    claim(k2[0] === 'again' && after.words.at(-1) === "THE GRAPHICS CARD WAS LOST: TODAY'S GROUND" && after.failed.length === 0 && lit > 240 * 35 * 0.9, `LOST: the card taken away at the foot: that very picture is drawn again with today's ground (${((100 * lit) / (240 * 35)).toFixed(0)} of 100 cells at the foot), and says "${after.words.at(-1)}"`);
  } finally { await T.close(); }
  const N = await open({ w: 240, h: 135, land: 'card' }); try { const r = await N.ask('ready', { most: 40000 }); claim(!r.land && r.words.at(-1).startsWith('NO GRAPHICS CARD') && r.failed.length === 0, `NONE: only a card the processor imitates: "${r.words.at(-1)}", no error`); } finally { await N.close(); }
}
module.exports = { serve, browser, thread, spoiled, claim, ROOT, many };
if (require.main === module) if (arg('--height')) beside(+arg('--height')).then((r) => { console.log(JSON.stringify(r)); process.exit(0); }); else (async () => { const t = Date.now(); if (wants('SAME')) await same(); if (wants('QUIET')) await quiet(); if (wants('BENCH')) await bench(); if (wants('LAND')) await fall(); console.log(`${reds === 0 ? 'HOLDS' : `${reds} RED`}, ${((Date.now() - t) / 1000).toFixed(0)} s`); process.exit(reds === 0 ? 0 : 1); })().catch((e) => { console.error(e); process.exit(2); });
