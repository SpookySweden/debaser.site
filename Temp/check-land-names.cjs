/*
 * The land's files (`public/land/*.bin`) are asked for by what is in them (coordinator, 2026-12-25: they are kept four hours by browsers and by Cloudflare under one name; old and new ones were mixed, and FLY THE LAND
 * said "NOT ALL OF THE NEW GROUND CAME").
 *   TABLE   every file there has its own sha in `fly-the-land-names.ts`, and none is named that is not there
 *   ASKED   whatever is fetched for the land goes out as /land/<name>?v=<its sha>; one that has no sha is not asked for at all
 *   MOVES   another byte in a file, and it is asked for by another name
 *   ALONE   nothing else in app/ fetches from /land/
 *   NARROW  whoever draws a galaxy (cyclical/sim.ts) comes to the land's switch and no farther: not to its hand, and to nothing outside backdrops/ (the switch once led to all of it: ten checks no longer found what they had compiled)
 * Each with a fault planted: node Temp/check-land-names.cjs        (no browser; a second)
 */
const assert = require('node:assert/strict'), fs = require('node:fs'), os = require('node:os'), path = require('node:path'), zlib = require('node:zlib'), ts = require('typescript');
const { namesOf, textOf, LAND } = require('./fly-the-land/names.cjs');
const B = path.join(__dirname, '../app/lib/backdrops');
const js = (text) => ts.transpileModule(text, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
const run = (text, need) => { const m = { exports: {} }; new Function('module', 'exports', 'require', js(text))(m, m.exports, need); return m.exports; };
const NAMES = fs.readFileSync(path.join(B, 'fly-the-land-names.ts'), 'utf8'), FILE = fs.readFileSync(path.join(B, 'fly-the-land-file.ts'), 'utf8');
/** What the page's own `file` asks for, and whether it opens what comes. */
async function asked(fileText, namesText, name) {
  const urls = [], head = Buffer.from('{"a":1}'), long = Buffer.alloc(4); long.writeUInt32LE(head.length);
  const answer = Buffer.concat([long, head, zlib.gzipSync(Buffer.from('land'))]), was = globalThis.fetch;
  globalThis.fetch = async (url) => { urls.push(String(url)); return new Response(answer); };
  try {
    const { file } = run(fileText, (id) => (id.endsWith('fly-the-land-names') ? run(namesText, () => ({})) : { cutTiles: () => null }));
    const got = await file(name).catch((e) => String(e));
    return { urls, got };
  } finally { globalThis.fetch = was; }
}
const tableHolds = (text, folder = LAND) => { const { LAND_FILES } = run(text, () => ({})); try { assert.deepEqual({ ...LAND_FILES }, namesOf(folder)); return true; } catch { return false; } };
const askedRight = async (fileText, namesText) => {
  for (const [name, sha] of Object.entries(namesOf())) { const { urls, got } = await asked(fileText, namesText, name); if (urls.length !== 1 || urls[0] !== `/land/${name}?v=${sha}` || got.head !== '{"a":1}') return false; }
  const none = await asked(fileText, namesText, 'nowhere.bin');
  return none.urls.length === 0 && typeof none.got === 'string';
};
/** All that `start` comes to by its imports, the later ones too. `other`: texts to read in place of the files' own. */
const reached = (start, other = {}) => {
  const seen = new Set([start]), go = [start];
  while (go.length > 0) {
    const file = go.pop();
    if (!file.startsWith(B)) continue;
    for (const [, id] of (other[path.basename(file)] ?? fs.readFileSync(file, 'utf8')).matchAll(/(?:from|import\()\s*'(\.[^']+)'/g)) {
      const to = ['.ts', '.tsx', '/index.ts'].map((end) => path.join(path.dirname(file), id + end)).find((p) => fs.existsSync(p));
      if (to !== undefined && !seen.has(to)) { seen.add(to); go.push(to); }
    }
  }
  return [...seen];
};
const tooFar = (files) => files.filter((f) => !f.startsWith(B) || /fly-the-land-(on|send)\.ts$/.test(f)).map((f) => path.relative(B, f));
const say = (ok, name, words) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name.padEnd(7)} ${words}`); if (!ok) process.exitCode = 1; };
(async () => {
  const names = namesOf(), one = Object.keys(names)[0], small = Object.keys(names).sort((a, b) => fs.statSync(path.join(LAND, a)).size - fs.statSync(path.join(LAND, b)).size)[0];
  say(Object.keys(names).length > 0 && tableHolds(NAMES), 'TABLE', `${Object.keys(names).length} files, each named by its own sha`);
  say(!tableHolds(NAMES.replace(names[one], '00000000')), 'TABLE', `planted, one sha of another state (${one}): seen`);
  say(await askedRight(FILE, NAMES), 'ASKED', 'every one goes out as /land/<name>?v=<sha>, once, and is opened; an unknown one is not asked for');
  const bare = FILE.replace(/\?v=\$\{[^}]+\}/, ''); assert.notEqual(bare, FILE, 'the plant finds its place');
  say(!(await askedRight(bare, NAMES)), 'ASKED', 'planted, the bare name: seen');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'land-names-'));
  for (const f of Object.keys(names)) if (f === small) { const b = Buffer.from(fs.readFileSync(path.join(LAND, f))); b[b.length - 1] ^= 1; fs.writeFileSync(path.join(dir, f), b); }
  const moved = namesOf(dir), url = (await asked(FILE, textOf({ ...names, ...moved }), small)).urls[0];
  say(moved[small] !== names[small] && url === `/land/${small}?v=${moved[small]}` && !tableHolds(NAMES, dir), 'MOVES', `one bit in ${small}: ${names[small]} -> ${moved[small]}, and it is asked for by that`);
  fs.rmSync(dir, { recursive: true, force: true });
  const others = []; const walk = (d) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) walk(p); else if (/\.tsx?$/.test(e.name) && e.name !== 'fly-the-land-file.ts' && /['"`]\/land\//.test(fs.readFileSync(p, 'utf8'))) others.push(path.relative(B, p)); } }; walk(path.join(__dirname, '../app'));
  say(others.length === 0, 'ALONE', others.length === 0 ? 'nobody else in app/ asks for /land/' : `asked for by its bare name in ${others.join(', ')}`);
  const sim = path.join(B, 'cyclical/sim.ts'), its = reached(sim), far = tooFar(its);
  say(far.length === 0 && its.some((f) => f.endsWith('fly-the-land.ts')), 'NARROW', far.length === 0 ? `from cyclical/sim.ts ${its.length} files, the switch among them, none beyond` : `cyclical/sim.ts comes to ${far.join(', ')}`);
  const led = tooFar(reached(sim, { 'fly-the-land.ts': "import('./fly-the-land-on');" }));
  say(led.length > 1, 'NARROW', `planted, the switch sends for the hand itself: seen (${led.length} too far)`);
})();
