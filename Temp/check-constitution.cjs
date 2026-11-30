/**
 * CONSTITUTION, what the surfaces are made of (SPEC-constitution.md; Luke, 2026-11-30: "New setting in preferences above
 * themes. Called constitution ... at least 7 unique options. Themes apply to these as well as backgrounds.").
 *
 * Held here, by running the code:
 *   1. a browser with nothing stored is ORIGINAL, in the store, on <html> and in the boot script that paints first, also
 *      when storage throws, and an unknown stored id falls back to it;
 *   2. a choice is written onto <html>, remembered under its key, and handed to the account sync (`constitution` is a
 *      synced name), and the boot script of the next visit paints it;
 *   3. ORIGINAL can't move a pixel: every rule in `app/theme/constitution.css` sits under `html[data-constitution='<id>']`
 *      for an id the setting offers, and none is ORIGINAL's;
 *   4. the setting sits directly above THEME in PREFERENCES, offers every constitution, and its boot script is in <head>.
 *
 * Compiled fresh on every run:
 *   npx tsc app/lib/ui/constitution-slot.ts app/lib/settings/settings-bus.ts --rootDir app --outDir Temp/constitution-out --module commonjs --target es2020 --moduleResolution node --skipLibCheck --esModuleInterop
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const OUT = path.join(__dirname, 'constitution-out');
const fresh = (file) => {
  for (const key of Object.keys(require.cache)) if (key.startsWith(OUT)) delete require.cache[key];
  return require(path.join(OUT, file));
};

const stored = new Map();
const install = (throws = false) => {
  global.window = {
    localStorage: {
      getItem: (k) => {
        if (throws) throw new Error('blocked');
        return stored.has(k) ? stored.get(k) : null;
      },
      setItem: (k, v) => {
        if (throws) throw new Error('blocked');
        stored.set(k, String(v));
      },
      removeItem: (k) => stored.delete(k),
    },
    addEventListener: () => {},
    removeEventListener: () => {},
  };
};
const root = () => ({ dataset: {} });

function boot(script, throws = false) {
  const attrs = {};
  vm.runInNewContext(script, {
    localStorage: {
      getItem: (k) => {
        if (throws) throw new Error('blocked');
        return stored.has(k) ? stored.get(k) : null;
      },
    },
    document: { documentElement: { setAttribute: (k, v) => (attrs[k] = v) } },
  });
  return attrs['data-constitution'];
}

/* 1. nothing stored */
install();
{
  const c = fresh('lib/ui/constitution-slot.js');
  assert.equal(c.DEFAULT_CONSTITUTION, 'original', 'ORIGINAL is the default');
  assert.equal(c.CONSTITUTIONS[0].id, 'original', 'and the first option');
  assert.equal(c.CONSTITUTIONS[0].label, 'ORIGINAL');
  const doc = root();
  c.initConstitution(doc);
  assert.equal(doc.dataset.constitution, 'original', 'a new browser is ORIGINAL on <html>');
  assert.equal(boot(c.constitutionBootScript()), 'original', 'and in the boot script, before the first paint');
  assert.equal(boot(c.constitutionBootScript(), true), 'original', 'also when storage throws');
  stored.set('debaser.site.constitution.v1', 'no-such-material');
  assert.equal(boot(c.constitutionBootScript()), 'original', 'an unknown stored id paints ORIGINAL');
  c.initConstitution(doc);
  assert.equal(doc.dataset.constitution, 'original', 'and the store falls back to it too');
  stored.clear();
}

/* 2. a choice */
install();
{
  const bus = fresh('lib/settings/settings-bus.js');
  assert.equal(bus.SYNCED_KEYS.constitution, 'debaser.site.constitution.v1', 'the choice follows the account (no database change)');
  const c = require(path.join(OUT, 'lib/ui/constitution-slot.js'));
  const heard = [];
  const stop = bus.onSettingChanged((name) => heard.push(name));
  const doc = root();
  const dispose = c.initConstitution(doc);
  const other = c.CONSTITUTIONS.find((x) => x.id !== 'original');
  if (other !== undefined) {
    c.setConstitution(other.id);
    assert.equal(doc.dataset.constitution, other.id, 'a choice is written onto <html> at once');
    assert.equal(stored.get('debaser.site.constitution.v1'), other.id, 'and remembered');
    assert.deepEqual(heard, ['constitution'], 'and handed to the account sync');
    assert.equal(boot(c.constitutionBootScript()), other.id, 'the next visit paints it before the first paint');
    c.setConstitution('original');
    assert.equal(doc.dataset.constitution, 'original', 'and ORIGINAL can be picked back');
  } else {
    // Step 1 offers ORIGINAL only: pressing it again changes nothing and tells nobody...
    c.setConstitution('original');
    assert.deepEqual(heard, [], 'pressing the one already on is not a change');
    // ...and the write path is held with an id no row offers yet (plain JS: no type to refuse it).
    c.setConstitution('probe');
    assert.equal(doc.dataset.constitution, 'probe', 'a choice is written onto <html> at once');
    assert.equal(stored.get('debaser.site.constitution.v1'), 'probe', 'and remembered');
    assert.deepEqual(heard, ['constitution'], 'and handed to the account sync');
    assert.equal(boot(c.constitutionBootScript()), 'original', 'an id not offered still paints ORIGINAL on the next visit');
    c.setConstitution('original');
    stored.clear();
  }
  dispose();
  stop();
}

/* 3. ORIGINAL has no rule */
{
  const c = require(path.join(OUT, 'lib/ui/constitution-slot.js'));
  const offered = new Set(c.CONSTITUTIONS.map((x) => x.id));
  const css = fs.readFileSync('app/theme/constitution.css', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  // Every selector list before a `{` that is not an at-rule or a token block.
  const selectors = [];
  // Split a selector list at its top-level commas only (`:is(.frame, .key)` stays one selector).
  const splitTop = (list) => {
    const out = [];
    let depth = 0;
    let start = 0;
    for (let i = 0; i < list.length; i += 1) {
      if (list[i] === '(') depth += 1;
      else if (list[i] === ')') depth -= 1;
      else if (list[i] === ',' && depth === 0) {
        out.push(list.slice(start, i));
        start = i + 1;
      }
    }
    out.push(list.slice(start));
    return out.map((one) => one.trim()).filter((one) => one !== '');
  };
  for (const m of css.matchAll(/([^{};]+)\{/g)) {
    const head = m[1].trim();
    if (head === '') continue;
    // An @property would register a property for every page, ORIGINAL's too.
    assert.ok(!head.startsWith('@property'), `no @property in the materials: "${head}"`);
    if (head.startsWith('@')) continue;
    selectors.push(...splitTop(head));
  }
  for (const sel of selectors) {
    const id = /^html\[data-constitution='([a-z-]+)'\]/.exec(sel)?.[1];
    assert.ok(id !== undefined, `every rule is scoped to a constitution: "${sel}"`);
    assert.notEqual(id, 'original', 'and none is ORIGINAL, so the default changes nothing');
    assert.ok(offered.has(id), `"${id}" is a constitution the setting offers`);
  }
  assert.match(fs.readFileSync('app/globals.css', 'utf8'), /@import "\.\/theme\/constitution\.css";/, 'the materials are on the page');
  // Not a token file: `npm run tokens` still refuses a raw colour in it, so every colour comes from the theme.
  assert.ok(!fs.readFileSync('scripts/check-tokens.cjs', 'utf8').includes("'app/theme/constitution.css'"), 'and the token check still reads them for raw colours');
  console.log(`  rules      : ${selectors.length} selector(s), every one under a constitution other than ORIGINAL`);
}

/* 4. where the setting sits */
{
  const prefs = fs.readFileSync('app/components/PreferencesWindow.tsx', 'utf8');
  const body = prefs.slice(prefs.indexOf('export default function PreferencesWindow'));
  const constitution = body.indexOf('<ConstitutionChoice />');
  const theme = body.indexOf('<span>THEME</span>');
  assert.ok(constitution > 0 && theme > 0, 'both sections are in the window');
  assert.ok(constitution < theme, 'CONSTITUTION is drawn above THEME');
  // Between the two only THEME's own `<section ...>` opens: no other section and no other component in between.
  const between = body.slice(constitution + '<ConstitutionChoice />'.length, theme);
  assert.equal((between.match(/<section/g) ?? []).length, 1, 'directly above: no other section between them');
  assert.doesNotMatch(between.replace(/<section[^>]*>|<div[^>]*>|\{\/\*[\s\S]*?\*\/\}/g, ''), /<[A-Za-z]/, 'and nothing else drawn between them');
  assert.match(prefs, /CONSTITUTIONS\.map/, 'it offers every constitution');
  assert.match(fs.readFileSync('app/layout.tsx', 'utf8'), /<head>\s*<script dangerouslySetInnerHTML=\{\{ __html: [^}]*constitutionBootScript\(\)/, 'its boot script is in <head>');
  assert.match(fs.readFileSync('app/components/ThemeHost.tsx', 'utf8'), /initConstitution\(\)/, 'and the shell puts it on');
}

console.log('constitution: ORIGINAL by default and no rule of its own; a choice is on <html>, remembered and synced; the setting is above THEME');
