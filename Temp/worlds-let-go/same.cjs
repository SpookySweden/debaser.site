// The same journey on two copies of the code, picture beside picture: ten worlds (from orbit and near their ground), then back to the first three. How many pictures differ, where, and by how many cells.
//   node Temp/worlds-let-go/same.cjs [git:<commit>, origin/main]
'use strict';
const fs = require('node:fs'), os = require('node:os'), path = require('node:path'), { spawn } = require('node:child_process'), K = require('./kit.cjs');
const [W, H] = [320, 180];
if (process.argv[2] === '--one') (async () => {
  const p = await K.open({ which: process.argv[3], W, H }), out = fs.openSync(process.argv[4], 'w'), list = K.worldsOf(p, 10), legs = [];
  for (const [n, one] of [...list, ...list.slice(0, 3)].entries()) K.visit(p, one, { look: 60, each: (part) => { fs.writeSync(out, new Uint8Array(p.pixels.buffer)); legs.push(`${n < 10 ? n + 1 : `back to ${n - 9}`}, ${part}`); } });
  fs.closeSync(out);
  process.stdout.write(JSON.stringify(legs), () => process.exit(0));
})().catch((e) => { console.error(e); process.exit(1); });
else (async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'let-go-')), sides = [process.argv[2] ?? 'git:origin/main', 'new'];
  const legs = await Promise.all(sides.map((w, n) => new Promise((done, not) => { const c = spawn(process.execPath, [__filename, '--one', w, path.join(dir, `${n}`)], { stdio: ['ignore', 'pipe', 'inherit'] }); let o = ''; c.stdout.on('data', (d) => (o += d)); c.on('exit', (code) => (code === 0 ? done(JSON.parse(o)) : not(new Error('broke off')))); })));
  const files = [0, 1].map((n) => fs.openSync(path.join(dir, `${n}`), 'r')), size = W * H * 4, a = [0, 1].map(() => new Uint32Array(W * H)), off = new Map();
  let others = 0;
  if (legs[0].join() !== legs[1].join()) throw new Error('not the same journey');
  legs[0].forEach((leg, i) => {
    files.forEach((f, n) => fs.readSync(f, new Uint8Array(a[n].buffer), 0, size, i * size));
    const cells = K.apart(a[0], a[1]); const at = off.get(leg) ?? { pictures: 0, differ: 0, most: 0 };
    at.pictures += 1; if (cells > 0) { at.differ += 1; others += 1; at.most = Math.max(at.most, cells); } off.set(leg, at);
  });
  for (const [leg, at] of off) if (at.differ > 0) console.log(`world ${leg}: ${at.differ} of ${at.pictures} pictures differ, at most ${at.most} cells of ${W * H}`);
  console.log(`${legs[0].length} pictures, ${others} differ`);
  fs.rmSync(dir, { recursive: true });
})();
