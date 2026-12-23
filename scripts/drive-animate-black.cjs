/**
 * ANIMATE, Luke's words of 2026-12-23: "when i drew the whole thing just went black". A real window, real mouse presses, his view
 * (signed in, CYCLICAL OMEGA behind, page zoom by --scale), and two pictures of every moment: the browser's own, and Windows' picture of
 * the screen, because a surface the graphics card lays on the screen by itself can be black there and right in the browser's own picture.
 *
 *     node Temp/run-mock-drive.cjs scripts/drive-animate-black.cjs --scale 0.8 [--gl card] [--edge] [--out Temp/shots/black]
 *
 * --gl: warp (the default: Windows' own software graphics device, which uses Windows' real screen path) or card (no switch at all: the
 * machine's graphics card). The other drives' swiftshader can't judge this: Windows photographs its window as blank. Red when most of the
 * middle of the sheet is near black in either picture, and when the marks can't be seen on the screen.
 */
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { spawnSync } = require('node:child_process');
const { chromium } = require('playwright-core');
const { findChrome } = require('./browser.cjs');

const arg = (name, fallback) => {
  const at = process.argv.indexOf(`--${name}`);
  return at >= 0 ? process.argv[at + 1] : fallback;
};
const URL_ = `${arg('base', 'http://localhost:3001')}/animate`;
const SCALE = Number(arg('scale', '1'));
const GL = arg('gl', 'warp');
const EDGE = process.argv.includes('--edge');
const OUT = arg('out', 'Temp/shots/black');
const EDGE_PATHS = ['C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe', 'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe'];
const GL_SWITCHES = {
  warp: ['--use-angle=d3d11-warp', '--ignore-gpu-blocklist', '--enable-gpu-rasterization'],
  card: [],
};
/** More than this share of near-black in the middle of the sheet is a black sheet: the marks drawn here cover far less. */
const BLACK_SHARE = 0.5;

let failures = 0;
const check = (name, ok, detail) => {
  if (!ok) failures += 1;
  console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${name} (${detail})`);
};

/** Windows' own picture of the whole screen, or null where there is none to take. */
function screenPicture(file) {
  if (process.platform !== 'win32') return null;
  const script = `Add-Type -AssemblyName System.Windows.Forms,System.Drawing; $b=[System.Windows.Forms.SystemInformation]::VirtualScreen; $i=New-Object System.Drawing.Bitmap $b.Width,$b.Height; $g=[System.Drawing.Graphics]::FromImage($i); $g.CopyFromScreen($b.X,$b.Y,0,0,$i.Size); $i.Save('${path.resolve(file)}')`;
  const run = spawnSync('powershell', ['-NoProfile', '-Command', script], { encoding: 'utf8', windowsHide: true, timeout: 30000 });
  if (run.status === 0 && fs.existsSync(file)) return file;
  console.log(`  (no screen picture: ${(run.stderr || String(run.error)).slice(0, 200)})`);
  return null;
}

/** The share of pixels darker than `under` in one part of a picture, read by the page itself: 24 is near black, 110 a thin line's grey too. */
const darkShare = (page, file, rect, under) =>
  page.evaluate(
    async ({ data, r, limit }) => {
      const bitmap = await createImageBitmap(await (await fetch(`data:image/png;base64,${data}`)).blob());
      const x = Math.max(0, Math.round(r.x));
      const y = Math.max(0, Math.round(r.y));
      const w = Math.min(bitmap.width - x, Math.round(r.w));
      const h = Math.min(bitmap.height - y, Math.round(r.h));
      if (w < 4 || h < 4) return null;
      const canvas = new OffscreenCanvas(w, h);
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      ctx.drawImage(bitmap, -x, -y);
      const px = ctx.getImageData(0, 0, w, h).data;
      let dark = 0;
      for (let i = 0; i < px.length; i += 4) if (px[i] < limit && px[i + 1] < limit && px[i + 2] < limit) dark += 1;
      return Math.round((dark / (px.length / 4)) * 10000) / 10000;
    },
    { data: fs.readFileSync(file).toString('base64'), r: rect, limit: under },
  );

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'animate-black-'));
  const executablePath = EDGE ? EDGE_PATHS.find((p) => fs.existsSync(p)) : findChrome();
  if (executablePath === undefined) throw new Error('no Edge here');
  const context = await chromium.launchPersistentContext(profile, {
    executablePath,
    headless: false,
    viewport: null,
    args: [`--force-device-scale-factor=${SCALE}`, '--window-position=0,0', '--start-maximized', '--no-first-run', '--no-default-browser-check', ...GL_SWITCHES[GL]],
  });
  await context.addInitScript(() => {
    if (location.protocol === 'chrome:' || location.protocol === 'about:') return;
    const user = { id: 'drive-me', email: 'drive-me@debaser.site', displayName: 'DRIVER', createdAt: new Date(Date.now() - 60000).toISOString(), salt: '', secretHash: '', hidden: true };
    localStorage.setItem('debaser.auth.mock.v1', JSON.stringify({ users: [user], sessionUserId: user.id, bannedIds: [] }));
    localStorage.setItem('debaser.profile.mock.v1', JSON.stringify({ version: 1, profiles: { [user.id]: { userId: user.id, displayName: user.displayName, bio: '', tags: [], comments: [], updatedAt: user.createdAt, privacySeen: true } } }));
    localStorage.setItem('debaser.site.backdrop.v3', 'cyclical');
    // As a browser that used ANIMATE before the fix has it: a kept "low latency on" must not bring the black back.
    localStorage.setItem('debaser.animate.settings', JSON.stringify({ lowLatency: true }));
  });

  // What this browser really draws with, said first: a green run on a machine that can't show the fault proves nothing.
  const about = await context.newPage();
  await about.goto('chrome://gpu').catch(() => undefined);
  await about.waitForTimeout(2500);
  const gpu = await about.evaluate(() => {
    const read = (node) => [...node.childNodes].map((n) => (n.shadowRoot ? read(n.shadowRoot) : n.nodeType === 3 ? n.data : `${read(n)}\n`)).join('');
    return read(document.body);
  }).catch(() => '');
  fs.writeFileSync(path.join(OUT, 'gpu.txt'), gpu);
  for (const line of gpu.split('\n').map((l) => l.trim()).filter((l) => /^(Canvas:|Rasterization|Compositing|WebGL:|GL_RENDERER|Direct composition|Supports overlays|Skia Backend|.*overlay support)/i.test(l)).slice(0, 14)) console.log(`  gpu  ${line.slice(0, 140)}`);
  await about.close();

  const page = context.pages()[0] ?? (await context.newPage());
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message.slice(0, 200)));
  page.on('console', (m) => {
    if (/context.?lost|GPU|out of memory/i.test(m.text())) errors.push(`console: ${m.text().slice(0, 200)}`);
  });
  await page.goto(URL_, { waitUntil: 'domcontentloaded', timeout: 180000 });
  await page.waitForFunction(() => window.__animate?.stage != null && document.querySelector('[data-animate-stage]') !== null, null, { timeout: 180000 });
  await page.waitForTimeout(3000);
  await page.bringToFront();

  for (const kind of ['drawing', 'pixel']) {
    console.log(`${kind} project, ${Math.round(SCALE * 100)}%, ${GL}, ${EDGE ? 'Edge' : 'Chrome'}`);
    // The first stroke is the page's own first: the live canvas is made on it, so each kind starts from a fresh page.
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => window.__animate?.stage != null, null, { timeout: 60000 });
    await page.waitForTimeout(1500);
    if (kind === 'pixel') await page.evaluate(() => window.__animate.newPixelProject('BLACK', 64, 64));
    else await page.evaluate(() => window.__animate.newProject());
    await page.waitForFunction((pixel) => window.__animate.isPixel === pixel, kind === 'pixel', { timeout: 10000 });
    await page.waitForTimeout(800);

    // The middle half of the sheet, in page pixels, in the browser picture's pixels, and on the screen.
    const at = await page.evaluate(() => {
      const engine = window.__animate;
      const box = document.querySelector('[data-animate-stage]').getBoundingClientRect();
      const m = engine.viewMatrix(false);
      const a = m.transformPoint(new DOMPoint(engine.project.width * 0.25, engine.project.height * 0.25));
      const b = m.transformPoint(new DOMPoint(engine.project.width * 0.75, engine.project.height * 0.75));
      const edge = Math.max(0, (outerWidth - innerWidth) / 2);
      return { x: box.left + a.x, y: box.top + a.y, w: b.x - a.x, h: b.y - a.y, dpr: devicePixelRatio, left: screenX + edge, top: screenY + (outerHeight - innerHeight) - edge, view: [innerWidth, innerHeight], stage: [box.width, box.height] };
    });
    console.log(`  page ${at.view.join('x')} at ${at.dpr}, stage ${at.stage.map(Math.round).join('x')}`);

    const look = async (name) => {
      const own = path.join(OUT, `${kind}-${name}-browser.png`);
      await page.screenshot({ path: own });
      const inOwn = { x: at.x * at.dpr, y: at.y * at.dpr, w: at.w * at.dpr, h: at.h * at.dpr };
      const mine = await darkShare(page, own, inOwn, 24);
      check(`${kind}, ${name}: the sheet isn't black in the browser's picture`, mine !== null && mine < BLACK_SHARE, `${mine} near black`);
      const shot = screenPicture(path.join(OUT, `${kind}-${name}-screen.png`));
      if (shot === null) {
        check(`${kind}, ${name}: Windows gave a picture of the screen`, false, 'none');
        return;
      }
      const inShot = { ...inOwn, x: (at.left + at.x) * at.dpr, y: (at.top + at.y) * at.dpr };
      const seen = await darkShare(page, shot, inShot, 24);
      check(`${kind}, ${name}: the sheet isn't black on the screen`, seen !== null && seen < BLACK_SHARE, `${seen} near black`);
      // A blank window isn't black either: what was drawn has to be on the screen too.
      if (name === '0-before') return;
      const marks = [await darkShare(page, shot, inShot, 110), await darkShare(page, own, inOwn, 110)];
      check(`${kind}, ${name}: the marks show on the screen`, marks[1] > 0 && marks[0] > marks[1] * 0.4, `${marks[0]} on the screen, ${marks[1]} in the browser's picture`);
    };
    /** One stroke with the real mouse; `held` is looked at with the button still down. */
    const stroke = async (row, held) => {
      const y = at.y + at.h * row;
      await page.mouse.move(at.x + at.w * 0.1, y);
      await page.mouse.down();
      for (let i = 1; i <= 14; i += 1) {
        await page.mouse.move(at.x + at.w * (0.1 + 0.8 * (i / 14)), y + Math.sin(i / 2) * at.h * 0.05);
        await page.waitForTimeout(16);
      }
      if (held !== undefined) await look(held);
      await page.mouse.up();
    };

    await look('0-before');
    await stroke(0.2, '1-first-stroke-held');
    await page.waitForTimeout(120);
    await look('2-first-stroke-done');
    for (const row of [0.35, 0.5, 0.65]) await stroke(row);
    await stroke(0.8, '3-fifth-stroke-held');
    await page.waitForTimeout(1500);
    await look('4-after-five');
    const facts = await page.evaluate(() => {
      const live = document.querySelector('canvas[data-animate="live"]');
      const ctx = live.getContext('2d');
      return { asked: ctx.getContextAttributes()?.desynchronized, lost: ctx.isContextLost?.(), size: [live.width, live.height], full: document.fullscreenElement !== null, marks: Object.values(window.__animate.project.drawings).reduce((n, d) => n + d.planes.line.length, 0) };
    });
    console.log(`  live canvas ${JSON.stringify(facts)}`);
    check(`${kind}: the five strokes landed`, facts.marks === 5, `${facts.marks}`);
  }
  check('no errors and no lost graphics', errors.length === 0, errors.slice(0, 4).join(' | ') || 'none');
  await context.close();
  fs.rmSync(profile, { recursive: true, force: true });
  console.log(failures === 0 ? 'ALL PASSED' : `${failures} FAILED`);
  process.exit(failures === 0 ? 0 : 1);
})().catch((error) => {
  console.error(error);
  process.exit(2);
});
