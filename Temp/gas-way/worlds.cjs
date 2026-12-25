// THE PAGE'S OWN WORLDS through the switch: off, on as another copy of the repo has it, on as here. One world a row, 600 x 323 each, at a zoom of the visit.
//   node Temp/gas-way/worlds.cjs <out.png> <the other copy's folder> k,p,zoom[,rolls] ...
const path = require('node:path'), { execFile } = require('node:child_process');
const [out, other, ...list] = process.argv.slice(2);
if (other === '--one') {
  const [root, on, spec] = list, P = require(path.join(root, 'Temp/gas-way/page.cjs')), [k, p, zoom, rolls = 0] = spec.split(',').map(Number);
  P.WAY.GAS_WAY.on = on === '1';
  const w = P.open(600, 323), state = P.world.follow(w, k, p);
  if (on === '1') P.ready(state, k, p);
  for (let n = 0; n < 130; n += 1) { P.world.run(w, state, 1); P.draw(w, state); }
  state.visit.zoom = zoom;
  // (Among the clouds it is sharp only once it has hung still a second.)
  for (let n = 0; n < (zoom < 0.1 ? 150 : 60); n += 1) { P.world.run(w, state, 1); P.draw(w, state); }
  // (`rolls`: caught in the middle of rolling in, or out where it is less than nothing: a roll every twelve pictures.)
  for (let r = 0; r < Math.abs(rolls); r += 1) { P.act(w, state, rolls > 0 ? 'zoom-in' : 'zoom-out'); for (let n = 0; n < (r === Math.abs(rolls) - 1 ? 7 : 12); n += 1) { P.world.run(w, state, 1); P.draw(w, state); } }
  void P.K.png(P.draw(w, state), 600, 323, out).then(() => { const s = state.systems[k]; console.log(`${s.name} ${p + 1}, ${P.LIVE.gasKnown(state.systems, k, p).look.kind}`); process.exit(0); });
} else (async () => {
  setTimeout(() => process.exit(3), 170_000).unref();
  const K = require('./kit.cjs'), here = path.join(__dirname, '../..'), parts = [], jobs = [], sides = [['off, as today', here, '0'], ['on, before', other, '1'], ['on, now', here, '1']];
  for (const [n, spec] of list.entries()) for (const [c, [name, root, on]] of sides.entries()) {
    const f = `${out}.${n}${c}.png`;
    jobs.push(() => new Promise((done) => execFile(process.execPath, [__filename, f, '--one', root, on, spec], (e, said) => {
      const who = said.trim().split('\n').pop();
      parts.push({ input: Buffer.from(`<svg width="600" height="20"><text x="2" y="14" font-family="DejaVu Sans Mono, monospace" font-size="13" fill="#bbb">${name}: ${who}</text></svg>`), left: c * 612, top: n * 351 + 4 }, { input: f, left: c * 612, top: n * 351 + 24 }); done(); })));
  }
  const one = async () => { for (let j = jobs.shift(); j; j = jobs.shift()) await j(); };
  await Promise.all([one(), one(), one(), one()]);
  await K.sharp({ create: { width: 1824, height: list.length * 351, channels: 3, background: '#08080a' } }).composite(parts).png({ palette: true }).toFile(out);
  for (const p of parts) if (typeof p.input === 'string') require('node:fs').unlinkSync(p.input);
})();
