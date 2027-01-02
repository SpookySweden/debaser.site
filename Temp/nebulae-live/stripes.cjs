/*
 * LEVEL STRIPES ACROSS A WALL where one stands in a cloud: a third (or a half, a quarter) of the rows is laid a picture, so a row may be of another moment than the next. The same ride twice, as the page lays it and with every row laid every picture: what is other, block by block of 24 cells, and whether it is so in some rows of three and not in the rest (that is a comb; a whole block a moment late is none).
 *   node Temp/nebulae-live/stripes.cjs [galaxy=0] [laws=was,now] [at=1.5,0.62,0.3] [seconds=6] [out=<the worst pictures>]      was: each row shown as it is laid; now: as the page does
 */
const { ride } = require('../nebula-near/ride.cjs'), { png } = require('../NEBULAE/png.cjs'), fs = require('node:fs'), { spawn } = require('node:child_process'), os = require('node:os'), path = require('node:path');
const opt = Object.fromEntries(process.argv.slice(2).map((a) => a.split('='))), [W, H, B, EACH] = [600, 323, 24, 7], LIVE = 'starfieldplus/nebula/live.ts';
const SWAPS = { all: [[LIVE, 'const whole = gives ||', 'const whole = true || gives ||']], was: [[LIVE, 'putSheet(pixels, held.whole ?? sheet);', 'putSheet(pixels, sheet);']], now: [] }, places = (opt.at ?? '1.5,0.62,0.3').split(',').map(Number);
if (opt.one !== undefined) {
  const f = fs.openSync(opt.to, 'w');
  let next = 0;
  ride({ told: '0', galaxy: opt.galaxy ?? '0', every: 34, rest: 0, stop: 0.01, past: 999, rolls: 90, thin: 7, met: 'near,inside', dark: '1', road: '1', swaps: SWAPS[opt.one] }, (p, i) => {
    while (next + 1 < places.length && i.off <= places[next + 1]) next += 1;
    if (next >= places.length || i.off > places[next]) return;
    for (let k = 1; k <= Number(opt.seconds ?? 6) * 60; k += 1) { p.frame(); if (k % EACH === 0) fs.writeSync(f, Buffer.from(Uint32Array.from(p.px).buffer)); }
    next += 1;
    if (next >= places.length) process.exit(0);
  });
  process.exit(0);
}
(async () => {
  const laws = (opt.laws ?? 'was,now').split(','), all = ['all', ...laws], dir = fs.mkdtempSync(path.join(os.tmpdir(), 'stripes-')), to = (l) => path.join(dir, l);
  await Promise.all(all.map((l) => new Promise((done, no) => spawn(process.execPath, [__filename, ...process.argv.slice(2), `one=${l}`, `to=${to(l)}`], { stdio: 'inherit' }).on('exit', (c) => (c === 0 ? done() : no(new Error(l)))))));
  const size = W * H * 4, many = fs.statSync(to('all')).size / size, fd = Object.fromEntries(all.map((l) => [l, fs.openSync(to(l), 'r')])), read = (l, n) => { const b = Buffer.alloc(size); fs.readSync(fd[l], b, 0, size, n * size); return new Uint32Array(b.buffer, b.byteOffset, W * H); };
  const lum = (q) => 0.3 * (q & 255) + 0.59 * ((q >>> 8) & 255) + 0.11 * ((q >>> 16) & 255), cards = [];
  for (const law of laws) {
    const bads = [];
    let worst = [-1, 0], late = 0;
    for (let n = 0; n < many; n += 1) {
      const [a, b] = [read(law, n), read('all', n)];
      let bad = 0;
      for (let y0 = 0; y0 + B <= H; y0 += B) for (let x0 = 0; x0 + B <= W; x0 += B) {
        const by = [0, 0, 0];
        for (let y = 0; y < B; y += 1) for (let x = 0; x < B; x += 1) { const k = (y0 + y) * W + x0 + x; by[(y0 + y) % 3] += Math.abs(lum(a[k]) - lum(b[k])) / (B * B / 3); }
        late += (by[0] + by[1] + by[2]) / 3;
        if (Math.max(...by) - Math.min(...by) > 4) bad += 1;
      }
      bads.push(bad);
      if (bad > worst[0]) worst = [bad, n];
    }
    const s = [...bads].sort((p, q) => p - q);
    cards.push(Uint32Array.from(read(law, worst[1])), Uint32Array.from(read('all', worst[1])));
    console.log(`STRIPES cloud ${opt.galaxy ?? 0} ${law}: ${many} pictures against the same with every row laid: blocks combed ${s[s.length >> 1]} in the middle one, ${s[Math.floor(s.length * 0.95)]} in one of twenty, ${worst[0]} of 325 at the worst (picture ${worst[1]}); other on the whole by ${(late / many / 325).toFixed(2)} of 255`);
  }
  if (opt.out !== undefined) png(opt.out, cards, 2, W, H, 1);
  fs.rmSync(dir, { recursive: true });
})().catch((e) => { console.error(e); process.exit(1); });
