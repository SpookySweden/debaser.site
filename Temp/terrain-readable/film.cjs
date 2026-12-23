// Films and stills of the ground (see lib.cjs).
//   node Temp/terrain-readable/film.cjs still out.png  --kind ice --away 1.012 [--rev 416c272] [--path orbit]
//   node Temp/terrain-readable/film.cjs film  out.mp4  --kind ice --path drag --frames 600 [--rev ...] [--pair] [--every 2]
// --pair: before (the commit this lane began from) on the left, after on the right.
const { spawn } = require('node:child_process');
const sharp = require('sharp');
const { load, fly, BEFORE } = require('./lib.cjs');
const args = process.argv.slice(2);
const opt = (n, d) => { const i = args.indexOf('--' + n); return i < 0 ? d : args[i + 1]; };
const num = (n, d) => Number(opt(n, d));
const conf = { kind: opt('kind', 'ice'), nth: num('nth', 0), path: opt('path', 'drag'), frames: num('frames', 1), away: num('away', 1.012), W: num('W', 480), H: num('H', 270), skip: num('skip', 0), sunHigh: num('sun', 0.62), pace: num('pace', 1), every: num('every', 1), clouds: !args.includes('--no-clouds'), white: !args.includes('--no-white'), speed: num('speed', 1), step: num('step', 0) };
const rgb = (px, W, H, S) => {
  const out = Buffer.alloc(W * S * H * S * 3);
  for (let y = 0; y < H; y += 1) {
    const from = y * S * W * S * 3;
    for (let x = 0; x < W; x += 1) {
      const p = px[y * W + x];
      for (let k = 0; k < S; k += 1) { const o = from + (x * S + k) * 3; out[o] = p & 255; out[o + 1] = (p >>> 8) & 255; out[o + 2] = (p >>> 16) & 255; }
    }
    for (let k = 1; k < S; k += 1) out.copy(out, from + k * W * S * 3, from, from + W * S * 3);
  }
  return out;
};
module.exports = { rgb };
if (require.main === module) (async () => {
  const [what, out] = args;
  const S = num('scale', what === 'still' ? 2 : 4);
  if (what === 'still') {
    const L = load({ rev: opt('rev', undefined) });
    let last = null;
    fly(L, conf, (f) => { last = f.px.slice(); });
    await sharp(rgb(last, conf.W, conf.H, S), { raw: { width: conf.W * S, height: conf.H * S, channels: 3 } }).png().toFile(out);
    return;
  }
  const ff = spawn('ffmpeg', ['-y', '-v', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', `${conf.W * S}x${conf.H * S}`, '-r', String(60 / conf.every), '-i', '-', '-c:v', 'libx264', '-preset', 'slow', '-crf', opt('crf', '23'), '-pix_fmt', 'yuv420p', '-movflags', '+faststart', out], { stdio: ['pipe', 'inherit', 'inherit'] });
  const all = [];
  fly(load({ rev: opt('rev', undefined) }), conf, (f) => all.push(f.px.slice()));
  for (const px of all) if (!ff.stdin.write(rgb(px, conf.W, conf.H, S))) await new Promise((r) => ff.stdin.once('drain', r));
  ff.stdin.end();
  await new Promise((r) => ff.on('close', r));
})();
