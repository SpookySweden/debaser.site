/** check-omega-deepfield's counts (claims 2 and 4) over many cycles, not one: node Temp/red-glow/deepfield-cycles.cjs [cycles] */
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const text = fs.readFileSync(path.join(__dirname, '..', 'check-omega-deepfield.cjs'), 'utf8').replace(/\r\n/g, '\n');
const all = [];
for (let n = 24; n < 24 + Number(process.argv[2] || 16); n += 1) {
  const a = 'C.CYCLE_EPOCH + 24 * 3_600_000';
  if (text.split(a).length !== 2) throw new Error('the check begins otherwise now');
  const to = path.join(__dirname, '..', `check-omega-deepfield-${n}.tmp.cjs`);
  fs.writeFileSync(to, text.replace(a, `C.CYCLE_EPOCH + ${n} * 3_600_000`));
  const r = spawnSync(process.execPath, [to], { encoding: 'utf8' });
  fs.rmSync(to);
  const said = r.stdout + r.stderr;
  const cells = /cells at zooms[^{]*(\{.*\})/.exec(said)?.[1];
  const ratio = /real web ([\d.]+) to 1/.exec(said)?.[1];
  all.push({ least: cells ? Math.min(...Object.values(JSON.parse(cells)).map((v) => v[0])) : NaN, ratio: Number(ratio) });
  console.log(`CYCLE ${n}: ${cells} thick/thin ${ratio}; ${said.split('\n').filter((l) => /^FAIL/.test(l)).map((l) => l.slice(0, 130)).join(' | ')}`);
}
const sorted = (k) => all.map((x) => x[k]).sort((p, q) => p - q);
console.log(`ALL: least cells ${sorted('least').join(' ')}; thick against thin ${sorted('ratio').join(' ')}`);
