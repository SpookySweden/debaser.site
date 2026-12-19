/*
 * Leaving a book before its first page is drawn (2026-12-19). A started book asks CONTINUE FROM 42% or START OVER before its
 * page; BACK, a top-bar key or another file pressed instead of an answer closes an engine that has drawn nothing yet, and
 * foliate-js asked that missing page to go: an error in an effect's clean-up, and React took the whole page away ("This page
 * couldn't load"). Driven on a LOCAL mock dev server, with a made-up EPUB and PDF; nothing but this computer is reached:
 *
 *   node Temp/run-mock-drive.cjs scripts/drive-reader-question.cjs [--only back,key,...] [--plants]
 *
 * Every way out is taken as a reader takes it, with no page load, and afterwards: no page error, the site still there, and the
 * place asked for on the screen. A book still opening (its look-up not answered) is left the same way, a PDF too (its engine is
 * another one, fixed-layout.js), and an answered question still opens the book, which still closes.
 * `--plants` runs the same ways again with the fix taken out of the code the browser is given (the files are never touched):
 * each must then lose the page, or this drive would not see the fault.
 */
const { createHash } = require('node:crypto');
const { crc32 } = require('node:zlib');
const { chromium } = require('playwright-core');
const { findChrome } = require('./browser.cjs');

const args = process.argv.slice(2);
const opt = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const BASE = opt('--base', 'http://localhost:3362').replace(/\/$/, '');
const ONLY = opt('--only', '').split(',').filter(Boolean);
/** A dev server builds each page the first time it is asked for. */
const BUILD_MS = 240000;
const SOON_MS = 60000;

let passed = 0;
let failed = 0;
const check = (ok, what, detail = '') => {
  if (ok) passed += 1;
  else failed += 1;
  console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${what}${detail ? ` :: ${detail}` : ''}`);
};

/* --- the books: made up here, nobody's words ------------------------------------------------------------------------ */

/** A stored zip, which is all an EPUB is. */
function zip(files) {
  const parts = [];
  const central = [];
  let at = 0;
  for (const [name, text] of files) {
    const data = Buffer.from(text, 'utf8');
    const label = Buffer.from(name, 'utf8');
    const crc = crc32(data);
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(0x21, 12);
    local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(data.length, 18);
    local.writeUInt32LE(data.length, 22);
    local.writeUInt16LE(label.length, 26);
    const head = Buffer.alloc(46);
    head.writeUInt32LE(0x02014b50, 0);
    head.writeUInt16LE(20, 4);
    head.writeUInt16LE(20, 6);
    head.writeUInt16LE(0x21, 14);
    head.writeUInt32LE(crc, 16);
    head.writeUInt32LE(data.length, 20);
    head.writeUInt32LE(data.length, 24);
    head.writeUInt16LE(label.length, 28);
    head.writeUInt32LE(at, 42);
    parts.push(local, label, data);
    central.push(head, label);
    at += 30 + label.length + data.length;
  }
  const directory = Buffer.concat(central);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(files.length, 8);
  end.writeUInt16LE(files.length, 10);
  end.writeUInt32LE(directory.length, 12);
  end.writeUInt32LE(at, 16);
  return Buffer.concat([...parts, directory, end]);
}

function testEpub(title) {
  const chapters = [1, 2, 3];
  const chapter = (n) =>
    `<?xml version="1.0" encoding="utf-8"?><html xmlns="http://www.w3.org/1999/xhtml"><head><title>c${n}</title></head><body><h1>CHAPTER ${n}</h1>${Array.from({ length: 14 }, (_, p) => `<p>Drive page text number ${n}.${p}, made up for the drive and nobody's book at all, long enough to fill a line or two of the page.</p>`).join('')}</body></html>`;
  return zip([
    ['mimetype', 'application/epub+zip'],
    ['META-INF/container.xml', '<?xml version="1.0"?><container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/></rootfiles></container>'],
    ['OEBPS/content.opf', `<?xml version="1.0"?><package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="id"><metadata xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:identifier id="id">${title}</dc:identifier><dc:title>${title}</dc:title><dc:language>en</dc:language><dc:creator>THE DRIVE</dc:creator><meta property="dcterms:modified">2026-12-19T00:00:00Z</meta></metadata><manifest><item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/>${chapters.map((n) => `<item id="c${n}" href="c${n}.xhtml" media-type="application/xhtml+xml"/>`).join('')}</manifest><spine>${chapters.map((n) => `<itemref idref="c${n}"/>`).join('')}</spine></package>`],
    ['OEBPS/nav.xhtml', `<?xml version="1.0" encoding="utf-8"?><html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops"><head><title>nav</title></head><body><nav epub:type="toc"><ol>${chapters.map((n) => `<li><a href="c${n}.xhtml">Chapter ${n}</a></li>`).join('')}</ol></nav></body></html>`],
    ...chapters.map((n) => [`OEBPS/c${n}.xhtml`, chapter(n)]),
  ]);
}

/** Six pages that say "DEBASER TEST PAGE n". */
function testPdf(pages = 6) {
  const objects = [];
  const add = (body) => objects.push(body) && objects.length;
  const catalog = add('');
  const tree = add('');
  const font = add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>');
  const kids = [];
  for (let n = 1; n <= pages; n += 1) {
    const text = `BT /F1 24 Tf 30 200 Td (DEBASER TEST PAGE ${n}) Tj ET`;
    const content = add(`<< /Length ${text.length} >>\nstream\n${text}\nendstream`);
    kids.push(add(`<< /Type /Page /Parent ${tree} 0 R /MediaBox [0 0 360 480] /Resources << /Font << /F1 ${font} 0 R >> >> /Contents ${content} 0 R >>`));
  }
  objects[catalog - 1] = `<< /Type /Catalog /Pages ${tree} 0 R >>`;
  objects[tree - 1] = `<< /Type /Pages /Kids [${kids.map((kid) => `${kid} 0 R`).join(' ')}] /Count ${pages} >>`;
  let out = '%PDF-1.4\n';
  const offsets = [];
  objects.forEach((body, index) => {
    offsets.push(out.length);
    out += `${index + 1} 0 obj\n${body}\nendobj\n`;
  });
  const xref = out.length;
  out += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${offsets.map((at) => `${String(at).padStart(10, '0')} 00000 n \n`).join('')}`;
  out += `trailer\n<< /Size ${objects.length + 1} /Root ${catalog} 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return Buffer.from(out, 'latin1');
}

const BOOK = 'books:OL50W-pg50';
const NEXT_BOOK = 'books:OL51W-pg51';
const ARCHIVE_BOOK = 'internet_archive:drive-slow-book';
const EPUB = testEpub('THE DRIVE QUESTION TALE');
const OWN_EPUB = { name: 'zzqx-question-drive.epub', mimeType: 'application/epub+zip', buffer: testEpub('THE DRIVE OWN FILE') };
const OWN_PDF = { name: 'zzqx-question-drive.pdf', mimeType: 'application/pdf', buffer: testPdf() };
const ownRef = (file) => `own:${createHash('sha256').update(file.buffer).digest('hex')}`;

/** A visitor with the books started: each asks its question when it opens. */
function seed(refs) {
  window.localStorage.setItem('debaser.lost-account.never.v1', '1');
  window.localStorage.setItem('debaser.tour.v2', 'skipped');
  if (window.localStorage.getItem('rq-seeded') !== null) return;
  window.localStorage.setItem('rq-seeded', '1');
  const place = { cfi: 'epubcfi(/6/4!/4/4)', page: 2, title: 'THE DRIVE QUESTION TALE', progress: 42, finishedAt: null, workRef: null, updatedAt: new Date(Date.now() - 3600000).toISOString() };
  for (const ref of refs) window.localStorage.setItem(`debaser-reader-place:${ref}`, JSON.stringify(place));
}

/* --- the fix taken out again, in the code the browser is given ------------------------------------------------------- */

const PLANTS = [{ name: 'as it was: the page that was never drawn is asked to go', from: /this\.#view\?\.destroy\(\)/, to: 'this.#view.destroy()' }];

/** Counts how often the plant's line was found, so a plant that changed nothing is never taken for one that was not caught. */
async function plant(context, { from, to }) {
  const done = { times: 0 };
  await context.route(/\/_next\/static\/.*\.js/, async (route) => {
    const response = await route.fetch();
    const body = await response.text();
    if (!body.includes('foliate-paginator') || !from.test(body)) return route.fulfill({ response, body });
    done.times += 1;
    return route.fulfill({ response, body: body.replace(from, to) });
  });
  return done;
}

/* --- getting about, as a reader does: no page load once the site is open ---------------------------------------------- */

const question = (page) => page.getByRole('dialog', { name: 'Where to open the book' });
const press = (locator) => locator.first().evaluate((element) => element.click());
const pageShown = (page) => page.locator('footer input[type="range"]:not([disabled])');
const shelf = (page) => page.locator('[data-own-drop]');

/** The READ page, live: its shelf has read this browser's places, so its keys answer. */
async function toShelf(page) {
  await page.goto(`${BASE}/read`, { waitUntil: 'domcontentloaded', timeout: BUILD_MS });
  await page.locator('[data-shelf="reading"]').waitFor({ timeout: BUILD_MS });
  await page.evaluate(() => {
    window.rqSamePage = true;
  });
}
async function askedAbout(page, ref) {
  await toShelf(page);
  await press(page.locator(`[data-book="${ref}"] a`));
  await question(page).waitFor({ timeout: BUILD_MS });
}
async function askedAboutOwn(page, file) {
  await toShelf(page);
  const read = page.locator('[data-own-card] [data-own-read]:not([disabled])');
  await page.locator('[data-own-input]').first().setInputFiles(file);
  await read.waitFor({ timeout: SOON_MS });
  await press(read);
  await question(page).waitFor({ timeout: BUILD_MS });
}
const goBack = (page) => press(page.locator('header button', { hasText: 'BACK' }));

const WAYS = {
  back: {
    what: 'a started book asks its question; [ ◀ BACK ]',
    lost: true,
    go: async (page) => {
      await askedAbout(page, BOOK);
      await goBack(page);
    },
    lands: shelf,
  },
  key: {
    what: 'a started book asks its question; a top-bar key',
    lost: true,
    go: async (page) => {
      await askedAbout(page, BOOK);
      await press(page.locator('nav[aria-label="Modules"] a[href^="/forum"]'));
    },
    at: (path) => path === '/forum',
    lands: (page) => page.locator('nav[aria-label="Modules"]'),
    closed: true,
  },
  book: {
    what: 'a started book asks its question; another book opens over it',
    lost: true,
    go: async (page) => {
      await askedAbout(page, BOOK);
      // What a card's OPEN does (UP NEXT): the site's own router, to the other book's address.
      await page.evaluate((to) => window.next.router.push(to), `/read/${NEXT_BOOK}`);
    },
    // The first book's question is on the screen already: only the second book's address makes it the second's.
    at: (path) => decodeURIComponent(path) === `/read/${NEXT_BOOK}`,
    lands: question,
  },
  file: {
    what: 'your own EPUB asks its question; [ ANOTHER FILE ]',
    lost: true,
    go: async (page) => {
      await askedAboutOwn(page, OWN_EPUB);
      await page.locator('header input[type="file"]').first().setInputFiles(OWN_PDF);
    },
    lands: (page) => page.locator('[data-own-card]'),
  },
  opening: {
    what: 'an Archive book still opening, its look-up not answered yet; [ ◀ BACK ]',
    lost: true,
    go: async (page, held) => {
      await toShelf(page);
      await page.evaluate((to) => window.next.router.push(to), `/read/${ARCHIVE_BOOK}`);
      await held.asked;
      // The look-up is asked before the engine is there too: only an engine on the page with nothing drawn is the case here.
      await page.waitForFunction(() => document.querySelector('foliate-view')?.renderer?.getContents().length === 0, null, { timeout: BUILD_MS });
      await goBack(page);
    },
    lands: shelf,
  },
  pdf: {
    what: 'your own PDF asks its question; [ ANOTHER FILE ] (fixed-layout.js, which asks no page to go)',
    lost: false,
    // A PDF never fetches the paginator, so there is no line of it to plant anything in: that it stays away is what is held.
    paginator: false,
    go: async (page) => {
      await askedAboutOwn(page, OWN_PDF);
      await page.locator('header input[type="file"]').first().setInputFiles(OWN_EPUB);
    },
    lands: (page) => page.locator('[data-own-card]'),
  },
  answered: {
    what: 'the question answered: the book opens, and [ ◀ BACK ] closes it as before',
    lost: false,
    go: async (page) => {
      await askedAbout(page, BOOK);
      await press(question(page).getByRole('button', { name: /CONTINUE FROM 42%/ }));
      await pageShown(page).waitFor({ timeout: SOON_MS });
      await goBack(page);
    },
    lands: shelf,
  },
};

/** One way out, in a browser of its own: what became of the page. */
async function take(browser, way, planted = null) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const done = planted === null ? null : await plant(context, planted);
  let told = null;
  const held = { asked: new Promise((resolve) => (told = resolve)) };
  await context.route(
    (url) => !['localhost', '127.0.0.1'].includes(url.hostname),
    (route) => {
      // The Archive's answer about which book this is: asked, and never given while the page is here.
      if (route.request().url().includes('/metadata/openlibrary_work')) return void told();
      return route.abort();
    },
  );
  await context.route(/\/api\/web\//, (route) => route.fulfill({ status: 404, contentType: 'application/json', body: '{}' }));
  await context.route(/\/api\/web\/book\/epub/, (route) => route.fulfill({ status: 200, contentType: 'application/epub+zip', body: EPUB }));
  await context.addInitScript(seed, [BOOK, NEXT_BOOK, ownRef(OWN_EPUB), ownRef(OWN_PDF)]);
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(String(error.message).split('\n')[0]));
  const gone = page.getByText(/This page couldn.t load/);
  try {
    await way.go(page, held);
    const landed = way.lands(page).first();
    const at = way.at ?? ((path) => path === '/read');
    // Where it should land, or the page gone, whichever comes: never a fixed wait.
    await Promise.race([page.waitForURL((url) => at(url.pathname), { timeout: BUILD_MS }).then(() => landed.waitFor({ timeout: BUILD_MS })), gone.first().waitFor({ timeout: BUILD_MS })]);
    // A clean-up that throws takes the page away in the frames after the new one is drawn.
    await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(done, 0)))));
    const lost = (await gone.count()) > 0;
    return {
      lost,
      errors,
      found: done?.times ?? null,
      site: await page.locator('nav[aria-label="Modules"]').count(),
      there: !lost && at(new URL(page.url()).pathname) && (await landed.count()) > 0 && (way.closed !== true || (await page.locator('[aria-label="The book"]').count()) === 0),
      same: await page.evaluate(() => window.rqSamePage === true),
      says: lost ? (await page.locator('body').innerText()).replace(/\s+/g, ' ').trim().slice(0, 90) : new URL(page.url()).pathname,
    };
  } finally {
    await context.close();
  }
}

(async () => {
  const browser = await chromium.launch({ executablePath: findChrome(), headless: true });
  try {
    const ways = Object.entries(WAYS).filter(([name]) => ONLY.length === 0 || ONLY.includes(name));
    console.log('LEAVING BEFORE THE FIRST PAGE');
    for (const [name, way] of ways) {
      const got = await take(browser, way).catch((error) => ({ failed: String(error.message).split('\n')[0] }));
      const ok = got.failed === undefined && !got.lost && got.errors.length === 0 && got.site > 0 && got.there && got.same;
      check(ok, `${name}: ${way.what}`, got.failed ?? (ok ? got.says : `${got.lost ? 'THE WHOLE PAGE IS GONE, it says' : 'it shows'} "${got.says}"; ${got.errors.join(' | ') || 'no page error'}`));
    }
    if (args.includes('--plants')) {
      for (const planted of PLANTS) {
        console.log(`PLANT, ${planted.name}`);
        for (const [name, way] of ways) {
          const got = await take(browser, way, planted).catch((error) => ({ failed: String(error.message).split('\n')[0] }));
          const wanted = way.paginator !== false;
          const right = got.failed === undefined && got.found > 0 === wanted && got.lost === way.lost;
          const said = got.failed ?? (got.found === 0 ? `the line it changes ${wanted ? 'was not found' : 'is never fetched, and the page stays'}` : got.lost ? `the whole page is gone: ${got.errors[0] ?? got.says}` : 'the page stays');
          check(right, `${name}: ${way.lost ? 'caught, the page is lost' : 'the page stays, as it always did'}`, said);
        }
      }
    }
  } finally {
    await browser.close();
  }
  console.log(`\n${failed === 0 ? 'PASS' : 'FAIL'}: ${passed} held, ${failed} failed`);
  process.exit(failed === 0 ? 0 : 1);
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
