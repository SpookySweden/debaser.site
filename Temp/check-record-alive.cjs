/**
 * THE RECORD, ALIVE (docs/lanes/record-alive/BRIEF.md), claim by claim, each with faults planted for it (--plants: every one must be seen red). It reads app/lib/backdrops/starfieldplus/terrain/grown/record-made.ts, grown/record-helper.ts, grown/record-live.ts, grown/record-file.ts, grown/record-boot.ts, grown/helper.ts.
 *   SAME     the helper's square is the bench's, byte for byte: heights, kinds, wetness, wood, rivers, cuts, inks; 60 squares of three worlds, levels 2 to 7 (and SUMS on the way: each parent on dry land the sum of its sixteen)
 *   ORDER    with two real threads, and with the list turned round: the same squares, none made twice, and none forgotten; no more pieces of land grown under them than one helper alone grows, but for one in ten
 *   DIES     one helper dies half way: the other brings all of them, the same
 *   LOST     both gone: what was there stays, the rest is null (the parent is drawn), nothing throws; one gone: the other is told
 *   DEAD     from 5 km, with helpers that never answer: cell for cell the parents' picture, no hole
 *   FILE     the prepared world's two files give back every ink and every share, and are not over 1.1 MB
 *   PAGE     the page's own part: under 1 ms a picture in 999 of 1,000, with 60 squares wanted and one coming in every third picture
 *   OFF      nothing of it is reached by a plain import from the helper or the page: without the key no file more, no line opened, nothing held
 *   node Temp/check-record-alive.cjs [--only SAME,ORDER] [--plants]      the bench's squares must be there (first time some minutes: it makes them), then about two minutes
 */
const fs = require('node:fs'), path = require('node:path'), ts = require('typescript'), { spawn } = require('node:child_process'); const args = process.argv.slice(2), only = args.includes('--only') ? args[args.indexOf('--only') + 1].split(',') : null, ROOT = path.join(__dirname, '..'), T = path.join(ROOT, 'app/lib/backdrops/starfieldplus/terrain'), G = path.join(T, 'grown');
const run = (file, a = [], env = {}) => new Promise((ok) => { let out = ''; const c = spawn('node', [path.join(__dirname, 'record-alive', file), ...a], { env: { ...process.env, ...env } }); c.stdout.on('data', (d) => { out += d; }); c.stderr.on('data', (d) => { out += d; }); c.on('exit', (code) => ok([code === 0, out.trim().split('\n').slice(-3).join(' | ').slice(0, 600)])); });
/** A file of grown/ compiled by itself (its imports given by `need`), with a fault put in. */
function alone(name, plant, need) { let text = fs.readFileSync(path.join(G, name), 'utf8'); if (plant) { const [a, b] = plant.split('|||'); if (text.split(a).length !== 2) throw new Error(`plant not found once: ${a}`); text = text.replace(a, () => b); } const m = { exports: {} }; new Function('module', 'exports', 'require', ts.transpileModule(text, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText)(m, m.exports, need); return m.exports; }
const live = (plant) => alone('record-live.ts', plant, () => ({ nameOf: (...a) => a.join('/'), DEEPEST: 7 }));
const fake = () => { const all = [], start = () => { const t = { said: [], postMessage: (m) => t.said.push(m), onmessage: null, onerror: null, terminate: () => { t.ended = true; } }; all.push(t); return t; }; return { all, start }; };
const none = { get: () => null, ask() {} }, line = () => [{}, {}];
const CLAIMS = {
  async SAME(plant) { const list = plant ? [['temperate:3', 6]] : [['temperate:3', 24], ['desert:2', 18], ['ocean:1', 18]], out = []; let ok = true; for (const [w, n] of list) { const [good, t] = await run('same.cjs', [String(n), ...(plant ? ['--one', plant] : [])], { ROUND_WORLD: w }); ok &&= good; out.push(t.split(' | ').slice(-2).join('; ')); } return [ok, out.join('; ')]; },
  async ORDER(plant) { const a = plant ? ['12', '--plant', plant] : ['18'], [p, q, one] = await Promise.all([run('threads.cjs', a), run('threads.cjs', [...a, '--back']), run('threads.cjs', [a[0], '--one'])]), land = [p, q, one].map(([, t]) => +(/(\d+) pieces of land/.exec(t)?.[1] ?? 1e9)), again = Math.max(land[0], land[1]) > land[2] * 1.1 + 2; const twice = [p, q].map(([, t]) => /(\d+) of \d+ squares came .*?\((\d+) made/.exec(t)).some((m) => m === null || +m[2] > +m[1] + 1); return [p[0] && q[0] && one[0] && !twice && !again, `pieces of land grown by two helpers ${land[0]} and ${land[1]}, by one alone ${land[2]}; `+`${p[1]} || turned round: ${q[1]}`]; },
  async DIES(plant) { return run('threads.cjs', ['12', '--die', ...(plant ? ['--plant', plant] : [])]); },
  async LOST(plant) {
    const { RecordLand } = live(plant), a = fake(), L = new RecordLand({}, {}, none, a.start, 2, line), S = { l: 3, f: 0, i: 1, j: 1 }, bad = [], ok = (v, w) => { if (!v) bad.push(w); }; L.ask(['3/0/1/1', '4/0/4/4']); a.all[0].onmessage({ data: { type: 'record-square', name: '3/0/1/1', no: 1, square: S, ms: 1, grown: [0, 0] } }); ok(L.get(3, 0, 1, 1) === S, 'a square that came is handed out'); ok(L.get(4, 0, 4, 4) === null, 'one that did not is null');
    a.all[0].onerror({}); ok(a.all[0].ended && L.failed === null, 'one gone: it goes on'); ok(a.all[1].said.some((m) => m.type === 'record-alone'), 'the other is told'); L.ask(['4/0/4/4', '5/0/16/16']); ok(a.all[1].said.at(-1).type === 'record-want' && a.all[1].said.at(-1).got[0] === Infinity, 'and asked on'); a.all[1].onmessage({ data: { type: 'record-failed', why: 'an error' } }); ok(L.failed === 'an error', 'both gone: it says why'); L.ask(['4/0/4/4']); ok(L.get(3, 0, 1, 1) === S && L.get(4, 0, 4, 4) === null, 'what was there stays, the rest is null'); return [bad.length === 0, bad.length ? `not so: ${bad.join('; ')}` : 'one gone, both gone: nothing throws, nothing empty is handed out'];
  },
  async DEAD(plant) { return run('dead.cjs', plant ? ['--empty'] : []); },
  async FILE(plant) { const [ok, t] = await run('pack.cjs', ['--look', ...(plant ? ['--plant', plant] : [])]), kb = [...t.matchAll(/(\d+) KB/g)].reduce((s, m) => s + +m[1], 0); const size = ['paper.bin', 'shares.bin'].reduce((s, f) => s + fs.statSync(path.join(ROOT, 'public/land', f)).size, 0) / 1e6; void kb; return [ok && size < 1.1, `${size.toFixed(2)} MB; ${t.split(' | ').pop()}`]; },
  async PAGE(plant) { const all = [CLAIMS.page(plant), CLAIMS.page(plant), CLAIMS.page(plant)], at = [0, 1, 2].map((k) => Math.min(...all.map((v) => v[k]))); /* (The quietest of three: another program beside it only ever adds.) */ return [at[2] < 1, `${at[0].toFixed(3)} ms a picture in the middle, ${at[1].toFixed(3)} one in twenty, ${at[2].toFixed(3)} one in a thousand`]; },
  page(plant) {
    const { RecordLand } = live(plant), a = fake(), L = new RecordLand({}, {}, none, a.start, 2, line), N = 136 * 136, names = Array.from({ length: 2000 }, (_, k) => `5/0/${k}/7`), took = [], H = new Float32Array(N); /* (On the page a square's numbers come ready made from the helper's thread: making them here would be timed as the page's.) */ let come = 0;
    for (let p = 0; p < 6000; p += 1) { const m = p % 3 ? null : { data: { type: 'record-square', name: names[come % 2000], no: come + 1, square: { l: 5, f: 0, i: come % 2000, j: 7, h: H, kind: H }, ms: 90, grown: [1, 1] } }, u = process.cpuUsage(); if (m) { a.all[come & 1].onmessage(m); come += 1; } L.ask(names.slice(come % 1900, (come % 1900) + 60)); for (let k = 0; k < 150; k += 1) L.get(5, 0, Math.max(0, (come % 2000) - k), 7); const v = process.cpuUsage(u); for (const t of a.all) t.said.length = 0; if (p > 300) took.push((v.user + v.system) / 1000); }
    took.sort((x, y) => x - y); const at = (q) => took[Math.floor(took.length * q)]; return [at(0.5), at(0.95), at(0.999)];
  },
  async OFF(plant) {
    const seen = new Set(), found = [], walk = (file) => { if (seen.has(file)) return; seen.add(file); let text = fs.readFileSync(file, 'utf8'); if (plant && file.endsWith('grown/helper.ts')) { const [a, b] = plant.split('|||'); if (text.split(a).length !== 2) throw new Error('plant'); text = text.replace(a, () => b); } const js = ts.transpileModule(text, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.Preserve } }).outputText; for (const m of js.matchAll(/(?:^|\n)\s*(?:import|export)\s[^;]*?from\s*['"](\.[^'"]+)['"]/g)) { const to = ['.ts', '.tsx', '/index.ts'].map((e) => path.join(path.dirname(file), m[1]) + e).find((f) => fs.existsSync(f)); if (!to) continue; if (/grown\/record-/.test(to)) found.push(`${path.basename(file)} imports ${path.basename(to)}`); else walk(to); } };
    for (const f of ['app/lib/backdrops/backdrop.worker.ts', 'app/components/backdrops/Backdrops.tsx']) walk(path.join(ROOT, f)); walk(path.join(G, 'land.worker.ts')); walk(path.join(G, 'boot.ts')); return [found.length === 0 && seen.size > 100, `${seen.size} files reached without the key, ${found.length ? found.join(', ') : 'none of the record\'s'}`];
  },
};
const PLANTS = [
  { red: 'SAME', what: 'a cause left out: the flat a river has worn beside itself', plant: 'if (d < o.flat[k]) o.flat[k] = d;|||void d;' },
  { red: 'SAME', what: 'dealt from the parent beside', plant: 'const x = (p.i & 3) * 32,|||const x = ((p.i + 1) & 3) * 32,' },
  { red: 'ORDER', what: 'a sum that remembers what was asked before', plant: 'record-made.ts|||o.soft = 0.035 + 0.55|||o.soft = 0.035 + 0.02 * this.told.size + 0.55' },
  { red: 'ORDER', what: 'nobody says what it has in hand', plant: "record-helper.ts|||else {\n        theirs.add(m.mine);|||else if (m.mine === '') {\n        theirs.add(m.mine);" },
  { red: 'DIES', what: 'what the dead one had in hand is waited for', plant: "record-helper.ts|||{ mate = null; theirs.clear(); }|||{ mate = null; }" },
  { red: 'LOST', what: 'the other is not told', plant: "for (const o of left) o.postMessage({ type: 'record-alone' });|||" },
  { red: 'DEAD', what: 'an empty square handed out before it is made', plant: 'empty' },
  { red: 'FILE', what: 'the rim two neighbours tell apart forgotten', plant: 'odd[k * 3] === mine|||odd[k * 3] === -1' },
  { red: 'PAGE', what: 'a copy handed out at every asking', plant: 'this.squares.set(name, S); return S;|||this.squares.set(name, S); return structuredClone(S);' },
  { red: 'OFF', what: 'a plain import in the helper', plant: "import type { ToRecord } from './record-helper';|||import { makeRecordHand, type ToRecord } from './record-helper'; export const kept = makeRecordHand;" },
];
(async () => {
  let red = 0; const want = (n) => !only || only.includes(n), t0 = Date.now();
  if (!args.includes('--plants')) for (const group of [['LOST', 'PAGE', 'OFF'], ['FILE'], ['SAME'], ['ORDER'], ['DIES', 'DEAD']]) await Promise.all(group.filter(want).map(async (n) => { let r; try { r = await CLAIMS[n](); } catch (e) { r = [false, String(e.stack).slice(0, 400)]; } if (!r[0]) red += 1; console.log(`${r[0] ? 'holds' : 'RED  '} ${n}: ${r[1]}`); }));
  else for (const p of PLANTS.filter((v) => want(v.red))) { let r; try { r = await CLAIMS[p.red](p.plant); } catch (e) { r = [null, String(e).slice(0, 300)]; } const seen = r[0] === false; if (!seen) red += 1; console.log(`${seen ? 'seen red' : 'NOT SEEN'} ${p.red}, ${p.what}: ${r[1].slice(0, 300)}`); }
  console.log(red ? `${red} not as it must be` : 'all as it must be', `(${((Date.now() - t0) / 1000).toFixed(0)} s)`); process.exit(red ? 1 : 0);
})();
