// Scratch: which of today's nebulae.ts changes moves gaslight-scene's picture (check-omega-gaslight-real's "as before part 6").
// Run: node Temp/LIVING-SKY/probe-before.cjs
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const NEB = path.join(__dirname, '..', '..', 'app', 'lib', 'backdrops', 'starfieldplus', 'nebulae.ts');
const src = fs.readFileSync(NEB, 'utf8').replace(/\r\n/g, '\n');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'probe-before-'));
const swap = (text, pairs) => pairs.reduce((t, [a, b]) => { if (!t.includes(a)) throw new Error('not found: ' + a); return t.replace(a, b); }, text);
const LOBES = ['if (away <= cloud.reach * 2) [xs, ys] = lobeSpans(', 'if (away < 0) [xs, ys] = lobeSpans('];
const AREA = ['area = Math.min(w * h, Math.max((w * h) / 16, flat * 4));', 'area = NaN;'];
const COST = ['const cost = Number.isNaN(p.area) ? span(p.x0, p.x1, w) * span(p.y0, p.y1, h) : p.area / (p.step * p.step);', 'const cost = cells / (p.step * p.step);'];
const INK = ['const deepen = 1 + STAIN.ink * far;', 'const deepen = 1;'];
const VARIANTS = {
  now: [],
  'no lobes': [LOBES],
  'no area': [AREA],
  'old cost': [COST],
  'no ink': [INK],
  'none of them': [LOBES, AREA, COST, INK],
};
const hash = (file, clock) => spawnSync(process.execPath, ['-e', `const S=require(process.argv[1]);const p=S.picture(${clock});console.log(require('node:crypto').createHash('sha1').update(Buffer.from(p.buffer)).digest('hex'))`, path.join(__dirname, 'gaslight-scene.cjs')], { encoding: 'utf8', env: { ...process.env, NEBULAE_SRC: file } });
for (const [name, pairs] of Object.entries(VARIANTS)) {
  const file = path.join(dir, `${name.replace(/ /g, '-')}.ts`);
  fs.writeFileSync(file, swap(src, pairs));
  const a = hash(file, '');
  const b = hash(file, '{clock:30}');
  console.log(name.padEnd(14), (a.stdout || a.stderr).trim().slice(0, 200), (b.stdout || b.stderr).trim().slice(0, 200));
}
for (const [at, clock] of [['5d9ed77d', ''], ['113f9029', '{clock:30}']]) {
  const got = spawnSync('git', ['show', `${at}:app/lib/backdrops/starfieldplus/nebulae.ts`], { cwd: path.join(__dirname, '..', '..'), encoding: 'utf8', maxBuffer: 64 << 20 });
  const file = path.join(dir, `at-${at}.ts`);
  fs.writeFileSync(file, got.stdout);
  const h = hash(file, clock);
  console.log(`at ${at}`.padEnd(14), (h.stdout || h.stderr).trim().slice(0, 200));
}
