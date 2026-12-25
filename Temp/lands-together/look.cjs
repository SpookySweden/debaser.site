// STILLS, today's ground (every land off) beside the lands together, at full size.
//   node Temp/lands-together/look.cjs out.png --world temperate:3 [--at range|valley|side|sand|floor|belt|g,g,g,t,t,t] [--spot 0] [--aways 3,1.1,1.02,1.003] [--on all|rain,life..] [--only new] [--turn 0] [--scale 2] [--clouds]
const sharp = require('sharp'); const path = require('node:path'); const fs = require('node:fs'); const { spawn } = require('node:child_process');
const B = require('./lib.cjs'); const { rgb } = require('../terrain-readable/film.cjs');
const args = process.argv.slice(2); const opt = (n, d) => { const i = args.indexOf(`--${n}`); return i < 0 ? d : args[i + 1]; };
const { find } = require('./places.cjs');
const one = opt('one', '');
if (one !== '') { const { who, id, over, aways, clouds, on, W, H, S, file } = JSON.parse(fs.readFileSync(one, 'utf8')); const L = B.open(who === 'old' ? 'none' : on); const w = B.world(L, id); for (const [k, away] of aways.entries()) { const from = performance.now(); const f = B.still(L, w, { over, away, clouds, W, H }); fs.writeFileSync(`${file}-${k}`, rgb(f.px, W, H, S)); console.log(`${who} ${away}: ${(performance.now() - from).toFixed(0)} ms, ${f.stats.tiles} tiles, deepest ${f.stats.deepest}`); } }
else (async () => {
  const L = B.open('all'); const w = B.world(L, opt('world', 'temperate:3')); const at = opt('at', 'valley'); let over = at.includes(',') ? { g: at.split(',').slice(0, 3).map(Number), t: at.split(',').slice(3).map(Number) } : find(L, w, at, +opt('spot', 0));
  over = { g: over.g, t: B.turned(over.g, over.t, +opt('turn', 0)) }; const [W, H, S] = [+opt('w', 480), +opt('h', 270), +opt('scale', 2)]; const aways = opt('aways', '3,1.1,1.02,1.003').split(',').map(Number); const cols = opt('only', '') === '' ? ['old', 'new'] : [opt('only')]; const parts = [];
  console.log(`${w.id} ${w.w.kind} --at ${[...over.g, ...over.t].map((v) => v.toFixed(4)).join(',')}`);
  const dir = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'look-'));
  await Promise.all(cols.map((who) => new Promise((ok, no) => { const file = path.join(dir, who); fs.writeFileSync(`${file}.json`, JSON.stringify({ who, id: w.id, over, aways, clouds: args.includes('--clouds'), on: opt('on', 'all'), W, H, S, file })); spawn(process.execPath, [__filename, '--one', `${file}.json`], { stdio: 'inherit' }).on('close', (code) => (code === 0 ? ok() : no(new Error(who)))); })));
  for (const [c, who] of cols.entries()) for (const k of aways.keys()) parts.push({ input: fs.readFileSync(path.join(dir, `${who}-${k}`)), raw: { width: W * S, height: H * S, channels: 3 }, left: c * (W * S + 8), top: k * (H * S + 8) }); fs.rmSync(dir, { recursive: true });
  fs.mkdirSync(path.dirname(path.resolve(args[0])), { recursive: true }); await sharp({ create: { width: cols.length * (W * S + 8) - 8, height: aways.length * (H * S + 8) - 8, channels: 3, background: '#000' } }).composite(parts).png().toFile(args[0]);
})();
