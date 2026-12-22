/**
 * Every text-on-surface pair on a page, measured - in every theme, because a pair is a pair *per theme*.
 *
 * **Why this exists.** The check suite can hold a *table* of pairs to 4.5:1 (`Temp/check-themes.cjs`
 * does, for the tokens), and that table is only as complete as somebody's memory of it. The site has
 * hundreds of class lists and a palette of nine dyes; the pairs that actually occur are a fact about the
 * DOM the browser built, and nobody can enumerate them by reading source. `check-surreal.cjs` and
 * `check-themes.cjs` both read *source*, so a pair that only exists once a component renders - a status
 * bar whose ink comes from a parent, a badge inside a hovered row - is invisible to them by construction,
 * which is how `text-paper` on `bg-ena` sat in 55 rows at 1.91:1 in the dark theme with every check green.
 *
 * So this one asks the browser. For each theme it loads the page, walks every element that has text of its
 * own, resolves the ink from `color` and the surface from the *nearest ancestor that actually paints one*,
 * and computes the WCAG ratio. Two faults are reported, and the second is the one a ratio cannot see:
 *
 *   1. a pair below its floor - 4.5:1, or 3:1 for large or bold text, which is WCAG's floor for that size;
 *   2. an ink that *equals* its surface - 1.00:1, invisible text, which reads as "no text" rather than as
 *      "bad contrast" and is therefore missed by anything that starts from a table of colours.
 *
 *     npm run contrast                       the board, both themes, from a server it starts itself
 *     npm run contrast -- --theme dark       one theme only
 *     npm run contrast -- --url http://localhost:3200/thread/1
 *     npm run contrast -- --no-js            block every script: what the *boot* script alone produces
 *     npm run contrast -- --json             machine-readable, one object
 *
 * As each page is read, one `reading n/N` line says which page, which look, and ok or its worst failing pair, so a
 * slow run can be told from a stuck one (R1201-22). The full report follows at the end. With `--json` those lines go
 * to stderr, and stdout stays the one JSON value.
 *
 * **`--no-js` is a real experiment, not a variant.** It answers a question nothing else here can: does the
 * page arrive themed before a single byte of application JavaScript runs? A page with every `.js` request
 * refused is the *earliest* state a reader can see, so a dark theme already applied there is a theme with
 * no flash - which is the whole reason `themeBootScript` exists.
 *
 * **What it cannot say.** It measures *pairs*, not layout: nothing here knows whether two boxes overlap,
 * whether one is cut off, or what a gradient does across a glyph. An element whose surface comes from a
 * `background-image` (the dithered desktop tile) is reported as `tiled` rather than guessed at, and text
 * drawn into a `canvas`, an `<img>` or a `::before` is not seen at all.
 */
const { spawn } = require('node:child_process');
const { join } = require('node:path');
const { close, flags, goto, open } = require('./browser.cjs');

const PORT = 3210;
const BASE = `http://127.0.0.1:${PORT}`;
const STORAGE_KEY = 'debaser.site.theme.v3';
const THEME_IDS = ['default', 'dark', 'sherbet-pink', 'sherbet-night', 'sherbet-mint', 'marmalade-peach', 'marmalade-pistachio', 'marmalade-nectarine', 'marmalade-kiwi', 'marmalade-magma', 'marmalade-moss', 'overdrive-ember', 'overdrive-volt', 'overdrive-blaze', 'overdrive-glitch', 'tigerbread-crumb', 'tigerbread-toasted', 'tigerbread-charred', 'clementine', 'signal', 'editorial', 'observatory'];

const CONSTITUTION_KEY = 'debaser.site.constitution.v2';
const CONSTITUTION_IDS = ['original', 'glass', 'dithered', 'bevel', 'phosphor', 'blueprint', 'riso', 'plastic'];

const argv = flags();
const target = argv.at('--url', `${BASE}/forum`);
const only = argv.at('--theme', null);
// `--constitution glass` reads one material, `--constitution all` every one (SPEC-constitution.md step 4).
const constitutionArg = argv.at('--constitution', null);
const constitutions = constitutionArg === null ? [null] : constitutionArg === 'all' ? CONSTITUTION_IDS : constitutionArg.split(',');
const noJs = argv.has('--no-js');
const asJson = argv.has('--json');

/** Is something already listening? A refused socket is the answer that matters, not the error text. */
async function up() {
  try {
    // The server the reading is aimed at (`--url` on a dev server elsewhere is asked, not this tool's own port).
    const response = await fetch(`${new URL(target).origin}/forum`, { signal: AbortSignal.timeout(4000) });
    return response.ok || response.status < 500;
  } catch {
    return false;
  }
}

/**
 * The walk, evaluated in the page.
 *
 * It reads the *rendered* document, which is the point: `color` and `background-color` there are what the
 * browser resolved from the theme's custom properties, so a token written to the wrong place shows up as
 * the wrong pair rather than as a wrong string in a file.
 *
 * A surface is inherited - most elements paint no background at all - so the ink on them is read against
 * the nearest ancestor that does. A translucent fill is composited by the browser and read back as
 * `rgba(...)`, which is *not* flattened here: the element is reported as `translucent`, because
 * compositing it against the right backdrop is a guess and a guess printed as a ratio is worse than a
 * question. The entry carries the surface's own class list, so a failure is findable in the source.
 */
const WALK = `(() => {
  const rgb = (value) => {
    // color-mix() reads back as color(srgb r g b / a), channels 0..1 (a CONSTITUTION's materials mix every colour).
    const c = /color\\(srgb ([\\d.e-]+) ([\\d.e-]+) ([\\d.e-]+)(?: \\/ ([\\d.e-]+))?\\)/.exec(value || '');
    if (c) return { r: parseFloat(c[1]) * 255, g: parseFloat(c[2]) * 255, b: parseFloat(c[3]) * 255, a: c[4] === undefined ? 1 : parseFloat(c[4]) };
    const m = /rgba?\\(([^)]+)\\)/.exec(value || '');
    if (!m) return null;
    const parts = m[1].split(',').map((n) => parseFloat(n));
    return { r: parts[0], g: parts[1], b: parts[2], a: parts.length > 3 ? parts[3] : 1 };
  };
  // A see-through colour laid over a solid one.
  const over = (top, under) => ({
    r: top.r * top.a + under.r * (1 - top.a),
    g: top.g * top.a + under.g * (1 - top.a),
    b: top.b * top.a + under.b * (1 - top.a),
    a: 1,
  });
  // Split at top-level commas (a gradient's own commas sit inside brackets).
  const layersOf = (list) => {
    const out = [];
    let depth = 0;
    let start = 0;
    for (let i = 0; i < list.length; i += 1) {
      if (list[i] === '(') depth += 1;
      else if (list[i] === ')') depth -= 1;
      else if (list[i] === ',' && depth === 0) { out.push(list.slice(start, i).trim()); start = i + 1; }
    }
    out.push(list.slice(start).trim());
    return out;
  };
  // The colours a background picture puts behind words: every colour in its gradient layers, leaving out the
  // outline stripes along the border (a layer one side long and at most 4px the other way: the frame family's
  // four stripes and BLUEPRINT's dashes). A drawn picture (url) cannot be read here: null.
  const patternInks = (style) => {
    if (style.backgroundImage === 'none') return [];
    if (/url\\(/.test(style.backgroundImage)) return null;
    const images = layersOf(style.backgroundImage);
    const sizes = layersOf(style.backgroundSize);
    const inks = [];
    images.forEach((image, i) => {
      const size = (sizes[i % sizes.length] || '').split(/\\s+(?![^(]*\\))/);
      const thin = (part) => /^\\d+(\\.\\d+)?px$/.test(part || '') && parseFloat(part) <= 4;
      const long = (part) => /%/.test(part || '');
      if ((long(size[0]) && thin(size[1])) || (thin(size[0]) && long(size[1]))) return;
      for (const m of image.matchAll(/(?:color\\(srgb [^)]+\\)|rgba?\\([^)]+\\))/g)) {
        const ink = rgb(m[0]);
        if (ink && ink.a > 0) inks.push(ink);
      }
    });
    return inks;
  };
  const lin = (c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  const lum = (c) => 0.2126 * lin(c.r) + 0.7152 * lin(c.g) + 0.0722 * lin(c.b);
  const ratio = (a, b) => {
    const l1 = lum(a);
    const l2 = lum(b);
    return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
  };
  const where = (el) => {
    const cls = typeof el.className === 'string' ? el.className.trim().split(/\\s+/).slice(0, 6).join('.') : '';
    return el.tagName.toLowerCase() + (cls ? '.' + cls : '');
  };
  // Every colour that can sit behind the element's words. See-through fills and pattern colours on the way up are
  // stacked over the first solid fill; if only the desk is left (the backgrounds move, and some are any colour), the
  // stack is laid over both black and white, so the reading is the worst a background can do.
  const BLACK = { r: 0, g: 0, b: 0, a: 1 };
  const WHITE = { r: 255, g: 255, b: 255, a: 1 };
  const surfaceOf = (el) => {
    const stack = [];
    let node = el;
    const settle = (bases, owner, extra) => {
      let colours = bases;
      for (let i = stack.length - 1; i >= 0; i -= 1) {
        const layer = stack[i];
        const next = [];
        for (const c of colours) {
          const filled = layer.fill ? over(layer.fill, c) : c;
          next.push(filled);
          for (const ink of layer.inks) next.push(over(ink, filled));
        }
        // Duplicates (rounded) go, and the cap is wide: cutting the list would drop the white-based colours first,
        // and white is the worst case for light words under a dark glass (code review, step 4).
        const seen = new Set();
        colours = next.filter((c) => {
          const key = Math.round(c.r) + ',' + Math.round(c.g) + ',' + Math.round(c.b);
          if (seen.has(key)) return false;
          seen.add(key);
          return true;
        }).slice(0, 1024);
      }
      return { colours, from: where(owner) + (extra || ''), owner: where(owner), tiled: false, translucent: stack.some((l) => l.fill) || extra !== undefined };
    };
    while (node && node.nodeType === 1) {
      // Something see-through on the way up, and only the desk (or, for the music bar outside it, the body) is left:
      // the moving background shows there, so the stack is read over black and over white. With nothing see-through
      // collected, the walk goes on as before and words straight on the desk are read against its own tile.
      if (stack.length > 0 && node.matches('[data-site-window="desk"], body, html')) {
        return settle([BLACK, WHITE], node, ' (over the background: black and white)');
      }
      const style = getComputedStyle(node);
      const fill = rgb(style.backgroundColor);
      const inks = patternInks(style);
      if (inks === null) {
        return { colours: [fill && fill.a >= 1 ? fill : WHITE], from: where(node) + ' (tiled)', owner: where(node), tiled: true, translucent: false };
      }
      if (fill && fill.a >= 1) {
        stack.push({ fill: null, inks });
        return settle([fill], node);
      }
      if ((fill && fill.a > 0) || inks.length > 0) stack.push({ fill: fill && fill.a > 0 ? fill : null, inks });
      node = node.parentElement;
    }
    return null;
  };

  const checked = [];
  const failing = [];
  for (const el of document.querySelectorAll('body *')) {
    let text = '';
    for (const child of el.childNodes) if (child.nodeType === 3) text += child.nodeValue;
    text = text.replace(/\\s+/g, ' ').trim();
    if (text.length === 0) continue;

    const style = getComputedStyle(el);
    if (style.display === 'none' || style.visibility === 'hidden' || parseFloat(style.opacity) === 0) continue;

    const box = el.getBoundingClientRect();
    if (box.width < 1 || box.height < 1) continue;

    const ink = rgb(style.color);
    const surface = surfaceOf(el);
    if (!ink || !surface) continue;

    const size = parseFloat(style.fontSize);
    const bold = parseInt(style.fontWeight, 10) >= 700;
    const large = size >= 24 || (bold && size >= 18.66);
    // The worst of the colours that can be behind it (see-through ink laid over each first).
    let worst = surface.colours[0];
    let low = Infinity;
    for (const behind of surface.colours) {
      const r = ratio(ink.a < 1 ? over(ink, behind) : ink, behind);
      if (r < low) { low = r; worst = behind; }
    }
    const entry = {
      text: text.slice(0, 40),
      where: where(el),
      ink: style.color,
      surface: surface.from,
      surfaceFill: 'rgb(' + Math.round(worst.r) + ', ' + Math.round(worst.g) + ', ' + Math.round(worst.b) + ')',
      surfaceFrom: surface.owner,
      ratio: Math.round(low * 100) / 100,
      floor: large ? 3 : 4.5,
      tiled: surface.tiled,
      translucent: surface.translucent,
      at: Math.round(box.x) + ',' + Math.round(box.y + window.scrollY),
    };

    checked.push(entry);
    if (entry.ratio < entry.floor) failing.push(entry);
  }

  return {
    theme: document.documentElement.getAttribute('data-theme'),
    scheme: getComputedStyle(document.documentElement).colorScheme,
    bodyBg: getComputedStyle(document.body).backgroundColor,
    bodyInk: getComputedStyle(document.body).color,
    checked: checked.length,
    tiled: checked.filter((entry) => entry.tiled).length,
    translucent: checked.filter((entry) => entry.translucent).length,
    failing,
  };
})()`;

/**
 * One theme, one page, one reading.
 *
 * The theme is *seeded into storage before any page script runs* (`addInitScript`), which is what makes
 * this the same path a returning reader takes - `themeBootScript` reads that key in `<head>` - rather than
 * a theme applied by a tool after the fact. Without that the walk would measure the default theme wearing
 * another theme's name, which is exactly the kind of stale reading `Temp/qa/*.html` taught this repository
 * to distrust.
 */
async function reading(browser, theme, { blockScripts = false, constitution = null } = {}) {
  // Each reading gets a fresh page, so one reading's seeded storage never leaks into the next.
  if (browser.used) {
    await browser.page.close();
    browser.page = await browser.context.newPage();
  }
  browser.used = true;
  await browser.page.addInitScript(
    ([key, id, conKey, con]) => {
      try {
        window.localStorage.setItem(key, id);
        if (con !== null) window.localStorage.setItem(conKey, con);
      } catch {
        /* storage blocked: the walk then measures the default theme, and says so */
      }
    },
    [STORAGE_KEY, theme, CONSTITUTION_KEY, constitution],
  );

  if (blockScripts) await browser.page.route('**/*.js', (route) => route.abort());

  await goto(browser.page, target, { settle: 2500 });
  const result = await browser.page.evaluate(WALK);
  const worn = await browser.page.evaluate(() => document.documentElement.getAttribute('data-constitution'));

  if (blockScripts) await browser.page.unroute('**/*.js');

  return { theme, constitution: worn, asked: constitution, ...result, refused: blockScripts };
}

function line(entry) {
  const tiled = entry.tiled ? ' tiled' : '';
  return `  ${String(entry.ratio).padStart(5)}:1 vs ${entry.floor}:1${tiled}  ${entry.ink} on ${entry.surfaceFill} (${entry.surface})  ${entry.at}  ${entry.where}  ${JSON.stringify(entry.text)}`;
}

/** The line printed as a reading lands: which page, which look, and ok or the worst pair below its floor. */
function progress(result, count, total) {
  const { pathname, search } = new URL(target);
  const look = `theme=${result.theme}${result.constitution === null ? '' : ` constitution=${result.constitution}`}${result.refused ? ' (scripts refused)' : ''}`;
  const worst = result.failing.reduce((low, entry) => (low === null || entry.ratio < low.ratio ? entry : low), null);
  const verdict = worst === null ? 'ok' : `${result.failing.length} BELOW, worst ${worst.ratio}:1 vs ${worst.floor}:1 ${worst.where} ${JSON.stringify(worst.text)}`;
  const notWorn = result.asked !== null && result.constitution !== result.asked ? `  (${result.asked} ASKED, NOT WORN)` : '';
  return `reading ${count}/${total}  ${pathname}${search}  ${look}  ${verdict}${notWorn}`;
}

(async () => {
  let server = null;

  const own = new URL(target).origin === new URL(BASE).origin;
  // A server named with `--url` is someone else's: a dev server compiles its first page for a minute or more, so it
  // is waited for (up to three minutes), never stood in for by a second server of this tool's own.
  for (let attempt = 0; !own && attempt < 45 && !(await up()); attempt += 1) {
    await new Promise((resolve) => setTimeout(resolve, 1000));
  }

  if (own && !(await up())) {
    console.log(`starting next start on :${PORT} ...`);
    // `node node_modules/next/dist/bin/next`, not `npx next`: the shim leaves the server alive on
    // Windows and a stale listener is what `npm run capture` was rebuilt to avoid (see its comment).
    server = spawn(process.execPath, [join('node_modules', 'next', 'dist', 'bin', 'next'), 'start', '-p', String(PORT)], {
      stdio: 'ignore',
      detached: false,
    });

    for (let attempt = 0; attempt < 30; attempt += 1) {
      if (await up()) break;
      await new Promise((resolve) => setTimeout(resolve, 1000));
    }
  }

  if (!(await up())) {
    console.error(`nothing is serving ${own ? BASE : target}. Run \`npm run build\` and then \`npm run capture\`, or serve one yourself.`);
    process.exitCode = 1;
    return;
  }

  const browser = await open({ size: [1440, 1000] });
  const readings = [];
  const themes = only === null ? THEME_IDS : [only];
  const total = constitutions.length * themes.length * (noJs ? 2 : 1);
  const landed = (result) => {
    readings.push(result);
    (asJson ? console.error : console.log)(progress(result, readings.length, total));
  };

  try {
    for (const constitution of constitutions) {
      for (const theme of themes) {
        landed(await reading(browser, theme, { constitution }));
        if (noJs) landed(await reading(browser, theme, { blockScripts: true, constitution }));
      }
    }
  } finally {
    await close(browser, { keep: false });
    if (server !== null) server.kill();
  }

  if (asJson) {
    console.log(JSON.stringify(readings, null, 2));
  } else {
    if (constitutionArg !== null) {
      // The grid: one line per material and theme, then the failures in full below.
      console.log(`\n=== the grid: ${target}, ${constitutions.length} material(s) x ${readings.length / constitutions.length} theme(s)`);
      for (const result of readings) {
        const worn = result.constitution === result.asked ? result.constitution : `${result.asked} ASKED, ${result.constitution} WORN`;
        console.log(`  ${String(worn).padEnd(10)} ${String(result.theme).padEnd(20)} ${String(result.checked).padStart(4)} measured, ${String(result.translucent).padStart(3)} over see-through or pattern  ${result.failing.length === 0 ? 'ok' : `${result.failing.length} BELOW`}`);
      }
    }
    for (const result of readings) {
      console.log('');
      console.log(`=== ${target}  theme=${result.theme}${result.constitution === null ? '' : `  constitution=${result.constitution}`}${result.refused ? '  (every script refused)' : '  (scripts on)'}`);
      console.log(`    data-theme=${result.theme}  color-scheme=${result.scheme}  body ${result.bodyInk} on ${result.bodyBg}`);
      console.log(`    ${result.checked} text element(s) measured, ${result.tiled} on a tiled surface`);
      if (result.failing.length === 0) {
        console.log('    every pair is at or above its floor');
      } else {
        console.log(`    ${result.failing.length} pair(s) below the floor:`);
        for (const entry of result.failing) console.log(line(entry));
      }
    }
    console.log('');
    console.log('Pairs, not layout: nothing above knows whether two boxes overlap or what a gradient does.');
    console.log('For the boot script, `--no-js` is the reading that matters: a themed page with no');
    console.log('application JavaScript at all is a page with nowhere for a flash to happen.');
  }

  if (readings.some((result) => result.failing.length > 0)) process.exitCode = 2;
  // A material asked for and not worn is a reading of the wrong thing.
  if (readings.some((result) => result.asked !== null && result.constitution !== result.asked)) process.exitCode = 3;
})().catch((error) => {
  console.log('FAILED: ' + error.message);
  process.exit(1);
});
