/**
 * FLY THE LAND (docs/lanes/fly-the-land/BRIEF.md).      node Temp/check-fly-the-land.cjs [--only SAME,QUIET,...] [--plants]
 *   SAME    without the key: six journeys, 1,008 pictures, cell for cell those of `main` (each tree of files plays them by itself, on the same clock and dice)
 *   QUIET   without the key: the page's own thread file in a real browser asks for the files main's asks for and the one switch, no more, starts as many threads, and no hand is made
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
    if (tree === '') { body = '<!doctype html><title>fly</title>'; type = 'text/html'; } else if (tree === 'land') { const f = path.join(ROOT, 'public/land', name); body = fs.existsSync(f) ? fs.readFileSync(f) : null; type = 'application/octet-stream'; (asked.land ??= []).push(name); }
    else if (name === 'thread.js') body = fs.readFileSync(path.join(__dirname, 'fly-the-land/thread.js')); else { (asked[tree] ??= []).push(name); body = code(trees[tree] ?? ROOT, name); }
    a.writeHead(body === null ? 404 : 200, { 'content-type': type }); a.end(body ?? ''); });
  await new Promise((r) => server.listen(0, '127.0.0.1', r)); return { url: `http://127.0.0.1:${server.address().port}/`, asked, close: () => server.close() };
}
const browser = async () => require('playwright').chromium.launch({ executablePath: findChrome(), args: [...GL_ARGS, '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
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
module.exports = { serve, browser, thread, spoiled, claim, ROOT, many };
if (require.main === module) (async () => { const t = Date.now(); if (wants('SAME')) await same(); if (wants('QUIET')) await quiet(); console.log(`${reds === 0 ? 'HOLDS' : `${reds} RED`}, ${((Date.now() - t) / 1000).toFixed(0)} s`); process.exit(reds === 0 ? 0 : 1); })().catch((e) => { console.error(e); process.exit(2); });
