/*
 * THE VALLEY (`?valley=1`): a second prepared world for the land's drawer, whose files lie on SERVER and not in `public/`.
 *   DOOR    only `valley=1` and `valley=brook` (and the checks' two) open it; `land=show` is the prepared land's, and without either nobody is asked
 *   ASKED   each of its files goes out as /api/omega/land/<which packing>/<name>?v=<its sha>, once; a name it hasn't isn't asked for; the land's own files go out as ever
 *   SHELF   the shelf gives its own files and nothing else: no other name, no way out of the folder
 *   HEAD    the first file (kept here: `Temp/valley-sample/small.bin`) says both places to start from, each with its ground, sun and how high one comes down to
 *   STANDS  its sky's time goes on for eight minutes and then stands; `land=1`'s goes on
 * Each with a fault planted: node Temp/check-valley-files.cjs        (no browser; a second)
 */
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), zlib = require('node:zlib'), ts = require('typescript');
const B = path.join(__dirname, '../app/lib/backdrops'), js = (text) => ts.transpileModule(text, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
const text = (name) => fs.readFileSync(path.join(B, name), 'utf8'), run = (source, need = () => ({})) => { const m = { exports: {} }; new Function('module', 'exports', 'require', js(source))(m, m.exports, need); return m.exports; };
const swapped = (source, from, to) => { assert.equal(source.split(from).length, 2, `the plant finds its place once: ${from}`); return source.replace(from, () => to); };
const say = (ok, name, words) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name.padEnd(7)} ${words}`); if (!ok) process.exitCode = 1; };
const DOOR = text('fly-the-land.ts'), FILE = text('fly-the-land-file.ts'), NAMES = text('fly-the-land-names-valley.ts'), SHELF = text('land-shelf.ts'), VALLEY = run(NAMES), LAND = run(text('fly-the-land-names.ts'));
const doorRight = (source) => { const { landAsked, isValley } = run(source), said = { '': null, '?land=1': null, '?land=show': 'card', '?land=soft': 'soft', '?valley=1': 'valley', '?valley=brook': 'valley-brook', '?valley=soft': 'valley-soft', '?valley=brook-soft': 'valley-brook-soft', '?valley=2': null, '?valley=': null, '?valley=toString': null }; return Object.entries(said).every(([q, key]) => landAsked(q) === key) && isValley('valley-brook') && !isValley('card') && !isValley(null); };
async function asked(source, name) {
  const urls = [], head = Buffer.from('{"a":1}'), long = Buffer.alloc(4); long.writeUInt32LE(head.length); const was = globalThis.fetch;
  globalThis.fetch = async (url) => { urls.push(String(url)); return new Response(Buffer.concat([long, head, zlib.gzipSync(Buffer.from('land'))])); };
  try { const got = await run(source, (id) => (id.endsWith('names-valley') ? VALLEY : id.endsWith('fly-the-land-names') ? LAND : { cutTiles: () => null })).file(name).catch((e) => String(e)); return { urls, got }; } finally { globalThis.fetch = was; }
}
const askedRight = async (source) => {
  for (const [name, sha] of Object.entries(VALLEY.VALLEY_FILES)) { const { urls, got } = await asked(source, `valley:${name}`); if (urls.length !== 1 || urls[0] !== `/api/omega/land/${VALLEY.VALLEY_AT}/${name}?v=${sha}` || got.head !== '{"a":1}') return false; }
  for (const [name, sha] of Object.entries(LAND.LAND_FILES)) { const { urls } = await asked(source, name); if (urls.length !== 1 || urls[0] !== `/land/${name}?v=${sha}`) return false; }
  const none = await asked(source, 'valley:nowhere.bin'); return none.urls.length === 0 && typeof none.got === 'string';
};
const shelfRight = (source) => { const { landFile } = run(source, (id) => (id === 'node:path' ? { default: path } : { DEFAULT_BUILDS_DIR: 'X:\\some\\builds' })), no = [['valley-1', '../ball.bin'], ['valley-1', 'names.json'], ['valley-1', 'ball.bin.bak'], ['..', 'ball.bin'], ['valley-1/..', 'ball.bin'], ['valley', 'ball.bin'], ['Valley-1', 'ball.bin'], ['valley-1', 'near-100.bin'], ['valley-1', '']];
  return no.every(([land, name]) => landFile(land, name, 'D') === null) && Object.keys(VALLEY.VALLEY_FILES).every((name) => landFile(VALLEY.VALLEY_AT, name, 'D') === path.join('D', VALLEY.VALLEY_AT, name)); };
const headRight = (b) => { const { place, brook } = JSON.parse(b.subarray(4, 4 + b.readUInt32LE(0)).toString()), long = (v) => Math.abs(Math.hypot(...v) - 1) < 1e-6; return [place, brook].every((p) => long(p.at) && long(p.sun) && p.height > 0 && Number.isFinite(p.yaw) && p.at[0] * p.sun[0] + p.at[1] * p.sun[1] + p.at[2] * p.sun[2] > 0.3) && place.up > 100 && brook.up < 3 && place.world.body.kind !== undefined && JSON.stringify(place.world) === JSON.stringify(brook.world); };
const timeRight = (source) => { const { landTime } = run(source); return landTime('valley', 1000) === 1000 && landTime('valley-brook', 9e6) === 480_000 && landTime('card', 9e6) === 9e6 && landTime(undefined, 9e6) === 9e6; };
(async () => {
  say(doorRight(DOOR), 'DOOR', 'the two addresses, the checks\' two, and nothing else'); say(!doorRight(swapped(DOOR, "brook: 'valley-brook',", "brook: 'valley',")), 'DOOR', 'planted, the brook leads to the other place: seen');
  const many = Object.keys(VALLEY.VALLEY_FILES).length; say(many >= 10 && Object.values(VALLEY.VALLEY_FILES).every((s) => /^[0-9a-f]{8}$/.test(s)) && (await askedRight(FILE)), 'ASKED', `${many} files, each by its own sha from SERVER's shelf; the land's own as ever`);
  say(!(await askedRight(swapped(FILE, '?v=${sum}', ''))), 'ASKED', 'planted, the bare name: seen');
  say(shelfRight(SHELF), 'SHELF', 'its own files and no others'); say(!shelfRight(swapped(SHELF, 'LAND.test(land) && FILE.test(name)', 'LAND.test(land)')), 'SHELF', 'planted, any name is good: seen');
  const sample = fs.readFileSync(path.join(__dirname, 'valley-sample/small.bin')), low = Buffer.from(sample); say(headRight(sample), 'HEAD', 'two places to start from, sun up over both, one world'); { const n = low.readUInt32LE(0), h = JSON.parse(low.subarray(4, 4 + n).toString()); h.brook.up = 330; const t = Buffer.from(JSON.stringify(h)), l = Buffer.alloc(4); l.writeUInt32LE(t.length); say(!headRight(Buffer.concat([l, t])), 'HEAD', 'planted, on foot at 330 m: seen'); }
  say(timeRight(DOOR), 'STANDS', 'its sky stands from the eighth minute on, the land\'s goes on'); say(!timeRight(swapped(DOOR, 'Math.min(passed, 480_000)', 'passed')), 'STANDS', 'planted, it goes on: seen');
})().catch((e) => { console.error(e); process.exit(1); });
