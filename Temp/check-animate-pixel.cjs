/*
 * PIXEL MODE's pure rules (SPEC-pixel-mode.md, push 1): lines with no gaps, pixel perfect, brush dabs, shapes, the bucket, whole-step zoom,
 * DRAW FOR A SLOT's sizes against `npm run art`, and a pixel mark surviving a save and a load byte for byte. The real canvas (every laid
 * pixel fully solid or fully clear, undo, a reload) is driven in a browser by `scripts/drive-animate.cjs`.
 *   npx tsc app/lib/animate/pixel.ts app/lib/animate/pixel-export.ts app/lib/animate/project.ts app/lib/animate/zip.ts app/lib/ui/art/slots.ts app/lib/animate/pixel-effects.ts --rootDir app/lib --outDir Temp/animate-pixel-out --module commonjs --target es2020 --moduleResolution node --skipLibCheck --esModuleInterop --strictNullChecks
 */
const assert = require('node:assert/strict');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const X = require('./animate-pixel-out/animate/pixel.js');
const P = require('./animate-pixel-out/animate/project.js');
const Z = require('./animate-pixel-out/animate/zip.js');
const S = require('./animate-pixel-out/ui/art/slots.js');
const E = require('./animate-pixel-out/animate/pixel-export.js');

const key = ([x, y]) => `${x},${y}`;
const cheb = (a, b) => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]));

/** Cells in a path where three in a row make an L: the doubled corner pixel perfect takes out. */
function lCorners(cells) {
  let n = 0;
  for (let i = 1; i < cells.length - 1; i += 1) {
    const [p, c, q] = [cells[i - 1], cells[i], cells[i + 1]];
    const side = (a, b) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) === 1;
    if (side(p, c) && side(c, q) && Math.abs(p[0] - q[0]) === 1 && Math.abs(p[1] - q[1]) === 1) n += 1;
  }
  return n;
}

/**
 * The three tools on the real engine, on a stand-in canvas that holds bytes: one undo press takes each back, REPLACE COLOUR over three
 * frames included.
 */
async function effectsOnTheEngine() {
  class Canvas {
    constructor(width, height) {
      this.width = width;
      this.height = height;
      this.data = new Uint8ClampedArray(width * height * 4);
    }
    getContext() {
      const canvas = this;
      const rect = (x, y, w, h, rgba) => {
        for (let j = Math.max(0, y); j < Math.min(canvas.height, y + h); j += 1)
          for (let i = Math.max(0, x); i < Math.min(canvas.width, x + w); i += 1) canvas.data.set(rgba, (j * canvas.width + i) * 4);
      };
      return (this.ctx ??= {
        fillStyle: '#000000',
        save() {},
        restore() {},
        setTransform() {},
        fillRect(x, y, w, h) {
          rect(x, y, w, h, X.hexToRgba(this.fillStyle));
        },
        clearRect(x, y, w, h) {
          rect(x, y, w, h, [0, 0, 0, 0]);
        },
        drawImage(source, dx, dy) {
          for (let y = 0; y < source.height; y += 1)
            for (let x = 0; x < source.width; x += 1) {
              const p = (y * source.width + x) * 4;
              const tx = x + dx;
              const ty = y + dy;
              if (source.data[p + 3] > 0 && tx >= 0 && ty >= 0 && tx < canvas.width && ty < canvas.height) canvas.data.set(source.data.subarray(p, p + 4), (ty * canvas.width + tx) * 4);
            }
        },
        getImageData: () => ({ data: Uint8ClampedArray.from(canvas.data) }),
      });
    }
  }
  global.OffscreenCanvas = Canvas;
  global.requestAnimationFrame = () => 0;
  // Only the view uses it, and there is no view here.
  global.DOMMatrix = class {
    constructor() {
      for (const name of ['translate', 'scale', 'rotate', 'multiply']) this[name] = this[`${name}Self`] = () => this;
      this.inverse = () => this;
      this.transformPoint = (p) => p;
    }
  };
  global.DOMPoint = class {
    constructor(x = 0, y = 0) { Object.assign(this, { x, y }); }
  };
  const { getEngine } = require('./animate-pixel-out/animate/engine.js');
  const { useStudio } = require('./animate-pixel-out/animate/store.js');
  const Fx = require('./animate-pixel-out/animate/pixel-effects.js');
  const Tools = require('./animate-pixel-out/animate/pixel-tools.js');
  const engine = getEngine();
  const settle = () => new Promise((done) => setTimeout(done, 20));

  let project = P.createPixelProject('p_fx', 'FX', 8, 8);
  const layer = project.nodes[0].id;
  for (const frame of [0, 1, 2]) project = P.addDrawing(project, layer, frame, 1).project;
  engine.swapProject(project);
  const at = (frame) => {
    const cel = P.celAt(P.findNode(engine.project, layer), frame);
    return engine.planes.openNow(`${cel.drawingId}.line`);
  };
  const bytes = () => [0, 1, 2].map((f) => Array.from(at(f).data));
  for (const frame of [0, 1, 2]) {
    useStudio.setState({ frame });
    Tools.commitMarks(engine, Tools.targetFor(engine, false), 'PENCIL', [{ colour: '#ff0000', runs: [3, 2, 4] }]);
  }
  useStudio.setState({ frame: 0 });
  const drawn = bytes();
  const undo = async () => {
    engine.undo();
    await settle();
  };

  Fx.useEffects.setState({ from: '#ff0000', to: '#0000ff', everyFrame: true, swatchToo: false });
  useStudio.setState({ panel: 'replace' });
  await Fx.applyReplace();
  assert.equal(useStudio.getState().notice.text, '9 PIXELS CHANGED ON 3 DRAWINGS');
  for (const f of [0, 1, 2]) assert.equal(X.pixelHex(at(f).data, 8, 3, 3), '#0000ff', `frame ${f} replaced`);
  await undo();
  assert.deepEqual(bytes(), drawn, 'ONE undo takes every frame back');
  engine.redo();
  await settle();
  for (const f of [0, 1, 2]) assert.equal(X.pixelHex(at(f).data, 8, 3, 3), '#0000ff', `redo, frame ${f}`);
  await undo();

  useStudio.setState({ colour: '#000000', frame: 0 });
  Fx.outline();
  assert.equal(X.pixelHex(at(0).data, 8, 1, 3), '#000000', 'the outline was laid');
  assert.equal(X.pixelHex(at(0).data, 8, 3, 3), '#ff0000', 'and the drawing is still there');
  await undo();
  assert.deepEqual(bytes(), drawn, 'one undo takes the outline back');

  Fx.installPixelEffects();
  Fx.openHue();
  Fx.setShift({ hue: 120 });
  assert.equal(X.pixelHex(engine.previewOverrides.values().next().value.data, 8, 3, 3), '#00ff00', 'the preview shows the turned colour');
  assert.deepEqual(bytes(), drawn, 'and the drawing itself is untouched');
  useStudio.setState({ panel: 'none' });
  assert.equal(engine.previewOverrides, null, 'CANCEL drops the preview');
  assert.deepEqual(bytes(), drawn, 'and every pixel is as it was');
  Fx.openHue();
  Fx.setShift({ hue: 120 });
  Fx.applyShift();
  assert.equal(X.pixelHex(at(0).data, 8, 3, 3), '#00ff00');
  await undo();
  assert.deepEqual(bytes(), drawn, 'one undo takes HUE back');

  engine.tweak((p) => ({ ...p, nodes: p.nodes.map((n) => ({ ...n, locked: true })) }));
  Fx.outline();
  assert.equal(useStudio.getState().notice.text, 'LAYER LOCKED');
  assert.deepEqual(bytes(), drawn, 'a locked layer refuses');

  // ── settings that are no undo steps stay as they are through undo and redo (2026-12-25)
  let fresh = P.createPixelProject('p_tweak', 'TWEAK', 8, 8);
  const row = fresh.nodes[0].id;
  fresh = P.addDrawing(fresh, row, 0, 1).project;
  engine.swapProject(fresh);
  const drawing = P.celAt(P.findNode(engine.project, row), 0).drawingId;
  const picture = () => engine.planes.openNow(`${drawing}.line`).data;
  const marks = () => engine.project.drawings[drawing].planes.line.length;
  const stroke = (y) => Tools.commitMarks(engine, Tools.targetFor(engine, false), 'PENCIL', [{ colour: '#ff0000', runs: [y, 2, 4] }]);
  const inRow = (y) => picture()[(y * 8 + 2) * 4 + 3] === 255;
  const redo = async () => {
    engine.redo();
    await settle();
  };
  for (const y of [1, 3, 5]) stroke(y);
  await undo();
  assert.deepEqual([marks(), inRow(1), inRow(3), inRow(5)], [2, true, true, false], 'undo takes back the last of three strokes, and only that');
  // One stroke undone and two done: a tweak now has to reach both sides.
  const framesNow = engine.project.frames + 6;
  engine.tweak((p) => P.updateNode(p, row, { opacity: 0.4 }));
  engine.tweak((p) => ({ ...p, background: '#123456', fps: 7, name: 'KEPT', playMode: 'once', onion: { ...p.onion, on: !p.onion.on } }));
  const onion = engine.project.onion.on;
  engine.goToFrame(framesNow - 1);
  useStudio.setState({ frame: 0 });
  const settings = () => [P.findNode(engine.project, row).opacity, engine.project.background, engine.project.fps, engine.project.name, engine.project.playMode, engine.project.onion.on, engine.project.frames];
  const keptAs = [0.4, '#123456', 7, 'KEPT', 'once', onion, framesNow];
  assert.deepEqual(settings(), keptAs);
  await redo();
  assert.deepEqual([marks(), inRow(5)], [3, true], 'redo gives the stroke back');
  assert.deepEqual(settings(), keptAs, 'and leaves every setting as it is now');
  for (const left of [2, 1, 0]) {
    await undo();
    assert.deepEqual([marks(), inRow(1), inRow(3), inRow(5)], [left, left > 0, left > 1, false], `undo, ${left} left`);
    assert.deepEqual(settings(), keptAs, 'every setting is kept');
  }
  for (let i = 0; i < 3; i += 1) await redo();
  assert.deepEqual([marks(), settings()], [3, keptAs], 'and all the way forward again');

  // Longer by a step, then undone past a tweak: a held project with more frames is never cut down.
  engine.edit('LONGER', (p) => ({ ...p, frames: p.frames + 20 }));
  await undo();
  engine.goToFrame(framesNow + 1);
  await redo();
  assert.equal(engine.project.frames, framesNow + 20, 'a longer project is not shortened');
  await undo();
  assert.equal(engine.project.frames, framesNow + 2, 'and the frame gone to is still there');

  // A layer some steps have not got.
  let added = null;
  engine.edit('NEW LAYER', (p) => {
    const made = P.addNode(p, 'layer', row, 'SECOND');
    added = made.id;
    return made.project;
  });
  engine.tweak((p) => P.updateNode(p, added, { opacity: 0.2 }));
  await undo();
  assert.equal(P.findNode(engine.project, added), null, 'a tweak does not bring a layer back');
  assert.deepEqual(engine.project.nodes.map((n) => n.opacity), [0.4], 'nor touch another');
  await redo();
  assert.equal(P.findNode(engine.project, added).opacity, 0.2, 'redo: the layer, as it was last set');

  // Changed between a mark's start and its landing.
  const from = engine.project;
  engine.tweak((p) => ({ ...p, fps: 9 }));
  engine.pushStep('LATE', from, { ...from, safeArea: !from.safeArea }, []);
  assert.deepEqual([engine.project.fps, engine.project.safeArea], [9, !from.safeArea], 'a late step keeps it');
  await undo();
  assert.deepEqual([engine.project.fps, engine.project.safeArea], [9, from.safeArea]);
}

(async () => {
  // ── lines: two far pen samples are joined, no gap ──────────────────────────────────────────
  const joined = X.joinSamples([[2, 2], [20, 9], [3, 30]]);
  assert.deepEqual(joined[0], [2, 2]);
  assert.deepEqual(joined[joined.length - 1], [3, 30]);
  for (let i = 1; i < joined.length; i += 1) assert.equal(cheb(joined[i - 1], joined[i]), 1, `a gap between ${key(joined[i - 1])} and ${key(joined[i])}`);
  assert.ok(joined.some((c) => c[0] === 20 && c[1] === 9), 'the middle sample is on the line');
  const flat = X.lineCells(0, 0, 9, 0);
  assert.equal(flat.length, 10, 'a flat line has one cell a column');
  const steep = X.lineCells(0, 0, 3, 12);
  assert.equal(new Set(steep.map((c) => c[1])).size, 13, 'a steep line has one cell a row');

  // ── pixel perfect: a 1-pixel diagonal drawn by a wobbly pen has no L corners ─────────────
  // A pen moving one step at a time, right then down, as a mouse or a pen reports it: every step makes an L.
  const staircase = [];
  for (let i = 0; i < 12; i += 1) staircase.push([i, i], [i + 1, i]);
  assert.ok(lCorners(X.joinSamples(staircase)) > 0, 'the raw pen path has doubled corners (else this proves nothing)');
  const perfect = X.pixelPerfect(X.joinSamples(staircase));
  assert.equal(lCorners(perfect), 0, 'pixel perfect leaves no L corner');
  for (let i = 1; i < perfect.length; i += 1) assert.equal(cheb(perfect[i - 1], perfect[i]), 1, 'and still no gap');
  // Through strokeCells, as the pencil uses it: size 1 with PIXEL PERFECT on.
  const pts = staircase.map(([x, y]) => ({ x: x + 0.4, y: y + 0.6 }));
  const on = X.strokeCells(pts, { size: 1, shape: 'square', perfect: true }, 64, 64);
  const off = X.strokeCells(pts, { size: 1, shape: 'square', perfect: false }, 64, 64);
  assert.ok(on.size < off.size, `pixel perfect lays fewer cells (${on.size} against ${off.size})`);
  // A straight line has no corners to take out.
  assert.equal(X.pixelPerfect(flat).length, flat.length, 'a straight line is untouched');

  // ── brushes ──────────────────────────────────────────────────────────────────────────────
  assert.equal(X.dabCells(5, 5, 1, 'round').length, 1);
  assert.equal(X.dabCells(5, 5, 2, 'round').length, 4, 'size 2 round is 2x2');
  assert.equal(X.dabCells(5, 5, 3, 'round').length, 5, 'size 3 round is a plus');
  assert.equal(X.dabCells(5, 5, 3, 'square').length, 9);
  assert.equal(X.dabCells(5, 5, 4, 'round').length, 12, 'size 4 round loses its corners');
  assert.equal(X.dabCells(5, 5, 99, 'square').length, 16 * 16, 'sizes stop at 16');
  assert.ok(X.dabCells(5, 5, 3, 'square').some((c) => c[0] === 5 && c[1] === 5), 'a dab covers its own cell');
  const clipped = X.stampPath([[0, 0]], 3, 'square', 8, 8);
  assert.equal(clipped.size, 4, 'a dab at the corner is clipped to the sheet');

  // ── every cell of a laid mark is a whole pixel, fully solid or fully clear ────────────────
  const W = 32;
  const H = 32;
  const bytes = new Uint8ClampedArray(W * H * 4);
  const stroke = X.strokeCells([{ x: 1.7, y: 3.2 }, { x: 28.9, y: 20.1 }, { x: 4.5, y: 30.99 }], { size: 3, shape: 'round', perfect: true }, W, H);
  const runs = X.cellsToRuns(stroke);
  assert.equal(runs.length % 3, 0);
  for (let i = 0; i < runs.length; i += 3) for (const v of runs.slice(i, i + 3)) assert.ok(Number.isInteger(v), 'runs are whole pixels');
  X.paintRunsOnBytes(bytes, W, H, runs, '#e6004c', false);
  let solid = 0;
  for (let i = 0; i < W * H; i += 1) {
    const a = bytes[i * 4 + 3];
    assert.ok(a === 0 || a === 255, `pixel ${i} is half see-through (${a})`);
    if (a === 255) {
      solid += 1;
      assert.deepEqual([...bytes.slice(i * 4, i * 4 + 3)], [0xe6, 0x00, 0x4c], 'the exact colour, nothing blended');
    }
  }
  assert.equal(solid, stroke.size, 'exactly the stroke\'s cells were laid');
  const bounds = X.runsBounds(runs);
  assert.ok(bounds.x >= 0 && bounds.y >= 0 && bounds.x + bounds.w <= W && bounds.y + bounds.h <= H, 'the bounds sit on the sheet');
  // The eraser clears whole pixels.
  X.paintRunsOnBytes(bytes, W, H, X.cellsToRuns(X.stampPath([[10, 10]], 16, 'square', W, H)), '#000000', true);
  for (let i = 0; i < W * H; i += 1) assert.ok(bytes[i * 4 + 3] === 0 || bytes[i * 4 + 3] === 255);

  // ── shapes ───────────────────────────────────────────────────────────────────────────────
  assert.equal(X.boxCells(0, 0, 4, 3, false).length, 14, 'a 5x4 box outline');
  assert.equal(X.boxCells(0, 0, 4, 3, true).length, 20, 'a 5x4 box filled');
  assert.deepEqual(X.spanBox(2, 2, 9, 5, true), [2, 2, 9, 9], 'Shift makes it square, toward the pen');
  assert.deepEqual(X.spanBox(9, 5, 2, 2, false), [2, 2, 9, 5], 'corners in any order');
  assert.deepEqual(X.constrainLine(0, 0, 10, 2), [10, 0], 'Shift: nearly flat snaps flat');
  assert.deepEqual(X.constrainLine(0, 0, 9, 8), [9, 9], 'Shift: near 45 degrees snaps to 45');
  const ovalFill = X.ovalCells(0, 0, 15, 9, true);
  const ovalLine = X.ovalCells(0, 0, 15, 9, false);
  const inFill = new Set(ovalFill.map(key));
  for (const c of ovalLine) assert.ok(inFill.has(key(c)), 'the outline is the edge of the filled oval');
  assert.ok(ovalLine.length < ovalFill.length);
  // Mirror-exact both ways.
  for (const [x, y] of ovalFill) assert.ok(inFill.has(key([15 - x, y])) && inFill.has(key([x, 9 - y])), 'an oval is symmetric');
  // Touches all four sides of its box, and is closed: every outline cell has two outline neighbours.
  const lineSet = new Set(ovalLine.map(key));
  assert.ok(ovalLine.some((c) => c[0] === 0) && ovalLine.some((c) => c[0] === 15) && ovalLine.some((c) => c[1] === 0) && ovalLine.some((c) => c[1] === 9));
  for (const [x, y] of ovalLine) {
    let n = 0;
    for (let dy = -1; dy <= 1; dy += 1) for (let dx = -1; dx <= 1; dx += 1) if ((dx || dy) && lineSet.has(key([x + dx, y + dy]))) n += 1;
    assert.ok(n >= 2, `the outline is closed at ${x},${y}`);
  }
  assert.equal(X.ovalCells(3, 3, 3, 3, false).length, 1, 'a one-pixel oval is one pixel');

  // ── the bucket: TOUCHING against EVERY, and tolerance ────────────────────────────────────
  const g = new Uint8ClampedArray(8 * 8 * 4);
  const setPx = (x, y, rgba) => g.set(rgba, (y * 8 + x) * 4);
  for (let y = 0; y < 8; y += 1) setPx(4, y, [255, 0, 0, 255]); // a red wall down column 4
  assert.equal(X.bucketCells(g, 8, 8, 0, 0, 0, true).size, 32, 'TOUCHING stops at the wall');
  assert.equal(X.bucketCells(g, 8, 8, 0, 0, 0, false).size, 56, 'EVERY takes the clear pixels on both sides');
  assert.equal(X.bucketCells(g, 8, 8, 4, 2, 0, true).size, 8, 'pressing the wall takes the wall');
  setPx(1, 1, [0, 0, 0, 10]); // nearly clear
  assert.equal(X.bucketCells(g, 8, 8, 0, 0, 0, true).size, 31, 'tolerance 0: the nearly clear pixel is left');
  assert.equal(X.bucketCells(g, 8, 8, 0, 0, 10, true).size, 32, 'tolerance 10: it is taken');
  assert.equal(X.bucketCells(g, 8, 8, 0, 0, 9, true).size, 31, 'tolerance 9: one short');
  assert.equal(X.bucketCells(g, 8, 8, -1, 0, 0, true).size, 0, 'off the sheet: nothing');
  // A ring: TOUCHING from outside leaves the inside alone.
  const r = new Uint8ClampedArray(9 * 9 * 4);
  for (const [x, y] of X.boxCells(2, 2, 6, 6, false)) r.set([0, 0, 0, 255], (y * 9 + x) * 4);
  assert.equal(X.bucketCells(r, 9, 9, 0, 0, 0, true).size, 81 - 25, 'the inside of a closed box is not reached');
  assert.equal(X.bucketCells(r, 9, 9, 4, 4, 0, true).size, 9, 'pressing inside fills only inside');

  // ── zoom: whole steps only ───────────────────────────────────────────────────────────────
  for (const step of X.ZOOM_STEPS) if (step >= 1) assert.ok(Number.isInteger(step), `zoom ${step} is not a whole step`);
  assert.equal(X.ZOOM_STEPS[X.ZOOM_STEPS.length - 1], 64);
  assert.equal(X.stepZoom(1, 1), 2);
  assert.equal(X.stepZoom(2.7, 1), 3, 'from between steps, one step up from the one below');
  assert.equal(X.stepZoom(64, 1), 64, 'stops at 64');
  assert.equal(X.snapZoom(7.9), 6);
  const fit = X.fitZoom(1000, 600, 32, 32);
  assert.ok(Number.isInteger(fit) && fit * 32 <= 600 - 8 && X.stepZoom(fit, 1) * 32 > 600 - 8, `32x32 fits at a whole step (${fit})`);
  // Counted in SCREEN pixels, whatever the page zoom or Windows' scaling (Luke's page is at 0.8): the zoom times the ratio is a step, always.
  for (const ratio of [0.8, 0.800000011920929, 1, 1.25, 1.5, 2]) {
    const onStep = (zoom) => X.ZOOM_STEPS.some((step) => Math.abs(step - zoom * ratio) < 1e-6);
    for (const side of [...X.PIXEL_SIZES, 512, 2048]) {
      const zoom = X.fitZoom(1200, 1000, side, side, ratio);
      assert.ok(onStep(zoom), `${side} at ${ratio}: opens at ${zoom * ratio} screen pixels a pixel`);
      assert.ok(zoom * side <= 1000 - 8 || zoom * ratio === 0.25, `${side} at ${ratio}: it fits`);
      let up = zoom;
      for (let i = 0; i < X.ZOOM_STEPS.length; i += 1) {
        const next = X.stepZoom(up, 1, ratio);
        assert.ok(onStep(next) && (next > up || Math.abs(up * ratio - 64) < 1e-6), `${side} at ${ratio}: one step in from ${up * ratio} is ${next * ratio}`);
        assert.ok(next === up || Math.abs(X.stepZoom(next, -1, ratio) - up) < 1e-9, `${side} at ${ratio}: and one step out is back`);
        up = next;
      }
    }
  }

  // ── a pixel project ───────────────────────────────────────────────────────────────────────
  const project = P.createPixelProject('p_px', 'SPRITE', 32, 32);
  assert.equal(project.fps, 12, 'a pixel project starts at 12 frames a second');
  assert.equal(project.width, 32);
  assert.deepEqual(project.pixel, { tileGrid: 0, slot: null });
  assert.equal(P.createProject('p').pixel, undefined, 'an ordinary project has no pixel settings');

  // ── a pixel mark survives a save and a load, byte for byte ────────────────────────────────
  let saved = project;
  const made = P.addDrawing(saved, saved.nodes[0].id, 0, 1);
  saved = made.project;
  const op1 = { kind: 'pixel', id: 'x1', plane: 'line', colour: '#28c745', runs: X.cellsToRuns(stroke) };
  const op2 = { kind: 'pixel', id: 'x2', plane: 'line', colour: '#000000', erase: true, runs: X.cellsToRuns(X.stampPath([[14, 12]], 4, 'round', W, H)) };
  saved = P.addOp(P.addOp(saved, made.cel.drawingId, 'line', op1), made.cel.drawingId, 'line', op2);
  // What buildProjectFile and readProjectFile do with project.json: into a zip, out of it, through readProject.
  const zipped = new Uint8Array(await new Blob(Z.zipParts([{ name: 'project.json', bytes: new TextEncoder().encode(JSON.stringify(saved)) }])).arrayBuffer());
  const entry = Z.zipList(zipped).find((e) => e.name === 'project.json');
  const loaded = P.readProject(JSON.parse(new TextDecoder().decode(await Z.zipExtract(zipped, entry))));
  assert.ok(loaded !== null);
  assert.deepEqual(loaded.pixel, saved.pixel, 'the pixel settings come back');
  const replay = (p) => {
    const out = new Uint8ClampedArray(W * H * 4);
    for (const op of p.drawings[made.cel.drawingId].planes.line) X.paintRunsOnBytes(out, W, H, op.runs, op.colour, op.erase === true);
    return out;
  };
  const before = replay(saved);
  const after = replay(loaded);
  assert.ok(before.some((v) => v !== 0), 'the replay laid something');
  assert.deepEqual([...after], [...before], 'identical bytes after the load');

  // ── DRAW FOR A SLOT: the size offered is what `npm run art` checks the file against ──────
  const choices = X.slotChoices(S.ART_SLOTS, S.naturalSize, () => null);
  assert.ok(choices.length > 0, 'there are slots to draw for');
  assert.ok(choices.every((c) => !c.file.includes('{')), 'per-file slots are left out');
  const art = spawnSync(process.execPath, [path.join('scripts', 'art-audit.cjs'), '--json'], { encoding: 'utf8', maxBuffer: 32 * 1024 * 1024 });
  const audit = JSON.parse(art.stdout);
  const byId = new Map(audit.slots.map((s) => [s.id, s]));
  let compared = 0;
  for (const choice of choices) {
    const row = byId.get(choice.id);
    assert.ok(row !== undefined, `npm run art knows ${choice.id}`);
    assert.deepEqual([choice.width, choice.height], row.natural, `${choice.id}: offered ${choice.width}x${choice.height}, npm run art expects ${row.natural.join('x')}`);
    compared += 1;
  }
  const waitingFirst = X.slotChoices(S.ART_SLOTS, S.naturalSize, (p) => p.endsWith('.png') && p.length % 2 === 0);
  const ranks = waitingFirst.map((c) => (c.waiting === true ? 0 : c.waiting === null ? 1 : 2));
  for (let i = 1; i < ranks.length; i += 1) assert.ok(ranks[i - 1] <= ranks[i], 'waiting slots come first');
  assert.equal(X.slotFileName('assets/icons/pen.png'), 'pen.png');

  // ── SELECTION (push 2): whole cells in, whole cells out, no colour that wasn't there ────────
  {
    const SW = 16;
    const SH = 12;
    const pic = new Uint8ClampedArray(SW * SH * 4);
    const put = (x, y, hex) => X.paintRunsOnBytes(pic, SW, SH, [y, x, x], hex, false);
    for (let y = 2; y < 6; y += 1) for (let x = 2; x < 7; x += 1) put(x, y, (x + y) % 3 === 0 ? '#ff0000' : (x + y) % 3 === 1 ? '#00ff00' : '#0000ff');
    const colours = new Set();
    for (let i = 0; i < pic.length; i += 4) if (pic[i + 3] === 255) colours.add(X.pixelHex(pic, SW, (i / 4) % SW, Math.floor(i / 4 / SW)));
    const sel = X.rectCells(2, 2, 6, 5, SW, SH);
    assert.equal(sel.size, 20, 'a 5 x 4 box selects 20 cells');
    // A pen drag of 3.4, 2.6 pixels is a slide of exactly 3, 3.
    const marks = X.liftAndPlace(pic, SW, SH, sel, X.slideMap(3.4, 2.6));
    const moved = new Uint8ClampedArray(pic);
    for (const m of marks) X.paintRunsOnBytes(moved, SW, SH, m.runs, m.colour, m.erase === true);
    for (let i = 0; i < moved.length; i += 4) {
      assert.ok(moved[i + 3] === 0 || moved[i + 3] === 255, 'a moved selection leaves only solid or clear pixels');
      if (moved[i + 3] === 255) assert.ok(colours.has(X.pixelHex(moved, SW, (i / 4) % SW, Math.floor(i / 4 / SW))), 'no colour that was not in the selection');
    }
    for (let y = 2; y < 6; y += 1) for (let x = 2; x < 7; x += 1) assert.equal(X.pixelHex(moved, SW, x + 3, y + 3), X.pixelHex(pic, SW, x, y), `(${x}, ${y}) lands on (${x + 3}, ${y + 3})`);
    assert.equal(X.pixelHex(moved, SW, 2, 2), null, 'where it was is clear');
    // FLIP and TURN about the selection's box.
    const box = X.cellBounds(sel);
    assert.deepEqual(box, { x: 2, y: 2, w: 5, h: 4 });
    const id = (m) => [0, 1, 2, 3, 4, 5].every((k) => m[k] === X.CELL_IDENTITY[k]);
    const fx = X.boxMap('flipX', box);
    assert.ok(id(X.thenMap(fx, fx)), 'flipping twice is no flip');
    assert.deepEqual(X.mapCell(fx, 2, 3), [6, 3], 'FLIP sideways swaps the box edges');
    const right = X.boxMap('turnRight', box);
    const turned = X.mapCells(sel, right);
    assert.deepEqual(X.cellBounds(turned), { x: 2, y: 2, w: 4, h: 5 }, 'a quarter turn keeps the top-left corner and swaps the sides');
    assert.deepEqual(X.mapCell(right, 2, 5), [2, 2], 'the bottom-left goes to the top-left turning right');
    const back = X.boxMap('turnLeft', X.cellBounds(turned));
    assert.ok(id(X.thenMap(right, back)), 'turning right then left is no turn');
    // DELETE clears and lays nothing.
    const gone = X.liftAndPlace(pic, SW, SH, sel, null);
    assert.equal(gone.length, 1, 'DELETE is one clearing mark');
    assert.ok(gone[0].erase === true);
    // COPY then PASTE puts back the same pixels, and the pasted cells become the selection.
    const clip = X.copyCells(pic, SW, SH, sel);
    const pasted = X.pasteMarks(clip, SW, SH);
    const fresh = new Uint8ClampedArray(SW * SH * 4);
    for (const m of pasted.marks) X.paintRunsOnBytes(fresh, SW, SH, m.runs, m.colour, false);
    assert.deepEqual([...fresh], [...pic], 'PASTE gives back the copied pixels exactly');
    assert.equal(pasted.covered.size, 20);
    // LASSO: a square shape selects the cells whose centres are inside it, the same as a box.
    const lasso = X.polygonCells([[2, 2], [7, 2], [7, 6], [2, 6]], SW, SH);
    assert.deepEqual([...lasso.indexes].sort((a, b) => a - b), [...sel.indexes].sort((a, b) => a - b), 'a square lasso is the box');
    // The marching line goes round the outside only: a 5 x 4 box has 18 unit edges.
    assert.equal(X.cellEdges(sel).length / 4, 18, 'the outline of a 5 x 4 box is 18 unit edges');

    // A PASTE FLOATS: pasted in place over the original, then moved, the original is still there and the copy is beside it.
    const lay = (bytes, marks) => {
      const out = Uint8ClampedArray.from(bytes);
      for (const m of marks) X.paintRunsOnBytes(out, SW, SH, m.runs, m.colour, m.erase === true);
      return out;
    };
    const solid = (bytes) => {
      let n = 0;
      for (let i = 3; i < bytes.length; i += 4) n += bytes[i] === 255 ? 1 : 0;
      return n;
    };
    const base = Uint8ClampedArray.from(pic);
    const inPlace = lay(base, pasted.marks);
    assert.ok(X.floatIntact(inPlace, SW, SH, clip.cells), 'right after PASTE the float is intact');
    const slid = X.moveFloating(base, SW, SH, clip.cells, X.slideMap(6, 0));
    const afterSlide = lay(inPlace, slid.marks);
    assert.equal(solid(afterSlide), 40, 'moving a paste made in place leaves the original and the copy: 40 pixels');
    for (const { x, y, colour } of clip.cells) {
      assert.equal(X.pixelHex(afterSlide, SW, x, y), colour, 'the original is still there under where the paste was');
      if (x + 6 < SW) assert.equal(X.pixelHex(afterSlide, SW, x + 6, y), colour, 'the copy is 6 pixels along');
    }
    // Moved past the edge and back, nothing is lost.
    const offEdge = X.moveFloating(base, SW, SH, slid.cells, X.slideMap(10, 0));
    const backIn = X.moveFloating(base, SW, SH, offEdge.cells, X.slideMap(-10, 0));
    const roundTrip = lay(lay(afterSlide, offEdge.marks), backIn.marks);
    assert.deepEqual([...roundTrip], [...afterSlide], 'a float moved off the edge and back comes back whole');
    // Taken away (DELETE on a float), the layer is as it was before the paste.
    const away = X.moveFloating(base, SW, SH, slid.cells, null);
    assert.deepEqual([...lay(afterSlide, away.marks)], [...base], 'DELETE on a floating paste puts the layer back as it was');
    // Something drawn over the float: it is no longer intact, so it lands for good.
    const drawnOver = Uint8ClampedArray.from(afterSlide);
    const c0 = slid.cells.find((c) => c.x < SW);
    X.paintRunsOnBytes(drawnOver, SW, SH, [c0.y, c0.x, c0.x], '#123456', false);
    assert.equal(X.floatIntact(drawnOver, SW, SH, slid.cells), false, 'a float drawn over is no longer floating');
  }

  // ── push 3: SYMMETRY, TILED, SHADE, DITHER ─────────────────────────────────────────────────
  {
    const W = 32;
    const H = 24;
    const has = (set, x, y) => set.has(x, y);
    const lay = (bytes, marks, w, h) => {
      const out = Uint8ClampedArray.from(bytes);
      for (const m of marks) X.paintRunsOnBytes(out, w, h, m.runs, m.colour, m.erase === true);
      return out;
    };
    // SYMMETRY X with the axis in the middle: a stroke on the left gets a mirror-exact twin on the right.
    const strokeL = X.strokeDabs([{ x: 3.4, y: 2.2 }, { x: 11.8, y: 9.6 }, { x: 5.1, y: 18.7 }], { size: 1, shape: 'square', perfect: true });
    const alone = X.placeCells(strokeL, W, H, X.PLAIN_PLACEMENT);
    const twinned = X.placeCells(strokeL, W, H, { symmetry: 'x', axisX2: W, axisY2: H, tiled: false });
    assert.equal(twinned.size, alone.size * 2, 'SYMMETRY X doubles a stroke kept to the left half');
    for (const index of alone.indexes) {
      const y = Math.floor(index / W);
      const x = index - y * W;
      assert.ok(has(twinned, W - 1 - x, y), `SYMMETRY X: the twin of ${x},${y} is at ${W - 1 - x},${y}`);
    }
    for (const index of twinned.indexes) {
      const y = Math.floor(index / W);
      const x = index - y * W;
      assert.ok(has(twinned, W - 1 - x, y), `SYMMETRY X: ${x},${y} has its twin`);
    }
    // A moved axis through the middle of pixel 7 (doubled: 15): pixel 7 is its own twin, 4 pairs with 10.
    const moved = X.placeCells([[7, 3], [4, 3]], W, H, { symmetry: 'x', axisX2: 15, axisY2: H, tiled: false });
    assert.deepEqual([...moved.indexes].sort((a, b) => a - b), [3 * W + 4, 3 * W + 7, 3 * W + 10], 'a moved axis mirrors about itself');
    // BOTH gives four, Y mirrors top to bottom.
    const four = X.placeCells([[1, 2]], W, H, { symmetry: 'both', axisX2: W, axisY2: H, tiled: false });
    assert.ok(four.size === 4 && has(four, 1, 2) && has(four, W - 2, 2) && has(four, 1, H - 3) && has(four, W - 2, H - 3), 'BOTH lays the four twins');
    // With a selection, the mark and its twin both stay inside it: a box on the left keeps the original, drops the twin outside.
    const leftBox = X.rectCells(0, 0, 9, 9, W, H);
    const inBox = X.clipCells(X.placeCells([[2, 2], [5, 3]], W, H, { symmetry: 'x', axisX2: W, axisY2: H, tiled: false }), leftBox);
    assert.deepEqual([...inBox.indexes].sort((a, b) => a - b), [2 * W + 2, 3 * W + 5], 'with a selection, neither the mark nor its twin paints outside it');
    const bothBox = X.rectCells(0, 0, W - 1, 4, W, H);
    const kept = X.clipCells(X.placeCells([[2, 2]], W, H, { symmetry: 'both', axisX2: W, axisY2: H, tiled: false }), bothBox);
    assert.ok(kept.size === 2 && has(kept, 2, 2) && has(kept, W - 3, 2), 'BOTH inside a strip keeps the two twins in it, drops the two below');
    assert.equal(X.clipCells(inBox, null), inBox, 'no selection keeps every cell');
    // TILED: a stroke across the right edge comes back in on the left; untiled it stops at the edge.
    const across = X.strokeDabs([{ x: W - 2.5, y: 5.5 }, { x: W + 1.5, y: 5.5 }], { size: 1, shape: 'square', perfect: true });
    const wrapped = X.placeCells(across, W, H, { ...X.PLAIN_PLACEMENT, tiled: true });
    assert.deepEqual([...wrapped.indexes].sort((a, b) => a - b), [5 * W, 5 * W + 1, 5 * W + W - 3, 5 * W + W - 2, 5 * W + W - 1], 'TILED wraps a stroke across the edge');
    const clipped = X.placeCells(across, W, H, X.PLAIN_PLACEMENT);
    assert.equal(clipped.size, 3, 'without TILED a stroke stops at the edge');
    const wrapUp = X.placeCells([[3, -1]], W, H, { ...X.PLAIN_PLACEMENT, tiled: true });
    assert.ok(has(wrapUp, 3, H - 1), 'TILED wraps off the top to the bottom');

    // SHADE: one pass moves each pixel exactly one swatch along the strip; off-strip and end colours stay.
    const strip = ['#101010', '#404040', '#808080', '#c0c0c0'];
    const shadeBytes = new Uint8ClampedArray(W * H * 4);
    X.paintRunsOnBytes(shadeBytes, W, H, [0, 0, 0], '#101010', false);
    X.paintRunsOnBytes(shadeBytes, W, H, [0, 1, 1], '#404040', false);
    X.paintRunsOnBytes(shadeBytes, W, H, [0, 2, 2], '#c0c0c0', false);
    X.paintRunsOnBytes(shadeBytes, W, H, [0, 3, 3], '#ff0000', false);
    const row = new X.CellSet(W, H);
    for (let x = 0; x < 6; x += 1) row.add(x, 0);
    const shaded = lay(shadeBytes, X.shadeMarks(shadeBytes, W, row, strip, 1), W, H);
    const hex = (bytes, x, y) => X.pixelHex(bytes, W, x, y);
    assert.deepEqual([hex(shaded, 0, 0), hex(shaded, 1, 0), hex(shaded, 2, 0), hex(shaded, 3, 0), hex(shaded, 4, 0)], ['#404040', '#808080', '#c0c0c0', '#ff0000', null], 'SHADE moves exactly one swatch, leaves the end, other colours and clear');
    const back = lay(shaded, X.shadeMarks(shaded, W, row, strip, -1), W, H);
    assert.deepEqual([hex(back, 0, 0), hex(back, 1, 0), hex(back, 2, 0)], ['#101010', '#404040', '#808080'], 'SHADE the other way steps back exactly one swatch');

    // DITHER 50%: an exact checkerboard of MAIN and SECOND; the others hit their share.
    const all = X.allCells(8, 8);
    const half = X.ditherMarks(all, '50', 8, '#000000', '#ffffff');
    const dBytes = lay(new Uint8ClampedArray(8 * 8 * 4), half, 8, 8);
    for (let y = 0; y < 8; y += 1) for (let x = 0; x < 8; x += 1) assert.equal(X.pixelHex(dBytes, 8, x, y), (x + y) % 2 === 0 ? '#000000' : '#ffffff', `DITHER 50% at ${x},${y}`);
    const share = (pattern, mix) => {
      const marks = X.ditherMarks(all, pattern, mix, '#000000', '#ffffff');
      const m = marks.find((mark) => mark.colour === '#000000');
      if (m === undefined) return 0;
      let n = 0;
      for (let i = 0; i + 2 < m.runs.length; i += 3) n += m.runs[i + 2] - m.runs[i + 1] + 1;
      return n;
    };
    assert.deepEqual([share('25', 0), share('50', 0), share('75', 0), share('checker', 0), share('bayer', 4), share('bayer', 12)], [16, 32, 48, 32, 16, 48], 'DITHER 25/50/75/CHECKER/BAYER take their share of MAIN');
    assert.ok(X.ditherMain('checker', 0, 0, 0) && X.ditherMain('checker', 0, 1, 1) && !X.ditherMain('checker', 0, 2, 0), 'CHECKER is a 2-pixel checker');
  }

  // ── push 4: export's exact colours, the sprite sheet, the switch's size rule, the hard pixel copy ──
  {
    // A picture with 40 colours (and some clear pixels): the GIF frame keeps every one exactly.
    const w = 20;
    const h = 10;
    const px = new Uint8ClampedArray(w * h * 4);
    // 20 pairs of close shades (2 apart), as a pixel palette's ramps have: the old reduction merged such neighbours.
    const colours = Array.from({ length: 40 }, (_, i) => { const k = i % 20; const d = i < 20 ? 0 : 2; return [(k * 37 + d) % 256, (k * 91 + 13 + d) % 256, (k * 53 + 101 + d) % 256]; });
    for (let i = 0; i < w * h; i += 1) {
      const c = colours[i % 40];
      px.set([c[0], c[1], c[2], i % 17 === 0 ? 0 : 255], i * 4);
    }
    const solidFrame = E.exactGifFrame(px, false);
    assert.ok(solidFrame !== null, 'a 40-colour picture fits a GIF frame exactly');
    for (let i = 0; i < w * h; i += 1) assert.deepEqual(solidFrame.palette[solidFrame.index[i]], [px[i * 4], px[i * 4 + 1], px[i * 4 + 2]], `GIF pixel ${i} keeps its exact colour`);
    assert.equal(solidFrame.transparentIndex, null);
    const clearFrame = E.exactGifFrame(px, true);
    let clearOk = true;
    for (let i = 0; i < w * h; i += 1) {
      const isClear = px[i * 4 + 3] < 128;
      if (isClear !== (clearFrame.index[i] === clearFrame.transparentIndex)) clearOk = false;
      if (!isClear && clearFrame.palette[clearFrame.index[i]].join() !== [px[i * 4], px[i * 4 + 1], px[i * 4 + 2]].join()) clearOk = false;
    }
    assert.ok(clearOk && clearFrame.palette.length === 41, `see-through GIF: clear pixels take the one see-through index, the 40 colours stay exact (${clearFrame.palette.length})`);
    // What the export did before push 4 (gifenc's quantize in rgb565) shifts these colours: the exact path is what keeps them.
    const gif = require('../node_modules/gifenc/dist/gifenc.js');
    const oldPalette = gif.quantize(px, 256);
    const oldIndex = gif.applyPalette(px, oldPalette);
    let shifted = 0;
    for (let i = 0; i < w * h; i += 1) if (px[i * 4 + 3] === 255 && oldPalette[oldIndex[i]].slice(0, 3).join() !== [px[i * 4], px[i * 4 + 1], px[i * 4 + 2]].join()) shifted += 1;
    assert.ok(shifted > 0, 'the old quantize path shifts colours of this picture (so the check above would catch it)');
    const busy = new Uint8ClampedArray(300 * 4);
    for (let i = 0; i < 300; i += 1) busy.set([i % 256, Math.floor(i / 256), 7, 255], i * 4);
    assert.equal(E.exactGifFrame(busy, false), null, 'more than 256 colours falls back to the reduction');
    // The fallback, see-through (code review): reduced with alpha (rgba4444, one-bit), the clear pixels keep a see-through entry, as the
    // worker asks gifenc; plain rgb565 (the old fallback) turns them solid.
    const busyClear = new Uint8ClampedArray(400 * 4);
    busyClear.set(busy);
    const reduced = gif.quantize(busyClear, 256, { format: 'rgba4444', oneBitAlpha: true });
    const reducedIndex = gif.applyPalette(busyClear, reduced, 'rgba4444');
    const clearEntry = reduced.findIndex((entry) => entry[3] === 0);
    let clearKept = clearEntry >= 0;
    for (let i = 300; i < 400; i += 1) if (reducedIndex[i] !== clearEntry) clearKept = false;
    for (let i = 0; i < 300; i += 1) if (reducedIndex[i] === clearEntry) clearKept = false;
    assert.ok(clearKept, `over 256 colours and see-through, the 100 clear pixels take the see-through entry and no solid one does (entry ${clearEntry})`);
    const plain = gif.quantize(busyClear, 256);
    assert.ok(plain.every((entry) => entry.length === 3), 'the old rgb565 fallback has no see-through entry at all (so the check above would catch it)');

    // The sprite sheet: 5 frames of 16 x 8 at 2x lie 3 across, 2 down, and the JSON says so.
    const lay5 = E.sheetLayout(5, 32, 16);
    assert.deepEqual([lay5.columns, lay5.rows, lay5.width, lay5.height], [3, 2, 96, 32]);
    assert.deepEqual(lay5.rects[4], { x: 32, y: 16, w: 32, h: 16 });
    const json = JSON.parse(E.sheetJson('walk', 'walk.png', lay5.rects, E.runDurations([1, 2, 1, 1, 7], 12), lay5, 2));
    const entries = Object.values(json.frames);
    assert.equal(entries.length, 5);
    entries.forEach((entry, i) => assert.deepEqual(entry.frame, lay5.rects[i], `sheet JSON frame ${i} matches its place`));
    assert.deepEqual(json.meta.size, { w: 96, h: 32 });
    assert.equal(json.meta.image, 'walk.png');
    assert.equal(entries.reduce((sum, entry) => sum + entry.duration, 0), 1000, '12 frames at 12 fps last exactly a second in all');

    // The switch: up to 512 just switches, to 2048 asks, beyond only copies.
    assert.deepEqual([E.switchRule(512, 512), E.switchRule(513, 8), E.switchRule(1920, 1080), E.switchRule(2048, 2048), E.switchRule(2049, 8)], ['switch', 'ask', 'ask', 'ask', 'copy']);
    assert.deepEqual(E.copySize(1920, 1080, 4), { width: 480, height: 270 });

    // The hard copy: 4 x 4 blocks of one colour each shrink to exactly those colours; half-see-through edges become clear or solid.
    const bw = 16;
    const big = new Uint8ClampedArray(bw * bw * 4);
    const block = (bx, by) => [bx * 60, by * 60, 200, 255];
    for (let y = 0; y < bw; y += 1) for (let x = 0; x < bw; x += 1) big.set(block(Math.floor(x / 4), Math.floor(y / 4)), (y * bw + x) * 4);
    big.set([9, 9, 9, 100], (2 * bw + 2) * 4);
    big.set([9, 9, 9, 200], (6 * bw + 6) * 4);
    const small = E.shrinkHard(big, bw, bw, 4);
    assert.deepEqual([small.width, small.height], [4, 4]);
    for (let y = 0; y < 4; y += 1)
      for (let x = 0; x < 4; x += 1) {
        const got = Array.from(small.bytes.slice((y * 4 + x) * 4, (y * 4 + x) * 4 + 4));
        const want = x === 0 && y === 0 ? [0, 0, 0, 0] : x === 1 && y === 1 ? [9, 9, 9, 255] : block(x, y);
        assert.deepEqual(got, want, `the copy's pixel ${x},${y} is one old pixel, hard`);
      }
    // Kept as pixel marks, the copy replays to the same bytes.
    const again = new Uint8ClampedArray(4 * 4 * 4);
    for (const mark of E.planeMarks(small.bytes, 4, 4)) X.paintRunsOnBytes(again, 4, 4, mark.runs, mark.colour, false);
    assert.deepEqual(Array.from(again), Array.from(small.bytes), 'the copy as pixel marks replays byte for byte');
  }

  // ── OUTLINE ──────────────────────────────────────────────────────────────────────────────
  {
    const N = 9;
    const pic = new Uint8ClampedArray(N * N * 4);
    const put = (x, y, hex = '#000000') => X.paintRunsOnBytes(pic, N, N, [y, x, x], hex, false);
    // A 5x5 ring (a shape with a hole) from 2,2 to 6,6.
    for (const [x, y] of X.boxCells(2, 2, 6, 6, false)) put(x, y);
    const solid = (x, y) => pic[(y * N + x) * 4 + 3] === 255;
    const open = { inside: false, joined: false, tiled: false };
    const out = X.outlineCells(pic, N, N, null, open);
    for (const i of out.indexes) assert.ok(!solid(i % N, Math.floor(i / N)), 'an outline never covers the drawing');
    assert.equal(out.size, 20 + 8, 'outside, corners open: 20 cells round the ring and 8 round the hole');
    assert.ok(!out.has(1, 1), 'corners open leaves the corner out');
    assert.ok(out.has(3, 3), 'the hole is outlined too');
    const joined = X.outlineCells(pic, N, N, null, { ...open, joined: true });
    assert.equal(joined.size, 24 + 8, 'corners joined fills the four corners');
    assert.ok(joined.has(1, 1));
    const inner = X.outlineCells(pic, N, N, null, { ...open, inside: true });
    for (const i of inner.indexes) assert.ok(solid(i % N, Math.floor(i / N)), 'inside stays on the drawing');
    assert.equal(inner.size, 16, 'a 1-pixel ring is all edge');
    // Symmetrical drawing, symmetrical line.
    for (const set of [out, joined]) for (const i of set.indexes) {
      const x = i % N;
      const y = Math.floor(i / N);
      assert.ok(set.has(8 - x, y) && set.has(x, 8 - y), `the outline mirrors at ${x},${y}`);
    }
    // At the canvas edge it stays inside; TILED wraps it round.
    const edge = new Uint8ClampedArray(N * N * 4);
    X.paintRunsOnBytes(edge, N, N, [0, 0, 0], '#000000', false);
    const kept = X.outlineCells(edge, N, N, null, open);
    assert.deepEqual([...kept.indexes].sort((a, b) => a - b), [1, 9], 'in the corner: the two cells on the canvas');
    const round = X.outlineCells(edge, N, N, null, { ...open, tiled: true });
    assert.deepEqual([...round.indexes].sort((a, b) => a - b), [1, 8, 9, 72], 'TILED: the line comes round the other edges');
    // Nothing outside a selection changes; a selection of nothing but drawn pixels is outlined round.
    const left = X.rectCells(0, 0, 4, 8, N, N);
    for (const i of X.outlineCells(pic, N, N, left, open).indexes) assert.ok(left.indexes.has(i), 'outline stays in the selection');
    for (const i of X.outlineCells(pic, N, N, left, { ...open, inside: true }).indexes) assert.ok(left.indexes.has(i));
    const wand = X.bucketCells(pic, N, N, 2, 2, 0, true);
    assert.equal(wand.size, 16);
    assert.equal(X.outlineCells(pic, N, N, wand, open).size, 28, 'a wand selection of the shape is outlined round it');
    assert.equal(X.outlineCells(new Uint8ClampedArray(N * N * 4), N, N, null, open).size, 0, 'nothing drawn, nothing outlined');
  }

  // ── REPLACE COLOUR and HUE ────────────────────────────────────────────────────────────────
  {
    const pic = new Uint8ClampedArray(4 * 2 * 4);
    const colours = ['#000000', '#ffffff', '#ff0000', '#808080', '#123456', '#ff0000'];
    colours.forEach((c, i) => X.paintRunsOnBytes(pic, 4, 2, [Math.floor(i / 4), i % 4, i % 4], c, false));
    const lay = (marks) => {
      const out = Uint8ClampedArray.from(pic);
      for (const m of marks) X.paintRunsOnBytes(out, 4, 2, m.runs, m.colour, false);
      return out;
    };
    const rep = X.replaceMarks(pic, 4, 2, null, '#FF0000', '#00ff00');
    assert.equal(rep.count, 2);
    assert.equal(X.pixelHex(lay(rep.marks), 4, 2, 0), '#00ff00');
    assert.equal(X.pixelHex(lay(rep.marks), 4, 0, 0), '#000000', 'other colours stay');
    const only = X.replaceMarks(pic, 4, 2, X.rectCells(2, 0, 2, 0, 4, 2), '#ff0000', '#00ff00');
    assert.equal(only.count, 1, 'nothing outside a selection changes');
    assert.equal(X.pixelHex(lay(only.marks), 4, 1, 1), '#ff0000');
    // HUE: a full turn gives the same bytes, over many colours; greys stay grey; ends hold.
    const none = { hue: 0, strength: 0, lightness: 0 };
    for (let r = 0; r < 256; r += 15) for (let g = 0; g < 256; g += 15) for (let b = 0; b < 256; b += 15) {
      const hex = `#${[r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
      for (const hue of [0, 360, -360]) assert.equal(X.shiftColour(hex, { ...none, hue }), hex, `${hex} turned ${hue}`);
    }
    assert.deepEqual([...lay(X.shiftMarks(pic, 4, 2, null, { ...none, hue: 360 }).marks)], [...pic], 'hue 360 gives back the same bytes');
    for (const grey of ['#000000', '#ffffff', '#808080', '#010101', '#fefefe']) for (const hue of [37, 180, -90]) assert.equal(X.shiftColour(grey, { hue, strength: 100, lightness: 0 }), grey, `${grey} stays`);
    assert.equal(X.shiftColour('#ff0000', { ...none, hue: 120 }), '#00ff00');
    assert.equal(X.shiftColour('#ff0000', { ...none, hue: -120 }), '#0000ff');
    assert.equal(X.shiftColour('#ff0000', { ...none, strength: -100 }), '#808080');
    assert.equal(X.shiftColour('#ff0000', { ...none, lightness: 100 }), '#ffffff');
    assert.equal(X.shiftColour('#ff0000', { ...none, lightness: -100 }), '#000000');
    assert.equal(X.shiftColour('#000000', { ...none, lightness: 50 }), '#808080');
    const turned = X.shiftMarks(pic, 4, 2, X.rectCells(2, 0, 2, 0, 4, 2), { ...none, hue: 120 });
    assert.equal(turned.count, 1, 'only the selected pixel turns');
    const empty = new Uint8ClampedArray(4 * 2 * 4);
    assert.equal(X.shiftMarks(empty, 4, 2, null, { ...none, hue: 90 }).count, 0, 'no new pixels from clear ones');
  }

  await effectsOnTheEngine();

  // ── NEW > PIXEL's form: a square key fills WIDE and TALL and is lit; typing a side unlights it (coordinator-1206) ──
  const squared = X.chooseSquare(32);
  assert.deepEqual(squared, { width: 32, height: 32, square: 32 }, 'pressing [ 32 ] makes WIDE and TALL 32 and lights it');
  const typed = X.typeSide(squared, 'width', 40);
  assert.deepEqual(typed, { width: 40, height: 32, square: null }, 'typing WIDE keeps TALL and unlights the square key');
  assert.equal(X.typeSide(squared, 'height', 9999).height, X.MAX_PIXEL_SIDE, 'a typed side stays at most 512');

  console.log(`PASS check-animate-pixel: lines, pixel perfect, brushes, solid pixels, shapes, bucket, whole-step zoom, save/load bytes, exact GIF colours, sheet JSON, the switch rule, the hard copy, outline, replace colour, hue and lightness (each one undo), ${compared} slot sizes against npm run art`);
})().catch((error) => {
  console.error(`FAIL check-animate-pixel: ${error.message}`);
  if (process.env.STACK) console.error(error.stack);
  process.exit(1);
});
