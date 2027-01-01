/**
 * ANIMATE's window, its tools and its keys in a real browser (SPEC-animate-ui.md, 2026-12-25): the usual window size with its three keys,
 * full screen and back with nothing lost, the tools staying open while drawing, moved, resized and remembered, and Clip Studio Paint's keys.
 * The strokes here are the real mouse, so anything lying over the sheet that shouldn't be is found.
 *
 *     node Temp/run-mock-drive.cjs scripts/drive-animate-ui.cjs
 */
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { chromium } = require('playwright-core');
const { findChrome } = require('./browser.cjs');

const arg = (name, fallback) => (process.argv.includes(`--${name}`) ? process.argv[process.argv.indexOf(`--${name}`) + 1] : fallback);
const URL_ = `${arg('base', 'http://localhost:3001')}/animate`;
const OUT = 'Temp/shots/animate-ui';
let failures = 0;
const check = (name, ok, detail = '') => {
  if (!ok) failures += 1;
  console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${name}${detail === '' ? '' : ` (${detail})`}`);
};

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'animate-ui-'));
  const context = await chromium.launchPersistentContext(profile, { executablePath: findChrome(), viewport: { width: 1366, height: 768 }, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const page = context.pages()[0] ?? (await context.newPage());
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message.slice(0, 300)));
  page.on('console', (message) => {
    if (message.type() === 'error' && !/Failed to load resource|supabase|hydrated but some attributes/i.test(message.text())) errors.push(`console: ${message.text().slice(0, 300)}`);
  });
  const shot = async (name) => {
    await page.screenshot({ path: path.join(OUT, `${name}.png`) });
    console.log(`  shot ${OUT}/${name}.png`);
  };
  const wait = (ms) => page.waitForTimeout(ms);
  const ready = async () => {
    await page.waitForFunction(() => window.__animate !== undefined && window.__animate.stage !== null, null, { timeout: 180000 });
    await wait(800);
  };
  const box = (selector) => page.evaluate((s) => {
    const r = document.querySelector(s)?.getBoundingClientRect();
    return r === undefined ? null : { x: r.x, y: r.y, w: r.width, h: r.height, right: r.right, bottom: r.bottom };
  }, selector);
  const STAGE = '[data-animate-stage]';
  const TOOLS = '[data-animate-popup]';
  const count = (selector) => page.locator(selector).count();
  const word = async () => (await page.locator('[data-animate-status] > span').first().textContent()).trim();
  const marks = () => page.evaluate(() => Object.values(window.__animate.project.drawings).reduce((n, d) => n + d.planes.line.length + d.planes.colour.length, 0));
  const kept = () => page.evaluate(() => JSON.parse(localStorage.getItem('debaser.animate.settings') ?? '{}'));
  const view = () => page.evaluate(() => ({ ...window.__animate.view }));
  /** A sheet point on the page. */
  const onPage = (x, y) => page.evaluate(([sx, sy]) => {
    const r = document.querySelector('[data-animate-stage]').getBoundingClientRect();
    const p = window.__animate.viewMatrix(false).transformPoint(new DOMPoint(sx, sy));
    return { x: r.left + p.x, y: r.top + p.y };
  }, [x, y]);
  /** The real mouse from one sheet point to another. */
  const draw = async (from, to, steps = 12) => {
    const [a, b] = [await onPage(...from), await onPage(...to)];
    await page.mouse.move(a.x, a.y);
    await page.mouse.down();
    await page.mouse.move(b.x, b.y, { steps });
    await page.mouse.up();
    await wait(120);
  };
  const drag = async (selector, dx, dy) => {
    const at = await box(selector);
    const [x, y] = [at.x + at.w / 2, at.y + at.h / 2];
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + dx, y + dy, { steps: 6 });
    await page.mouse.up();
    await wait(150);
  };
  const near = (a, b, by = 2) => Math.abs(a - b) <= by;

  await page.goto(URL_, { waitUntil: 'domcontentloaded', timeout: 240000 });
  await ready();
  await page.evaluate(() => window.__animate.setBrushValue('ink', { stabiliser: 0 }));

  console.log('The window');
  for (const [w, h] of [[1366, 768], [1906, 1025]]) {
    await page.setViewportSize({ width: w, height: h });
    await wait(600);
    const frame = await box('[data-site-window="frame"]');
    check(`${w}x${h}: it opens smaller than the page, the desktop showing round it`, frame.w < w - 40 && frame.h < h - 60 && frame.x > 10, `${Math.round(frame.w)}x${Math.round(frame.h)}`);
    const stage = await box(STAGE);
    const line = await box('section[aria-label="Timeline"]');
    check(`${w}x${h}: sheet and timeline are whole inside it`, stage.h >= 280 && stage.x >= frame.x - 1 && stage.right <= frame.right + 1 && line.bottom <= frame.bottom + 1, `sheet's room ${Math.round(stage.w)}x${Math.round(stage.h)}`);
    await shot(`window-${w}`);
  }
  await page.setViewportSize({ width: 1366, height: 768 });
  await wait(500);
  const keys = await page.evaluate(() => [...document.querySelectorAll('[data-site-window="keys"] button')].map((el) => ({ name: el.getAttribute('aria-label'), w: el.offsetWidth, h: el.offsetHeight, face: getComputedStyle(el).backgroundColor, mark: el.dataset.windowKey })));
  check('its title line has the three keys, the last FULL SCREEN with the usual mark', keys.length === 3 && keys[2].name === 'Full screen' && keys[2].mark === 'screen', keys.map((key) => key.name).join(' | '));
  check('the same tile as the others, on a plate of its own', keys.every((key) => key.w === keys[0].w && key.h === keys[0].h) && keys[2].face !== keys[0].face && keys[0].face === keys[1].face, `${keys[0].face}, ${keys[2].face}`);

  console.log('Drawing, full screen and back');
  await page.getByRole('button', { name: '[ DRAWING ]' }).click();
  await wait(150);
  const hint = await page.locator('[data-animate-hint]').textContent();
  check('the hint names the new keys', /OR F FOR TOOLS\. P PEN, B BRUSH, E ERASER\./.test(hint), hint);
  await draw([300, 300], [900, 420]);
  await draw([300, 500], [900, 620]);
  check('two strokes with the mouse', (await marks()) === 2, String(await marks()));
  // The background shows beside the sheet now: it holds still while the pen is down or the animation plays, and goes on after.
  const resting = () => page.evaluate(() => document.documentElement.hasAttribute('data-page-rest'));
  const goesOn = () => page.waitForFunction(() => !document.documentElement.hasAttribute('data-page-rest'), null, { timeout: 5000 }).then(() => true, () => false);
  const justDrawn = await resting();
  const afterPen = await goesOn();
  await page.keyboard.press('Enter');
  await wait(400);
  const whilePlaying = await resting();
  await page.keyboard.press('Enter');
  check('the background rests for the pen and for PLAY, and goes on after', justDrawn && afterPen && whilePlaying && (await goesOn()), JSON.stringify({ justDrawn, afterPen, whilePlaying }));
  const project = await page.evaluate(() => window.__animate.project.id);
  await page.locator('[data-animate-full-key]').click();
  await wait(400);
  const full = await box('[aria-label="Animation studio"]');
  check('the key fills the page with the sheet and the timeline', full.x === 0 && full.y === 0 && full.w === 1366 && full.h === 768, JSON.stringify(full));
  check('with a way out in sight', await page.locator('[data-animate-leave-full]').isVisible());
  await shot('full-1366');
  await page.keyboard.press('Control+z');
  await wait(200);
  check('undo goes on working there', (await marks()) === 1);
  await page.keyboard.press('Control+y');
  await wait(200);
  // Backtick with the pen down: the line is finished where it was being drawn, then the window changes.
  const [a, b] = [await onPage(400, 750), await onPage(1000, 750)];
  await page.mouse.move(a.x, a.y);
  await page.mouse.down();
  await page.mouse.move((a.x + b.x) / 2, b.y, { steps: 6 });
  await page.keyboard.press('`');
  await wait(250);
  check('asked for mid-stroke, it waits for the pen', (await count('[data-animate-leave-full]')) === 1);
  await page.mouse.move(b.x, b.y, { steps: 6 });
  await page.mouse.up();
  await wait(500);
  const last = await page.evaluate(() => {
    const drawing = Object.values(window.__animate.project.drawings)[0];
    const points = drawing.planes.line[drawing.planes.line.length - 1].points;
    return { n: drawing.planes.line.length, xs: [points[0][0], points[points.length - 1][0]], spread: Math.max(...points.map((p) => p[1])) - Math.min(...points.map((p) => p[1])) };
  });
  check('then goes, and the line is whole and straight', (await count('[data-animate-leave-full]')) === 0 && last.n === 3 && near(last.xs[0], 400, 6) && near(last.xs[1], 1000, 6) && last.spread < 6, JSON.stringify(last));
  for (let i = 0; i < 3; i += 1) await page.keyboard.press('Control+z');
  await wait(250);
  check('back in the window, undo still has every stroke', (await marks()) === 0 && (await page.evaluate(() => window.__animate.project.id)) === project);
  for (let i = 0; i < 3; i += 1) await page.keyboard.press('Control+y');
  await wait(250);
  check('and redo brings them back', (await marks()) === 3);
  await page.setViewportSize({ width: 1100, height: 700 });
  await wait(300);
  await page.setViewportSize({ width: 1366, height: 768 });
  await wait(300);
  await page.keyboard.press('Control+z');
  await wait(200);
  check('the browser resized and back: undo as before', (await marks()) === 2);

  console.log('Where the tools stand the first time');
  // The sheet as it is seen: the whole of it lies inside the stage when it is fitted.
  const sheetBox = async () => {
    const [a, b] = [await onPage(0, 0), await onPage(1920, 1080)];
    return { x: a.x, y: a.y, right: b.x, bottom: b.y, w: b.x - a.x, h: b.y - a.y };
  };
  for (const [w, h] of [[1906, 1025], [1366, 768]]) {
    await page.setViewportSize({ width: w, height: h });
    await wait(600);
    await page.keyboard.press('Control+0');
    await page.keyboard.press('f');
    await page.locator(TOOLS).waitFor();
    await wait(300);
    const at = await box(TOOLS);
    const over = await box(STAGE);
    const sheet = await sheetBox();
    const key = await box('[data-animate-layers-key]');
    check(`${w}x${h}: against the right edge, under LAYERS, two columns at most`, near(at.right, over.right - 4) && at.y >= key.bottom && at.bottom <= over.bottom && at.w <= 350, JSON.stringify(at));
    const covered = (Math.max(0, Math.min(at.right, sheet.right) - Math.max(at.x, sheet.x)) * Math.max(0, Math.min(at.bottom, sheet.bottom) - Math.max(at.y, sheet.y))) / (sheet.w * sheet.h);
    check(`${w}x${h}: the middle of the sheet is clear, and most of the rest`, at.x > sheet.x + sheet.w * 0.6 && covered < 0.3, `${Math.round(covered * 100)}% covered`);
    await shot(`tools-first-${w}`);
    await page.locator('[data-animate-layers-key]').click();
    await wait(400);
    const layers = await box('[data-animate-layers-fold]');
    const beside = await box(TOOLS);
    check(`${w}x${h}: LAYERS open, they stand beside it`, beside.right <= layers.x + 1, `${Math.round(beside.right)} against ${Math.round(layers.x)}`);
    await shot(`tools-first-layers-${w}`);
    await page.locator('[data-animate-layers-key]').click();
    await page.keyboard.press('f');
    await wait(300);
  }
  check('and none of that is kept as a place somebody chose', (await kept()).tools.x === null);
  await page.evaluate(() => window.__animate.autosave());
  const handed = async (leftHanded) => {
    await page.evaluate((on) => {
      const settings = JSON.parse(localStorage.getItem('debaser.animate.settings'));
      localStorage.setItem('debaser.animate.settings', JSON.stringify({ ...settings, leftHanded: on }));
    }, leftHanded);
    await page.reload({ waitUntil: 'domcontentloaded' });
    await ready();
  };
  await handed(true);
  await page.keyboard.press('f');
  await wait(300);
  const left = await box(TOOLS);
  const corner = await box('[data-animate-corner="left"]');
  check('LEFT-HANDED: against the left edge, under the keys there', near(left.x, (await box(STAGE)).x + 4) && left.y >= corner.bottom, JSON.stringify(left));
  await shot('tools-first-left');
  await page.keyboard.press('f');
  await handed(false);
  // From the right edge the corner makes them wider all the same.
  await page.keyboard.press('f');
  await wait(300);
  const narrower = await box(TOOLS);
  await drag('[data-animate-tools-size]', 60, 0);
  const wider = await box(TOOLS);
  check('sized there, they grow away from the edge', near(wider.w, narrower.w + 60, 3) && near(wider.right, narrower.right), `${Math.round(narrower.w)} to ${Math.round(wider.w)}`);
  await page.keyboard.press('f');

  console.log('The tools stay open');
  const viewBefore = await view();
  await page.keyboard.press('f');
  await page.locator(TOOLS).waitFor();
  await wait(200);
  await shot('tools-1366');
  await drag('[data-animate-tools-move]', -2000, -2000);
  let tools = await box(TOOLS);
  let stage = await box(STAGE);
  check('dragged far past the corner, they stop on the sheet', near(tools.x, stage.x + 4) && near(tools.y, stage.y + 4), `${Math.round(tools.x - stage.x)}, ${Math.round(tools.y - stage.y)}`);
  await page.locator(`${TOOLS} [data-animate-tile="FLAT"]`).click();
  check('one press picks, and they stay', (await word()) === 'FLAT' && (await count(TOOLS)) === 1);
  // Small and to the left, so a stroke can start right beside them and run under them.
  await drag('[data-animate-tools-size]', -2000, -2000);
  tools = await box(TOOLS);
  check('there is a least size', tools.w >= 210 && tools.w <= 230 && tools.h >= 160 && tools.h <= 180, `${Math.round(tools.w)}x${Math.round(tools.h)}`);
  const spill = await page.evaluate((s) => {
    const el = document.querySelector(`${s} [data-animate-tools-body]`);
    const edge = el.getBoundingClientRect().right;
    return { wide: el.scrollWidth - el.clientWidth, cut: [...el.querySelectorAll('button')].filter((key) => key.getBoundingClientRect().right > edge + 1 || key.scrollWidth > key.clientWidth + 1).map((key) => key.textContent.trim()) };
  }, TOOLS);
  check('one column there, and no word cut off', spill.wide <= 0 && spill.cut.length === 0, JSON.stringify(spill));
  await shot('tools-least');
  const before = await marks();
  await page.mouse.move(tools.right + 3, tools.y + 60);
  await page.mouse.down();
  await page.mouse.move(tools.right + 260, tools.y + 200, { steps: 10 });
  await page.mouse.move(tools.x + 40, tools.y + 80, { steps: 10 });
  await page.mouse.up();
  await wait(200);
  check('a stroke from 3px beside them, ending under them, is drawn; they stay', (await marks()) === before + 1 && (await count(TOOLS)) === 1, `${before} then ${await marks()}`);
  check('and the sheet never moved', JSON.stringify(await view()) === JSON.stringify(viewBefore), JSON.stringify(await view()));
  // Escape mid-stroke drops the stroke, not the tools.
  await page.mouse.move(tools.right + 60, tools.y + 60);
  await page.mouse.down();
  await page.mouse.move(tools.right + 200, tools.y + 120, { steps: 5 });
  await page.keyboard.press('Escape');
  await page.mouse.up();
  await wait(150);
  check('ESC with the pen down drops the stroke and leaves the tools', (await marks()) === before + 1 && (await count(TOOLS)) === 1);

  console.log('Resized, and remembered');
  await drag('[data-animate-tools-size]', 160, 110);
  const pulled = await box(TOOLS);
  check('the corner follows the pointer', near(pulled.w, tools.w + 160, 3) && near(pulled.h, tools.h + 110, 3), `${Math.round(pulled.w)}x${Math.round(pulled.h)}`);
  await page.locator('[data-animate-tools-size]').focus();
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowDown');
  await page.locator('[data-animate-tools-move]').focus();
  for (let i = 0; i < 3; i += 1) await page.keyboard.press('ArrowRight');
  await wait(150);
  const nudged = await box(TOOLS);
  check('and the arrows size and move them', near(nudged.w, pulled.w + 16) && near(nudged.h, pulled.h + 16) && near(nudged.x, pulled.x + 48), `${Math.round(nudged.w)}x${Math.round(nudged.h)} at ${Math.round(nudged.x - stage.x)}`);
  await shot('tools-sized');
  await page.evaluate(() => window.__animate.autosave());
  await wait(500);
  await page.reload({ waitUntil: 'domcontentloaded' });
  await ready();
  const again = await box(TOOLS);
  check('after a reload they are open, the same size in the same place', again !== null && near(again.w, nudged.w) && near(again.h, nudged.h) && near(again.x, nudged.x) && near(again.y, nudged.y), JSON.stringify(again));
  // A smaller window holds them in; the size they were given comes back with the room.
  await page.setViewportSize({ width: 900, height: 420 });
  await wait(400);
  stage = await box(STAGE);
  const held = await box(TOOLS);
  check('in a small window they are still whole on the sheet', held.x >= stage.x && held.y >= stage.y && held.right <= stage.right + 1 && held.bottom <= stage.bottom + 1, JSON.stringify({ held, stage }));
  await page.setViewportSize({ width: 1366, height: 768 });
  await wait(400);
  const back = await box(TOOLS);
  check('and their own size again with the room', near(back.w, nudged.w) && near(back.h, nudged.h));
  await page.locator('[data-animate-tools-close]').click();
  check('their close key closes them', (await count(TOOLS)) === 0 && (await kept()).tools.open === false);
  stage = await box(STAGE);
  await page.mouse.click(stage.x + 500, stage.y + 100, { button: 'right' });
  await wait(200);
  const atPen = await box(TOOLS);
  check('the right button brings them to the pen, at their own size', near(atPen.x, stage.x + 512, 3) && near(atPen.w, nudged.w), `${Math.round(atPen.x - stage.x)}`);
  await page.keyboard.press('Escape');
  check('ESC closes them', (await count(TOOLS)) === 0);
  await page.keyboard.press('f');
  await wait(200);
  check('and F opens them where they last stood', near((await box(TOOLS)).x, atPen.x));
  await page.keyboard.press('f');
  check('F again closes them', (await count(TOOLS)) === 0);

  console.log('The keys');
  const pressed = async (list) => {
    const out = [];
    for (const key of list) {
      await page.keyboard.press(key);
      await wait(60);
      out.push(await word());
    }
    return out.join(' ');
  };
  await page.evaluate(() => window.__animate.setTool('hand'));
  check('P: the pen, then the pencil', (await pressed(['p', 'p', 'p'])) === 'INK PENCIL INK');
  check('B: the brushes', (await pressed(['b', 'b', 'b'])) === 'FLAT FILL BRUSH FLAT', await word());
  check('E: the erasers', (await pressed(['e', 'e', 'e'])) === 'ERASER FILL ERASER ERASER');
  check('G, W, I, H: bucket, lasso, eyedropper, hand', (await pressed(['g', 'w', 'i', 'h'])) === 'BUCKET LASSO PICK HAND');
  check('M: the selection last used (W took LASSO), then the other', (await pressed(['m', 'm'])) === 'LASSO BOX', await word());
  check('back on P: the pen last used', (await pressed(['p'])) === 'INK');
  await page.keyboard.down('Alt');
  await wait(60);
  const alt = await word();
  await page.keyboard.up('Alt');
  await page.keyboard.down('Space');
  await wait(60);
  const space = await word();
  await page.keyboard.up('Space');
  await wait(60);
  check('ALT held lends the eyedropper and SPACE the hand, and the line says so', `${alt} ${space} ${await word()}` === 'PICK HAND INK', `${alt} ${space} ${await word()}`);
  const colours = () => page.evaluate(() => [...document.querySelectorAll('[data-animate-status] [aria-label*="olour"]')].map((el) => el.getAttribute('aria-label').replace(/.* /, '')).join(' '));
  const was = await colours();
  await page.keyboard.press('x');
  await wait(60);
  check('X swaps the two colours, and opens nothing', (await colours()) === was.split(' ').reverse().join(' ') && (await count(TOOLS)) === 0, `${was}, then ${await colours()}`);
  await page.keyboard.press('x');
  const zoom = (await view()).zoom;
  await page.keyboard.press('Control+=');
  await wait(60);
  const closer = (await view()).zoom;
  await page.keyboard.press('Control+-');
  await wait(60);
  check('CTRL and + or - zoom the sheet, not the page', closer > zoom * 1.2 && near((await view()).zoom, zoom, 0.01) && (await page.evaluate(() => innerWidth)) === 1366, `${zoom.toFixed(2)}, ${closer.toFixed(2)}`);
  await page.keyboard.press('Control+0');
  const size = () => page.evaluate(() => Number([...document.querySelectorAll('[data-animate-status] > span')].map((el) => el.textContent.trim()).find((text) => /^\d+$/.test(text))));
  const small = await size();
  const stood = await marks();
  const middle = await onPage(960, 540);
  await page.keyboard.down('Control');
  await page.keyboard.down('Alt');
  await page.mouse.move(middle.x, middle.y);
  await page.mouse.down();
  await page.mouse.move(middle.x + 30, middle.y, { steps: 5 });
  await page.mouse.up();
  await page.keyboard.up('Alt');
  await page.keyboard.up('Control');
  await wait(100);
  check('CTRL + ALT and a drag sizes the brush, and draws nothing', (await size()) > small && (await marks()) === stood, `${small} to ${await size()}`);
  await page.keyboard.press('Shift+M');
  check('SHIFT + M mirrors the view, where M did', (await view()).flip === true);
  await page.keyboard.press('Shift+M');

  // A key someone chose themselves.
  await page.evaluate(() => {
    const settings = JSON.parse(localStorage.getItem('debaser.animate.settings'));
    localStorage.setItem('debaser.animate.settings', JSON.stringify({ ...settings, shortcuts: { 'tool.hand': 'b' } }));
  });
  await page.reload({ waitUntil: 'domcontentloaded' });
  await ready();
  check('a key someone gave to HAND stays HAND', (await pressed(['p', 'b', 'b'])).endsWith('HAND HAND'), await word());
  await page.evaluate(() => localStorage.setItem('debaser.animate.settings', JSON.stringify({ hintSeen: false })));
  await page.evaluate(() => window.__animate.newPixelProject('KEYS', 32, 32));
  await page.evaluate(() => window.__animate.autosave());
  await wait(500);
  await page.reload({ waitUntil: 'domcontentloaded' });
  await ready();
  check("a pixel project keeps Aseprite's keys", (await pressed(['b', 'e', 'g', 'i', 'm', 'q', 'w', 'l', 'u'])) === 'PENCIL ERASER BUCKET PICK SELECT LASSO WAND LINE BOX', await word());
  await page.keyboard.press('f');
  await wait(250);
  await shot('tools-pixel');
  await page.keyboard.press('f');

  console.log('Pictures, and a narrow window');
  await page.evaluate(() => window.__animate.newProject());
  await wait(400);
  await page.keyboard.press('p');
  await draw([300, 300], [1500, 800]);
  await page.setViewportSize({ width: 1906, height: 1025 });
  await wait(500);
  await page.keyboard.press('f');
  await wait(300);
  await shot('tools-1906');
  await page.keyboard.press('`');
  await wait(400);
  await shot('full-tools-1906');
  await page.keyboard.press('`');
  await page.keyboard.press('Escape');
  await page.keyboard.press('?');
  await wait(300);
  await shot('menu-1906');
  await page.keyboard.press('Escape');
  await page.locator('[data-animate-full-key]').hover();
  await wait(400);
  await page.screenshot({ path: path.join(OUT, 'keys-pointed-at.png'), clip: { x: 1300, y: 40, width: 360, height: 140 } });
  await page.keyboard.press('f');
  await page.setViewportSize({ width: 390, height: 844 });
  // A dev server lays the whole page out again for a phone's width; the box follows once it has.
  await page.waitForFunction((s) => document.querySelector(s).getBoundingClientRect().right <= 390, TOOLS, { timeout: 10000 }).catch(() => undefined);
  await wait(300);
  const narrow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  const small390 = await box(TOOLS);
  check('390 wide: nothing scrolls sideways, and the tools are on the sheet', narrow <= 0 && small390.x >= 0 && small390.right <= 390, `${narrow}px, ${JSON.stringify(small390)}`);
  await shot('tools-390');
  check('no errors in the page', errors.length === 0, errors.slice(0, 4).join(' | '));
  await context.close();
  fs.rmSync(profile, { recursive: true, force: true });
  console.log(failures === 0 ? 'ALL PASSED' : `${failures} FAILED`);
  process.exit(failures === 0 ? 0 : 1);
})().catch((error) => {
  console.error(error);
  process.exit(2);
});
