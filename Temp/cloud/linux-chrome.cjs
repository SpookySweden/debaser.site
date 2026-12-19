/*
 * Cloud lanes only: scripts/browser.cjs looks for Chrome at its Windows paths. Preloaded with
 * `NODE_OPTIONS=-r <this file>`, it points findChrome at the Playwright Chromium this Linux machine has, without
 * touching the shared script. Does nothing in a process that is not a drive (the Next dev server).
 */
const { existsSync } = require('node:fs');
const { join } = require('node:path');

const LINUX_CHROME = process.env.CLOUD_CHROME || '/opt/pw-browsers/chromium';
const isNext = process.argv.some((arg) => arg.includes('next'));
if (!isNext && existsSync(LINUX_CHROME)) {
  const browser = require(join(__dirname, '..', '..', 'scripts', 'browser.cjs'));
  browser.findChrome = () => LINUX_CHROME;
}
