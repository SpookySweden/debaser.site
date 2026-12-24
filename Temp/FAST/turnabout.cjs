/*
 * PROOF 8, TURN ABOUT: two (or three) threads draw alternate pictures, so each has twice (three times) the time, and nothing in the drawing changes (as graphics cards with two chips did, 1999).
 * The new ground, coming down, at a true 60 pictures a second by the clock: how many pictures miss their moment? Runs in a checkout with the new ground's files (turnabout.sh).
 *   node Temp/FAST/turnabout.cjs [--drawers 1,2,3] [--slow 1.4: as if the machine were so much slower]
 */
'use strict';
const { Worker, isMainThread, parentPort, workerData } = require('node:worker_threads'), opt = (n, d) => { const i = process.argv.indexOf('--' + n); return i < 0 ? d : process.argv[i + 1]; }, W = 384, H = 216, FRAMES = 190, WARM = 20, tick = (ms) => new Promise((r) => setTimeout(r, ms));
if (!isMainThread) (async () => {
  const { open } = require('../new-ground/laptop.cjs'), { worldOf, paletteOf, placeOf } = require('../terrain-readable/lib.cjs'), { k, of, slow } = workerData, L = open('net');
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], fine = (v) => { const l = Math.hypot(...v); return v.map((x) => x / l); }, { w, body } = worldOf(L, 'temperate', 0), palette = paletteOf(L), place = placeOf(L, w), fov = Math.atan(H / 2 / (W * 0.55)), cam = L.T.makeCamera(...place.g, ...place.t, 2.35, 0.003), right = cross(place.t, place.g), up = 0.62, flat = Math.sqrt(1 - up * up), sun = fine(place.g.map((v, i) => v * up + (-right[i] * 0.8 - place.t[i] * 0.6) * flat)), ts = Object.assign(L.T.makeTerrainState(), { riversAtOnce: true }), basis = { px: 0, py: 0, pz: 0, rx: 0, ry: 0, rz: 0, dx: 0, dy: 0, dz: 0, fx: 0, fy: 0, fz: 0 };
  const draw = (clock) => { L.T.cameraBasis(cam, basis); const px = new Uint32Array(W * H), t = performance.now(), got = L.T.terrainDraw(ts, w, px, W, H, { cx: W / 2, cy: H / 2, r: H / 2, away: Infinity, lx: sun[0], ly: sun[1], lz: sun[2], spin: 0, tilt: 0, frame: [1, 0, 0, 0, 1, 0, 0, 0, 1], colour: 0xffa0c0c0, sun: 0xffe0f0ff, airHeight: body.air, palette, clock, manmade: false, fovHalf: fov, camera: { ...basis }, now: () => performance.now(), crispStep: 0, weather: null }); const took = performance.now() - t; if (slow > 1) { const till = performance.now() + took * (slow - 1); while (performance.now() < till); } return [px, took, got.wanted]; };
  for (let n = 0; n < 60; n += 1) L.T.cameraStep(cam, 1 / 60, fov); let clock = 1000; for (let n = 0; n < 1600; n += 1) { clock += 1 / 60; if (draw(clock)[2] === 0 && n > 700) break; await tick(2); }
  // Each steps the camera for every picture and draws its own only.
  let at = 0; const go = (to) => { for (; at <= to; at += 1) { cam.lhAim = Math.log(1.35) + (Math.log(0.006) - Math.log(1.35)) * Math.min(1, Math.max(0, at - WARM) / 169); L.T.cameraStep(cam, 1 / 60, fov); cam.idle = -1e9; } };
  parentPort.on('message', ({ n }) => { go(n); const [px, took] = draw(2000 + n / 60); parentPort.postMessage({ n, k, took, px }, [px.buffer]); }); parentPort.postMessage({ ready: true }); void of;
})();
else (async () => {
  const slow = Number(opt('slow', 1)), at = (a, p) => { const s = a.slice().sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(s.length * p))]; };
  for (const of of opt('drawers', '1,2,3').split(',').map(Number)) {
    const drawers = Array.from({ length: of }, (_, k) => new Worker(__filename, { workerData: { k, of, slow }, argv: [] })), came = new Array(FRAMES).fill(NaN), took = [], pics = []; let ready = 0, left = FRAMES, done; const all = new Promise((r) => { done = r; }), up = new Promise((r) => drawers.forEach((d) => d.on('message', (m) => { if (m.ready) { ready += 1; if (ready === of) r(); return; } came[m.n] = performance.now(); if (m.n >= WARM) took.push(m.took); pics[m.n] = m.px; left -= 1; if (left === 0) done(); }))); drawers.forEach((d) => d.on('error', (e) => { console.log('Error: ' + e.message); process.exit(1); }));
    await up; await tick(300); const t0 = performance.now(), STEP = 1000 / 60; for (let n = 0; n < FRAMES; n += 1) { const wait = t0 + n * STEP - performance.now(); if (wait > 1) await tick(wait - 1); while (performance.now() < t0 + n * STEP) await tick(0); drawers[n % of].postMessage({ n }); } await all;
    // A picture asked for at its tick is due `of` ticks later. Shown on time, or is the one before shown again?
    const late = came.map((c, n) => c - (t0 + (n + of) * STEP)).slice(WARM), missed = late.filter((v) => v > 0).length, wait = came.map((c, n) => c - (t0 + n * STEP)).slice(WARM);
    // What flickers: cells of a picture that differ from BOTH its neighbours, which are alike there.
    let odd = 0, cells = 0; for (let n = WARM + 1; n < FRAMES - 1; n += 1) { const a = pics[n - 1], b = pics[n], c = pics[n + 1]; for (let i = 0; i < b.length; i += 1) { cells += 1; if (a[i] === c[i] && b[i] !== a[i]) odd += 1; } }
    console.log(`TURNABOUT ${of} drawer${of > 1 ? 's' : ''}${slow > 1 ? `, as if ${slow} times slower` : ''}: ${missed} of ${late.length} pictures miss their moment; a picture takes ${at(took, 0.5).toFixed(1)} / ${at(took, 0.95).toFixed(1)} ms (most ${at(took, 1).toFixed(0)}); from asked to there ${at(wait, 0.5).toFixed(0)} / ${at(wait, 0.95).toFixed(0)} ms; cells that blink for one picture ${((100 * odd) / cells).toFixed(2)} in 100`);
    await Promise.all(drawers.map((d) => d.terminate()));
  }
  console.log(`TURNABOUT ${require('node:os').cpus()[0].model}, ${require('node:os').cpus().length} threads`); process.exit(0);
})();
