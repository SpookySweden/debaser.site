/* eslint-disable */
/**
 * OUT IN A QUICK HOUR: whoever rolls out at the web's edge gets out to the whole universe, however fast it spreads meanwhile and however slow the hand.      node Temp/check-out-in-a-quick-hour.cjs [--plants]
 * The page's own engine (`survey.ts`), no browser: every switch as it stands, and again with EVEN WHEEL on. It reads nothing but the site's own files.
 *   OUT     from the opening view, and from a view dragged aside, hours of 10, 30 and 60 minutes at minutes 1, 5, 12, 20, 30 and 50 of them (where there are so many), half a roll, one, two, five and ten a second, by the wheel and by `-`: out with the second roll at the latest
 *   STAYS   nobody goes out who didn't ask: sent to the edge and at rest there for six seconds; a roll in and one out again beside it; a whole notch and more nearer, one roll out
 *   (The first roll comes after four seconds of looking: rolled at once, the opening view is still the edge itself.)
 * `--plants`: the edge asked by a thousandth, as it was, is red.
 */
const fs = require('node:fs'), path = require('node:path'), ts = require('typescript'), LIB = path.join(__dirname, '../app/lib'), made = new Map();
function tree(spoil = null) { const cache = new Map(), load = (file) => { if (cache.has(file)) return cache.get(file).exports; const m = { exports: {} }; cache.set(file, m); let s = fs.readFileSync(file, 'utf8'); if (spoil && file.endsWith(spoil[0])) { if (!s.includes(spoil[1])) throw new Error('nothing to spoil'); s = s.replace(spoil[1], spoil[2]); } if (!made.has(s)) made.set(s, ts.transpileModule(s, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true } }).outputText.replaceAll('import.meta.url', '"file:///none.js"'));
  const need = (n) => { if (!n.startsWith('.')) return require(n); const b = path.resolve(path.dirname(file), n); for (const e of ['.ts', '.tsx', '/index.ts']) if (fs.existsSync(b + e)) return load(b + e); throw new Error(n); }; Function('exports', 'require', 'module', made.get(s))(m.exports, need, m); return m.exports; }; return (n) => load(path.join(LIB, `${n}.ts`)); }
/** So long one looks at the opening view before the first roll (steps): meanwhile the universe spreads. */
const LOOKS = 240;
let read = 0; performance.now = () => (read += 0.01);
const SPOILT = ['cyclical/survey.ts', 'const atEdge = (cosmos: CyclicalState): boolean => {', 'const atEdge = (cosmos: CyclicalState): boolean => {\n  if (Math.random() < 2) return cosmos.root.cam.z * spreadNow(cosmos) <= 1.001 && cosmos.root.camTo.z * spreadNow(cosmos) <= 1.001;'];
function page(at, wheel) { const V = at('backdrops/cyclical/survey'), S = at('backdrops/cyclical/sim'), C = at('backdrops/cyclical/cycle'), K = at('backdrops/knobs'), { CYCLICAL_DEF } = at('backdrops/cyclical/def'), { mapSpread } = at('backdrops/cyclical/drawing-out'); at('backdrops/even-wheel').EVEN_WHEEL.on = wheel; S.AUTO.on = false;
  const kept = new Map(); return (minutes, minute) => { let t = C.CYCLE_EPOCH + 24 * 3600000 + minute * 60000; S.CYCLICAL_CLOCK.now = () => t; let r = 7; const random = () => { r = (Math.imul(r, 1664525) + 1013904223) | 0; return (r >>> 0) / 4294967296; }, v = K.parseValues(CYCLICAL_DEF, { minutes, twinkle: 0, crowd: 0 }), env = { w: 240, h: 135, pointer: { x: 150, y: 50, down: false }, solids: [], random, ground: 0 }, X = { state: null, out: () => V.surveying(X.state), env, S, V }; /* (Each place is made once; every ride has its own state and camera on it, as they were at first.) */ const id = `${minutes}/${minute}`; if (!kept.has(id)) { const made = V.surveyEngine.init(env, v); kept.set(id, { made: { ...made }, root: structuredClone(made.cosmos.root) }); } const { made, root } = kept.get(id); X.state = { ...made, cosmos: { ...made.cosmos, root: structuredClone(root) } };
    X.step = (n = 1) => { for (; n > 0; n -= 1) { t += 1000 / 60; V.surveyEngine.step(X.state, v, env); } }; X.act = (a) => V.surveyEngine.action(X.state, a, v, env); X.size = () => { const c = X.state.cosmos; return c.root.cam.z * mapSpread(c.n, c.rails.f); }; X.step(4); return X; }; }
function run(at, wheel, lengths, minutesOf) {
  const make = page(at, wheel), late = [], rides = []; const gone = [];
  for (const minutes of lengths) for (const minute of minutesOf) { // (Minute 12 of an hour of ten is the second of the next: each length has all six places.)
    for (const per of [0.5, 1, 2, 5, 10]) for (const [name, aside] of per === 1 ? [['wheel-out', false], ['zoom-out', false], ['wheel-out', true]] : [['wheel-out', false]]) {
      const X = make(minutes, minute), every = Math.round(60 / per); X.step(LOOKS); if (aside) { const S = X.state.cosmos.root; S.cam = { ...S.cam, x: S.cam.x + 40 }; S.camTo = { ...S.camTo, x: S.camTo.x + 40 }; S.roamed = true; }
      let n = 0, went = 0; for (let k = 0; k < 4 * every && !went; k += 1) { if (k % every === 0) { X.act(name); n += 1; } if (X.out()) went = n; X.step(); }
      rides.push(went || 99); if (!went || went > 2) late.push(`${minutes}/${minute}, ${per} a second${name === 'zoom-out' ? ', the key' : ''}${aside ? ', aside' : ''}: ${went || 'never in 4'}`); }
    const rest = make(minutes, minute); rest.step(LOOKS); rest.act('wheel-out'); rest.step(60); const there = rest.out(); /* (Where it doesn't spread one stands at the edge from the start, and the first roll is the way out.) */ if (!there) rest.step(360); if (!there && rest.out()) gone.push(`${minutes}/${minute}: at rest`);
    const beside = make(minutes, minute); beside.step(LOOKS); for (let k = 0; k < 3; k += 1) beside.act('wheel-in'); beside.step(60); beside.act('wheel-out'); beside.step(60); if (beside.out()) gone.push(`${minutes}/${minute}: two notches nearer`); beside.act('wheel-out'); beside.act('wheel-out'); beside.step(60); if (beside.size() < 1.03 && !beside.out()) { beside.act('wheel-in'); beside.step(40); beside.act('wheel-out'); beside.step(60); if (beside.out()) gone.push(`${minutes}/${minute}: a roll in and out again`); } }
  return { late, rides, gone };
}
const { fork } = require('node:child_process'), job = process.argv.indexOf('--job');
const one = (j) => new Promise((ok, no) => { const p = fork(__filename, ['--job', JSON.stringify(j)]); let got = null; p.on('message', (m) => { got = m; }); p.on('exit', () => (got ? ok(got) : no(new Error('no answer')))); });
if (job > 0) { const j = JSON.parse(process.argv[job + 1]); process.send(run(tree(j.spoilt ? SPOILT : null), j.wheel, [j.minutes], j.at), () => process.exit(0)); }
else (async () => {
  let reds = 0; const claim = (good, words) => { if (!good) reds += 1; console.log(`${good ? 'ok  ' : 'RED '} ${words}`); }, jobs = [false, true].flatMap((wheel) => [10, 30, 60].flatMap((minutes) => [[1, 5, 12], [20, 30, 50]].map((at) => ({ wheel, minutes, at })))); if (process.argv.includes('--plants')) jobs.push({ wheel: false, minutes: 10, at: [1, 5, 12], spoilt: true });
  const got = []; let k = 0; await Promise.all([0, 1, 2, 3].map(async () => { while (k < jobs.length) { const n = k++; got[n] = await one(jobs[n]); } }));
  for (const wheel of [false, true]) { const all = got.filter((_, n) => jobs[n].wheel === wheel && !jobs[n].spoilt), rides = all.flatMap((r) => r.rides), late = all.flatMap((r) => r.late), gone = all.flatMap((r) => r.gone), by = (n) => rides.filter((q) => q === n).length, w = wheel ? ' (even wheel)' : '';
    claim(late.length === 0, `OUT${w}: ${rides.length} rides; out with the first roll ${by(1)}, the second ${by(2)}, later or never ${late.length}${late.length ? `: ${late.slice(0, 6).join('; ')}` : ''}`); claim(gone.length === 0, `STAYS${w}: gone out unasked ${gone.length}${gone.length ? `: ${gone.slice(0, 5).join('; ')}` : ''}`); }
  if (process.argv.includes('--plants')) { const r = got.at(-1); claim(r.late.length > 5, `  planted, a thousandth, as it was, an hour of ten: ${r.late.length} of ${r.rides.length} later or never: ${r.late.slice(0, 8).join('; ')}`); }
  process.exit(reds === 0 ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
