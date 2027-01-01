/**
 * THE HILLS' NETS DON'T HOLD A FALL (docs/lanes/fly-the-land/FEEDBACK.md, 25 December, the flight of the joined page): app/lib/backdrops/starfieldplus/terrain/round/far-first.ts asks for the squares under its four nets the first time one comes near, and a square never asked for is
 * opened where it is asked: over half a second in one picture on the small machine. Here with a clock of its own, which only runs while a square is opened (3 ms each), and a card that draws nothing: so no machine's speed is in it.
 *   SPREAD  no picture waits longer than WAIT and the one square it was at
 *   SAME    in the end every net holds the very squares it held when all came in one picture, laid the same way
 *   SOON    gone two kilometres on, all four nets are there anew after no more pictures than their squares and their passes take
 *   AHEAD   coming down from 9 km the squares are opened on the way, never longer in a picture than SPREAD allows: where shade.ts wants all of it at once (a quarter of its strength, 1,125 m), nothing is left to wait for
 *   DUG     who digs has the finest net told in that same picture
 *   DOWN    who is put down close by has all of it in the first picture, as before
 *   node Temp/check-hills-nets.cjs [--plants]        (a second)
 */
const fs = require('node:fs'), path = require('node:path'), ts = require('typescript'), T = path.join(__dirname, '..', 'app', 'lib', 'backdrops', 'starfieldplus', 'terrain'), OPEN = 3, F = 'round/far-first.ts';
const PLANTS = [
  { red: 'SPREAD', what: 'no limit', at: [F, 'export const WAIT = 4;', 'export const WAIT = 1e9;'] },
  { red: 'SAME', what: 'a net made of what was there when the time was up', at: [F, 'if (performance.now() > until) { this.looked = 99; return false; }', 'if (performance.now() > until) break;'] },
  { red: 'SOON', what: 'the next look only after twenty pictures', at: [F, '{ this.looked = 99; return false; }', '{ return false; }'] },
  { red: 'AHEAD', what: 'nothing opened on the way', at: ['round/shade.ts', 'this.first?.early(this.eye[0], this.eye[1]); return;', 'return;'] },
  { red: 'AHEAD', what: 'all opened in one picture on the way', at: [F, 'if (performance.now() > until) return;', ''] },
  { red: 'DUG', what: 'who digs waits too', at: [F, 'this.fell || whole ? Infinity', 'whole ? Infinity'] },
  { red: 'DOWN', what: 'who is put down waits too', at: [F, 'this.fell || whole ? Infinity', 'this.fell ? Infinity'] },
];
function world(plant, wait) {
  const clock = { t: 0, now: () => clock.t }, had = new Map(), swaps = [plant, wait].filter(Boolean), get = (file) => {
    if (had.has(file)) return had.get(file).exports; let text = fs.readFileSync(file, 'utf8'); for (const [at, a, b] of swaps) if (file.replaceAll('\\', '/').endsWith(at)) { if (text.split(a).length !== 2) throw new Error(`not there once: ${a}`); text = text.replace(a, () => b); }
    const m = { exports: {} }; had.set(file, m); new Function('module', 'exports', 'require', 'performance', ts.transpileModule(text, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText)(m, m.exports, (s) => get(path.join(path.dirname(file), `${s}.ts`)), clock); return m.exports; };
  const { FarFirst } = get(path.join(T, F)), { SIDE } = get(path.join(T, 'round/squares.ts')), open = new Set(), laid = [], h = new Float32Array(SIDE * SIDE);
  // The card: every call answers with a thing of its own; every program is done and has come out well.
  const gl = new Proxy({}, { get: (_, n) => (n === 'isContextLost' ? () => false : n === 'getProgramParameter' ? (_p, what) => (what === 'ACTIVE_UNIFORMS' ? 0 : true) : /^[A-Z0-9_]+$/.test(String(n)) ? String(n) : /^(get|create)/.test(String(n)) ? () => ({}) : n === 'texSubImage2D' ? (...a) => { laid.push(a[8].of); } : () => undefined) });
  const nets = new FarFirst([0.6, 0.64, 0.48], 0, (l, f, i, j) => { const of = `${l}/${f}/${i}/${j}`; if (!open.has(of)) { open.add(of); clock.t += OPEN; } const heights = h.subarray(0); heights.of = of; return { l, f, i, j, h: heights }; }, () => undefined);
  const picture = (whole = false, x = 3) => { const from = clock.t; nets.prepare(gl, x, 4, [0.4, 0.5, 0.77], whole); return clock.t - from; }, held = () => nets.nets.map((n) => n.name);
  /* What shade.ts does with the nets in one picture of a fall, by its own lines. */
  const shade = fs.readFileSync(path.join(T, 'round/shade.ts'), 'utf8'), line = swaps.filter((s) => s[0] === 'round/shade.ts').reduce((s, [, a, b]) => { if (s.split(a).length !== 2) throw new Error(`not there once: ${a}`); return s.replace(a, () => b); }, shade), high = /if \(up > HIGHEST\) \{([^}]*)\}/.exec(line), HIGHEST = Number(/HIGHEST = (\d+)/.exec(line)?.[1]); if (high === null || !(HIGHEST > 0)) throw new Error('shade.ts begins the nets otherwise');
  const above = new Function(high[1]), fall = (up) => { const from = clock.t; if (up > HIGHEST) above.call({ first: nets, eye: [3, 4, up] }); else picture(strengthAt(up) > 0.25); return clock.t - from; };
  return { nets, picture, held, open, laid, clock, fall };
}
/** All of it in one picture, as it was. */
const before = () => { const w = world(null, [F, 'export const WAIT = 4;', 'export const WAIT = 1e9;']); const ms = w.picture(); return { ms, held: w.held(), many: w.open.size }; };
/** How much the shade counts from so high up, by shade.ts's own line. */
const strengthAt = new Function('up', `return ${/strengthAt = \(up: number\): number => ([^;]+);/.exec(fs.readFileSync(path.join(T, 'round/shade.ts'), 'utf8'))[1]};`);
const CLAIMS = {
  SPREAD(p) { const w = world(p); let most = 0; for (let k = 0; k < 400; k += 1) most = Math.max(most, w.picture()); const was = before(), say = `the longest wait in a picture ${most} ms; all at once it was ${was.ms} ms for ${was.many} squares`; if (was.ms < 100) throw new Error(`nothing to spread: ${say}`); if (most > 4 + OPEN) throw new Error(say); return say; },
  SAME(p) { const w = world(p), was = before(); for (let k = 0; k < 400; k += 1) w.picture(); const now = w.held(), first = world(p); let begun = 0; while (first.nets.nets.some((n) => n.heights === null) || begun === 0) { first.picture(); begun += 1; if (begun > 5000) throw new Error('the nets are never there'); } const same = now.every((n, k) => n === was.held[k]), at = first.held().every((n, k) => n === was.held[k]), say = `${now.filter((n, k) => n === was.held[k]).length} of 4 nets as before in the end, ${first.held().filter((n, k) => n === was.held[k]).length} when first there (${was.many} squares)`; if (!same || !at || was.held.some((n) => n === '')) throw new Error(say); return say; },
  SOON(p) { const w = world(p); for (let k = 0; k < 600; k += 1) w.picture(); const there = w.open.size, was = w.held(), far = w.nets.nets.map((n) => n.x); let k = 0; while (k < 5000) { w.picture(false, 2003); k += 1; if (w.nets.nets.slice(0, 3).every((n, q) => n.x !== far[q])) break; } const many = w.open.size - there, may = many + 60, say = `the three finest nets lie anew after ${k} pictures, ${may} allowed (${many} squares opened)`; if (many < 20) throw new Error(`nothing new to open: ${say}`); if (k > may || was.every((n) => n === '')) throw new Error(say); return say; },
  AHEAD(p) { const w = world(p); let most = 0, late = 0, n = 0; for (let up = 9000; up > 600; up *= 0.985) { const at = w.fall(up); most = Math.max(most, at); if (strengthAt(up) > 0.25) late += at; n += 1; } const there = w.nets.nets.every((v) => v.heights !== null), say = `${n} pictures from 9 km to 600 m: the longest wait ${most} ms, ${late} ms in all once the shade is wanted at once, ${w.open.size} squares opened`; if (most > 4 + OPEN || late > 0 || !there) throw new Error(there ? say : `the nets aren't there; ${say}`); return say; },
  DOWN(p) { const w = world(p); w.picture(true); const say = `${w.nets.nets.filter((n) => n.heights !== null).length} of 4 nets in the first picture, ${w.nets.told.whole} shade told`; if (w.nets.nets.some((n) => n.heights === null) || w.nets.told.whole !== 1) throw new Error(say); return say; },
  DUG(p) { const w = world(p); for (let k = 0; k < 600; k += 1) w.picture(); w.open.clear(); /* (as bad as it can be: none of them open) */ w.nets.dug(); const n = w.laid.length; w.picture(); const say = `${w.laid.length - n} squares laid anew in the picture of the stroke, the finest net ${w.nets.nets[0].name === '' ? 'NOT told' : 'told'}`; if (w.nets.nets[0].name === '' || w.laid.length === n) throw new Error(say); return say; },
};
let red = 0; const planted = process.argv.includes('--plants');
for (const [name, of] of planted ? PLANTS.map((p) => [p.red, p]) : Object.keys(CLAIMS).map((n) => [n, null])) { let said = '', bad = false; try { said = CLAIMS[name](of?.at ?? null); } catch (e) { bad = true; said = e.message; } const well = planted ? bad : !bad; if (!well) red += 1; console.log(`${planted ? (bad ? 'seen red ' : 'NOT SEEN ') : bad ? 'RED ' : 'ok  '} ${name.padEnd(7)}${of ? `${of.what}: ` : ''}${said}`); }
if (red > 0) { console.log(`THE HILLS' NETS: ${red} RED`); process.exit(1); } console.log(`THE HILLS' NETS: ${planted ? 'every planted fault is seen' : 'all hold'}`);
