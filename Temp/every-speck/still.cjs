/** ONE STILL: today beside new, at so many light-years from one sun. node Temp/every-speck/still.cjs <young | middle | old> [light-years, 1000,100,20] [NAME=value ...: numbers of ANY_SUN's] */
const { stand, W, H } = require('./kit.cjs'), fs = require('node:fs'), path = require('node:path'), sharp = require('sharp'), { execFileSync } = require('node:child_process');
const [which = 'middle', ...rest] = process.argv.slice(2), ways = (rest.find((a) => /^[\d,]+$/.test(a)) ?? '1000,100,20').split(',').map(Number), set = rest.filter((a) => a.includes('=')).map((a) => a.split('=')), OUT = path.join(__dirname, 'out'), name = [which, ...set.map((s) => s.join(''))].join('-');
(async () => {
  fs.mkdirSync(OUT, { recursive: true }); const files = [], seen = [];
  const both = [false, true].map((on) => { const T = stand(which, { on }); if (on) for (const [k, v] of set) T.A.ANY_SUN[k] = Number(v); return T; });
  for (const ly of ways) for (const [n, T] of both.entries()) {
    T.off(ly); const f = path.join(OUT, `${name}-${n ? 'new' : 'today'}-${ly}.png`), b = T.shown(); await sharp(b, { raw: { width: W, height: H, channels: 4 } }).resize(W * 2, H * 2, { kernel: 'nearest' }).png().toFile(f);
    let lit = 0, all = 0; for (let i = 0; i < b.length; i += 4) { const v = Math.max(b[i], b[i + 1], b[i + 2]); all += v; if (v > 24) lit += 1; }
    const q = n ? T.A.crowdSeen() : null, t = T.took.slice(-30).sort((a, z) => a - z); seen.push(`${n ? 'new' : 'today'} ${ly} ly (truly ${T.far().toFixed(1)}): ${((100 * lit) / (W * H)).toFixed(1)}% of the dots lit, mean light ${(all / (W * H)).toFixed(1)}` + (q ? `; ${q.many} suns in it, ${q.dealt} dealt from ${q.boxes} boxes, nearest ${Math.min(...q.far).toFixed(0)} ly; ${t[t.length >> 1]?.toFixed(1)} ms the crowd (one in twenty ${t[(t.length * 0.95) | 0]?.toFixed(1)})` : ''));
    files.push(`${f}=${n ? 'NEW' : 'TODAY'}  ${ly.toLocaleString('en-US')} LIGHT-YEARS FROM THE SUN`);
  }
  console.log(name, '\n' + seen.join('\n')); execFileSync(process.execPath, [path.join(__dirname, '..', 'NEAR-WAYS', 'sheet.cjs'), path.join(OUT, `still-${name}.png`), '2', '1200', ...files], { stdio: 'inherit' });
})();
