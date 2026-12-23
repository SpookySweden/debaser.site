/*
 * THE LAWS' page: LOOK AT IT's own (`Temp/look-at-it/omega.cjs`: a mock server, a browser, OMEGA's thread), with four lines of it told anew as it is
 * read. That file is shared with other lanes, so it is never changed for this check; each line must be found, or this stops.
 *   open({ more })     another script's own patch of what the browser is given, done before that file's
 *   open({ cycle })    the universe by its number, without `--cycle` on the command line
 *   browserHere()      Playwright's own browser where it is installed, else the machine's Chrome (GitHub's computers, the gaming PC, SERVER)
 */
const fs = require('node:fs');
const Module = require('node:module');
const path = require('node:path');

const FILE = path.join(__dirname, '..', 'look-at-it', 'omega.cjs');
const LINES = [
  ['base = process.env.LOOK_BASE } = options;', 'base = process.env.LOOK_BASE, cycle, more = (source) => source } = options;'],
  ["const asked = process.argv.includes('--cycle') ?", "const asked = cycle !== undefined ? cycle : process.argv.includes('--cycle') ?"],
  ['const { out, done } = patch(body);', 'const { out, done } = patch(more(body));'],
  ["const { chromium } = require('playwright');\n  const browser = await chromium.launch({ args:", 'const { chromium, chrome } = globalThis.__lawsBrowser();\n  const browser = await chromium.launch({ ...chrome, args:'],
];

function browserHere() {
  try {
    const { chromium } = require('playwright');
    if (fs.existsSync(chromium.executablePath())) return { chromium, chrome: {} };
  } catch {
    // (Not installed: the site's own playwright-core, which brings no browser.)
  }
  // (`findChrome` ends the process where there is none; the check has a word of its own for that.)
  const { CHROME_CANDIDATES } = require('../../scripts/browser.cjs');
  const chrome = process.env.LOOK_CHROME ?? CHROME_CANDIDATES.find((file) => fs.existsSync(file));
  if (chrome === undefined) throw new Error('no Chrome on this machine');
  return { chromium: require('playwright-core').chromium, chrome: { executablePath: chrome } };
}
globalThis.__lawsBrowser = browserHere;

let text = fs.readFileSync(FILE, 'utf8').replace(/\r\n/g, '\n');
for (const [from, to] of LINES) {
  if (text.split(from).length !== 2) throw new Error(`LOOK AT IT's tool has moved: omega-laws/page.cjs finds no "${from}"`);
  text = text.replace(from, () => to);
}
const told = new Module(FILE, module);
told.filename = FILE;
told.paths = Module._nodeModulePaths(path.dirname(FILE));
told._compile(text, FILE);

module.exports = { ...told.exports, browserHere };
