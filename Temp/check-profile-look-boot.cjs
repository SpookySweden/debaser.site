/*
 * check-profile-look-boot: the profile page's first-paint script (SPEC-profile-pages.md, push 3b,
 * app/lib/profile/look-boot.ts) and the page's server read of the look (app/lib/profile/look-server.ts).
 *
 * The script is run in a stand-in document: it must write exactly what the theme slot's own writer (`applyTheme`) writes
 * for the owner's theme, the owner's material with the same can't-wear-a-material fallback as the site's boot script,
 * the owner's background, and the first-paint mark; nothing at all for a MY LOOK viewer; no storage ever; and no script
 * at all for a stored look with nothing this site knows. Only checked values reach it, never text from the row.
 *
 * Steps: the runner reads `npx tsc ...` lines inside this comment block.
 *   npx tsc app/lib/profile/look-boot.ts app/lib/profile/look-server.ts app/lib/ui/theme-slot.ts --outDir Temp/look-boot-out --module commonjs --target es2020 --moduleResolution node --skipLibCheck --esModuleInterop --strict
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.join(__dirname, '..');
const OUT = path.join(__dirname, 'look-boot-out');
const code = (file) => fs.readFileSync(path.join(ROOT, file), 'utf8');

let passed = 0;
function step(what, run) {
  run();
  passed += 1;
  console.log(`  ok   ${what}`);
}

// theme-slot reads `window` when its module loads in places; give it a bare one, as check-profile-look does.
global.window = global.window ?? { localStorage: { getItem: () => null, setItem: () => undefined }, addEventListener() {}, removeEventListener() {} };

const { profileLookBootScript } = require(path.join(OUT, 'profile', 'look-boot.js'));
const { serverProfileLook } = require(path.join(OUT, 'profile', 'look-server.js'));
const { LOOK_BOOT_MARK, LOOK_CHOICE_KEY } = require(path.join(OUT, 'profile', 'look.js'));
const { THEMES, THEME_TOKEN_NAMES } = require(path.join(OUT, 'ui', 'themes.js'));
const { CONTRAST_QUERY, PLAIN_CONSTITUTION } = require(path.join(OUT, 'ui', 'constitution-slot.js'));
const { applyTheme } = require(path.join(OUT, 'ui', 'theme-slot.js'));
const { BLOCKED_MEMORY_KEY } = require(path.join(OUT, 'moderation', 'blocked-memory.js'));

/** A stand-in `<html>`: attributes, inline style properties, `colorScheme`, and `dataset` the way `applyTheme` uses it. */
function standInRoot(start = {}) {
  const attrs = new Map(Object.entries(start));
  const props = new Map();
  const toAttr = (key) => `data-${key.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)}`;
  const dataset = new Proxy({}, {
    get: (_, key) => attrs.get(toAttr(String(key))),
    set: (_, key, value) => (attrs.set(toAttr(String(key)), String(value)), true),
    deleteProperty: (_, key) => (attrs.delete(toAttr(String(key))), true),
  });
  return {
    attrs,
    props,
    dataset,
    setAttribute: (key, value) => attrs.set(key, String(value)),
    removeAttribute: (key) => attrs.delete(key),
    hasAttribute: (key) => attrs.has(key),
    style: { colorScheme: '', setProperty: (key, value) => props.set(key, value) },
  };
}

/** Runs a first-paint script in a stand-in page; returns what it did to `<html>` and to storage. */
function runBoot(script, { stored = null, blockedMemory = null, storageThrows = false, forced = false, mix = true, mediaThrows = false, start = { 'data-theme': 'viewers', 'data-tile': 'crackle' } } = {}) {
  const root = standInRoot(start);
  const writes = [];
  const localStorage = {
    getItem: (key) => {
      if (storageThrows) throw new Error('storage blocked');
      if (key === BLOCKED_MEMORY_KEY) return blockedMemory;
      return key === LOOK_CHOICE_KEY ? stored : null;
    },
    setItem: (key, value) => writes.push([key, value]),
    removeItem: (key) => writes.push([key, null]),
    clear: () => writes.push(['(all)', null]),
  };
  const matchMedia = (query) => {
    if (mediaThrows) throw new Error('no media queries');
    return { matches: forced && query === CONTRAST_QUERY };
  };
  const CSS = { supports: () => mix };
  const sandbox = { document: { documentElement: root }, localStorage, matchMedia, CSS };
  sandbox.window = sandbox;
  vm.runInNewContext(script, sandbox);
  return { root, writes };
}

const withTile = THEMES.find((theme) => theme.tile);
const withoutTile = THEMES.find((theme) => !theme.tile && theme.id !== withTile.id);
const look = (theme, constitution = 'riso', backdrop = 'fluid') => ({ v: 1, theme, constitution, backdrop });

step('the owner\'s theme: every token, the theme, scheme and colour scheme, exactly what the theme slot writes', () => {
  for (const theme of [withTile, withoutTile]) {
    const { root } = runBoot(profileLookBootScript(look(theme.id)));
    const slot = standInRoot({ 'data-theme': 'viewers', 'data-tile': 'crackle' });
    applyTheme(theme, slot);
    assert.equal(root.props.size, THEME_TOKEN_NAMES.length, `${theme.id}: every token written`);
    assert.deepEqual([...root.props].sort(), [...slot.props].sort(), `${theme.id}: the same tokens as applyTheme`);
    for (const key of ['data-theme', 'data-scheme', 'data-tile']) assert.equal(root.attrs.get(key), slot.attrs.get(key), `${theme.id}: ${key}`);
    assert.equal(root.style.colorScheme, slot.style.colorScheme, `${theme.id}: colorScheme`);
  }
});

step('a theme with no tile takes the viewer\'s tile away, as the theme slot does', () => {
  const { root } = runBoot(profileLookBootScript(look(withoutTile.id)));
  assert.equal(root.attrs.has('data-tile'), false);
});

step('the owner\'s material and background, and the first-paint mark', () => {
  const { root } = runBoot(profileLookBootScript(look(withTile.id, 'riso', 'fluid')));
  assert.equal(root.attrs.get('data-constitution'), 'riso');
  assert.equal(root.attrs.get('data-backdrop'), 'fluid');
  assert.equal(root.attrs.get(LOOK_BOOT_MARK), '1');
});

step('a browser that can\'t wear a material gets ORIGINAL, as the site\'s own boot script decides', () => {
  for (const [why, options] of [['forced colours', { forced: true }], ['no colour mixing', { mix: false }], ['no media queries', { mediaThrows: true }]]) {
    const { root } = runBoot(profileLookBootScript(look(withTile.id, 'riso')), options);
    assert.equal(root.attrs.get('data-constitution'), PLAIN_CONSTITUTION, why);
  }
});

step('a MY LOOK viewer: nothing written at all', () => {
  const { root } = runBoot(profileLookBootScript(look(withTile.id)), { stored: 'mine' });
  assert.deepEqual([...root.attrs], [['data-theme', 'viewers'], ['data-tile', 'crackle']]);
  assert.equal(root.props.size, 0);
});

step('storage blocked: THEIR LOOK, the default, is worn', () => {
  const { root } = runBoot(profileLookBootScript(look(withTile.id)), { storageThrows: true });
  assert.equal(root.attrs.get('data-theme'), withTile.id);
});

step('the script writes no storage, whatever the case', () => {
  for (const options of [{}, { stored: 'mine' }, { stored: 'theirs' }, { forced: true }]) {
    assert.deepEqual(runBoot(profileLookBootScript(look(withTile.id)), options).writes, []);
  }
});

step('a look with only some parts known writes only those', () => {
  const { root } = runBoot(profileLookBootScript({ v: 1, theme: 'gone-theme', constitution: 'gone', backdrop: 'sand' }));
  assert.equal(root.props.size, 0);
  assert.equal(root.attrs.get('data-theme'), 'viewers');
  assert.equal(root.attrs.has('data-constitution'), false);
  assert.equal(root.attrs.get('data-backdrop'), 'sand');
});

step('R1206-21: a reader this browser remembers blocking the owner gets nothing put on, not even for a frame', () => {
  const memory = (ids) => JSON.stringify({ me: 'reader', ids });
  const blocked = runBoot(profileLookBootScript(look(withTile.id, 'riso', 'fluid'), 'blocks-other'), { blockedMemory: memory(['someone', 'blocks-other']) });
  assert.equal(blocked.root.attrs.get('data-theme'), 'viewers', 'the viewer\'s own theme stays');
  assert.equal(blocked.root.attrs.has('data-backdrop'), false);
  assert.equal(blocked.root.attrs.has(LOOK_BOOT_MARK), false);
  assert.equal(blocked.root.props.size, 0);
  assert.deepEqual(blocked.writes, []);
  // Somebody else blocked, no memory, a broken memory, storage blocked: the owner's look goes on as before.
  for (const options of [{ blockedMemory: memory(['someone']) }, {}, { blockedMemory: '{not json' }, { blockedMemory: '{"ids":"blocks-other"}' }, { storageThrows: true }]) {
    const { root } = runBoot(profileLookBootScript(look(withTile.id, 'riso', 'fluid'), 'blocks-other'), options);
    assert.equal(root.attrs.get('data-theme'), withTile.id, JSON.stringify(options));
    assert.equal(root.attrs.get(LOOK_BOOT_MARK), '1', JSON.stringify(options));
  }
  // An id that is not plainly an id never reaches the script: no first paint at all.
  for (const id of ['</script><script>alert(1)</script>', '', 'a"b', 'x'.repeat(65)]) assert.equal(profileLookBootScript(look(withTile.id), id), null, id);
  assert.match(code('app/profile/[userId]/page.tsx'), /profileLookBootScript\(look, id\)/, 'the page hands the script the owner\'s id');
});

step('nothing to put on: no script at all', () => {
  for (const raw of [null, undefined, 'look', 3, [], {}, { v: 2, theme: withTile.id }, { v: 1 }, { v: 1, theme: 'nope', constitution: 'nope', backdrop: 'nope' }, { v: 1, theme: '</script><script>alert(1)</script>' }]) {
    assert.equal(profileLookBootScript(raw), null, JSON.stringify(raw));
  }
});

step('only checked values reach the script, never text from the row', () => {
  const script = profileLookBootScript({ ...look(withTile.id), note: '</script><script>alert(1)</script>', values: { x: '</script>' } });
  assert.ok(!/<\/script|alert/i.test(script), script.slice(0, 200));
});

const later = [];
later.push(async () => {
  delete process.env.NEXT_PUBLIC_PROFILE_DATA_SOURCE;
  assert.deepEqual(await serverProfileLook('blocks-other', JSON.stringify(look(withTile.id))), look(withTile.id));
  for (const asked of ['not json', ['a', 'b'], 'x'.repeat(4000), undefined, '']) assert.equal(await serverProfileLook('blocks-other', asked), null, String(asked).slice(0, 20));
  passed += 1;
  console.log('  ok   the server read: the mock-only ?look= seam reads JSON; anything odd is nothing');
});
later.push(async () => {
  // On supabase (the live site) the seam is ignored: an id that is no UUID asks nothing and answers nothing, the
  // ?look= value notwithstanding. (No database is reached: the UUID test comes first.)
  process.env.NEXT_PUBLIC_PROFILE_DATA_SOURCE = 'supabase';
  const got = await serverProfileLook('blocks-other', JSON.stringify(look(withTile.id)));
  delete process.env.NEXT_PUBLIC_PROFILE_DATA_SOURCE;
  assert.equal(got, null);
  passed += 1;
  console.log('  ok   on supabase the ?look= seam is ignored: only the stored row counts');
});

step('the page puts the script first, before the window, and hands the window the same look', () => {
  const page = code('app/profile/[userId]/page.tsx');
  const script = page.indexOf('dangerouslySetInnerHTML={{ __html: boot }}');
  assert.ok(script > 0 && script < page.indexOf('<SiteWindow'), 'the script comes before <SiteWindow>');
  assert.match(page, /<PublicProfileWindow userId=\{id\} firstLook=\{look\} \/>/);
  assert.match(page, /test seam for the\s*\n?\s*\/\/\s*mock data source only, IGNORED on supabase|IGNORED on supabase/);
});

step('the window wears the server\'s look until it has read the profile itself; the hook takes a first-paint look in quietly', () => {
  assert.match(code('app/components/PublicProfileWindow.tsx'), /useWearProfileLook\(blockedHere \? null : read \? \(profile\.look \?\? null\) : firstLook, blocksPending\)/);
  const hook = code('app/lib/profile/borrowed-look.ts');
  assert.match(hook, /useLayoutEffect\(\(\) => \{/, 'a layout effect: before ThemeHost and the backgrounds read the slots');
  assert.match(hook, /if \(booted\) put\(parts\);\s*else wearLook\(parts\);/, 'a look already on screen goes in without a cross-fade');
  assert.match(hook, /lookChoiceFrom\(storedChoice\(\)\) === 'theirs'/, 'the stored choice, not the hydrating default, decides');
});

later
  .reduce((chain, next) => chain.then(next), Promise.resolve())
  .then(() => console.log(`check-profile-look-boot: passed. ${passed} checks.`))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
