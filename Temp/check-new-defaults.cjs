/**
 * The site's new defaults and the reset (Luke, 2026-11-16, list 2, group DEFAULTS): "new defaults: FLUID background, NIGROSINE theme,
 * PINK cursor, modules FORUM / MEDIA / STREAM with the hover colours the account 'good morning' chose ... reset everyone, including people
 * who chose something else". And MODULOS "a word like the others"; every key's hover a coloured word (DOCS was "a big yellow bar").
 *
 * Held here, by running the code (not by reading its text):
 *   1. a browser with nothing stored gets FLUID, NIGROSINE (`dark`) and the PINK cursor, in the store and in each boot script that paints
 *      before the first load (no flash of the old default), also when storage throws;
 *   2. "reset everyone": a browser holding an OLD choice (the `.v1` keys: TILE, the bright theme, the WHITE cursor, the old modules copy)
 *      lands on the new defaults, and a choice made after that is kept under the new key;
 *   3. the starting bar is PROJECTS, MEDIA, DOCS, STREAM, ANIMATE and MODULOS (Sweden's, 2026-12-25; it was FORUM, MEDIA, STREAM), with emerald / teal / rose as the hover colours;
 *   4. every key on the bar, whatever its colour, turns a word colour that reads (4.5:1) on the bar of every theme: the fallback included;
 *   5. a new profile starts with PROFILE COMMENTS and MY LISTENING on, and the other switches as before.
 *   R1201-34 (2026-12-01): sections 1, 1b, 2 and 2b hold Luke's look as the starting look and its one reset.
 *   2026-12-25: his look now is OBSERVATORY, ORIGINAL and CYCLICAL OMEGA, with nobody's pick reset.
 *
 * Compiled fresh on every run:
 *   npx tsc app/lib/ui/theme-slot.ts app/lib/ui/cursor-slot.ts app/lib/ui/backdrop-slot.ts app/lib/ui/constitution-slot.ts app/lib/settings/settings-rules.ts app/lib/backdrops/store.ts app/lib/ui/modules.ts app/lib/ui/modules-slot.ts app/lib/profile/visibility.ts --rootDir app --outDir Temp/new-defaults-out --module commonjs --target es2020 --moduleResolution node --jsx react-jsx --skipLibCheck --esModuleInterop
 */
const assert = require('node:assert/strict');
const path = require('node:path');
const vm = require('node:vm');

const OUT = path.join(__dirname, 'new-defaults-out');
const fresh = (file) => {
  for (const key of Object.keys(require.cache)) if (key.startsWith(OUT)) delete require.cache[key];
  return require(path.join(OUT, file));
};

/** A browser's storage, and a document to write onto. */
const stored = new Map();
const install = (throws = false) => {
  global.window = {
    localStorage: {
      getItem: (k) => {
        if (throws) throw new Error('blocked');
        return stored.has(k) ? stored.get(k) : null;
      },
      setItem: (k, v) => stored.set(k, String(v)),
      removeItem: (k) => stored.delete(k),
    },
    addEventListener: () => {},
    removeEventListener: () => {},
  };
};
const root = () => ({ dataset: {}, style: { setProperty: () => {} } });

/**
 * What a head script wrote onto the document, run as the page would run it. `mixes`: the browser understands colour mixing (what
 * every material is made of); `contrast`: the system's contrast colours are on.
 */
function boot(script, throws = false, mixes = true, contrast = false) {
  const attrs = {};
  const page = {
    localStorage: {
      getItem: (k) => {
        if (throws) throw new Error('blocked');
        return stored.has(k) ? stored.get(k) : null;
      },
    },
    matchMedia: () => ({ matches: contrast }),
    CSS: { supports: () => mixes },
    document: { documentElement: { setAttribute: (k, v) => (attrs[k] = v), style: { setProperty: () => {} } } },
  };
  page.window = page;
  vm.runInNewContext(script, page);
  return attrs;
}

/* ------------------------------------------------------------------ 1. a browser with nothing stored */
// (2026-12-01, R1201-34; Luke: "identify these preferances and default them for all users", "The look only",
// "Everyone once"): the starting look was his, TIGERBREAD CRUMB, LIQUID GLASS and STARFIELDPLUS. The cursor stays PINK (not in "the look").
// And again 2026-12-25 (Luke, 2026-12-25: "make my accounts 'sweden' site preferances the default now"): OBSERVATORY, ORIGINAL,
// CYCLICAL OMEGA. The keys stay, so a look somebody picked is kept.
install();
{
  const theme = fresh('lib/ui/theme-slot.js');
  const cursor = fresh('lib/ui/cursor-slot.js');
  const backdrop = fresh('lib/ui/backdrop-slot.js');
  const constitution = fresh('lib/ui/constitution-slot.js');
  assert.equal(theme.FALLBACK_THEME.id, 'observatory', 'OBSERVATORY is the fallback');
  assert.equal(theme.THEMES[0].id, 'observatory', 'and first in the picker, so the list opens on what the site opens in');
  assert.equal(backdrop.DEFAULT_BACKDROP, 'cyclical', 'the default background is CYCLICAL OMEGA');
  assert.equal(backdrop.backdropState().id, 'cyclical');
  assert.equal(constitution.DEFAULT_CONSTITUTION, 'original', 'the default CONSTITUTION is ORIGINAL');
  const doc = root();
  backdrop.initBackdrop(doc);
  cursor.initCursor(doc);
  theme.initTheme(doc);
  assert.equal(doc.dataset.backdrop, 'cyclical');
  assert.equal(doc.dataset.cursor, 'pink', 'the default cursor is still PINK');
  assert.equal(doc.dataset.theme, 'observatory');
  assert.equal(boot(backdrop.backdropBootScript())['data-backdrop'], 'cyclical', 'boot: the background is written before the first paint');
  assert.equal(boot(cursor.cursorBootScript())['data-cursor'], 'pink', 'boot: the cursor is written before the first paint');
  assert.equal(boot(theme.themeBootScript())['data-theme'], 'observatory', 'boot: the theme is written before the first paint');
  assert.equal(boot(theme.themeBootScript())['data-scheme'], 'dark', 'boot: and its dark scheme');
  assert.equal(boot(constitution.constitutionBootScript(), false, true)['data-constitution'], 'original', 'boot: ORIGINAL before the first paint');
  assert.equal(boot(cursor.cursorBootScript(), true)['data-cursor'], 'pink', 'boot: storage that throws still gets PINK');
  assert.equal(boot(backdrop.backdropBootScript(), true)['data-backdrop'], 'cyclical', 'boot: and CYCLICAL OMEGA');
  assert.equal(boot(constitution.constitutionBootScript(), true, true)['data-constitution'], 'original', 'boot: and ORIGINAL');
  console.log('  ok    nothing stored: CYCLICAL OMEGA, OBSERVATORY, ORIGINAL, PINK, in the stores and in the head scripts');
}

/* ------------------------------------------------------------------ 1b. a browser that can't wear glass */
// The plan (R1201-34, point 3): what a browser that can't wear a material shows is ORIGINAL (the
// system's contrast colours on, or no colour mixing): the starting look must never leave such a browser on half a material.
{
  const constitution = fresh('lib/ui/constitution-slot.js');
  assert.equal(boot(constitution.constitutionBootScript(), false, false)['data-constitution'], 'original', 'boot: no colour mixing, nothing stored: ORIGINAL');
  assert.equal(boot(constitution.constitutionBootScript(), true, false)['data-constitution'], 'original', 'boot: and with storage that throws');
  assert.equal(boot(constitution.constitutionBootScript(), false, true, true)['data-constitution'], 'original', 'boot: a contrast theme on: ORIGINAL');
  stored.set('debaser.site.constitution.v2', 'bevel');
  assert.equal(boot(constitution.constitutionBootScript(), false, false)['data-constitution'], 'original', 'boot: a stored choice it can\'t wear: ORIGINAL');
  stored.delete('debaser.site.constitution.v2');
  global.window.CSS = { supports: () => false };
  assert.equal(constitution.wornConstitution('glass'), 'original', 'worn: glass it can\'t wear is ORIGINAL');
  global.window.CSS = { supports: () => true };
  assert.equal(constitution.wornConstitution('glass'), 'glass', 'worn: a browser that can, wears glass');
  delete global.window.CSS;
  console.log('  ok    a browser that can\'t wear glass shows ORIGINAL, in the head script and on the page');
}

/* ------------------------------------------------------------------ 2. "reset everyone" */
// Updated on purpose 2026-12-01 (R1201-34, "Everyone once"): the reset is the three keys going to `theme.v3`, `constitution.v2` and
// `backdrop.v3`; the choices held under the keys before (and the `.v1` ones of 2026-11-16) are left behind, unread.
stored.clear();
stored.set('debaser.site.backdrop.v1', 'tile');
stored.set('debaser.site.theme.v1', 'default');
stored.set('debaser.site.backdrop.v2', 'mystify');
stored.set('debaser.site.theme.v2', 'dark');
stored.set('debaser.site.constitution.v1', 'bevel');
stored.set('debaser.site.cursor.v1', 'white');
stored.set('debaser-modules', JSON.stringify({ on: { docs: true, web: false }, colours: { forum: 'violet' } }));
{
  const theme = fresh('lib/ui/theme-slot.js');
  const cursor = fresh('lib/ui/cursor-slot.js');
  const backdrop = fresh('lib/ui/backdrop-slot.js');
  const constitution = fresh('lib/ui/constitution-slot.js');
  const doc = root();
  backdrop.initBackdrop(doc);
  cursor.initCursor(doc);
  theme.initTheme(doc);
  assert.equal(doc.dataset.backdrop, 'cyclical', 'a browser that chose MYSTIFY is moved to CYCLICAL OMEGA, once');
  assert.equal(doc.dataset.cursor, 'pink', 'a browser that chose WHITE before 2026-11-16 is still on PINK');
  assert.equal(doc.dataset.theme, 'observatory', 'a browser that chose NIGROSINE is moved to OBSERVATORY, once');
  assert.equal(boot(backdrop.backdropBootScript())['data-backdrop'], 'cyclical', 'boot: the old background choice is not read');
  assert.equal(boot(cursor.cursorBootScript())['data-cursor'], 'pink', 'boot: the old cursor choice is not read');
  assert.equal(boot(theme.themeBootScript())['data-theme'], 'observatory', 'boot: the old theme choice is not read');
  assert.equal(boot(constitution.constitutionBootScript(), false, true)['data-constitution'], 'original', 'boot: the old CONSTITUTION choice is not read');
  // And they can choose again, once: the choice is kept under the new key.
  backdrop.setBackdrop('tile');
  cursor.setCursor('white');
  theme.setTheme('default');
  constitution.setConstitution('bevel');
  assert.equal(stored.get('debaser.site.backdrop.v3'), 'tile');
  assert.equal(stored.get('debaser.site.cursor.v2'), 'white');
  assert.equal(stored.get('debaser.site.theme.v3'), 'default');
  assert.equal(stored.get('debaser.site.constitution.v2'), 'bevel');
  assert.equal(boot(backdrop.backdropBootScript())['data-backdrop'], 'tile', 'a choice made after the reset is kept');
  assert.equal(boot(cursor.cursorBootScript())['data-cursor'], 'white');
  assert.equal(boot(theme.themeBootScript())['data-theme'], 'default');
  assert.equal(boot(constitution.constitutionBootScript(), false, true)['data-constitution'], 'bevel');
  console.log('  ok    old choices (MYSTIFY, NIGROSINE, BEVEL; TILE, WHITE, ticked DOCS before) are reset once, and new choices stick');
}

/* ------------------------------------------------------------------ 2b. the account follows, once */
{
  const bus = fresh('lib/settings/settings-bus.js');
  const rules = fresh('lib/settings/settings-rules.js');
  assert.equal(bus.SYNCED_KEYS.theme3, 'debaser.site.theme.v3', 'the account carries the theme under a new name');
  assert.equal(bus.SYNCED_KEYS.constitution2, 'debaser.site.constitution.v2');
  assert.equal(bus.SYNCED_KEYS.backdrop3, 'debaser.site.backdrop.v3');
  for (const old of ['theme', 'constitution', 'backdrop']) assert.equal(bus.SYNCED_KEYS[old], undefined, `the old name "${old}" is gone`);
  const parsed = rules.parseAccountSettings({ keys: { theme: 'dark', constitution: 'bevel', backdrop: 'mystify', theme3: 'sherbet-pink' } });
  assert.deepEqual(parsed.keys, { theme3: 'sherbet-pink' }, 'an account row\'s old choices are left as they lie, unread; a new one is read');
  // The background's own account row (user_aquarium): its choice is read only from a row written after the reset (v 2). Its
  // STARFIELDPLUS numbers and every other background's are never touched (the coordinator: "It never drops or rewrites anyone's
  // saved STARFIELDPLUS numbers").
  const store = fresh('lib/backdrops/store.js');
  const old = store.parseSavedBackdrops({ v: 1, backdrop: 'mystify', scenes: { starfieldplus: { drift: 76 } } });
  // Unread, the browser's own choice stands (TILE here: section 2 chose it on this browser).
  assert.notEqual(old.backdrop, 'mystify', 'a row from before the reset: its background choice is not read');
  assert.equal(old.backdrop, fresh('lib/ui/backdrop-slot.js').backdropState().id, "and this browser's own choice stands");
  assert.equal(old.scenes.starfieldplus.values.drift, 76, 'and its STARFIELDPLUS numbers are kept');
  assert.equal(store.parseSavedBackdrops({ v: 2, backdrop: 'mystify' }).backdrop, 'mystify', 'a row from after it: read');
  assert.equal(store.rowObject(old).v, 2, 'a save writes the new row');
  console.log('  ok    the account: the three choices under new names, old rows left unread, STARFIELDPLUS numbers kept');
}
{
  const modules = fresh('lib/ui/modules-slot.js');
  assert.deepEqual(modules.modulesState(), { on: {}, colours: {} }, 'the old modules copy is not read: no ticks, no colours');
  modules.setModuleChoices({ on: { docs: true }, colours: { forum: 'violet' } });
  assert.ok(stored.has('debaser-modules-v3'), 'a choice made after the reset is kept under the new key');
  assert.deepEqual(fresh('lib/ui/modules-slot.js').modulesState(), { on: { docs: true }, colours: { forum: 'violet' } }, 'and read back');
  console.log('  ok    the old modules copy is reset; a new choice is kept under debaser-modules-v3');
}

/* ------------------------------------------------------------------ 3 and 4. the bar */
{
  const M = fresh('lib/ui/modules.js');
  const { THEMES } = fresh('lib/ui/themes.js');
  const { contrastRatio } = fresh('lib/ui/colour.js');
  const choices = M.NO_CHOICES;
  const startOn = M.MODULES.filter((module) => M.moduleIsOn(module, choices)).map((module) => module.label);
  // (2026-11-20) COMIC joined the first visit's bar (SPEC-comic.md, Luke's answer 1A). Updated on purpose 2026-11-21 (Luke: "make comic
  // no longer always on"): it starts off again.
  // Updated on purpose 2026-12-25 (Luke, 2026-12-25: "make my accounts 'sweden' site preferances the default now"): his bar, FORUM off.
  assert.deepEqual(startOn, ['PROJECTS', 'MEDIA', 'DOCS', 'STREAM', 'ANIMATE', 'MODULOS'], "a first visit: Sweden's bar, MODULOS at the end");
  assert.equal(M.MODULES[M.MODULES.length - 1].key, 'modules', 'MODULOS is last');
  const colourOf = (label) => M.moduleColour(M.MODULES.find((module) => module.label === label), choices);
  assert.deepEqual([colourOf('FORUM'), colourOf('MEDIA'), colourOf('STREAM')], ['emerald', 'teal', 'rose'], 'green, light blue, reddish pink: the hover colours "Good morning" chose');
  assert.equal(colourOf('DOCS'), undefined, 'DOCS has no colour of its own');
  assert.equal(M.moduleColour(M.MODULES.find((module) => module.label === 'FORUM'), { on: {}, colours: { forum: 'violet' } }), 'violet', 'a pick still wins');
  let checked = 0;
  for (const theme of THEMES) {
    const bar = theme.tokens['sun-pale'];
    for (const module of M.MODULES) {
      const ink = M.moduleHoverInk(module, choices, bar);
      assert.match(ink, /^#[0-9a-f]{6}$/i, `${module.label} on ${theme.id} hovers a colour`);
      assert.ok(contrastRatio(ink, bar) >= 4.5, `${module.label} on ${theme.id}: hover word ${ink} reads on the bar at ${contrastRatio(ink, bar).toFixed(2)}:1`);
      checked += 1;
    }
  }
  console.log(`  ok    the starting bar and its three colours; every key's hover word (${checked} of them, every theme) reads 4.5:1 on the bar`);
}

/* ------------------------------------------------------------------ 5. privacy */
{
  const { DEFAULT_VISIBILITY } = fresh('lib/profile/visibility.js');
  const on = Object.entries(DEFAULT_VISIBILITY).filter(([, value]) => value).map(([key]) => key).sort();
  assert.deepEqual(on, ['roomChatOnDiscuss', 'showListening', 'showOnline', 'showProfileComments'], 'a new profile: comments, listening, the lamp and room chat on DISCUSS; the rest off');
  console.log('  ok    a new profile starts with profile comments and listening on');
}
console.log('PASS check-new-defaults');
