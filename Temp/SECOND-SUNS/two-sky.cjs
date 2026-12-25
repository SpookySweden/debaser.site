/*
 * TWO SUNS IN THE SKY OF THE LIVE GROUND (READ off), five hours: a white-gold sun to the left goes down, a redder and dimmer one to the right follows it 14 degrees behind.
 *   node Temp/SECOND-SUNS/two-sky.cjs row <out.png> <this | commit | try:commit>    five pictures abreast, and what the sky is in each. `try`: that commit's, with the live ground given both suns
 *   node Temp/SECOND-SUNS/two-sky.cjs join <out.png> <row.png> <row.png> ...  one above the other
 * `soft:1`: this, with so much of each step of a sun's glow dithered. WIDE=600 TALL=323 ONLY=1,2 (which of the hours)
 * KIND=temperate DEPTH=0.7 LIT2=0.5 CLOUDS=1 ONLY1=1 (the first sun alone) AWAY=1.06 USER_UP=0 (from higher, for the clouds' shadows) REDFIRST=1 (the red one goes down first)
 */
'use strict';
const sharp = require('sharp');
const [mode, out, ...rest] = process.argv.slice(2), [W, H, GAP] = [Number(process.env.WIDE ?? 256), Number(process.env.TALL ?? 150), 6], rad = Math.PI / 180;
const HOURS = [['AFTERNOON', 30, 44], ['THE FIRST IS LOW', 4, 18], ['THE FIRST IS DOWN', -7, 7], ['THE SECOND SETS', -13, 1], ['BOTH ARE DOWN', -20, -6]].filter((_h, n) => process.env.ONLY === undefined || process.env.ONLY.split(',').includes(String(n))), AZ = [-26, 30];
const row = async (which) => {
  const { load, fly } = require('../terrain-readable/lib.cjs');
  const L = load(which === 'this' ? {} : which.startsWith('soft:') ? { plants: [['sunair.ts', /const SOFT = [\d.]+;/.exec(require('node:fs').readFileSync('app/lib/backdrops/starfieldplus/terrain/sunair.ts', 'utf8'))[0], `const SOFT = ${which.slice(5)};`]] } : which.startsWith('try:') ? { rev: which.slice(4), plants: [['globe.ts', 'const second = read && v.second !== undefined', 'const second = v.second !== undefined']] } : { rev: which });
  L.FIN.READ.on = process.env.NEW_GROUND === '1'; // (The page's own ground, unless asked for the new one.)
  L.T.SKYCOVER.depth = Number(process.env.DEPTH ?? 0.7);
  const INKS = [L.E.pixel(255, 244, 214), L.E.pixel(255, 142, 84)], [INK1, INK2] = process.env.REDFIRST === '1' ? [INKS[1], INKS[0]] : INKS, heats = process.env.REDFIRST === '1' ? [0.1, 0.5] : [0.5, 0.1], tiles = [];
  for (const [n, [name, up1, up2]] of HOURS.entries()) {
    const way = (at, up, az) => at.g.map((v, i) => v * Math.sin(up * rad) + (at.t[i] * Math.cos(az * rad) + at.right[i] * Math.sin(az * rad)) * Math.cos(up * rad));
    let px = null;
    const suns = (_n, at) => { const b = way(at, up2, AZ[1]), first = way(at, up1, AZ[0]); return process.env.ONLY1 === '1' ? { first } : { first, second: { x: b[0], y: b[1], z: b[2], lit1: 1, lit2: Number(process.env.LIT2 ?? 0.5), ink: INK2, heats } }; };
    fly(L, { kind: process.env.KIND ?? 'temperate', path: 'still', away: Number(process.env.AWAY ?? 1.004), frames: 12, W, H, clouds: process.env.CLOUDS === '1', user: Number(process.env.USER_UP ?? 0.3), sunInk: INK1, suns }, (at) => { px = at.px.slice(); });
    const raw = Buffer.alloc(W * H * 3), sum = [[0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0]], many = [0, 0, 0, 0];
    for (let i = 0; i < W * H; i += 1) {
      const [x, y] = [i % W, (i / W) | 0], part = y < H * 0.2 ? 0 : y >= H * 0.9 ? 3 : y > H * 0.35 && y < H * 0.5 ? (x < W / 2 ? 1 : 2) : -1;
      for (let k = 0; k < 3; k += 1) { const c = (px[i] >>> (8 * k)) & 255; raw[i * 3 + k] = c; if (part >= 0) sum[part][k] += c; }
      if (part >= 0) many[part] += 1;
    }
    console.log(`${which.slice(0, 9).padEnd(9)} ${name.padEnd(18)} high, left, right, ground: ${sum.map((s, p) => s.map((v) => (v / many[p]).toFixed(0)).join('/')).join('   ')}`);
    tiles.push({ input: await sharp(raw, { raw: { width: W, height: H, channels: 3 } }).png().toBuffer(), left: n * (W + GAP), top: 0 });
  }
  await sharp({ create: { width: HOURS.length * (W + GAP) - GAP, height: H, channels: 3, background: '#0a0a0c' } }).composite(tiles).png().toFile(out);
};
(async () => {
  if (mode === 'row') return row(rest[0]);
  const all = await Promise.all(rest.map((f) => sharp(f).metadata()));
  let top = 0;
  const tiles = rest.map((input, n) => { const at = { input, left: 0, top }; top += all[n].height + GAP; return at; });
  await sharp({ create: { width: all[0].width, height: top - GAP, channels: 3, background: '#0a0a0c' } }).composite(tiles).png().toFile(out);
})();
