/**
 * One drawing in two browsers, and a link whose version is let go (ANIMATE's server saving, S2). Two real browsers on mock accounts: each has its
 * own mock server copy, so `carry` copies the server's shelf from one to the other, which is what one real server would show both. The
 * page's clock is moved on a minute between strokes instead of waiting for it.
 *
 *     node Temp/run-mock-drive.cjs scripts/drive-animate-two.cjs --case two|link|pictures
 */
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { chromium } = require('playwright-core');
const { findChrome } = require('./browser.cjs');

const arg = (name, fallback) => (process.argv.includes(`--${name}`) ? process.argv[process.argv.indexOf(`--${name}`) + 1] : fallback);
const BASE = arg('base');
const CASE = arg('case', 'two');
const OUT = 'Temp/shots/animate-two';
let failures = 0;
const check = (name, ok, detail = '') => {
  if (!ok) failures += 1;
  console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${name}${detail === '' ? '' : ` (${detail})`}`);
};
let skipped = 0;

async function browser(name) {
  const context = await chromium.launchPersistentContext(fs.mkdtempSync(path.join(os.tmpdir(), `animsv-${name}-`)), {
    executablePath: findChrome(),
    viewport: { width: 1440, height: 900 },
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
  });
  await context.addInitScript(() => {
    const Real = Date;
    let off = Number(localStorage.getItem('diag.skip') ?? 0);
    window.Date = class extends Real {
      constructor(...a) {
        if (a.length === 0) super(Real.now() + off);
        else super(...a);
      }
      static now() {
        return Real.now() + off;
      }
    };
    window.diagSkip = (ms) => {
      off = ms;
      localStorage.setItem('diag.skip', String(ms));
    };
  });
  const page = context.pages()[0] ?? (await context.newPage());
  page.on('pageerror', (error) => check(`${name}: no error in the page`, false, error.message.slice(0, 300)));
  await page.goto(`${BASE}/animate`, { waitUntil: 'domcontentloaded', timeout: 240000 });
  await ready(page);
  return { context, page, name };
}

const ready = (page) => page.waitForFunction(() => window.__animate !== undefined && window.__animate.stage !== null, null, { timeout: 180000 });
const setClock = (page) => page.evaluate((ms) => window.diagSkip(ms), skipped);
const status = (page) => page.evaluate(() => document.querySelector('[data-animate-server-status]')?.textContent?.trim() ?? '(no server words)');
const marks = (page) => page.evaluate(() => Object.values(window.__animate.project.drawings).reduce((n, d) => n + d.planes.line.length + d.planes.colour.length, 0));
const shot = (page, name) => page.screenshot({ path: path.join(OUT, `${name}.png`) });

async function reload(page) {
  await page.reload({ waitUntil: 'domcontentloaded', timeout: 120000 });
  await ready(page);
  await page.waitForTimeout(2500);
}

async function signIn(page) {
  await page.evaluate(() => {
    const user = { id: 'drive-me', email: 'drive-me@debaser.site', displayName: 'DRIVER', createdAt: new Date(Date.now() - 60000).toISOString(), salt: '', secretHash: '', hidden: true };
    localStorage.setItem('debaser.auth.mock.v1', JSON.stringify({ users: [user], sessionUserId: user.id, bannedIds: [] }));
    localStorage.setItem('debaser.profile.mock.v1', JSON.stringify({ version: 1, profiles: { [user.id]: { userId: user.id, displayName: user.displayName, bio: '', tags: [], comments: [], updatedAt: user.createdAt, privacySeen: true } } }));
  });
  await reload(page);
}

async function stroke(page, y, x0 = 40, x1 = 260) {
  await page.evaluate(
    async ([a, b, at]) => {
      const root = document.querySelector('[data-animate-stage]');
      const box = root.getBoundingClientRect();
      const m = window.__animate.viewMatrix(false);
      const fire = (type, x) => {
        const p = m.transformPoint(new DOMPoint(x, at));
        root.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: 7, pointerType: 'pen', isPrimary: true, button: type === 'pointermove' ? -1 : 0, buttons: type === 'pointerup' ? 0 : 1, pressure: 0.6, clientX: box.left + p.x, clientY: box.top + p.y }));
      };
      const real = root.setPointerCapture;
      root.setPointerCapture = () => undefined;
      fire('pointerdown', a);
      for (let i = 1; i <= 15; i += 1) {
        await new Promise((r) => setTimeout(r, 8));
        fire('pointermove', a + ((b - a) * i) / 15);
      }
      fire('pointerup', b);
      root.setPointerCapture = real;
    },
    [x0, x1, y],
  );
}

/** Everything on the mock server's shelf; blobs as text so they can be carried. */
const shelf = (page) =>
  page.evaluate(async () => {
    const db = await new Promise((ok) => {
      const open = indexedDB.open('debaser-animate-server-mock', 1);
      open.onupgradeneeded = () => open.result.createObjectStore('kv');
      open.onsuccess = () => ok(open.result);
    });
    const ask = (r) => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
    const store = db.transaction('kv').objectStore('kv');
    const [keys, values] = await Promise.all([ask(store.getAllKeys()), ask(store.getAll())]);
    db.close();
    const text = async (blob) => {
      const bytes = new Uint8Array(await blob.arrayBuffer());
      let s = '';
      for (const b of bytes) s += String.fromCharCode(b);
      return btoa(s);
    };
    return Promise.all(keys.map(async (key, i) => (values[i]?.blob instanceof Blob ? [key, { ...values[i], blob: null, b64: await text(values[i].blob), blobType: values[i].blob.type }] : [key, values[i]])));
  });

async function carry(from, to) {
  const rows = await shelf(from);
  await to.evaluate(async (all) => {
    const db = await new Promise((ok) => {
      const open = indexedDB.open('debaser-animate-server-mock', 1);
      open.onupgradeneeded = () => open.result.createObjectStore('kv');
      open.onsuccess = () => ok(open.result);
    });
    const tx = db.transaction('kv', 'readwrite');
    const store = tx.objectStore('kv');
    store.clear();
    for (const [key, value] of all) {
      if (value?.b64 === undefined) store.put(value, key);
      else {
        const { b64, blobType, ...rest } = value;
        store.put({ ...rest, blob: new Blob([Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))], { type: blobType }) }, key);
      }
    }
    await new Promise((ok, no) => { tx.oncomplete = ok; tx.onerror = () => no(tx.error); });
    db.close();
  }, rows);
}

const server = async (page) => {
  const rows = await shelf(page);
  return {
    projects: rows.filter(([k]) => k.startsWith('p/')).map(([, v]) => v),
    versions: rows.filter(([k]) => k.startsWith('v/')).map(([, v]) => v).sort((a, b) => a.createdAt.localeCompare(b.createdAt)),
  };
};

/** Waits until this browser has made a new version by itself. */
async function newVersion(page, before) {
  for (let i = 0; i < 60; i += 1) {
    const now = await server(page);
    const fresh = now.versions.filter((v) => !before.has(v.id));
    if (fresh.length > 0 && now.projects.some((p) => p.headVersion === fresh[fresh.length - 1].id)) return fresh[fresh.length - 1];
    await page.waitForTimeout(500);
  }
  return null;
}

async function drawAndKeep(page, y) {
  skipped += 61_000;
  await setClock(page);
  const before = new Set((await server(page)).versions.map((v) => v.id));
  await stroke(page, y);
  return newVersion(page, before);
}

async function panel(page) {
  await page.keyboard.press('?');
  // Both halves are said, each by its own name: "SAVED HERE" had been read as kept on the server.
  const menu = await page.getByRole('dialog', { name: 'MENU' }).innerText();
  if (!/SAVED IN THIS BROWSER|SAVING SOON/.test(menu) || !/ON THE SERVER( [0-9]| YET|\.\.\.|,)/.test(menu) || /SAVED HERE/.test(menu)) check('the menu says what is in this browser and what is on the server', false, menu.slice(0, 200).replace(/\s+/g, ' '));
  await page.locator('[data-animate-menu-item="file.server"]').click();
  const box = page.getByRole('dialog', { name: 'ON THE SERVER' });
  await box.waitFor();
  await page.waitForTimeout(800);
  return box;
}

/** Everything this browser keeps for the open drawing's pictures. */
const pictures = (page) =>
  page.evaluate(async () => {
    const root = await navigator.storage.getDirectory();
    const dir = await (await root.getDirectoryHandle('animate')).getDirectoryHandle(window.__animate.project.id);
    const names = [];
    for await (const name of dir.keys()) if (name.endsWith('.png')) names.push(name);
    const wanted = Object.values(window.__animate.project.drawings).filter((d) => d.planes.line.length > 0).map((d) => `${d.id}.line.png`);
    return { names: names.sort(), wanted: wanted.sort() };
  });
const key = (page, word) => page.locator('[data-animate-newer]').first().getByRole('button', { name: `[ ${word} ]` });
const says = async (page, start, ms = 20000) => {
  for (const end = Date.now() + ms; Date.now() < end; await page.waitForTimeout(250)) if ((await status(page)).startsWith(start)) return true;
  return false;
};

/** Is there ink on the sheet at this height? */
const inked = (page, y) => page.evaluate((at) => window.__animate.pickColour(150, at) !== '#ffffff', y);
/** Are all these strokes on the sheet, once its picture has come from storage? Says what was there at once, and in the end. */
async function sheet(page, heights) {
  const t0 = Date.now();
  const look = async () => {
    const seen = [];
    for (const y of heights) if (await inked(page, y)) seen.push(y);
    return seen;
  };
  let seen = await look();
  const first = seen.join(' ') || 'nothing';
  while (seen.length < heights.length && Date.now() - t0 < 10_000) {
    await page.waitForTimeout(100);
    seen = await look();
  }
  return { ok: seen.length === heights.length, first, words: `strokes at ${seen.join(' ') || 'nothing'} after ${Date.now() - t0} ms` };
}

const cases = {
  async two() {
    const a = await browser('server-pc');
    await signIn(a.page);
    await a.page.evaluate(() => window.__animate.newProject('SHARED WORK', 320, 240, 12));
    await a.page.waitForTimeout(400);
    check('browser A keeps its first stroke', (await drawAndKeep(a.page, 40)) !== null);
    await reload(a.page);
    check('its own last save is its own: nothing about newer work', (await says(a.page, 'KEPT ON THE SERVER')) && (await a.page.locator('[data-animate-newer]').count()) === 0, await status(a.page));

    const b = await browser('laptop');
    await signIn(b.page);
    await carry(a.page, b.page);
    await setClock(b.page);
    const box = await panel(b.page);
    await box.locator('[data-animate-server-projects] li').filter({ hasText: 'SHARED WORK' }).getByRole('button', { name: '[ OPEN ]' }).click();
    await b.page.waitForFunction(() => window.__animate.project.name === 'SHARED WORK', null, { timeout: 30000 });
    await b.page.evaluate(() => window.__animate.autosave());
    check('browser B opens it from the server as the same drawing', (await marks(b.page)) === 1 && (await says(b.page, 'KEPT ON THE SERVER')), await status(b.page));
    await b.page.keyboard.press('Escape');

    for (const y of [70, 100, 130]) await stroke(a.page, y);
    const good = await drawAndKeep(a.page, 160);
    check('browser A draws on to 5 strokes and keeps them', (await marks(a.page)) === 5 && good !== null);
    await carry(a.page, b.page);
    await setClock(b.page);
    await reload(b.page);
    check('browser B, opened later with its old copy, says there is newer work', (await marks(b.page)) === 1 && (await says(b.page, 'NEWER ON THE SERVER,', 8000)), await status(b.page));
    check('with two keys: OPEN IT and STAY HERE', (await key(b.page, 'OPEN IT').count()) === 1 && (await key(b.page, 'STAY HERE').count()) === 1);
    await shot(b.page, 'newer');

    // It draws anyway: its own browser keeps the stroke, the server is left alone.
    skipped += 61_000;
    await setClock(b.page);
    const before = (await server(b.page)).versions.length;
    await stroke(b.page, 200);
    await b.page.waitForTimeout(8000);
    let now = await server(b.page);
    check('drawing on it sends nothing: the good version stays the newest', now.versions.length === before && now.projects[0].headVersion === good?.id, `${now.versions.length} versions, was ${before}`);
    if ((await key(b.page, 'OPEN IT').count()) === 0) return;

    await key(b.page, 'OPEN IT').click();
    await b.page.waitForFunction(() => document.querySelector('[data-animate-server-status]')?.getAttribute('data-animate-server-status') === 'kept', null, { timeout: 30000 }).catch(() => undefined);
    check('OPEN IT shows all 5 strokes', (await marks(b.page)) === 5, `${await marks(b.page)} strokes, "${await status(b.page)}"`);
    const onSheet = await sheet(b.page, [40, 70, 100, 130, 160]);
    check('and they are really on the sheet, B\'s own one not', onSheet.ok && !(await inked(b.page, 200)), `${onSheet.words}; at once: ${onSheet.first}`);
    now = await server(b.page);
    check("B's own work is kept beside it as an older version", now.versions.filter((v) => v.kept).length === 1 && now.versions.length === before + 1 && now.projects[0].headVersion === good?.id);
    const kept = await pictures(b.page);
    check('no pictures of the old copy are left in the browser', JSON.stringify(kept.names) === JSON.stringify(kept.wanted), `${kept.names.join(', ')}; needs ${kept.wanted.join(', ')}`);
    await shot(b.page, 'opened');
    const next = await drawAndKeep(b.page, 220);
    check('and B goes on from there: its next save is the newest', next !== null && (await marks(b.page)) === 6 && (await server(b.page)).projects[0].headVersion === next.id);
    check('its sheet has them all', (await sheet(b.page, [40, 70, 100, 130, 160, 220])).ok);
    await reload(b.page);
    const again = await sheet(b.page, [40, 70, 100, 130, 160, 220]);
    check('and after a reload, from storage', again.ok, again.words);
    check('opened again, it is all there and its own', (await marks(b.page)) === 6 && (await says(b.page, 'KEPT ON THE SERVER')), `${await marks(b.page)}, ${await status(b.page)}`);

    // Back at browser A, with one stroke more than it had kept: STAY HERE.
    await carry(b.page, a.page);
    await setClock(a.page);
    await reload(a.page);
    check('browser A is told too', await says(a.page, 'NEWER ON THE SERVER,', 8000), await status(a.page));
    await stroke(a.page, 20);
    await key(a.page, 'STAY HERE').click();
    check('STAY HERE carries on with what is here', await says(a.page, 'KEPT ON THE SERVER'), await status(a.page));
    now = await server(a.page);
    const mine = now.versions.find((v) => v.id === now.projects[0].headVersion);
    check("A's work is the newest, and B's version is KEPT", (await marks(a.page)) === 6 && mine !== undefined && mine.id !== next.id && now.versions.find((v) => v.id === next.id)?.kept === true);
  },

  /** The pictures the server holds, version after version, opened in a browser that has none of its own (S3: never a stale one). */
  async pictures() {
    const a = await browser('draws');
    await signIn(a.page);
    await a.page.evaluate(() => window.__animate.newProject('ROUND TRIP', 320, 240, 12));
    await a.page.waitForTimeout(400);
    const heights = [];
    for (const y of [40, 60, 80, 100, 120, 140]) {
      const made = await drawAndKeep(a.page, y);
      heights.push(y);
      if (made === null) check(`the save after the stroke at ${y}`, false);
    }
    const b = await browser('opens');
    await signIn(b.page);
    await carry(a.page, b.page);
    await setClock(b.page);
    const box = await panel(b.page);
    await box.locator('[data-animate-server-projects] li').filter({ hasText: 'ROUND TRIP' }).getByRole('button', { name: '[ OPEN ]' }).click();
    await b.page.waitForFunction(() => window.__animate.project.name === 'ROUND TRIP', null, { timeout: 30000 });
    const got = await sheet(b.page, heights);
    check('six saves in one visit, one stroke each: the server\'s picture has all six', got.ok && !(await inked(b.page, 200)), got.words);
  },

  async link() {
    const { page, context } = await browser('one');
    await signIn(page);
    await page.evaluate(() => window.__animate.newProject('SHARED WALK', 320, 240, 12));
    await page.waitForTimeout(400);
    await drawAndKeep(page, 60);
    const box = await panel(page);
    await box.locator('[data-animate-share-make]').click();
    await box.locator('[data-animate-share-url]').waitFor({ timeout: 60000 });
    const url = await box.locator('[data-animate-share-url]').inputValue();
    const open = async () => {
      const visitor = await context.newPage();
      await visitor.goto(url, { waitUntil: 'domcontentloaded', timeout: 120000 });
      await visitor.waitForFunction(() => !['loading', null].includes(document.querySelector('[data-animate-share]')?.getAttribute('data-animate-share') ?? null), null, { timeout: 60000 });
      const words = await visitor.evaluate(() => document.querySelector('[data-animate-share]').getAttribute('data-animate-share'));
      await visitor.close();
      await page.bringToFront();
      return words;
    };
    const works = await open();
    await box.getByRole('button', { name: '[ UNKEEP ]' }).first().click();
    await page.waitForTimeout(800);
    const refused = box.locator('[data-animate-server-refused]');
    check('UNKEEP on the version a link shows is refused, and says why', (await server(page)).versions.filter((v) => v.kept).length === 1 && (await refused.count()) === 1, (await refused.count()) === 1 ? await refused.textContent() : 'nothing said');
    await shot(page, 'refused');
    await page.keyboard.press('Escape');
    for (let i = 1; i <= 11; i += 1) await drawAndKeep(page, 60 + i * 12);
    const later = await open();
    check('11 saves later the link still opens', later === works, `${works}, then ${later}`);
  },
};

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  await cases[CASE]();
  console.log(failures === 0 ? 'ALL PASSED' : `${failures} FAILED`);
  process.exit(failures === 0 ? 0 : 1);
})().catch((error) => {
  console.error(error);
  process.exit(2);
});
