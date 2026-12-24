/* `stretched.cjs` on the real star-birth clouds, as they are and spoiled in several ways: node pc.cjs --host gaming-pc -- ../NEBULA-LIGHT/gas.cjs */
const fs = require('node:fs'), os = require('node:os'), path = require('node:path'), { spawn } = require('node:child_process');
const { stretched } = require('../NEBULAE/stretched.cjs'), { deal } = require('../NEBULAE/straight.cjs'), HERE = path.join(__dirname, '..', '..'), N = 64;
const MAKERS = 'starfieldplus/nebula/makers.ts', FOLDS = 'starfieldplus/nebula/folds.ts';
const STONES = [['const ql = l + wx * 0.55;', 'const ql = l;'], ['const qu = y + wy * 0.5;', 'const qu = y;'], ['const qs = s + wz * 0.55;', 'const qs = s;'], ['ql * 2.6 + wx + ox', 'ql * 2.6 + ox'], ['qu * 2.6 + wy + oy', 'qu * 2.6 + oy'], ['qs * 2.6 + wz + oz', 'qs * 2.6 + oz']];
const LUMPS = [['const fresh = 1 - smooth(TORN.all, TORN.from, narrowAt(x, y, z));', 'const fresh = 1;']], push = (p, f = 3.1) => [['{ finer: 3.1, push: 0.3 }', `{ finer: ${f}, push: ${p} }`]];
const CASES = { 'great eddies alone': push(0), 'small eddies 0.25': push(0.25), 'small eddies 0.5': push(0.5), 'as it is, 0.3': [], 'small eddies 0.9': push(0.9), 'small eddies 0.5, finer 4.5': push(0.5, 4.5), 'STONES: no eddies': STONES, 'LUMPS: all torn afresh, great alone': [...LUMPS, ...push(0)], 'LUMPS: all torn afresh, small 0.3': LUMPS };
if (process.env.TREE) {
  const L = require('../NEBULAE/loader.cjs').loader(process.env.TREE), V = L.of('starfieldplus/nebula/volume.ts'), M = L.of(MAKERS), got = [];
  for (const { suns, ...making } of deal().filter((c) => c.kind === 'birth').filter((_, k) => k % 3 === 0)) { const v = V.finish(M.makeNebula({ ...making, lamps: [], side: N })), gas = V.plainly(v, false); got.push([stretched(gas, N, 1), stretched(gas, N, 2), stretched(gas, N, 4)]); }
  const t = L.of(FOLDS).foldsTable(), F = L.of(FOLDS).FOLDS_SIDE, fold = Float32Array.from(t, (q) => 0.05 + q / 255); console.log(JSON.stringify({ got, folds: [1, 2].map((r) => stretched(fold, F, r)) }));
} else {
  const jobs = Object.entries({ ...CASES, 'FOLDS made lumps': [['const crest = (1 - Math.abs(2 * v - 1)) ** 2;', 'const crest = v ** 2;']] }), out = {}; let next = 0, left = jobs.length;
  const go = () => { if (next >= jobs.length) return; const [name, edits] = jobs[next++], to = fs.mkdtempSync(path.join(os.tmpdir(), 'gas-')), file = path.join(to, 'app/lib/backdrops', name.startsWith('FOLDS') ? FOLDS : MAKERS); fs.cpSync(path.join(HERE, 'app', 'lib'), path.join(to, 'app', 'lib'), { recursive: true }); let s = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n'); for (const [a, b] of edits) { if (s.split(a).length !== 2) throw new Error(name + ': ' + a); s = s.replace(a, b); } fs.writeFileSync(file, s);
    let said = ''; const p = spawn(process.execPath, [__filename], { env: { ...process.env, TREE: to } }); p.stdout.on('data', (d) => (said += d)); p.stderr.on('data', (d) => (said += d)); p.on('close', () => { fs.rmSync(to, { recursive: true, force: true }); try { out[name] = JSON.parse(said); } catch { console.log(name, said.slice(0, 600)); } left -= 1; go(); if (left === 0) done(); }); };
  const mean = (v, k) => v.reduce((a, q) => a + q[k], 0) / v.length;
  const done = () => { const base = out['STONES: no eddies'].got; for (const [name] of jobs) { const { got, folds } = out[name]; console.log(`${name.padEnd(38)} ${[0, 1, 2].map((k) => `${mean(got, k).toFixed(3)} (least ${Math.min(...got.map((q) => q[k])).toFixed(3)}, most ${Math.max(...got.map((q) => q[k])).toFixed(3)}, over its stones ${got.filter((q, m) => q[k] > base[m][k]).length} of ${got.length})`).join('  ')}   folds ${folds.map((q) => q.toFixed(3)).join(' ')}`); } };
  for (let n = 0; n < 9; n += 1) go();
}
