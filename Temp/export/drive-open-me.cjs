// Scratch drive (SPEC-download-my-things.md push 3, "opened once in a browser from disk"): makes a mock zip with the real
// job (the mock account's gather and the mock storage), unpacks it beside the page, opens OPEN-ME.html from disk in a
// headless browser, and reports: console errors, every heading visible, every file the page names is there, a picture.
//   needs Temp/out-export-drive (tsc as check-export-job's header, outDir changed)   node Temp/export/drive-open-me.cjs
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const zlib = require('node:zlib');
const { pathToFileURL } = require('node:url');

const ROOT = path.join(__dirname, '..', '..');
const OUT = path.join(ROOT, 'Temp', 'out-export-drive');
const lib = (file) => require(path.join(OUT, file));
const contents = lib('lib/export/contents.js');
const mock = lib('lib/export/mock-export.js');
const job = lib('lib/export/export-job.js');
const { chromium } = require(path.join(ROOT, 'node_modules', 'playwright-core'));
const { findChrome } = require(path.join(ROOT, 'scripts', 'browser.cjs'));

const ME = 'aaaaaaaa-0000-4000-8000-00000000000a';
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** Reads a stored zip: its names and bytes, each checked against its CRC (as check-export-job's own reader does). */
function readZip(buffer) {
  const end = buffer.lastIndexOf(Buffer.from([0x50, 0x4b, 5, 6]));
  assert.ok(end >= 0, 'the zip has its end record');
  const count = buffer.readUInt16LE(end + 10);
  let at = buffer.readUInt32LE(end + 16);
  const out = new Map();
  for (let i = 0; i < count; i += 1) {
    const crc = buffer.readUInt32LE(at + 16);
    const size = buffer.readUInt32LE(at + 24);
    const nameLength = buffer.readUInt16LE(at + 28);
    const local = buffer.readUInt32LE(at + 42);
    const name = buffer.subarray(at + 46, at + 46 + nameLength).toString('utf8');
    const localName = buffer.readUInt16LE(local + 26);
    const data = buffer.subarray(local + 30 + localName, local + 30 + localName + size);
    assert.equal(zlib.crc32(data) >>> 0, crc >>> 0, `${name}: its bytes match its checksum`);
    out.set(name, data);
    at += 46 + nameLength;
  }
  return out;
}

(async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'open-me-drive-'));
  const reader = mock.createMockExportReader(mock.mockExportTables(ME));
  const browserCopies = { 'reading-pace': { 'mock-book': { minutesLeft: 7 } }, downloads: [{ name: 'a-playlist.zip', at: '2026-12-03T12:00:00Z' }] };
  const desk = job.makeExportDesk({
    dir,
    gather: (member) => contents.gatherMyThings(reader, member),
    storage: { base: mock.MOCK_STORAGE, fetch: mock.mockStorageFetch },
    now: () => Date.UTC(2026, 11, 18, 9, 30),
    log: () => undefined,
    freeBytes: () => 100 * 1024 ** 3,
    noTimer: true,
  });
  const started = desk.start(ME, null, browserCopies);
  assert.ok('id' in started, JSON.stringify(started));
  let view;
  for (let i = 0; i < 200; i += 1) {
    view = desk.view(ME, started.id);
    if (view.state !== 'working') break;
    await pause(50);
  }
  assert.equal(view.state, 'ready', JSON.stringify(view));
  const download = desk.open(ME, started.id);
  const chunks = [];
  const streamReader = download.body.getReader();
  for (;;) {
    const { done, value } = await streamReader.read();
    if (done) break;
    chunks.push(Buffer.from(value));
  }
  const entries = readZip(Buffer.concat(chunks));
  const names = [...entries.keys()];
  console.log(`the zip holds ${names.length} files: ${names.join(', ')}`);
  assert.equal(names[0] === 'OPEN-ME.html' || names.includes('OPEN-ME.html'), true, 'OPEN-ME.html is in the zip');

  const unpacked = path.join(ROOT, 'Temp', 'export', 'unpacked');
  fs.rmSync(unpacked, { recursive: true, force: true });
  for (const [name, bytes] of entries) {
    const target = path.join(unpacked, ...name.split('/'));
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, bytes);
  }

  const chrome = findChrome();
  const browser = await chromium.launch({ executablePath: chrome, headless: true });
  const problems = [];
  try {
    const page = await browser.newPage({ viewport: { width: 1100, height: 900 } });
    page.on('console', (message) => {
      if (message.type() === 'error' || message.type() === 'warning') problems.push(`console ${message.type()}: ${message.text()}`);
    });
    page.on('pageerror', (failure) => problems.push(`page error: ${failure.message}`));
    page.on('requestfailed', (request) => problems.push(`request failed: ${request.url()}`));
    const requested = [];
    page.on('request', (request) => requested.push(request.url()));
    await page.goto(pathToFileURL(path.join(unpacked, 'OPEN-ME.html')).href);

    const headings = await page.$$eval('h2', (all) => all.map((h) => ({ text: h.textContent, box: h.getBoundingClientRect().height, shown: getComputedStyle(h).display !== 'none' && getComputedStyle(h).visibility !== 'hidden' })));
    const expected = contents.EXPORT_PARTS.length + 1 + contents.BROWSER_ONLY.length + 1;
    assert.equal(headings.length, expected, `${headings.length} headings, expected ${expected}`);
    assert.ok(headings.every((h) => h.shown && h.box > 0), 'every heading is visible');

    const addresses = await page.$$eval('[href],[src]', (all) => all.map((node) => node.getAttribute('src') ?? node.getAttribute('href')));
    let local = 0;
    for (const address of addresses) {
      if (address.startsWith('#') || address.startsWith('https://debaser.site/')) continue;
      local += 1;
      assert.ok(fs.existsSync(path.join(unpacked, ...decodeURIComponent(address).split('/'))), `the page names ${address}, which is not in the zip`);
    }
    const external = requested.filter((url) => !url.startsWith('file:'));
    assert.deepEqual(external, [], 'nothing was asked for outside the disk');
    const pictures = await page.$$eval('img', (all) => all.map((img) => img.getAttribute('src')));

    const shots = path.join(ROOT, 'Temp', 'export');
    await page.screenshot({ path: path.join(shots, 'open-me.png'), fullPage: true });
    console.log(`headings: ${headings.length} (all visible); local files named: ${local}; pictures: ${pictures.join(' | ')}`);
  } finally {
    await browser.close();
    fs.rmSync(dir, { recursive: true, force: true });
  }
  console.log(problems.length === 0 ? 'no console errors, no failed requests' : `problems:\n${problems.join('\n')}`);
  process.exitCode = problems.length === 0 ? 0 : 1;
})().catch((failure) => {
  console.error(failure);
  process.exitCode = 1;
});
