// Scratch: check-starfieldplus-nebulae's "thinner from within" ball, with nebulae.ts as it is and with WITHIN off (as thick inside).
// Run: node Temp/LIVING-SKY/probe-within.cjs
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
if (process.argv[2] === 'child') {
  const kit = require('../omega-crowd/portrait-kit.cjs');
  const { E, L } = kit;
  const N = kit.of('starfieldplus', 'nebulae.ts');
  const C = kit.of('cyclical', 'clouds.ts');
  kit.of('starfieldplus', 'bloom.ts').BLOOM.on = false;
  const [W, H] = [640, 360];
  const BLACK = E.pixel(8, 8, 10);
  const cam = () => ({ x: 0, y: 0, z: 0, rx: 1, ry: 0, rz: 0, ux: 0, uy: 1, uz: 0, fx: 0, fy: 0, fz: 1, focal: 352 });
  const look = { thick: 0.6, palette: kit.palette, colours: 'dyes', ground: BLACK, clock: 0, radius: 4000, endCells: 60 };
  const SEEDS = Array.from({ length: 24 }, (_, n) => 1000 + n * 37);
  const LIT = SEEDS.flatMap((s) => C.makeClouds('spiral', s, L.RADIUS.spiral)).filter((c) => c.kind === 'lit');
  const mean = (pixels) => pixels.reduce((s, c) => s + Math.max(c & 255, (c >>> 8) & 255, (c >>> 16) & 255), 0) / pixels.length;
  for (const strength of [LIT[0].strength, 1]) {
    const out = [];
    for (const z of [60, 610, 1200]) {
      const ball = { ...LIT[0], x: 0, y: 0, z, strength, r: 600, reach: 600, lobes: Float32Array.from([0, 0, 0, 600]), hot: { x: 0, y: 0, z: 0 }, stars: new Float32Array(0) };
      const px = new Uint32Array(W * H);
      N.drawClouds(px, W, H, cam(), [ball], look);
      out.push(`z ${z}: ${mean(px).toFixed(1)}`);
    }
    console.log(`strength ${strength.toFixed(2)}`, out.join(', '));
  }
  process.exit(0);
}
const NEB = path.join(__dirname, '..', '..', 'app', 'lib', 'backdrops', 'starfieldplus', 'nebulae.ts');
const src = fs.readFileSync(NEB, 'utf8').replace(/\r\n/g, '\n');
const off = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'probe-within-')), 'nebulae.ts');
fs.writeFileSync(off, src.replace('const thin = 1 - (1 - WITHIN) * inside;', 'const thin = 1;'));
for (const [name, env] of [['as it is', {}], ['as thick inside', { NEBULAE_SRC: off }]]) {
  const out = spawnSync(process.execPath, [__filename, 'child'], { encoding: 'utf8', env: { ...process.env, ...env } });
  console.log(`${name}:`, (out.stdout || out.stderr).trim().split('\n').join(' | ').slice(0, 400));
}
