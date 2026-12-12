// Scratch: probe-heart with nebulae.ts as it is and with a bent cloud costing all the screen (is the area estimate needed?).
// Run: node Temp/LIVING-SKY/probe-area.cjs
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const NEB = path.join(__dirname, '..', '..', 'app', 'lib', 'backdrops', 'starfieldplus', 'nebulae.ts');
const src = fs.readFileSync(NEB, 'utf8').replace(/\r\n/g, '\n');
const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'probe-area-')), 'nebulae.ts');
const AREA = 'area = Math.min(w * h, Math.max((w * h) / 16, flat * 4));';
if (!src.includes(AREA)) throw new Error('not found');
fs.writeFileSync(file, src.replace(AREA, 'area = w * h;'));
for (const [name, env] of [['as it is', {}], ['all the screen', { NEBULAE_SRC: file }]]) {
  const out = spawnSync(process.execPath, [path.join(__dirname, 'probe-heart.cjs')], { encoding: 'utf8', env: { ...process.env, ...env } });
  console.log(name + ':\n' + (out.stdout || out.stderr).split('\n').filter((l) => /^(ALL|BIG)/.test(l)).join('\n'));
}
