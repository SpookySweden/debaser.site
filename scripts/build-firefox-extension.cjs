/*
 * The Firefox copy of BROWSER's extension (0.9.1; Luke, 2026-11-29: "On Mozilla's store too"), made from extension/ and never by hand: the
 * same files, and a manifest written for Firefox. Into a folder outside the repository, and zipped there with manifest.json at the top, as
 * addons.mozilla.org takes it.
 *   node scripts/build-firefox-extension.cjs [--out <folder>]      (default: <temp>/debaser-firefox)
 *
 * What changes from the Edge and Chrome manifest, and why:
 *   - its name for Firefox (`browser_specific_settings.gecko.id`) and the oldest Firefox it runs in;
 *   - the data it says it sends (Luke, 2026-11-29: "Both, up front (Recommended)"): page addresses and titles (browsingActivity: BROWSER's
 *     address box, HISTORY, a REAL PAGE trip) and, only while OWN WEB is switched on, a page's visible words (websiteContent);
 *   - bridge.js on debaser.site's pages, top frame only (Luke, 2026-11-29: "Allow it (Recommended)"): Firefox has no
 *     `externally_connectable`, and without it debaser.site and the extension can't speak at all;
 *   - background scripts in place of a service worker, and a sidebar in place of the side panel (the same page);
 *   - no `key` (the store gives it its name), no `minimum_chrome_version`, no `use_dynamic_url` (Firefox gives every browser its own
 *     address for the extension already).
 * Nothing else: no new permission, the same host leave asked for the same way.
 */
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { crc32, deflateRawSync } = require('node:zlib');

const ROOT = path.join(__dirname, '..');
const GECKO_ID = 'seeing-machine@debaser.site';
// data_collection_permissions is read from Firefox 140 on (the ESR of 2025); older ones would install it without showing what it sends.
const OLDEST = '140.0';

/** The Firefox manifest, from the Edge and Chrome one. */
function firefoxManifest(manifest) {
  const made = { ...manifest };
  for (const gone of ['key', 'minimum_chrome_version', 'externally_connectable', 'side_panel']) delete made[gone];
  // (0.9.3) HEAR's hidden page and a tab's sound: Firefox has neither, and keeps the browser's own share.
  made.permissions = manifest.permissions.filter((each) => each !== 'sidePanel' && each !== 'offscreen');
  made.optional_permissions = manifest.optional_permissions.filter((each) => each !== 'tabCapture');
  made.background = { scripts: [manifest.background.service_worker], type: manifest.background.type };
  made.sidebar_action = { default_title: manifest.action.default_title, default_panel: manifest.side_panel.default_path, default_icon: manifest.action.default_icon, open_at_install: false };
  made.content_scripts = [{ matches: ['https://debaser.site/*'], js: ['bridge.js'], run_at: 'document_start', all_frames: false }];
  made.web_accessible_resources = manifest.web_accessible_resources.map(({ use_dynamic_url: _dropped, ...kept }) => kept);
  made.browser_specific_settings = { gecko: { id: GECKO_ID, strict_min_version: OLDEST, data_collection_permissions: { required: ['browsingActivity', 'websiteContent'] } } };
  return made;
}

/** A plain zip, files at the top, each deflated; the same files make the same bytes (as app/lib/seeing/server/extension-files.ts zips). */
function zipOf(files) {
  const parts = [];
  const names = [];
  let at = 0;
  for (const { name, bytes } of files) {
    const called = Buffer.from(name, 'utf8');
    const packed = deflateRawSync(bytes, { level: 9 });
    const head = Buffer.alloc(26);
    head.writeUInt16LE(20, 0);
    head.writeUInt16LE(0x0800, 2);
    head.writeUInt16LE(8, 4);
    head.writeUInt16LE(0, 6);
    head.writeUInt16LE(0x21, 8);
    head.writeUInt32LE(crc32(bytes), 10);
    head.writeUInt32LE(packed.byteLength, 14);
    head.writeUInt32LE(bytes.byteLength, 18);
    head.writeUInt16LE(called.byteLength, 22);
    parts.push(Buffer.from([0x50, 0x4b, 3, 4]), head, called, packed);
    const entry = Buffer.alloc(14);
    entry.writeUInt32LE(at, 10);
    names.push(Buffer.from([0x50, 0x4b, 1, 2, 20, 0]), head, entry, called);
    at += 4 + head.byteLength + called.byteLength + packed.byteLength;
  }
  const list = Buffer.concat(names);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(files.length, 8);
  end.writeUInt16LE(files.length, 10);
  end.writeUInt32LE(list.byteLength, 12);
  end.writeUInt32LE(at, 16);
  return Buffer.concat([...parts, list, end]);
}

/** Builds it: the folder, the zip, and what it is. */
function buildFirefox(out = path.join(os.tmpdir(), 'debaser-firefox')) {
  const from = path.join(ROOT, 'extension');
  const folder = path.join(out, 'firefox');
  if (path.resolve(out).toLowerCase().startsWith(path.resolve(ROOT).toLowerCase())) throw new Error('the Firefox copy is built outside the repository');
  fs.rmSync(folder, { recursive: true, force: true });
  fs.mkdirSync(folder, { recursive: true });
  const files = [];
  for (const name of fs.readdirSync(from).sort()) {
    const source = path.join(from, name);
    if (!fs.statSync(source).isFile()) continue;
    let bytes = fs.readFileSync(source);
    if (name === 'manifest.json') bytes = Buffer.from(`${JSON.stringify(firefoxManifest(JSON.parse(bytes.toString('utf8'))), null, 2)}\n`, 'utf8');
    // Words with one kind of line end, whatever the machine did with them (as the site serves them).
    else if (!name.endsWith('.png')) bytes = Buffer.from(bytes.toString('utf8').replace(/\r\n/g, '\n'), 'utf8');
    fs.writeFileSync(path.join(folder, name), bytes);
    files.push({ name, bytes });
  }
  const { version } = JSON.parse(fs.readFileSync(path.join(folder, 'manifest.json'), 'utf8'));
  const zip = path.join(out, `debaser-seeing-machine-firefox-${version}.zip`);
  fs.writeFileSync(zip, zipOf(files));
  return { folder, zip, version, id: GECKO_ID };
}

module.exports = { buildFirefox, firefoxManifest, GECKO_ID };

if (require.main === module) {
  const at = process.argv.indexOf('--out');
  const made = buildFirefox(at === -1 ? undefined : path.resolve(process.argv[at + 1]));
  console.log(`Firefox copy ${made.version} (${made.id}):\n  folder ${made.folder}\n  zip    ${made.zip}`);
}
