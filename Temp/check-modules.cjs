/**
 * The top bar's modules (Luke, 2026-11-06), driven in Chrome: what's on by default, the list, ticking one on, a hover colour, and the arrows' width.
 * Choices stay in this throwaway browser: signed out, nothing reaches an account.
 *
 *   node Temp/check-modules.cjs                 the local build (`npm run build` first); starts its own `next start` on :3213 if none is up
 *   node Temp/check-modules.cjs --url <origin>  any deployed copy, e.g. the live site
 */
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const path = require('node:path');
const { chromium } = require('playwright-core');

const ROOT = path.resolve(__dirname, '..');
const PORT = 3213;
const urlAt = process.argv.indexOf('--url');
const BASE = urlAt === -1 ? `http://127.0.0.1:${PORT}` : process.argv[urlAt + 1].replace(/\/$/, '');
const shotAt = process.argv.indexOf('--shots');
const SHOTS = shotAt === -1 ? null : process.argv[shotAt + 1];

async function up() {
  try {
    return (await fetch(`${BASE}/forum`)).ok;
  } catch {
    return false;
  }
}

(async () => {
  let server = null;
  if (urlAt === -1 && !(await up())) {
    server = spawn(process.execPath, [path.join(ROOT, 'node_modules', 'next', 'dist', 'bin', 'next'), 'start', '-p', String(PORT)], { cwd: ROOT, stdio: 'ignore' });
    for (let attempt = 0; attempt < 40 && !(await up()); attempt += 1) await new Promise((resolve) => setTimeout(resolve, 1000));
  }
  const browser = await chromium.launch({ channel: 'chrome', headless: true }).catch(() => chromium.launch({ channel: 'msedge', headless: true }));
  try {
    assert.ok(await up(), `nothing is serving ${BASE}/forum (run npm run build first)`);
    const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    // Signed-out pages open the lost-account window (LostAccountWindow.tsx), which this check is not about.
    // ORIGINAL: the solid band these bare-word checks measure. LIQUID GLASS (everyone's start since R1201-34) leaves the band
    // transparent on purpose, and its words are measured against the glass at its worst by Temp/check-topbar-word.cjs.
    await context.addInitScript(() => (window.localStorage.setItem('debaser.lost-account.never.v1', '1'), window.localStorage.setItem('debaser.tour.v2', 'skipped'), window.localStorage.setItem('debaser.site.constitution.v2', 'original')));
    const page = await context.newPage();
    await page.goto(`${BASE}/forum`, { waitUntil: 'domcontentloaded' });
    const nav = page.getByRole('navigation', { name: 'Modules' });
    await nav.waitFor({ state: 'visible', timeout: 20000 });
    await page.waitForTimeout(800);

    // Updated on purpose 2026-11-20 (Luke: "Yes, fix it here"): the module words only. ⌕ SEARCH (and DESK, signed in) have sat
    // after the modules since forum v3 (2026-11-17, SPEC-forum-v3.md S2A); they are window keys, not modules, and reading them
    // here turned every list below red from that day.
    const keys = async () => (await nav.locator('a, button:not([aria-label]):not([data-search-key]):not([data-desk-key])').allInnerTexts()).map((text) => text.trim().replace(/\s+/g, ' '));
    // (2026-11-13) DOCS is on for everyone from a first visit (Luke: "on for everyone", SPEC-live-docs.md).
    // (2026-11-13) READ, the reader's module, is on for everyone too (Luke: 'a new module for reading').
    // (2026-11-14) A first visit's bar is FORUM, MEDIA and STREAM only (Luke); PROJECTS, READ and DOCS start off.
    // (2026-11-20) And COMIC, Luke's comic (SPEC-comic.md, Q1A: "on the top bar for first visits"). Updated on purpose 2026-11-21
    // (Luke: "make comic no longer always on"): COMIC starts off again, a tick away.
    assert.deepEqual(await keys(), ['PROJECTS', 'MEDIA', 'DOCS', 'STREAM', 'ANIMATE WIP', 'MODULOS'], 'the keys a first visit shows (Sweden\'s defaults, 2026-12-25)');
    console.log('  ok    first visit: PROJECTS MEDIA DOCS STREAM ANIMATE MODULOS (Sweden\'s defaults)');

    // MODULOS is a word like the others (changed on purpose 2026-11-16, Luke: "a word like the others", same ink and hover swipe, last on the
    // bar, no solid block; it was a solid Emerald block from 2026-11-06 to then).
    const modulosKey = nav.getByRole('button', { name: 'MODULOS', exact: true });
    const face = (key) => key.evaluate((node) => { const style = getComputedStyle(node); return { fill: style.backgroundColor, ink: style.color }; });
    const channels = (colour) => colour.match(/[\d.]+/g).slice(0, 3).map(Number);
    const lum = (colour) => { const [r, g, b] = channels(colour).map((v) => { const c = v / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
    const ratio = (a, b) => { const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x); return (hi + 0.05) / (lo + 0.05); };
    await page.mouse.move(0, 0);
    const modulosFace = await face(modulosKey);
    const standing = await face(nav.getByRole('link', { name: 'FORUM' }));
    const bare = await face(nav.getByRole('link', { name: 'MEDIA' }));
    assert.equal(bare.fill, 'rgba(0, 0, 0, 0)', 'the other keys are bare words');
    assert.equal(modulosFace.fill, 'rgba(0, 0, 0, 0)', 'MODULOS is a bare word too, no solid block');
    assert.equal(modulosFace.ink, bare.ink, 'in the same ink as the other words');
    assert.equal(await modulosKey.evaluate((node) => node.classList.contains('key-fill')), false, 'and is not a filled key');
    assert.ok(ratio(modulosFace.ink, await nav.evaluate((node) => getComputedStyle(node).backgroundColor)) >= 4.5, 'its word reads on the bar');
    const [lastLink, modulosBox] = await Promise.all([nav.getByRole('link', { name: 'STREAM' }).boundingBox(), modulosKey.boundingBox()]);
    assert.ok(modulosBox.x > lastLink.x + lastLink.width - 1, 'MODULOS is last on the bar');
    console.log(`  ok    MODULOS is a bare word in ${modulosFace.ink} like the others, last on the bar, ${Math.round(modulosBox.x - lastLink.x - lastLink.width)} px from STREAM`);
    // Every key's hover is its word turning a colour, with no fill: the module with no colour of its own (DOCS used to light "a big yellow bar") too.
    const hoverFace = async (key) => { await page.mouse.move(0, 0); await key.hover(); await page.waitForTimeout(150); return face(key); };
    for (const key of [nav.getByRole('link', { name: 'MEDIA' }), nav.getByRole('link', { name: 'STREAM' }), modulosKey]) {
      const over = await hoverFace(key);
      assert.equal(over.fill, 'rgba(0, 0, 0, 0)', 'hover fills nothing');
      assert.notEqual(over.ink, bare.ink, 'the word turns a colour on hover');
    }
    console.log('  ok    MEDIA, STREAM and MODULOS: hover turns the word a colour, no fill');
    // The default hover colours are the ones the account "Good morning" chose (Luke, 2026-11-16): emerald, teal, rose.
    const hoverInks = {};
    for (const [name, key] of [['MEDIA', nav.getByRole('link', { name: 'MEDIA' })], ['STREAM', nav.getByRole('link', { name: 'STREAM' })]]) hoverInks[name] = (await hoverFace(key)).ink;
    assert.notEqual(hoverInks.MEDIA, hoverInks.STREAM, 'MEDIA (teal) and STREAM (rose) turn different colours');
    await page.mouse.move(0, 0);

    // Changed on purpose 2026-11-14 (Luke: "remove the 'modules' text in the top left"): the band has no title, so the first module
    // stands straight after the arrows. MODULOS, the key at the end, stays.
    assert.equal(await nav.getByText('MODULES:', { exact: true }).count(), 0, 'the band has no MODULES: title');
    const back = nav.getByRole('button', { name: 'Back' });
    const forward = nav.getByRole('button', { name: 'Forward' });
    const [backBox, forwardBox, firstBox] = await Promise.all([back.boundingBox(), forward.boundingBox(), nav.getByRole('link', { name: 'FORUM' }).boundingBox()]);
    assert.ok(backBox.width <= 24 && forwardBox.width <= 24, `arrows are ${backBox.width} and ${forwardBox.width} wide`);
    assert.ok(firstBox.x > forwardBox.x, 'the first module sits to the right of the arrows');
    console.log(`  ok    arrows ${Math.round(backBox.width)} and ${Math.round(forwardBox.width)} px wide, no MODULES: title, FORUM to their right`);

    await modulosKey.click();
    const list = page.getByRole('dialog', { name: 'MODULOS' }).or(page.getByLabel('MODULOS', { exact: true }).filter({ hasText: 'CREATIVE' })).first();
    await list.waitFor({ state: 'visible', timeout: 5000 });
    const creative = list.locator('section', { hasText: 'CREATIVE' });
    assert.deepEqual(
      (await creative.getByRole('checkbox').all()).length,
      3,
      'CREATIVE holds three modules',
    );
    // The top bar's ticks. MODULOS also lists THE DOCK's buttons (R1202-12, its DOCK section, `data-dock-ticks`), with a
    // FORUM and a MEDIA of their own: those are read apart, below.
    const tick = (name) => list.locator('section:not([data-dock-ticks])').getByRole('checkbox', { name: new RegExp(name) });
    const dockTicks = list.locator('[data-dock-ticks]');
    assert.equal(await dockTicks.getByRole('checkbox', { name: /FORUM/ }).count(), 1, 'the DOCK section has its own FORUM tick');
    assert.equal(await dockTicks.getByRole('checkbox', { name: /FORUM/ }).getAttribute('aria-checked'), 'true', 'and the dock\'s FORUM starts ticked');
    assert.equal(await tick('STREAM').getAttribute('aria-checked'), 'true', 'STREAM starts ticked');
    assert.equal(await tick('BEATBOX').getAttribute('aria-checked'), 'false', 'BEATBOX starts unticked');
    assert.equal(await tick('ANIMATE').getAttribute('aria-checked'), 'true', 'ANIMATE starts ticked (Sweden\'s defaults, 2026-12-25)');
    assert.equal(await tick('DISCOVER').getAttribute('aria-checked'), 'false', 'DISCOVER starts unticked');
    for (const name of ['DISCOVER', 'BEATBOX', 'ANIMATE']) assert.match(await tick(name).innerText(), /WIP/, `${name} is tagged WIP in the list`);
    assert.equal(await tick('DOCS').getAttribute('aria-checked'), 'true', 'DOCS starts ticked (Sweden\'s defaults, 2026-12-25)');
    assert.equal(await tick('READ').getAttribute('aria-checked'), 'false', 'READ starts unticked');
    assert.equal(await tick('PROJECTS').getAttribute('aria-checked'), 'true', 'PROJECTS starts ticked (Sweden\'s defaults, 2026-12-25)');
    for (const name of ['PROJECTS', 'FORUM', 'MEDIA', 'READ', 'DOCS', 'STREAM', 'MODULOS']) assert.doesNotMatch(await tick(name).innerText(), /WIP/, `${name} is not tagged WIP`);
    assert.ok(await tick('MODULOS').isDisabled(), 'MODULOS cannot be unticked');
    console.log('  ok    list: CREATIVE holds BEATBOX, STREAM (ticked), ANIMATE; DISCOVER, BEATBOX and ANIMATE tagged WIP; MODULOS can\'t be unticked');
    if (SHOTS) await page.screenshot({ path: `${SHOTS}/modules-list.png` });

    await tick('BEATBOX').click();
    await tick('MEDIA').click();
    assert.deepEqual(await keys(), ['PROJECTS', 'DOCS', 'BEATBOX WIP', 'STREAM', 'ANIMATE WIP', 'MODULOS'], 'ticking moves the bar at once, and BEATBOX wears its tag');
    console.log('  ok    ticking BEATBOX on and MEDIA off changes the bar at once');

    // A hover colour: the word turns it on the bar, with no fill. (2026-11-14) On STREAM, not FORUM: this check stands on
    // /forum, whose key is drawn as the page you're on, and PROJECTS is off the first-visit bar now.
    const forumGroup = list.getByRole('group', { name: 'STREAM colour' });
    const first = forumGroup.locator('button[style]').first();
    const wanted = await first.evaluate((button) => getComputedStyle(button).backgroundColor);
    await first.click();
    const coloured = nav.getByRole('link', { name: 'STREAM' });
    const other = nav.getByRole('link', { name: 'BEATBOX' });
    await page.mouse.move(0, 0);
    await other.hover();
    await page.waitForTimeout(250);
    const plain = await other.evaluate((link) => getComputedStyle(link).color);
    await coloured.hover();
    await page.waitForTimeout(250);
    const hovered = await coloured.evaluate((link) => getComputedStyle(link).color);
    assert.equal(hovered, wanted, 'on hover the word wears the picked colour');
    assert.notEqual(hovered, plain, 'a module with no colour of its own turns the fallback colour, not this one');
    assert.equal(await other.evaluate((link) => getComputedStyle(link).backgroundColor), 'rgba(0, 0, 0, 0)', 'and fills nothing (changed on purpose 2026-11-16: it was a solid block)');
    console.log(`  ok    STREAM turns ${hovered} on hover`);
    if (SHOTS) await page.screenshot({ path: `${SHOTS}/modules-hover.png` });

    // MODULOS keeps its hover colour too: the word turns the colour against the bar, with no fill (a word like the others, 2026-11-16).
    const modulosGroup = list.getByRole('group', { name: 'MODULOS colour' });
    const modulosSwatch = modulosGroup.locator('button[style]').first();
    const modulosWanted = await modulosSwatch.evaluate((button) => getComputedStyle(button).backgroundColor);
    await modulosSwatch.click();
    await modulosKey.click();
    await list.waitFor({ state: 'hidden', timeout: 5000 });
    await page.mouse.move(0, 0);
    await page.waitForTimeout(250);
    assert.equal((await face(modulosKey)).fill, 'rgba(0, 0, 0, 0)', 'with a colour picked, MODULOS is still a bare word at rest');
    await modulosKey.hover();
    await page.waitForTimeout(250);
    const modulosHovered = await face(modulosKey);
    assert.equal(modulosHovered.ink, modulosWanted, 'on hover MODULOS wears the picked colour');
    assert.equal(modulosHovered.fill, 'rgba(0, 0, 0, 0)', 'with no fill, so the colour reads against the bar');
    console.log(`  ok    MODULOS turns ${modulosHovered.ink} on hover`);
    if (SHOTS) await page.screenshot({ path: `${SHOTS}/modules-modulos-hover.png` });

    // It survives a reload.
    await page.reload({ waitUntil: 'domcontentloaded' });
    await nav.waitFor({ state: 'visible' });
    await page.waitForTimeout(800);
    assert.deepEqual(await keys(), ['PROJECTS', 'DOCS', 'BEATBOX WIP', 'STREAM', 'ANIMATE WIP', 'MODULOS'], 'choices survive a reload');
    console.log('  ok    choices survive a reload');

    // The page you are on. Changed on purpose 2026-11-14, twice the same day. First it was a filled block with a halo (Luke: "make sure a
    // modules selected colour displays glowing while it is selected"); he found that "too chunky": "change it so the selected text colour
    // is constant and so that it neatly and artistically becomes just a little bit highlighter and wiggles or somehting to show its
    // selected". So: no block, no glow. The word wears its colour the whole time, a pale stroke of that colour lies behind its lower
    // half, and the stroke (never the word) wiggles in whole steps and lies still under reduced motion.
    const standingKey = nav.getByRole('link', { name: 'FORUM' });
    // A computed colour as `rgb(r, g, b)`, whether the browser reports it that way or as `color(srgb r g b)` (a mixed colour).
    const asRgb = (colour) => {
      const mixed = /color\(srgb ([\d.]+) ([\d.]+) ([\d.]+)/.exec(colour);
      return mixed === null ? colour : `rgb(${mixed.slice(1, 4).map((value) => Math.round(Number(value) * 255)).join(', ')})`;
    };
    const look = (key) => key.evaluate((node) => {
      const style = getComputedStyle(node);
      const box = node.getBoundingClientRect();
      return { fill: style.backgroundColor, ink: style.color, stroke: style.backgroundImage, halo: style.boxShadow, pulse: style.animationName, at: `${box.x},${box.y},${box.width},${box.height}` };
    });
    const strokeOf = (image) => asRgb((/rgba?\([^)]+\)|color\([^)]+\)/.exec(image) ?? ['none'])[0]);
    const barFill = await nav.evaluate((node) => getComputedStyle(node).backgroundColor);
    await page.mouse.move(0, 0);
    assert.equal(await standingKey.getAttribute('aria-current'), 'page', 'this check stands on FORUM');
    const unpicked = await look(standingKey);
    assert.equal(unpicked.fill, 'rgba(0, 0, 0, 0)', 'the page you are on is not a filled block');
    assert.equal(unpicked.halo, 'none', 'and has no glow');
    assert.match(unpicked.stroke, /linear-gradient/, 'a highlighter stroke lies behind its word');
    assert.ok(ratio(unpicked.ink, barFill) >= 4.5, `its word reads on the bar at ${ratio(unpicked.ink, barFill).toFixed(2)}:1`);
    assert.ok(ratio(unpicked.ink, strokeOf(unpicked.stroke)) >= 4.5, `and on its stroke at ${ratio(unpicked.ink, strokeOf(unpicked.stroke)).toFixed(2)}:1`);
    assert.notEqual(strokeOf(unpicked.stroke), barFill, 'the stroke is not the bar colour');
    assert.equal((await look(nav.getByRole('link', { name: 'STREAM' }))).stroke, 'none', 'a module you are not on has no stroke');
    assert.equal(unpicked.pulse, 'module-swipe', 'the stroke wiggles');
    // Under the pointer the page you are on keeps its own word colour (found in review 2026-11-16: the hover rule once read an unset colour).
    await standingKey.hover();
    await page.waitForTimeout(150);
    assert.equal((await look(standingKey)).ink, unpicked.ink, 'hovering the page you are on does not change its word colour');
    await page.mouse.move(0, 0);
    // The wiggle moves the stroke only: the key's own box is the same at every sample across a whole turn of it.
    const boxes = new Set([unpicked.at]);
    for (let sample = 0; sample < 12; sample += 1) {
      await page.waitForTimeout(420);
      boxes.add((await look(standingKey)).at);
    }
    assert.equal(boxes.size, 1, 'the word and its key never move');
    await page.emulateMedia({ reducedMotion: 'reduce' });
    assert.equal((await look(standingKey)).pulse, 'none', 'and the stroke lies still under reduced motion');
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await modulosKey.click();
    await list.waitFor({ state: 'visible', timeout: 5000 });
    await page.mouse.move(0, 0);
    const openModulos = await look(modulosKey);
    assert.notEqual(openModulos.fill, 'rgba(0, 0, 0, 0)', 'MODULOS, with its list open, is a pressed-in key (the site\'s one "this is open" look)');
    assert.notEqual(openModulos.pulse, 'module-swipe', 'and wears no wiggling stroke: only the page you are on does');
    const standingSwatches = list.getByRole('group', { name: 'FORUM colour' }).locator('button[style]');
    const offered = await standingSwatches.count();
    assert.ok(offered >= 3, `FORUM is offered ${offered} colours`);
    const worn = [];
    let exact = 0;
    for (let index = 0; index < offered; index += 1) {
      const swatch = standingSwatches.nth(index);
      const picked = await swatch.evaluate((button) => getComputedStyle(button).backgroundColor);
      await swatch.click();
      await page.mouse.move(0, 0);
      await page.waitForTimeout(100);
      const on = await look(standingKey);
      const stroke = strokeOf(on.stroke);
      assert.equal(on.fill, 'rgba(0, 0, 0, 0)', 'still no block');
      assert.ok(ratio(on.ink, barFill) >= 4.5, `picked ${picked}: the word reads on the bar at ${ratio(on.ink, barFill).toFixed(2)}:1`);
      assert.ok(ratio(on.ink, stroke) >= 4.5, `picked ${picked}: the word reads on its stroke at ${ratio(on.ink, stroke).toFixed(2)}:1`);
      assert.notEqual(stroke, barFill, 'and the stroke shows');
      if (on.ink === picked) exact += 1;
      worn.push(`${picked} as ${on.ink} on ${stroke}`);
    }
    assert.ok(exact >= 3, `at least three picks are worn exactly as picked (${exact} of ${offered}); the rest are the same hue stepped lighter to stay readable`);
    console.log(`  ok    FORUM, the page you are on, wears each of its ${offered} colours over a stroke of it, ${exact} exactly as picked: ${worn.slice(0, 4).join('; ')} ...`);
    if (SHOTS) await page.screenshot({ path: `${SHOTS}/modules-selected-stroke.png` });
    await modulosKey.click();
    await list.waitFor({ state: 'hidden', timeout: 5000 });

    // An unticked module's address still works.
    await page.goto(`${BASE}/animate`, { waitUntil: 'domcontentloaded' });
    assert.ok(await page.title(), 'the page opens');
    assert.equal((await page.goto(`${BASE}/discover`, { waitUntil: 'domcontentloaded' })).status(), 200, 'DISCOVER, unticked, still opens');
    console.log('  ok    an unticked module\'s address still opens');

    console.log('PASS check-modules');
  } finally {
    await browser.close();
    if (server !== null) server.kill();
  }
})().catch((error) => {
  console.error(`FAILED: ${error.message}`);
  process.exit(1);
});
