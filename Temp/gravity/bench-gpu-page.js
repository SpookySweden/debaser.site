// The in-page half of Temp/gravity/bench-gpu.cjs: times the card path and leaves window.__bench = { done, lines, failed }.
import * as N from '/out/cyclical/nbody.js';
import { gpuGravity, probe } from '/out/cyclical/gpu-gravity.js';

const lines = [];
let failed = false;
let seed = 1998;
const random = () => {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 4294967296;
};
/** A sun and light planets on near-round orbits 3 to 60 out (wider for more bodies, so merges stay rare). */
function disc(count) {
  seed = 1998;
  const w = N.newWorld({ soft: 0.05, limits: { budgetMs: 0 } });
  N.addBody(w, { kind: N.SUN, x: 0, y: 0, z: 0, m: 1, r: 0.3 });
  for (let i = 1; i < count; i += 1) {
    const r = 3 + random() * 57;
    const a = random() * Math.PI * 2;
    const v = Math.sqrt(w.g / r);
    N.addBody(w, { kind: N.PLANET, x: r * Math.cos(a), y: r * Math.sin(a), z: (random() - 0.5) * 0.4, vx: -v * Math.sin(a), vy: v * Math.cos(a), m: 1e-7 + random() * 1e-6, r: 0.01 });
  }
  return w;
}
const frame = () => new Promise((go) => requestAnimationFrame(go));
const median = (xs) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)];
const p95 = (xs) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length * 0.95)];

async function main() {
  if (!probe()) {
    lines.push('no WebGL2 with float colour buffers here: nothing to time');
    failed = true;
    return;
  }
  const gl = document.createElement('canvas').getContext('webgl2');
  const info = gl && gl.getExtension('WEBGL_debug_renderer_info');
  lines.push(`renderer: ${info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)}`);

  // The browser's own frame interval, for the paced runs.
  let last = await frame();
  const gaps = [];
  for (let i = 0; i < 30; i += 1) {
    const now = await frame();
    gaps.push(now - last);
    last = now;
  }
  lines.push(`browser frame interval: median ${median(gaps).toFixed(1)} ms`);

  for (const [count, backToBack, paced] of [
    [512, 120, 120],
    [4096, 60, 120],
    [16384, 20, 60],
  ]) {
    const card = gpuGravity(disc(count));
    if (card.path !== 'card') {
      lines.push(`${count} bodies: not on the card (${card.reason})`);
      failed = true;
      card.dispose();
      continue;
    }
    for (let k = 0; k < 10; k += 1) card.advance(1 / 60, 1); // warm: shaders compiled, first upload done
    card.advance(0, 1); // collect the last read
    // Back to back: each advance collects the previous frame's read, so this is the card's own pace.
    const t0 = performance.now();
    for (let k = 0; k < backToBack; k += 1) card.advance(1 / 60, 1);
    card.advance(0, 1);
    const pace = (performance.now() - t0) / backToBack;
    // Paced at the browser's frames: how long advance takes, and reads not done a frame later.
    const before = card.stats().stalls;
    const took = [];
    for (let k = 0; k < paced; k += 1) {
      await frame();
      const a = performance.now();
      card.advance(1 / 60, 1);
      took.push(performance.now() - a);
    }
    const stalls = card.stats().stalls - before;
    const n = card.world.n;
    lines.push(`${count} bodies (${n} after merges): back to back ${pace.toFixed(2)} ms a frame; paced: advance median ${median(took).toFixed(2)} ms, 95% ${p95(took).toFixed(2)} ms; reads not done one frame later: ${stalls} of ${paced}`);
    card.dispose();
  }
}

new Promise((go) => setTimeout(go, 0))
  .then(main)
  .catch((e) => {
    lines.push(`the page threw: ${e && e.stack ? e.stack : e}`);
    failed = true;
  })
  .finally(() => {
    window.__bench = { done: true, lines, failed };
  });
