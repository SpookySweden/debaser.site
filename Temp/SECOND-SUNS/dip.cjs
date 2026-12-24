/* SECOND SUNS 7: how light the sky is, a degree at a time from 30 up to 6, toward the sun: it is only to grow darker. For some values of how soon a deep air's evening begins (`SOONER`, sunair.ts): node Temp/SECOND-SUNS/dip.cjs 0.2,0.6,1.2 */
'use strict';
const { spawn } = require('node:child_process');
const { load, fly } = require('../terrain-readable/lib.cjs');
const at = process.argv.indexOf('--one');
if (at < 0) { for (const v of (process.argv[2] ?? 'was,0.2').split(',')) spawn(process.execPath, [__filename, '--one', v], { stdio: 'inherit' }); }
else {
  const v = process.argv[at + 1];
  const L = v === 'was' ? load({ rev: 'e6fb2f76' }) : load({ plants: v === 'main' ? [] : [['sunair.ts', /const SOONER = [\d.]+;/.exec(require('node:fs').readFileSync(require('node:path').join(require('../terrain-readable/lib.cjs').TERRAIN, 'sunair.ts'), 'utf8'))[0], `const SOONER = ${v};`]] });
  L.Air.EVENING.on = v !== 'main';
  L.FIN.READ.on = false;
  const [W, H, STAY, rad] = [160, 90, 4, Math.PI / 180];
  const HIGH = Array.from({ length: 16 }, (_, n) => 30 - n * 2);
  for (const [kind, depth] of [['temperate', 0.9], ['ocean', 0.6], ['ice', 0.35]]) {
    L.T.SKYCOVER.depth = depth;
    const out = [];
    fly(L, { kind, path: 'still', away: 1.006, frames: STAY * HIGH.length, W, H, user: 0.3, clouds: false, suns: (n, { g, t }) => { const h = HIGH[Math.max(0, Math.floor(n / STAY))] * rad; return { first: g.map((x, i) => x * Math.sin(h) + t[i] * Math.cos(h)) }; } }, (f) => { if (f.n % STAY !== STAY - 1) return; let s = 0; for (let i = 0; i < W * 40; i += 1) { const c = f.px[i]; s += 0.3 * (c & 255) + 0.59 * ((c >>> 8) & 255) + 0.11 * ((c >>> 16) & 255); } out.push(s / (W * 40)); });
    console.log(`${v.padStart(4)} depth ${depth}: ${HIGH.map((h, i) => `${h}:${out[i].toFixed(0)}`).join(' ')}`);
  }
}
