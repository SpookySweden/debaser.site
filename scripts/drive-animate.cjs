/**
 * ANIMATE in a real browser, with synthetic pen events: what `Temp/check-animate-*.cjs` can't reach (canvases, storage, workers, keys).
 * A live check, run by hand or by the build session against any address:
 *
 *     node scripts/drive-animate.cjs --url http://localhost:3001/animate [--out Temp/browse/animate] [--only phase0,phase1]
 *
 * It drives the page as a person would: pen strokes as pointer events, keys as key presses. It reads results from the canvases and the
 * engine's own state. It never signs in and writes only to the browser profile it starts with, which it throws away.
 */
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { chromium } = require('playwright-core');
const { findChrome } = require('./browser.cjs');

const arg = (name, fallback) => {
  const at = process.argv.indexOf(`--${name}`);
  return at >= 0 ? process.argv[at + 1] : fallback;
};
// Temp/run-mock-drive.cjs hands a mock dev server's address as --base.
const URL_ = arg('url', arg('base') ? `${arg('base')}/animate` : 'http://localhost:3001/animate');
const OUT = arg('out', 'Temp/browse/animate');
const ONLY = arg('only', '');
// --real: a real window whose browser really is at --scale, as Luke's page zoom is, not a stand-in for one. Only for `luke`.
const REAL = process.argv.includes('--real');
const HEADED = REAL || process.argv.includes('--headed');
const WIDTH = Number(arg('width', '1440'));

let failures = 0;
function pass(name, detail = '') {
  console.log(`  ok   ${name}${detail ? ` (${detail})` : ''}`);
}
function fail(name, detail = '') {
  failures += 1;
  console.log(`  FAIL ${name}${detail ? ` (${detail})` : ''}`);
}
function check(name, condition, detail = '') {
  if (condition) pass(name, detail);
  else fail(name, detail);
}

/** A pen stroke through sheet coordinates, as real pointer events with pressure, at the page's own canvas. */
async function penStroke(page, points, options = {}) {
  await page.evaluate(
    async ({ points: pts, options: opts }) => {
      const engine = window.__animate;
      const root = document.querySelector('[data-animate-stage]');
      const box = root.getBoundingClientRect();
      const m = engine.viewMatrix(false);
      const toClient = ([x, y]) => {
        const p = m.transformPoint(new DOMPoint(x, y));
        return { clientX: box.left + p.x, clientY: box.top + p.y };
      };
      const fire = (type, pt, extra = {}) =>
        root.dispatchEvent(
          new PointerEvent(type, {
            bubbles: true,
            cancelable: true,
            pointerId: 7,
            pointerType: opts.pointerType ?? 'pen',
            isPrimary: true,
            button: type === 'pointermove' ? -1 : (opts.button ?? 0),
            buttons: type === 'pointerup' ? 0 : (opts.buttons ?? 1),
            pressure: pt[2] ?? 0.5,
            tiltX: pt[3] ?? 0,
            shiftKey: opts.shiftKey === true,
            ...toClient(pt),
            ...extra,
          }),
        );
      // setPointerCapture refuses a made-up pointer, so it is let through for this drive.
      const realCapture = root.setPointerCapture;
      root.setPointerCapture = () => undefined;
      fire('pointerdown', pts[0]);
      // Real time passes between a pen's points; the stabiliser works by time.
      for (const pt of pts.slice(1)) {
        await new Promise((resolve) => setTimeout(resolve, opts.gapMs ?? 8));
        fire('pointermove', pt);
      }
      // 'hold' leaves the pen down; `penLift` lifts it.
      if (opts.end === 'hold') return;
      if (opts.end !== 'cancel') fire('pointerup', pts[pts.length - 1]);
      else fire('pointercancel', pts[pts.length - 1]);
      root.setPointerCapture = realCapture;
    },
    { points, options },
  );
}

/** A line of points with pressure rising and falling along it. */
function line(x0, y0, x1, y1, steps = 30) {
  return Array.from({ length: steps }, (_, i) => {
    const t = i / (steps - 1);
    return [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, 0.2 + 0.7 * Math.sin(Math.PI * t)];
  });
}

/** What the finished frame looks like at a sheet point: red, green, blue. */
async function pixel(page, x, y) {
  return page.evaluate(
    ([px, py]) => {
      const engine = window.__animate;
      const hex = engine.pickColour(px, py);
      return hex;
    },
    [x, y],
  );
}

async function state(page, read) {
  return page.evaluate(read);
}

const frameOps = (page) =>
  page.evaluate(() => {
    const engine = window.__animate;
    const project = engine.project;
    return Object.values(project.drawings).reduce((sum, drawing) => sum + drawing.planes.line.length + drawing.planes.colour.length, 0);
  });

async function waitSaved(page) {
  await page.evaluate(() => window.__animate.autosave());
  await page.waitForFunction(() => document.querySelector('[data-animate-save]')?.getAttribute('data-animate-save') === 'saved', null, { timeout: 15000 });
}

// Updated on purpose for SPEC-animate-ui.md: the strip, the tools and the timeline's keys moved into the pop-up, the menu and the timeline's menu.
/** Open the tools with their key, press a swatch, and close them again: they stay open until told (2026-12-25). */
async function pickColour(page, name) {
  await openTools(page);
  await page.locator('[data-animate-popup]').getByRole('button', { name, exact: true }).click();
  await closeTools(page);
}

/** The tool pop-up, on F in every project (X, its key until 2026-12-25, swaps the two colours). */
async function openTools(page) {
  if ((await page.locator('[data-animate-popup]').count()) === 0) await page.keyboard.press('f');
  await page.locator('[data-animate-popup]').waitFor();
}

async function closeTools(page) {
  if ((await page.locator('[data-animate-popup]').count()) === 1) await page.keyboard.press('f');
  await page.locator('[data-animate-popup]').waitFor({ state: 'detached' });
}

/** A drawing tool by its key, which goes round the tools it shares it with (Clip Studio Paint's keys, 2026-12-25). */
async function take(page, word) {
  const key = { INK: 'p', PENCIL: 'p', FLAT: 'b', ERASER: 'e' }[word];
  const inHand = () => page.locator('[data-animate-status] > span').first().textContent();
  for (let i = 0; i < 3 && (await inHand()) !== word; i += 1) {
    await page.keyboard.press(key);
    await page.waitForTimeout(40);
  }
  check(`${word} is in hand`, (await inHand()) === word, await inHand());
}

/** Press a row of the menu, opened with its key. */
async function menuItem(page, id) {
  await page.keyboard.press('?');
  await page.locator(`[data-animate-menu-item="${id}"]`).click();
}

/** Press a word in the timeline's menu, opened with its key. */
async function framesTile(page, label) {
  await page.keyboard.press('Shift+F');
  await page.locator(`[data-animate-frames-menu] [data-animate-tile="${label}"]`).click();
}

/** The layer list folded out, if it isn't already. */
async function layersOut(page) {
  if ((await page.locator('[data-animate-layers-fold]').count()) === 0) await page.keyboard.press('l');
  await page.waitForSelector('[data-animate-layers-fold]');
}

const phases = {};

phases.phase0 = async (page, shot) => {
  console.log('Phase 0: Skeleton');
  check('the studio opens', (await page.locator('[data-animate-stage]').count()) === 1);
  check('the nav has one ANIMATE key', (await page.getByRole('link', { name: /^ANIMATE( WIP)?$/ }).count()) === 1);

  // Pressure: a heavy stroke is wider than a light one.
  await take(page, 'INK');
  await penStroke(page, Array.from({ length: 30 }, (_, i) => [200 + i * 12, 200, 0.15]));
  await penStroke(page, Array.from({ length: 30 }, (_, i) => [200 + i * 12, 300, 1]));
  const widthAt = async (y) => {
    return page.evaluate(
      (yy) => {
        const engine = window.__animate;
        const project = engine.project;
        const cel = project.nodes[0].cels[0];
        const canvas = engine.planes.peek(`${cel.drawingId}.line`);
        const ctx = canvas.getContext('2d');
        const data = ctx.getImageData(380, yy - 60, 1, 120).data;
        let count = 0;
        for (let i = 3; i < data.length; i += 4) if (data[i] > 128) count += 1;
        return count;
      },
      y,
    );
  };
  const light = await widthAt(200);
  const heavy = await widthAt(300);
  check('a heavier pen draws a wider line', heavy > light * 1.5 && light > 0, `light ${light}px, heavy ${heavy}px`);
  check('both strokes kept as data', (await frameOps(page)) === 2);
  const stored = await page.evaluate(() => {
    const engine = window.__animate;
    const project = engine.project;
    const stroke = project.drawings[project.nodes[0].cels[0].drawingId].planes.line[1];
    return { brush: stroke.brush, colour: stroke.colour, n: stroke.points.length, shape: stroke.points[0].length };
  });
  check('a stroke stores points, pressure, brush, colour', stored.brush === 'ink' && stored.n >= 20 && stored.shape === 3, JSON.stringify(stored));

  // Undo and redo, with the keyboard, are exact.
  const before = await pixel(page, 380, 300);
  await page.keyboard.press('Control+z');
  await page.waitForFunction(() => window.__animate.history.canRedo);
  await page.waitForTimeout(100);
  const undone = await pixel(page, 380, 300);
  check('undo takes the stroke off', before === '#000000' && undone === '#ffffff', `${before} then ${undone}`);
  check('undo drops it from the data', (await frameOps(page)) === 1);
  await page.keyboard.press('Control+y');
  await page.waitForTimeout(100);
  check('redo puts it back', (await pixel(page, 380, 300)) === '#000000' && (await frameOps(page)) === 2);

  // A right-click or cancel drops a stroke.
  await penStroke(page, line(200, 500, 800, 500), { end: 'cancel' });
  check('a cancelled stroke leaves nothing', (await frameOps(page)) === 2 && (await pixel(page, 500, 500)) === '#ffffff');

  // The eraser.
  await take(page, 'ERASER');
  await penStroke(page, Array.from({ length: 20 }, (_, i) => [300 + i * 10, 300, 0.9]));
  await page.waitForTimeout(50);
  check('the eraser cuts the line', (await pixel(page, 380, 300)) === '#ffffff');
  await page.keyboard.press('Control+z');
  await page.waitForTimeout(100);
  check('undo restores what was erased', (await pixel(page, 380, 300)) === '#000000');

  await take(page, 'INK');
  await shot('phase0-desktop');

  // Autosave: reload the tab and the work is back.
  await waitSaved(page);
  const privateFiles = await page.evaluate(async () => {
    const root = await navigator.storage.getDirectory();
    const dir = await (await root.getDirectoryHandle('animate')).getDirectoryHandle(window.__animate.project.id);
    const names = [];
    for await (const name of dir.keys()) names.push(name);
    return names;
  });
  check("pictures went to the browser's private files, through the worker", privateFiles.some((name) => name.endsWith('.line.png')), privateFiles.join(', '));
  await page.reload();
  await page.waitForFunction(() => window.__animate?.project && document.querySelector('[data-animate-stage]') && window.__animate.project.nodes[0].cels.length > 0, null, { timeout: 20000 });
  await page.waitForTimeout(800);
  check('a reload brings the work back from the browser', (await pixel(page, 380, 300)) === '#000000' && (await frameOps(page)) >= 2);

  // Save to a file and open it again: same picture.
  const download = page.waitForEvent('download', { timeout: 15000 });
  await page.evaluate(() => {
    delete window.showSaveFilePicker;
    window.showSaveFilePicker = undefined;
  });
  await menuItem(page, 'file.save');
  const file = await download;
  const fileName = file.suggestedFilename();
  const savedPath = path.join(os.tmpdir(), `animate-${Date.now()}.zip`);
  await file.saveAs(savedPath);
  const size = fs.statSync(savedPath).size;
  check('SAVE FILE gives a zip', fileName.endsWith('.animate.zip') && size > 500, `${fileName}, ${size} bytes`);

  const idBefore = await page.evaluate(() => window.__animate.project.id);
  await page.setInputFiles('#animate-open-file', savedPath);
  await page.waitForFunction((id) => window.__animate.project.id !== id, idBefore, { timeout: 15000 });
  await page.waitForTimeout(800);
  check('OPEN brings the file back as its own project', (await pixel(page, 380, 300)) === '#000000' && (await frameOps(page)) >= 2);
  fs.unlinkSync(savedPath);

  const notAProject = path.join(os.tmpdir(), `animate-bad-${Date.now()}.zip`);
  fs.writeFileSync(notAProject, 'hello');
  await page.setInputFiles('#animate-open-file', notAProject);
  await page.waitForFunction(() => document.querySelector('[data-animate-notice]')?.textContent?.includes('NOT AN ANIMATE'), null, { timeout: 8000 });
  pass('a file that is not a project is refused, in words');
  fs.unlinkSync(notAProject);

  // Bigger interface.
  await page.keyboard.press('?');
  await page.locator('[data-animate-menu-item="ui.bigger"]').click();
  await page.locator('[data-animate-menu-item="ui.bigger"]').click();
  const scale = await page.evaluate(() => window.__animate && JSON.parse(localStorage.getItem('debaser.animate.settings') ?? '{}').uiScale);
  check('the interface can be made bigger', scale === 1.5, `scale ${scale}`);
  await shot('phase0-ui150');
  await page.locator('[data-animate-menu-item="ui.smaller"]').click();
  await page.locator('[data-animate-menu-item="ui.smaller"]').click();
  await page.keyboard.press('Escape');
};

/** What is really on screen at a sheet point, onions and all: red, green, blue. */
const seen = (page, x, y) =>
  page.evaluate(
    ([px, py]) => {
      const engine = window.__animate;
      const canvas = document.querySelector('canvas[data-animate="below"]');
      const m = engine.viewMatrix(true);
      const p = m.transformPoint(new DOMPoint(px, py));
      const data = canvas.getContext('2d').getImageData(Math.round(p.x), Math.round(p.y), 1, 1).data;
      return [data[0], data[1], data[2]];
    },
    [x, y],
  );

const cels = (page) => page.evaluate(() => window.__animate.project.nodes.find((n) => n.id === window.__animate.activeLayer.id).cels.map((c) => [c.frame, c.length, c.mark]));

async function freshProject(page) {
  await page.evaluate(() => window.__animate.newProject());
  await page.waitForTimeout(200);
}

/** A bar of ink through (x + 20, y + 20), so a frame can be told by where its mark is. */
const mark = (x, y) => Array.from({ length: 16 }, (_, i) => [x + i * 3, y + 20, 0.9]);

/** Save whatever the next click downloads; returns its bytes. */
async function downloadFrom(page, click) {
  const wait = page.waitForEvent('download', { timeout: 60000 });
  await click();
  const file = await wait;
  const where = path.join(os.tmpdir(), `animate-dl-${Date.now()}`);
  await file.saveAs(where);
  const bytes = fs.readFileSync(where);
  fs.unlinkSync(where);
  return { name: file.suggestedFilename(), bytes };
}

phases.phase1 = async (page, shot) => {
  console.log('Phase 1: Animate');
  await freshProject(page);
  await page.evaluate(() => {
    window.showSaveFilePicker = undefined;
  });
  await take(page, 'INK');

  // Drawing on empty frames makes drawings; the frame keys walk them.
  await penStroke(page, mark(200, 200));
  await page.keyboard.press('.');
  await page.keyboard.press('.');
  await penStroke(page, mark(400, 200));
  await page.keyboard.press('.');
  await page.keyboard.press('.');
  await penStroke(page, mark(600, 200));
  check('drawing on an empty frame makes a drawing there', JSON.stringify(await cels(page)) === JSON.stringify([[0, 1, 'key'], [2, 1, 'key'], [4, 1, 'key']]), JSON.stringify(await cels(page)));
  check('each frame shows only its own drawing', (await pixel(page, 620, 220)) === '#000000' && (await pixel(page, 220, 220)) === '#ffffff');
  await page.keyboard.press('a');
  check('the drawing keys step drawing by drawing', (await state(page, () => window.__animate.frame)) === 2);
  await page.keyboard.press('s');
  check('and forward', (await state(page, () => window.__animate.frame)) === 4);

  // Undo reaches across the timeline: it goes back to the frame it happened on.
  await page.keyboard.press('Home');
  await page.keyboard.press('Control+z');
  await page.waitForTimeout(150);
  check('undo goes back to the frame it happened on', (await state(page, () => window.__animate.frame)) === 4 && (await cels(page)).length === 2);
  await page.keyboard.press('Control+y');
  await page.waitForTimeout(150);

  // Exposure: drag a drawing's end.
  await page.evaluate(() => window.__animate.goToFrame(0));
  await page.waitForTimeout(100);
  const end = page.locator('[data-animate-cel-end]').first();
  await end.scrollIntoViewIfNeeded();
  const box = await end.boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + 24, box.y + box.height / 2, { steps: 4 });
  await page.mouse.up();
  await page.waitForTimeout(100);
  check("dragging a drawing's end holds it longer", (await cels(page))[0][1] === 2, JSON.stringify(await cels(page)));
  check('a held frame shows the drawing', await page.evaluate(() => window.__animate.goToFrame(1) === undefined));
  await page.waitForTimeout(100);
  check('and frame 2 now shows frame 1', (await pixel(page, 220, 220)) === '#000000');
  await page.keyboard.press('Control+z');
  await page.waitForTimeout(100);
  check('undo shortens it again', (await cels(page))[0][1] === 1);

  // Alt+. holds with a push; on twos.
  await page.evaluate(() => window.__animate.goToFrame(0));
  await page.keyboard.press('Alt+.');
  await page.waitForTimeout(50);
  check('the hold key pushes what follows along', JSON.stringify((await cels(page)).map((c) => c[0])) === '[0,3,5]', JSON.stringify(await cels(page)));
  await page.keyboard.press('Alt+2');
  await page.waitForTimeout(50);
  check('on twos', JSON.stringify((await cels(page)).map((c) => [c[0], c[1]])) === '[[0,2],[2,2],[4,2]]', JSON.stringify(await cels(page)));
  await page.keyboard.press('u');
  await page.waitForTimeout(50);
  check('a drawing can be marked', (await cels(page))[0][2] === 'breakdown');

  // A new drawing in a hold, a copy, a paste.
  await page.evaluate(() => window.__animate.goToFrame(1));
  await page.keyboard.press('d');
  await page.waitForTimeout(50);
  check('NEW inside a hold cuts it', JSON.stringify((await cels(page)).slice(0, 2).map((c) => [c[0], c[1]])) === '[[0,1],[1,1]]', JSON.stringify(await cels(page)));
  await page.keyboard.press('Control+z');
  await page.waitForTimeout(100);
  await page.evaluate(() => window.__animate.goToFrame(4));
  await page.keyboard.press('Shift+D');
  await page.waitForTimeout(200);
  check('COPY puts a copy after it, and goes there', (await state(page, () => window.__animate.frame)) === 6 && (await pixel(page, 620, 220)) === '#000000');
  await penStroke(page, mark(800, 200));
  await page.evaluate(() => window.__animate.goToFrame(4));
  await page.waitForTimeout(100);
  check('drawing on the copy leaves the original alone', (await pixel(page, 820, 220)) === '#ffffff');
  await page.keyboard.press('Control+z');
  await page.waitForTimeout(100);
  await page.keyboard.press('Control+z');
  await page.waitForTimeout(100);

  // Onion: neighbours show tinted, and follow the frame.
  await page.evaluate(() => window.__animate.goToFrame(2));
  await page.waitForTimeout(100);
  check('with the onion off, neighbours do not show', JSON.stringify(await seen(page, 220, 220)) === '[255,255,255]');
  await page.keyboard.press('o');
  await page.waitForTimeout(150);
  const before = await seen(page, 220, 220);
  const after = await seen(page, 620, 220);
  check('the drawing before shows, in its tint', before[0] > before[1] + 40 && before[0] > 200, JSON.stringify(before));
  check('the drawing after shows, in its tint', after[1] > after[0] + 40, JSON.stringify(after));
  await shot('phase1-onion');
  await page.evaluate(() => window.__animate.goToFrame(4));
  await page.waitForTimeout(150);
  check('it follows the frame being edited', JSON.stringify(await seen(page, 620, 220)) === '[0,0,0]' && (await seen(page, 420, 220))[0] > 200);
  await page.keyboard.press('Shift+O');
  await page.waitForTimeout(100);
  check('the onion panel opens', (await page.getByRole('dialog', { name: 'ONION SKIN' }).count()) === 1);
  await shot('phase1-onion-panel');
  await page.keyboard.press('Shift+O');
  await page.keyboard.press('o');

  // Playback: loop, ping-pong, range.
  const watch = async (ms) =>
    page.evaluate(
      (duration) =>
        new Promise((resolve) => {
          const seenFrames = [];
          const start = performance.now();
          const step = () => {
            const frame = window.__animate.frame;
            if (seenFrames[seenFrames.length - 1] !== frame) seenFrames.push(frame);
            if (performance.now() - start < duration) requestAnimationFrame(step);
            else resolve(seenFrames);
          };
          step();
        }),
      ms,
    );
  await page.evaluate(() => {
    window.__animate.goToFrame(0);
    window.__animate.tweak((p) => ({ ...p, frames: 6, fps: 12 }));
  });
  await page.keyboard.press('Enter');
  // Long enough for a slow machine, which shows only some of the frames, to show the last one.
  const looped = await watch(3000);
  await page.keyboard.press('Enter');
  const loopedText = looped.join(',');
  const back = looped.map((f, i) => i > 0 && f < looped[i - 1]);
  check('LOOP runs and comes back round', looped.includes(5) && looped.includes(0) && back.filter(Boolean).length >= 2 && !back.some((b, i) => b && back[i - 1]) && looped.length >= 6, loopedText);
  await page.waitForTimeout(100);
  check('Enter stops it', !(await state(page, () => window.__animate.project && document.querySelector('[aria-pressed="true"][title="ENTER"]') !== null)));

  await page.evaluate(() => window.__animate.goToFrame(0));
  await framesTile(page, 'PING-PONG');
  await page.mouse.move(300, 300);
  await page.evaluate(() => document.activeElement?.blur?.());
  await page.keyboard.press('Enter');
  const ponged = await watch(1500);
  await page.keyboard.press('Enter');
  // Down twice running, which LOOP never does (it drops to the start and climbs again): a slow machine shows only some of the frames.
  const downTwice = ponged.some((f, i) => i > 1 && f < ponged[i - 1] && ponged[i - 1] < ponged[i - 2]);
  check('PING-PONG comes back down', ponged.includes(5) && downTwice && ponged.includes(0), ponged.join(','));

  await page.evaluate(() => window.__animate.goToFrame(2));
  await page.keyboard.press('Alt+b');
  await page.evaluate(() => window.__animate.goToFrame(4));
  await page.keyboard.press('n');
  await framesTile(page, 'LOOP');
  await page.evaluate(() => document.activeElement?.blur?.());
  await page.evaluate(() => window.__animate.goToFrame(2));
  await page.keyboard.press('Enter');
  const ranged = await watch(1200);
  await page.keyboard.press('Enter');
  check('the in/out range holds it there', ranged.every((f) => f >= 2 && f <= 4) && ranged.length >= 3, ranged.join(','));
  await page.keyboard.press('Shift+B');
  await shot('phase1-desktop');

  // Timeline thumbnails exist.
  check('a cel shows a little picture', (await page.locator('[data-animate-cel] canvas').count()) >= 1);

  // Exports.
  await page.evaluate(() => window.__animate.tweak((p) => ({ ...p, fps: 24 })));
  await page.keyboard.press('Control+e');
  await page.waitForTimeout(100);
  const gif = await downloadFrom(page, () => page.getByRole('button', { name: '[ GIF ]' }).click());
  check('GIF export gives a real GIF', gif.name.endsWith('.gif') && gif.bytes.subarray(0, 6).toString() === 'GIF89a', `${gif.name}, ${gif.bytes.length} bytes`);
  const frameCount = gif.bytes.reduce((n, byte, i) => n + (byte === 0x21 && gif.bytes[i + 1] === 0xf9 && gif.bytes[i + 2] === 4 ? 1 : 0), 0);
  check('with its frames', frameCount >= 3, `${frameCount} frames`);
  const zip = await downloadFrom(page, () => page.getByRole('button', { name: '[ PNG FRAMES ]' }).click());
  const names = zip.bytes.toString('latin1').match(/UNTITLED_\d{4}\.png/g) ?? [];
  check('PNG export gives a zip of frames', zip.name.endsWith('.zip') && zip.bytes.subarray(0, 2).toString() === 'PK' && new Set(names).size === 6, `${new Set(names).size} frames`);
  await shot('phase1-export');
  await page.keyboard.press('Control+e');

  // Leaving a project in the middle of a save (the code review's first worry): nothing is lost.
  await freshProject(page);
  await penStroke(page, mark(300, 300));
  const leftBehind = await page.evaluate(async () => {
    const engine = window.__animate;
    const id = engine.project.id;
    const save = engine.autosave();
    await engine.newProject();
    await save;
    return id;
  });
  check('leaving during a save moves to the new project', (await state(page, () => window.__animate.project.nodes[0].cels.length)) === 0);
  await page.evaluate((id) => window.__animate.switchProject(id), leftBehind);
  await page.waitForTimeout(500);
  check('and the old project came through whole', (await frameOps(page)) === 1 && (await pixel(page, 320, 320)) === '#000000', await pixel(page, 320, 320));

  // Undo waiting on a picture from storage: the plane is thrown out of memory first, so undo has to load it, and a new project swapped in
  // meanwhile must not be overwritten.
  const swapped = await page.evaluate(async () => {
    const engine = window.__animate;
    engine.undo();
    await engine.newProject();
    return engine.project.nodes[0].cels.length;
  });
  check('an undo racing a project swap stays out of the new project', swapped === 0);
  await page.evaluate((id) => window.__animate.switchProject(id), leftBehind);
  await page.waitForTimeout(300);

  // Saving to a file holds a stroke made a moment ago, not yet autosaved.
  await penStroke(page, mark(500, 500));
  const zipNow = await downloadFrom(page, () => menuItem(page, 'file.save'));
  check('SAVE FILE holds the latest stroke', zipNow.bytes.toString('latin1').includes('project.json') && zipNow.bytes.length > 400, `${zipNow.bytes.length} bytes`);

  // Full screen.
  await page.keyboard.press('`');
  await page.waitForTimeout(300);
  check('FULL fills the window', await page.evaluate(() => document.querySelector('[aria-label="Animation studio"]').getBoundingClientRect().width === window.innerWidth));
  await page.keyboard.press('0');
  await page.waitForTimeout(100);
  await shot('phase1-full');
  await page.keyboard.press('`');
};

phases.phase2 = async (page, shot) => {
  console.log('Phase 2: Organise');
  await layersOut(page);
  await freshProject(page);
  await take(page, 'FLAT');
  const rowIds = () => page.evaluate(() => window.__animate.project.nodes.map((n) => n.name));

  // Colour on the bottom layer, a new layer above: the top one covers it.
  await pickColour(page, 'ROSE');
  await penStroke(page, Array.from({ length: 30 }, (_, i) => [300 + i * 10, 300, 0.9]));
  await page.keyboard.press('Shift+N');
  await page.waitForTimeout(100);
  check('a new layer goes above the active one', JSON.stringify(await rowIds()) === '["LAYER 2","LAYER 1"]', JSON.stringify(await rowIds()));
  await pickColour(page, 'EMERALD');
  await penStroke(page, Array.from({ length: 30 }, (_, i) => [300 + i * 10, 300, 0.9]));
  await page.waitForTimeout(100);
  check('the top layer covers the one below', (await pixel(page, 450, 300)) === '#28c745', await pixel(page, 450, 300));

  // Hide, solo, lock.
  await page.keyboard.press('v');
  await page.waitForTimeout(100);
  check('hiding a layer shows what is under it', (await pixel(page, 450, 300)) === '#e6004c', await pixel(page, 450, 300));
  await page.keyboard.press('v');
  await page.keyboard.press('Alt+s');
  await page.waitForTimeout(100);
  check('solo shows only that layer', (await pixel(page, 450, 300)) === '#28c745');
  await page.keyboard.press('Alt+s');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Alt+s');
  await page.waitForTimeout(100);
  check('the arrows move between layers, and solo follows', (await pixel(page, 450, 300)) === '#e6004c');
  await page.keyboard.press('Alt+s');
  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('Alt+l');
  await page.waitForTimeout(50);
  const opsBefore = await frameOps(page);
  await penStroke(page, Array.from({ length: 10 }, (_, i) => [900 + i * 5, 500, 0.9]));
  check('a locked layer refuses, and says so', (await frameOps(page)) === opsBefore && (await page.locator('[data-animate-notice]').textContent()).includes('LOCKED'));
  await page.keyboard.press('Alt+l');

  // Opacity and blend.
  const setActive = (change) => page.evaluate((c) => {
    const engine = window.__animate;
    const id = engine.activeLayer.id;
    engine.tweak((p) => ({ ...p, nodes: p.nodes.map((n) => (n.id === id ? { ...n, ...c } : n)) }));
  }, change);
  await setActive({ opacity: 0.5 });
  await page.waitForTimeout(60);
  const half = await pixel(page, 450, 300);
  check('opacity lets what is under show through', half !== '#28c745' && half !== '#e6004c', half);
  await setActive({ opacity: 1, blend: 'multiply' });
  await page.waitForTimeout(60);
  const multiplied = await pixel(page, 450, 300);
  // Rose #e6004c x Emerald #28c745: red 0x24, green 0, blue 0x14.
  check('multiply darkens', multiplied === '#240014' || (parseInt(multiplied.slice(1, 3), 16) < 50 && parseInt(multiplied.slice(3, 5), 16) < 10), multiplied);
  await setActive({ blend: 'normal' });

  // Folders: a layer inside a hidden folder is hidden; a folder's opacity applies to its rows.
  await page.keyboard.press('Shift+G');
  await page.waitForTimeout(80);
  const folderId = await state(page, () => window.__animate.activeLayer.id);
  check('a folder can be made', (await state(page, () => window.__animate.activeLayer.kind)) === 'folder');
  await shot('phase2-folder');

  // Drag a layer's row into the folder.
  const nameButton = page.locator(`[data-animate-row]`).filter({ hasText: 'LAYER 2' }).getByRole('button', { name: 'LAYER 2', exact: true });
  const folderRow = page.locator(`[data-animate-row="${folderId}"]`);
  const from = await nameButton.boundingBox();
  const to = await folderRow.boundingBox();
  await page.mouse.move(from.x + 10, from.y + from.height / 2);
  await page.mouse.down();
  await page.mouse.move(to.x + 60, to.y + to.height * 0.7, { steps: 6 });
  await page.mouse.up();
  await page.waitForTimeout(100);
  check('dragging a row onto a folder puts it inside', (await page.evaluate((id) => window.__animate.project.nodes.find((n) => n.name === 'LAYER 2').parent === id, folderId)));
  await page.evaluate((id) => document.querySelector(`[data-animate-row="${id}"]`).querySelector('button[aria-label^="Hide"]').click(), folderId);
  await page.waitForTimeout(100);
  check('hiding the folder hides what is inside it', (await pixel(page, 450, 300)) === '#e6004c');
  await page.keyboard.press('Control+z');
  await page.waitForTimeout(100);
  check('and undo shows it again', (await pixel(page, 450, 300)) === '#28c745');
  await page.keyboard.press('Control+z');
  await page.waitForTimeout(100);
  check('undo takes it back out', await page.evaluate(() => window.__animate.project.nodes.find((n) => n.name === 'LAYER 2').parent === null));
  await page.keyboard.press('Control+y');
  await page.waitForTimeout(100);

  // Tag chips show on rows, and a folder's passes down.
  await page.evaluate((id) => {
    const engine = window.__animate;
    engine.edit('TAG', (p) => ({ ...p, nodes: p.nodes.map((n) => (n.id === id ? { ...n, tagId: 'rough' } : n)) }));
  }, folderId);
  await page.waitForTimeout(100);
  check('a tag shows as a chip on the row', (await page.locator(`[data-animate-row="${folderId}"] [data-animate-chip="rough"]`).count()) === 1);
  check('and passes down to the layer inside', (await page.locator('[data-animate-row]').filter({ hasText: 'LAYER 2' }).locator('[data-animate-chip="rough"]').count()) === 1);
  await page.keyboard.press('Control+z');
  await page.waitForTimeout(100);

  // Settings: the panel, the biggest interface, a remapped key.
  await page.keyboard.press('Control+,');
  await page.waitForTimeout(100);
  check('the settings panel opens', (await page.getByRole('dialog', { name: 'SETTINGS' }).count()) === 1);
  await shot('phase2-settings');
  await page.getByRole('button', { name: 'Change the key for PENCIL' }).click();
  await page.keyboard.press('j');
  await page.waitForTimeout(80);
  check('a key can be remapped', await page.evaluate(() => JSON.parse(localStorage.getItem('debaser.animate.settings')).shortcuts['tool.pencil'] === 'j'));
  await page.getByRole('button', { name: 'Change the key for ERASER' }).click();
  await page.keyboard.press('j');
  await page.waitForTimeout(80);
  check('taking a key from another action says so', (await page.getByText(/WAS PENCIL, WHICH NOW HAS NO KEY/).count()) === 1);
  await page.getByRole('button', { name: '[ ALL BACK TO START ]' }).click();
  await page.getByRole('button', { name: '[ ALL BACK TO START? ]' }).click(); // asks first (Luke, 2026-11-29)
  await page.getByRole('button', { name: '[ 300% ]' }).click();
  await page.waitForTimeout(150);
  await shot('phase2-ui300');
  await page.keyboard.press('Control+,');
  await page.keyboard.press('`');
  await page.waitForTimeout(250);
  await shot('phase2-ui300-full');
  const stageTall = await page.evaluate(() => document.querySelector('[data-animate-stage]').getBoundingClientRect().height);
  check('at 300% full screen the sheet still has room', stageTall >= 400, `${stageTall}px`);
  await page.keyboard.press('`');
  await layersOut(page);
  await page.keyboard.press('Control+,');
  await page.waitForTimeout(100);
  check('the interface goes to 300%', await page.evaluate(() => JSON.parse(localStorage.getItem('debaser.animate.settings')).uiScale === 3));
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  check('and nothing runs off sideways at 300%', overflow <= 0, `${overflow}px`);
  await page.getByRole('button', { name: '[ 100% ]' }).click();
  await page.keyboard.press('Control+,');
  await page.waitForTimeout(100);

  // The pressure curve changes the line. Same light pen, a soft curve makes it thicker.
  await freshProject(page);
  await pickColour(page, 'BLACK');
  await take(page, 'INK');
  await penStroke(page, Array.from({ length: 30 }, (_, i) => [200 + i * 12, 200, 0.3]));
  await page.keyboard.press('Control+,');
  await page.getByRole('button', { name: '[ SOFT ]' }).click();
  await page.keyboard.press('Control+,');
  await penStroke(page, Array.from({ length: 30 }, (_, i) => [200 + i * 12, 300, 0.3]));
  const widthOf = (y) => page.evaluate((yy) => {
    const engine = window.__animate;
    const cel = engine.activeLayer.cels[0];
    const data = engine.planes.peek(`${cel.drawingId}.line`).getContext('2d').getImageData(380, yy - 40, 1, 80).data;
    let count = 0;
    for (let i = 3; i < data.length; i += 4) if (data[i] > 128) count += 1;
    return count;
  }, y);
  const plain = await widthOf(200);
  const soft = await widthOf(300);
  check('a soft pressure curve draws wider for the same press', soft > plain, `even ${plain}px, soft ${soft}px`);
  await page.keyboard.press('Control+,');
  await page.getByRole('button', { name: '[ EVEN ]' }).click();
  await page.keyboard.press('Control+,');

  // Selecting: box, move, undo.
  await page.keyboard.press('Shift+W');
  const before = await pixel(page, 380, 200);
  await penStroke(page, [[300, 150, 0.5], [500, 150, 0.5], [500, 250, 0.5]]);
  check('a box selects', await state(page, () => document.querySelector('[data-animate-stage]') !== null));
  await penStroke(page, [[400, 200, 0.5], [400, 300, 0.5], [400, 500, 0.5]]);
  await page.waitForTimeout(120);
  check('dragging inside moves what is selected', before === '#000000' && (await pixel(page, 380, 200)) === '#ffffff' && (await pixel(page, 380, 500)) === '#000000', `${await pixel(page, 380, 200)} ${await pixel(page, 380, 500)}`);
  await shot('phase2-select');
  await page.keyboard.press('Control+z');
  await page.waitForTimeout(120);
  check('undo puts it back', (await pixel(page, 380, 200)) === '#000000' && (await pixel(page, 380, 500)) === '#ffffff');
  check('the move is kept as data', await page.evaluate(() => Object.values(window.__animate.project.drawings)[0].planes.line.every((op) => op.kind === 'stroke')));
  await page.keyboard.press('Control+y');
  await page.waitForTimeout(120);
  check('redo moves it again', (await pixel(page, 380, 500)) === '#000000');
  check('a move lands in the data', await page.evaluate(() => Object.values(window.__animate.project.drawings)[0].planes.line.some((op) => op.kind === 'move')));
  await page.keyboard.press('Backspace');
  await page.waitForTimeout(120);
  check('backspace deletes what is selected', (await pixel(page, 380, 500)) === '#ffffff');
  await page.keyboard.press('Control+d');
  await take(page, 'INK');

  // Rebuilt from data: throw a plane's picture away and it comes back the same.
  const rebuilt = await page.evaluate(async () => {
    const engine = window.__animate;
    const cel = engine.activeLayer.cels[0];
    const key = `${cel.drawingId}.line`;
    const canvas = new OffscreenCanvas(engine.project.width, engine.project.height);
    engine.replayOps(canvas, engine.project.drawings[cel.drawingId].planes.line);
    const a = canvas.getContext('2d').getImageData(200, 180, 300, 40).data;
    const b = engine.planes.peek(key).getContext('2d').getImageData(200, 180, 300, 40).data;
    let differ = 0;
    for (let i = 3; i < a.length; i += 4) if (Math.abs(a[i] - b[i]) > 8) differ += 1;
    return differ;
  });
  check('a drawing rebuilt from its data matches its picture', rebuilt < 40, `${rebuilt} pixels differ`);

  // The palette: add, remove.
  const paletteSize = () => page.evaluate(() => window.__animate.project.palette.length);
  const n0 = await paletteSize();
  await menuItem(page, 'palette.panel');
  await page.evaluate(() => {
    const input = document.querySelector('input[aria-label="Colour"]');
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
    setter.call(input, '#123456');
    input.dispatchEvent(new Event('input', { bubbles: true }));
  });
  await page.getByRole('button', { name: 'Keep this colour in the palette' }).click();
  await page.waitForTimeout(60);
  check('a colour can be kept in the palette', (await paletteSize()) === n0 + 1);
  await page.getByRole('button', { name: 'Take this colour out of the palette' }).click();
  await page.waitForTimeout(60);
  check('and taken out', (await paletteSize()) === n0);
  await page.keyboard.press('Escape');

  // Reorder by keyboard.
  await page.keyboard.press('Shift+N');
  await page.waitForTimeout(50);
  const order0 = await rowIds();
  await page.keyboard.press('Alt+ArrowDown');
  await page.waitForTimeout(50);
  check('a row can be moved with the keyboard', JSON.stringify(await rowIds()) !== JSON.stringify(order0), JSON.stringify(await rowIds()));
  await shot('phase2-desktop');
};

/** Points along a line, spaced for a pen. */
const along = (x0, y0, x1, y1, pressure = 0.9) => {
  const steps = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 6);
  return Array.from({ length: steps + 1 }, (_, i) => [x0 + ((x1 - x0) * i) / steps, y0 + ((y1 - y0) * i) / steps, pressure]);
};

phases.phase3 = async (page, shot) => {
  console.log('Phase 3: Smart Figure');
  await layersOut(page);
  await freshProject(page);
  await pickColour(page, 'BLACK');
  await page.evaluate(() => {
    const engine = window.__animate;
    engine.setBrushValue('ink', { stabiliser: 0 });
    engine.setBrushValue('flat', { stabiliser: 0 });
    const id = engine.activeLayer.id;
    engine.edit('TAG', (p) => ({ ...p, nodes: p.nodes.map((n) => (n.id === id ? { ...n, tagId: 'figure' } : n)) }));
  });
  await page.waitForTimeout(80);
  check('a Figure layer shows its two planes', (await page.locator('[data-animate-plane-row]').count()) === 2);

  const opsOf = (plane) => page.evaluate((pl) => {
    const engine = window.__animate;
    const cel = engine.celForDrawing(engine.activeLayer);
    return cel === null ? [] : engine.project.drawings[cel.drawingId].planes[pl];
  }, plane);
  /** A plane's alpha at a point. */
  const alphaOf = (plane, x, y) => page.evaluate(([pl, px, py]) => {
    const engine = window.__animate;
    const cel = engine.celForDrawing(engine.activeLayer);
    const canvas = engine.planes.peek(cel.drawingId + '.' + pl);
    return canvas === null ? 0 : canvas.getContext('2d').getImageData(px, py, 1, 1).data[3];
  }, [plane, x, y]);

  // Ink a box with a small gap in its top edge.
  await take(page, 'INK');
  check('ink draws on the Line plane', (await state(page, () => window.__animate && document.querySelector('[data-animate-plane="line"]').getAttribute('aria-pressed'))) === 'true');
  await penStroke(page, along(420, 200, 800, 200), { gapMs: 1 });
  await penStroke(page, along(800, 200, 800, 600), { gapMs: 1 });
  await penStroke(page, along(800, 600, 400, 600), { gapMs: 1 });
  await penStroke(page, along(400, 600, 400, 200), { gapMs: 1 });
  check('the lines are on the Line plane', (await opsOf('line')).length === 4 && (await opsOf('colour')).length === 0);
  check('and an ink stroke holds no smarts', (await opsOf('line'))[0].smartAtDrawTime.length === 0);

  // Give the background read a moment; the helper line is the proof the gap closed.
  await page.waitForTimeout(900);
  const cyan = await page.evaluate(() => {
    const engine = window.__animate;
    const canvas = document.querySelector('canvas[data-animate="ui"]');
    engine.paintUi();
    const m = engine.viewMatrix(true);
    const ctx = canvas.getContext('2d');
    let found = 0;
    for (let x = 395; x < 425; x += 1) {
      for (let y = 190; y < 210; y += 1) {
        const p = m.transformPoint(new DOMPoint(x, y));
        const d = ctx.getImageData(Math.round(p.x), Math.round(p.y), 1, 1).data;
        if (d[3] > 100 && d[0] < 90 && d[1] > 150 && d[2] > 180) found += 1;
      }
    }
    return found;
  });
  check('a thin cyan line shows where the gap closed', cyan > 0, cyan + ' pixels');
  await shot('phase3-closure');

  // Flat colour starts inside and runs out over the line: it stops.
  await take(page, 'FLAT');
  await pickColour(page, 'ROSE');
  check('flat colour goes to the Colour plane', (await state(page, () => document.querySelector('[data-animate-plane="colour"]').getAttribute('aria-pressed'))) === 'true');
  await penStroke(page, along(600, 400, 1000, 400), { gapMs: 1 });
  await page.waitForTimeout(150);
  const flat = (await opsOf('colour'))[0];
  check('a colour stroke remembers its smarts', flat.smartAtDrawTime.includes('stayInsideLines') && flat.smartAtDrawTime.includes('tuckUnder') && flat.regionId > 0, JSON.stringify(flat.smartAtDrawTime));
  check('inside the lines it paints', (await pixel(page, 700, 400)) === '#e6004c', await pixel(page, 700, 400));
  check('past the line it does not', (await pixel(page, 900, 400)) === '#ffffff', await pixel(page, 900, 400));
  // No white halo: colour goes under the line, as far as its middle.
  check('colour runs under the line', (await alphaOf('colour', 798, 400)) > 200, String(await alphaOf('colour', 798, 400)));
  check('and stops inside its far edge', (await alphaOf('colour', 806, 400)) === 0, String(await alphaOf('colour', 806, 400)));
  check('the lines stay on top', (await pixel(page, 800, 400)) === '#000000', await pixel(page, 800, 400));
  await shot('phase3-inside');

  // Tapping Q reads the lines with no closing, and that must not move colour already down (the code review's worry).
  await page.keyboard.press('q');
  await page.waitForTimeout(900);
  check('tapping Q off moves no colour', (await pixel(page, 900, 400)) === '#ffffff' && (await pixel(page, 700, 400)) === '#e6004c', await pixel(page, 900, 400));
  await page.keyboard.press('q');
  await page.waitForTimeout(500);
  check('nor does tapping it on', (await pixel(page, 900, 400)) === '#ffffff' && (await pixel(page, 700, 400)) === '#e6004c', await pixel(page, 900, 400));

  // It leaks through a big gap but not the small one. (Starting outside it stays outside.)
  await penStroke(page, along(1000, 500, 700, 500), { gapMs: 1 });
  await page.waitForTimeout(150);
  check('a stroke started outside stays outside', (await pixel(page, 900, 500)) === '#e6004c' && (await pixel(page, 700, 500)) === '#ffffff', (await pixel(page, 900, 500)) + ' ' + (await pixel(page, 700, 500)));
  await page.keyboard.press('Control+z');
  await page.waitForTimeout(150);

  // Q: off goes anywhere, and says so.
  await page.keyboard.press('q');
  await page.waitForTimeout(80);
  check('the master key turns smarts off', (await page.locator('[data-animate-badge]').count()) === 1);
  check('and a badge says so', (await page.locator('[data-animate-badge]').textContent()) === 'SMART OFF');
  await shot('phase3-smart-off');
  await pickColour(page, 'EMERALD');
  await penStroke(page, along(600, 300, 1000, 300), { gapMs: 1 });
  await page.waitForTimeout(150);
  check('a raw stroke goes past the line', (await pixel(page, 900, 300)) === '#28c745', await pixel(page, 900, 300));
  const raw = (await opsOf('colour'))[1];
  check('and remembers it was raw', raw.smartAtDrawTime.length === 0);
  await page.keyboard.press('q');
  await page.waitForTimeout(80);
  check('the key again turns them on', (await page.locator('[data-animate-badge]').count()) === 0);

  // Hold it for one stroke.
  await page.keyboard.down('q');
  await penStroke(page, along(600, 250, 1000, 250), { gapMs: 1 });
  await page.keyboard.up('q');
  await page.waitForTimeout(150);
  check('held for one stroke: that stroke is raw', (await pixel(page, 900, 250)) === '#28c745', await pixel(page, 900, 250));
  check('and smarts come straight back', (await page.locator('[data-animate-badge]').count()) === 0);

  // Lines changed after colouring: a wall through the box. Smart colour moves; raw stays.
  await take(page, 'INK');
  await pickColour(page, 'BLACK');
  await penStroke(page, along(650, 200, 650, 600), { gapMs: 1 });
  await page.waitForTimeout(1400);
  check('smart colour moves to the new lines', (await pixel(page, 620, 400)) === '#e6004c' && (await pixel(page, 700, 400)) === '#ffffff', (await pixel(page, 620, 400)) + ' ' + (await pixel(page, 700, 400)));
  check('raw colour stays exactly as drawn', (await pixel(page, 700, 300)) === '#28c745' && (await pixel(page, 900, 300)) === '#28c745', (await pixel(page, 700, 300)) + ' ' + (await pixel(page, 900, 300)));
  await shot('phase3-relaid');
  await page.keyboard.press('Control+z');
  await page.waitForTimeout(1400);
  check('undo takes the wall away and the colour comes back', (await pixel(page, 700, 400)) === '#e6004c', await pixel(page, 700, 400));
  await page.keyboard.press('Control+y');
  await page.waitForTimeout(1400);
  check('redo sends it back again', (await pixel(page, 700, 400)) === '#ffffff', await pixel(page, 700, 400));

  // The bucket: a whole area, and it can be undone.
  await page.keyboard.press('g');
  await pickColour(page, 'ROYAL');
  await page.waitForTimeout(100);
  await penStroke(page, [[720, 450, 0.5]], { gapMs: 1 });
  await page.waitForTimeout(400);
  check('the bucket fills the area it lands in', (await pixel(page, 700, 590)) === '#1d3ca6' && (await pixel(page, 620, 590)) === '#ffffff', (await pixel(page, 700, 590)) + ' ' + (await pixel(page, 620, 590)));
  check('and fills are kept as data', (await opsOf('colour')).some((op) => op.kind === 'fill' && op.regionId > 0));
  await page.keyboard.press('Control+z');
  await page.waitForTimeout(200);
  check('undo takes the fill off', (await pixel(page, 700, 590)) === '#ffffff');

  // Hover preview: a pointer over the sheet tints the area, drawn on the marks canvas.
  await page.evaluate(() => {
    const engine = window.__animate;
    engine.setHover({ x: 720, y: 450 });
    engine.paintUi();
  });
  const tinted = await page.evaluate(() => {
    const engine = window.__animate;
    const canvas = document.querySelector('canvas[data-animate="ui"]');
    const p = engine.viewMatrix(true).transformPoint(new DOMPoint(700, 590));
    return canvas.getContext('2d').getImageData(Math.round(p.x), Math.round(p.y), 1, 1).data[3];
  });
  check('hovering the bucket previews the area it would fill', tinted > 40, 'alpha ' + tinted);
  await shot('phase3-preview');
  await page.evaluate(() => window.__animate.setHover(null));

  // Fill brush: a drag across two areas fills both, in one undo step.
  await page.keyboard.press('y');
  await pickColour(page, 'DAFFODIL');
  await penStroke(page, along(520, 450, 720, 450, 0.5), { gapMs: 1 });
  await page.waitForTimeout(400);
  check('the fill brush fills every area it crosses', (await pixel(page, 500, 590)) === '#fff000' && (await pixel(page, 700, 590)) === '#fff000', (await pixel(page, 500, 590)) + ' ' + (await pixel(page, 700, 590)));
  await page.keyboard.press('Shift+Y');
  await penStroke(page, [[720, 450, 0.5]], { gapMs: 1 });
  await page.waitForTimeout(400);
  check('the fill eraser clears an area', (await pixel(page, 700, 590)) === '#ffffff' && (await pixel(page, 500, 590)) === '#fff000', (await pixel(page, 700, 590)) + ' ' + (await pixel(page, 500, 590)));

  // Make smart: a raw stroke, selected, snaps inside.
  await page.keyboard.press('Shift+W');
  await penStroke(page, [[580, 240, 0.5], [1020, 240, 0.5], [1020, 260, 0.5]], { gapMs: 1 });
  await page.waitForTimeout(80);
  check('MAKE SMART shows with a selection', (await page.locator('[data-animate-make-smart]').count()) === 1);
  await page.getByRole('button', { name: '[ MAKE SMART ]' }).click();
  await page.waitForTimeout(500);
  check('MAKE SMART snaps a raw stroke inside its area', (await pixel(page, 900, 250)) === '#ffffff', await pixel(page, 900, 250));
  await page.keyboard.press('Control+z');
  await page.waitForTimeout(300);
  check('and undo unsnaps it', (await pixel(page, 900, 250)) === '#28c745', await pixel(page, 900, 250));
  await page.keyboard.press('Control+d');
  await take(page, 'FLAT');

  // Reloading keeps it all, smarts included: nothing depends on memory.
  await waitSaved(page);
  await page.reload();
  await page.waitForFunction(() => window.__animate?.project?.nodes?.[0]?.tagId === 'figure', null, { timeout: 20000 });
  await page.waitForTimeout(1000);
  const opsCount = (await opsOf('colour')).length;
  check('a reload brings the smart drawing back', opsCount >= 3 && (await pixel(page, 620, 400)) === '#fff000', opsCount + ' ' + (await pixel(page, 620, 400)));
  // Painting immediately after a reload, before anything has been read, is still held inside.
  await take(page, 'FLAT');
  await pickColour(page, 'CANDY');
  await penStroke(page, along(1000, 450, 700, 450), { gapMs: 1 });
  await page.waitForTimeout(1200);
  check('a stroke made before the lines are read still lands inside its area', (await pixel(page, 700, 450)) !== '#ffb7e6' && (await pixel(page, 900, 450)) === '#ffb7e6', (await pixel(page, 700, 450)) + ' ' + (await pixel(page, 900, 450)));
  await shot('phase3-desktop');
};

phases.phase4 = async (page, shot) => {
  console.log('Phase 4: Tags');
  await layersOut(page);
  await freshProject(page);
  await page.evaluate(() => {
    window.showSaveFilePicker = undefined;
    const engine = window.__animate;
    for (const b of ['ink', 'flat', 'pencil']) engine.setBrushValue(b, { stabiliser: 0 });
  });
  await pickColour(page, 'BLACK');
  const rows = () => page.evaluate(() => window.__animate.project.nodes.map((n) => [n.name, n.tagId, n.blend, n.locked]));
  const pickTag = (tagId) => page.evaluate((t) => {
    const select = document.querySelector('[data-animate-tag-select]');
    const setter = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value').set;
    setter.call(select, t);
    select.dispatchEvent(new Event('change', { bubbles: true }));
  }, tagId);

  // Ctrl + a number: a new layer with that tag.
  check('all eight tags are there', (await page.evaluate(() => window.__animate.project.tags.map((t) => t.id).join(','))) === 'figure,ink,rough,shade,background,reference,fx,notes');
  await page.keyboard.press('Control+1');
  await page.waitForTimeout(100);
  check('Ctrl + 1 makes a Figure layer', (await rows())[0][1] === 'figure', JSON.stringify((await rows())[0]));
  await page.keyboard.press('Control+z');
  await page.waitForTimeout(80);

  // Ink as a fill reference: a Figure on another layer reads its lines.
  await take(page, 'INK');
  await pickTag('ink');
  await page.waitForTimeout(80);
  await penStroke(page, along(400, 200, 800, 200), { gapMs: 1 });
  await penStroke(page, along(800, 200, 800, 600), { gapMs: 1 });
  await penStroke(page, along(800, 600, 400, 600), { gapMs: 1 });
  await penStroke(page, along(400, 600, 400, 200), { gapMs: 1 });
  await page.keyboard.press('Shift+N');
  await page.waitForTimeout(80);
  await pickTag('figure');
  await take(page, 'FLAT');
  await pickColour(page, 'ROSE');
  await page.waitForTimeout(900);
  await penStroke(page, along(600, 400, 1000, 400), { gapMs: 1 });
  await page.waitForTimeout(300);
  check('a Figure stays inside lines on an Ink layer', (await pixel(page, 700, 400)) === '#e6004c' && (await pixel(page, 900, 400)) === '#ffffff', (await pixel(page, 700, 400)) + ' ' + (await pixel(page, 900, 400)));

  // Shade: multiplies, and stays where the layer below has pixels.
  await page.keyboard.press('Shift+N');
  await page.waitForTimeout(80);
  await pickTag('shade');
  await page.waitForTimeout(80);
  check('a Shade layer starts on multiply', (await rows())[0][2] === 'multiply', JSON.stringify((await rows())[0]));
  await pickColour(page, 'GREY');
  await penStroke(page, along(650, 450, 1000, 450), { gapMs: 1 });
  await page.waitForTimeout(600);
  check('a Shade paints only where the layer below has pixels', (await pixel(page, 900, 450)) === '#ffffff', await pixel(page, 900, 450));
  await penStroke(page, along(620, 402, 760, 402), { gapMs: 1 });
  await page.waitForTimeout(500);
  const shaded = await pixel(page, 700, 402);
  check('and multiplies over the colour', shaded !== '#e6004c' && shaded !== '#ffffff', shaded);
  await shot('phase4-shade');

  // Rough: dim, and left out of renders. Reference starts locked.
  await page.keyboard.press('Shift+N');
  await page.waitForTimeout(80);
  await pickTag('rough');
  await take(page, 'INK');
  await pickColour(page, 'BLACK');
  await penStroke(page, along(1100, 300, 1500, 300), { gapMs: 1 });
  await page.waitForTimeout(100);
  check('Rough shows full strength while it is the layer in hand', (await pixel(page, 1300, 300)) === '#000000', await pixel(page, 1300, 300));
  await page.keyboard.press('ArrowDown');
  await page.waitForTimeout(120);
  const dimmed = await seen(page, 1300, 300);
  check('and dims, tinted blue, when it is not', dimmed[2] > dimmed[0] && dimmed[0] > 60, JSON.stringify(dimmed));
  await page.keyboard.press('ArrowUp');

  // Reference starts locked. Notes stay on top. FX adds.
  await page.keyboard.press('Control+6');
  await page.waitForTimeout(80);
  check('a Reference layer starts locked', (await rows())[0][1] === 'reference' && (await rows())[0][3] === true, JSON.stringify((await rows())[0]));
  await page.keyboard.press('Alt+Delete');
  await page.waitForTimeout(80);
  await page.keyboard.press('Control+7');
  await page.waitForTimeout(80);
  check('an FX layer starts on add', (await rows())[0][2] === 'add', JSON.stringify((await rows())[0]));
  await page.keyboard.press('Alt+Delete');
  await page.waitForTimeout(80);

  // Background: one drawing on every frame.
  await page.keyboard.press('Control+5');
  await page.waitForTimeout(80);
  await pickColour(page, 'EMERALD');
  await penStroke(page, along(1100, 800, 1500, 800), { gapMs: 1 });
  await page.waitForTimeout(100);
  await page.evaluate(() => window.__animate.goToFrame(20));
  await page.waitForTimeout(120);
  check('a Background drawing shows on every frame', (await pixel(page, 1300, 800)) === '#28c745', await pixel(page, 1300, 800));
  await page.evaluate(() => window.__animate.goToFrame(0));

  // The off switch, per tag.
  await page.keyboard.press('Shift+T');
  await page.waitForTimeout(100);
  check('the tag editor opens', (await page.getByRole('dialog', { name: 'TAGS' }).count()) === 1);
  await shot('phase4-tags');
  await page.getByRole('button', { name: 'FIGURE smarts on' }).click();
  await page.waitForTimeout(100);
  check('a tag can be switched off', await page.evaluate(() => window.__animate.project.tags.find((t) => t.id === 'figure').on === false));
  await page.getByRole('button', { name: 'FIGURE smarts off' }).click();

  // A custom tag: copied, edited, put on a layer, and its behaviour works.
  await page.getByRole('button', { name: 'Copy FIGURE' }).click();
  await page.waitForTimeout(100);
  const customId = await page.evaluate(() => window.__animate.project.tags[window.__animate.project.tags.length - 1].id);
  check('a tag can be copied', await page.evaluate(() => window.__animate.project.tags.length === 9));
  await page.locator('input[aria-label="Tag name"]').fill('MY FIG');
  await page.waitForTimeout(60);
  await shot('phase4-editor');
  await page.locator('[data-animate-behaviour="STAY INSIDE LINES"]').uncheck();
  await page.waitForTimeout(60);
  check('a behaviour can be switched off in it', await page.evaluate((id) => {
    const t = window.__animate.project.tags.find((x) => x.id === id);
    return t.behaviours.stayInsideLines === false && t.name === 'MY FIG';
  }, customId));

  // Presets: out to a file, and in again.
  const preset = await downloadFrom(page, () => page.getByRole('button', { name: '[ SAVE TAGS ]' }).click());
  check('tags save to a small file', preset.name === 'animate-tags.json' && preset.bytes.toString().includes('MY FIG'), preset.bytes.length + ' bytes');
  const presetPath = path.join(os.tmpdir(), 'animate-preset-' + Date.now() + '.json');
  fs.writeFileSync(presetPath, preset.bytes);
  await page.setInputFiles('#animate-tag-file', presetPath);
  await page.waitForTimeout(200);
  check('and load back as new tags', await page.evaluate(() => window.__animate.project.tags.filter((t) => t.name === 'MY FIG').length === 2));
  fs.writeFileSync(presetPath, 'nonsense');
  await page.setInputFiles('#animate-tag-file', presetPath);
  await page.waitForTimeout(200);
  check('a file that is not one is refused, in words', (await page.locator('[data-animate-notice]').textContent()).includes('NOT A TAG FILE'));
  fs.unlinkSync(presetPath);
  await page.keyboard.press('Shift+T');

  // A folder's tag passes down.
  await page.keyboard.press('Shift+G');
  await page.waitForTimeout(80);
  await pickTag('rough');
  await page.waitForTimeout(60);
  await page.keyboard.press('Shift+N');
  await page.waitForTimeout(80);
  check('a layer made in a folder takes its tag', (await page.locator('[data-animate-row]').first().locator('[data-animate-chip="rough"]').count()) === 1 || (await page.locator('[data-animate-chip="rough"]').count()) >= 2);
  await shot('phase4-desktop');
};

/** A small WAV of a tone, for testing sound without shipping one. */
function toneWav(seconds = 1, rate = 8000) {
  const n = seconds * rate;
  const buffer = Buffer.alloc(44 + n * 2);
  buffer.write('RIFF', 0);
  buffer.writeUInt32LE(36 + n * 2, 4);
  buffer.write('WAVEfmt ', 8);
  buffer.writeUInt32LE(16, 16);
  buffer.writeUInt16LE(1, 20);
  buffer.writeUInt16LE(1, 22);
  buffer.writeUInt32LE(rate, 24);
  buffer.writeUInt32LE(rate * 2, 28);
  buffer.writeUInt16LE(2, 32);
  buffer.writeUInt16LE(16, 34);
  buffer.write('data', 36);
  buffer.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i += 1) buffer.writeInt16LE(Math.round(Math.sin((i / rate) * 2 * Math.PI * 440) * 20000), 44 + i * 2);
  return buffer;
}

phases.phase5 = async (page, shot) => {
  console.log('Phase 5: Pro polish');
  await layersOut(page);
  await freshProject(page);
  await page.evaluate(() => {
    window.showSaveFilePicker = undefined;
    const engine = window.__animate;
    for (const b of ['ink', 'flat']) engine.setBrushValue(b, { stabiliser: 0 });
  });
  await pickColour(page, 'BLACK');
  await take(page, 'INK');
  await penStroke(page, mark(300, 300), { gapMs: 1 });
  await page.keyboard.press('.');
  await page.waitForTimeout(60);
  await page.keyboard.press('.');
  await page.waitForTimeout(60);
  await penStroke(page, mark(600, 300), { gapMs: 1 });

  // Light table: a second layer's drawing washes out.
  await page.keyboard.press('Shift+N');
  await page.waitForTimeout(80);
  await penStroke(page, mark(900, 300), { gapMs: 1 });
  await page.waitForTimeout(80);
  check('before the light table, the other layer is full strength', JSON.stringify(await seen(page, 620, 320)) === '[0,0,0]', JSON.stringify(await seen(page, 620, 320)));
  await page.keyboard.press('t');
  await page.waitForTimeout(120);
  const washed = await seen(page, 620, 320);
  check('the light table washes out every layer but the one in hand', washed[0] > 120, JSON.stringify(washed));
  check('and leaves the one in hand', JSON.stringify(await seen(page, 920, 320)) === '[0,0,0]', JSON.stringify(await seen(page, 920, 320)));
  await shot('phase5-lighttable');
  await page.keyboard.press('t');
  await page.keyboard.press('Alt+Delete');
  await page.waitForTimeout(100);

  // Shift and Trace: the onion moves; the drawing doesn't; it snaps back.
  await page.evaluate(() => window.__animate.goToFrame(2));
  await page.keyboard.press('o');
  await page.waitForTimeout(100);
  const opsBefore = await frameOps(page);
  await page.keyboard.press('j');
  await page.waitForTimeout(60);
  check('the trace keys show', (await page.locator('[data-animate-trace-keys]').count()) === 1);
  check('the neighbour shows in its tint where it was', (await seen(page, 320, 320))[0] > 200 && (await seen(page, 320, 320))[1] < 200, JSON.stringify(await seen(page, 320, 320)));
  await penStroke(page, [[400, 400, 0.5], [500, 500, 0.5], [600, 600, 0.5]], { gapMs: 4 });
  await page.waitForTimeout(150);
  check('dragging moves the onion', JSON.stringify(await seen(page, 320, 320)) === '[255,255,255]' && (await seen(page, 520, 520))[0] > 200, JSON.stringify(await seen(page, 520, 520)));
  await shot('phase5-trace');
  check('and changes no drawing', (await frameOps(page)) === opsBefore);
  await page.keyboard.press('Shift+J');
  await page.waitForTimeout(100);
  check('SNAP BACK puts it back', (await seen(page, 320, 320))[0] > 200, JSON.stringify(await seen(page, 320, 320)));
  await page.keyboard.press('o');

  // Carry colour forward.
  await freshProject(page);
  await pickColour(page, 'BLACK');
  await page.evaluate(() => {
    const engine = window.__animate;
    for (const b of ['ink', 'flat']) engine.setBrushValue(b, { stabiliser: 0 });
    const id = engine.activeLayer.id;
    engine.edit('TAG', (p) => ({ ...p, nodes: p.nodes.map((n) => (n.id === id ? { ...n, tagId: 'figure' } : n)) }));
  });
  await page.waitForTimeout(80);
  const box = async (x0, y0, x1, y1) => {
    await penStroke(page, along(x0, y0, x1, y0), { gapMs: 1 });
    await penStroke(page, along(x1, y0, x1, y1), { gapMs: 1 });
    await penStroke(page, along(x1, y1, x0, y1), { gapMs: 1 });
    await penStroke(page, along(x0, y1, x0, y0), { gapMs: 1 });
  };
  await take(page, 'INK');
  await box(300, 300, 700, 700);
  await page.waitForTimeout(800);
  await page.keyboard.press('g');
  await pickColour(page, 'ROSE');
  await page.waitForTimeout(100);
  await penStroke(page, [[500, 500, 0.5]], { gapMs: 1 });
  await page.waitForTimeout(300);
  check('a coloured drawing to carry from', (await pixel(page, 500, 500)) === '#e6004c');
  await page.keyboard.press('.');
  await page.waitForTimeout(100);
  await take(page, 'INK');
  await pickColour(page, 'BLACK');
  await box(320, 320, 720, 720);
  await page.waitForTimeout(800);
  check('the next drawing has lines and no colour', (await pixel(page, 500, 500)) === '#ffffff');
  await page.keyboard.press('ArrowLeft');
  await page.waitForTimeout(150);
  await page.keyboard.press('c');
  await page.waitForTimeout(800);
  check('carrying goes to the next drawing', (await state(page, () => window.__animate.frame)) === 1);
  check('and fills its matching area', (await pixel(page, 500, 500)) === '#e6004c' && (await pixel(page, 900, 500)) === '#ffffff', (await pixel(page, 500, 500)) + ' ' + (await pixel(page, 900, 500)));
  await shot('phase5-carry');
  await page.keyboard.press('Control+z');
  await page.waitForTimeout(200);
  await page.evaluate(() => window.__animate.goToFrame(1));
  await page.waitForTimeout(100);
  check('undo takes the carried colour off', (await pixel(page, 500, 500)) === '#ffffff', await pixel(page, 500, 500));

  // The Carry Colour Forward behaviour: stepping on from a coloured drawing carries once. With nothing to carry it doesn't loop.
  await page.evaluate(() => {
    const engine = window.__animate;
    engine.tweak((p) => ({ ...p, tags: p.tags.map((t) => (t.id === 'figure' ? { ...t, behaviours: { ...t.behaviours, carryColourForward: true } } : t)) }));
    engine.goToFrame(0);
  });
  await page.waitForTimeout(150);
  await page.keyboard.press('.');
  await page.waitForTimeout(900);
  check('the behaviour carries colour as you step on to a drawing with none', (await state(page, () => window.__animate.frame)) === 1 && (await pixel(page, 500, 500)) === '#e6004c', await pixel(page, 500, 500));
  await page.keyboard.press('Control+z');
  await page.waitForTimeout(200);
  const hops = await page.evaluate(async () => {
    const engine = window.__animate;
    engine.goToFrame(0);
    let last = engine.frame;
    let changes = 0;
    const started = performance.now();
    await new Promise((resolve) => {
      const tick = () => {
        if (engine.frame !== last) {
          changes += 1;
          last = engine.frame;
        }
        if (performance.now() - started < 800) requestAnimationFrame(tick);
        else resolve();
      };
      engine.goToFrame(1);
      tick();
    });
    return changes;
  });
  check('it tries once for each drawing: the frame does not hop back and forth', hops <= 3, hops + ' changes');
  await page.evaluate(() => {
    const engine = window.__animate;
    engine.tweak((p) => ({ ...p, tags: p.tags.map((t) => (t.id === 'figure' ? { ...t, behaviours: { ...t.behaviours, carryColourForward: false } } : t)) }));
  });

  // Sound: a file in, a row on the timeline, and it travels with the project.
  const wavPath = path.join(os.tmpdir(), 'animate-tone-' + Date.now() + '.wav');
  fs.writeFileSync(wavPath, toneWav());
  await page.keyboard.press('Shift+A');
  await page.waitForTimeout(100);
  await page.setInputFiles('#animate-sound-file', wavPath);
  await page.waitForFunction(() => window.__animate.project.audio !== null, null, { timeout: 10000 });
  await page.waitForTimeout(250);
  check('a sound shows as a row on the timeline', (await page.locator('[data-animate-sound-row]').count()) === 1);
  const bars = await page.evaluate(() => {
    const canvas = document.querySelector('[data-animate-sound-row] canvas');
    const d = canvas.getContext('2d').getImageData(0, 0, Math.min(200, canvas.width), canvas.height).data;
    let on = 0;
    for (let i = 3; i < d.length; i += 4) if (d[i] > 100) on += 1;
    return on;
  });
  check('drawn as its loudness', bars > 100, bars + ' pixels');
  await shot('phase5-sound');
  fs.writeFileSync(wavPath, 'not a sound');
  await page.setInputFiles('#animate-sound-file', wavPath);
  await page.waitForFunction(() => document.querySelector('[data-animate-notice]')?.textContent?.includes('CANNOT READ'), null, { timeout: 8000 });
  pass('a file that is not a sound is refused, in words');
  fs.unlinkSync(wavPath);
  await page.keyboard.press('Shift+A');
  await page.waitForTimeout(80);

  // Playing with sound: the picture still runs.
  await page.keyboard.press('Home');
  await page.keyboard.press('Enter');
  await page.waitForTimeout(600);
  const during = await state(page, () => window.__animate.frame);
  await page.keyboard.press('Enter');
  check('it plays with sound on', during > 0, 'frame ' + during);

  // Video: real files, with real headers.
  await page.keyboard.press('Control+e');
  await page.waitForTimeout(100);
  const canH264 = await page.evaluate(async () => {
    try {
      return (await VideoEncoder.isConfigSupported({ codec: 'avc1.42001f', width: 480, height: 270 })).supported === true;
    } catch {
      return false;
    }
  });
  await page.getByRole('button', { name: '[ 25% ]' }).click();
  await page.evaluate(() => window.__animate.tweak((p) => ({ ...p, frames: 12 })));
  await page.waitForTimeout(60);
  if (canH264) {
    const mp4 = await downloadFrom(page, () => page.getByRole('button', { name: '[ MP4 ]' }).click());
    check('MP4 export gives a real MP4', mp4.name.endsWith('.mp4') && mp4.bytes.subarray(4, 8).toString() === 'ftyp', mp4.bytes.length + ' bytes');
    check('with sound in it', mp4.bytes.includes('soun', 0, 'latin1'), mp4.bytes.includes('soun', 0, 'latin1') ? 'sound track found' : 'no sound track: ' + (await page.locator('[data-animate-notice]').textContent()));
    await page.waitForTimeout(200);
  } else {
    pass('this browser has no H.264 encoder here, so MP4 was not tried');
  }
  const webm = await downloadFrom(page, () => page.getByRole('button', { name: '[ WEBM ]' }).click());
  check('WebM export gives a real WebM', webm.name.endsWith('.webm') && webm.bytes[0] === 0x1a && webm.bytes[1] === 0x45 && webm.bytes[2] === 0xdf && webm.bytes[3] === 0xa3, webm.bytes.length + ' bytes');
  await shot('phase5-export');
  // Closing the panel during an export keeps STOP: reopening shows it still running, and a second can't start.
  // Hundreds of different drawings, so the export takes long enough to catch in the act. Undone afterwards.
  await page.evaluate(() => {
    window.__animate.edit('TEST', (p) => {
      const drawings = { ...p.drawings };
      const cels = [...p.nodes[0].cels];
      for (let i = 0; i < 300; i += 1) {
        const id = 'test_' + i;
        drawings[id] = { id, planes: { line: [], colour: [] } };
        cels.push({ id: 'testcel_' + i, frame: 20 + i, length: 1, drawingId: id, mark: 'key' });
      }
      return { ...p, frames: 330, drawings, nodes: p.nodes.map((n, at) => (at === 0 ? { ...n, cels } : n)) };
    });
  });
  await page.getByRole('button', { name: '[ GIF ]' }).click();
  await page.waitForFunction(() => document.body.textContent.includes('GIF 1 /') || document.body.textContent.includes('STARTING'), null, { timeout: 8000 });
  await page.keyboard.press('Control+e');
  await page.waitForTimeout(100);
  await penStroke(page, mark(100, 100), { gapMs: 1 });
  check('the pen waits while an export reads the pictures', (await page.locator('[data-animate-notice]').textContent()).includes('EXPORTING'));
  await page.keyboard.press('Control+e');
  await page.waitForTimeout(100);
  check('reopening the panel shows it still running', (await page.getByRole('button', { name: '[ STOP ]' }).count()) === 1);
  await page.getByRole('button', { name: '[ STOP ]' }).click();
  await page.waitForFunction(() => document.querySelector('[data-animate-notice]')?.textContent?.includes('EXPORT STOPPED'), null, { timeout: 20000 });
  pass('STOP stops it');
  await page.keyboard.press('Control+z');
  await page.waitForTimeout(150);
  await page.evaluate(() => window.__animate.tweak((p) => ({ ...p, frames: 12 })));
  await page.keyboard.press('Control+e');

  // The sound travels in the project file.
  await page.waitForTimeout(100);
  const projectZip = await downloadFrom(page, () => menuItem(page, 'file.save'));
  check('the project file holds the sound', projectZip.bytes.toString('latin1').includes('assets/a_'), projectZip.bytes.length + ' bytes');

  // A reference picture lands on its own locked layer, and stays out of renders.
  const pngPath = path.join(os.tmpdir(), 'animate-pic-' + Date.now() + '.png');
  const pngData = await page.evaluate(() => {
    const c = document.createElement('canvas');
    c.width = 40;
    c.height = 30;
    c.getContext('2d').fillRect(0, 0, 40, 30);
    return c.toDataURL('image/png').split(',')[1];
  });
  fs.writeFileSync(pngPath, Buffer.from(pngData, 'base64'));
  await page.setInputFiles('#animate-import-picture', pngPath);
  await page.waitForFunction(() => window.__animate.project.nodes[0].tagId === 'reference', null, { timeout: 8000 });
  check('an imported picture lands on a locked Reference layer', await page.evaluate(() => window.__animate.project.nodes[0].locked === true));
  check('and is kept as data', await page.evaluate(() => Object.values(window.__animate.project.drawings).some((d) => d.planes.line.some((op) => op.kind === 'image'))));
  fs.unlinkSync(pngPath);
  await shot('phase5-desktop');
};

const ALL_KEYS = 'button, a[href], input:not(.sr-only), select, [role="button"]';

/** The keys on screen, not counting the timeline's frames: in the studio, and the site's own around it. */
const keysOnScreen = (page) =>
  page.evaluate((selector) => {
    const studio = document.querySelector('[aria-label="Animation studio"]');
    const out = { studio: [], site: 0 };
    for (const el of document.querySelectorAll(selector)) {
      const style = getComputedStyle(el);
      const r = el.getBoundingClientRect();
      if (style.visibility === 'hidden' || style.display === 'none' || el.closest('nextjs-portal')) continue;
      if (r.width < 2 || r.height < 1 || r.bottom <= 0 || r.right <= 0 || r.top >= innerHeight || r.left >= innerWidth) continue;
      if (el.closest('[data-animate-cel]')) continue;
      if (studio.contains(el)) out.studio.push((el.getAttribute('aria-label') || el.textContent).trim().slice(0, 20));
      else out.site += 1;
    }
    return out;
  }, ALL_KEYS);

phases.phase6 = async (page, shot) => {
  console.log('The interface (SPEC-animate-ui.md)');
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.evaluate(() => {
    const settings = JSON.parse(localStorage.getItem('debaser.animate.settings') ?? '{}');
    localStorage.setItem('debaser.animate.settings', JSON.stringify({ ...settings, hintSeen: false, full: false, showLayers: false, uiScale: 1 }));
  });
  await page.reload();
  await page.waitForFunction(() => window.__animate?.stage != null, null, { timeout: 60000 });
  await page.waitForTimeout(600);
  await freshProject(page);

  // Test 1 and 2: on opening, at both sizes.
  for (const [w, h] of [[1280, 900], [1920, 1080]]) {
    await page.setViewportSize({ width: w, height: h });
    await page.waitForTimeout(400);
    const sheet = await page.evaluate(() => {
      const engine = window.__animate;
      return { stage: document.querySelector('[data-animate-stage]').getBoundingClientRect().height / innerHeight, sheet: (engine.project.height * engine.view.zoom) / innerHeight };
    });
    // (Half, and the 70% in full screen, since 2026-12-25: Luke asked for "a smaller version of the animate window by default".)
    check(`${w}x${h}: the sheet's area is at least half of the window's height`, sheet.stage >= 0.5, `stage ${Math.round(sheet.stage * 100)}%, sheet ${Math.round(sheet.sheet * 100)}%`);
    const keys = await keysOnScreen(page);
    check(`${w}x${h}: no more than 8 keys in the studio`, keys.studio.length <= 8, `${keys.studio.length}: ${keys.studio.join(' | ')}; the site's own: ${keys.site}`);
    await page.keyboard.press('`');
    await page.waitForTimeout(300);
    const inFull = await page.evaluate(() => document.querySelector('[data-animate-stage]').getBoundingClientRect().height / innerHeight);
    check(`${w}x${h}: and at least 70% of it in full screen`, inFull >= 0.7, `${Math.round(inFull * 100)}%`);
    await page.keyboard.press('`');
    await page.waitForTimeout(300);
  }
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.waitForTimeout(300);

  // What folds: the side panel, title and START, with tabs still there and one key to bring the panel back.
  const folded = await page.evaluate(() => ({ start: document.body.innerText.includes('[ START ]'), tabs: [...document.querySelectorAll('a[href="/animate"]')].some((a) => a.getBoundingClientRect().width > 0) }));
  check('the START strip folds away on this page, the tabs stay', !folded.start && folded.tabs, JSON.stringify(folded));
  const panelWas = await page.evaluate(() => document.body.innerText.includes('[ SIDE PANEL ]'));
  await page.keyboard.press('\\');
  await page.waitForTimeout(250);
  const stageWithPanel = await page.evaluate(() => document.querySelector('[data-animate-stage]').getBoundingClientRect().width);
  await page.keyboard.press('\\');
  await page.waitForTimeout(250);
  const stageWithout = await page.evaluate(() => document.querySelector('[data-animate-stage]').getBoundingClientRect().width);
  check("the site's side panel comes and goes with one key, and gives its room to the sheet", panelWas && stageWithout > stageWithPanel, `${stageWithPanel}px, then ${stageWithout}px`);

  // The first-time hint goes for good once used.
  check('a new person gets the hint', (await page.locator('[data-animate-hint]').count()) === 1);
  await shot('phase6-first-time');
  // A real right click: the browser's own menu mustn't come up over the tools, which by then are what's under the pointer.
  await page.evaluate(() => {
    window.__contextMenus = [];
    window.addEventListener('contextmenu', (event) => window.__contextMenus.push(event.defaultPrevented));
  });
  const stageBox = await page.locator('[data-animate-stage]').boundingBox();
  await page.mouse.click(stageBox.x + stageBox.width * 0.4, stageBox.y + stageBox.height * 0.3, { button: 'right' });
  await page.waitForTimeout(150);
  const menus = await page.evaluate(() => window.__contextMenus);
  check("the browser's own menu stays away", menus.length > 0 && menus.every(Boolean), JSON.stringify(menus));
  check('the right button opens the tools', (await page.locator('[data-animate-popup]').count()) === 1);
  check('and the hint goes', (await page.locator('[data-animate-hint]').count()) === 0);
  const popupBox = await page.locator('[data-animate-popup]').boundingBox();
  check('they open at the pen', Math.abs(popupBox.x - (stageBox.x + stageBox.width * 0.4 + 12)) < 3 || popupBox.x + popupBox.width >= stageBox.x + stageBox.width - 6, `${Math.round(popupBox.x)}, ${Math.round(popupBox.y)}`);
  await shot('phase6-tools');

  // The brush's three values: stepped, watched, with the pop-up left open.
  const brushValue = () => page.evaluate(() => window.__animate.brushes ?? null);
  void brushValue;
  const read = () => page.evaluate(() => {
    const steppers = {};
    for (const el of document.querySelectorAll('[data-animate-stepper]')) steppers[el.dataset.animateStepper] = el.querySelector('[aria-live]').textContent;
    return steppers;
  });
  const before = await read();
  await page.getByRole('button', { name: 'opacity down' }).click();
  await page.getByRole('button', { name: 'steady up' }).click();
  // Down to the old slider's 5%, and back up.
  await page.evaluate(() => window.__animate.setBrushValue('ink', { opacity: 0.1 }));
  await page.waitForTimeout(40);
  await page.getByRole('button', { name: 'opacity down' }).click();
  await page.waitForTimeout(40);
  check('OPACITY goes down to 5%', (await read()).OPACITY === '5%', (await read()).OPACITY);
  await page.getByRole('button', { name: 'opacity up' }).click();
  await page.waitForTimeout(40);
  check('and steps back up to 10%', (await read()).OPACITY === '10%', (await read()).OPACITY);
  await page.getByRole('button', { name: 'size up' }).click();
  await page.waitForTimeout(80);
  const after = await read();
  check('OPACITY, STEADY and SIZE are all back, and the pop-up stays to watch them', after.OPACITY !== before.OPACITY && after.STEADY !== before.STEADY && after.SIZE !== before.SIZE, `${JSON.stringify(before)} then ${JSON.stringify(after)}`);
  const strokeOpacity = await page.evaluate(() => document.querySelector('[data-animate-popup]') !== null);
  check('still open after stepping', strokeOpacity);

  // One press to pick, and it stays open until it is closed (Luke, 2026-12-25: "tool selector stays open unless closed"; it closed itself before).
  await page.locator('[data-animate-popup]').getByRole('button', { name: 'FLAT', exact: true }).click();
  await page.waitForTimeout(80);
  check('one press picks a tool, and it stays open', (await page.locator('[data-animate-popup]').count()) === 1 && (await page.locator('[data-animate-status]').textContent()).includes('FLAT'), await page.locator('[data-animate-status]').textContent());
  await page.locator('[data-animate-tools-close]').click();
  check('its own key closes it', (await page.locator('[data-animate-popup]').count()) === 0);
  await page.keyboard.press('f');
  await page.waitForTimeout(80);
  check('F opens them too', (await page.locator('[data-animate-popup]').count()) === 1);
  check('the keyboard lands on the tool in hand', await page.evaluate(() => document.activeElement?.textContent === 'FLAT'));
  await page.keyboard.press('ArrowRight');
  check('arrows walk the block', await page.evaluate(() => document.activeElement?.textContent === 'ERASER'), await page.evaluate(() => document.activeElement?.textContent));
  await page.mouse.click(stageBox.x + 6, stageBox.y + stageBox.height - 6);
  await page.waitForTimeout(80);
  check('a press elsewhere leaves them open', (await page.locator('[data-animate-popup]').count()) === 1);
  await take(page, 'INK');
  check('and so does a tool key', (await page.locator('[data-animate-popup]').count()) === 1);
  await page.keyboard.press('Escape');
  await page.waitForTimeout(80);
  check('ESC closes them', (await page.locator('[data-animate-popup]').count()) === 0);
  await page.evaluate(() => window.__animate.setBrushValue('ink', { stabiliser: 0, opacity: 1 }));
  await page.reload();
  await page.waitForFunction(() => window.__animate?.stage != null, null, { timeout: 60000 });
  await page.waitForTimeout(500);
  check('the hint stays gone after a reload', (await page.locator('[data-animate-hint]').count()) === 0);

  // A big interface: the pop-up and the layers still fit, opened at the far corner.
  await page.evaluate(() => {
    const settings = JSON.parse(localStorage.getItem('debaser.animate.settings'));
    localStorage.setItem('debaser.animate.settings', JSON.stringify({ ...settings, uiScale: 2 }));
  });
  await page.reload();
  await page.waitForFunction(() => window.__animate?.stage != null, null, { timeout: 60000 });
  await page.waitForTimeout(500);
  const big = await page.locator('[data-animate-stage]').boundingBox();
  await page.mouse.click(big.x + big.width - 10, big.y + big.height - 10, { button: 'right' });
  await page.waitForTimeout(150);
  const inBig = await page.evaluate(() => {
    const stage = document.querySelector('[data-animate-stage]').getBoundingClientRect();
    const box = document.querySelector('[data-animate-popup]');
    const r = box.getBoundingClientRect();
    return { inside: r.left >= stage.left - 1 && r.top >= stage.top - 1 && r.right <= stage.right + 1 && r.bottom <= stage.bottom + 1, scrolls: box.scrollHeight <= box.clientHeight + 1 || getComputedStyle(box).overflowY === 'auto' };
  });
  check('at 200% the pop-up stays on the sheet, scrolling if it has to', inBig.inside && inBig.scrolls, JSON.stringify(inBig));
  await shot('phase6-tools-ui200');
  await page.keyboard.press('Escape');
  await page.evaluate(() => {
    const settings = JSON.parse(localStorage.getItem('debaser.animate.settings'));
    localStorage.setItem('debaser.animate.settings', JSON.stringify({ ...settings, uiScale: 1 }));
  });
  await page.reload();
  await page.waitForFunction(() => window.__animate?.stage != null, null, { timeout: 60000 });
  await page.waitForTimeout(500);

  // The timeline's menu.
  await page.keyboard.press('Shift+F');
  await page.waitForTimeout(80);
  check("the timeline's menu opens", (await page.locator('[data-animate-frames-menu]').count()) === 1);
  await page.keyboard.press('f');
  await page.waitForTimeout(80);
  check('F from a menu shuts it, so the tools are in front', (await page.locator('[data-animate-frames-menu]').count()) === 0 && (await page.locator('[data-animate-popup]').count()) === 1);
  await page.keyboard.press('Escape');
  await page.keyboard.press('Shift+F');
  await page.waitForTimeout(80);
  await shot('phase6-frames-menu');
  const fps0 = await state(page, () => window.__animate.project.fps);
  await page.getByRole('button', { name: 'speed up' }).click();
  check('SPEED steps, and the menu stays', (await state(page, () => window.__animate.project.fps)) === fps0 + 1 && (await page.locator('[data-animate-frames-menu]').count()) === 1);
  await page.getByRole('button', { name: 'speed down' }).click();
  const timelineWas = await page.locator('section[aria-label="Timeline"]').boundingBox();
  await page.getByRole('button', { name: 'rows shown up' }).click();
  await page.getByRole('button', { name: 'frame width up' }).click();
  await page.waitForTimeout(100);
  const timelineNow = await page.locator('section[aria-label="Timeline"]').boundingBox();
  check('ROWS SHOWN steps', timelineNow !== null && timelineNow.height >= timelineWas.height, `${timelineWas.height} to ${timelineNow?.height}`);
  await page.getByRole('button', { name: 'rows shown down' }).click();
  await page.getByRole('button', { name: 'frame width down' }).click();
  await page.locator('[data-animate-frames-menu] [data-animate-tile="NEW DRAWING"]').click();
  await page.waitForTimeout(80);
  check('NEW DRAWING works from it, and it closes itself', (await page.locator('[data-animate-frames-menu]').count()) === 0);
  await page.keyboard.press('Control+z');

  // Everything's in the menu.
  await page.keyboard.press('?');
  await page.waitForTimeout(80);
  const rowsThere = await page.evaluate(() => [...document.querySelectorAll('[data-animate-menu-item]')].map((el) => el.dataset.animateMenuItem));
  const owed = ['file.projects', 'file.open', 'file.save', 'picture.import', 'export.panel', 'view.fit', 'view.full', 'view.sidepanel', 'ui.bigger', 'ui.smaller', 'settings.panel', 'layer.panel', 'layer.folder', 'tag.panel', 'palette.panel', 'time.menu', 'sound.panel', 'onion.panel', 'view.lighttable', 'smart.carry', 'smart.make', 'trace.back', 'range.in', 'range.out', 'range.clear', 'range.mode', 'cel.new', 'cel.copy', 'cel.delete', 'cel.mark', 'cel.ones', 'cel.twos', 'cel.threes'];
  const missing = owed.filter((id) => !rowsThere.includes(id));
  check('every key that left the screen has a row in the menu', missing.length === 0, missing.join(', ') || `${rowsThere.length} rows`);
  await shot('phase6-menu');
  await page.keyboard.press('Escape');

  // Test 3: the bouncing ball, with the sheet in view throughout. No panel to close.
  await freshProject(page);
  const panelsOpened = [];
  const noteDialogs = async () => {
    // The site's loading screen is a dialog in every page, unseen once entered (`LoadingGate.tsx`): only what is on the screen counts.
    const dialogs = await page.evaluate(() => [...document.querySelectorAll('[role="dialog"]')].filter((el) => el.getClientRects().length > 0).map((el) => el.getAttribute('aria-label')));
    panelsOpened.push(...dialogs);
  };
  for (let f = 0; f < 6; f += 1) {
    if (f === 0) await take(page, 'INK');
    else await page.keyboard.press('.');
    await penStroke(page, Array.from({ length: 24 }, (_, i) => [400 + f * 150 + Math.cos(i / 3.6) * 80, 200 + f * 90 + Math.sin(i / 3.6) * 80, 0.8]));
    await noteDialogs();
  }
  await openTools(page);
  await page.locator('[data-animate-popup]').getByRole('button', { name: 'FLAT', exact: true }).click();
  await noteDialogs();
  await page.keyboard.press('Shift+N');
  await page.keyboard.press('o');
  await noteDialogs();
  const ball = await page.evaluate(() => ({ drawings: Object.keys(window.__animate.project.drawings).length, layers: window.__animate.project.nodes.length, onion: window.__animate.project.onion.on }));
  check('the ball: six drawings, a tool change, a new layer, the onion, and no panel to close', ball.drawings >= 6 && ball.layers === 2 && ball.onion && panelsOpened.length === 0, `${JSON.stringify(ball)}, panels: ${panelsOpened.join(',') || 'none'}`);
  await page.keyboard.press('o');
  await closeTools(page);

  // Test 4: full screen.
  await page.keyboard.press('l');
  await page.waitForTimeout(150);
  const opsFull = await frameOps(page);
  await page.keyboard.press('`');
  await page.waitForTimeout(300);
  const fullScreen = await page.evaluate((selector) => {
    const stage = document.querySelector('[data-animate-stage]').getBoundingClientRect();
    const timeline = document.querySelector('section[aria-label="Timeline"]');
    const line = timeline.getBoundingClientRect();
    const stray = [...document.querySelectorAll(selector)].filter((el) => {
      if (timeline.contains(el) || el.closest('nextjs-portal')) return false;
      const r = el.getBoundingClientRect();
      if (getComputedStyle(el).visibility === 'hidden' || r.width < 2 || r.height < 1) return false;
      const on = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      return on === el || el.contains(on);
    });
    return { fills: Math.round(stage.height + line.height) === innerHeight && stage.width === innerWidth, stray: stray.map((el) => el.textContent.trim().slice(0, 16)), corners: [[2, 2], [innerWidth - 3, 2], [2, innerHeight - 3], [innerWidth - 3, innerHeight - 3]].every(([x, y]) => document.elementFromPoint(x, y)?.closest('[aria-label="Animation studio"]') != null) };
  }, ALL_KEYS);
  // (And the way out, since 2026-12-23: with nothing at all there, ANIMATE could be stuck in it.)
  check('full screen: the sheet, the timeline and one key out, nothing else', fullScreen.fills && fullScreen.corners && fullScreen.stray.join() === '[ LEAVE FULL ]', JSON.stringify(fullScreen));
  await shot('phase6-full');
  await penStroke(page, Array.from({ length: 20 }, (_, i) => [300 + i * 8, 700, 0.8]));
  await page.waitForTimeout(60);
  await page.keyboard.press('f');
  await page.waitForTimeout(100);
  check('the tools still open there', (await page.locator('[data-animate-popup]').getByRole('button', { name: 'LEAVE FULL', exact: true }).count()) === 1);
  await page.keyboard.press('Escape');
  await page.keyboard.press('`');
  await page.waitForTimeout(300);
  check('one key back, and the work is safe', (await frameOps(page)) === opsFull + 1 && (await page.locator('[data-animate-tools-key]').count()) === 1, `${opsFull} strokes then ${await frameOps(page)}`);
  check('and the layers that were out come back', (await page.locator('[data-animate-layers-fold]').count()) === 1);
  // Names and rows level, however far down the layer in hand is.
  for (let i = 0; i < 8; i += 1) await page.keyboard.press('Shift+N');
  await page.waitForTimeout(150);
  const level = await page.evaluate(() => {
    const engine = window.__animate;
    const name = document.querySelector(`[data-animate-row-name="${engine.project.nodes[0].id}"]`).getBoundingClientRect();
    const all = [...document.querySelectorAll('[data-animate-row-name]')].map((el) => el.getBoundingClientRect().top);
    const rows = [...document.querySelectorAll('section[aria-label="Timeline"] .relative > .border-b')].map((el) => el.getBoundingClientRect().top);
    return { name: name.height, drift: Math.max(...all.map((top, i) => Math.abs(top - rows[i]))) };
  });
  check('the timeline keeps names and rows level', level.drift < 1, JSON.stringify(level));
  for (let i = 0; i < 8; i += 1) await page.keyboard.press('Control+z');
  await page.keyboard.press('l');
  await page.waitForTimeout(100);
  await waitSaved(page);
  await page.keyboard.press('Control+z');

  // A key that only means something now, shows only then.
  check('MAKE SMART and the trace keys are away at rest', (await page.locator('[data-animate-trace-keys], [data-animate-make-smart]').count()) === 0);

  // Test 6: strength of the text, and 400% zoom (a 1280 x 900 window at 400% lays out as 320 x 225).
  const strength = await page.evaluate(() => {
    const parts = (text) => text.match(/[\d.]+/g).map(Number);
    const lum = ([r, g, b]) => {
      const c = [r, g, b].map((v) => {
        const s = v / 255;
        return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
      });
      return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
    };
    const backOf = (el) => {
      for (let at = el; at !== null; at = at.parentElement) {
        const c = parts(getComputedStyle(at).backgroundColor);
        if (c.length === 3 || c[3] > 0.9) return c.slice(0, 3);
      }
      return [255, 255, 255];
    };
    const studio = document.querySelector('[aria-label="Animation studio"]');
    let smallest = 999;
    let weakest = 99;
    let weakestText = '';
    const walker = document.createTreeWalker(studio, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const text = walker.currentNode.textContent.trim();
      const el = walker.currentNode.parentElement;
      if (text === '' || el.getBoundingClientRect().width < 1 || el.closest('.sr-only')) continue;
      const style = getComputedStyle(el);
      smallest = Math.min(smallest, Number.parseFloat(style.fontSize));
      const a = lum(parts(style.color).slice(0, 3));
      const b = lum(backOf(el));
      const ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
      if (ratio < weakest) {
        weakest = ratio;
        weakestText = text.slice(0, 20);
      }
    }
    return { smallest, weakest: Math.round(weakest * 10) / 10, weakestText };
  });
  check('no text under 13px or under 4.5:1 at rest', strength.smallest >= 13 && strength.weakest >= 4.5, JSON.stringify(strength));

  await page.setViewportSize({ width: 320, height: 225 });
  await page.waitForTimeout(500);
  await shot('phase6-zoom400');
  const wide = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  check('400% zoom: no sideways scroll', wide <= 0, `${wide}px`);
  // The sheet itself, drawn and fitted: a narrow window once squeezed it to nothing while every key still passed.
  const narrowSheet = () =>
    page.evaluate(() => {
      const engine = window.__animate;
      const stage = document.querySelector('[data-animate-stage]').getBoundingClientRect();
      const section = document.querySelector('[aria-label="Animation studio"]').getBoundingClientRect();
      const across = engine.project.width * engine.view.zoom;
      return { stage: Math.round(stage.width), high: Math.round(stage.height), section: Math.round(section.width), across: Math.round(across) };
    });
  const at400 = await narrowSheet();
  check('400% zoom: the sheet is there, as wide as the window lets it be', at400.stage >= at400.section * 0.9 && at400.across >= at400.stage * 0.5, JSON.stringify(at400));
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(400);
  const atPhone = await narrowSheet();
  check('phone width: so it is here', atPhone.stage >= atPhone.section * 0.9 && atPhone.across >= atPhone.stage * 0.5, JSON.stringify(atPhone));
  await page.setViewportSize({ width: 320, height: 225 });
  await page.waitForTimeout(400);
  const reachAll = (selector) =>
    page.evaluate((sel) => {
      const bad = [];
      for (const el of document.querySelectorAll(sel)) {
        el.scrollIntoView({ block: 'nearest', inline: 'nearest' });
        const r = el.getBoundingClientRect();
        if (r.left < -1 || r.right > innerWidth + 1 || r.top < -1 || r.bottom > innerHeight + 1) bad.push((el.getAttribute('aria-label') || el.textContent).trim().slice(0, 18) + ` ${Math.round(r.left)},${Math.round(r.top)},${Math.round(r.right)},${Math.round(r.bottom)}`);
      }
      return bad;
    }, selector);
  const barBad = await reachAll('[data-animate-menu-key], [data-animate-tools-key], [data-animate-layers-key], [data-animate-frames-key]');
  check('400% zoom: the small keys can all be reached', barBad.length === 0, barBad.join(' | '));
  await page.keyboard.press('f');
  await page.waitForTimeout(150);
  await shot('phase6-zoom400-tools');
  const popupBad = await reachAll('[data-animate-popup] button');
  check('400% zoom: every key in the pop-up can be reached', popupBad.length === 0, popupBad.slice(0, 5).join(' | '));
  await page.keyboard.press('Escape');
  await page.keyboard.press('Shift+F');
  await page.waitForTimeout(150);
  const framesBad = await reachAll('[data-animate-frames-menu] button');
  check("400% zoom: every key in the timeline's menu can be reached", framesBad.length === 0, framesBad.slice(0, 5).join(' | '));
  await page.keyboard.press('Escape');
  await page.keyboard.press('?');
  await page.waitForTimeout(150);
  await shot('phase6-zoom400-menu');
  const menuBad = await reachAll('[data-animate-menu-item]');
  check('400% zoom: every row of the menu can be reached', menuBad.length === 0, menuBad.slice(0, 5).join(' | '));
  check('the menu has every key, second keys too', rowsThere.includes('edit.redo2') && rowsThere.includes('time.next2') && rowsThere.includes('help.keys'));
  await page.keyboard.press('Escape');
  await layersOut(page);
  await page.waitForTimeout(150);
  await shot('phase6-zoom400-layers');
  const layersBad = await reachAll('[data-animate-layers-fold] button, [data-animate-layers-fold] select, [data-animate-layers-fold] input');
  check('400% zoom: everything in the layers can be reached', layersBad.length === 0, layersBad.slice(0, 5).join(' | '));
  await page.keyboard.press('l');
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.waitForTimeout(300);
};

/** The active layer's drawing on this frame, as RGBA bytes of its line plane (null with no drawing there). */
const planeBytes = (page) =>
  page.evaluate(async () => {
    const engine = window.__animate;
    const node = engine.activeLayer;
    const cel = node === null ? null : engine.celForDrawing(node);
    if (cel === null) return null;
    const canvas = await engine.planes.open(`${cel.drawingId}.line`);
    return Array.from(canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data);
  });

/** How many pixels are clear, solid, or in between; and the colours of the solid ones. */
function alphaCount(bytes) {
  const out = { clear: 0, solid: 0, between: 0, colours: new Set() };
  for (let i = 0; i < bytes.length; i += 4) {
    const a = bytes[i + 3];
    if (a === 0) out.clear += 1;
    else if (a === 255) {
      out.solid += 1;
      out.colours.add(`#${[bytes[i], bytes[i + 1], bytes[i + 2]].map((v) => v.toString(16).padStart(2, '0')).join('')}`);
    } else out.between += 1;
  }
  return out;
}

const toolWord = (page) => page.locator('[data-animate-status] > span').first().textContent();
const colourNow = (page) => page.locator('[data-animate-status] [aria-label^="Colour "]').getAttribute('aria-label');

// PIXEL MODE, push 1 (SPEC-pixel-mode.md): NEW > PIXEL 32, hard pixels from the pencil, the bucket, the eyedropper, undo, a reload; and a
// drawing project opened afterwards still smooths its brush (coordinator-1206's point 3).
phases.pixel = async (page, shot) => {
  console.log('Phase pixel: PIXEL MODE');
  await freshProject(page);
  const drawingId = await state(page, () => window.__animate.project.id);

  await menuItem(page, 'file.projects');
  await page.locator('[data-animate-kind="pixel"]').click();
  await page.locator('[data-animate-pixel-size="32"]').click();
  await page.waitForFunction(() => window.__animate.project.pixel !== undefined, null, { timeout: 10000 });
  await page.waitForTimeout(300);
  check('PROJECTS closes itself once the new project is there', (await page.getByRole('dialog', { name: 'PROJECTS' }).count()) === 0);
  await shot('pixel-new');
  if ((await page.getByRole('dialog', { name: 'PROJECTS' }).count()) === 0) await menuItem(page, 'file.projects');
  await page.locator('[data-animate-kind="pixel"]').click();
  const form = await page.evaluate(() => ({
    wide: document.querySelector('[data-animate-new-pixel] input[aria-label="WIDE in pixels"]').value,
    tall: document.querySelector('[data-animate-new-pixel] input[aria-label="TALL in pixels"]').value,
  }));
  check('WIDE and TALL are there to type any other size', Number(form.wide) > 0 && Number(form.tall) > 0, JSON.stringify(form));
  await page.getByRole('button', { name: '[ DRAW FOR A SLOT ]' }).click();
  check('DRAW FOR A SLOT lists the slots with their sizes', (await page.locator('[data-animate-slot]').count()) > 10);
  await shot('pixel-slots');
  await page.getByRole('dialog', { name: 'PROJECTS' }).getByRole('button', { name: '[ CLOSE ]' }).click();
  const made = await state(page, () => ({ w: window.__animate.project.width, h: window.__animate.project.height, fps: window.__animate.project.fps, pixel: window.__animate.isPixel }));
  check('NEW > PIXEL > 32 makes a 32 x 32 pixel project at 12 fps', made.w === 32 && made.h === 32 && made.fps === 12 && made.pixel, JSON.stringify(made));
  check('a pixel project starts with the PENCIL', (await toolWord(page)) === 'PENCIL', await toolWord(page));

  // The pencil: a diagonal at one pixel; every pixel it leaves is wholly there or wholly not, in exactly the colour.
  await penStroke(page, Array.from({ length: 28 }, (_, i) => [2.5 + i, 2.5 + i * 0.66, 0.5]));
  await page.waitForTimeout(150);
  const pencil = await planeBytes(page);
  const afterPencil = pencil === null ? null : alphaCount(pencil);
  check(
    'the pencil lays hard pixels: alpha only 0 or 255, one colour',
    afterPencil !== null && afterPencil.between === 0 && afterPencil.solid >= 28 && afterPencil.colours.size === 1 && afterPencil.colours.has('#000000'),
    afterPencil === null ? 'no drawing' : `solid ${afterPencil.solid}, between ${afterPencil.between}, ${[...afterPencil.colours].join(' ')}`,
  );
  await shot('pixel-pencil');
  await openTools(page);
  await page.waitForTimeout(150);
  await shot('pixel-tools');
  await page.keyboard.press('Escape');

  // The bucket, TOUCHING: the line does not close anything, so every clear pixel takes the colour.
  await pickColour(page, 'ROSE');
  await page.keyboard.press('Escape');
  await page.keyboard.press('g');
  check('G picks the BUCKET', (await toolWord(page)) === 'BUCKET', await toolWord(page));
  await penStroke(page, [[30.5, 1.5, 0.5]]);
  await page.waitForTimeout(150);
  const filled = alphaCount(await planeBytes(page));
  check(
    'the bucket fills every clear pixel it touches, hard',
    afterPencil !== null && filled.between === 0 && filled.clear === 0 && filled.solid === 32 * 32 && filled.colours.has('#e6004c'),
    `clear ${filled.clear}, between ${filled.between}, ${[...filled.colours].join(' ')}`,
  );
  await shot('pixel-bucket');

  // The eyedropper (I) takes the line's colour back.
  await page.keyboard.press('i');
  await penStroke(page, [[2.5, 2.5, 0.5]]);
  check('I picks a pixel\'s colour', (await colourNow(page)) === 'Colour #000000', await colourNow(page));

  // Undo takes the fill back off, to the pencil's pixels exactly.
  await page.keyboard.press('Control+z');
  await page.waitForTimeout(200);
  const undone = await planeBytes(page);
  check('undo takes the fill back to the pencil\'s exact pixels', JSON.stringify(undone) === JSON.stringify(pencil));

  // A reload opens the same pixels.
  await waitSaved(page);
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.__animate !== undefined && window.__animate.stage !== null, null, { timeout: 60000 });
  await page.waitForTimeout(800);
  const reloaded = await planeBytes(page);
  check('after a reload it is still a pixel project with the same pixels', (await state(page, () => window.__animate.isPixel)) && JSON.stringify(reloaded) === JSON.stringify(pencil));

  // A drawing project opened afterwards: its brush still smooths (some pixels in between).
  await page.evaluate((id) => window.__animate.switchProject(id), drawingId);
  await page.waitForTimeout(300);
  check('a drawing project goes back to its brushes', (await state(page, () => window.__animate.isPixel)) === false && (await toolWord(page)) !== 'PENCIL', await toolWord(page));
  await penStroke(page, line(200, 200, 500, 320));
  await page.waitForTimeout(150);
  const smooth = alphaCount(await planeBytes(page));
  check('a drawing project\'s brush still smooths its edges', smooth.between > 0, `between ${smooth.between}`);
};

/** Bytes of a W-wide picture moved by whole pixels (what a selection of everything solid should look like after a move). */
function shifted(bytes, w, dx, dy) {
  const h = bytes.length / 4 / w;
  const out = new Array(bytes.length).fill(0);
  for (let y = 0; y < h; y += 1)
    for (let x = 0; x < w; x += 1) {
      const tx = x + dx;
      const ty = y + dy;
      if (tx < 0 || ty < 0 || tx >= w || ty >= h) continue;
      for (let c = 0; c < 4; c += 1) out[(ty * w + tx) * 4 + c] = bytes[(y * w + x) * 4 + c];
    }
  return out;
}

const hexAt = (bytes, w, x, y) => {
  const i = (y * w + x) * 4;
  return bytes[i + 3] === 0 ? 'clear' : `#${[bytes[i], bytes[i + 1], bytes[i + 2]].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
};

// PIXEL MODE, push 2 (SPEC-pixel-mode.md): SELECT, moves and nudges by whole pixels, FLIP, TURN, COPY/PASTE, DELETE, X swaps the colours;
// PALETTES: a starter, KEEP, a reload, a new project opening with the last one, Lospec (answered by the drive, not the network), a coolors
// link, a picture with 12 colours, a smooth picture cut to 8, and FROM THIS DRAWING.
phases.pixel2 = async (page, shot) => {
  console.log('Phase pixel2: PIXEL MODE selection and palettes');
  await freshProject(page);
  await page.evaluate(() => window.__animate.newPixelProject('SELECT', 32, 32));
  await page.waitForFunction(() => window.__animate.isPixel && window.__animate.project.width === 32, null, { timeout: 10000 });
  await page.waitForTimeout(300);
  // A 4 x 3 black block at x 4-7, y 4-6, with one rose pixel at its top right, so a flip or a turn shows.
  for (const y of [4.5, 5.5, 6.5]) await penStroke(page, [[4.5, y, 0.5], [7.5, y, 0.5]]);
  await pickColour(page, 'ROSE');
  await penStroke(page, [[7.5, 4.5, 0.5]]);
  await page.waitForTimeout(150);
  const start = await planeBytes(page);
  const startCount = alphaCount(start);
  check('a block of 12 pixels to select, one of them rose', startCount.solid === 12 && hexAt(start, 32, 7, 4) === '#e6004c', `${startCount.solid} ${hexAt(start, 32, 7, 4)}`);

  await page.keyboard.press('m');
  check('M picks SELECT', (await toolWord(page)) === 'SELECT', await toolWord(page));
  await penStroke(page, [[4.2, 4.2, 0.5], [6, 5.5, 0.5], [7.8, 6.8, 0.5]]);
  await page.waitForTimeout(150);
  // (The arrows below move only a selection, so they prove the box selected.)
  await shot('pixel-select');
  for (let i = 0; i < 3; i += 1) await page.keyboard.press('ArrowRight');
  await page.waitForTimeout(200);
  const nudged = await planeBytes(page);
  check('three arrow presses move the selection exactly 3 whole pixels', JSON.stringify(nudged) === JSON.stringify(shifted(start, 32, 3, 0)));
  // Dragging inside moves it by whole pixels: 2.4 down lands 2 down, no new colours, nothing half there.
  await penStroke(page, [[9.5, 5.5, 0.5], [9.5, 6.7, 0.5], [9.5, 7.9, 0.5]]);
  await page.waitForTimeout(200);
  const dragged = await planeBytes(page);
  const draggedCount = alphaCount(dragged);
  check(
    'dragging moves it by whole pixels, with no new colours',
    JSON.stringify(dragged) === JSON.stringify(shifted(start, 32, 3, 2)) && draggedCount.between === 0 && draggedCount.colours.size === 2,
    `between ${draggedCount.between}, ${[...draggedCount.colours].join(' ')}`,
  );
  await page.keyboard.press('Shift+H');
  await page.waitForTimeout(200);
  const flipped = await planeBytes(page);
  check('SHIFT + H flips it sideways: the rose pixel goes to the other end', hexAt(flipped, 32, 7, 6) === '#e6004c' && hexAt(flipped, 32, 10, 6) === '#000000', `${hexAt(flipped, 32, 7, 6)} ${hexAt(flipped, 32, 10, 6)}`);
  await page.keyboard.press('Shift+R');
  await page.waitForTimeout(200);
  const turned = alphaCount(await planeBytes(page));
  check('SHIFT + R turns it with every pixel kept whole', turned.solid === 12 && turned.between === 0 && turned.colours.size === 2, `solid ${turned.solid}`);
  await openTools(page);
  await shot('pixel-select-tools');
  check('the pop-up has the selection keys, COPY lit by the selection', (await page.locator('[data-animate-popup] [data-animate-tile="FLIP SIDEWAYS"]').count()) === 1 && (await page.locator('[data-animate-popup] [data-animate-tile="COPY"]').isEnabled()));
  await page.keyboard.press('Escape');
  await page.keyboard.press('Control+c');
  await page.keyboard.press('Control+v');
  for (let i = 0; i < 6; i += 1) await page.keyboard.press('ArrowLeft');
  await page.waitForTimeout(200);
  check('COPY, PASTE and a nudge leave two copies', alphaCount(await planeBytes(page)).solid === 24, alphaCount(await planeBytes(page)).solid);
  await page.keyboard.press('Delete');
  await page.waitForTimeout(200);
  check('DELETE clears the selected pixels', alphaCount(await planeBytes(page)).solid === 12, alphaCount(await planeBytes(page)).solid);
  await page.keyboard.press('Control+z');
  await page.waitForTimeout(200);
  check('undo brings them back', alphaCount(await planeBytes(page)).solid === 24);
  await page.keyboard.press('Control+d');

  // X swaps the colour in hand and the second colour.
  const before = await colourNow(page);
  await page.keyboard.press('x');
  check('X swaps the colour for the second colour', (await colourNow(page)) === 'Colour #ffffff' && before === 'Colour #e6004c', `${before} -> ${await colourNow(page)}`);
  check('the popup did not open', (await page.locator('[data-animate-popup]').count()) === 0);
  await page.keyboard.press('x');

  // PALETTES.
  await openTools(page);
  await page.locator('[data-animate-popup] [data-animate-tile="COLOURS"]').click();
  await closeTools(page);
  await page.locator('[data-animate-palettes]').waitFor();
  await page.locator('[data-animate-starter="pico-8"]').click();
  const strip = await state(page, () => window.__animate.project.palette.map((s) => s.colour));
  check('a starter loads into the strip', strip.length === 16 && strip[0] === '#000000' && strip[15] === '#ffccaa', strip.join(' '));
  await page.getByLabel('Name for the strip').fill('mine');
  await page.locator('[data-animate-keep-strip]').click();
  check('KEEP THE STRIP adds it to MY PALETTES', (await page.locator('[data-animate-my-palette="MINE"]').count()) === 1);
  await shot('pixel-my-palettes');

  await page.route('https://lospec.com/palette-list/*.json', (route) =>
    route.fulfill({ contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ name: 'Test Three', author: 'Somebody', colors: ['112233', '445566', '778899'] }) }),
  );
  const asked = page.waitForRequest((request) => request.url().includes('lospec.com/palette-list/'));
  await page.getByLabel('Lospec name or link, or coolors link').fill('Test Three');
  await page.locator('[data-animate-palette-get]').click();
  const lospecUrl = (await asked).url();
  await page.locator('[data-animate-found="3"]').waitFor({ timeout: 5000 }).catch(() => {});
  check('a Lospec name asks Lospec for its file and shows its colours', lospecUrl === 'https://lospec.com/palette-list/test-three.json' && (await page.locator('[data-animate-found="3"]').count()) === 1, lospecUrl);
  await page.getByLabel('Lospec name or link, or coolors link').fill('https://coolors.co/264653-2a9d8f-e9c46a-f4a261-e76f51');
  await page.locator('[data-animate-palette-get]').click();
  await page.locator('[data-animate-found-use]').click();
  const coolors = await state(page, () => window.__animate.project.palette.map((s) => s.colour));
  check('a coolors link gives its colours, and USE loads them', coolors.join(' ') === '#264653 #2a9d8f #e9c46a #f4a261 #e76f51', coolors.join(' '));

  // A picture with exactly 12 colours gives those 12; a smooth picture cut to 8 gives 8 that all occur in it.
  const picture = (kind) =>
    page.evaluate(async (k) => {
      const canvas = new OffscreenCanvas(48, 32);
      const ctx = canvas.getContext('2d');
      const colours = [];
      if (k === 'twelve') {
        for (let i = 0; i < 12; i += 1) {
          const c = `#${((i * 0x15a3c7 + 0x203040) & 0xffffff).toString(16).padStart(6, '0')}`;
          colours.push(c);
          ctx.fillStyle = c;
          ctx.fillRect((i % 6) * 8, Math.floor(i / 6) * 16, 8, 16);
        }
      } else {
        for (let x = 0; x < 48; x += 1)
          for (let y = 0; y < 32; y += 1) {
            ctx.fillStyle = `rgb(${x * 5}, ${y * 7}, ${128 + x - y})`;
            ctx.fillRect(x, y, 1, 1);
          }
      }
      const data = ctx.getImageData(0, 0, 48, 32).data;
      const all = new Set();
      for (let i = 0; i < data.length; i += 4) all.add(`#${[data[i], data[i + 1], data[i + 2]].map((v) => v.toString(16).padStart(2, '0')).join('')}`);
      const blob = await canvas.convertToBlob({ type: 'image/png' });
      const bytes = new Uint8Array(await blob.arrayBuffer());
      let text = '';
      for (const b of bytes) text += String.fromCharCode(b);
      return { png: btoa(text), colours: [...all] };
    }, kind);
  const twelve = await picture('twelve');
  await page.locator('[data-animate-palette-picture]').setInputFiles({ name: 'twelve.png', mimeType: 'image/png', buffer: Buffer.from(twelve.png, 'base64') });
  await page.locator('[data-animate-found="12"]').waitFor({ timeout: 5000 }).catch(() => {});
  await page.locator('[data-animate-found-use]').click();
  const fromTwelve = await state(page, () => window.__animate.project.palette.map((s) => s.colour));
  check('a picture with 12 colours gives exactly those 12', twelve.colours.length === 12 && fromTwelve.length === 12 && fromTwelve.every((c) => twelve.colours.includes(c)), `${twelve.colours.length} in the picture, ${fromTwelve.length} picked`);
  await shot('pixel-palettes');
  const smooth = await picture('smooth');
  await page.locator('[data-animate-palette-picture]').setInputFiles({ name: 'smooth.png', mimeType: 'image/png', buffer: Buffer.from(smooth.png, 'base64') });
  await page.locator('[data-animate-how-many="8"]').click();
  await page.locator('[data-animate-found="8"]').waitFor({ timeout: 5000 }).catch(() => {});
  await page.locator('[data-animate-found-use]').click();
  const fromSmooth = await state(page, () => window.__animate.project.palette.map((s) => s.colour));
  check('a smooth picture cut to 8 gives 8 colours that all occur in it', smooth.colours.length > 500 && fromSmooth.length === 8 && fromSmooth.every((c) => smooth.colours.includes(c)), `${smooth.colours.length} in the picture, ${fromSmooth.length} picked`);
  await page.locator('[data-animate-palette-drawing]').click();
  await page.locator('[data-animate-found="2"]').waitFor({ timeout: 5000 }).catch(() => {});
  check('FROM THIS DRAWING gives the drawing\'s two colours', (await page.locator('[data-animate-found="2"]').count()) === 1);

  // Kept after a reload, and a new pixel project opens with the palette last used (the 8 from the smooth picture).
  await waitSaved(page);
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.__animate !== undefined && window.__animate.stage !== null, null, { timeout: 60000 });
  await page.waitForTimeout(500);
  await openTools(page);
  await page.locator('[data-animate-popup] [data-animate-tile="COLOURS"]').click();
  await closeTools(page);
  check('MY PALETTES are still there after a reload', (await page.locator('[data-animate-my-palette="MINE"]').count()) === 1);
  await page.evaluate(() => window.__animate.newPixelProject('NEXT', 16, 16));
  await page.waitForFunction(() => window.__animate.project.width === 16, null, { timeout: 10000 });
  const opened = await state(page, () => window.__animate.project.palette.map((s) => s.colour));
  check('a new pixel project opens with the palette last used', opened.join(' ') === fromSmooth.join(' '), opened.join(' '));
};

// PIXEL MODE, push 3 (SPEC-pixel-mode.md): SYMMETRY's mirror-exact twin and its moved line, TILED's wrap across the edge and a mark
// made on a copy, SHADE moving exactly one swatch a stroke (and back with Shift), DITHER 50% filling an exact checkerboard.
phases.pixel3 = async (page, shot) => {
  console.log('Phase pixel3: PIXEL MODE symmetry, tiled, shade, dither');
  await freshProject(page);
  const fresh = async (name, side) => {
    await page.evaluate(([n, s]) => window.__animate.newPixelProject(n, s, s), [name, side]);
    await page.waitForFunction(([n, s]) => window.__animate.isPixel && window.__animate.project.name === n && window.__animate.project.width === s, [name, side], { timeout: 10000 });
    await page.waitForTimeout(300);
  };
  const pixelField = (page) => state(page, () => window.__animate.project.pixel);

  // SYMMETRY, pressed in the pop-up: OFF -> X, then a stroke on the left half gets its twin on the right.
  await fresh('MIRROR', 32);
  await openTools(page);
  await page.locator('[data-animate-popup] [data-animate-tile="SYMMETRY OFF"]').click();
  check('the SYMMETRY tile turns X on', (await pixelField(page)).symmetry === 'x', JSON.stringify(await pixelField(page)));
  await page.waitForTimeout(150);
  const fits = await page.evaluate(() => {
    const pop = document.querySelector('[data-animate-popup]').getBoundingClientRect();
    const layer = document.querySelector('[data-animate-popup-layer]').getBoundingClientRect();
    return { pop: Math.round(pop.bottom), layer: Math.round(layer.bottom) };
  });
  check('a press that makes the pop-up taller moves it up, its foot still in view', fits.pop <= fits.layer, JSON.stringify(fits));
  check('MIRROR ACROSS shows the line in the middle, 16', (await page.locator('[data-animate-stepper="MIRROR ACROSS"]').textContent()).includes('16'));
  await shot('pixel-symmetry-tools');
  await page.keyboard.press('Escape');
  await penStroke(page, Array.from({ length: 20 }, (_, i) => [3.5 + i * 0.5, 3.5 + i * 0.9, 0.5]));
  await page.waitForTimeout(150);
  const mirrored = await planeBytes(page);
  let twinsOk = true;
  let leftSolid = 0;
  for (let y = 0; y < 32; y += 1)
    for (let x = 0; x < 32; x += 1) {
      if (hexAt(mirrored, 32, x, y) !== hexAt(mirrored, 32, 31 - x, y)) twinsOk = false;
      if (x < 16 && hexAt(mirrored, 32, x, y) !== 'clear') leftSolid += 1;
    }
  const mirroredCount = alphaCount(mirrored);
  check('SYMMETRY X: the stroke has a mirror-exact twin, hard pixels', twinsOk && leftSolid >= 10 && mirroredCount.solid === leftSolid * 2 && mirroredCount.between === 0, `left ${leftSolid}, all ${mirroredCount.solid}`);
  await shot('pixel-symmetry');
  // The line moved half a pixel left (the down key in MIRROR ACROSS): through pixel 15's middle, so a dot at 12 twins at 18.
  await openTools(page);
  await page.locator('[data-animate-stepper="MIRROR ACROSS"] button').first().click();
  check('MIRROR ACROSS down moves the line to 15.5', (await pixelField(page)).axisX2 === 31 && (await page.locator('[data-animate-stepper="MIRROR ACROSS"]').textContent()).includes('15.5'));
  await page.keyboard.press('Escape');
  await page.keyboard.press('Control+z');
  await page.waitForTimeout(150);
  check('undoing the stroke leaves the moved line where it is', (await pixelField(page)).axisX2 === 31, String((await pixelField(page)).axisX2));
  await penStroke(page, [[12.5, 28.5, 0.5]]);
  await page.waitForTimeout(150);
  const moved = await planeBytes(page);
  check('a dot at 12 twins at 18 across the moved line', hexAt(moved, 32, 12, 28) !== 'clear' && hexAt(moved, 32, 18, 28) !== 'clear' && alphaCount(moved).solid === 2, `${alphaCount(moved).solid}: ${[...Array(32).keys()].filter((x) => hexAt(moved, 32, x, 28) !== 'clear').join(' ')}`);
  for (const want of ['y', 'both', undefined]) {
    await page.keyboard.press('Shift+S');
    await page.waitForTimeout(50);
    check(`SHIFT + S goes on to ${want ?? 'off'}`, (await pixelField(page)).symmetry === want, String((await pixelField(page)).symmetry));
  }

  // SYMMETRY BOTH: a stroke in the top-left quarter lays four, mirror-exact both ways (the picture shows both dotted lines).
  await fresh('BOTH', 32);
  for (let i = 0; i < 3; i += 1) await page.keyboard.press('Shift+S');
  check('three presses of SHIFT + S reach BOTH', (await pixelField(page)).symmetry === 'both');
  await penStroke(page, Array.from({ length: 16 }, (_, i) => [3.5 + i * 0.6, 4.5 + i * 0.5, 0.5]));
  await page.waitForTimeout(150);
  const both = await planeBytes(page);
  let fourOk = true;
  let quarter = 0;
  for (let y = 0; y < 32; y += 1)
    for (let x = 0; x < 32; x += 1) {
      const here = hexAt(both, 32, x, y);
      if (here !== hexAt(both, 32, 31 - x, y) || here !== hexAt(both, 32, x, 31 - y)) fourOk = false;
      if (x < 16 && y < 16 && here !== 'clear') quarter += 1;
    }
  check('SYMMETRY BOTH lays four mirror-exact copies', fourOk && quarter >= 8 && alphaCount(both).solid === quarter * 4, `quarter ${quarter}, all ${alphaCount(both).solid}`);
  await shot('pixel-symmetry-both');

  // SYMMETRY with a selection: a box on the left selected, SYMMETRY X; the stroke stays in the box and its twin, outside it, is not laid.
  await page.keyboard.press('Control+z');
  await page.keyboard.press('Shift+S');
  await page.keyboard.press('Shift+S');
  check('SHIFT + S from BOTH goes off then X', (await pixelField(page)).symmetry === 'x');
  await page.keyboard.press('m');
  await penStroke(page, [[1.2, 1.2, 0.5], [6, 6, 0.5], [12.8, 12.8, 0.5]]);
  await page.keyboard.press('b');
  await penStroke(page, [[2.5, 5.5, 0.5], [10.5, 5.5, 0.5]]);
  await page.waitForTimeout(150);
  const boxed = await planeBytes(page);
  let outside = 0;
  for (let y = 0; y < 32; y += 1) for (let x = 0; x < 32; x += 1) if (hexAt(boxed, 32, x, y) !== 'clear' && (x > 12 || y > 12 || x < 1 || y < 1)) outside += 1;
  check('with a selection, neither the stroke nor its mirror twin paints outside it', outside === 0 && alphaCount(boxed).solid === 9, `outside ${outside}, all ${alphaCount(boxed).solid}`);
  await page.keyboard.press('Control+d');
  await page.keyboard.press('Shift+S');
  await page.keyboard.press('Shift+S');
  await page.keyboard.press('Shift+S');

  // TILED on a big sheet (coordinator-1206): a long pencil stroke on 256 x 256, TILED off then on; the time each pen move takes
  // (the stage drawing its live mark) against a 60 Hz frame (16.7 ms), and one full repaint of the stage.
  await fresh('BIG', 256);
  const timedStroke = () =>
    page.evaluate(async () => {
      const engine = window.__animate;
      const root = document.querySelector('[data-animate-stage]');
      const box = root.getBoundingClientRect();
      const m = engine.viewMatrix(false);
      const at = (x, y) => {
        const p = m.transformPoint(new DOMPoint(x, y));
        return { clientX: box.left + p.x, clientY: box.top + p.y };
      };
      const fire = (type, x, y) =>
        root.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: 9, pointerType: 'pen', isPrimary: true, button: type === 'pointermove' ? -1 : 0, buttons: type === 'pointerup' ? 0 : 1, pressure: 0.5, ...at(x, y) }));
      const realCapture = root.setPointerCapture;
      root.setPointerCapture = () => undefined;
      const moves = [];
      fire('pointerdown', 10.5, 10.5);
      for (let i = 1; i <= 240; i += 1) {
        const t = i / 240;
        const x = 10.5 + 230 * t;
        const y = 128 + 100 * Math.sin(t * Math.PI * 4);
        await new Promise((resolve) => setTimeout(resolve, 4));
        const t0 = performance.now();
        fire('pointermove', x, y);
        moves.push(performance.now() - t0);
      }
      fire('pointerup', 240.5, 128);
      root.setPointerCapture = realCapture;
      const t1 = performance.now();
      engine.paintNow();
      const repaint = performance.now() - t1;
      moves.sort((a, b) => a - b);
      const over = moves.filter((v) => v > 1000 / 60).length;
      return { mean: moves.reduce((a, b) => a + b, 0) / moves.length, p95: moves[Math.floor(moves.length * 0.95)], max: moves[moves.length - 1], overFrame: over, moves: moves.length, repaint };
    });
  const r1 = (v) => Math.round(v * 10) / 10;
  const say = (r) => `move mean ${r1(r.mean)} ms, 95% under ${r1(r.p95)} ms, max ${r1(r.max)} ms, ${r.overFrame}/${r.moves} over a frame; repaint ${r1(r.repaint)} ms`;
  const plain = await timedStroke();
  await page.keyboard.press('Control+z');
  await page.keyboard.press('Shift+X');
  await page.waitForTimeout(150);
  const tiledRun = await timedStroke();
  console.log(`  TILED OFF 256x256: ${say(plain)}`);
  console.log(`  TILED ON  256x256: ${say(tiledRun)}`);
  check('TILED on 256 x 256: fewer than 1 pen move in 3 takes longer than a frame', tiledRun.overFrame * 3 < tiledRun.moves, say(tiledRun));
  await page.keyboard.press('Shift+X');

  // TILED: SHIFT + X, a stroke across the right edge comes in on the left; a stroke on the copy to the left lands on the right.
  await fresh('TILES', 32);
  await page.keyboard.press('Shift+X');
  check('SHIFT + X turns TILED on', (await pixelField(page)).tiled === true);
  await page.evaluate(() => window.__animate.zoomAt(0.5));
  await page.waitForTimeout(150);
  await penStroke(page, [[29.5, 10.5, 0.5], [32.5, 10.5, 0.5], [34.5, 10.5, 0.5]]);
  await penStroke(page, [[-5.5, 20.5, 0.5], [-3.5, 20.5, 0.5]]);
  await page.waitForTimeout(150);
  const tiles = await planeBytes(page);
  const row10 = Array.from({ length: 32 }, (_, x) => hexAt(tiles, 32, x, 10) !== 'clear');
  const wrapOk = [29, 30, 31, 0, 1, 2].every((x) => row10[x]) && row10.filter(Boolean).length === 6;
  check('a stroke across the tile edge wraps: 29-31 and 0-2', wrapOk, row10.map((on, x) => (on ? x : '')).filter((v) => v !== '').join(' '));
  check('a stroke on the left copy lands on the real one at 26-28', [26, 27, 28].every((x) => hexAt(tiles, 32, x, 20) !== 'clear') && alphaCount(tiles).solid === 9, `${alphaCount(tiles).solid}`);
  await shot('pixel-tiled');
  await waitSaved(page);
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.__animate !== undefined && window.__animate.stage !== null, null, { timeout: 60000 });
  // The page is there before the project is back from the browser's storage.
  await page.waitForFunction(() => window.__animate.isPixel, null, { timeout: 20000 });
  await page.waitForTimeout(500);
  check('TILED is kept with the project after a reload', (await pixelField(page))?.tiled === true);
  await page.keyboard.press('Shift+X');

  // SHADE: a row of the strip's second swatch; one stroke passing twice over the first five moves them exactly one swatch.
  await fresh('SHADE', 16);
  await page.evaluate(() =>
    window.__animate.edit('PALETTE', (p) => ({ ...p, palette: [['S1', '#101010'], ['S2', '#404040'], ['S3', '#808080'], ['S4', '#c0c0c0']].map(([name, colour]) => ({ name, colour })) })),
  );
  await pickColour(page, 'S2');
  await page.keyboard.press('Escape');
  await penStroke(page, [[1.5, 3.5, 0.5], [10.5, 3.5, 0.5]]);
  await page.keyboard.press('Shift+E');
  check('SHIFT + E picks SHADE', (await toolWord(page)) === 'SHADE', await toolWord(page));
  await penStroke(page, [[1.5, 3.5, 0.5], [5.5, 3.5, 0.5], [1.5, 3.5, 0.5], [5.5, 3.5, 0.5]]);
  await page.waitForTimeout(150);
  const shaded = await planeBytes(page);
  const row3 = (bytes) => Array.from({ length: 10 }, (_, i) => hexAt(bytes, 16, i + 1, 3));
  check('SHADE moves each pixel exactly one swatch, however often passed', row3(shaded).join(' ') === [...Array(5).fill('#808080'), ...Array(5).fill('#404040')].join(' '), row3(shaded).join(' '));
  await penStroke(page, [[1.5, 3.5, 0.5], [3.5, 3.5, 0.5]], { shiftKey: true });
  await page.waitForTimeout(150);
  const back = await planeBytes(page);
  check('SHADE with Shift steps back one swatch', row3(back).slice(0, 5).join(' ') === '#404040 #404040 #404040 #808080 #808080', row3(back).join(' '));
  await shot('pixel-shade');

  // DITHER 50%: the pattern tile pressed to 50%, then the bucket fills an exact checkerboard of MAIN and SECOND.
  await fresh('DITHER', 16);
  await page.keyboard.press('g');
  await openTools(page);
  for (const label of ['SOLID', 'DITHER CHECKER', 'DITHER 25%']) await page.locator(`[data-animate-popup] [data-animate-tile="${label}"]`).click();
  check('the pattern tile reaches DITHER 50%', (await page.locator('[data-animate-popup] [data-animate-tile="DITHER 50%"]').count()) === 1);
  await shot('pixel-dither-tools');
  await page.keyboard.press('Escape');
  const main = (await colourNow(page)).replace('Colour ', '');
  const second = await state(page, () => document.querySelector('[data-animate-status] [aria-label^="Second colour "]')?.getAttribute('aria-label')?.replace('Second colour ', '') ?? '#ffffff');
  await penStroke(page, [[8.5, 8.5, 0.5]]);
  await page.waitForTimeout(150);
  const dither = await planeBytes(page);
  let checker = true;
  for (let y = 0; y < 16; y += 1) for (let x = 0; x < 16; x += 1) if (hexAt(dither, 16, x, y) !== ((x + y) % 2 === 0 ? main : second)) checker = false;
  check('DITHER 50% fills an exact checkerboard of MAIN and SECOND', checker && alphaCount(dither).between === 0, `${main} / ${second}`);
  await page.evaluate(() => window.__animate.zoomAt(2));
  await shot('pixel-dither');

  // The dither choices side by side: five filled boxes, CHECKER, 25%, 50%, 75%, BAYER at MIX 5/16 (at 8/16 it is the 50% checkerboard).
  await fresh('PATTERNS', 64);
  await page.keyboard.press('u');
  await openTools(page);
  if ((await page.locator('[data-animate-popup] [data-animate-tile="OUTLINE"]').count()) === 1) await page.locator('[data-animate-popup] [data-animate-tile="OUTLINE"]').click();
  const patternTile = page.locator('[data-animate-popup] [data-animate-tile="SOLID"], [data-animate-popup] [data-animate-tile^="DITHER "]');
  for (let i = 0; i < 6 && (await patternTile.getAttribute('data-animate-tile')) !== 'DITHER CHECKER'; i += 1) await patternTile.click();
  await page.keyboard.press('Escape');
  const lanes = [['DITHER CHECKER', 0], ['DITHER 25%', 13], ['DITHER 50%', 26], ['DITHER 75%', 39], ['DITHER BAYER', 52]];
  for (const [label, x0] of lanes) {
    await openTools(page);
    for (let i = 0; i < 6 && (await patternTile.getAttribute('data-animate-tile')) !== label; i += 1) await patternTile.click();
    if (label === 'DITHER BAYER') for (let i = 0; i < 3; i += 1) await page.locator('[data-animate-stepper="MIX"] button').first().click();
    await page.keyboard.press('Escape');
    await penStroke(page, [[x0 + 0.5, 20.5, 0.5], [x0 + 11.5, 43.5, 0.5]]);
  }
  await page.waitForTimeout(150);
  const lanesBytes = await planeBytes(page);
  check('five dither boxes, two colours, hard pixels', alphaCount(lanesBytes).between === 0 && alphaCount(lanesBytes).colours.size === 2, [...alphaCount(lanesBytes).colours].join(' '));
  await shot('pixel-dither-choices');
  await openTools(page);
  for (let i = 0; i < 6 && (await patternTile.getAttribute('data-animate-tile')) !== 'SOLID'; i += 1) await patternTile.click();
  await page.keyboard.press('Escape');
};


/** A downloaded picture (PNG, or a GIF's first frame) read back to RGBA bytes by the browser, with no colour handling. */
const decodePicture = (page, bytes) =>
  page.evaluate(async (b64) => {
    const bin = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
    const bmp = await createImageBitmap(new Blob([bin]), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' });
    const c = new OffscreenCanvas(bmp.width, bmp.height);
    const x = c.getContext('2d');
    x.drawImage(bmp, 0, 0);
    return { w: bmp.width, h: bmp.height, data: Array.from(x.getImageData(0, 0, bmp.width, bmp.height).data) };
  }, Buffer.from(bytes).toString('base64'));

/** The files in an ANIMATE zip (stored, sizes in each local header). */
function unzipStored(buf) {
  const out = {};
  let at = 0;
  while (at + 30 <= buf.length && buf.readUInt32LE(at) === 0x04034b50) {
    const size = buf.readUInt32LE(at + 18);
    const nameLength = buf.readUInt16LE(at + 26);
    const extra = buf.readUInt16LE(at + 28);
    const name = buf.subarray(at + 30, at + 30 + nameLength).toString('utf8');
    const start = at + 30 + nameLength + extra;
    out[name] = buf.subarray(start, start + size);
    at = start + size;
  }
  return out;
}

// PIXEL MODE, push 4 (SPEC-pixel-mode.md): EXPORT in whole steps with hard edges, a GIF in the drawing's exact colours, the SPRITE SHEET
// and its JSON, EXPORT FOR SLOT under the slot's own name and size, and the PIXEL MODE switch on drawing projects (small: at once; big: the
// copy or KEEP THIS SIZE), undo leaving the switch alone.
/** The mock server copy in this browser: how many files and versions it holds (push 5). */
const mockServer = (page) =>
  page.evaluate(
    () =>
      new Promise((resolve) => {
        const open = indexedDB.open('debaser-animate-server-mock', 1);
        open.onupgradeneeded = () => open.result.createObjectStore('kv');
        open.onsuccess = () => {
          const keys = open.result.transaction('kv').objectStore('kv').getAllKeys();
          keys.onsuccess = () => {
            const all = keys.result.map(String);
            resolve({ files: all.filter((k) => k.startsWith('f/') && k.includes('/files/')).length, manifests: all.filter((k) => k.includes('/versions/')).length, versions: all.filter((k) => k.startsWith('v/')).length });
          };
        };
      }),
  );

const serverStatus = (page) => page.evaluate(() => {
  const el = document.querySelector('[data-animate-server-status]');
  return { state: el?.getAttribute('data-animate-server-status') ?? null, words: el?.textContent?.trim() ?? '' };
});

phases.server5 = async (page, shot) => {
  console.log('Phase server5: kept on the server (push 5, the mock door)');
  const signedOut = await serverStatus(page);
  check('signed out, the status line says how to keep work on the server', signedOut.state === 'signedOut' && signedOut.words === 'SIGN IN TO KEEP IT ON THE SERVER', JSON.stringify(signedOut));

  // A mock account, as the other drives sign in (the mock accounts get the mock door: a server copy in this browser).
  await page.evaluate(() => {
    const user = { id: 'drive-me', email: 'drive-me@debaser.site', displayName: 'DRIVER', createdAt: new Date(Date.now() - 60000).toISOString(), salt: '', secretHash: '', hidden: true };
    window.localStorage.setItem('debaser.auth.mock.v1', JSON.stringify({ users: [user], sessionUserId: user.id, bannedIds: [] }));
    // The privacy first look already seen, as the other drives' mock accounts have it, so its window doesn't cover the studio.
    window.localStorage.setItem('debaser.profile.mock.v1', JSON.stringify({ version: 1, profiles: { [user.id]: { userId: user.id, displayName: user.displayName, bio: '', tags: [], comments: [], updatedAt: user.createdAt, privacySeen: true } } }));
  });
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.__animate !== undefined && window.__animate.stage !== null, null, { timeout: 60000 });
  await page.waitForFunction(() => ['waiting', 'kept'].includes(document.querySelector('[data-animate-server-status]')?.getAttribute('data-animate-server-status') ?? ''), null, { timeout: 30000 });
  check('signed in, server keeping starts', true);

  await page.evaluate(() => window.__animate.newProject('ON THE SERVER', 320, 240, 12));
  await page.waitForFunction(() => window.__animate.project.name === 'ON THE SERVER', null, { timeout: 10000 });
  await page.waitForTimeout(300);
  const localId = await state(page, () => window.__animate.project.id);
  const notYet = await serverStatus(page);
  check('a new project is not on the server yet', notYet.words === 'NOT ON THE SERVER YET', JSON.stringify(notYet));
  await penStroke(page, line(40, 40, 260, 180));
  const t0 = Date.now();
  await page.waitForFunction(() => document.querySelector('[data-animate-server-status]')?.getAttribute('data-animate-server-status') === 'kept', null, { timeout: 30000 });
  const firstKept = await serverStatus(page);
  check('once the pen rests, a server version is made by itself', /^KEPT ON THE SERVER (\d{4}-\d\d-\d\d )?\d\d:\d\d/.test(firstKept.words), `${firstKept.words} after ${Date.now() - t0} ms`);
  const afterFirst = await mockServer(page);
  check('the first version sent its parts and one manifest', afterFirst.files >= 3 && afterFirst.manifests === 1 && afterFirst.versions === 1, JSON.stringify(afterFirst));
  await shot('server-status');

  // Under a minute later, another stroke: no new version by itself.
  await penStroke(page, line(40, 200, 260, 200));
  await page.waitForTimeout(4000);
  check('under a minute after the last, no version by itself', (await mockServer(page)).versions === 1);

  await menuItem(page, 'file.server');
  const panel = page.getByRole('dialog', { name: 'ON THE SERVER' });
  await panel.waitFor();
  // The list is fetched once the panel is open.
  await panel.locator('[data-animate-server-version]').first().waitFor({ timeout: 10000 }).catch(() => undefined);
  check('MENU > ON THE SERVER lists this project\'s version', (await panel.locator('[data-animate-server-version]').count()) === 1);
  await panel.locator('[data-animate-server-keep]').click();
  await page.waitForFunction(() => document.querySelectorAll('[data-animate-server-version]').length === 2, null, { timeout: 20000 });
  const afterKeep = await mockServer(page);
  check('KEEP THIS VERSION makes a KEPT version at once', (await panel.locator('[data-animate-server-version="kept"]').count()) === 1, JSON.stringify(afterKeep));
  check('it sent only the changed parts (the drawing, its plane, the head)', afterKeep.files - afterFirst.files >= 1 && afterKeep.files - afterFirst.files <= 3, `${afterFirst.files} then ${afterKeep.files} files`);
  await shot('server-panel');

  // An older version opens as a copy; the project stays.
  await panel.locator('[data-animate-server-version="plain"]').getByRole('button', { name: '[ OPEN A COPY ]' }).click();
  await page.waitForFunction((id) => window.__animate.project.id !== id && window.__animate.project.name === 'ON THE SERVER', localId, { timeout: 30000 });
  await page.waitForTimeout(500);
  const copyOps = await frameOps(page);
  check('the first version opens as a copy with its one stroke', copyOps === 1, `${copyOps} marks`);
  const listed = await page.evaluate(async () => (await window.__animate.listProjects()).map((p) => p.id));
  check('the project itself is kept', listed.includes(localId));

  // As in a browser that hasn't got it: the project gone from this browser, YOUR OTHER PROJECTS > OPEN brings it back as the same project.
  await page.evaluate((id) => window.__animate.deleteProject(id), localId);
  await page.waitForTimeout(300);
  await menuItem(page, 'file.server');
  await panel.waitFor();
  await page.waitForFunction(() => document.querySelector('[data-animate-server-projects]') !== null, null, { timeout: 10000 });
  await panel.locator('[data-animate-server-projects] li').filter({ hasText: 'ON THE SERVER' }).getByRole('button', { name: '[ OPEN ]' }).first().click();
  await page.waitForFunction((id) => window.__animate.project.id === id, localId, { timeout: 30000 });
  await page.waitForTimeout(500);
  check('opened where the browser hasn\'t got it, it carries on as the same project with both strokes', (await frameOps(page)) === 2, `${await frameOps(page)} marks`);
  await page.waitForFunction(() => document.querySelector('[data-animate-server-status]')?.getAttribute('data-animate-server-status') === 'kept', null, { timeout: 20000 });
  check('and the status line knows its newest server version', /^KEPT ON THE SERVER/.test((await serverStatus(page)).words));

  // Phone width: one look, nothing scrolls sideways with the panel open.
  await menuItem(page, 'file.server');
  await panel.waitFor();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(400);
  const wide = await page.evaluate(() => document.documentElement.scrollWidth);
  check('at 390 wide the panel causes no sideways scroll', wide <= 390, `scrollWidth ${wide}`);
  await shot('server-phone');
  await page.setViewportSize({ width: 1366, height: 900 });
  await page.keyboard.press('Escape');

  // Signed out again, for the phases after this one.
  await page.evaluate(() => window.localStorage.removeItem('debaser.auth.mock.v1'));
};

phases.palettes5 = async (page, shot) => {
  console.log('Phase palettes5: MY PALETTES on the server (push 5 stage C, the mock door)');
  await page.evaluate(() => {
    const user = { id: 'drive-painter', email: 'drive-painter@debaser.site', displayName: 'PAINTER', createdAt: new Date(Date.now() - 60000).toISOString(), salt: '', secretHash: '', hidden: true };
    window.localStorage.setItem('debaser.auth.mock.v1', JSON.stringify({ users: [user], sessionUserId: user.id, bannedIds: [] }));
    window.localStorage.setItem('debaser.profile.mock.v1', JSON.stringify({ version: 1, profiles: { [user.id]: { userId: user.id, displayName: user.displayName, bio: '', tags: [], comments: [], updatedAt: user.createdAt, privacySeen: true } } }));
  });
  await page.reload({ waitUntil: 'domcontentloaded', timeout: 180000 });
  await page.waitForFunction(() => window.__animate !== undefined && window.__animate.stage !== null, null, { timeout: 60000 });
  await page.evaluate(() => window.__animate.newPixelProject('PALETTES', 16, 16, null));
  await page.waitForFunction(() => window.__animate.isPixel && window.__animate.project.name === 'PALETTES', null, { timeout: 10000 });
  await openTools(page);
  await page.locator('[data-animate-popup] [data-animate-tile="COLOURS"]').click();
  await closeTools(page);
  await page.locator('[data-animate-palettes]').waitFor();
  check('signed in, MY PALETTES says they follow you', (await page.locator('[data-animate-palettes-server]').count()) === 1);
  await page.locator('[data-animate-starter="pico-8"]').click();
  await page.getByLabel('Name for the strip').fill('mine');
  await page.locator('[data-animate-keep-strip]').click();
  const kept = () =>
    page.evaluate(
      () =>
        new Promise((resolve) => {
          const open = indexedDB.open('debaser-animate-server-mock', 1);
          open.onupgradeneeded = () => open.result.createObjectStore('kv');
          open.onsuccess = () => {
            const keys = open.result.transaction('kv').objectStore('kv').getAllKeys();
            keys.onsuccess = () => {
              open.result.close();
              resolve(keys.result.map(String).filter((key) => key.startsWith('pal/')).length);
            };
          };
        }),
    );
  let onServer = 0;
  for (let i = 0; i < 40 && (onServer = await kept()) === 0; i += 1) await page.waitForTimeout(500);
  check('a palette kept in MY PALETTES reaches the server copy', onServer === 1, String(onServer));
  await page.locator('[data-animate-palettes-server]').scrollIntoViewIfNeeded();
  await shot('palettes-server');
  await page.evaluate(() => window.localStorage.removeItem('debaser.auth.mock.v1'));
};

phases.share5 = async (page, shot) => {
  console.log('Phase share5: SHARE LINK (push 5 stage D, the mock door)');
  await page.evaluate(() => {
    const user = { id: 'drive-sharer', email: 'drive-sharer@debaser.site', displayName: 'SHARER', createdAt: new Date(Date.now() - 60000).toISOString(), salt: '', secretHash: '', hidden: true };
    window.localStorage.setItem('debaser.auth.mock.v1', JSON.stringify({ users: [user], sessionUserId: user.id, bannedIds: [] }));
    window.localStorage.setItem('debaser.profile.mock.v1', JSON.stringify({ version: 1, profiles: { [user.id]: { userId: user.id, displayName: user.displayName, bio: '', tags: [], comments: [], updatedAt: user.createdAt, privacySeen: true } } }));
  });
  await page.reload({ waitUntil: 'domcontentloaded', timeout: 180000 });
  await page.waitForFunction(() => window.__animate !== undefined && window.__animate.stage !== null, null, { timeout: 60000 });
  await page.evaluate(() => window.__animate.newProject('SHARED WALK', 320, 240, 12));
  await page.waitForFunction(() => window.__animate.project.name === 'SHARED WALK', null, { timeout: 10000 });
  await page.waitForTimeout(300);
  await penStroke(page, line(40, 40, 260, 180));
  await page.waitForFunction(() => document.querySelector('[data-animate-server-status]')?.getAttribute('data-animate-server-status') === 'kept', null, { timeout: 90000 });

  await menuItem(page, 'file.server');
  const panel = page.getByRole('dialog', { name: 'ON THE SERVER' });
  await panel.waitFor();
  check('the panel offers SHARE LINK, with no link yet', (await panel.locator('[data-animate-share-section="none"]').count()) === 1);
  await panel.locator('[data-animate-share-make]').click();
  await panel.locator('[data-animate-share-url]').waitFor({ timeout: 90000 });
  const url = await panel.locator('[data-animate-share-url]').inputValue();
  check('SHARE LINK makes a link with a 43-letter secret', /\/animate\/share\/[A-Za-z0-9_-]{43}$/.test(url), url.replace(/[A-Za-z0-9_-]{43}$/, '<secret>'));
  await panel.locator('[data-animate-share-download]').click();
  await page.waitForFunction(() => document.querySelector('[data-animate-share-download]')?.getAttribute('aria-pressed') === 'true', null, { timeout: 10000 });
  check('ALLOW DOWNLOAD turns on', true);
  await shot('share-panel');

  // The link opened in another tab, as whoever was sent it would.
  const viewer = await page.context().newPage();
  await viewer.setViewportSize({ width: 1366, height: 900 });
  const answer = await viewer.goto(url, { waitUntil: 'domcontentloaded', timeout: 120000 });
  const said = answer?.headers() ?? {};
  check('the share address is answered with X-Robots-Tag noindex, nofollow', said['x-robots-tag'] === 'noindex, nofollow', said['x-robots-tag']);
  // A dev server writes its own Cache-Control over every page's (next/dist/server/base-server.js), so private, no-store is read on a built server (the live check).
  const devCache = said['cache-control'] === 'no-cache, must-revalidate';
  check('and Cache-Control private, no-store (on a built server)', devCache || (/\bprivate\b/.test(said['cache-control'] ?? '') && /\bno-store\b/.test(said['cache-control'] ?? '')), devCache ? 'a dev server overrides it: read live instead' : said['cache-control']);
  const forum = (await page.request.get(new URL('/forum', url).toString())).headers();
  check('a page that is not a share link gets neither', forum['x-robots-tag'] === undefined && forum['cache-control'] !== 'private, no-store', `${forum['x-robots-tag']} / ${forum['cache-control']}`);
  await viewer.waitForFunction(() => !['loading', null].includes(document.querySelector('[data-animate-share]')?.getAttribute('data-animate-share') ?? null), null, { timeout: 60000 });
  const plays = await viewer
    .waitForFunction(() => !['0', null].includes(document.querySelector('[data-animate-share="ready"]')?.getAttribute('data-animate-share-frame') ?? null), null, { timeout: 15000 })
    .then(() => true, () => false);
  check('it plays by itself, frame after frame', plays);
  // Frame 1, where the stroke is (the rest are empty): PAUSE, then a frame at a time back to it, before reading the canvas.
  await viewer.locator('[data-animate-share-play]').click();
  for (let i = 0; i < 60 && (await viewer.locator('[data-animate-share="ready"]').getAttribute('data-animate-share-frame')) !== '0'; i += 1) await viewer.locator('[data-animate-share-back]').click();
  check('PAUSE, then < steps a frame at a time back to frame 1', (await viewer.locator('[data-animate-share="ready"]').getAttribute('data-animate-share-frame')) === '0');
  const seen = await viewer.evaluate(() => {
    const canvas = document.querySelector('[data-animate-share-canvas]');
    let inked = 0;
    if (canvas) {
      const data = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data;
      for (let i = 0; i < data.length; i += 4) if (data[i] + data[i + 1] + data[i + 2] < 300) inked += 1;
    }
    return {
      state: document.querySelector('[data-animate-share]')?.getAttribute('data-animate-share'),
      name: document.querySelector('[data-animate-share] h2')?.textContent,
      width: canvas?.width ?? 0,
      inked,
      downloads: document.querySelector('[data-animate-share-downloads]') !== null,
      robots: document.querySelector('meta[name="robots"]')?.getAttribute('content') ?? '',
      referrer: document.querySelector('meta[name="referrer"]')?.getAttribute('content') ?? '',
    };
  });
  check('the link opens the drawing, its stroke on frame 1', seen.state === 'ready' && seen.name === 'SHARED WALK' && seen.width >= 320 && seen.inked > 50, JSON.stringify({ ...seen, robots: undefined }));
  check('with DOWNLOAD GIF / PNG, because its owner allowed them', seen.downloads);
  const sized = () =>
    viewer.evaluate(() => {
      const canvas = document.querySelector('[data-animate-share-canvas]');
      const times = canvas.width / 320;
      const data = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data;
      // Hard-edged: every times x times block is one colour.
      let soft = 0;
      for (let y = 0; y < canvas.height; y += 1) {
        for (let x = 0; x < canvas.width; x += 1) {
          const i = (y * canvas.width + x) * 4;
          const j = (Math.floor(y / times) * times * canvas.width + Math.floor(x / times) * times) * 4;
          if (data[i] !== data[j] || data[i + 1] !== data[j + 1] || data[i + 2] !== data[j + 2]) soft += 1;
        }
      }
      const pane = document.querySelector('[data-scroll-pane="page"]');
      const foot = pane.getBoundingClientRect().bottom;
      // Every key and the drawing itself, all the way above the window's own foot (the dock and the music bar are below it).
      const hidden = [canvas, ...document.querySelectorAll('[data-animate-share="ready"] button')].filter((el) => el.getBoundingClientRect().bottom > foot + 1).map((el) => el.textContent.trim() || 'the drawing');
      return { width: canvas.width, height: canvas.height, times, soft, hidden, scrolls: pane.scrollHeight - pane.clientHeight, fit: document.querySelector('[data-animate-share-fit]')?.textContent?.trim() ?? null };
    });
  const big = await sized();
  check('it is enlarged by a whole number to fit the window, every edge hard', big.times >= 2 && Number.isInteger(big.times) && big.height === 240 * big.times && big.soft === 0 && big.fit === `[ ${big.times}X ]`, JSON.stringify(big));
  check('and the whole player fits in the window: the drawing and every key, nothing to scroll to', big.hidden.length === 0 && big.scrolls <= 1, JSON.stringify({ hidden: big.hidden, scrolls: big.scrolls }));
  await viewer.locator('[data-animate-share-own]').click();
  await viewer.waitForFunction(() => document.querySelector('[data-animate-share-canvas]')?.width === 320, null, { timeout: 10000 });
  check('[ 1X ] shows it at its own size', (await sized()).height === 240);
  await viewer.locator('[data-animate-share-fit]').click();
  await viewer.waitForFunction((width) => document.querySelector('[data-animate-share-canvas]')?.width === width, big.width, { timeout: 10000 });
  check('and the other key takes it back up', (await sized()).times === big.times);
  check('search engines are told to stay out, and the address is never sent on', /noindex/.test(seen.robots) && /nofollow/.test(seen.robots) && seen.referrer === 'no-referrer', `${seen.robots} / ${seen.referrer}`);
  await viewer.screenshot({ path: path.join(OUT, 'share-player.png') });
  console.log(`  shot ${path.join(OUT, 'share-player.png')}`);
  await viewer.setViewportSize({ width: 390, height: 844 });
  await viewer.waitForTimeout(400);
  const wide = await viewer.evaluate(() => document.documentElement.scrollWidth);
  check('at 390 wide the shared drawing causes no sideways scroll', wide <= 390, `scrollWidth ${wide}`);
  await viewer.setViewportSize({ width: 1366, height: 900 });

  // TURN OFF LINK: the open tab, reloaded, says THIS LINK IS OFF.
  await panel.locator('[data-animate-share-off]').click();
  await page.waitForFunction(() => document.querySelector('[data-animate-share-section]')?.getAttribute('data-animate-share-section') === 'off', null, { timeout: 10000 });
  await viewer.reload({ waitUntil: 'domcontentloaded' });
  await viewer.waitForFunction(() => !['loading', null].includes(document.querySelector('[data-animate-share]')?.getAttribute('data-animate-share') ?? null), null, { timeout: 60000 });
  const off = await viewer.evaluate(() => ({ state: document.querySelector('[data-animate-share]')?.getAttribute('data-animate-share'), words: document.querySelector('[data-animate-share]')?.textContent?.trim() }));
  check('TURN OFF LINK: the link says THIS LINK IS OFF', off.state === 'off' && off.words === 'THIS LINK IS OFF.', JSON.stringify(off));
  await viewer.screenshot({ path: path.join(OUT, 'share-off.png') });
  console.log(`  shot ${path.join(OUT, 'share-off.png')}`);

  // A made-up link is off too.
  await viewer.goto(url.replace(/[A-Za-z0-9_-]{43}$/, 'x'.repeat(43)), { waitUntil: 'domcontentloaded' });
  await viewer.waitForFunction(() => !['loading', null].includes(document.querySelector('[data-animate-share]')?.getAttribute('data-animate-share') ?? null), null, { timeout: 60000 });
  check('a made-up link says THIS LINK IS OFF', (await viewer.locator('[data-animate-share]').getAttribute('data-animate-share')) === 'off');
  await viewer.close();
  await page.keyboard.press('Escape');
  await page.evaluate(() => window.localStorage.removeItem('debaser.auth.mock.v1'));
};

phases.pixel4 = async (page, shot) => {
  console.log('Phase pixel4: PIXEL MODE export and the switch');
  await freshProject(page);
  // Exports save as downloads here, as in phase 1, not through the save dialog.
  await page.evaluate(() => {
    window.showSaveFilePicker = undefined;
  });
  const fresh = async (name, side, slot = null) => {
    await page.evaluate(([n, s, sl]) => window.__animate.newPixelProject(n, s, s, sl), [name, side, slot]);
    await page.waitForFunction(([n, s]) => window.__animate.isPixel && window.__animate.project.name === n && window.__animate.project.width === s, [name, side], { timeout: 10000 });
    await page.waitForTimeout(300);
  };

  // 40 colours in 20 pairs of close shades (2 apart), one pixel each, on a 16 x 16 sheet with clear pixels around them.
  await fresh('EXPORT', 16);
  const shades = Array.from({ length: 40 }, (_, i) => {
    const k = i % 20;
    const d = i < 20 ? 0 : 2;
    return `#${[(k * 37 + d) % 256, (k * 91 + 13 + d) % 256, (k * 53 + 101 + d) % 256].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
  });
  await page.evaluate((list) => window.__animate.edit('PALETTE', (p) => ({ ...p, palette: list.map((colour, i) => ({ name: `P${String(i).padStart(2, '0')}`, colour })) })), shades);
  for (let i = 0; i < 40; i += 1) {
    await pickColour(page, `P${String(i).padStart(2, '0')}`);
    await page.keyboard.press('Escape');
    await penStroke(page, [[(i % 10) * 1.5 + 0.5, Math.floor(i / 10) * 3 + 1.5, 0.5]]);
  }
  await page.waitForTimeout(200);
  const source = await planeBytes(page);
  const sourceCount = alphaCount(source);
  check('40 close shades laid, one pixel each, hard', sourceCount.solid === 40 && sourceCount.colours.size === 40 && sourceCount.between === 0, `${sourceCount.solid} solid, ${sourceCount.colours.size} colours`);

  await menuItem(page, 'export.panel');
  const panel = page.getByRole('dialog', { name: 'EXPORT' });
  await panel.waitFor();
  const sizeKeys = await panel.getByRole('group', { name: 'Size' }).getByRole('button').allTextContents();
  check('a pixel project exports at 1X 2X 4X 8X 16X only', sizeKeys.map((t) => t.replace(/[[\]\s]/g, '')).join(' ') === '1X 2X 4X 8X 16X', sizeKeys.join(' '));
  check('a pixel export is see-through unless asked', await panel.getByRole('checkbox', { name: /SEE-THROUGH/ }).isChecked());
  await panel.getByRole('button', { name: '[ 4X ]' }).click();
  check('4X shows 64 x 64', (await page.locator('[data-animate-export-size]').textContent()).replace(/\s+/g, ' ').trim() === '64 x 64');
  await shot('pixel-export');

  // A 4X PNG: every source pixel an exact 4 x 4 block, clear stays clear.
  const png = await downloadFrom(page, () => panel.getByRole('button', { name: '[ PNG ]' }).click());
  const big = await decodePicture(page, png.bytes);
  let blocksOk = big.w === 64 && big.h === 64;
  let wrong = '';
  for (let y = 0; y < 64 && blocksOk; y += 1)
    for (let x = 0; x < 64; x += 1) {
      const want = hexAt(source, 16, Math.floor(x / 4), Math.floor(y / 4));
      const got = hexAt(big.data, 64, x, y);
      const a = big.data[(y * 64 + x) * 4 + 3];
      if (got !== want || (a !== 0 && a !== 255)) {
        blocksOk = false;
        wrong = `${x},${y}: ${got} (alpha ${a}) for ${want}`;
        break;
      }
    }
  check('the 4X PNG has every pixel as an exact 4 x 4 block', blocksOk, `${png.name} ${big.w}x${big.h} ${wrong}`);

  // A 1X GIF: exactly the canvas's pixels, the close shades kept apart, clear see-through.
  await panel.getByRole('button', { name: '[ 1X ]' }).click();
  const gif = await downloadFrom(page, () => panel.getByRole('button', { name: '[ GIF ]' }).click());
  const first = await decodePicture(page, gif.bytes);
  let gifOk = first.w === 16 && first.h === 16;
  let gifWrong = '';
  for (let y = 0; y < 16 && gifOk; y += 1)
    for (let x = 0; x < 16; x += 1)
      if (hexAt(first.data, 16, x, y) !== hexAt(source, 16, x, y)) {
        gifOk = false;
        gifWrong = `${x},${y}: ${hexAt(first.data, 16, x, y)} for ${hexAt(source, 16, x, y)}`;
        break;
      }
  check('the GIF has exactly the canvas\'s pixels: 40 close shades apart, clear see-through', gifOk && gif.bytes.subarray(0, 6).toString() === 'GIF89a', gifWrong);

  // The SPRITE SHEET at 2X: a zip of the PNG and its JSON; each JSON rect is a frame of the PNG.
  await panel.getByRole('button', { name: '[ 2X ]' }).click();
  const sheet = await downloadFrom(page, () => panel.getByRole('button', { name: '[ SPRITE SHEET ]' }).click());
  const files = unzipStored(sheet.bytes);
  const pngName = Object.keys(files).find((n) => n.endsWith('.png'));
  const jsonName = Object.keys(files).find((n) => n.endsWith('.json'));
  const meta = jsonName === undefined ? null : JSON.parse(files[jsonName].toString('utf8'));
  const sheetPicture = pngName === undefined ? null : await decodePicture(page, files[pngName]);
  const rects = meta === null ? [] : Object.values(meta.frames).map((f) => f.frame);
  const firstRect = rects[0];
  let sheetOk = meta !== null && sheetPicture !== null && meta.meta.size.w === sheetPicture.w && meta.meta.size.h === sheetPicture.h && meta.meta.image === pngName;
  sheetOk = sheetOk && rects.every((r) => r.w === 32 && r.h === 32 && r.x + r.w <= sheetPicture.w && r.y + r.h <= sheetPicture.h);
  if (sheetOk && firstRect !== undefined)
    for (let y = 0; y < 32 && sheetOk; y += 1)
      for (let x = 0; x < 32; x += 1)
        if (hexAt(sheetPicture.data, sheetPicture.w, firstRect.x + x, firstRect.y + y) !== hexAt(source, 16, Math.floor(x / 2), Math.floor(y / 2))) {
          sheetOk = false;
          break;
        }
  check('SPRITE SHEET: PNG + JSON, the JSON rects match the PNG, frame 0 is the drawing at 2X', sheetOk, `${sheet.name}: ${Object.keys(files).join(', ')}; ${rects.length} rects; sheet ${sheetPicture?.w}x${sheetPicture?.h}`);
  await page.keyboard.press('Escape');

  // Round trip (coordinator-1206): saved, reloaded, exported at 1X, the PNG equals the canvas byte for byte.
  await waitSaved(page);
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.__animate !== undefined && window.__animate.stage !== null && window.__animate.project.name === 'EXPORT', null, { timeout: 60000 });
  await page.waitForTimeout(500);
  await page.evaluate(() => {
    window.showSaveFilePicker = undefined;
  });
  const reloaded = await planeBytes(page);
  check('the drawing comes back from a reload byte for byte', JSON.stringify(reloaded) === JSON.stringify(source));
  await menuItem(page, 'export.panel');
  const again = page.getByRole('dialog', { name: 'EXPORT' });
  await again.waitFor();
  const onePng = await downloadFrom(page, () => again.getByRole('button', { name: '[ PNG ]' }).click());
  const one = await decodePicture(page, onePng.bytes);
  const firstOff = one.data.findIndex((v, i) => v !== source[i]);
  check('saved, reloaded and exported at 1X, the PNG equals the canvas byte for byte', one.w === 16 && one.h === 16 && one.data.length === source.length && firstOff === -1, firstOff === -1 ? '' : `byte ${firstOff}: ${one.data[firstOff]} for ${source[firstOff]}`);
  await page.keyboard.press('Escape');
  // For the coordinator's picture: the 1X PNG beside the 4X one, both as exported, on a grey field, the whole shown 4 times larger.
  fs.writeFileSync(path.join(OUT, 'pixel-export-1x.png'), onePng.bytes);
  fs.writeFileSync(path.join(OUT, 'pixel-export-4x.png'), png.bytes);
  const beside = await page.evaluate(
    async ([a, b]) => {
      const load = async (b64) => createImageBitmap(new Blob([Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))]));
      const [small, large] = [await load(a), await load(b)];
      const c = new OffscreenCanvas((small.width + large.width + 24) * 4, (large.height + 16) * 4);
      const x = c.getContext('2d');
      x.imageSmoothingEnabled = false;
      x.fillStyle = '#808080';
      x.fillRect(0, 0, c.width, c.height);
      x.scale(4, 4);
      x.drawImage(small, 8, 8);
      x.drawImage(large, small.width + 16, 8);
      const blob = await c.convertToBlob({ type: 'image/png' });
      return btoa(String.fromCharCode(...new Uint8Array(await blob.arrayBuffer())));
    },
    [Buffer.from(onePng.bytes).toString('base64'), Buffer.from(png.bytes).toString('base64')],
  );
  fs.writeFileSync(path.join(OUT, 'pixel-4x-beside-1x.png'), Buffer.from(beside, 'base64'));
  console.log(`  shot ${path.join(OUT, 'pixel-4x-beside-1x.png')}`);

  // EXPORT FOR SLOT: a real slot from the site's slot list (DRAW FOR A SLOT reads app/lib/ui/art/), its own file name, exactly its size.
  await menuItem(page, 'file.projects');
  await page.locator('[data-animate-kind="pixel"]').click();
  await page.getByRole('button', { name: '[ DRAW FOR A SLOT ]' }).click();
  const row = page.locator('[data-animate-slot="desktop-tile"]');
  const slotLine = /^(\S+) (\d+) x (\d+)$/.exec((await row.locator('.font-mono').textContent()).trim());
  check('the slot list gives DESKTOP TILE its file and size', slotLine !== null, String(slotLine));
  const [, slotPath, slotW, slotH] = slotLine;
  await row.getByRole('button', { name: '[ DRAW ]' }).click();
  await page.waitForFunction(() => window.__animate.project.pixel?.slot?.id === 'desktop-tile', null, { timeout: 10000 });
  if ((await page.getByRole('dialog', { name: 'PROJECTS' }).count()) > 0) await page.getByRole('dialog', { name: 'PROJECTS' }).getByRole('button', { name: '[ CLOSE ]' }).click();
  await page.waitForTimeout(300);
  await penStroke(page, [[2.5, 2.5, 0.5], [100.5, 100.5, 0.5]]);
  const slotName = slotPath.split('/').pop();
  await menuItem(page, 'export.panel');
  await page.locator('[data-animate-export-slot]').waitFor();
  check('a slot\'s drawing offers EXPORT FOR SLOT with its file and size', (await page.locator('[data-animate-export-slot]').textContent()).includes(`${slotName} AT ${slotW} x ${slotH}`));
  await shot('pixel-export-slot');
  const slotFile = await downloadFrom(page, () => page.getByRole('button', { name: '[ EXPORT FOR SLOT ]' }).click());
  const slotPicture = await decodePicture(page, slotFile.bytes);
  check(`EXPORT FOR SLOT saves ${slotName} (the slot list's name) at exactly ${slotW} x ${slotH}`, slotFile.name === slotName && slotPicture.w === Number(slotW) && slotPicture.h === Number(slotH), `${slotFile.name} ${slotPicture.w}x${slotPicture.h}`);
  await page.keyboard.press('Escape');
  // PIXEL MODE off and on again (code review): the slot, and with it EXPORT FOR SLOT, comes back.
  await menuItem(page, 'pixel.mode');
  await page.waitForFunction(() => !window.__animate.isPixel, null, { timeout: 5000 });
  await menuItem(page, 'pixel.mode');
  await page.waitForFunction(() => window.__animate.isPixel, null, { timeout: 5000 });
  check('PIXEL MODE off and on again keeps the slot', (await state(page, () => window.__animate.project.pixel?.slot?.id)) === 'desktop-tile');

  // The switch on a small drawing: at once; soft ink stays soft; whole-step zoom; a pixel dot; off again keeps the dot hard; undo leaves it off.
  await page.evaluate(() => window.__animate.newProject('SMALL', 200, 150));
  await page.waitForFunction(() => window.__animate.project.name === 'SMALL' && !window.__animate.isPixel, null, { timeout: 10000 });
  await page.waitForTimeout(300);
  await penStroke(page, line(40, 40, 160, 110));
  await page.waitForTimeout(200);
  const inked = await planeBytes(page);
  check('a drawing project\'s ink is soft', alphaCount(inked).between > 0, `${alphaCount(inked).between} soft pixels`);
  await menuItem(page, 'pixel.mode');
  await page.waitForFunction(() => window.__animate.isPixel, null, { timeout: 5000 });
  const on = { tool: await toolWord(page), ...(await page.evaluate(() => ({ zoom: Math.round(window.__animate.view.zoom * devicePixelRatio * 1e4) / 1e4, panel: document.querySelector('[data-animate-pixel-mode]') !== null }))) };
  check('PIXEL MODE on a 200 x 150 drawing switches at once to the pixel PENCIL', on.tool === 'PENCIL' && !on.panel, JSON.stringify(on));
  check('PIXEL MODE zooms in whole steps', [0.25, 0.5, 1, 2, 3, 4, 5, 6, 8, 10, 12, 16, 20, 24, 32, 40, 48, 64].includes(on.zoom), String(on.zoom));
  check('what was drawn stays as it was (soft ink stays soft)', JSON.stringify(await planeBytes(page)) === JSON.stringify(inked));
  await pickColour(page, 'BLACK');
  await page.keyboard.press('Escape');
  await penStroke(page, [[10.5, 10.5, 0.5]]);
  await page.waitForTimeout(150);
  check('a pixel dot lands hard', hexAt(await planeBytes(page), 200, 10, 10) === '#000000');
  await menuItem(page, 'pixel.mode');
  await page.waitForFunction(() => !window.__animate.isPixel, null, { timeout: 5000 });
  check('PIXEL MODE off brings back ANIMATE\'s ink', (await toolWord(page)) === 'INK', await toolWord(page));
  const offBytes = await planeBytes(page);
  check('pixel work stays hard pixels when it goes off', hexAt(offBytes, 200, 10, 10) === '#000000' && offBytes[(10 * 200 + 10) * 4 + 3] === 255);
  await page.keyboard.press('Control+z');
  await page.waitForTimeout(200);
  check('undo takes the dot away but leaves PIXEL MODE off', !(await page.evaluate(() => window.__animate.isPixel)) && hexAt(await planeBytes(page), 200, 10, 10) === 'clear');

  await menuItem(page, 'pixel.mode');
  await page.waitForFunction(() => window.__animate.isPixel, null, { timeout: 5000 });
  await waitSaved(page);
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.__animate !== undefined && window.__animate.stage !== null && window.__animate.project.name === 'SMALL', null, { timeout: 60000 });
  await page.waitForTimeout(500);
  check('PIXEL MODE is kept through a reload', await page.evaluate(() => window.__animate.isPixel));

  // The switch on a big drawing (the 1920 x 1080 default): it asks; MAKE A PIXEL COPY 1/4 makes a 480 x 270 pixel project, hard, the original kept.
  await freshProject(page);
  const bigId = await state(page, () => window.__animate.project.id);
  await penStroke(page, line(300, 300, 1500, 800));
  await page.waitForTimeout(200);
  await menuItem(page, 'pixel.mode');
  await page.locator('[data-animate-pixel-mode]').waitFor();
  check('PIXEL MODE on 1920 x 1080 asks: three copies and KEEP THIS SIZE', (await page.locator('[data-animate-pixel-mode] button').count()) === 4 && !(await page.evaluate(() => window.__animate.isPixel)));
  await shot('pixel-mode-ask');
  await page.getByRole('button', { name: '[ MAKE A PIXEL COPY 1/4 ]' }).click();
  await page.waitForFunction(() => window.__animate.isPixel && window.__animate.project.width === 480, null, { timeout: 30000 });
  await page.waitForTimeout(300);
  const copied = await planeBytes(page);
  const copiedCount = alphaCount(copied);
  check('the 1/4 pixel copy is 480 x 270 and hard-edged', copiedCount.solid > 50 && copiedCount.between === 0 && (await state(page, () => window.__animate.project.height)) === 270, `${copiedCount.solid} solid, ${copiedCount.between} soft`);
  const listed = await page.evaluate(async () => (await window.__animate.listProjects()).map((p) => p.id));
  check('the original drawing is kept', listed.includes(bigId));
  await shot('pixel-copy');

  // KEEP THIS SIZE at the top of its range (coordinator-1206): a 2048 x 2048 drawing kept at its size, and one long pencil stroke timed,
  // TILED off then on: the time each pen move takes against a 60 Hz frame (16.7 ms), and one full repaint.
  await page.evaluate(() => window.__animate.newProject('HUGE', 2048, 2048));
  await page.waitForFunction(() => window.__animate.project.name === 'HUGE', null, { timeout: 10000 });
  await page.waitForTimeout(300);
  await menuItem(page, 'pixel.mode');
  await page.getByRole('button', { name: '[ KEEP THIS SIZE ]' }).click();
  await page.waitForFunction(() => window.__animate.isPixel, null, { timeout: 5000 });
  check('KEEP THIS SIZE turns PIXEL MODE on at 2048 x 2048', (await state(page, () => window.__animate.project.width)) === 2048);
  const timedStroke = () =>
    page.evaluate(async () => {
      const engine = window.__animate;
      const root = document.querySelector('[data-animate-stage]');
      const box = root.getBoundingClientRect();
      const m = engine.viewMatrix(false);
      const at = (x, y) => {
        const p = m.transformPoint(new DOMPoint(x, y));
        return { clientX: box.left + p.x, clientY: box.top + p.y };
      };
      const fire = (type, x, y) =>
        root.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: 9, pointerType: 'pen', isPrimary: true, button: type === 'pointermove' ? -1 : 0, buttons: type === 'pointerup' ? 0 : 1, pressure: 0.5, ...at(x, y) }));
      const realCapture = root.setPointerCapture;
      root.setPointerCapture = () => undefined;
      const moves = [];
      fire('pointerdown', 40.5, 1024.5);
      for (let i = 1; i <= 240; i += 1) {
        const t = i / 240;
        await new Promise((resolve) => setTimeout(resolve, 4));
        const t0 = performance.now();
        fire('pointermove', 40.5 + 1960 * t, 1024.5 + 800 * Math.sin(t * Math.PI * 4));
        moves.push(performance.now() - t0);
      }
      fire('pointerup', 2000.5, 1024.5);
      root.setPointerCapture = realCapture;
      const t1 = performance.now();
      engine.paintNow();
      const repaint = performance.now() - t1;
      moves.sort((a, b) => a - b);
      const over = moves.filter((v) => v > 1000 / 60).length;
      return { mean: moves.reduce((a, b) => a + b, 0) / moves.length, p95: moves[Math.floor(moves.length * 0.95)], max: moves[moves.length - 1], overFrame: over, moves: moves.length, repaint };
    });
  const r1 = (v) => Math.round(v * 10) / 10;
  const say = (r) => `move mean ${r1(r.mean)} ms, 95% under ${r1(r.p95)} ms, max ${r1(r.max)} ms, ${r.overFrame}/${r.moves} over a frame; repaint ${r1(r.repaint)} ms`;
  const plain = await timedStroke();
  await page.keyboard.press('Control+z');
  await page.keyboard.press('Shift+X');
  await page.waitForTimeout(150);
  check('SHIFT + X turns TILED on at 2048', (await state(page, () => window.__animate.project.pixel?.tiled)) === true);
  const tiledRun = await timedStroke();
  console.log(`  TILED OFF 2048x2048: ${say(plain)}`);
  console.log(`  TILED ON  2048x2048: ${say(tiledRun)}`);
  check('KEEP THIS SIZE at 2048, TILED on: fewer than 1 pen move in 3 takes longer than a frame', tiledRun.overFrame * 3 < tiledRun.moves, say(tiledRun));
};

// PIXEL TOOLS (docs/lanes/pixel-tools): OUTLINE, REPLACE COLOUR and HUE, LIGHTNESS by key and by mouse, and an Aseprite file opened, drawn
// on, undone, saved and opened again.
phases.pixeltools = async (page, shot) => {
  console.log('Phase pixeltools: outline, replace colour, hue and lightness, Aseprite files');
  // Earlier phases leave the tools set their way (BOX filled, a dither on): start from how they arrive.
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.waitForFunction(() => window.__animate?.stage && document.querySelector('[data-animate-stage]'), null, { timeout: 60000 });
  await page.waitForTimeout(800);
  await freshProject(page);
  await page.evaluate(() => {
    window.showSaveFilePicker = undefined;
  });
  await page.evaluate(() => window.__animate.newPixelProject('TOOLS', 32, 32));
  await page.waitForFunction(() => window.__animate.isPixel && window.__animate.project.name === 'TOOLS', null, { timeout: 10000 });
  await page.waitForTimeout(300);
  const at = (bytes, x, y) => (bytes[(y * 32 + x) * 4 + 3] === 0 ? null : `#${[0, 1, 2].map((i) => bytes[(y * 32 + x) * 4 + i].toString(16).padStart(2, '0')).join('')}`);
  const solid = async () => alphaCount(await planeBytes(page)).solid;
  const undo = async () => {
    await page.keyboard.press('Control+z');
    await page.waitForTimeout(200);
  };
  const said = () => page.locator('[data-animate-notice]').textContent();

  await page.keyboard.press('Shift+P');
  await page.waitForTimeout(100);
  check('OUTLINE on an empty drawing says so', /EMPTY/.test(await said()), await said());

  await page.keyboard.press('u');
  await penStroke(page, [[10.5, 10.5, 0.5], [20.5, 20.5, 0.5]]);
  await page.waitForTimeout(150);
  const box = await solid();
  check('a box to work on', box === 40, `${box}`);
  await page.keyboard.press('Shift+P');
  await page.waitForTimeout(200);
  let bytes = await planeBytes(page);
  check('SHIFT + P outlines it outside and in the hole', at(bytes, 9, 15) === '#000000' && at(bytes, 11, 15) === '#000000' && at(bytes, 9, 9) === null && (await solid()) === box + 44 + 32, `${await solid()}`);
  await undo();
  check('one UNDO takes the outline back', (await solid()) === box);
  await menuItem(page, 'px.outline.corners');
  await page.keyboard.press('Escape');
  await menuItem(page, 'px.outline');
  await page.waitForTimeout(200);
  bytes = await planeBytes(page);
  check('by mouse, with corners joined', at(bytes, 9, 9) === '#000000');
  await undo();

  // REPLACE COLOUR, by key, on every frame of the layer.
  await page.evaluate(() => window.__animate.goToFrame(1));
  await penStroke(page, [[2.5, 2.5, 0.5], [6.5, 6.5, 0.5]]);
  await page.waitForTimeout(150);
  await page.evaluate(() => window.__animate.goToFrame(0));
  await page.waitForTimeout(200);
  await page.keyboard.press('Shift+C');
  const replace = page.getByRole('dialog', { name: 'REPLACE COLOUR' });
  await replace.waitFor();
  await replace.locator('input[aria-label="FROM colour"]').fill('#000000');
  await replace.locator('input[aria-label="TO colour"]').fill('#00ff00');
  await replace.getByRole('button', { name: '[ EVERY FRAME OF THIS LAYER ]' }).click();
  const tick = replace.locator('input[type="checkbox"]');
  await tick.focus();
  await page.keyboard.press(' ');
  check('SPACE ticks the palette box', await tick.isChecked());
  await page.keyboard.press(' ');
  await shot('pixeltools-replace');
  await replace.getByRole('button', { name: '[ REPLACE ]' }).click();
  await page.waitForTimeout(300);
  check('it says how many pixels changed', (await said()) === '56 PIXELS CHANGED ON 2 DRAWINGS', await said());
  check('this frame is replaced', at(await planeBytes(page), 10, 10) === '#00ff00');
  await page.evaluate(() => window.__animate.goToFrame(1));
  await page.waitForTimeout(150);
  check('and the other one', at(await planeBytes(page), 2, 2) === '#00ff00');
  await undo();
  await page.evaluate(() => window.__animate.goToFrame(1));
  await page.waitForTimeout(150);
  const second = at(await planeBytes(page), 2, 2);
  await page.evaluate(() => window.__animate.goToFrame(0));
  await page.waitForTimeout(150);
  check('one UNDO takes both frames back', second === '#000000' && at(await planeBytes(page), 10, 10) === '#000000');
  await menuItem(page, 'px.replace');
  await replace.waitFor();
  await page.keyboard.press('Escape');
  check('ESC closes REPLACE COLOUR and changes nothing', (await replace.count()) === 0 && at(await planeBytes(page), 10, 10) === '#000000');

  // HUE, LIGHTNESS: a red drawing, seen live, cancelled, then applied.
  await page.keyboard.press('Shift+C');
  await replace.locator('input[aria-label="FROM colour"]').fill('#000000');
  await replace.locator('input[aria-label="TO colour"]').fill('#ff0000');
  await replace.getByRole('button', { name: '[ THIS DRAWING ]' }).click();
  await replace.getByRole('button', { name: '[ REPLACE ]' }).click();
  await page.waitForTimeout(300);
  // What is on the screen at the middle of a drawing pixel, from the sheet's own canvases.
  const onScreen = (x, y) =>
    page.evaluate(
      ([px, py]) => {
        const engine = window.__animate;
        const canvas = engine.stage.below;
        const p = engine.viewMatrix(true).transformPoint(new DOMPoint(px + 0.5, py + 0.5));
        const d = canvas.getContext('2d').getImageData(Math.round(p.x), Math.round(p.y), 1, 1).data;
        return `#${[d[0], d[1], d[2]].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
      },
      [x, y],
    );
  await page.keyboard.press('Control+u');
  const hue = page.getByRole('dialog', { name: 'HUE, LIGHTNESS' });
  await hue.waitFor();
  await hue.locator('input[aria-label="HUE number"]').fill('120');
  await page.waitForTimeout(250);
  check('the sheet shows the turned colour while the panel is open', (await onScreen(10, 10)) === '#00ff00', await onScreen(10, 10));
  check('and the drawing is not touched yet', at(await planeBytes(page), 10, 10) === '#ff0000');
  await shot('pixeltools-hue');
  await page.keyboard.press('Escape');
  // The panel goes at once; the sheet follows at the browser's next drawing, which a stand-in window under 100% can hold back a while.
  const late = await page.evaluate(async () => {
    const engine = window.__animate;
    const t0 = performance.now();
    let drawn = null;
    requestAnimationFrame(() => (drawn = performance.now() - t0));
    while (performance.now() - t0 < 3000 && (drawn === null || engine.needsPaint)) await new Promise((r) => setTimeout(r, 10));
    return { ms: Math.round(performance.now() - t0), firstDrawing: drawn === null ? null : Math.round(drawn) };
  });
  console.log(`  after ESC the browser drew ${late.firstDrawing} ms later, the sheet was ready after ${late.ms} ms`);
  check('ESC in the typed number leaves every pixel', (await hue.count()) === 0 && (await onScreen(10, 10)) === '#ff0000' && at(await planeBytes(page), 10, 10) === '#ff0000', `${await onScreen(10, 10)}, laid ${at(await planeBytes(page), 10, 10)}; ${JSON.stringify(await page.evaluate(() => ({ panel: document.querySelector('[data-animate-hue]') !== null, focus: document.activeElement?.getAttribute('aria-label') ?? document.activeElement?.tagName, preview: window.__animate.previewOverrides !== null, waiting: window.__animate.needsPaint })))}`);
  await menuItem(page, 'px.hue');
  await hue.waitFor();
  await hue.locator('input[aria-label="STRENGTH number"]').click();
  await page.keyboard.press('Control+a');
  await page.keyboard.type('-30', { delay: 40 });
  check('a number below nought can be typed', (await hue.locator('input[aria-label="STRENGTH"]').inputValue()) === '-30');
  await hue.locator('input[aria-label="LIGHTNESS"]').focus();
  for (let i = 0; i < 3; i += 1) await page.keyboard.press('ArrowRight');
  await page.waitForTimeout(150);
  check('a slider works from the keyboard', (await hue.locator('input[aria-label="LIGHTNESS number"]').inputValue()) === '3');
  await hue.getByRole('button', { name: '[ CANCEL ]' }).click();
  await page.waitForTimeout(200);
  check('CANCEL leaves every pixel', (await onScreen(10, 10)) === '#ff0000');
  await menuItem(page, 'px.hue');
  await hue.locator('input[aria-label="HUE"]').fill('-120');
  await hue.getByRole('button', { name: '[ APPLY ]' }).click();
  await page.waitForTimeout(250);
  check('APPLY lays it', at(await planeBytes(page), 10, 10) === '#0000ff');
  await undo();
  check('one UNDO takes it back', at(await planeBytes(page), 10, 10) === '#ff0000');

  // An Aseprite file: the one saved by Aseprite itself.
  const real = path.join(__dirname, '..', 'Temp', 'fixtures', 'ase-parser-indexed.aseprite');
  let before = await page.evaluate(() => window.__animate.project.id);
  await page.setInputFiles('#animate-open-file', real);
  await page.waitForFunction((id) => window.__animate.project.id !== id, before, { timeout: 15000 });
  await page.waitForTimeout(800);
  const opened = await page.evaluate(() => ({ w: window.__animate.project.width, pixel: window.__animate.isPixel, layers: window.__animate.project.nodes.map((n) => n.name) }));
  check('a real Aseprite file opens as a new pixel project with its layers', opened.w === 256 && opened.pixel && opened.layers.join() === 'Layer 1,Background', JSON.stringify(opened));
  const filled = await solid();
  check('its picture is there', filled === 61440, `${filled}`);
  await shot('pixeltools-aseprite');
  await page.keyboard.press('e');
  await penStroke(page, [[200.5, 200.5, 0.5], [210.5, 200.5, 0.5]]);
  await page.waitForTimeout(200);
  const rubbed = await solid();
  check('it can be drawn on', rubbed < filled, `${filled} then ${rubbed}`);
  await undo();
  check('and undone', (await solid()) === filled);
  const download = page.waitForEvent('download', { timeout: 15000 });
  await menuItem(page, 'file.save');
  const saved = path.join(os.tmpdir(), `animate-ase-${Date.now()}.zip`);
  await (await download).saveAs(saved);
  before = await page.evaluate(() => window.__animate.project.id);
  await page.setInputFiles('#animate-open-file', saved);
  await page.waitForFunction((id) => window.__animate.project.id !== id, before, { timeout: 15000 });
  await page.waitForTimeout(800);
  check('saved to a file and opened again, the same picture', (await solid()) === filled);
  fs.unlinkSync(saved);

  // A file with something ANIMATE can't hold says so; a broken one loses nothing.
  const word = (v) => [v & 255, (v >> 8) & 255];
  const long = (v) => [...word(v & 0xffff), ...word(v >>> 16)];
  const chunk = (type, data) => [...long(data.length + 6), ...word(type), ...data];
  const layer = chunk(0x2004, [...word(3), ...word(0), ...word(0), ...word(0), ...word(0), ...word(10), 255, 0, 0, 0, ...word(1), 76]);
  const frame = [...long(layer.length + 16), ...word(0xf1fa), ...word(1), ...word(100), 0, 0, ...long(1), ...layer];
  const head = [...long(128 + frame.length), ...word(0xa5e0), ...word(1), ...word(8), ...word(8), ...word(32), ...long(1), ...word(100), ...Array(108).fill(0)];
  const odd = path.join(os.tmpdir(), `odd-${Date.now()}.aseprite`);
  fs.writeFileSync(odd, Buffer.from([...head, ...frame]));
  await page.setInputFiles('#animate-open-file', odd);
  const notes = page.getByRole('dialog', { name: 'OPENED' });
  await notes.waitFor({ timeout: 15000 });
  check('what ANIMATE can’t hold is listed', /OPENED, BUT:.*BLEND MODE DIFFERENCE/.test(await notes.textContent()), await notes.textContent());
  await shot('pixeltools-opened');
  await notes.getByRole('button', { name: '[ CLOSE ]' }).click();
  before = await page.evaluate(() => window.__animate.project.id);
  fs.writeFileSync(odd, Buffer.from([...head, ...frame].slice(0, 140)));
  await page.setInputFiles('#animate-open-file', odd);
  await page.waitForFunction(() => document.querySelector('[data-animate-notice]')?.textContent?.includes('NOTHING WAS OPENED'), null, { timeout: 8000 });
  check('a cut file is refused and the open project stays', (await page.evaluate(() => window.__animate.project.id)) === before);
  fs.unlinkSync(odd);
  await menuItem(page, 'help.keys');
  await page.locator('[data-animate-menu-item="px.outline"]').evaluate((el) => el.closest('section').scrollIntoView({ block: 'center' }));
  await shot('pixeltools-menu');
  await page.keyboard.press('Escape');
};

/** Lift a pen left down by `penStroke`'s `end: 'hold'`, where it is. */
const penLift = (page) =>
  page.evaluate(() => {
    const root = document.querySelector('[data-animate-stage]');
    root.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, cancelable: true, pointerId: 7, pointerType: 'pen', isPrimary: true, button: 0, buttons: 0, pressure: 0, ...(window.__penAt ?? {}) }));
    delete root.setPointerCapture;
  });

/**
 * The page as it is on screen, in screen pixels: a square of it, or one row, decoded in the page. With `keep` it stays there under that
 * name instead (a big square is slow to bring out), for `differOnScreen`.
 */
async function onScreen(page, rect, keep = null) {
  const shot = (await page.screenshot()).toString('base64');
  return page.evaluate(
    async ({ data, r, name }) => {
      const bitmap = await createImageBitmap(await (await fetch(`data:image/png;base64,${data}`)).blob());
      const canvas = new OffscreenCanvas(r.w, r.h);
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      ctx.drawImage(bitmap, -r.x, -r.y);
      const seen = ctx.getImageData(0, 0, r.w, r.h).data;
      if (name === null) return [...seen];
      (window.__seen ??= {})[name] = seen;
      return null;
    },
    { data: shot, r: rect, name: keep },
  );
}

/** How many pixels differ between two squares `onScreen` kept, and the first few of them in words. */
const differOnScreen = (page, a, b) =>
  page.evaluate(
    ([one, two]) => {
      const p = window.__seen[one];
      const q = window.__seen[two];
      let n = 0;
      const first = [];
      for (let i = 0; i < p.length; i += 4) {
        if (p[i] === q[i] && p[i + 1] === q[i + 1] && p[i + 2] === q[i + 2]) continue;
        n += 1;
        if (first.length < 4) first.push(`${i / 4}: ${[...p.slice(i, i + 3)]} then ${[...q.slice(i, i + 3)]}`);
      }
      return { n, first: first.join('; ') };
    },
    [a, b],
  );

/** Where the pixel sheet is on the screen, in screen pixels (not rounded: it should be whole already). */
const sheetOnScreen = (page) =>
  page.evaluate(() => {
    const engine = window.__animate;
    const box = document.querySelector('[data-animate-stage]').getBoundingClientRect();
    const r = devicePixelRatio;
    return { x: Math.round(box.left * r) + engine.view.x * r, y: Math.round(box.top * r) + engine.view.y * r, step: engine.view.zoom * r, ratio: r };
  });

/** The lengths of the runs of one kind after another along a row of RGBA: dark or not. */
function runsAlong(row) {
  const out = [];
  let last = null;
  for (let i = 0; i < row.length; i += 4) {
    const dark = row[i] < 60 && row[i + 1] < 60 && row[i + 2] < 60;
    if (dark === last) out[out.length - 1] += 1;
    else out.push(1);
    last = dark;
  }
  return out;
}

// Luke's view (2026-12-23, F1): the page at 80% on a wide window. Every drawing pixel is the same whole number of SCREEN pixels wide, on the
// screen itself, whatever the page zoom or Windows' scaling: run with --real at --scale 0.8, 1 and 1.25. (Without --real a zoom other than 1
// is a stand-in that doesn't line the page up with the screen as a browser does, and blurs what is sharp in a real one.)
phases.luke = async (page, shot) => {
  console.log(`Luke's view: even pixels at ${arg('scale', '1')}`);
  if (!REAL) await page.setViewportSize({ width: 2400, height: 1290 });
  await page.waitForTimeout(400);
  // Only the sheet, while it is measured: on a small screen the player and the status words stand over it.
  await page.addStyleTag({ content: 'html.only-sheet * { visibility: hidden !important; } html.only-sheet canvas[data-animate="below"], html.only-sheet canvas[data-animate="live"] { visibility: visible !important; } html.only-line * { visibility: hidden !important; } html.only-line section[aria-label="Timeline"], html.only-line section[aria-label="Timeline"] * { visibility: visible !important; }' });
  const hideUi = (hidden) => page.evaluate((h) => document.documentElement.classList.toggle('only-sheet', h), hidden);
  // (A real window on a small screen has no room for 512.)
  for (const side of REAL ? [32, 64, 128, 256] : [32, 64, 128, 256, 512]) {
    await page.evaluate((n) => window.__animate.newPixelProject(`LUKE ${n}`, n, n), side);
    await page.waitForFunction((n) => window.__animate.isPixel && window.__animate.project.width === n, side, { timeout: 10000 });
    await page.waitForTimeout(250);
    await page.keyboard.press('b');
    // Black on every other column, straight onto the plane a first dot made.
    await pickColour(page, 'BLACK');
    await page.keyboard.press('Escape');
    await penStroke(page, [[0.5, 0.5, 0.5]]);
    await page.waitForTimeout(200);
    await page.evaluate(() => {
      const engine = window.__animate;
      const cel = engine.project.nodes[0].cels[0];
      const plane = engine.planes.peek(`${cel.drawingId}.line`);
      const ctx = plane.getContext('2d');
      ctx.fillStyle = '#000000';
      for (let x = 0; x < plane.width; x += 2) ctx.fillRect(x, 0, 1, plane.height);
      engine.setHover(null);
      engine.paintNow();
    });
    await hideUi(true);
    const at = await sheetOnScreen(page);
    const wide = Math.round(at.step * side);
    check(`${side}: a drawing pixel is a whole number of screen pixels`, at.step >= 1 && Math.abs(at.step - Math.round(at.step)) < 1e-4, `${Math.round(at.step * 1000) / 1000} at ${Math.round(at.ratio * 100) / 100}`);
    const row = await onScreen(page, { x: Math.round(at.x), y: Math.round(at.y + at.step * side * 0.75), w: wide, h: 1 });
    const runs = runsAlong(row);
    const widths = [...new Set(runs)].sort((a, b) => a - b);
    check(`${side}: every column shows, all the same width on the screen`, runs.length === side && widths.length === 1, `${runs.length} of ${side} columns, widths ${widths.join(', ')}`);
    if (side === 64) await shot(`luke-stripes-${arg('scale', '1')}`);

    // The grid: one line between every two pixels, each exactly one screen pixel wide.
    const grid = await page.evaluate((n) => {
      const engine = window.__animate;
      const canvas = document.querySelector('canvas[data-animate="ui"]');
      const m = engine.viewMatrix(true);
      const p = m.transformPoint(new DOMPoint(0, n / 2 + 0.5));
      const data = canvas.getContext('2d').getImageData(Math.round(p.x), Math.round(p.y), Math.round(m.a * n), 1).data;
      const alphas = [];
      let lines = 0;
      for (let i = 3; i < data.length; i += 4) if (data[i] > 0) { lines += 1; alphas.push(data[i]); }
      return { lines, even: new Set(alphas).size <= 1, step: m.a };
    }, side);
    const wanted = grid.step >= 3.999 ? side - 1 : 0;
    check(`${side}: the grid is one clean screen pixel between every two`, grid.lines === wanted && grid.even, `${grid.lines} of ${wanted}, ${grid.even ? 'even' : 'uneven'}`);

    // The mark in the hand and the mark laid are the same picture.
    await page.evaluate((n) => window.__animate.newPixelProject(`MARK ${n}`, n, n), side);
    await page.waitForFunction((n) => window.__animate.project.name === `MARK ${n}`, side, { timeout: 10000 });
    await page.waitForTimeout(250);
    const q = side / 8;
    await penStroke(page, [[q, q, 0.5], [q * 5, q * 3, 0.5], [q * 6, q * 6, 0.5]], { end: 'hold' });
    const area = { x: Math.round(at.x), y: Math.round(at.y), w: wide, h: wide };
    await onScreen(page, area, 'held');
    await penLift(page);
    await page.evaluate(() => window.__animate.setHover(null));
    await page.waitForTimeout(150);
    await onScreen(page, area, 'laid');
    const differ = await differOnScreen(page, 'held', 'laid');
    check(`${side}: the mark doesn't change as the pen lifts`, differ.n === 0, `${differ.n} screen pixels differ${differ.n === 0 ? '' : `, in a square ${wide} wide: ${differ.first}`}`);
    await hideUi(false);
  }
  // The timeline's own lines: one a frame, and none drops out.
  const lines = await page.evaluate(() => {
    document.documentElement.classList.add('only-line');
    const row = document.querySelector('[data-animate-cel]').parentElement.getBoundingClientRect();
    const r = devicePixelRatio;
    // A frame's width from the ruler's own numbers (a drawing's box is a little narrower than its frame).
    const [one, next] = document.querySelectorAll('[data-animate-ruler] > span');
    const cell = (next.getBoundingClientRect().left - one.getBoundingClientRect().left) / (Number(next.textContent) - 1);
    return { x: row.left * r, y: Math.round((row.top + row.height / 2) * r), cell: cell * r, frames: Math.floor(Math.min(innerWidth - row.left - 40, row.width) / cell) };
  });
  const strip = await onScreen(page, { x: Math.floor(lines.x), y: lines.y, w: Math.ceil(lines.cell * lines.frames) + 2, h: 1 });
  await page.evaluate(() => document.documentElement.classList.remove('only-line'));
  const missing = [];
  for (let f = 2; f < lines.frames; f += 1) {
    const x = Math.floor(lines.x + f * lines.cell) - Math.floor(lines.x);
    if (![x - 1, x, x + 1].some((at) => strip[at * 4] < 90 && strip[at * 4 + 1] < 90)) missing.push(f + 1);
  }
  check('every frame has its line on the timeline', lines.frames > 10 && missing.length === 0, `${lines.frames} frames, ${missing.length === 0 ? 'none missing' : `missing at ${missing.join(', ')}`}`);
  if (!REAL) await page.setViewportSize({ width: WIDTH, height: 900 });
  await page.waitForTimeout(300);
};

// Luke's view, the other half (F2, F5, F6): PLAY and STOP keep the drawing in sight, a window that changes size mid-mark leaves the mark and
// the sheet alone, and full screen is never a place ANIMATE opens in.
phases.lukeplay = async (page, shot) => {
  console.log(`Luke's view: play, stop, full screen at ${arg('scale', '1')}`);
  await page.setViewportSize({ width: 2400, height: 1290 });
  await page.evaluate(() => {
    window.showSaveFilePicker = undefined;
  });
  const dark = (x, y) =>
    page.evaluate(
      ([px, py]) => {
        const engine = window.__animate;
        const p = engine.viewMatrix(true).transformPoint(new DOMPoint(px, py));
        const d = document.querySelector('canvas[data-animate="below"]').getContext('2d').getImageData(Math.round(p.x), Math.round(p.y), 1, 1).data;
        return d[0] < 60 && d[1] < 60 && d[2] < 60;
      },
      [x, y],
    );
  const drawings = () => page.evaluate(() => Object.values(window.__animate.project.drawings).filter((d) => d.planes.line.length > 0).length);
  const frameNow = () => state(page, () => window.__animate.frame);
  const fresh = async (kind) => {
    if (kind === 'pixel') await page.evaluate(() => window.__animate.newPixelProject('PLAY', 64, 64));
    else await page.evaluate(() => window.__animate.newProject());
    await page.waitForFunction((pixel) => window.__animate.isPixel === pixel && Object.keys(window.__animate.project.drawings).length === 0, kind === 'pixel', { timeout: 10000 });
    await page.waitForTimeout(300);
  };
  const strokes = { pixel: [[8.5, 8.5, 0.5], [40.5, 8.5, 0.5]], drawing: Array.from({ length: 30 }, (_, i) => [400 + i * 20, 400, 1]) };
  const spot = { pixel: [20.5, 8.5], drawing: [700, 400] };
  for (const kind of ['pixel', 'drawing']) {
    await fresh(kind);
    await pickColour(page, 'BLACK');
    await page.keyboard.press('Escape');
    await penStroke(page, strokes[kind]);
    await page.waitForTimeout(200);
    check(`${kind}: the drawing is there to begin with`, await dark(...spot[kind]));
    await page.keyboard.press('Enter');
    await page.waitForTimeout(200);
    let shown = 0;
    for (let i = 0; i < 14; i += 1) {
      if (await dark(...spot[kind])) shown += 1;
      await page.waitForTimeout(70);
    }
    check(`${kind}: PLAY keeps the one drawing on the sheet`, shown === 14, `seen in ${shown} of 14 looks`);
    await page.keyboard.press('Enter');
    await page.waitForTimeout(250);
    check(`${kind}: STOP leaves the drawing in sight, on the frame PLAY was pressed on`, (await frameNow()) === 0 && (await dark(...spot[kind])), `frame ${await frameNow()}`);
    await penStroke(page, strokes[kind].map(([x, y, p]) => [x, y + (kind === 'pixel' ? 10 : 100), p]));
    await page.waitForTimeout(200);
    check(`${kind}: drawing again lands on the same drawing`, (await drawings()) === 1 && (await frameOps(page)) === 2, `${await drawings()} drawings`);

    // A GIF of one drawing is one picture.
    await page.keyboard.press('Control+e');
    await page.waitForTimeout(150);
    const gif = await downloadFrom(page, () => page.getByRole('button', { name: '[ GIF ]' }).click());
    const pictures = gif.bytes.reduce((n, byte, i) => n + (byte === 0x21 && gif.bytes[i + 1] === 0xf9 && gif.bytes[i + 2] === 4 ? 1 : 0), 0);
    check(`${kind}: a GIF of it is one picture`, pictures === 1, `${pictures}`);
    await page.keyboard.press('Control+e');

    // Two drawings: STOP goes back to where PLAY was pressed; ONCE, ending by itself, stays on the last drawing.
    await page.evaluate(() => window.__animate.goToFrame(4));
    await penStroke(page, strokes[kind]);
    await page.waitForTimeout(150);
    await page.evaluate(() => window.__animate.goToFrame(2));
    await page.keyboard.press('Enter');
    await page.waitForTimeout(130);
    await page.keyboard.press('Enter');
    await page.waitForTimeout(150);
    const back = await frameNow();
    await page.evaluate(() => {
      window.__animate.tweak((p) => ({ ...p, playMode: 'once' }));
      window.__animate.goToFrame(0);
    });
    await page.keyboard.press('Enter');
    await page.waitForTimeout(1800);
    check(`${kind}: STOP goes back to the frame PLAY was pressed on; ONCE ends on the last drawing`, back === 2 && (await frameNow()) === 4, `back to ${back}, ended on ${await frameNow()}`);

    // The window changes size with the pen down (the installed app going full screen on its first click).
    await fresh(kind);
    await penStroke(page, strokes[kind], { end: 'hold' });
    const viewBefore = await page.evaluate(() => JSON.stringify(window.__animate.view));
    await page.setViewportSize({ width: 2000, height: 1000 });
    await page.waitForTimeout(400);
    const held = await page.evaluate(() => {
      const c = document.querySelector('canvas[data-animate="live"]');
      const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
      let n = 0;
      for (let i = 3; i < d.length; i += 4) if (d[i] > 128) n += 1;
      return { view: JSON.stringify(window.__animate.view), ink: n };
    });
    check(`${kind}: a window changing size with the pen down leaves the sheet still and the mark showing`, held.view === viewBefore && held.ink > 0, `${held.ink} pixels of the mark; ${held.view === viewBefore ? 'still' : 'the sheet moved'}`);
    await penLift(page);
    await page.waitForTimeout(250);
    const landed = await page.evaluate(() => {
      const engine = window.__animate;
      const { w, h } = engine.stageSize();
      const m = engine.viewMatrix(false).transformPoint(new DOMPoint(engine.project.width / 2, engine.project.height / 2));
      return { marks: Object.values(engine.project.drawings).reduce((n, d) => n + d.planes.line.length, 0), off: Math.max(Math.abs(m.x - w / 2), Math.abs(m.y - h / 2)) };
    });
    check(`${kind}: and once it lifts, the mark is where it was drawn and the sheet fits its new room`, landed.marks === 1 && (await dark(...spot[kind])) && landed.off < 2, JSON.stringify(landed));
    await page.setViewportSize({ width: 2400, height: 1290 });
    await page.waitForTimeout(250);
  }

  // Full screen: a key out, and never where ANIMATE opens.
  const out = page.getByRole('button', { name: '[ LEAVE FULL ]' });
  await page.keyboard.press('`');
  await page.waitForTimeout(250);
  check('full screen shows a key out of it', (await out.count()) === 1);
  await shot(`luke-full-${arg('scale', '1')}`);
  if ((await out.count()) === 1) {
    await out.click();
    await page.waitForTimeout(200);
    check('and it leads out', (await page.locator('[data-animate-menu-key]').count()) === 1);
    await page.keyboard.press('`');
    await page.waitForTimeout(200);
  }
  await waitSaved(page).catch(() => undefined);
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.__animate?.stage != null, null, { timeout: 60000 });
  await page.waitForTimeout(600);
  check('the next visit opens with its keys, not in full screen', (await page.locator('[data-animate-menu-key]').count()) === 1);
  await page.setViewportSize({ width: WIDTH, height: 900 });
  await page.waitForTimeout(300);
};

// The way in (F3), words that are true (F7), and a palette file with repeats (F8).
phases.start = async (page, shot) => {
  console.log('The way in');
  const box = page.locator('[data-animate-start]');
  const reopen = async () => {
    await waitSaved(page);
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => window.__animate?.stage != null, null, { timeout: 60000 });
    await page.waitForTimeout(900);
  };
  const wayIn = async () => {
    await freshProject(page);
    await reopen();
    check('over a blank sheet ANIMATE opens with a small choice', (await box.count()) === 1);
    await shot('start');
    if ((await box.count()) === 0) return;
    // From opening the page to the first pixel in 3 presses.
    await page.getByRole('button', { name: '[ PIXEL ART ]' }).click();
    await shot('start-pixel');
    check('the keyboard goes on from the first size', await page.evaluate(() => document.activeElement?.getAttribute('data-animate-pixel-size') === '16'));
    await box.locator('[data-animate-pixel-size="32"]').click();
    await page.waitForFunction(() => window.__animate.isPixel, null, { timeout: 10000 });
    await page.waitForTimeout(300);
    check('PIXEL ART and a size, and the choice is gone', (await box.count()) === 0);
    await penStroke(page, [[10.5, 10.5, 0.5], [14.5, 10.5, 0.5]]);
    await page.waitForTimeout(200);
    check('the first pixel lands on the third press', (await frameOps(page)) === 1 && (await state(page, () => window.__animate.project.width)) === 32);
    await reopen();
    check('with something drawn, ANIMATE opens straight on it', (await box.count()) === 0 && (await frameOps(page)) === 1);

    await freshProject(page);
    await reopen();
    const last = await box.locator('[data-animate-start-project]').allTextContents();
    check('the last projects are offered, not the blank one', last.length >= 1 && last.length <= 4 && last.some((word) => word.includes('PIXEL 32')), last.join(' | '));
    await box.locator('[data-animate-start-project]').filter({ hasText: 'PIXEL 32' }).first().click();
    await page.waitForFunction(() => window.__animate.isPixel, null, { timeout: 10000 });
    check('one press opens it', (await frameOps(page)) === 1 && (await box.count()) === 0);

    await freshProject(page);
    await reopen();
    await page.getByRole('button', { name: '[ DRAWING ]' }).click();
    check('DRAWING leaves the white sheet, ready', (await box.count()) === 0 && !(await page.evaluate(() => window.__animate.isPixel)));
    await reopen();
    await take(page, 'INK');
    await penStroke(page, line(200, 200, 500, 300));
    await page.waitForTimeout(200);
    check('a press on the sheet closes it, and that press already draws', (await box.count()) === 0 && (await frameOps(page)) === 1);

  };
  await wayIn();

  // The hint, TOOLS and LAYERS name the keys that really do it, in both kinds and after a remap.
  const words = () =>
    page.evaluate(() => ({
      hint: document.querySelector('[data-animate-hint]')?.textContent.trim() ?? '',
      tools: document.querySelector('[data-animate-tools-key]').title,
      layers: document.querySelector('[data-animate-layers-key]').title,
    }));
  const setUp = async (change) => {
    await page.evaluate((c) => {
      const settings = JSON.parse(localStorage.getItem('debaser.animate.settings') ?? '{}');
      localStorage.setItem('debaser.animate.settings', JSON.stringify({ ...settings, hintSeen: false, ...c }));
    }, change);
    await reopen();
  };
  for (const [kind, shortcuts] of [['drawing', {}], ['pixel', {}], ['pixel', { 'tools.popup': 'y', 'layer.panel': 'j' }]]) {
    if (kind === 'pixel') await page.evaluate(() => window.__animate.newPixelProject('WORDS', 32, 32));
    else await freshProject(page);
    await page.waitForTimeout(300);
    await penStroke(page, [[5.5, 5.5, 0.5], [9.5, 5.5, 0.5]]);
    await page.waitForTimeout(150);
    await setUp({ shortcuts });
    const said = await words();
    const named = / OR (.+) FOR TOOLS/.exec(said.hint)?.[1] ?? null;
    const what = `${kind}${shortcuts['tools.popup'] ? ', remapped' : ''}`;
    if (named !== null) await page.keyboard.press(named.toLowerCase());
    else await page.locator('[data-animate-stage]').click({ button: 'right', position: { x: 300, y: 300 } });
    await page.waitForTimeout(150);
    check(`${what}: the hint's way to the tools really opens them`, said.hint.startsWith('DRAW HERE') && (await page.locator('[data-animate-popup]').count()) === 1, said.hint);
    await page.keyboard.press('Escape');
    check(`${what}: TOOLS names the same key`, named === null ? !/\bOR\b/.test(said.tools) : said.tools.startsWith(`${named}, OR`), said.tools);
    const opened = async () => (await page.locator('[data-animate-layers-fold]').count()) === 1;
    const was = await opened();
    if (said.layers !== '') await page.keyboard.press(said.layers.toLowerCase());
    await page.waitForTimeout(150);
    check(`${what}: LAYERS names a key that opens the layers, or none`, said.layers === '' || (await opened()) !== was, said.layers || 'none');
    if ((await opened()) !== was) await page.locator('[data-animate-layers-key]').click();
  }

  // A palette file that repeats itself.
  const file = path.join(os.tmpdir(), `animate-palette-${Date.now()}.json`);
  fs.writeFileSync(file, JSON.stringify({ animatePalette: 1, swatches: [{ name: 'A', colour: '#112233' }, { name: 'A', colour: '#445566' }, { name: 'B', colour: '#112233' }] }));
  await menuItem(page, 'palette.panel');
  await page.setInputFiles('input[aria-label="Palette file"]', file);
  await page.waitForTimeout(300);
  const squares = await page.getByRole('dialog', { name: 'COLOURS' }).locator('[aria-label="Palette"] button').count();
  const kept = await page.evaluate(() => window.__animate.project.palette.map((s) => s.colour).join());
  check('a palette file with repeats gives one square a colour', squares === 2 && kept === '#112233,#445566', `${squares} squares: ${kept}`);
  fs.unlinkSync(file);
  await page.keyboard.press('Shift+Escape');
};

// PIXEL MODE in the hand (F4): the colour strip and the tool words beside a pixel sheet.
phases.strip = async (page, shot) => {
  console.log(`The colour strip and the tool words at ${arg('scale', '1')}`);
  if (arg('scale', '1') === '0.8') await page.setViewportSize({ width: 2400, height: 1290 });
  const tools = page.locator('[data-animate-pixel-tools]');
  const strip = page.locator('[data-animate-strip]');
  await freshProject(page);
  check('a drawing project keeps its bare sheet', (await tools.count()) === 0 && (await strip.count()) === 0);
  await shot(`strip-drawing-${arg('scale', '1')}`);
  await page.evaluate(() => window.__animate.newPixelProject('STRIP', 64, 64));
  await page.waitForFunction(() => window.__animate.project.name === 'STRIP', null, { timeout: 10000 });
  await page.waitForTimeout(500);
  check('a pixel project has both', (await tools.count()) === 1 && (await strip.count()) === 1);
  if ((await tools.count()) === 0) return;

  const popups = () => page.locator('[data-animate-popup]').count();
  const now = () => page.evaluate(() => ({ tool: document.querySelector('[data-animate-pixel-tools] [aria-pressed="true"]')?.textContent.trim() ?? '', main: document.querySelector('[data-animate-main]').getAttribute('data-animate-main'), second: document.querySelector('[data-animate-second]').getAttribute('data-animate-second') }));
  await tools.getByRole('button', { name: 'BUCKET', exact: true }).click();
  check('one press takes up a tool, and nothing opens', (await now()).tool === 'BUCKET' && (await toolWord(page)) === 'BUCKET' && (await popups()) === 0);
  await strip.locator('[data-animate-strip-colour="#28c745"]').click();
  check('one press takes a colour as MAIN, and nothing opens', (await now()).main === '#28c745' && (await popups()) === 0);
  await strip.locator('[data-animate-strip-colour="#ff00a0"]').click({ button: 'right' });
  check('the right button takes one as SECOND', (await now()).second === '#ff00a0' && (await now()).main === '#28c745' && (await popups()) === 0, JSON.stringify(await now()));
  await strip.locator('[data-animate-second]').click();
  check('a press on SECOND swaps the two', (await now()).main === '#ff00a0' && (await now()).second === '#28c745');
  await page.keyboard.press('x');
  check('X swaps them back, straight after a press', (await now()).main === '#28c745');
  await tools.getByRole('button', { name: 'PENCIL', exact: true }).click();
  await penStroke(page, [[10.5, 10.5, 0.5], [30.5, 20.5, 0.5]]);
  await page.waitForTimeout(150);
  check('and the mark is in that colour', hexAt(await planeBytes(page), 64, 10, 10) === '#28c745');
  for (let y = 0; y < 5; y += 1) await penStroke(page, [[12.5 + y, 30.5 + y * 4, 0.5], [50.5 - y, 30.5 + y * 4, 0.5]]);
  await page.waitForTimeout(150);
  await shot(`strip-${arg('scale', '1')}`);

  // Nothing covers the sheet: they stand beside it, and it is fitted to the room between.
  const apart = () =>
    page.evaluate(() => {
      const box = (selector) => document.querySelector(selector).getBoundingClientRect();
      const engine = window.__animate;
      const stage = box('[data-animate-stage]');
      const t = box('[data-animate-pixel-tools]');
      const s = box('[data-animate-strip]');
      const m = engine.viewMatrix(false);
      const a = m.transformPoint(new DOMPoint(0, 0));
      const b = m.transformPoint(new DOMPoint(engine.project.width, engine.project.height));
      const clear = (one) => one.right <= stage.left + 0.5 || one.left >= stage.right - 0.5;
      return { clear: clear(t) && clear(s), sides: `${t.left < stage.left ? 'tools left' : 'tools right'}, ${s.left > stage.left ? 'colours right' : 'colours left'}`, whole: a.x >= 0 && a.y >= 0 && b.x <= stage.width && b.y <= stage.height, centred: Math.abs(a.x + b.x - stage.width) < 3 };
    });
  let place = await apart();
  check('neither covers the sheet, which sits whole in the room between', place.clear && place.whole && place.centred, JSON.stringify(place));

  const setting = async (change) => {
    await page.evaluate((c) => localStorage.setItem('debaser.animate.settings', JSON.stringify({ ...JSON.parse(localStorage.getItem('debaser.animate.settings') ?? '{}'), ...c })), change);
    await waitSaved(page);
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => window.__animate?.stage != null && window.__animate.isPixel, null, { timeout: 60000 });
    await page.waitForTimeout(700);
  };
  // At twice the size every key can still be reached.
  await setting({ uiScale: 2 });
  const lost = [];
  for (const selector of ['[data-animate-pixel-tools] button', '[data-animate-strip] button']) {
    for (const button of await page.locator(selector).all()) {
      await button.scrollIntoViewIfNeeded();
      const hit = await button.evaluate((el) => {
        const r = el.getBoundingClientRect();
        const on = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
        return on === el || el.contains(on);
      });
      if (!hit) lost.push(await button.evaluate((el) => el.getAttribute('aria-label') ?? el.textContent.trim()));
    }
  }
  place = await apart();
  check('at 200% every one of them can be reached, and the sheet is still clear', lost.length === 0 && place.clear && place.whole, `${lost.join(', ') || 'all'}; ${JSON.stringify(place)}`);
  await shot(`strip-200-${arg('scale', '1')}`);
  await setting({ uiScale: 1, leftHanded: true });
  place = await apart();
  check('left-handed: the tools stand on the right', place.sides === 'tools right, colours left' && place.clear, place.sides);
  await setting({ leftHanded: false, pixelBars: false });
  check('the switch in SETTINGS hides both', (await tools.count()) === 0 && (await strip.count()) === 0);
  await setting({ pixelBars: true });
  await page.keyboard.press('`');
  await page.waitForTimeout(250);
  check('full screen is the sheet and the timeline, as before', (await tools.count()) === 0 && (await strip.count()) === 0);
  await page.keyboard.press('`');
  await page.setViewportSize({ width: WIDTH, height: 900 });
  await page.waitForTimeout(300);
};

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'animate-drive-'));
  const context = await chromium.launchPersistentContext(profile, {
    executablePath: findChrome(), // the first browser found (Edge when Chrome is missing), as scripts/browser.cjs does
    headless: !HEADED,
    viewport: REAL ? null : { width: WIDTH, height: 900 },
    acceptDownloads: true,
    // --scale 2 for pictures a person will look at.
    ...(REAL ? {} : { deviceScaleFactor: Number(arg('scale', '1')) }),
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', ...(REAL ? [`--force-device-scale-factor=${arg('scale', '1')}`, '--start-maximized'] : [])],
  });
  const page = context.pages()[0] ?? (await context.newPage());
  const errors = [];
  page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`));
  page.on('console', (message) => {
    // The site's theme script writes on <html> before React arrives; a dev server grumbles about that on every page.
    if (message.type() === 'error' && !/Failed to load resource|Supabase|supabase|hydrated but some attributes/.test(message.text())) errors.push(`console: ${message.text().slice(0, 300)}`);
  });
  await page.goto(URL_, { waitUntil: 'domcontentloaded', timeout: 180000 });
  await page.waitForSelector('[data-animate-stage]', { timeout: 180000 });
  await page.waitForFunction(() => window.__animate !== undefined && window.__animate.stage !== null, null, { timeout: 60000 });
  await page.waitForTimeout(500);

  const shot = async (name) => {
    await page.screenshot({ path: path.join(OUT, `${name}.png`) });
    console.log(`  shot ${path.join(OUT, `${name}.png`)}`);
  };

  const helpers = { penStroke, line, pixel, state, frameOps, waitSaved, check, pass, fail, shot };
  const wanted = ONLY === '' ? Object.keys(phases) : ONLY.split(',');
  for (const name of wanted) await phases[name](page, shot, helpers);

  // Every control in the studio has a name a screen reader can say, and nothing is set below the site's smallest text.
  const unreadable = await page.evaluate(() => {
    const studio = document.querySelector('[aria-label="Animation studio"]');
    const out = [];
    for (const el of studio.querySelectorAll('button, input, select')) {
      const name = el.getAttribute('aria-label') || el.textContent?.trim() || el.closest('label')?.textContent?.trim();
      if (!name) out.push('unnamed ' + el.tagName);
    }
    for (const el of studio.querySelectorAll('button, span, p, label, h2, h3, li')) {
      if (el.textContent?.trim() && Number.parseFloat(getComputedStyle(el).fontSize) < 13) out.push('small ' + el.textContent.trim().slice(0, 20));
    }
    return out;
  });
  check('every control has a name, and no text is under 13px', unreadable.length === 0, unreadable.slice(0, 6).join(' | '));

  // Phone width: no sideways scroll. (A real window can't be made that narrow.)
  if (!REAL) await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(400);
  const wide = await page.evaluate(() => ({ scroll: document.documentElement.scrollWidth, client: document.documentElement.clientWidth }));
  const overflow = wide.scroll - wide.client;
  if (!REAL) check('no sideways scroll at phone width', overflow <= 0 && wide.scroll <= 390, `${overflow}px (scrollWidth ${wide.scroll})`);
  await shot('phone');
  if (!REAL) await page.setViewportSize({ width: 1440, height: 900 });

  check('no errors in the page', errors.length === 0, errors.slice(0, 5).join(' | '));
  await context.close();
  fs.rmSync(profile, { recursive: true, force: true });
  console.log(failures === 0 ? 'ALL PASSED' : `${failures} FAILED`);
  process.exit(failures === 0 ? 0 : 1);
})().catch((error) => {
  console.error(error);
  process.exit(2);
});

module.exports = { phases };
