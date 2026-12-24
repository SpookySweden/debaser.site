/*
 * Two runs of `flight.cjs --still` laid side by side: `node Temp/storm-fast/stills.cjs <old folder> <new folder> [water|gas] [--png <folder>] [--each]`.
 * For every half second: the share of cells that differ at all, by more than 12 of 255, and the difference of the two once blurred over 8 x 8 cells (what an eye a
 * step back sees: a dither moved about is nothing there, a block or a changed tone is). `--png`: the eight moments, old left, new right.
 */
const fs = require('node:fs');
const path = require('node:path');
const argv = process.argv.slice(2);
const [a, b] = argv;
const [W, H] = [480, 270];
const read = (f) => { const d = fs.readFileSync(f); return new Uint32Array(d.buffer, d.byteOffset, d.length / 4); };
const ch = (c, n) => (c >>> (8 * n)) & 255;
const png = argv.includes('--png') ? argv[argv.indexOf('--png') + 1] : null;
for (const which of ['water', 'gas'].filter((o) => !['water', 'gas'].some((q) => argv.includes(q)) || argv.includes(o))) {
  const [A, B] = [a, b].map((d) => read(path.join(d, `${which}.strip`)));
  const S = W * H;
  const sum = [0, 0, 0, 0];
  let worst = [0, 0];
  const frames = A.length / S;
  for (let f = 0; f < frames; f += 1) {
    let [any, far] = [0, 0];
    const blur = new Float64Array(Math.ceil(W / 8) * Math.ceil(H / 8) * 3);
    for (let i = 0; i < S; i += 1) {
      const [p, q] = [A[f * S + i], B[f * S + i]];
      if (p === q) continue;
      any += 1;
      const d = [0, 1, 2].map((n) => ch(q, n) - ch(p, n));
      if (d.some((v) => Math.abs(v) > 12)) far += 1;
      const at = (((i / W) | 0) >> 3) * Math.ceil(W / 8) + ((i % W) >> 3);
      for (let n = 0; n < 3; n += 1) blur[at * 3 + n] += d[n] / 64;
    }
    let [soft, most] = [0, 0];
    for (const v of blur) { soft += Math.abs(v) / blur.length; most = Math.max(most, Math.abs(v)); }
    if (argv.includes('--each')) console.log(`${which} ${(f / 2).toFixed(1)}s any ${((any / S) * 100).toFixed(2)}% far ${((far / S) * 100).toFixed(2)}% soft ${soft.toFixed(2)} most ${most.toFixed(1)}`);
    [any / S, far / S, soft, most].forEach((v, n) => (sum[n] += v / frames));
    if (most > worst[0]) worst = [most, f / 2];
  }
  console.log(`${which}: ${frames} pictures: any ${(sum[0] * 100).toFixed(3)}%, by more than 12 ${(sum[1] * 100).toFixed(3)}%, blurred ${sum[2].toFixed(3)} of 255 (the worst patch ${worst[0].toFixed(1)}, at ${worst[1]} s)`);
}
if (png) {
  const { png: write } = require('../storm-inside/bench.cjs');
  fs.mkdirSync(png, { recursive: true });
  for (const f of fs.readdirSync(a).filter((n) => n.endsWith('.cells') && fs.existsSync(path.join(b, n)))) {
    const [A, B] = [read(path.join(a, f)), read(path.join(b, f))];
    const both = new Uint32Array((W * 2 + 4) * H).fill(0xffffffff);
    for (let y = 0; y < H; y += 1) { both.set(A.subarray(y * W, y * W + W), y * (W * 2 + 4)); both.set(B.subarray(y * W, y * W + W), y * (W * 2 + 4) + W + 4); }
    write(path.join(png, f.replace('.cells', '.png')), both, W * 2 + 4, H, 2);
  }
}
