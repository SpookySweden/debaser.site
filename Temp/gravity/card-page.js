// The in-page half of Temp/gravity/check-card-forces.cjs: runs cardForces (cyclical/card-forces.ts) against allPairs and
// pairsOrOctree and leaves the result on window.__gravity = { done, lines, fails, rows }. A failure line starts with the
// name the planted bugs look for.
import * as N from '/out/cyclical/nbody.js';
import { pairsOrOctree } from '/out/cyclical/octree.js';
import { cardForces } from '/out/cyclical/card-forces.js';
import { probe } from '/out/cyclical/gpu-gravity.js';

const lines = [];
const fails = [];
const rows = [];
const ok = (cond, name, detail) => {
  (cond ? lines : fails).push(`${name}: ${detail}`);
};

let seed = 1998;
const random = () => {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 4294967296;
};

/** `count` bodies of mass 0.1 to 5 scattered in a cube of side `size` (a tight cube makes the softening matter). */
function cloud(count, size) {
  seed = 1998 + count;
  const w = N.newWorld({ soft: 0.05, cap: count });
  for (let i = 0; i < count; i += 1) N.addBody(w, { kind: i % 7 === 0 ? N.SUN : N.PLANET, x: (random() - 0.5) * size + 40, y: (random() - 0.5) * size - 15, z: (random() - 0.5) * size + 7, m: 0.1 + random() * 4.9, r: 0.1 });
  return w;
}

/** Worst body error as a fraction of that body's pull (floored at 5% of the median pull: a body in a balanced spot has almost none). */
function worst(a, b, n) {
  const mags = new Float64Array(n);
  for (let i = 0; i < n; i += 1) mags[i] = Math.hypot(b.ax[i], b.ay[i], b.az[i]);
  const sorted = Array.from(mags).sort((p, q) => p - q);
  const floor = 0.05 * sorted[n >> 1];
  let e = 0;
  for (let i = 0; i < n; i += 1) e = Math.max(e, Math.hypot(a.ax[i] - b.ax[i], a.ay[i] - b.ay[i], a.az[i] - b.az[i]) / Math.max(mags[i], floor));
  return e;
}
const same = (a, b, n) => {
  for (let i = 0; i < n; i += 1) if (!(Object.is(a.ax[i], b.ax[i]) && Object.is(a.ay[i], b.ay[i]) && Object.is(a.az[i], b.az[i]))) return false;
  return true;
};
const copyOf = (w) => {
  const c = N.newWorld({ soft: w.soft, cap: w.n });
  for (let i = 0; i < w.n; i += 1) N.addBody(c, { kind: w.kind[i], x: w.x[i], y: w.y[i], z: w.z[i], m: w.m[i], r: w.r[i] });
  return c;
};
const canvas = () => new OffscreenCanvas(1, 1);

async function main() {
  const here = probe();
  ok(here, 'the card path runs here (probe)', here ? 'WebGL2 with float colour buffers' : 'probe() false: no WebGL2 here, nothing below is the card');
  if (!here) return;

  // 1. Against allPairs at 64, 512 and 1,000 bodies, one cardForces over all three sizes (the kit grows) and back to 64.
  {
    const cf = cardForces({ least: 0 });
    ok(cf.path === 'card' && cf.reason === '', 'card path', `path ${cf.path}, reason "${cf.reason}"`);
    for (const [n, size] of [[64, 2], [512, 20], [1000, 20], [64, 2]]) {
      const w = cloud(n, size);
      const ref = copyOf(w);
      const x0 = Float64Array.from(w.x.subarray(0, n));
      const m0 = Float64Array.from(w.m.subarray(0, n));
      cf(w);
      N.allPairs(ref);
      const e = worst(w, ref, n);
      rows.push(`accuracy ${n}: worst ${e.toExponential(2)}`);
      ok(e <= 1e-4, `card against allPairs at ${n} bodies`, `worst relative error ${e.toExponential(2)}`);
      let kept = true;
      for (let i = 0; i < n; i += 1) if (w.x[i] !== x0[i] || w.m[i] !== m0[i]) kept = false;
      ok(kept, `inputs untouched at ${n}`, 'positions and masses are as they were');
      // A second call after the bodies move: the numbers are this call's, not the last one's (a stale read fails here).
      for (let i = 0; i < n; i += 1) {
        w.x[i] += (random() - 0.5) * size * 0.3;
        ref.x[i] = w.x[i];
      }
      cf(w);
      N.allPairs(ref);
      const e2 = worst(w, ref, n);
      ok(e2 <= 1e-4, `second call after the bodies moved at ${n} bodies`, `worst relative error ${e2.toExponential(2)}`);
    }
    ok(cf.path === 'card', 'still on the card after all sizes', cf.path);
    cf.dispose();
  }

  // 1b. `least` (400 unless given): a crowd under it goes to the CPU (pairsOrOctree's numbers exactly), one over it to the card.
  {
    const cf = cardForces({ least: 600 });
    const small = cloud(512, 20);
    const refSmall = copyOf(small);
    cf(small);
    pairsOrOctree()(refSmall);
    ok(same(small, refSmall, 512), 'a crowd under least runs on the CPU (exact numbers)', same(small, refSmall, 512) ? 'identical' : 'different');
    const big = cloud(700, 20);
    const refBig = copyOf(big);
    cf(big);
    pairsOrOctree()(refBig);
    ok(!same(big, refBig, 700) && worst(big, refBig, 700) <= 1e-4, 'a crowd over least runs on the card', `worst against the CPU ${worst(big, refBig, 700).toExponential(2)}`);
    cf.dispose();
  }

  // 1c. The default least is 400: 300 bodies on the CPU (exact numbers), 500 on the card.
  {
    const cf = cardForces();
    const small = cloud(300, 20);
    const refSmall = copyOf(small);
    cf(small);
    pairsOrOctree()(refSmall);
    ok(same(small, refSmall, 300), 'by default 300 bodies run on the CPU (exact numbers)', same(small, refSmall, 300) ? 'identical' : 'different');
    const big = cloud(500, 20);
    const refBig = copyOf(big);
    cf(big);
    pairsOrOctree()(refBig);
    ok(!same(big, refBig, 500), 'by default 500 bodies run on the card', 'float32 numbers, not the CPU numbers');
    cf.dispose();
  }

  // 2. A forced probe false gives pairsOrOctree's numbers exactly (512: all pairs; 1,500: past the octree line).
  for (const n of [512, 1500]) {
    const w = cloud(n, 20);
    const ref = copyOf(w);
    const cf = cardForces({ probe: () => false });
    ok(cf.path === 'cpu' && cf.reason.length > 0, `forced probe false: path cpu with a reason (${n})`, `path ${cf.path}, reason "${cf.reason}"`);
    cf(w);
    pairsOrOctree()(ref);
    ok(same(w, ref, n), `forced probe false gives pairsOrOctree's numbers exactly (${n})`, same(w, ref, n) ? 'identical' : 'different');
    cf.dispose();
  }

  // 3. A lost context falls back on the next call.
  {
    const c = canvas();
    const cf = cardForces({ canvas: c, least: 0 });
    const w = cloud(256, 20);
    cf(w);
    ok(cf.path === 'card', 'the card runs before the loss', cf.path);
    const ext = c.getContext('webgl2').getExtension('WEBGL_lose_context');
    ok(!!ext, 'WEBGL_lose_context is there to lose it with', ext ? 'yes' : 'no');
    if (ext) ext.loseContext();
    const w2 = cloud(256, 20);
    const ref = copyOf(w2);
    cf(w2);
    pairsOrOctree()(ref);
    ok(cf.path === 'cpu' && /lost/.test(cf.reason), 'a lost context: path cpu, reason says lost', `path ${cf.path}, reason "${cf.reason}"`);
    ok(same(w2, ref, 256), 'a lost context: the next call gives pairsOrOctree\'s numbers', same(w2, ref, 256) ? 'identical' : 'different');
    const w3 = cloud(300, 20);
    const ref3 = copyOf(w3);
    cf(w3);
    pairsOrOctree()(ref3);
    ok(same(w3, ref3, 300), 'and it stays on the CPU', same(w3, ref3, 300) ? 'identical' : 'different');
    cf.dispose();
  }

  // 4. dispose loses the context.
  {
    const c = canvas();
    const cf = cardForces({ canvas: c, least: 0 });
    cf(cloud(100, 20));
    const gl = c.getContext('webgl2');
    ok(!gl.isContextLost(), 'live before dispose', 'context alive');
    cf.dispose();
    ok(gl.isContextLost(), 'dispose loses the context', gl.isContextLost() ? 'lost' : 'still alive');
    const w = cloud(100, 20);
    const ref = copyOf(w);
    cf(w);
    pairsOrOctree()(ref);
    ok(cf.path === 'cpu' && same(w, ref, 100), 'after dispose it runs on the CPU', `path ${cf.path}`);
  }
}

main()
  .catch((error) => fails.push(`the page threw: ${error && error.stack ? error.stack : error}`))
  .finally(() => {
    window.__gravity = { done: true, lines, fails, rows };
  });
