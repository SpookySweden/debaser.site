// THE JUMP INTO NIGHT, on the ground that is live: starlight comes in from 1.16 radii down. Three still pictures of the night side of one world, equally far apart in height: two above that line, one under it.
// How much of the land changes from the first to the second (the coming nearer alone) and from the second to the third (the line).   node Temp/ground-styles/night.cjs [commit to read terrain/ from] [kind] [nth]
const fs = require('node:fs');
const path = require('node:path');
const sharp = require('sharp');
const { load, fly } = require('../terrain-readable/lib.cjs');
const [rev, kind = 'temperate', nth = '0'] = process.argv.slice(2);
const L = load({ rev: rev === 'here' ? undefined : rev, plants: [['tiles.ts', 'const MOST_TILES = 900;', 'const MOST_TILES = 9000;']] });
const OUT = path.resolve('Temp/ground-styles/out/night');
fs.mkdirSync(OUT, { recursive: true });
const [W, H] = [480, 270];
const shots = [1.1612, 1.1604, 1.1596].map((away) => {
  let px = null;
  fly(L, { kind, nth: Number(nth), away, path: 'still', frames: 1, W, H, clouds: false, sunHigh: -0.35 }, (f) => { px = f.px.slice(); });
  return { away, px };
});
const far = (a, b) => (Math.abs((a & 255) - (b & 255)) + Math.abs(((a >>> 8) & 255) - ((b >>> 8) & 255)) + Math.abs(((a >>> 16) & 255) - ((b >>> 16) & 255))) / 3;
const by = (a, b) => { let all = 0, sum = 0, n = 0; for (let i = 0; i < W * H; i += 1) { const x = i % W, y = (i / W) | 0; if (y < H * 0.45) continue; all += 1; let least = 999; for (const j of [i, x > 0 ? i - 1 : i, x < W - 1 ? i + 1 : i, i - W, y < H - 1 ? i + W : i]) least = Math.min(least, far(a[j], b[i])); if (least >= 4) n += 1; sum += far(a[i], b[i]); } return { changed: +((100 * n) / all).toFixed(1), mean: +(sum / all).toFixed(2) }; };
console.log(JSON.stringify({ rev, kind, nth, read: L.FIN.READ?.on, nearer: by(shots[0].px, shots[1].px), overTheLine: by(shots[1].px, shots[2].px) }));
(async () => { for (const s of shots) { const b = Buffer.alloc(W * H * 3); s.px.forEach((c, i) => { b[i * 3] = c & 255; b[i * 3 + 1] = (c >>> 8) & 255; b[i * 3 + 2] = (c >>> 16) & 255; }); await sharp(b, { raw: { width: W, height: H, channels: 3 } }).resize(W * 2, H * 2, { kernel: 'nearest' }).png().toFile(path.join(OUT, `${kind}-${nth}-${s.away}.png`)); } })();
