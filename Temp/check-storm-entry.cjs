// FALLING INTO A STORM (app/lib/backdrops/starfieldplus/inside.ts, PRACTICE): what the view through one needs is gone through on the way there, or the first pictures in it took 17 to 21 ms for it and the later ones 2.
// Files it reads and plants on: app/lib/backdrops/starfieldplus/inside.ts (drawInside, practise). OMEGA itself is played in Node, down to a world, as a visitor falls.
//   READY   where the way down leads into a storm it has all been practised before the first picture in it
//   SAME    no picture of the whole flight is another for it, cell for cell: beside the same flight without any practice
// Then each planted fault, in a copy in memory, turns its claim red. Run: npm run checks -- --names check-storm-entry.cjs
const { spawn } = require('node:child_process'); const path = require('node:path'), fs = require('node:fs'); const ROOT = path.join(__dirname, '..');
const LINE = 'if (PRACTICE.left > 0 && storms.list.length > 0 && (PRACTICE.left -= 1) < PRACTICE.times) practise(view, w, h);';
const PLANTS = [
  { n: 1, red: 'READY', what: 'practised only with a storm right before one, as it was', from: LINE, to: LINE.replace('storms.list.length > 0 &&', 'storms.list.length > 0 && clouds.length > 0 &&') },
  { n: 2, red: 'SAME', what: 'the practice leaves a mark on the picture', from: LINE, to: LINE.replace('practise(view, w, h);', '{ practise(view, w, h); pixels[w * 20 + 20] = 0xff0000ff; }') },
];
if (process.env.STORM_ENTRY === undefined) {
  const todo = [{ n: 0 }, ...PLANTS]; let bad = 0; const one = async () => { for (let p = todo.shift(); p !== undefined; p = todo.shift()) { const text = await new Promise((done) => { let out = ''; const c = spawn(process.execPath, ['--max-old-space-size=3500', __filename], { env: { ...process.env, STORM_ENTRY: String(p.n) } }); c.stdout.on('data', (d) => (out += d)); c.stderr.on('data', (d) => (out += d)); c.on('close', (code) => done({ out, code })); }); const lines = text.out.split('\n').filter((l) => /^(ok|FAIL) /.test(l));
    if (p.n === 0) { if (text.code !== 0 || lines.length === 0) { bad += 1; console.log(text.out.slice(-900)); } else console.log(lines.join('\n')); continue; }
    const red = lines.filter((l) => l.startsWith('FAIL')).map((l) => l.split(/\s+/)[1]); const ok = red.includes(p.red); if (!ok) bad += 1; console.log(`${ok ? 'ok  ' : 'FAIL'} PLANT ${p.n}, ${p.what}: ${ok ? `red as wanted: ${lines.find((l) => l.startsWith(`FAIL ${p.red}`)).slice(5)}` : `NOT RED ${text.out.slice(-600)}`}`); } };
  Promise.all([one(), one()]).then(() => process.exit(bad === 0 ? 0 : 1)); return;
}
const plant = PLANTS.find((p) => p.n === Number(process.env.STORM_ENTRY)); const only = plant?.red;
if (plant !== undefined) { const read = fs.readFileSync; let put = 0; fs.readFileSync = function (f, ...a) { const t = read.call(fs, f, ...a); if (typeof t !== 'string' && !Buffer.isBuffer(t)) return t; if (!String(f).replace(/\\/g, '/').endsWith('starfieldplus/inside.ts')) return t; const s = String(t).split('\r\n').join('\n'); if (!s.includes(plant.from)) throw new Error('plant not found'); put += 1; return s.replace(plant.from, () => plant.to); }; }
const S = require('./SPLIT-OMEGA/same-sky.cjs'); const { createHash } = require('node:crypto'); let failed = 0; const claim = (name, ok, text) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name.padEnd(6)} ${text}`); if (!ok) failed += 1; };
/** One flight: down to a world and on over its ground; each picture's print, how much practice was left at the first one in a storm. */
function flight(where, { practice = true } = {}) {
  const L = S.loader(ROOT); const IN = L.of('starfieldplus/inside.ts'); if (!practice) IN.PRACTICE.left = 0; const from = IN.PRACTICE.left; 
  const p = S.omega(L, {}, { wide: true }), g = p.sky(), O = L.of('cyclical/dive.ts'), E = L.of('engine.ts'), dyes = {}; for (const [name, hex] of Object.entries(L.of('../ui/themes.ts').DYES)) { const n = name.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`); if (E.DYES.includes(n)) dyes[n] = E.pixelFromHex(hex); }
  const [k, planet] = where.split('/').map(Number); S.SIM(L).goTo(g, k, p.gv(), planet); const px = new Uint32Array(p.env.w * p.env.h), prints = []; let left = null, first = -1; const pic = () => { L.tick(16); O.omegaEngine.step(p.state, p.v, p.env); const w = IN.WORK.whole; O.omegaEngine.render(p.state, p.v, px, dyes, p.env); if (left === null && IN.WORK.whole > w) { left = IN.PRACTICE.left; first = prints.length; } prints.push(createHash('sha1').update(Buffer.from(px.buffer)).digest('hex').slice(0, 12)); };
  for (let n = 0; n < 1500 && !(g.visit?.arrive >= 1); n += 1) if (n > 200) pic(); else p.skip(1); for (let n = 0; n < 60; n += 1) pic(); for (let r = 0; r < 24; r += 1) { p.act('zoom-in'); for (let n = 0; n < 6; n += 1) pic(); }
  return { prints, left, first, from };
}
const INTO = ['8/4', '99/4'];
if (only === undefined || only === 'READY' || only === 'SAME') for (const id of INTO.slice(0, only === undefined ? 2 : 1)) { const a = flight(id); if (only !== 'SAME') claim('READY', a.first > 0 && a.left !== null && a.left <= 30, `${id}: at its first picture in a storm, the ${a.first}th, ${a.left} of ${a.from} pictures of practice are left (30 at the most; until 2026-12-26 it was 154 and more)`);
  if (only !== 'READY') { const b = flight(id, { practice: false }); const off = a.prints.filter((v, i) => v !== b.prints[i]).length; claim('SAME', a.prints.length === b.prints.length && a.prints.length > 400 && off === 0, `${id}: of ${a.prints.length} pictures ${off} are others than without any practice (0)`); } }
process.exit(failed === 0 ? 0 : 1);
