// THE SAME FOR EVERYBODY, and MATTER. About a minute; --plants shows each claim red with its fault put in.
//   SUMS   nothing that decides a place asks for a sine, a power, an exponential, a logarithm, the clock or chance
//   SAME   the valley made by make.cjs' own words and the quick way (quick/), in two processes, is the same to the last bit; another number makes another valley
//          --worlds asks the same of two other worlds (worlds.cjs)
//   ORDER  the ground at a place is the same whoever asked before, in whatever order
//   KEPT   what is dug out is all still there (to a millionth of what was moved)
//   RUNS   the ditch fills from the river, and only once its last bank is through
//   SLUMP  wet banks slide: the ditch is wider at its foot than the spade left it, and nothing loose stands steeper than it can
//   DARK   more and more ground gets wet, and none before the water comes
const { execFile } = require('node:child_process'), fs = require('node:fs'), path = require('node:path'), crypto = require('node:crypto');
const has = (n) => process.argv.includes(n), hashOf = (...arrays) => { const h = crypto.createHash('sha1'); for (const a of arrays) h.update(Buffer.from(a.buffer, a.byteOffset, a.byteLength)); return h.digest('hex').slice(0, 12); };
if (has('--make')) { const { PLACES, world } = require('./worlds.cjs'), last = process.argv.at(-1), W = world(PLACES[last]), L = require(has('--plain') ? './make.cjs' : './quick/make.cjs').make(PLACES[last] ? W.number : Number(last), () => {}, W); console.log(hashOf(L.R, L.G, L.S, L.Z, L.worn, L.wet, L.sun, L.snow, L.wide.Z, L.rolled, ...(PLACES[last] ? [L.stuff, L.wide.snow] : [])), JSON.stringify(L.reaches[0]?.P ?? L.path).length); process.exit(0); }
let bad = 0; const claim = (n, ok, said) => { if (!ok) bad += 1; console.log(`${ok ? 'ok  ' : 'FAIL'} ${n.padEnd(6)} ${said}`); }, plants = has('--plants'), here = (f) => path.join(__dirname, f);
const wrong = (text) => { const code = text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '').replace(/'[^'\n]*'/g, "''"); return code.match(/\b(?:sin|cos|tan|pow|exp)f?\(|Math\.(sin|cos|tan|atan2?|asin|acos|pow|exp|log\w*|hypot|cbrt|random|sinh|cosh|tanh|expm1)\b|\*\*|Date\b/g) ?? []; };
// (The land and the ditch are asked in a process of their own, while the valleys are made.)
if (has('--rest')) theRest(); else if (has('--worlds')) { // (The knobs are in both makers too: a heavy world without roots, and one of ice.)
  const make = (n, plain) => new Promise((done) => execFile(process.execPath, [__filename, '--make', ...(plain ? ['--plain'] : []), n], (e, out) => done(e ? `(${e.message.split('\n')[0]})` : out.trim())));
  Promise.all(['mats', 'ice'].flatMap((n) => [make(n, true), make(n)])).then((g) => { for (const [i, n] of ['mats', 'ice'].entries()) claim('SAME', g[i * 2] === g[i * 2 + 1] && !g[i * 2].startsWith('('), `${n}, in plain words: ${g[i * 2]}, the quick way: ${g[i * 2 + 1]}`); process.exitCode = bad ? 1 : 0; });
} else {
const rest = new Promise((done) => execFile(process.execPath, [__filename, '--rest', ...process.argv.slice(2)], (e, out, err) => done({ out: out + err, bad: e ? (e.code >= 10 ? e.code - 10 : 9) : 0 })));
const DECIDE = ['num.cjs', 'make.cjs', 'land.cjs', 'matter.cjs', 'quick/make.cjs', 'quick/sums.c', 'worlds.cjs', 'other.cjs', 'trees.cjs'];
const sums = DECIDE.map((f) => [f, wrong(fs.readFileSync(here(f), 'utf8'))]); claim('SUMS', sums.every(([, w]) => w.length === 0), sums.map(([f, w]) => `${f} ${w.length ? w.join(' ') : 'clean'}`).join(', '));
if (plants) claim('SUMS', wrong('const a = b ** 2 + Math.sin(c);').length === 0, 'planted: a power and a sine');
const make = (n, plain) => new Promise((done, no) => execFile(process.execPath, [__filename, '--make', ...(plain ? ['--plain'] : []), String(n)], (e, out) => (e ? no(e) : done(out.trim()))));
Promise.all([make(3, true), make(3), make(4)].map((p) => p.catch((e) => `(${e.message.split('\n')[0]})`))).then(([a, b, c]) => {
  claim('SAME', a === b && !a.startsWith('('), `number 3, in plain words: ${a}, the quick way: ${b}`); claim('SAME', a !== c, `number 4: ${c.slice(0, 90)}`); return rest;
}).then((got) => { process.stdout.write(got.out); bad += got.bad; console.log(plants ? 'with --plants two lines must be FAIL' : bad ? `${bad} claims failed` : 'all claims hold'); process.exitCode = plants ? (bad === 2 ? 0 : 1) : bad ? 1 : 0; });
}
function theRest() {
  const L = require('./make.cjs').kept(3), land = require('./land.cjs')(L), { DITCH } = require('./scenes.cjs'), places = Array.from({ length: 4000 }, (_, n) => [((n * 7919) % 2400) - 1200 + (n % 13) / 13, ((n * 104729) % 2400) - 1200 + (n % 17) / 17]);
  const ask = (P) => P.map(([x, y]) => { const o = {}; land.ground(x, y, o); const z = o.z; land.matter(x, y, o); return `${z} ${o.soil} ${land.wetAt(x, y)}`; }), one = ask(places), two = ask(places.slice().reverse()).reverse(); claim('ORDER', one.every((v, n) => v === two[n]), '4,000 places asked forwards and backwards');
  const matter = require('./matter.cjs'), M = matter(land, DITCH), at = {}; for (const s of [10, 20, 30, 40, 60, 80]) { M.till(s); at[s] = M.sums(); }
  const last = at[80]; claim('KEPT', Math.abs(last.earth) < last.moved * 1e-6 && last.moved > 20, `${last.moved.toFixed(2)} cubic metres moved, ${last.earth.toExponential(1)} missing`);
  if (plants) { M.state()[1][M.state()[1].findIndex((v) => v > 0.2)] -= 0.2; claim('KEPT', Math.abs(M.sums().earth) < last.moved * 1e-6, 'planted: a barrowful carried off'); }
  claim('RUNS', at[20].water < 0.5 && at[40].water > at[20].water + 1 && last.water > 6, `water beyond the river: ${[10, 20, 30, 40, 60, 80].map((s) => `${at[s].water.toFixed(2)} at ${s} s`).join(', ')}`);
  const [firm, loose] = M.state(); let over = 0; for (let j = 2; j < 98; j += 1) for (let i = 2; i < 188; i += 1) { const k = j * 190 + i; if (loose[k] > 0.05) for (const o of [1, -1, 190, -190]) over = Math.max(over, (firm[k] + loose[k] - firm[k + o] - loose[k + o]) / 0.2); }
  const dry = require('./matter.cjs')(land, DITCH, 'dry'); dry.till(80); claim('SLUMP', last.slid > 0.3 && last.slid > dry.sums().slid * 1.5 && over < 1.1, `${last.slid.toFixed(2)} cubic metres slid (with banks that never get wet ${dry.sums().slid.toFixed(2)}), the steepest loose earth ${over.toFixed(2)}`);
  claim('DARK', at[20].dark < last.dark / 2 && at[40].dark < at[60].dark && at[60].dark < last.dark, `wet ground: ${[20, 40, 60, 80].map((s) => `${at[s].dark.toFixed(0)} square metres at ${s} s`).join(', ')}`);
  const again = matter(land, DITCH); for (let s = 1; s <= 80; s += 1) again.till(s); const fresh = matter(land, DITCH); fresh.till(80); claim('SAME', hashOf(...again.state()) === hashOf(...fresh.state()), `the ditch after 80 seconds, in one go and in eighty: ${hashOf(...fresh.state())}`);
  process.exitCode = 10 + bad;
}
