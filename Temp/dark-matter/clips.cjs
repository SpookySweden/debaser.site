// node clips.cjs <drag|opening> <out.gif>: the two clips, cell by cell (one colour table, only what changed in each frame).
const fs = require('node:fs');
const { sky, D, S, N } = require('./kit.cjs');
const { GIFEncoder } = require('gifenc');
const [which, out] = process.argv.slice(2);
D.DARK.look = 'unseen';

/** Frames of cells (w by h, 0xAABBGGRR) to a gif `k` times the size. */
function gif(frames, w, h, k, delays) {
  // Every colour, the most used 255 kept, the rest to their nearest.
  const uses = new Map();
  for (const f of frames) for (const p of f) uses.set(p & 0xffffff, (uses.get(p & 0xffffff) ?? 0) + 1);
  const kept = [...uses.entries()].sort((a, b) => b[1] - a[1]).slice(0, 255).map((e) => e[0]);
  const table = kept.map((c) => [c & 255, (c >>> 8) & 255, (c >>> 16) & 255]);
  while (table.length < 255) table.push([0, 0, 0]);
  table.push([255, 0, 255]);
  const CLEAR = 255;
  const index = new Map();
  for (const c of uses.keys()) {
    let best = 0;
    let bd = Infinity;
    for (let i = 0; i < kept.length; i += 1) {
      const d = (table[i][0] - (c & 255)) ** 2 + (table[i][1] - ((c >>> 8) & 255)) ** 2 + (table[i][2] - ((c >>> 16) & 255)) ** 2;
      if (d < bd) {
        bd = d;
        best = i;
      }
    }
    index.set(c, best);
  }
  const g = GIFEncoder();
  let last = null;
  for (let n = 0; n < frames.length; n += 1) {
    const small = new Uint8Array(w * h);
    for (let i = 0; i < small.length; i += 1) small[i] = index.get(frames[n][i] & 0xffffff);
    const big = new Uint8Array(w * k * h * k);
    for (let y = 0; y < h * k; y += 1) {
      for (let x = 0; x < w * k; x += 1) {
        const i = Math.floor(y / k) * w + Math.floor(x / k);
        big[y * w * k + x] = last !== null && last[i] === small[i] ? CLEAR : small[i];
      }
    }
    last = small;
    g.writeFrame(big, w * k, h * k, { palette: n === 0 ? table : undefined, delay: delays[n], transparent: n > 0, transparentIndex: CLEAR, dispose: 1, repeat: 0 });
  }
  g.finish();
  fs.writeFileSync(out, g.bytes());
  console.log(out, frames.length, 'frames', (delays.reduce((a, b) => a + b, 0) / 1000).toFixed(1), 's', (g.bytes().length / 1e6).toFixed(2), 'MB', uses.size, 'colours');
}

if (which === 'drag') {
  const [w, h] = [320, 180];
  const s = sky({ f: 0.4 });
  s.draw();
  const v = D.vaultsOf(s.state.cycle)[1];
  const at = D.vaultAt(v, s.state.cycle, s.state.rails);
  const Z = 9;
  const frames = [];
  for (let n = 0; n < 270; n += 1) {
    const dx = 125 - n;
    s.look({ x: at.x - dx / (720 * Z), y: at.y, z: Z });
    s.move(50);
    s.draw();
    const f = new Uint32Array(w * h);
    for (let y = 0; y < h; y += 1) f.set(s.pixels.subarray((y + 90) * 640 + 160, (y + 90) * 640 + 160 + w), y * w);
    frames.push(f);
  }
  gif(frames, w, h, 3, frames.map(() => 50));
} else {
  // The whole screen, its squares two pixels: the ending and the opening, sped up.
  const [w, h] = [480, 270];
  const times = [];
  const span = (a, b, n, next) => {
    for (let i = 0; i < n; i += 1) times.push([a + ((b - a) * i) / n, next]);
  };
  span(0.981, 0.9972, 55, N - 1);
  span(0.9972, 0.9986, 10, N - 1);
  span(0.999, 0.9999, 12, N - 1);
  span(0.00002, 0.0008, 30, N);
  span(0.0008, 0.0068, 64, N);
  span(0.0068, 0.0167, 24, N);
  span(0.0167, 0.043, 64, N);
  span(0.043, 0.062, 34, N);
  const frames = [];
  const skies = {};
  for (const n of [N - 1, N]) skies[n] = sky({ f: n === N ? 0.0001 : 0.981, n, w, h });
  for (const [f, n] of times) {
    const s = skies[n];
    s.at(f, n);
    S.CYCLICAL_CLOCK.now = () => require('./kit.cjs').timeOf(f, n);
    s.draw();
    frames.push(Uint32Array.from(s.pixels));
  }
  gif(frames, w, h, 2, frames.map(() => 60));
}
