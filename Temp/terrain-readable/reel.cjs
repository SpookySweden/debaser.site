// Luke's films: one world, the same way and the same moment, today's ground and the mended one side by side at the size he sees (a square of the
// sky 4 pixels wide, 1920 x 1080: each half is the middle of the screen). Three parts: down from orbit, a slow drag low over the land, standing
// still while the clouds pass.  node Temp/terrain-readable/reel.cjs out.mp4 --kind ice --nth 1 [--one before|after] [--crf 27]
const { spawn } = require('node:child_process');
const { load, fly, BEFORE } = require('./lib.cjs');
const args = process.argv.slice(2);
const opt = (n, d) => { const i = args.indexOf('--' + n); return i < 0 ? d : args[i + 1]; };
const one = opt('one');
const [W, H, S] = [480, 270, 4];
const kind = opt('kind', 'ice');
const nth = Number(opt('nth', 0));
const low = Number(opt('low', 1.012));
const PARTS = [
  { path: 'down', away: low, frames: 420, every: 2 },
  { path: 'drag', away: low, frames: 300, every: 2, skip: 40, pace: 1.6 },
  { path: 'drag', away: 1.06, frames: 240, every: 2, skip: 40, pace: 1.6 },
  { path: 'still', away: 1.12, frames: 240, every: 2 },
];
(async () => {
  const words = one ? [] : [['BEFORE', 24], ['AFTER', 984]].map(([t, x]) => `drawbox=x=${x - 12}:y=20:w=${t.length * 30 + 24}:h=62:color=black@0.8:t=fill,drawtext=text=${t}:x=${x}:y=30:fontsize=46:fontcolor=white`);
  const ff = spawn('ffmpeg', ['-y', '-v', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', `${W}x${H}`, '-r', '30', '-i', '-', '-vf', [`scale=${W * S}:${H * S}:flags=neighbor`, ...words].join(','), '-c:v', 'libx264', '-preset', 'medium', '-crf', opt('crf', '27'), '-pix_fmt', 'yuv420p', '-movflags', '+faststart', args[0]], { stdio: ['pipe', 'inherit', 'inherit'] });
  const [a, b] = one ? [load({ rev: one === 'before' ? BEFORE : undefined }), null] : [load({ rev: BEFORE }), load()];
  for (const part of PARTS) {
    const conf = { kind, nth, W, H, ...part };
    const left = [];
    fly(a, conf, (f) => left.push(f.px.slice()));
    const right = [];
    if (b !== null) fly(b, conf, (f) => right.push(f.px.slice()));
    for (let n = 0; n < left.length; n += 1) {
      const out = Buffer.alloc(W * H * 3);
      for (let y = 0; y < H; y += 1) for (let x = 0; x < W; x += 1) {
        const p = b === null ? left[n][y * W + x] : x < W / 2 ? left[n][y * W + x + W / 4] : right[n][y * W + x - W / 4];
        const o = (y * W + x) * 3;
        const line = b !== null && x === W / 2;
        out[o] = line ? 255 : p & 255; out[o + 1] = line ? 255 : (p >>> 8) & 255; out[o + 2] = line ? 255 : (p >>> 16) & 255;
      }
      if (!ff.stdin.write(out)) await new Promise((r) => ff.stdin.once('drain', r));
    }
  }
  ff.stdin.end();
  await new Promise((r) => ff.on('close', r));
})();
