// The in-page half of Temp/gravity/check-gpu-gravity.cjs: runs the card path against the CPU and leaves the result on
// window.__gravity = { done, lines, fails }. Each failure line starts with the name the planted bugs look for.
import * as N from '/out/cyclical/nbody.js';
import { gpuGravity, probe } from '/out/cyclical/gpu-gravity.js';

const lines = [];
const fails = [];
const ok = (cond, name, detail) => {
  (cond ? lines : fails).push(`${name}: ${detail}`);
  if (cond) return;
};
const say = (line) => lines.push(line);

let seed = 1998;
const random = () => {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 4294967296;
};
const world = () => N.newWorld({ soft: 0.05, limits: { budgetMs: 0 } });

/** A sun and `count - 1` light planets on near-round orbits, 3 to 20 out: a calm scene, so float32 and float64 agree. */
function disc(count) {
  seed = 1998;
  const bodies = [{ kind: N.SUN, x: 0, y: 0, z: 0, m: 1, r: 0.3 }];
  const g = N.newWorld().g;
  for (let i = 1; i < count; i += 1) {
    const r = 3 + random() * 17;
    const a = random() * Math.PI * 2;
    const v = Math.sqrt(g / r);
    bodies.push({ kind: N.PLANET, x: r * Math.cos(a), y: r * Math.sin(a), z: (random() - 0.5) * 0.4, vx: -v * Math.sin(a), vy: v * Math.cos(a), m: 1e-7 + random() * 1e-6, r: 0.01 });
  }
  return bodies;
}
const fill = (w, bodies) => {
  for (const b of bodies) N.addBody(w, b);
  return w;
};
const maxDiff = (a, b, n) => {
  let e = 0;
  for (let i = 0; i < n * 3; i += 1) e = Math.max(e, Math.abs(a[i] - b[i]));
  return e;
};

async function main() {
  // 1. The card is here.
  const here = probe();
  ok(here, 'the card path runs here (probe)', here ? 'WebGL2 with float colour buffers' : 'probe() false: no WebGL2 here, nothing below is the card');
  if (!here) return;
  {
    const gl = document.createElement('canvas').getContext('webgl2');
    const info = gl && gl.getExtension('WEBGL_debug_renderer_info');
    say(`     renderer: ${info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : gl ? gl.getParameter(gl.RENDERER) : 'none'}`);
  }

  // 2 + 3. Card against CPU, 512 bodies, 1,000 frames of one step; the card's view is one frame behind.
  {
    const COUNT = 512;
    const FRAMES = 1000;
    const cpu = N.cpuGravity(fill(world(), disc(COUNT)));
    const card = gpuGravity(fill(world(), disc(COUNT)));
    ok(card.path === 'card', 'the card path runs here (probe)', `path ${card.path}${card.reason ? ` (${card.reason})` : ''}`);
    const hist = [new Float32Array(COUNT * 3)];
    cpu.positions(hist[0]);
    const seen = new Float32Array(COUNT * 3);
    let worstLate = 0;
    let wrongFrames = 0;
    let firstWrong = '';
    let minNow = Infinity;
    for (let k = 1; k <= FRAMES; k += 1) {
      cpu.advance(1 / 60, 1);
      const h = new Float32Array(COUNT * 3);
      cpu.positions(h);
      hist.push(h);
      card.advance(1 / 60, 1);
      card.positions(seen);
      const late = maxDiff(seen, hist[k - 1], COUNT);
      worstLate = Math.max(worstLate, late);
      if (k >= 2) {
        const now = maxDiff(seen, hist[k], COUNT);
        const two = maxDiff(seen, hist[k - 2], COUNT);
        minNow = Math.min(minNow, now, two);
        if (!(late * 4 < now && late * 4 < two)) {
          wrongFrames += 1;
          if (!firstWrong) firstWrong = `frame ${k}: against k-1 ${late.toExponential(2)}, k ${now.toExponential(2)}, k-2 ${two.toExponential(2)}`;
        }
      }
    }
    ok(card.world.n === COUNT, 'card and CPU agree', `${card.world.n} of ${COUNT} bodies after ${FRAMES} frames (no merges in a calm disc)`);
    ok(worstLate < 2e-3, 'card and CPU agree', `worst position difference ${worstLate.toExponential(2)} (scene 20 across; bound 2e-3) over ${FRAMES} steps at ${COUNT} bodies`);
    ok(wrongFrames === 0, 'readback is exactly one frame late', wrongFrames === 0 ? `every frame matches the CPU's previous frame (nearest wrong frame ${minNow.toExponential(2)} away)` : `${wrongFrames} frames off; first ${firstWrong}`);
    const st = card.stats();
    say(`     card: ${st.side}x${st.side} texels, ${st.steps} steps, ${st.uploads} uploads, ${st.stalls} reads waited on`);
    card.dispose();
  }

  // 4. probe() false: the CPU path, number for number.
  {
    const a = N.cpuGravity(fill(world(), disc(200)));
    const b = gpuGravity(fill(world(), disc(200)), { probe: () => false });
    for (let k = 0; k < 60; k += 1) {
      a.advance(1 / 60, 1);
      b.advance(1 / 60, 1);
    }
    const pa = new Float32Array(600);
    const pb = new Float32Array(600);
    a.positions(pa);
    b.positions(pb);
    ok(b.path === 'pairs' && b.reason !== '', 'probe false gives the CPU path', `path ${b.path}, reason "${b.reason}"`);
    ok(maxDiff(pa, pb, 200) === 0, 'probe false gives the CPU path', `positions after 60 frames differ by ${maxDiff(pa, pb, 200)} from the CPU's`);
  }

  // 5. Merges on the card.
  {
    const w = world();
    const keep = N.addBody(w, { kind: N.PLANET, x: -1, y: 0, z: 0, vx: 0.5, m: 1, r: 0.2 });
    const eat = N.addBody(w, { kind: N.PLANET, x: 1, y: 0.05, z: 0, vx: -0.5, m: 0.5, r: 0.2 });
    const p0 = 1 * 0.5 + 0.5 * -0.5;
    const card = gpuGravity(w);
    let frames = 0;
    while (card.world.n > 1 && frames < 600) {
      card.advance(1 / 60, 1);
      frames += 1;
    }
    const ev = card.takeEvents();
    const m = card.world.m[0];
    const px = card.world.vx[0] * m;
    ok(card.world.n === 1 && Math.abs(m - 1.5) < 1e-6 && Math.abs(px - p0) < 1e-4, 'a merge on the card keeps mass and momentum', `n ${card.world.n}, mass ${m}, momentum ${px.toExponential(4)} (was ${p0}) after ${frames} frames`);
    ok(ev.length === 1 && ev[0].id === keep && ev[0].eaten === eat && Math.abs(ev[0].eatenMass - 0.5) < 1e-6, 'a merge on the card keeps mass and momentum', `events ${JSON.stringify(ev.map((e) => [e.id, e.eaten, e.eatenMass]))}`);
    card.dispose();
  }
  {
    const w = world();
    N.addBody(w, { x: 0, y: 0, z: 0, m: 1, r: 0.2 });
    N.addBody(w, { x: 0.1, y: 0, z: 0, vy: 1, m: 0.1, r: 0.2 });
    N.addBody(w, { x: -0.1, y: 0, z: 0, vy: -0.25, m: 0.2, r: 0.2 });
    const card = gpuGravity(w);
    card.advance(1 / 60, 1);
    card.advance(1 / 60, 1);
    const ev = card.takeEvents();
    const m = card.world.m[0];
    const py = card.world.vy[0] * m;
    ok(card.world.n === 1 && ev.length === 2 && Math.abs(m - 1.3) < 1e-6 && Math.abs(py - (0.1 - 0.05)) < 1e-4, 'a merge on the card keeps mass and momentum', `three at once: n ${card.world.n}, ${ev.length} events, mass ${m}, momentum ${py.toExponential(4)} (was 5e-2)`);
    card.dispose();
  }
  {
    const w = world();
    const sun = N.addBody(w, { kind: N.SUN, x: 0, y: 0, z: 0, m: 1, r: 0.3 });
    N.addBody(w, { kind: N.HOLE, x: 0.4, y: 0, z: 0, m: 0.5, r: 0.05 });
    const card = gpuGravity(w);
    card.advance(1 / 60, 1);
    card.advance(1 / 60, 1);
    const ev = card.takeEvents();
    ok(card.world.n === 1 && card.world.id[0] === sun && card.world.kind[0] === N.HOLE && ev.length === 1 && ev[0].eatenKind === N.HOLE, 'a hole on the card', `n ${card.world.n}, survivor id ${card.world.id[0]} (sun ${sun}), kind ${card.world.kind[0]} (hole ${N.HOLE}), eaten kind ${ev[0] && ev[0].eatenKind}`);
    card.dispose();
  }

  // 6. Rewind on the card: a merge undone, the replay bit for bit.
  {
    const bodies = disc(256);
    bodies.push({ kind: N.PLANET, x: 50, y: 0, z: 0, vx: 0.6, m: 1e-3, r: 0.1 });
    bodies.push({ kind: N.PLANET, x: 51.5, y: 0, z: 0, vx: -0.6, m: 1e-3, r: 0.1 });
    const card = gpuGravity(fill(world(), bodies));
    for (let k = 0; k < 20; k += 1) card.advance(1 / 60, 1);
    const shot = card.snapshot(1);
    const n0 = shot.n;
    const FRAMES = 120;
    const first = [];
    for (let k = 0; k < FRAMES; k += 1) {
      card.advance(1 / 60, 1);
      const p = new Float32Array(card.world.n * 3);
      card.positions(p);
      first.push(p);
    }
    const n1 = card.world.n;
    card.restore(shot);
    const back = card.world.n;
    let differ = 0;
    for (let k = 0; k < FRAMES; k += 1) {
      card.advance(1 / 60, 1);
      const p = new Float32Array(card.world.n * 3);
      card.positions(p);
      if (p.length !== first[k].length || maxDiff(p, first[k], p.length / 3) !== 0) differ += 1;
    }
    ok(n1 === n0 - 1 && back === n0, 'rewind on the card', `bodies ${n0} at the snapshot, ${n1} after the merge, ${back} restored`);
    ok(differ === 0, 'rewind on the card', differ === 0 ? `the replay repeats the first ${FRAMES} frames bit for bit` : `${differ} of ${FRAMES} replayed frames differ`);
    card.dispose();
  }

  // 7. Edits land before the next step.
  {
    const card = gpuGravity(fill(world(), disc(64)));
    for (let k = 0; k < 10; k += 1) card.advance(1 / 60, 1);
    const id = card.add({ kind: N.PLANET, x: 0, y: 30, z: 0, vx: 1, m: 1e-6, r: 0.01 });
    card.advance(1 / 60, 1);
    card.advance(1 / 60, 1);
    const i = N.indexOf(card.world, id);
    const moved = i >= 0 ? card.world.x[i] : NaN;
    card.set(id, { vx: 0, vy: 0, vz: 0, x: 5, y: 30, z: 0 });
    card.advance(1 / 60, 1);
    const j = N.indexOf(card.world, id);
    const placed = j >= 0 ? [card.world.x[j], card.world.vx[j]] : [NaN, NaN];
    const removed = card.remove(id);
    card.advance(1 / 60, 1);
    card.advance(1 / 60, 1);
    ok(i === 64 && moved > 0.01 && moved < 0.05, 'edits on the card', `added body ${id} at index ${i}, moved to x ${moved.toFixed(4)} in two frames (one shown)`);
    ok(Math.abs(placed[0] - 5) < 1e-3 && Math.abs(placed[1]) < 1e-3, 'edits on the card', `set: x ${placed[0].toFixed(4)}, vx ${placed[1].toExponential(2)} a frame later`);
    ok(removed && card.world.n === 64 && N.indexOf(card.world, id) < 0, 'edits on the card', `removed: ${card.world.n} bodies left`);
    card.dispose();
  }

  // 8. The card lost in the middle of a frame (before its event can come): the very next advance runs on the CPU, from
  //    the last frame read back with the clock put back to it, so it lands where the CPU alone would; dispose lets go.
  {
    const FRAMES = 40;
    const canvas = new OffscreenCanvas(1, 1);
    const card = gpuGravity(fill(world(), disc(64)), { canvas });
    const cpu = N.cpuGravity(fill(world(), disc(64)));
    for (let k = 0; k < FRAMES; k += 1) {
      card.advance(1 / 60, 1);
      cpu.advance(1 / 60, 1);
    }
    canvas.getContext('webgl2').getExtension('WEBGL_lose_context').loseContext();
    card.advance(1 / 60, 1);
    const path = card.path;
    const a = new Float32Array(64 * 3);
    const b = new Float32Array(64 * 3);
    card.positions(a);
    cpu.positions(b);
    const off = maxDiff(a, b, 64);
    const clock = card.world.time - cpu.world.time;
    ok(path === 'pairs', 'a lost card falls back at once', `path '${path}' on the advance right after the loss`);
    ok(Math.abs(clock) < 1e-9 && off < 2e-3, 'a lost card falls back at once', `clock ${clock.toExponential(2)} s off the CPU's (${FRAMES} frames each), bodies within ${off.toExponential(2)}`);
    card.dispose();

    const canvas2 = new OffscreenCanvas(1, 1);
    const card2 = gpuGravity(fill(world(), disc(16)), { canvas: canvas2 });
    card2.advance(1 / 60, 1);
    card2.dispose();
    const gone = canvas2.getContext('webgl2').isContextLost();
    card2.add({ kind: N.PLANET, x: 1, y: 0, z: 0, m: 1e-6, r: 0.01 });
    const after = card2.advance(1 / 60, 1);
    ok(gone && card2.path === 'pairs' && after.substeps === 1, 'dispose lets go of the card', `context lost at once: ${gone}; afterwards on '${card2.path}', ${after.substeps} step`);
  }
}

new Promise((go) => setTimeout(go, 0))
  .then(main)
  .catch((e) => fails.push(`the page threw: ${e && e.stack ? e.stack : e}`))
  .finally(() => {
    window.__gravity = { done: true, lines, fails };
  });
