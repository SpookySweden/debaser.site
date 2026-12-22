#!/usr/bin/env node
/**
 * THE WAY TO THE LIGHT (app/lib/backdrops/cyclical/light-way.ts), as somebody lost in a void meets it, in a real browser on mock data:
 * OMEGA's whole web has no line; rolled in with the wheel on its emptiest place the dotted line stands, its words beside it;
 * followed with the arrow keys, wherever it points, it brings a galaxy on the screen and goes: the way it first pointed, and as far off as it
 * said (which galaxy is the nearest is `check-omega-light-way`'s, on the very camera: the page's is known only by its picture).
 * Everything is read off screenshots. `--minute`: of the hour (28: suns burn and few more light up, so the nearest stays the nearest; at 20, 220 light up in 15 seconds; 10: before any does, a thread); `--shots <folder>`;
 * `--sandbox`: in SANDBOX, whose strip and label stand elsewhere.
 *
 *   node Temp/run-mock-drive.cjs scripts/drive-omega-light-way.cjs
 */
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright-core');
const sharp = require('sharp');
const { findChrome } = require('./browser.cjs');
const { loadTs } = require('../Temp/cyclical/ts-load.cjs');

const arg = (name, none) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : none);
const BASE = arg('--base', null);
const MINUTE = Number(arg('--minute', '28'));
const SHOTS = path.resolve(arg('--shots', path.join(__dirname, '..', 'Temp', 'browse', 'light-way')));
if (BASE === null) {
  console.error('run it as `node Temp/run-mock-drive.cjs scripts/drive-omega-light-way.cjs`');
  process.exit(2);
}
fs.mkdirSync(SHOTS, { recursive: true });
setTimeout(() => process.exit(3), 6 * 60_000).unref();
const mod = (name) => loadTs(path.join(__dirname, '..', 'app', 'lib', 'backdrops', ...`${name}.ts`.split('/')));
const [D, S, C, P, MM, MW] = ['dive', 'sim', 'cycle', 'places', 'map-marks', 'map-words'].map((n) => mod(`cyclical/${n}`));
const { CYCLICAL_DEF } = mod('cyclical/def');
const { CLEAR } = mod('cyclical/light-way');
const LONGEST = mod('cyclical/cosmology').ACTS.map((act) => act.line).sort((a, b) => b.length - a.length)[0];
const [WIDE, TALL, SHARP] = [1920, 1080, 2];
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));
const shiftClock = (by) => {
  const real = Date.now.bind(Date);
  Date.now = () => real() + by;
};
let bad = 0;
const say = (right, text) => {
  if (!right) bad += 1;
  console.log(`  ${right ? 'ok  ' : 'BAD '} ${text}`);
};

const by = C.CYCLE_EPOCH + (Math.floor((Date.now() - C.CYCLE_EPOCH) / 3_600_000) + 1) * 3_600_000 + MINUTE * 60_000 - Date.now();
const VALUES = { ...CYCLICAL_DEF.defaults, detail: 'high' };
const CELL = D.omegaEngine.cell(VALUES);
S.CYCLICAL_CLOCK.now = () => Date.now() + by;
const env = { w: Math.ceil(WIDE / CELL), h: Math.ceil(TALL / CELL), pointer: null, solids: [], random: () => 0.5, ground: 0 };
const round = (v, span) => v - span * Math.round(v / span);

/** The emptiest place of the page's own web that is in the clear of the screen: where to roll in. */
function voidOnScreen() {
  const state = D.omegaEngine.init(env, VALUES);
  D.omegaEngine.step(state, VALUES, env);
  const { cosmos } = state;
  const { rails, cycle } = cosmos;
  const dots = Array.from({ length: cycle.matter.n }, (_, i) => i).filter((i) => rails.matterIn[i] !== 1);
  const lit = dots.filter((i) => cycle.ignite[i] <= rails.f);
  const list = lit.length > 0 ? lit : dots.filter((i) => P.placesOf(cycle).place[P.patchIndexOf(cycle.matter.qx[i], cycle.matter.qy[i])] === 1);
  const s = Math.max(env.w, env.h / 0.5) * cosmos.root.cam.z * mod('cyclical/cosmology').spreadAt(rails.f);
  let best = { d: 0 };
  for (let y = 0; y < 0.5; y += 0.005) {
    for (let x = 0; x < 1; x += 0.005) {
      const at = { x: env.w / 2 + round(x - cosmos.root.cam.x, 1) * s, y: env.h / 2 + round(y - cosmos.root.cam.y, 0.5) * s };
      if (at.x < env.w * 0.1 || at.x > env.w * 0.9 || at.y < env.h * 0.15 || at.y > env.h * 0.75) continue;
      let d = Infinity;
      for (const i of list) {
        d = Math.min(d, Math.hypot(round(rails.matterX[i] - x, 1), round(rails.matterY[i] - y, 0.5)));
        if (d < best.d) break;
      }
      if (d > best.d) best = { d, x, y, px: at.x * CELL, py: at.y * CELL };
    }
  }
  return { ...best, lit: lit.length };
}
const degrees = (a, b) => (Math.abs(((((a - b) % (2 * Math.PI)) + 3 * Math.PI) % (2 * Math.PI)) - Math.PI) * 180) / Math.PI;

(async () => {
  const browser = await chromium.launch({ executablePath: process.platform === 'linux' && fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : findChrome(), headless: true, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'] });
  const context = await browser.newContext({ viewport: { width: WIDE, height: TALL }, deviceScaleFactor: SHARP });
  await context.route(/supabase\.co|api\.debaser\.site/, (route) => route.abort());
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(String(error)));
  await context.addInitScript(() => {
    localStorage.setItem('debaser.site.backdrop.v3', 'cyclical');
    localStorage.setItem('debaser.site.backdrop.cyclical.v1', JSON.stringify({ detail: 'high' }));
  });
  await context.addInitScript(shiftClock, by);
  // (The sky's thread opens OMEGA at its first message, so that waits until its clock is shifted too: as drive-omega-home-off.)
  await context.addInitScript(() => {
    const post = Worker.prototype.postMessage;
    const made = new WeakMap();
    Worker.prototype.postMessage = function (...args) {
      if (!made.has(this)) made.set(this, performance.now());
      const left = made.get(this) + 1500 - performance.now();
      if (left > 0) setTimeout(() => post.apply(this, args), left);
      else post.apply(this, args);
    };
  });
  // (A sky whose own clock was not set is at another moment than the words: it is said, not passed over.)
  const skies = [];
  page.on('worker', (worker) => skies.push(worker.evaluate(shiftClock, by).then(() => null, (error) => String(error).slice(0, 160))));
  await page.goto(`${BASE}/forum`, { waitUntil: 'load', timeout: 120000 });
  await page.waitForSelector('.backdrop-canvas', { timeout: 60000 });
  await page.waitForFunction(() => /COSMOS/.test(document.querySelector('[data-cyclical-title]')?.innerText ?? ''), null, { timeout: 40000 });
  if ((await page.evaluate(() => document.documentElement.getAttribute('data-site-hidden'))) !== 'on') await page.locator('[data-hide-window-key]').first().click({ timeout: 15000 });
  await page.mouse.move(WIDE / 2, 30);
  await sleep(2500);
  const unset = (await Promise.all(skies)).filter((said) => said !== null);
  say(skies.length > 0 && unset.length === 0, `the sky's own clock is set (${skies.length} threads) ${unset.join(' / ')}`);
  const ink = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--dye-moon-ink').trim());
  const hex = (v) => [1, 3, 5].map((n) => parseInt(v.slice(n, n + 2), 16));

  /** The line and the words on the screen now, in CSS pixels, by their inks. */
  async function look(file = null) {
    const png = await page.screenshot(file === null ? {} : { path: path.join(SHOTS, file) });
    const { data, info } = await sharp(png).removeAlpha().raw().toBuffer({ resolveWithObject: true });
    const found = { edge: [], home: [] };
    // (One look a cell, at its middle. The ground is what most of the void is.)
    const counts = new Map();
    const at = (x, y) => (Math.floor(y * SHARP) * info.width + Math.floor(x * SHARP)) * 3;
    for (let y = TALL / 4; y < TALL * 0.75; y += CELL) for (let x = WIDE / 4; x < WIDE * 0.75; x += CELL) { const k = [...data.subarray(at(x, y), at(x, y) + 3)].join(); counts.set(k, (counts.get(k) ?? 0) + 1); }
    const ground = [...counts].sort((a, b) => b[1] - a[1])[0][0].split(',').map(Number);
    for (const [name, list] of Object.entries(found)) {
      const c = hex(ink).map((v, k) => ground[k] + (v - ground[k]) * MM.MARK_INK[name]);
      for (let y = CELL / 2; y < TALL; y += CELL) {
        for (let x = CELL / 2; x < WIDE; x += CELL) {
          if (c.every((v, k) => Math.abs(v - data[at(x, y) + k]) <= 1.01)) list.push({ x, y });
        }
      }
    }
    const line = found.edge;
    if (line.length < 12) return { line: 0, words: found.home.length };
    let ends = [line[0], line[0], 0];
    for (const a of line) for (const b of line) { const d = Math.hypot(a.x - b.x, a.y - b.y); if (d > ends[2]) ends = [a, b, d]; }
    const out = (p) => Math.hypot(p.x - WIDE / 2, p.y - TALL / 2);
    const [near, far] = out(ends[0]) < out(ends[1]) ? ends : [ends[1], ends[0]];
    return { cells: new Set(found.home.map((p) => `${Math.floor(p.x / CELL)},${Math.floor(p.y / CELL)}`)), all: [...line, ...found.home], line: line.length, words: found.home.length, long: ends[2], bearing: Math.atan2(far.y - near.y, far.x - near.x) };
  }

  /** The distance in the words, read off the picture: the figure whose letters are all there. */
  const farOf = (cells) => {
    for (let n = 99; n >= 5; n -= 1) {
      const text = `${(n / 10).toFixed(1)} BILLION LY`;
      const dots = [...MW.wordCells(text, 0, 0, 200, 5)].map((c) => [c % 200, Math.floor(c / 200)]);
      const size = 2;
      for (const cell of cells ?? []) {
        const [cx, cy] = cell.split(',').map(Number);
        const [x0, y0] = [cx - dots[0][0] * size, cy - dots[0][1] * size];
        if (!dots.every(([x, y]) => cells.has(`${x0 + x * size},${y0 + y * size}`) && cells.has(`${x0 + x * size + 1},${y0 + y * size + 1}`))) continue;
        // (And nothing lit between them: an 8 has every cell of a 3.)
        const want = new Set(dots.map(([x, y]) => `${x},${y}`));
        let more = 0;
        for (let y = 0; y < 5; y += 1) for (let x = 0; x < MW.wordWidth(text); x += 1) if (!want.has(`${x},${y}`) && cells.has(`${x0 + x * size},${y0 + y * size}`)) more += 1;
        if (more === 0) return n / 10;
      }
    }
    return null;
  };
  const SANDBOX = process.argv.includes('--sandbox');
  if (SANDBOX) {
    await page.evaluate(() => document.querySelector('[data-backdrop-key]').click());
    const knob = '[data-dock-window="aquarium"] [data-backdrop-knob="sandbox"]';
    await page.locator(knob).waitFor({ state: 'attached', timeout: 30000 });
    await page.evaluate((s) => document.querySelector(s).click(), knob);
    await page.waitForSelector('[data-sandbox-strip]', { timeout: 10000 });
    await sleep(2500);
  }
  /** What of the page's own the line or its words lie under: its label, ruler, strip, dock and bars, by their real places. */
  const under = (cells) => page.evaluate((list) => ['[data-cyclical-readout]', '[data-ruler-band] .cyclical-ruler-name', '[data-ruler-band]', '[data-sandbox-strip]', '[data-dock]', '[data-dock] button', '[data-hide-window-key]'].filter((q) => [...document.querySelectorAll(q)].some((e) => {
    const r = e.getBoundingClientRect();
    return r.width > 0 && getComputedStyle(e).visibility !== 'hidden' && (q !== '[data-dock]' || r.height < 200) && list.some((c) => c.x > r.left && c.x < r.right && c.y > r.top && c.y < r.bottom);
  })), cells);

  const web = await look();
  say(web.line === 0 && web.words === 0, `the whole web: no line (${web.line}, ${web.words} cells of its inks)`);
  const spot = voidOnScreen();
  await page.mouse.move(spot.px, spot.py);
  for (let k = 0; k < 23; k += 1) {
    await page.mouse.wheel(0, -100);
    await sleep(90);
  }
  await sleep(2500);
  const lost = await look('rolled-in-on-a-void.png');
  say(lost.line > 0 && lost.long < 200, `rolled in on a void, ${spot.d.toFixed(3)} of the web from anything ${spot.lit > 0 ? 'lit' : 'on a thread'}: the line stands (${lost.line} cells, ${lost.long?.toFixed(0)} px long)`);
  const said = farOf(lost.cells);
  say(lost.words > 200 && said !== null, `words beside it (${lost.words} cells), and they say ${said} BILLION LY`);
  const view = Number(/IN VIEW (\d+) MILLION/.exec(await page.evaluate(() => document.querySelector('[data-cyclical-width]').innerText))[1]) / 1000;
  const hid = await under(lost.all ?? []);
  say(hid.length === 0, `nothing of the page's lies over them (${hid.join(', ') || 'none'})`);
  say(/COSMOS/.test(await page.evaluate(() => document.querySelector('[data-cyclical-title]').innerText)), 'still on the web');

  // Followed: the arrow keys, the way it points.
  let now = lost;
  let pressed = 0;
  // How far it has gone, in screens across (a press is a tenth of the screen, across or down).
  const gone = { x: 0, y: 0 };
  let last = [];
  const press = async (key) => { await page.keyboard.press(key); last.push(key); };
  while (now.line > 0 && pressed < 400) {
    last = [];
    const [ux, uy] = [Math.cos(now.bearing), Math.sin(now.bearing)];
    const [across, down] = [Math.round(Math.abs(ux) * 6), Math.round(Math.abs(uy) * 6)];
    for (let k = 0; k < Math.max(across, down); k += 1) {
      if (k < across) await press(ux > 0 ? 'ArrowRight' : 'ArrowLeft');
      if (k < down) await press(uy > 0 ? 'ArrowDown' : 'ArrowUp');
    }
    pressed += across + down;
    gone.x += (Math.sign(ux) * across) / 10;
    gone.y += ((Math.sign(uy) * down) / 10) * (TALL / WIDE);
    await sleep(700);
    now = await look();
  }
  // (A little farther on, so that it stands clear of the edge for the picture.)
  for (const key of last.slice(0, 4)) await page.keyboard.press(key);
  await sleep(900);
  const there = await look('a-lit-galaxy-in-view.png');
  say(there.line === 0 && there.words === 0, `followed for ${pressed} presses of the arrow keys, the line is gone (${there.line}, ${there.words})`);
  const [went, way] = [Math.hypot(gone.x, gone.y) * view, Math.atan2(gone.y, gone.x)];
  say(Math.abs(went - said) <= view && degrees(way, lost.bearing) <= 10, `it was ${went.toFixed(1)} BILLION LY off, ${degrees(way, lost.bearing).toFixed(1)} degrees from the way it first pointed (it said ${said}; a screen is ${view} across)`);
  // The room it keeps clear for the corner's label (`CLEAR`, light-way.ts), against the label at its biggest: a small window, seen in GASES, an act's line up.
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.keyboard.press('v');
  await sleep(3000);
  const seen = await page.evaluate(() => document.querySelector('[data-cyclical-readout]').innerText);
  say(/SEEN IN GASES/.test(seen) && /CLICK A GALAXY/.test(seen), `V looks through GASES: ${seen.replace(/\n/g, ' | ')}`);
  const corner = await page.evaluate((line) => {
    const label = document.querySelector('[data-cyclical-readout]');
    if (label.querySelector('[data-cyclical-line]') === null) {
      const up = document.createElement('div');
      up.className = 'cyclical-line';
      up.textContent = line;
      const clock = label.querySelector('[data-cyclical-clock]');
      clock.parentNode.insertBefore(up, clock);
    }
    const { right, top } = label.getBoundingClientRect();
    const bar = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--bottom-bar')) || 0;
    return { right, tall: window.innerHeight - bar - top, lines: label.innerText.split('\n').length };
  }, LONGEST);
  say(corner.right <= CLEAR.wide && corner.tall <= CLEAR.label, `the corner at its biggest (${corner.lines} lines) is ${corner.right.toFixed(0)} px across and stands ${corner.tall.toFixed(0)} px over the bar: inside the room kept for it (${CLEAR.wide} by ${CLEAR.label})`);
  say(errors.length === 0, `no errors on the page ${errors.slice(0, 2).join(' / ')}`);
  await browser.close();
  console.log(bad === 0 ? 'drive-omega-light-way: all passed' : `drive-omega-light-way: ${bad} BAD`);
  process.exit(bad === 0 ? 0 : 1);
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
