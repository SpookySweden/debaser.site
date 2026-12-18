/*
 * THE PLACEHOLDER FRAME (MEDIA redesign piece 1b), on a local dev server with mock data (Temp/run-mock-drive.cjs):
 *   node Temp/run-mock-drive.cjs scripts/drive-media-frame.cjs [--shots] [--themes fresh,dark,default]
 * Every outside picture is answered by this script, so each state is forced, in GRID and in LIST:
 *   1. pictures arrive: no frame is left under them, and the results with no picture are read;
 *   2. pictures are held back: every box says LOADING, its dots still for a reader who asked for less motion and stepped for one
 *      who didn't; let go, the picture covers the frame;
 *   3. pictures are refused: every box says FAILED TO LOAD in red in a dashed box, at 4.5:1 or better, with words for a screen reader;
 *   4. a 60-pixel picture stands at its own size on the pattern;
 *   5. a result with no picture says its kind and NO PICTURE;
 *   and whatever happens to its picture, each card stays as tall as it was while it waited, with its keys on the same line;
 *   6. the page as the server sends it keeps room for twelve cards under READING MEDIA...
 * `--shots` keeps pictures in Temp/l2/shots/, with a sheet of every kind, state and size (23a).
 */
const { mkdirSync } = require('node:fs');
const { join } = require('node:path');
const { close, goto, open } = require('./browser.cjs');

const args = process.argv.slice(2);
const opt = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const BASE = opt('--base', 'http://localhost:3362');
const THEMES = opt('--themes', 'fresh,dark,default').split(',');
const SHOTS = args.includes('--shots') ? join('Temp', 'l2', 'shots') : null;
if (SHOTS) mkdirSync(SHOTS, { recursive: true });

let failed = 0;
const check = (ok, what) => {
  if (!ok) failed += 1;
  console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${what}`);
};
/** The symbols' own paths (app/lib/ui/art/media-marks.ts), compiled for the sheet of every kind. */
const markPaths = () => {
  const out = join(__dirname, '..', 'Temp', 'out-media-marks-drive');
  require('node:child_process').spawnSync(process.execPath, [join(__dirname, '..', 'node_modules/typescript/bin/tsc'), join(__dirname, '..', 'app/lib/ui/art/media-marks.ts'), '--outDir', out, '--module', 'commonjs', '--target', 'es2022', '--skipLibCheck']);
  const { MEDIA_MARKS, mediaMarkBlocks } = require(join(out, 'media-marks.js'));
  const path = (runs) => runs.map(({ x, y, width }) => `M${x} ${y}h${width}v1h-${width}z`).join('');
  return Object.fromEntries(Object.keys(MEDIA_MARKS).map((id) => [id, { ink: path(mediaMarkBlocks(id).ink), inside: path(mediaMarkBlocks(id).inside) }]));
};
const svg = (w, h) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><rect width="100%" height="100%" fill="#557"/><path d="M0 0L${w} ${h}M${w} 0L0 ${h}" stroke="#aac" stroke-width="4"/></svg>`;

(async () => {
  for (const theme of THEMES) {
    for (const reducedMotion of theme === THEMES[0] ? [true, false] : [true]) {
      const session = await open({ size: [1280, 900], reducedMotion });
      const { page } = session;
      let mode = 'real';
      let held = [];
      const answer = (route) => route.fulfill({ status: 200, contentType: 'image/svg+xml', body: mode === 'small' ? svg(60, 40) : svg(480, 270) }).catch(() => {});
      await page.route((url) => url.hostname !== 'localhost', (route) => {
        if (route.request().resourceType() !== 'image') return route.abort();
        if (mode === 'abort') return route.abort();
        if (mode === 'hold') return void held.push(route);
        return answer(route);
      });
      await page.addInitScript((id) => {
        try {
          if (id !== 'fresh') window.localStorage.setItem('debaser.site.theme.v3', id);
          window.localStorage.removeItem('debaser.media.view.v1');
        } catch {}
      }, theme);

      const read = () =>
        page.evaluate(() => {
          const rgb = (color) => {
            const canvas = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
            canvas.fillStyle = color;
            canvas.fillRect(0, 0, 1, 1);
            return [...canvas.getImageData(0, 0, 1, 1).data].slice(0, 3);
          };
          const light = (c) => c.map((v) => v / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0);
          return [...document.querySelectorAll('li[data-view]')].map((li) => {
            const card = li.getBoundingClientRect();
            const box = li.querySelector('[data-card-thumb]');
            const keys = li.querySelector('[data-row-keys]')?.getBoundingClientRect();
            const frame = box?.querySelector('.media-frame');
            const label = frame?.querySelector('[data-media-frame-label]');
            const more = label?.querySelector('.media-frame-more');
            const dots = label?.querySelector('.media-frame-dots');
            const mark = frame?.querySelector('.media-kind-mark');
            const l = label?.getBoundingClientRect();
            const b = box?.getBoundingClientRect();
            const a = label ? light(rgb(getComputedStyle(label).color)) : 0;
            const p = label ? light(rgb(getComputedStyle(label).backgroundColor)) : 0;
            return {
              id: li.querySelector('[data-card-title]')?.id ?? '',
              h: Math.round(card.height * 10) / 10,
              ky: keys ? Math.round((keys.top - card.top) * 10) / 10 : -1,
              tw: b ? Math.round(b.width) : 0,
              th: b ? Math.round(b.height) : 0,
              img: !!box?.querySelector('img'),
              // `lazy`: only what is near the window is asked for, so only those boxes are judged.
              near: !!b && b.top < window.innerHeight + 200,
              kind: frame?.getAttribute('data-media-frame') ?? null,
              state: frame?.getAttribute('data-media-state') ?? null,
              busy: frame?.getAttribute('aria-busy') ?? null,
              says: frame?.querySelector('[role="img"]')?.getAttribute('aria-label') ?? null,
              words: label ? [...label.childNodes].filter((n) => n.nodeType === 3 || getComputedStyle(n).display !== 'none').map((n) => n.textContent).join('') : '',
              short: !!more && getComputedStyle(more).display === 'none',
              fits: !label || (label.scrollWidth <= label.clientWidth + 1 && l.left >= b.left && l.right <= b.right && l.bottom <= b.bottom && mark.getBoundingClientRect().bottom <= l.top + 1 && mark.getBoundingClientRect().top >= b.top - 1),
              dots: dots ? getComputedStyle(dots).animationName : null,
              border: box ? getComputedStyle(box).borderTopStyle : null,
              line: box ? getComputedStyle(box).borderTopWidth : null,
              ratio: label ? (Math.max(a, p) + 0.05) / (Math.min(a, p) + 0.05) : null,
            };
          });
        });
      const settle = theme === 'fresh' ? 6000 : 3000;

      // A busy machine can take longer than the settle: wait for the cards (and, unless held back, the pictures near the window).
      // Never longer than 20 s, and then the checks below say what is missing.
      const arrive = async (url) => {
        await goto(page, url, { settle });
        await page
          .waitForFunction(
            (holding) => {
              const boxes = [...document.querySelectorAll('li[data-view] [data-card-thumb]')].filter((box) => box.getBoundingClientRect().top < window.innerHeight);
              return boxes.length >= 3 && (holding || boxes.every((box) => box.querySelector('[data-media-state="loading"]') === null));
            },
            mode === 'hold',
            { timeout: 20000 },
          )
          .catch(() => {});
        await page.waitForTimeout(500);
      };

      for (const view of ['grid', 'list']) {
        console.log(`${theme} ${view}${reducedMotion ? '' : ' (motion allowed)'}`);
        const at = `${BASE}/media?view=${view}`;
        const name = (state) => join(SHOTS, `23-frame-${state}-${view}-${theme}.png`);
        mode = 'real';
        await arrive(at);
        const base = await read();
        const pictured = base.filter((c) => c.img && c.near);
        check(pictured.length >= 3, `${pictured.length} cards with a picture near the window`);
        check(pictured.every((c) => c.state === null), 'a picture that arrived leaves no frame under it');
        let size = new Map();
        const same = (cards, what) => {
          const off = cards.filter((c) => size.has(c.id) && (Math.abs(c.h - size.get(c.id).h) > 0.5 || Math.abs(c.ky - size.get(c.id).ky) > 0.5 || c.tw !== size.get(c.id).tw || c.th !== size.get(c.id).th));
          check(cards.length > 0 && off.length === 0, `${what}: every card as tall as while it waited, keys on the same line${off.length ? ` (${off.length} differ, first ${JSON.stringify(off[0])} was ${JSON.stringify(size.get(off[0].id))})` : ''}`);
        };
        const missing = base.filter((c) => c.state === 'missing');
        console.log(`  -- ${missing.length} results with no picture: ${[...new Set(missing.map((c) => c.kind))].join(', ')}`);
        if (missing.length > 0) {
          check(missing.every((c) => c.says !== null && (c.kind === 'signin' || c.says.endsWith('no picture'))), `a result with no picture says so ("${missing[0].words}", "${missing[0].says}")`);
          check(missing.every((c) => c.fits), 'its mark and label fit inside the box');
        }
        if (SHOTS && reducedMotion) await page.screenshot({ path: name('missing') });

        /** The page with its pictures held back, measured: what every later state on it is compared with. */
        const holdBack = async () => {
          mode = 'hold';
          held = [];
          await arrive(at);
          const cards = await read();
          size = new Map(cards.map((c) => [c.id, c]));
          return cards;
        };
        const letGo = async (outcome) => {
          mode = outcome;
          await Promise.all(held.map((route) => (outcome === 'abort' ? route.abort().catch(() => {}) : answer(route))));
          await page.waitForTimeout(1000);
          return read();
        };
        let cards = await holdBack();
        let waiting = cards.filter((c) => c.img && c.near);
        check(waiting.length >= 3 && waiting.every((c) => c.state === 'loading' && c.busy === 'true' && c.words === 'LOADING...'), `a slow picture's box says LOADING... (${waiting.length})`);
        check(waiting.every((c) => c.fits), 'the loading label fits inside the box');
        check(waiting.every((c) => c.dots === (reducedMotion ? 'none' : 'frame-dots')), reducedMotion ? 'the dots stand still for less motion' : 'the dots step when motion is allowed');
        if (SHOTS && reducedMotion) await page.screenshot({ path: name('loading') });
        cards = await letGo('real');
        same(cards, 'a picture that arrived late');
        check(cards.filter((c) => c.img && c.near).every((c) => c.state === null), 'when it arrives the picture covers the frame');

        waiting = (await holdBack()).filter((c) => c.img && c.near);
        cards = await letGo('abort');
        const broken = cards.filter((c) => waiting.some((p) => p.id === c.id));
        check(broken.length >= 3 && broken.every((c) => c.state === 'failed' && !c.img && c.words.startsWith('× FAILED') && /failed to load$/.test(c.says ?? '')), `a refused picture says it failed (${broken.length}: "${broken[0]?.words}", "${broken[0]?.says}")`);
        check(broken.every((c) => c.border === 'dashed' && c.line === base[0].line), 'its box is dashed, its line no thicker');
        check(broken.every((c) => c.ratio >= 4.5), `its red words read at ${Math.min(...broken.map((c) => c.ratio ?? 0)).toFixed(2)}:1`);
        check(broken.every((c) => c.fits), 'the failed label fits inside the box');
        same(cards, 'failed');
        if (SHOTS && reducedMotion) await page.screenshot({ path: name('failed') });

        if (view === 'grid') {
          await holdBack();
          cards = await letGo('small');
          const small = cards.filter((c) => c.img && c.near);
          check(small.length >= 3 && small.every((c) => c.state === 'small' && c.words === ''), 'a 60-pixel picture stands on the pattern, no words over it');
          same(cards, 'small');
          if (SHOTS && reducedMotion) await page.screenshot({ path: name('small') });
        }
      }

      if (SHOTS && reducedMotion) {
        // 23a: every kind in every state, and the fixed sizes, from the page's own CSS (a frame's DOM, copied with other names).
        await page.evaluate((paths) => {
          const WORDS = { video: 'VIDEO', audio: 'AUDIO', image: 'IMAGE', text: 'TEXT', book: 'BOOK', film: 'FILM', live: 'LIVE', signin: 'SIGN IN', other: 'OTHER' };
          const mark = (kind, zoom) => `<svg class="block shrink-0 overflow-visible" width="${24 * zoom}" height="${18 * zoom}" viewBox="0 0 24 18" shape-rendering="crispEdges"><path class="fill-paper" d="${paths[kind].inside}"/><path fill="currentColor" d="${paths[kind].ink}"/></svg>`;
          const box = (kind, state, w, h, zoom, label) => `<span style="display:block;width:${w}px;height:${h}px" class="relative overflow-hidden border border-ink-plate bg-paper"><span class="media-thumb"><span class="media-frame" data-media-frame="${kind}" data-media-state="${state}"><span class="media-kind-mark flex w-full items-center justify-center text-accent-ink">${mark(kind, zoom)}</span>${label ? `<span class="media-frame-label text-label">${state === 'loading' ? 'LOADING<span class="media-frame-dots">...</span>' : state === 'failed' ? '× FAILED<span class="media-frame-more"> TO LOAD</span>' : `${WORDS[kind]}<span class="media-frame-more">${kind === 'signin' ? ' TO WATCH' : ' · NO PICTURE'}</span>`}</span>` : ''}</span></span></span>`;
          const sheet = document.createElement('div');
          sheet.id = 'frame-sheet';
          sheet.className = 'fixed inset-0 bg-paper text-ink p-4';
          sheet.style.zIndex = '999';
          sheet.innerHTML = ['missing', 'loading', 'failed'].map((state) => `<p class="text-label">${state.toUpperCase()}</p><div style="display:grid;grid-template-columns:repeat(5,200px);gap:8px;margin-bottom:8px">${Object.keys(WORDS).filter((k) => state === 'missing' || ['video', 'audio', 'text', 'live', 'book'].includes(k)).map((k) => box(k, state, 200, 112, 3, true)).join('')}</div>`).join('') + `<p class="text-label">48x36, 64x36, 64x48, 96x72, 96x144, 152 WIDE</p><div style="display:flex;gap:8px">${['missing', 'failed'].map((s) => box('video', s, 48, 36, 1) + box('audio', s, 64, 36, 1) + box('text', s, 64, 48, 2) + box('book', s, 96, 72, 2, true) + box('film', s, 96, 144, 2, true) + box('image', s, 152, 86, 3, true)).join('')}</div>`;
          document.body.append(sheet);
        }, markPaths());
        await page.screenshot({ path: join(SHOTS, `23a-frame-sheet-${theme}.png`) });
      }

      if (reducedMotion) {
        // As the server sends it: no script runs, so the first paint stays.
        const html = await (await fetch(`${BASE}/media`)).text();
        const count = (html.match(/data-media-loading-cards[\s\S]*?<\/ul>/)?.[0].match(/data-media-state="loading"/g) ?? []).length;
        check(count === 12 && html.includes('READING MEDIA...'), `the first paint keeps room for twelve cards (${count})`);
        if (SHOTS) {
          await page.route('**/*.js*', (route) => route.abort());
          await goto(page, `${BASE}/media`, { settle: 1500 }).catch(() => {});
          await page.screenshot({ path: join(SHOTS, `23d-first-paint-${theme}.png`) });
        }
      }
      await close(session);
    }
  }
  console.log(failed === 0 ? 'drive-media-frame: all held' : `drive-media-frame: ${failed} failed`);
  process.exit(failed === 0 ? 0 : 1);
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
