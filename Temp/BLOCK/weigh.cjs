#!/usr/bin/env node
/*
 * What a visitor to /forum with OMEGA behind it fetches of the site's code, packed (gzip 9), and how large the sky's thread is. With and without ?block=1.
 *   node Temp/run-mock-drive.cjs Temp/BLOCK/weigh.cjs
 */
'use strict';
const zlib = require('node:zlib');
const { chromium } = require('playwright-core');
const { findChrome } = require('../../scripts/browser.cjs');
const BASE = process.argv[process.argv.indexOf('--base') + 1];
(async () => {
  const browser = await chromium.launch({ executablePath: findChrome(), headless: true, args: ['--no-first-run'] });
  for (const address of ['/forum', '/forum?block=1']) {
    const context = await browser.newContext({ viewport: { width: 1920, height: 1080 } });
    await context.addInitScript(() => {
      localStorage.setItem('debaser.site.backdrop.v3', 'cyclical');
      localStorage.setItem('debaser.site.backdrop.cyclical.v1', JSON.stringify({ detail: 'high', pointer: 'ignore', cell: 5 }));
    });
    await context.route(/supabase\.co|api\.debaser\.site/, (route) => route.abort());
    const got = new Map();
    context.on('response', async (response) => {
      if (!/\.js(\?|$)/.test(response.url())) return;
      const body = await response.body().catch(() => null);
      if (body !== null) got.set(response.url().split('/').pop().split('?')[0], body);
    });
    const page = await context.newPage();
    const threads = [];
    page.on('worker', (worker) => threads.push(worker.url().split('/').pop().slice(0, 60)));
    await page.goto(`${BASE}${address}`, { waitUntil: 'load', timeout: 180000 });
    await page.waitForSelector('.backdrop-canvas', { timeout: 60000 });
    await page.waitForTimeout(12000);
    const all = [...got].map(([name, body]) => ({ name, plain: body.length, packed: zlib.gzipSync(body, { level: 9 }).length, omega: body.includes('survey') && body.includes('wheel-in'), block: body.includes('its file did not load') }));
    const sum = (list, key) => list.reduce((n, one) => n + one[key], 0);
    console.log(`WEIGHT ${address}: ${all.length} files, ${sum(all, 'plain')} bytes, ${sum(all, 'packed')} packed; ${threads.length} threads`);
    for (const one of all.filter((each) => each.omega || each.block)) console.log(`WEIGHT   ${one.name}: ${one.plain} bytes, ${one.packed} packed${one.block ? ', holds the block' : ''}`);
    await context.close();
  }
  await browser.close();
})().catch((failure) => {
  console.error(failure);
  process.exit(1);
});
