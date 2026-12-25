/*
 * PROFILE PAGES push 3, "Whose look" (SPEC-profile-pages.md, part 2; R1205-11). What it proves, without a browser:
 *   1. a stored look is read back part by part, and anything this site does not have is not worn;
 *   2. the LOOK tab's unsaved-work rule;
 *   3. WORN, NOT SAVED: wearing a profile owner's theme, material, background and knobs puts them on the document and in
 *      what the backgrounds draw, while the viewer's own saved choices, this browser's storage, the account's settings
 *      and the backgrounds' save are untouched, and taking the look off puts the viewer's own back; a choice of the
 *      viewer's own ends the wearing;
 *   4. the source: nothing that wears a look imports a writer of the viewer's settings.
 *
 *   npx tsc app/lib/profile/look.ts app/lib/profile/unsaved-changes.ts app/lib/profile/layout.ts app/lib/ui/theme-slot.ts app/lib/ui/constitution-slot.ts app/lib/ui/backdrop-slot.ts app/lib/backdrops/store.ts app/lib/backdrops/theme.ts app/lib/settings/settings-bus.ts --outDir Temp/look-out --module commonjs --target es2020 --moduleResolution node --skipLibCheck --esModuleInterop --strict
 *   node Temp/check-profile-look.cjs
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const OUT = path.join(process.cwd(), 'Temp', 'look-out');
const from = (file) => path.join(OUT, file);

// ---- a stand-in browser: storage that records every write, a document root, timers counted ---------------------------
const stored = new Map();
const writes = [];
const localStorage = {
  getItem: (key) => (stored.has(key) ? stored.get(key) : null),
  setItem: (key, value) => {
    writes.push(key);
    stored.set(key, String(value));
  },
  removeItem: (key) => {
    writes.push(key);
    stored.delete(key);
  },
};
const media = () => ({ matches: false, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} });
global.window = { localStorage, matchMedia: media, addEventListener() {}, removeEventListener() {}, setTimeout, clearTimeout };
global.localStorage = localStorage;
global.CSS = { supports: () => true };
global.window.CSS = global.CSS;
const root = {
  dataset: {},
  style: { setProperty() {}, removeProperty() {}, colorScheme: '' },
  setAttribute(name, value) {
    if (name.startsWith('data-')) this.dataset[name.slice(5).replace(/-(\w)/g, (_, c) => c.toUpperCase())] = String(value);
  },
  removeAttribute(name) {
    if (name.startsWith('data-')) delete this.dataset[name.slice(5).replace(/-(\w)/g, (_, c) => c.toUpperCase())];
  },
};
global.document = { documentElement: root, addEventListener() {}, removeEventListener() {} };
let timers = 0;
const realSetTimeout = global.setTimeout;
global.setTimeout = (fn, ms, ...rest) => {
  timers += 1;
  return realSetTimeout(fn, ms, ...rest);
};
global.window.setTimeout = global.setTimeout;

let passed = 0;
function step(name, fn) {
  fn();
  passed += 1;
  console.log(`  ok   ${name}`);
}

const { THEMES } = require(from('ui/themes.js'));
// The viewer's own choices, in this browser before anything loads.
const OWN = { theme: THEMES[0].id, material: 'glass', backdrop: 'sand' };
const WORN = { theme: THEMES[1].id, material: 'riso', backdrop: 'mystify' };
// This viewer has APPLY THEME TO BACKDROPS ticked (it comes unticked since 2026-12-25), so a worn background wears the owner's theme.
stored.set('debaser.backdrop.apply-theme.v1', 'on');
stored.set('debaser.site.theme.v3', OWN.theme);
stored.set('debaser.site.constitution.v2', OWN.material);
stored.set('debaser.site.backdrop.v3', OWN.backdrop);

const look = require(from('profile/look.js'));
const unsaved = require(from('profile/unsaved-changes.js'));
const { lookSaveProblem } = require(from('profile/layout.js'));
const bus = require(from('settings/settings-bus.js'));
const theme = require(from('ui/theme-slot.js'));
const material = require(from('ui/constitution-slot.js'));
const backdrop = require(from('ui/backdrop-slot.js'));
const scenes = require(from('backdrops/store.js'));
const drawn = require(from('backdrops/theme.js'));
const { backdropDef } = require(from('backdrops/registry.js'));

console.log('1. a stored look, read back');
const mystify = backdropDef('mystify');
const someKnob = mystify.knobs.find((knob) => knob.kind === 'range');
step('a whole look reads back as its parts, knobs through the background\'s own checks', () => {
  const parts = look.parseLook({ v: 1, theme: WORN.theme, constitution: WORN.material, backdrop: WORN.backdrop, values: { [someKnob.key]: someKnob.max + 1000, nonsense: 1 } });
  assert.equal(parts.theme, WORN.theme);
  assert.equal(parts.constitution, WORN.material);
  assert.equal(parts.backdrop, WORN.backdrop);
  assert.equal(parts.values[someKnob.key], someKnob.max, 'clamped');
  assert.equal('nonsense' in parts.values, false, 'unknown knob dropped');
});
step('a part this site does not have is not worn; the rest still is', () => {
  const parts = look.parseLook({ v: 1, theme: 'no-such-theme', constitution: WORN.material, backdrop: 'no-such-sea' });
  assert.deepEqual(parts, { theme: null, constitution: WORN.material, backdrop: null, values: null });
});
step('nothing to wear reads as no look', () => {
  for (const raw of [null, undefined, 'riso', [], {}, { v: 2, theme: WORN.theme }, { v: 1, theme: 'x', constitution: 'y', backdrop: 'z' }]) assert.equal(look.parseLook(raw), null, JSON.stringify(raw));
});
step('every background\'s look, with all its knobs, saves under the 3 KB rule', () => {
  for (const each of backdrop.BACKDROPS) {
    const def = backdropDef(each.id);
    const saved = look.storedLook(WORN.theme, WORN.material, each.id, def === null ? null : def.defaults);
    assert.equal(lookSaveProblem(saved), undefined, each.id);
    assert.deepEqual(look.parseLook(saved)?.backdrop, each.id);
  }
});
step('the viewer\'s choice is THEIR LOOK unless it says MY LOOK, and follows the account', () => {
  assert.equal(look.lookChoiceFrom(null), 'theirs');
  assert.equal(look.lookChoiceFrom('junk'), 'theirs');
  assert.equal(look.lookChoiceFrom('mine'), 'mine');
  assert.equal(bus.SYNCED_KEYS.profileLook, look.LOOK_CHOICE_KEY);
});

console.log('2. the LOOK tab\'s unsaved work');
const savedLook = look.storedLook(WORN.theme, WORN.material, 'tile', null);
step('untouched, or the same as stored, is not a change; a different pick is, on the LOOK tab', () => {
  assert.equal(unsaved.lookIsUnsaved(savedLook, null), null);
  assert.equal(unsaved.lookIsUnsaved(savedLook, { ...savedLook }), null);
  const change = unsaved.lookIsUnsaved(savedLook, { ...savedLook, constitution: 'bevel' });
  assert.equal(change?.tab, 'look');
  assert.ok(unsaved.lookIsUnsaved(null, savedLook), 'a first look is a change');
});

// Signed in (the mock account store), so the backgrounds' account save is live: a save planted in wearing would set its timer.
(async () => {
await scenes.setBackdropAccount('viewer-look-check');
console.log('3. worn, not saved');
theme.initTheme(root);
material.initConstitution(root);
backdrop.initBackdrop(root);
const settingChanges = [];
bus.onSettingChanged((name) => settingChanges.push(name));
const wornValues = { ...mystify.defaults, [someKnob.key]: someKnob.min };
const ownMystify = scenes.savedBackdropValues('mystify');
let themeWakes = 0;
let backdropWakes = 0;
let sceneWakes = 0;
theme.subscribeToTheme(() => (themeWakes += 1));
backdrop.subscribeToBackdrop(() => (backdropWakes += 1));
scenes.subscribeToBackdropScenes(() => (sceneWakes += 1));
const storageBefore = JSON.stringify([...stored]);
const writesBefore = writes.length;
const timersBefore = timers;

step('the viewer\'s own look is on the document to begin with', () => {
  assert.equal(root.dataset.theme, OWN.theme);
  assert.equal(root.dataset.constitution, OWN.material);
  assert.equal(root.dataset.backdrop, OWN.backdrop);
});

theme.wearTheme(WORN.theme);
material.wearConstitution(WORN.material);
backdrop.wearBackdrop(WORN.backdrop);
scenes.wearBackdropValues('mystify', wornValues);

step('worn: the document wears the owner\'s theme, material and background', () => {
  assert.equal(root.dataset.theme, WORN.theme);
  assert.equal(root.dataset.constitution, WORN.material);
  assert.equal(root.dataset.backdrop, WORN.backdrop);
});
step('worn: the backgrounds draw it (their background, their knobs, coloured by their theme)', () => {
  assert.equal(backdrop.backdropState().id, WORN.backdrop);
  assert.deepEqual(scenes.backdropValues('mystify'), wornValues);
  assert.equal(drawn.currentThemeId(), WORN.theme);
  assert.ok(themeWakes > 0 && backdropWakes > 0 && sceneWakes > 0, `woken: theme ${themeWakes}, background ${backdropWakes}, knobs ${sceneWakes}`);
});
step('worn: the viewer\'s own saved choices are untouched', () => {
  assert.equal(theme.themeState().id, OWN.theme);
  assert.equal(material.constitutionState().id, OWN.material);
  assert.equal(backdrop.savedBackdropState().id, OWN.backdrop);
  assert.deepEqual(scenes.savedBackdropValues('mystify'), ownMystify);
});
step('worn: nothing written to storage, nothing sent to the account, no background save scheduled', () => {
  assert.equal(JSON.stringify([...stored]), storageBefore);
  assert.deepEqual(writes.slice(writesBefore), []);
  assert.deepEqual(settingChanges, []);
  assert.equal(timers - timersBefore, 0, 'a timer was set (the backgrounds\' save is a timer)');
});

theme.wearTheme(null);
material.wearConstitution(null);
backdrop.wearBackdrop(null);
scenes.wearBackdropValues(null, null);

step('taken off: the viewer\'s own look is back, and still nothing was saved', () => {
  assert.equal(root.dataset.theme, OWN.theme);
  assert.equal(root.dataset.constitution, OWN.material);
  assert.equal(root.dataset.backdrop, OWN.backdrop);
  assert.equal(backdrop.backdropState().id, OWN.backdrop);
  assert.deepEqual(scenes.backdropValues('mystify'), ownMystify);
  assert.equal(drawn.currentThemeId(), OWN.theme);
  assert.equal(JSON.stringify([...stored]), storageBefore);
  assert.deepEqual(settingChanges, []);
  assert.equal(timers - timersBefore, 0);
});

// The account's own backgrounds arriving while a look is worn (a sign-in finishing on a profile, a second account on this
// browser): the viewer's saved background changes underneath, the worn one stays on screen.
theme.wearTheme(WORN.theme);
backdrop.wearBackdrop(WORN.backdrop);
scenes.wearBackdropValues('mystify', wornValues);
stored.set('debaser.aquarium.mock.v1', JSON.stringify({ 'viewer-two': { v: 2, backdrop: 'sand' } }));
await scenes.setBackdropAccount('viewer-two');
step('the account\'s backgrounds arriving while worn change the saved one underneath, never the worn one', () => {
  assert.equal(backdrop.savedBackdropState().id, 'sand');
  assert.equal(backdrop.backdropState().id, WORN.backdrop);
  assert.equal(root.dataset.backdrop, WORN.backdrop);
  assert.deepEqual(scenes.backdropValues('mystify'), wornValues);
  assert.equal(root.dataset.theme, WORN.theme);
});

// Knobs after the wearing ends by the viewer's own background press, and a worn background that came without knobs.
backdrop.setBackdrop('mystify');
const turned = { ...scenes.savedBackdropValues('mystify'), [someKnob.key]: wornValues[someKnob.key] };
scenes.setBackdropValues('mystify', turned);
step('once the viewer\'s own press ended the wearing, a knob turned to what the owner had is still the viewer\'s own', () => {
  assert.equal(backdrop.backdropState(), backdrop.savedBackdropState());
  assert.equal(scenes.savedBackdropValues('mystify')[someKnob.key], wornValues[someKnob.key]);
  assert.equal(scenes.backdropValues('mystify')[someKnob.key], wornValues[someKnob.key]);
});
backdrop.wearBackdrop('fluid');
scenes.wearBackdropValues('fluid', null);
const fluidDef = backdropDef('fluid');
const fluidKnob = fluidDef.knobs.find((knob) => knob.kind === 'range');
const fluidOwn = scenes.savedBackdropValues('fluid');
scenes.setBackdropValues('fluid', { ...fluidOwn, [fluidKnob.key]: fluidOwn[fluidKnob.key] === fluidKnob.min ? fluidKnob.max : fluidKnob.min });
step('a knob turned on a background worn without knobs ends the wearing, so the viewer sees what they turned', () => {
  assert.equal(backdrop.backdropState(), backdrop.savedBackdropState());
  assert.notEqual(scenes.savedBackdropValues('fluid')[fluidKnob.key], fluidOwn[fluidKnob.key]);
});

settingChanges.length = 0;
theme.setTheme(THEMES[2].id);
backdrop.setBackdrop('fluid');
step('a choice of the viewer\'s own ends the wearing (and is saved, as always)', () => {
  assert.equal(root.dataset.theme, THEMES[2].id);
  assert.equal(drawn.currentThemeId(), THEMES[2].id);
  assert.equal(root.dataset.backdrop, 'fluid');
  assert.equal(backdrop.backdropState().id, 'fluid');
  assert.deepEqual(settingChanges, ['theme3', 'backdrop3']);
});

console.log('4. the source');
const read = (file) => fs.readFileSync(path.join(process.cwd(), file), 'utf8');
const WRITERS = /\b(setTheme|setConstitution|setBackdrop|setBackdropValues|setBackdropLock|setBackdropSway)\b/;
step('nothing that wears a look or fills the LOOK tab imports a writer of the viewer\'s settings', () => {
  for (const file of ['app/lib/profile/borrowed-look.ts', 'app/lib/profile/look.ts', 'app/components/ProfileLookTab.tsx']) assert.doesNotMatch(read(file), WRITERS, file);
});
step('the profile page wears the look through the hook, and a blocked profile lends none', () => {
  const page = read('app/components/PublicProfileWindow.tsx');
  // Updated on purpose (R1205-11 push 3b, SPEC-profile-pages.md): until the window has read the profile itself it wears the
  // look the server read for the first paint; a blocked profile still lends none, first or after.
  // Updated on purpose (R1206-21): while the reader's blocks are unread the look waits unless this browser's kept list already clears the owner.
  assert.match(page, /const worn = read \? \(profile\.look \?\? null\) : firstLook;[\s\S]*useWearProfileLook\(blockedHere \|\| \(waiting && !clearBefore\) \? null : worn\)/);
});
step('the backgrounds\' save listens to the saved choice only, never to a worn one', () => {
  const store = read('app/lib/backdrops/store.ts');
  assert.match(store, /subscribeToSavedBackdrop\(\(\) => \{\s*if \(applying\) return;/);
});

step('the STARFIELDPLUS glow migration runs only when the store first reads the viewer\'s own copy, never from wearing', () => {
  const store = read('app/lib/backdrops/store.ts');
  // Its one caller is readBrowser, and readBrowser's one caller is the store's first load: nothing worn exists yet.
  assert.equal((store.match(/oldGlowDropped\(/g) ?? []).length, 2, 'oldGlowDropped: its definition and one call');
  assert.equal((store.match(/readBrowser\(/g) ?? []).length, 2, 'readBrowser: its definition and one call');
  assert.match(store, /createWindowSlot<Scenes>\(Object\.fromEntries\(BACKDROP_DEFS\.map\(\(def\) => \[def\.id, readBrowser\(def\)\]\)\)\)/);
  const wearing = store.slice(store.indexOf('export function wearBackdropValues'), store.indexOf('export function backdropValues'));
  assert.doesNotMatch(wearing, /localStorage|readBrowser|writeBrowser|saveSoon|setScene/);
});

console.log(`\ncheck-profile-look: passed. ${passed} checks.`);
process.exit(0);
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
