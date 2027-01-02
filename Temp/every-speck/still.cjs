/** ONE STILL: today beside new, at so many light-years from one sun. node Temp/every-speck/still.cjs <young | middle | old> [light-years, 1000,100,20] [NAME=value ...: numbers of ANY_SUN's] */
const fs = require('node:fs'), path = require('node:path'), sharp = require('sharp'), { execFile, execFileSync } = require('node:child_process'), { stand, W, H } = require('./kit.cjs');
const only = process.argv.includes('--only') ? process.argv[process.argv.indexOf('--only') + 1] : null, [which = 'middle', ...rest] = process.argv.slice(2).filter((a, n, all) => a !== '--only' && all[n - 1] !== '--only');
const ways = (rest.find((a) => /^[\d,]+$/.test(a)) ?? '1000,100,20').split(',').map(Number), set = rest.filter((a) => a.includes('=')).map((a) => a.split('=')), OUT = path.join(__dirname, 'out'), name = [which, ...set.map((s) => s.join(''))].join('-'), fileOf = (what, ly) => path.join(OUT, `${name}-${what}-${ly}.png`);
/** One engine's pictures, in a process of its own: two in one share a clock, and the clouds of the first stood still. */
async function one(what) {
  const T = stand(which, { on: what === 'new', times: true }); if (what === 'new') for (const [k, v] of set) T.A.ANY_SUN[k] = Number(v);
  T.off(6000, 150); // (Its suns are there, and not still coming in.)
  for (const ly of ways) {
    T.off(ly); const b = T.shown(); await sharp(b, { raw: { width: W, height: H, channels: 4 } }).resize(W * 2, H * 2, { kernel: 'nearest' }).png().toFile(fileOf(what, ly));
    let lit = 0, all = 0; for (let i = 0; i < b.length; i += 4) { const v = Math.max(b[i], b[i + 1], b[i + 2]); all += v; if (v > 24) lit += 1; }
    const q = what === 'new' ? T.A.crowdSeen() : null, t = T.took.slice(-30).sort((a, z) => a - z);
    console.log(`${what} ${ly} ly (truly ${T.far().toFixed(1)}): ${((100 * lit) / (W * H)).toFixed(1)}% of the dots lit, mean light ${(all / (W * H)).toFixed(1)}` + (q ? `; ${q.many} suns in it, ${q.dealt} dealt from ${q.boxes} boxes, nearest ${Math.min(...q.far).toFixed(0)} ly; ${t[t.length >> 1]?.toFixed(1)} ms the crowd (one in twenty ${t[(t.length * 0.95) | 0]?.toFixed(1)}), of it ${['the dust', 'the dealing', 'the laying down', 'carrying the picture'].map((w, n) => `${w} ${globalThis.__crowd.slice(-30).map((c) => c[n]).sort((a, z) => a - z)[15].toFixed(1)}`).join(', ')}` : ''));
  }
}
if (only !== null) void one(only);
else {
  fs.mkdirSync(OUT, { recursive: true });
  const run = (what) => new Promise((done, no) => execFile(process.execPath, [__filename, ...process.argv.slice(2), '--only', what], { encoding: 'utf8' }, (e, out, err) => (e ? no(new Error(err)) : done(out))));
  void Promise.all(['today', 'new'].map(run)).then((said) => { console.log(`${name}\n${said.join('')}`); const files = ways.flatMap((ly) => ['today', 'new'].map((what) => `${fileOf(what, ly)}=${what.toUpperCase()}  ${ly.toLocaleString('en-US')} LIGHT-YEARS OFF`)); execFileSync(process.execPath, [path.join(__dirname, '..', 'NEAR-WAYS', 'sheet.cjs'), path.join(OUT, `still-${name}.png`), '2', '1200', ...files], { stdio: 'inherit' }); });
}
