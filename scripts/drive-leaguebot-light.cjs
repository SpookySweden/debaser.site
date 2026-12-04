#!/usr/bin/env node
/**
 * R1204-01: pictures of every LEAGUEBOT tab in the light looks at 1366x768, for a before-and-after by eye.
 *
 * Luke, 2026-12-04: "Go over the leaguebot UI on light mode and respond to critisize of feeling overwhelmed and not
 * being able to clearly siacern the information sectors." This takes no position on what is right: it only photographs,
 * so the same run before and after the change shows what moved. Two pictures a tab, in each light look:
 *   <tab>-first.png  what is on screen when the tab opens (the window as it comes, nothing opened by hand);
 *   <tab>-open.png   the whole tab with every section opened by the tab's OPEN ALL key (the browser made tall for it,
 *                    still 1366 wide, because the OS window scrolls inside itself).
 * The looks: TIGERBREAD CRUMB (every browser lands on it since 2026-12-01) and DEBASER (the original bright look).
 * It also prints, per tab, the sections and how far apart they sit, so a plan can name them.
 *
 *   node scripts/drive-leaguebot-light.cjs --serve --label before   (starts and stops its own mock dev server)
 *   pictures to Temp/browse/leaguebot-light/<label>/<look>/
 */
const { spawn, execSync } = require('node:child_process');
const { mkdirSync } = require('node:fs');
const { join } = require('node:path');

const args = process.argv.slice(2);
const opt = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const PORT = opt('--port', '3397');
const BASE = opt('--base', `http://localhost:${PORT}`);
const SERVE = args.includes('--serve');
const LABEL = opt('--label', 'before');
const OUT = join('Temp', 'browse', 'leaguebot-light', LABEL);
const LOOKS = ['tigerbread-crumb', 'default'];
const ME = 'MOCK PLAYER#EUW';

function startServer() {
  const switches = 'AQUARIUM BEATBOX BOOKS COMMS DOCS FORUM GAMES HISTORY LEAGUEBOT LETTERS LORE MEDIA MUSIC NOTIFICATIONS PROFILE_CHARACTER PROFILE RECOMMENDATIONS WATCH WEB WINDOWS'.split(' ');
  const env = { ...process.env, NEXT_PUBLIC_SUPABASE_URL: '', NEXT_PUBLIC_SUPABASE_ANON_KEY: '' };
  for (const s of switches) env[`NEXT_PUBLIC_${s}_DATA_SOURCE`] = 'mock';
  const child = spawn('npx', ['next', 'dev', '-p', PORT], { env, stdio: ['ignore', 'pipe', 'pipe'], shell: true });
  child.stdout.on('data', () => {});
  child.stderr.on('data', () => {});
  return child;
}

function stopServer(child) {
  if (!child) return;
  try {
    if (process.platform === 'win32') execSync(`taskkill /pid ${child.pid} /T /F`, { stdio: 'ignore' });
    else child.kill('SIGTERM');
  } catch {
    // already gone
  }
}

async function waitForServer() {
  for (let i = 0; i < 180; i += 1) {
    try {
      const response = await fetch(`${BASE}/leaguebot`);
      if (response.ok) return true;
    } catch {
      // not up yet
    }
    await new Promise((r) => setTimeout(r, 2000));
  }
  return false;
}

const settled = (page) =>
  page.waitForFunction(() => [...document.querySelectorAll('img')].every((img) => img.complete), null, { timeout: 30000 }).catch(() => {});

async function openPlayer(page) {
  await page.goto(`${BASE}/leaguebot?id=${encodeURIComponent(ME)}&server=EUW`, { waitUntil: 'domcontentloaded' });
  await page.locator('#lb-tab-stats').waitFor({ timeout: 120000 });
}

const TABS = [
  ['stats', '[data-leaguebot-stats]'],
  ['live', '[data-chunk="live:clock"]'],
  ['review', '[data-review-game], [data-leaguebot-review-detail]'],
  ['time', '[data-time-numbers]'],
  ['build', '[data-leaguebot-build]'],
  ['improve', '[data-leaguebot-improve]'],
];

/** The sections a tab shows (its chunks), each with its top, height and the gap to the next, for the plan. */
const sectionsOf = (page, tab) =>
  page.evaluate((t) => {
    const chunks = [...document.querySelectorAll(`[data-chunk^="${t}:"]`)].filter((el) => el.offsetParent !== null);
    return chunks.map((el, i) => {
      const r = el.getBoundingClientRect();
      const next = chunks[i + 1]?.getBoundingClientRect();
      const s = getComputedStyle(el);
      return {
        name: el.getAttribute('data-chunk'),
        top: Math.round(r.top + window.scrollY),
        height: Math.round(r.height),
        gap: next ? Math.round(next.top - r.bottom) : null,
        border: `${s.borderTopWidth} ${s.borderTopStyle}`,
        ground: s.backgroundColor,
      };
    });
  }, tab);

async function run() {
  const { chromium } = require('playwright-core');
  const { findChrome } = require('./browser.cjs');
  const server = SERVE ? startServer() : null;
  let browser;
  try {
    if (!(await waitForServer())) throw new Error(`no dev server at ${BASE}`);
    browser = await chromium.launch({ executablePath: findChrome(), headless: true });
    for (const look of LOOKS) {
      const dir = join(OUT, look);
      mkdirSync(dir, { recursive: true });
      const context = await browser.newContext({ viewport: { width: 1366, height: 768 } });
      const page = await context.newPage();
      await page.goto(`${BASE}/leaguebot`, { waitUntil: 'domcontentloaded' });
      await page.evaluate((id) => {
        localStorage.setItem('debaser.site.theme.v3', id);
        localStorage.removeItem('debaser.leaguebot.chunks.v1');
      }, look);
      console.log(`look ${look}`);
      for (const [tab, ready] of TABS) {
        await openPlayer(page);
        await page.locator(`#lb-tab-${tab}`).click();
        await page.locator(ready).first().waitFor({ timeout: 60000 });
        if (tab === 'review' && (await page.locator('[data-leaguebot-review-detail]').count()) === 0) {
          await page.locator('[data-review-game]').first().click();
          await page.locator('[data-whole-game]').waitFor({ timeout: 30000 });
        }
        await page.waitForTimeout(500);
        await settled(page);
        await page.screenshot({ path: join(dir, `${tab}-first.png`) });
        const key = page.locator(`[data-chunk-all="${tab}"]`);
        if ((await key.count()) > 0 && /OPEN ALL/.test(await key.first().innerText())) await key.first().click();
        // The OS window scrolls inside itself, so a full-page picture shows only its first screen: the browser is made
        // tall (the width stays 1366) so the window holds the whole tab, then put back.
        const tall = await page.evaluate(() => {
          const boxes = [...document.querySelectorAll('*')].filter((el) => el.scrollHeight > el.clientHeight + 4 && /(auto|scroll)/.test(getComputedStyle(el).overflowY));
          return Math.max(768, ...boxes.map((el) => el.scrollHeight - el.clientHeight + 768));
        });
        await page.setViewportSize({ width: 1366, height: Math.min(tall + 40, 9000) });
        await page.waitForTimeout(500);
        await settled(page);
        await page.screenshot({ path: join(dir, `${tab}-open.png`) });
        const sections = await sectionsOf(page, tab);
        await page.setViewportSize({ width: 1366, height: 768 });
        console.log(`  ${tab}: ${sections.length} sections`);
        for (const s of sections) console.log(`    ${s.name} top ${s.top} h ${s.height} gap ${s.gap ?? '-'} border ${s.border} ground ${s.ground}`);
        // close them again so the next tab's "first" picture is as a newcomer sees it
        const again = page.locator(`[data-chunk-all="${tab}"]`);
        if ((await again.count()) > 0 && /CLOSE ALL/.test(await again.first().innerText())) await again.first().click();
      }
      await context.close();
    }
    console.log(`pictures: ${OUT}`);
  } finally {
    if (browser) await browser.close();
    stopServer(server);
  }
}

run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
