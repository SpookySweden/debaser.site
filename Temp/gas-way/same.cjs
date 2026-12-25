// THE SAME PICTURE, CELL FOR CELL? The film's ride (`film.cjs`: its rolls) at a dozen moments, by this copy and by another one, compared: how many cells differ, and by how much of the light at most and on the whole.
//   node Temp/gas-way/same.cjs <the other copy's folder> [seconds, by commas] [k p] [--out <folder>: both as pictures, where they differ] [--off: the way switched off, both] [--alone: without the helper threads' stand-in, so that nothing comes a picture sooner or later: the painting alone]
'use strict';
setTimeout(() => process.exit(3), 170_000).unref();
const fs = require('node:fs'), os = require('node:os'), path = require('node:path'), { execFile } = require('node:child_process');
const [W, H] = [600, 323], TIMES = '0.5,1.5,2.5,3.5,4.5,6,8,10,13,16.6,18,19.5,21,22.5,24.5';
function ride(root, file, when, k, p, off) {
  const P = require(path.join(root, 'Temp/gas-way/page.cjs')), { world, WAY } = P, want = when.split(',').map((s) => Math.round(+s * 30)).sort((a, b) => a - b);
  WAY.GAS_WAY.on = !off;
  // (Some of the page's own is by the clock on the wall, so a slow run differs from a quick one: here it goes by the pictures.)
  let wall = 1000; performance.now = () => wall;
  const w = P.open(W, H), state = world.follow(w, +k, +p), px = new Uint32Array(W * H), all = [];
  P.ready(state, +k, +p);
  for (let n = 0; n < 190; n += 1) { world.run(w, state, 1); P.draw(w, state, px); }
  state.visit.zoom = 0.8; for (let n = 0; n < 60; n += 1) { world.run(w, state, 1); if (n > 40) P.draw(w, state, px); }
  let next = 30;
  for (let f = 0; f <= want[want.length - 1]; f += 1) {
    const z = state.visit.zoom;
    if (f < 400 && f >= next && z > 0.0062) { P.act(w, state, 'zoom-in'); next = f + (z > 0.05 ? 9 : 16); }
    if (f >= 440 && f >= next && z < 0.78) { P.act(w, state, 'zoom-out'); next = f + (z > 0.03 ? 8 : 18); }
    wall += 1000 / 30; world.run(w, state, 2);
    if (want.some((n) => f <= n && f > n - 45)) P.draw(w, state, px);
    if (want.includes(f)) { all.push(Buffer.from(px.slice().buffer)); process.stdout.write(`${(f / 30).toFixed(1)} ${state.visit.shown}\n`); }
  }
  fs.writeFileSync(file, Buffer.concat(all)); process.exit(0);
}
if (process.argv[2] === '--one') ride(...process.argv.slice(3, 8), process.argv[8] === 'off');
else (async () => {
  const args = process.argv.slice(2), at = args.indexOf('--out'), out = at >= 0 ? args.splice(at, 2)[1] : null, off = args.includes('--off'), alone = args.includes('--alone'), [other, when = TIMES, k = '7', p = '3'] = args.filter((a) => a !== '--off' && a !== '--alone'), here = path.join(__dirname, '../..');
  const run = (root, n) => new Promise((done) => { const f = path.join(os.tmpdir(), `gas-same-${process.pid}-${n}`); execFile(process.execPath, [__filename, '--one', root, f, when, k, p, off ? 'off' : 'on', ...(alone ? ['--alone'] : [])], (e, said, bad) => { if (e) { console.log(bad); process.exit(1); } const b = fs.readFileSync(f); fs.unlinkSync(f); done({ b, said: said.trim().split('\n').filter((l) => /^[\d.]+ [\d.e-]+$/.test(l)) }); }); });
  const a = await run(path.resolve(other), 0), c = await run(here, 1), size = W * H * 4; let bad = 0;
  for (const [n, l] of c.said.entries()) {
    let many = 0, most = 0, sum = 0, much = 0;
    for (let i = 0; i < W * H; i += 1) { const o = n * size + i * 4; let d = 0; for (let j = 0; j < 3; j += 1) d = Math.max(d, Math.abs(a.b[o + j] - c.b[o + j])); if (d > 0) many += 1; if (d > 24) much += 1; sum += d; if (d > most) most = d; }
    bad += many;
    console.log(`${l.split(' ')[0].padStart(5)} s  zoom ${(+l.split(' ')[1]).toFixed(4)}  ${many === 0 ? 'the same' : `${many} cells differ (${((100 * many) / (W * H)).toFixed(2)}%), ${much} by more than 24 of 255, at most ${most}, on the whole ${(sum / (W * H)).toFixed(3)}`}`);
    if (out && many) { fs.mkdirSync(out, { recursive: true }); const K = require('./kit.cjs'); for (const [m, b] of [a.b, c.b].entries()) await K.png(new Uint32Array(b.buffer.slice(b.byteOffset + n * size, b.byteOffset + (n + 1) * size)), W, H, path.join(out, `${l.split(' ')[0]}-${m ? 'here' : 'other'}.png`), 2); }
  }
  console.log(bad === 0 ? 'ALL THE SAME' : `${bad} cells differ in all`);
})();
