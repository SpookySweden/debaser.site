#!/usr/bin/env node
/*
 * LOOK AT IT, the measures. Each reads the sky's own cells, every picture it draws, in its thread (no screenshot, no film).
 *   node Temp/look-at-it/measure.cjs --flicker [--where ground|world|star|web] [--at 0.45] [--cell 4] [--kind temperate]
 *   ... --near (far galaxies' sizes, in cells)   --dark (cells darker than the page)   --speed   --words (every line, every 5 s)
 * Or from another script: `const { flicker, near, dark, speed } = require('./measure.cjs')`, given a `sky` from omega.cjs.
 */

/**
 * `ms` of pictures, each cell against the picture before. `changed`: the share of cells that change from one to the next (by 24
 * or more of 765, so one the eye can see). `flips`: the share that go A, B, A in three pictures (a flicker: nothing that moves
 * does that). `boil`: cells that changed in a third of all pictures or more. `box`: only these cells [x0, y0, x1, y1].
 */
async function flicker(sky, ms = 4000, box = null) {
  await sky.ask((b) => {
    const k = globalThis.__look;
    const m = (globalThis.__flick = { a: null, b: null, n: 0, changed: 0, flips: 0, each: null, box: b, worst: 0 });
    k.onFrame = (pixels, w, h) => {
      const [x0, y0, x1, y1] = m.box ?? [0, 0, w, h];
      const cells = (x1 - x0) * (y1 - y0);
      m.each ??= new Uint16Array(w * h);
      const far = (p, q) => p !== q && Math.abs((p & 255) - (q & 255)) + Math.abs(((p >>> 8) & 255) - ((q >>> 8) & 255)) + Math.abs(((p >>> 16) & 255) - ((q >>> 16) & 255)) >= 24;
      if (m.b !== null) {
        let changed = 0;
        let flips = 0;
        for (let y = y0; y < y1; y += 1)
          for (let i = y * w + x0; i < y * w + x1; i += 1) {
            if (!far(pixels[i], m.b[i])) continue;
            changed += 1;
            m.each[i] += 1;
            if (m.a !== null && !far(pixels[i], m.a[i])) flips += 1;
          }
        m.n += 1;
        m.changed += changed / cells;
        m.flips += flips / cells;
        if (changed / cells > m.worst) [m.worst, m.pair, m.after] = [changed / cells, [m.b, pixels.slice(), w, h], performance.now() - m.at];
      }
      m.at = performance.now();
      m.a = m.b;
      m.b = pixels.slice();
    };
  }, box);
  await sky.sleep(ms);
  return sky.ask(() => {
    const m = globalThis.__flick;
    globalThis.__look.onFrame = undefined;
    const [x0, y0, x1, y1] = m.box ?? [0, 0, globalThis.__look.w, globalThis.__look.h];
    const boil = m.each === null ? 0 : m.each.reduce((sum, n) => sum + (n >= m.n / 3 ? 1 : 0), 0) / ((x1 - x0) * (y1 - y0));
    const pc = (v) => +(100 * v).toFixed(3);
    return { pictures: m.n, changedPercent: pc(m.changed / m.n), worstPercent: pc(m.worst), worstAfterMs: Math.round(m.after ?? 0), flipsPercent: pc(m.flips / m.n), boilPercent: pc(boil) };
  });
}

/** The two pictures between which most changed in the last `flicker`, side by side in one file: what jumped, seen. */
async function worstPair(sky, file) {
  const got = await sky.ask(() => {
    const pair = globalThis.__flick?.pair;
    if (pair === undefined) return null;
    const [a, b, w, h] = pair;
    const text = (p) => {
      const bytes = new Uint8Array(p.buffer);
      let out = '';
      for (let i = 0; i < bytes.length; i += 32768) out += String.fromCharCode(...bytes.subarray(i, i + 32768));
      return btoa(out);
    };
    return { a: text(a), b: text(b), w, h };
  });
  if (got === null) return false;
  const raw = `${file}.raw`;
  require('node:fs').writeFileSync(raw, Buffer.concat([Buffer.from(got.a, 'base64'), Buffer.from(got.b, 'base64')]));
  const { spawnSync } = require('node:child_process');
  spawnSync('ffmpeg', ['-loglevel', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${got.w}x${got.h}`, '-r', '1', '-i', raw, '-vf', 'format=rgb24,tile=2x1:padding=8:color=white,scale=iw*3:-1:flags=neighbor', '-frames:v', '1', '-q:v', '3', file]);
  require('node:fs').rmSync(raw, { force: true });
  return true;
}

/** The far galaxies drawn in the last picture: whole lengths in cells (twice the half length the code draws). */
const near = (sky) =>
  sky.ask(() => {
    const k = globalThis.__look;
    const on = k.far.filter(([x, y]) => x >= 0 && y >= 0 && x < k.w && y < k.h).map((g) => 2 * g[2]).sort((a, b) => b - a);
    return { drawn: on.length, biggest: +(on[0] ?? 0).toFixed(1), overTen: on.filter((n) => n > 10).length, overFour: on.filter((n) => n > 4).length };
  });

/** Cells darker than the page's own ground in every colour, and the box they lie in. */
const dark = (sky) =>
  sky.ask(() => {
    const k = globalThis.__look;
    const g = k.ground;
    let n = 0;
    let [x0, y0, x1, y1] = [k.w, k.h, -1, -1];
    for (let i = 0; i < k.pixels.length; i += 1) {
      const p = k.pixels[i];
      if (p === g || (p & 255) > (g & 255) || ((p >>> 8) & 255) > ((g >>> 8) & 255) || ((p >>> 16) & 255) > ((g >>> 16) & 255)) continue;
      n += 1;
      const [x, y] = [i % k.w, Math.floor(i / k.w)];
      [x0, y0, x1, y1] = [Math.min(x0, x), Math.min(y0, y), Math.max(x1, x), Math.max(y1, y)];
    }
    return { cells: n, percent: +((100 * n) / k.pixels.length).toFixed(2), box: n === 0 ? null : [x0, y0, x1, y1] };
  });

/** The time from one drawn picture to the next (ms): a pointer only, on a machine with no graphics card. */
async function speed(sky, ms = 4000) {
  await sky.ask(() => {
    const t = (globalThis.__times = []);
    globalThis.__look.onFrame = () => t.push(performance.now());
  });
  await sky.sleep(ms);
  return sky.ask(() => {
    globalThis.__look.onFrame = undefined;
    const gaps = globalThis.__times.slice(1).map((t, n) => t - globalThis.__times[n]).sort((a, b) => a - b);
    return { pictures: gaps.length, middle: +gaps[gaps.length >> 1].toFixed(1), slow95: +gaps[Math.floor(gaps.length * 0.95)].toFixed(1), worst: +gaps[gaps.length - 1].toFixed(1), over20: gaps.filter((g) => g > 20).length };
  });
}

/** Every picture while `act` runs: how much of it changed, how bright it is, and where you were. The biggest leaps come back. */
async function leaps(sky, act) {
  await sky.ask(() => {
    const k = globalThis.__look;
    const out = (globalThis.__leaps = []);
    let was = null;
    k.onFrame = (pixels) => {
      let light = 0;
      let red = 0;
      let blue = 0;
      let changed = 0;
      for (let i = 0; i < pixels.length; i += 1) {
        const p = pixels[i];
        light += (p & 255) + ((p >>> 8) & 255) + ((p >>> 16) & 255);
        red += p & 255;
        blue += (p >>> 16) & 255;
        if (was !== null && was[i] !== p) changed += 1;
      }
      was = pixels.slice();
      const s = k.state;
      out.push([performance.now(), changed / pixels.length, light / pixels.length / 3, red / pixels.length, blue / pixels.length, k.fn.depthOf(s, k.values), ['COSMOS', 'GALAXY', 'SYSTEM', 'PLANET'][k.fn.scaleOf(s)]]);
    };
  });
  await act();
  const all = await sky.ask(() => {
    globalThis.__look.onFrame = undefined;
    return globalThis.__leaps;
  });
  const t0 = all[0]?.[0] ?? 0;
  const list = all.slice(1).map((f, n) => ({ s: +((f[0] - t0) / 1000).toFixed(2), scale: f[6], changed: +(100 * f[1]).toFixed(1), light: +f[2].toFixed(2), from: +all[n][2].toFixed(2), step: +(Math.abs(f[2] - all[n][2])).toFixed(2), redToBlue: +(f[3] - f[4]).toFixed(1), zoomed: +(f[5] / all[n][5]).toFixed(3), ms: +(f[0] - all[n][0]).toFixed(0) }));
  return { pictures: all.length, biggestLight: [...list].sort((a, b) => b.step - a.step).slice(0, 6), biggestZoom: [...list].sort((a, b) => Math.abs(Math.log(b.zoomed)) - Math.abs(Math.log(a.zoomed))).slice(0, 6) };
}

module.exports = { flicker, near, dark, speed, leaps, worstPair };

if (require.main === module)
  (async () => {
    const arg = (name, fallback) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : fallback);
    const { open } = require('./omega.cjs');
    const { arrive } = require('./film.cjs');
    const sky = await open({ at: Number(arg('--at', '0.45')), cell: Number(arg('--cell', '4')), theme: arg('--theme', 'signal'), detail: arg('--detail', 'high') });
    try {
      const where = arg('--where', 'world');
      if (where !== 'web') await arrive(sky, where, { kind: arg('--kind', undefined), stage: arg('--stage', undefined) });
      await sky.sleep(2000);
      const all = !['--flicker', '--near', '--dark', '--speed', '--words'].some((f) => process.argv.includes(f));
      const wants = (f) => all || process.argv.includes(f);
      if (wants('--near')) console.log('TOO NEAR', JSON.stringify(await near(sky)));
      if (wants('--dark')) console.log('DARKER THAN THE PAGE', JSON.stringify(await dark(sky)));
      if (wants('--flicker')) {
        console.log('FLICKER', JSON.stringify(await flicker(sky, Number(arg('--ms', '4000')))));
        if (process.argv.includes('--pair')) await worstPair(sky, arg('--pair'));
      }
      if (wants('--speed')) console.log('SPEED', JSON.stringify(await speed(sky)));
      if (wants('--words')) for (let n = 0; n < 4; n += 1, await sky.sleep(5000)) console.log(JSON.stringify(await sky.words()));
    } finally {
      await sky.close();
    }
    process.exit(0);
  })().catch((error) => {
    console.error(error);
    process.exit(1);
  });
