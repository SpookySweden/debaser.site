// HOW MUCH OF THE GROUND FLICKERS. Two pictures running, a sixtieth of a second apart: every ground cell of the second is followed back to where
// that same bit of ground stood in the first (its place on the world, its height, the first picture's camera). `change`: the share whose colour
// there was another one. `jump`: the same with each change weighed by how big it is (the mean difference in lightness and colour, 0 to 255,
// over all ground cells). Only ground that stood square on a cell in both pictures is asked, so a pattern painted on the ground scores near
// nought (`paint`: the meter's own zero).
//   node Temp/terrain-readable/flicker.cjs --layers      the whole table, today's code layer by layer (--rev 416c272), into flicker.json
//   node Temp/terrain-readable/flicker.cjs --one '{"kind":"ice","path":"drag"}' [--rev X] [--plant name]
const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');
const { load, fly, BEFORE } = require('./lib.cjs');

const far = (a, b) => (Math.abs((a & 255) - (b & 255)) + Math.abs(((a >>> 8) & 255) - ((b >>> 8) & 255)) + Math.abs(((a >>> 16) & 255) - ((b >>> 16) & 255))) / 3;

/** What a frame needs keeping for the next one to be laid against it. */
function keep(f) {
  const { sHit, sQx, sQy, sQz, sH, sBiome, CE, M, PROBE_AT: at } = f.probe;
  const n = f.W * f.H;
  const P = new Float32Array(n * 3).fill(NaN);
  for (let y = 0; y < f.H; y += 1) {
    for (let x = 0; x < f.W; x += 1) {
      const gi = (x / at.SN) | 0;
      const gj = (y / at.SN) | 0;
      const s = gj * at.GW + gi;
      const c = [s, s + 1, s + at.GW, s + at.GW + 1];
      if (c.some((k) => sBiome[k] === 255 || sHit[k] !== 1)) continue;
      const u = x / at.SN - gi;
      const v = y / at.SN - gj;
      const w = [(1 - u) * (1 - v), u * (1 - v), (1 - u) * v, u * v];
      const mix = (a) => a[c[0]] * w[0] + a[c[1]] * w[1] + a[c[2]] * w[2] + a[c[3]] * w[3];
      const q = [mix(sQx), mix(sQy), mix(sQz)];
      const k = (1 + mix(sH) * at.lift) / Math.hypot(...q);
      for (let i = 0; i < 3; i += 1) P[(y * f.W + x) * 3 + i] = q[i] * k;
    }
  }
  return { px: f.px.slice(), P, C: Float64Array.from(CE), M: Float64Array.from(M), at: { ...at }, W: f.W, H: f.H };
}
/** Point p of the ground on frame a's screen (cells; its depth third), or null behind the camera. */
function seenIn({ C, at }, x, y, z, out) {
  const dx = x - C[0], dy = y - C[1], dz = z - C[2];
  const d = dx * C[9] + dy * C[10] + dz * C[11];
  out[0] = ((dx * C[3] + dy * C[4] + dz * C[5]) / d / at.k) * at.r + at.cx - 0.5;
  out[1] = ((dx * C[6] + dy * C[7] + dz * C[8]) / d / at.k) * at.r + at.cy - 0.5;
  out[2] = d;
  return d > 0;
}
const NOW = [0, 0, 0];
const THEN = [0, 0, 0];
/**
 * Where the ground under cell i of frame `now` stood in frame `was`: its cell, or -1. By how far it MOVED between the two cameras, not by
 * where it ought to stand: the ground's rays (raycast.ts) set tall ground down a cell or few to the side, the same in both.
 */
function whereIn(was, now, i) {
  const x = now.P[i * 3], y = now.P[i * 3 + 1], z = now.P[i * 3 + 2];
  if (!seenIn(now, x, y, z, NOW) || !seenIn(was, x, y, z, THEN)) return -1;
  const fx = (i % now.W) + THEN[0] - NOW[0];
  const fy = ((i / now.W) | 0) + THEN[1] - NOW[1];
  const cx = Math.round(fx);
  const cy = Math.round(fy);
  // (Only ground that stood square on a cell then as now: between two cells either colour would be right, and that is no flicker.)
  if (Math.abs(fx - cx) > 0.15 || Math.abs(fy - cy) > 0.15) return -1;
  if (cx < 0 || cy < 0 || cx >= was.W || cy >= was.H) return -1;
  const j = cy * was.W + cx;
  // (Another hill stood in front: not the same ground.)
  const e = Math.hypot(was.P[j * 3] - x, was.P[j * 3 + 1] - y, was.P[j * 3 + 2] - z);
  return e < ((THEN[2] * was.at.k) / was.at.r) * 6 ? j : -1;
}
/** The meter's own zero: the frame's ground painted over with two-tone squares fixed to the world, each about `wide` cells across where it is seen. */
function painted(a, wide) {
  const { C, at } = a;
  for (let i = 0; i < a.px.length; i += 1) {
    const x = a.P[i * 3], y = a.P[i * 3 + 1], z = a.P[i * 3 + 2];
    if (Number.isNaN(x)) continue;
    const per = 2 ** Math.floor(Math.log2(at.r / (Math.hypot(x - C[0], y - C[1], z - C[2]) * at.k * wide)));
    a.px[i] = (Math.floor(x * per) + Math.floor(y * per) + Math.floor(z * per)) & 1 ? 0xffffffff : 0xff000000;
  }
}
function measure(L, conf) {
  let was = null;
  let cells = 0;
  let changed = 0;
  let jump = 0;
  let sum = 0;
  let worst = 0;
  let n = 0;
  fly(L, conf, (f) => {
    const now = keep(f);
    if (conf.paint) painted(now, conf.paint);
    if (was !== null) {
      let c = 0;
      let g = 0;
      for (let i = 0; i < now.px.length; i += 1) {
        if (Number.isNaN(now.P[i * 3])) continue;
        const j = whereIn(was, now, i);
        if (j < 0) continue;
        g += 1;
        if (now.px[i] !== was.px[j]) {
          const by = far(now.px[i], was.px[j]);
          jump += by;
          if (by >= 4) c += 1; // (Under 4 of 255 nobody sees it: the haze's own steps.)
        }
      }
      cells += g;
      changed += c;
      n += 1;
      sum += c / Math.max(1, g);
      worst = Math.max(worst, c / Math.max(1, g));
    }
    was = now;
  });
  return { change: +(100 * changed / Math.max(1, cells)).toFixed(2), jump: +(jump / Math.max(1, cells)).toFixed(2), worst: +(100 * worst).toFixed(1), cells: Math.round(cells / Math.max(1, n)) };
}

const D = 'globe.ts';
const DITHERS = [[D, 'BAYER4[(x & 3) + by]', '0.5'], [D, 'BAYER4[(x & 3) + ((y & 3) << 2)]', '0.5'], [D, 'const bayer = screenBayer(x, y);\n    const s10', 'const bayer = 0.5;\n    const s10']];
/** Each layer of today's ground, switched off: what the total falls by is what that layer made. (Written on today's text.) */
const LAYERS = {
  clouds: { conf: { clouds: false } },
  shadows: { plants: [[D, 'sTv[s] -= 1.4 - 0.4 * one;', 'sTv[s] -= 0;']] },
  'screen dither': { plants: DITHERS },
  'biome dither': { plants: [[D, 'const gb = groundBayer(t.i * STEPS + i0, t.j * STEPS + j0, fu, fv);', 'const gb = 0.5;']] },
  haze: { plants: [[D, 'sPart[s] = part;', 'sPart[s] = 0;']] },
  grain: { plants: [[D, 'const grit = crisp * (eight ? 1.1 : 0.42);', 'const grit = 0;'], [D, 'const steep = st - g * (eight ? 1.3 : 0.4) * crisp', 'const steep = st'], [D, '(gf) * 0.65', '(gf) * 0.65'], [D, "if (soft > 0) tv +=", 'if (false) tv +=']].filter((p) => p[1] !== p[2]) },
  'tiles arriving': { plants: [[D, 'if (age < DS && t.parent !== null) {', 'if (false) {']] },
};
// (The samples stand three cells apart on a grid fixed to the screen and the cells between take after them: with one a cell, what is left is the ground's own.)
const FINE = [[D, 'const SN = warming ? STRIDE :', 'const SN = !warming ? 1 :']];
LAYERS['sample grid'] = { plants: FINE };
LAYERS['dither and sample grid'] = { plants: [...DITHERS, ...FINE] };
const PATHS = [{ path: 'drag', away: 1.012, frames: 16, skip: 40 }, { path: 'drag', away: 1.05, frames: 16, skip: 40 }, { path: 'drag', away: 1.5, frames: 16, skip: 40, pace: 2 }, { path: 'drag', away: 2.2, frames: 16, skip: 40, pace: 2 }, { path: 'down', away: 1.006, frames: 180 }, { path: 'still', away: 1.05, frames: 16, skip: 40 }];
const WORLDS = [['ice', 1], ['temperate', 0], ['desert', 0], ['airless', 0]];

function child(task) {
  return new Promise((done, fail) => {
    const p = spawn(process.execPath, [__filename, '--task', JSON.stringify(task)], { stdio: ['ignore', 'pipe', 'inherit'] });
    let out = '';
    p.stdout.on('data', (d) => (out += d));
    p.on('close', (code) => (code === 0 ? done(JSON.parse(out)) : fail(new Error(`task ${JSON.stringify(task)}`))));
  });
}
async function pool(tasks, most = 4) {
  const out = [];
  let next = 0;
  await Promise.all(Array.from({ length: most }, async () => {
    while (next < tasks.length) { const n = next++; out[n] = await child(tasks[n]); }
  }));
  return out;
}
module.exports = { measure, keep, whereIn, pool, LAYERS, PATHS, WORLDS, far };

if (require.main === module) (async () => {
  const args = process.argv.slice(2);
  const opt = (n, d) => { const i = args.indexOf('--' + n); return i < 0 ? d : args[i + 1]; };
  if (args.includes('--task')) {
    const t = JSON.parse(opt('task'));
    const layer = t.layer ? LAYERS[t.layer] : {};
    const L = load({ rev: t.rev, plants: layer.plants ?? [] });
    process.stdout.write(JSON.stringify(t.confs.map((c) => measure(L, { ...c, ...(layer.conf ?? {}) }))));
    return;
  }
  const rev = opt('rev', undefined);
  const names = args.includes('--layers') ? [null, ...Object.keys(LAYERS)] : opt('only') ? opt('only').split(',') : [null];
  const tasks = [];
  for (const [kind, nth] of WORLDS) for (const layer of names) tasks.push({ rev, layer, confs: PATHS.map((p) => ({ kind, nth, white: !args.includes('--no-white'), W: Number(opt('W', 480)), H: Number(opt('H', 270)), ...p })) });
  const got = await pool(tasks);
  const table = tasks.map((t, n) => ({ world: t.confs[0].kind, layer: t.layer ?? 'all of it', ...Object.fromEntries(got[n].map((g, k) => [`${PATHS[k].path} ${PATHS[k].away}`, `${g.change}% / ${g.jump}${PATHS[k].path === 'down' ? ' / worst ' + g.worst : ''}`])) }));
  console.table(table);
  if (opt('out')) fs.writeFileSync(opt('out'), JSON.stringify({ tasks, got }, null, 1));
})();
