/**
 * TWO VERSIONS OF THE CROWD, CELL BESIDE CELL, over the film's own road (720 pictures): how many cells differ, by how much, in which picture; and the pictures that differ most, old, new and what differs (in white).
 *   node Temp/every-speck/apart.cjs <the other tree> [young | middle | old] [NAME=value ...: numbers of ANY_SUN's in this tree only]
 * Two counts: the crowd alone on black, and the whole picture as the page shows it. `tells`: a cell of which one colour is more than 24 of 255 apart; `plain`: more than 64. The suns too: by address, how many only one of the two has.
 * `--plant`: this tree against itself with its dust one part in ten thicker; it must see it. Ends 1 over the bar: 1 cell in 200 of the whole picture that tells (the rule of THE GRAINS, half a cell in 100).
 */
const fs = require('node:fs'), path = require('node:path'), sharp = require('sharp'), { spawn } = require('node:child_process'), { ride, N, W, H } = require('./road.cjs');
const OUT = path.join(__dirname, 'out'), MINE = path.join(__dirname, '..', '..'), argv = process.argv.slice(2), only = argv.indexOf('--one') < 0 ? null : argv[argv.indexOf('--one') + 1], which = ['young', 'middle', 'old'].find((w) => argv.includes(w)) ?? 'middle', plant = argv.includes('--plant'), set = argv.filter((a) => /^[a-z]+=[\d.]+$/i.test(a)).map((a) => a.split('='));
const raw = (side, what) => path.join(OUT, `apart-${side}-${what}.raw`), CELLS = W * H, BYTES = CELLS * 4;
if (only !== null) {
  const root = argv[argv.indexOf('--root') + 1], shown = fs.openSync(raw(only, 'shown'), 'w'), alone = fs.openSync(raw(only, 'alone'), 'w'), suns = [], took = []; let first = true;
  ride(which, root, (n, T, crowd) => {
    if (first) { first = false; if (only === 'new') for (const [k, v] of plant ? [['dust', T.A.ANY_SUN.dust * 1.1]] : set) T.A.ANY_SUN[k] = Number(v); }
    fs.writeSync(shown, T.shown()); fs.writeSync(alone, Buffer.from(crowd.buffer, crowd.byteOffset, BYTES)); const q = T.A.crowdSeen(); suns.push(q === null ? [] : [...q.address]); took.push(T.took[T.took.length - 1] ?? 0);
  }, { bare: true });
  for (const f of [shown, alone]) fs.closeSync(f);
  fs.writeFileSync(path.join(OUT, `apart-${only}.json`), JSON.stringify({ suns, took }));
} else {
  fs.mkdirSync(OUT, { recursive: true });
  const other = plant ? MINE : path.resolve(argv[0]), run = (side, root) => new Promise((done, no) => spawn(process.execPath, [__filename, ...argv, '--one', side, '--root', root], { stdio: 'inherit', env: { ...process.env, NODE_PATH: path.join(MINE, 'node_modules') } }).on('close', (c) => (c === 0 ? done() : no(new Error(`${side}: ${c}`)))));
  void Promise.all([run('old', other), run('new', MINE)]).then(async () => {
    const said = {}, worst = [];
    for (const what of ['alone', 'shown']) {
      const fds = ['old', 'new'].map((s) => fs.openSync(raw(s, what), 'r')), a = Buffer.alloc(BYTES), b = Buffer.alloc(BYTES), each = [];
      for (let n = 0; n < N; n += 1) { fs.readSync(fds[0], a, 0, BYTES, n * BYTES); fs.readSync(fds[1], b, 0, BYTES, n * BYTES); let any = 0, tells = 0, plain = 0, lit = 0; for (let i = 0; i < BYTES; i += 4) { const d = Math.max(Math.abs(a[i] - b[i]), Math.abs(a[i + 1] - b[i + 1]), Math.abs(a[i + 2] - b[i + 2])); if (a[i] + a[i + 1] + a[i + 2] > 30) lit += 1; if (d > 0) any += 1; if (d > 24) tells += 1; if (d > 64) plain += 1; } each.push({ n, any, tells, plain, lit }); }
      for (const f of fds) fs.closeSync(f); said[what] = each;
      const of = (k) => { const v = each.map((e) => e[k]), m = Math.max(...v); return `${((100 * v.reduce((s, x) => s + x, 0)) / N / CELLS).toFixed(3)} in 100 (most ${((100 * m) / CELLS).toFixed(3)}, picture ${v.indexOf(m)})`; };
      console.log(`APART ${which}, ${what === 'alone' ? 'the crowd alone' : 'the whole picture'}: cells that differ at all ${of('any')}; that tell ${of('tells')}; plainly ${of('plain')}; pictures the same to the last bit ${each.filter((e) => e.any === 0).length} of ${N}; lit in the old ${of('lit')}`);
    }
    const [p, q] = ['old', 'new'].map((s) => JSON.parse(fs.readFileSync(path.join(OUT, `apart-${s}.json`), 'utf8'))); let gone = 0, come = 0, all = 0;
    for (let n = 0; n < N; n += 1) { const x = new Set(p.suns[n]), y = new Set(q.suns[n]); all += x.size; for (const s of x) if (!y.has(s)) gone += 1; for (const s of y) if (!x.has(s)) come += 1; }
    console.log(`APART ${which}, suns: of ${(all / N).toFixed(0)} a picture ${(gone / N).toFixed(2)} are only in the old, ${(come / N).toFixed(2)} only in the new`);
    const mid = (l, f) => [...l].filter((v) => v > 0).sort((u, v) => u - v)[Math.floor(l.filter((v) => v > 0).length * f)]; console.log(`APART ${which}, ms of the crowd (side by side on one computer, not a verdict): old ${mid(p.took, 0.5).toFixed(2)}, one in twenty ${mid(p.took, 0.95).toFixed(2)}; new ${mid(q.took, 0.5).toFixed(2)}, ${mid(q.took, 0.95).toFixed(2)}`);
    for (const e of [...said.shown].sort((u, v) => v.tells - u.tells || v.any - u.any)) if (worst.length < 4 && worst.every((m) => Math.abs(m - e.n) > 40)) worst.push(e.n);
    const words = (t) => Buffer.from(`<svg width="${W * 2}" height="36"><rect width="100%" height="100%" fill="#2a2a2a"/><text x="10" y="27" font-family="DejaVu Sans Mono,monospace" font-size="24" font-weight="bold" fill="#ffd070">${t}</text></svg>`), big = (b) => sharp(b, { raw: { width: W, height: H, channels: 4 } }).resize(W * 2, H * 2, { kernel: 'nearest' }).png().toBuffer(), read = (s, n) => { const fd = fs.openSync(raw(s, 'shown'), 'r'), b = Buffer.alloc(BYTES); fs.readSync(fd, b, 0, BYTES, n * BYTES); fs.closeSync(fd); return b; };
    for (const n of worst) { const a = read('old', n), b = read('new', n), c = Buffer.alloc(BYTES, 255); for (let i = 0; i < BYTES; i += 4) for (let k = 0; k < 3; k += 1) c[i + k] = Math.min(255, 4 * Math.max(Math.abs(a[i] - b[i]), Math.abs(a[i + 1] - b[i + 1]), Math.abs(a[i + 2] - b[i + 2])));
      const e = said.shown[n], rows = [[`OLD  picture ${n}`, a], ['NEW', b], [`WHAT DIFFERS, four times as strong: ${e.tells} cells tell, ${e.any} at all`, c]], parts = []; for (const [k, [t, im]] of rows.entries()) parts.push({ input: words(t), left: 0, top: k * (H * 2 + 36) }, { input: await big(im), left: 0, top: k * (H * 2 + 36) + 36 });
      await sharp({ create: { width: W * 2, height: rows.length * (H * 2 + 36), channels: 3, background: '#000' } }).composite(parts).png().toFile(path.join(OUT, `apart-${which}-${String(n).padStart(3, '0')}.png`)); }
    for (const s of ['old', 'new']) { for (const w of ['shown', 'alone']) fs.rmSync(raw(s, w)); fs.rmSync(path.join(OUT, `apart-${s}.json`)); }
    if (plant) { const seen = said.shown.filter((e) => e.tells > 0).length; console.log(`${seen > N / 2 ? 'every planted fault is seen' : 'THE PLANTED FAULT IS NOT SEEN'}: dust one part in ten thicker, ${seen} of ${N} pictures have cells that tell`); process.exit(seen > N / 2 ? 0 : 1); }
    const over = said.shown.filter((e) => e.tells > CELLS / 200).length; console.log(over === 0 ? 'NOBODY SEES IT: in no picture do more than 1 cell in 200 tell' : `${over} pictures over the bar`); process.exit(over === 0 ? 0 : 1);
  });
}
