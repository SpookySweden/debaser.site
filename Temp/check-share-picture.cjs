/**
 * The share picture's slot and tags (R1206-10): the picture a shared debaser.site link shows is a slot that stays empty until Luke
 * draws it; until then the tags carry no image and the card is `summary`; with the file on disk the card is large and names it.
 *
 * Held here (TypeScript transpiled in memory; run: node Temp/check-share-picture.cjs):
 *   1. no picture: no og image, no twitter image, twitter card `summary`, metadataBase https://debaser.site;
 *   2. the picture on (an EMPTY scratch file in a temp folder, not a picture): the image resolves against metadataBase to
 *      https://debaser.site/assets/share/share-card.png, 1200 x 630 with alt text, card `summary_large_image`;
 *   3. `sharePictureOn` is false for a folder without `assets/share/share-card.png`, true with it, and false when the file is only
 *      in `public/` (the art route reads `assets/`);
 *   4. the slot `share-picture` is in ART_SLOTS at 1200 x 630 and its path is the very string share-meta names;
 *   5. with or without the picture, openGraph holds no title, description or url and twitter no title or description (a page's own
 *      title and words must reach its preview).
 * Plants (node Temp/check-share-picture.cjs --plants): each must fail.
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { createRequire } = require('node:module');
const { spawnSync } = require('node:child_process');

// A worktree has no node_modules of its own: fall back to the main checkout's.
function loadTypescript() {
  for (const base of [__dirname, 'C:/DRIVES/G/debaser.site/Temp']) {
    try { return createRequire(path.join(base, 'x.cjs'))('typescript'); } catch { /* next */ }
  }
  throw new Error('typescript not found');
}
const ts = loadTypescript();

const REAL_DIR = path.join(__dirname, '..', 'app', 'lib', 'ui');
const SRC = {
  meta: process.env.SHARE_META_SRC || path.join(REAL_DIR, 'share-meta.ts'),
  on: process.env.SHARE_ON_SRC || path.join(REAL_DIR, 'share-picture-on.ts'),
  slots: process.env.SLOTS_SRC || path.join(REAL_DIR, 'art', 'slots.ts'),
};

function load(file, overrides) {
  const mod = { exports: {} };
  const js = ts.transpileModule(fs.readFileSync(file, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, esModuleInterop: true },
  }).outputText;
  const req = (id) => {
    if (!id.startsWith('.')) return require(id);
    const target = path.join(REAL_DIR, id.endsWith('.ts') ? id : `${id}.ts`);
    const base = path.basename(target);
    return load(overrides[base] || target, overrides);
  };
  new Function('module', 'exports', 'require', js)(mod, mod.exports, req);
  return mod.exports;
}

// The planted share-meta is the one share-picture-on imports too.
const M = load(SRC.meta, {});
const ON = load(SRC.on, { 'share-meta.ts': SRC.meta });
const S = load(SRC.slots, {});

const PLANTS = [
  ['og-image-without-picture', 'meta', '...(hasPicture\n', '...(true\n'],
  ['width-height-swapped', 'meta', 'width, height, alt', 'width: height, height: width, alt'],
  ['metadata-base-dropped', 'meta', "    metadataBase: new URL('https://debaser.site'),\n", ''],
  ['slot-path-differs', 'slots', "path: 'assets/share/share-card.png'", "path: 'assets/share/share.png'"],
  ['twitter-card-stays-summary', 'meta', "hasPicture ? 'summary_large_image' : 'summary'", "'summary'"],
  ['exists-always-true', 'on', 'existsSync(path.join(root, SHARE_PICTURE))', 'true'],
  ['reads-public-not-assets', 'on', 'path.join(root, SHARE_PICTURE)', "path.join(root, 'public', SHARE_PICTURE)"],
  ['alt-dropped', 'meta', ", alt: 'DEBASER.SITE'", ''],
  ['og-title-set', 'meta', "      siteName: 'DEBASER.SITE',\n", "      siteName: 'DEBASER.SITE',\n      title: 'DEBASER.SITE',\n"],
  ['og-description-set', 'meta', "      siteName: 'DEBASER.SITE',\n", "      siteName: 'DEBASER.SITE',\n      description: 'the site line',\n"],
  ['og-url-home', 'meta', "      siteName: 'DEBASER.SITE',\n", "      siteName: 'DEBASER.SITE',\n      url: '/',\n"],
  ['twitter-title-set', 'meta', "      card: hasPicture", "      title: 'DEBASER.SITE',\n      card: hasPicture"],
];

if (process.argv.includes('--plants')) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'share-plants-'));
  const envKey = { meta: 'SHARE_META_SRC', on: 'SHARE_ON_SRC', slots: 'SLOTS_SRC' };
  const green = spawnSync(process.execPath, [__filename], { encoding: 'utf8' });
  console.log(green.status === 0 ? 'unplanted run: green' : `UNPLANTED RUN NOT GREEN: ${green.stderr.slice(0, 400)}`);
  let bad = green.status === 0 ? 0 : 1;
  for (const [name, which, from, to] of PLANTS) {
    const code = fs.readFileSync(SRC[which], 'utf8');
    if (!code.includes(from)) { console.log(`NO PLANT TEXT: ${name}`); bad += 1; continue; }
    const file = path.join(tmp, `${name}-${which}.ts`);
    fs.writeFileSync(file, code.replace(from, to));
    const run = spawnSync(process.execPath, [__filename], { env: { ...process.env, [envKey[which]]: file }, encoding: 'utf8' });
    const caught = run.status !== 0 && /AssertionError/.test(run.stderr);
    console.log(`${caught ? 'caught' : 'MISSED'}: ${name}${caught ? ` (${(run.stderr.match(/AssertionError[^\n]*/) || [''])[0].slice(0, 160)})` : ''}`);
    if (!caught) bad += 1;
  }
  fs.rmSync(tmp, { recursive: true, force: true });
  console.log(bad === 0 ? `all ${PLANTS.length} plants caught` : `${bad} problem(s)`);
  process.exit(bad === 0 ? 0 : 1);
}

// ---- 3. the existence read, on scratch folders (an empty file stands in for the picture: nothing is drawn or kept)
const scratch = fs.mkdtempSync(path.join(os.tmpdir(), 'share-root-'));
try {
  const without = path.join(scratch, 'without');
  const withIt = path.join(scratch, 'with');
  const publicOnly = path.join(scratch, 'public-only');
  fs.mkdirSync(without, { recursive: true });
  fs.mkdirSync(path.join(withIt, 'assets', 'share'), { recursive: true });
  fs.writeFileSync(path.join(withIt, 'assets', 'share', 'share-card.png'), '');
  fs.mkdirSync(path.join(publicOnly, 'public', 'assets', 'share'), { recursive: true });
  fs.writeFileSync(path.join(publicOnly, 'public', 'assets', 'share', 'share-card.png'), '');
  assert.equal(ON.sharePictureOn(without), false, 'no file: not on');
  assert.equal(ON.sharePictureOn(withIt), true, 'file in assets/: on');
  assert.equal(ON.sharePictureOn(publicOnly), false, 'a file in public/ is not what the art route serves');
} finally {
  fs.rmSync(scratch, { recursive: true, force: true });
}

// ---- 1, 2, 5. the tags
assert.equal(M.SHARE_PICTURE, 'assets/share/share-card.png');
for (const has of [false, true]) {
  const meta = M.shareMetadata(has);
  assert.equal(String(meta.metadataBase), 'https://debaser.site/', 'metadataBase is set');
  assert.equal(meta.openGraph.type, 'website');
  assert.equal(meta.openGraph.siteName, 'DEBASER.SITE');
  for (const key of ['title', 'description', 'url']) assert.ok(!(key in meta.openGraph), `openGraph has no ${key} (has=${has})`);
  for (const key of ['title', 'description', 'images']) assert.ok(!(key in meta.twitter), `twitter has no ${key} (has=${has})`);
}
{
  const meta = M.shareMetadata(false);
  assert.ok(!('images' in meta.openGraph) && !meta.openGraph.images, 'no picture: no og image');
  assert.equal(meta.twitter.card, 'summary');
}
{
  const meta = M.shareMetadata(true);
  const images = meta.openGraph.images;
  assert.equal(images.length, 1);
  const [img] = images;
  assert.equal(new URL(img.url, meta.metadataBase).href, 'https://debaser.site/assets/share/share-card.png');
  assert.equal(img.width, 1200);
  assert.equal(img.height, 630);
  assert.ok(typeof img.alt === 'string' && img.alt.length > 0, 'the picture has alt text');
  assert.equal(meta.twitter.card, 'summary_large_image');
}

// ---- 4. the slot
{
  const slot = S.ART_SLOTS.find((s) => s.id === 'share-picture');
  assert.ok(slot, 'slot share-picture is in ART_SLOTS');
  assert.equal(slot.path, M.SHARE_PICTURE, "the slot's path is share-meta's");
  assert.deepEqual(S.naturalSize(slot), [1200, 630]);
}

console.log('check-share-picture: ok');
