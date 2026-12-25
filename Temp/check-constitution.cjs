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
 *   npx tsc app/lib/ui/constitution-slot.ts app/lib/settings/settings-bus.ts app/lib/ui/themes.ts app/lib/ui/colour.ts app/lib/ui/glass.ts app/components/SpecimenConstitutions.tsx --rootDir app --outDir Temp/constitution-out --module commonjs --target es2020 --moduleResolution node --jsx react-jsx --skipLibCheck --esModuleInterop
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
/** What the fake browser answers (step 5's fallbacks): can it mix colours, is a contrast theme on. */
const browser = { mixes: true, contrast: false };
const asked = {
  CSS: { supports: (property, value) => property === 'color' && value.startsWith('color-mix(') && browser.mixes },
  matchMedia: (query) => ({ matches: query === '(forced-colors: active)' && browser.contrast, addEventListener() {}, removeEventListener() {} }),
};
const install = (throws = false) => {
  global.window = {
    ...asked,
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
  const context = {
    CSS: asked.CSS,
    matchMedia: asked.matchMedia,
    localStorage: {
      getItem: (k) => {
        if (throws) throw new Error('blocked');
        return stored.has(k) ? stored.get(k) : null;
      },
    },
    document: { documentElement: { setAttribute: (k, v) => (attrs[k] = v) } },
  };
  context.window = context;
  vm.runInNewContext(script, context);
  return attrs['data-constitution'];
}

/* 1. nothing stored */
install();
{
  const c = fresh('lib/ui/constitution-slot.js');
  // Updated on purpose 2026-12-01 (R1201-34; Luke: "default them for all users", "The look only", "Everyone once"): LIQUID GLASS
  // is the default; ORIGINAL stays the first option and what a browser that can't wear a material shows (section 7 below).
  assert.equal(c.DEFAULT_CONSTITUTION, 'original', 'ORIGINAL is the default (Sweden\'s preferences, 2026-12-25; LIQUID GLASS before)');
  assert.equal(c.PLAIN_CONSTITUTION, 'original', 'ORIGINAL is what a browser that can\'t wear one shows');
  assert.equal(c.CONSTITUTIONS[0].id, 'original', 'and the first option');
  assert.equal(c.CONSTITUTIONS[0].label, 'ORIGINAL');
  const doc = root();
  c.initConstitution(doc);
  assert.equal(doc.dataset.constitution, 'original', 'a new browser is ORIGINAL on <html>');
  assert.equal(boot(c.constitutionBootScript()), 'original', 'and in the boot script, before the first paint');
  assert.equal(boot(c.constitutionBootScript(), true), 'original', 'also when storage throws');
  stored.set('debaser.site.constitution.v2', 'no-such-material');
  assert.equal(boot(c.constitutionBootScript()), 'original', 'an unknown stored id paints the default');
  c.initConstitution(doc);
  assert.equal(doc.dataset.constitution, 'original', 'and the store falls back to it too');
  stored.clear();
}

/* 2. a choice */
install();
{
  const bus = fresh('lib/settings/settings-bus.js');
  assert.equal(bus.SYNCED_KEYS.constitution2, 'debaser.site.constitution.v2', 'the choice follows the account (no database change)');
  const c = require(path.join(OUT, 'lib/ui/constitution-slot.js'));
  const heard = [];
  const stop = bus.onSettingChanged((name) => heard.push(name));
  const doc = root();
  const dispose = c.initConstitution(doc);
  const other = c.CONSTITUTIONS.find((x) => x.id !== c.DEFAULT_CONSTITUTION && x.id !== 'original');
  if (other !== undefined) {
    c.setConstitution(other.id);
    assert.equal(doc.dataset.constitution, other.id, 'a choice is written onto <html> at once');
    assert.equal(stored.get('debaser.site.constitution.v2'), other.id, 'and remembered');
    assert.deepEqual(heard, ['constitution2'], 'and handed to the account sync');
    assert.equal(boot(c.constitutionBootScript()), other.id, 'the next visit paints it before the first paint');
    c.setConstitution('original');
    assert.equal(doc.dataset.constitution, 'original', 'and ORIGINAL can be picked back');
    // Back to the default (ORIGINAL since 2026-12-25), so the sections below start from a browser with nothing chosen.
    c.setConstitution(c.DEFAULT_CONSTITUTION);
    stored.clear();
  } else {
    // Step 1 offers ORIGINAL only: pressing it again changes nothing and tells nobody...
    c.setConstitution('original');
    assert.deepEqual(heard, [], 'pressing the one already on is not a change');
    // ...and the write path is held with an id no row offers yet (plain JS: no type to refuse it).
    c.setConstitution('probe');
    assert.equal(doc.dataset.constitution, 'probe', 'a choice is written onto <html> at once');
    assert.equal(stored.get('debaser.site.constitution.v2'), 'probe', 'and remembered');
    assert.deepEqual(heard, ['constitution2'], 'and handed to the account sync');
    assert.equal(boot(c.constitutionBootScript()), 'original', 'an id not offered still paints the default on the next visit');
    c.setConstitution('original');
    stored.clear();
  }
  dispose();
  stop();
}

/* 2b. EDITORIAL's solid default (Luke, 2026-12-22): <html> says whether a material was pressed, and one rule reads it. */
{
  stored.clear();
  install();
  const c = fresh('lib/ui/constitution-slot.js');
  const paint = () => {
    const attrs = {};
    const context = { CSS: asked.CSS, matchMedia: asked.matchMedia, localStorage: { getItem: (k) => (stored.has(k) ? stored.get(k) : null) }, document: { documentElement: { setAttribute: (k, v) => (attrs[k] = v) } } };
    context.window = context;
    vm.runInNewContext(c.constitutionBootScript(), context);
    return attrs;
  };
  assert.ok(!('data-constitution-chosen' in paint()), 'nothing stored: the first paint says nothing was chosen');
  const doc = root();
  const dispose = c.initConstitution(doc);
  assert.equal(doc.dataset.constitutionChosen, undefined, 'and so does the page');
  c.setConstitution(c.DEFAULT_CONSTITUTION);
  assert.equal(stored.get('debaser.site.constitution.v2'), c.DEFAULT_CONSTITUTION, 'pressing the default already worn keeps it as a choice');
  // Updated on purpose 2026-12-25: the default is ORIGINAL now, and the mark is about LIQUID GLASS.
  assert.equal(doc.dataset.constitutionChosen, undefined, 'and ORIGINAL chosen does not mark LIQUID GLASS as chosen');
  c.setConstitution('glass');
  assert.equal(doc.dataset.constitutionChosen, '', 'and <html> says so at once');
  assert.ok('data-constitution-chosen' in paint(), 'and before the first paint of the next visit');
  dispose();
  // Another material chosen is not LIQUID GLASS: a profile's borrowed glass stays solid for that reader.
  stored.set('debaser.site.constitution.v2', 'bevel');
  assert.ok(!('data-constitution-chosen' in paint()), 'a stored BEVEL does not mark LIQUID GLASS as chosen at the first paint');
  const other = fresh('lib/ui/constitution-slot.js');
  const page = root();
  const done = other.initConstitution(page);
  other.wearConstitution('glass');
  assert.equal(page.dataset.constitution, 'glass', 'a borrowed glass is worn');
  assert.equal(page.dataset.constitutionChosen, undefined, 'and it is not the reader\'s choice');
  done();
  stored.clear();
  fresh('lib/ui/constitution-slot.js'); // the sections below start from a store with nothing chosen
  const sheet = fs.readFileSync('app/theme/constitution.css', 'utf8');
  assert.match(sheet, /html\[data-constitution='glass'\]\[data-theme='editorial'\]:not\(\[data-constitution-chosen\]\) \{[^}]*--con-glass-fill: 100%; --con-glass-page: 100%;/, "EDITORIAL's unchosen glass is solid");
  console.log('  editorial  : solid until a material is pressed');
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

/* 5. the materials are safe to wear (step 2 on) */
{
  const c = require(path.join(OUT, 'lib/ui/constitution-slot.js'));
  const css = fs.readFileSync('app/theme/constitution.css', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  // Innermost rules only: a selector list and its declarations (rules inside @supports and @media included).
  const rules = [...css.matchAll(/([^{};]+)\{([^{}]*)\}/g)]
    .map((m) => ({ head: m[1].trim(), body: m[2] }))
    .filter((rule) => !rule.head.startsWith('@'));
  const styled = new Set();
  for (const { head, body } of rules) {
    const id = /^html\[data-constitution='([a-z-]+)'\]/.exec(head)?.[1];
    if (id !== undefined && /[a-z-]+\s*:/.test(body)) styled.add(id);
    // No backdrop blur in any material: over the site's moving backgrounds it is redrawn every frame (the gaming PC
    // dragged ARCADE at 30 frames a second with the floating windows frosted, 15 with the page window too, 60 without,
    // 2026-11-30), and on a surface itself it would also become the box every fixed menu inside it is placed in.
    assert.doesNotMatch(body, /(^|[\s;])(-webkit-)?backdrop-filter\s*:\s*(?!none)/, `no material blurs the background (dragging a window slows to half): "${head}"`);
    // The music bar is fixed already; any position here would take it out of its place at the foot of the screen.
    if (/data-surface='shell'/.test(head) && !/::(before|after)/.test(head)) {
      assert.doesNotMatch(body, /(^|[\s;])position\s*:/, 'nothing moves the music bar out of its place');
    }
    // The keyboard's ring is an outline (`KEY_FOCUS`, `.field:focus`): no material touches outlines, so every one
    // keeps the house's focus ring as it is (SPEC-constitution.md, "Focus rings stay visible on every material").
    assert.doesNotMatch(body, /(^|[\s;])outline(-[a-z]+)?\s*:/, `no material changes the focus ring: "${head}"`);
    // A material's own settings sit on <html>, where the box-level properties (`--frame-line`, `--key-fill`, set on each
    // box) are not: a setting that mixes one resolves to nothing there, and the shadow or border that uses it is dropped
    // whole (SOFT PLASTIC's rim and field edge, R1201-06). Those colours are mixed in the rule that styles the box.
    if (/^html\[data-constitution='[a-z-]+'\](\[[^\]]+\])*$/.test(head)) {
      for (const [, name, value] of body.matchAll(/(--con-[\w-]+)\s*:\s*([^;]+)/g)) {
        assert.doesNotMatch(value, /var\(--(frame-line|key-fill|frame-art)\b/, `${name} on <html> can't use a box's own colour: "${head}"`);
      }
    }
    // A bracket key (`.key` without a fill) is words in brackets: a material never gives it a background, which would
    // also beat its hover and focus colours (these rules are unlayered).
    if (/\.key(?![-\w])/.test(head)) assert.doesNotMatch(body, /(^|[\s;])background(-color)?\s*:/, `no background on a bracket key: "${head}"`);
    // A drawing filed for a panel or a field (`--frame-art`, the frame family's fifth layer) shows under every material:
    // a rule that repaints the family's background keeps that layer.
    if (/\.(frame|panel|panel-inset|field|field-tight|bevel-out|bevel-in)(?![-\w])/.test(head) && /(^|[\s;])background-image\s*:/.test(body)) {
      assert.match(body, /var\(--frame-art\)/, `a drawing filed for the box still shows: "${head}"`);
    }
    // A framed box (the family, a filled key, the page window, a docked window) has five background layers with five
    // sizes; a lone layer takes the first one's, a 2px stripe hidden under the top edge (the glass sheen and the plastic
    // dome did, code review 2026-12-01). So a picture there is five layers: `var(--con-bare)` and one more, or four and art.
    // What the rule styles is its last compound selector (spaces inside `:is(...)` don't split it).
    const target = head.split(/\s+(?![^(]*\))/).pop();
    const framed = /\.(frame|panel|panel-inset|field|field-tight|bevel-out|bevel-in|key-fill)(?![-\w:])|data-site-window='frame'|data-surface='window'/.test(target);
    const image = /(?:^|[\s;])background-image\s*:\s*([^;]+)/.exec(body)?.[1]?.trim();
    if (framed && image !== undefined && !/^(none|revert-layer)$/.test(image)) {
      // Top-level commas only: a gradient's own commas and its calc() sit inside brackets.
      let depth = 0;
      let layers = 1;
      for (const ch of image) {
        if (ch === '(') depth += 1;
        else if (ch === ')') depth -= 1;
        else if (ch === ',' && depth === 0) layers += 1;
      }
      assert.ok(/var\(--con-bare\)/.test(image) || layers === 5, `a picture on a framed box is five layers, not one squashed into a stripe: "${head}"`);
    }
  }
  for (const { id } of c.CONSTITUTIONS) {
    if (id !== 'original') assert.ok(styled.has(id), `${id} is offered and has a material of its own`);
  }
  // A material that repaints a filled key's stripes gives a disabled one its dotted outline back.
  for (const id of styled) {
    const strips = rules.some((r) => r.head.startsWith(`html[data-constitution='${id}']`) && /\.key-fill(?![-\w:])/.test(r.head) && /background-image\s*:/.test(r.body));
    if (!strips) continue;
    assert.ok(rules.some((r) => r.head.startsWith(`html[data-constitution='${id}']`) && /\.key-fill:disabled:not\(\.key-on\)/.test(r.head) && /background-image\s*:\s*revert-layer/.test(r.body)),
      `${id}: a filled key that cannot be pressed keeps its dotted outline`);
  }
  // BROWSER's GLASS view stays clear under LIQUID GLASS.
  if (styled.has('glass')) assert.match(css, /html\[data-constitution='glass'\]\[data-see-glass\] \[data-site-window='frame'\]\s*\{\s*background-color:\s*transparent/, "BROWSER's GLASS view is not filled over");
  if (styled.has('glass')) assert.match(css, /prefers-reduced-transparency:\s*reduce/, 'and glass turns solid for a reader who asks for less see-through');
  // The hooks the big surfaces are reached by.
  const has = (file, re, what) => assert.match(fs.readFileSync(file, 'utf8'), re, what);
  has('app/components/DockWindow.tsx', /data-surface="window" className=\{`frame /, 'a docked window is marked');
  has('app/components/PopoutWindow.tsx', /data-surface="window"/, 'a pop-out window is marked');
  has('app/components/SiteNav.tsx', /data-surface="band"/, 'the band of modules is marked');
  const player = fs.readFileSync('app/components/MusicPlayer.tsx', 'utf8');
  assert.match(player, /data-surface=\{look === null \? 'shell' : undefined\}/, "the room strip is marked only in the site's own look");
  assert.match(player, /data-tour="music" data-surface="shell"/, 'and the music bar is marked');
  console.log(`  materials  : ${rules.length} rule(s); no backdrop blur; the music bar stays put; ${[...styled].join(', ')} styled`);
}

/* 6. the style sheet shows them (step 4) */
{
  const page = fs.readFileSync('app/specimen/page.tsx', 'utf8');
  assert.match(page, /<Section title="CONSTITUTIONS[^"]*">\s*<SpecimenConstitutions \/>/, '/specimen has a CONSTITUTIONS section');
  const specimen = fs.readFileSync('app/components/SpecimenConstitutions.tsx', 'utf8');
  assert.match(specimen, /CONSTITUTIONS\.map/, 'it lists every constitution');
  // Trying one on the style sheet is for this visit only: it never writes the reader's saved choice.
  assert.doesNotMatch(specimen, /setConstitution|localStorage|noteSettingChanged/, 'trying one there saves nothing');
  // And it really draws them: the server render (what the page paints first) has one key per constitution, the
  // reader's own (LIQUID GLASS with nothing stored since R1201-34, 2026-12-01) pressed, each with the words the EXPLAIN box shows.
  const { renderToStaticMarkup } = require('react-dom/server');
  const React = require('react');
  const { CONSTITUTIONS } = require(path.join(OUT, 'lib/ui/constitution-slot.js'));
  const SpecimenConstitutions = require('./constitution-out/components/SpecimenConstitutions.js').default;
  const html = renderToStaticMarkup(React.createElement(SpecimenConstitutions));
  const keys = [...html.matchAll(/<button[^>]*data-specimen-constitution="([^"]+)"[^>]*>/g)];
  assert.deepEqual(keys.map((k) => k[1]), CONSTITUTIONS.map((c) => c.id), 'one key per constitution, in order');
  const pressed = keys.filter((k) => /aria-pressed="true"/.test(k[0])).map((k) => k[1]);
  assert.deepEqual(pressed, ['original'], 'with nothing stored, ORIGINAL is the one worn');
  assert.ok(keys.every((k) => /data-explain="[^"]+"/.test(k[0])), 'every key carries its explanation');
  console.log('  specimen   : a CONSTITUTIONS section that lists every one and saves nothing');
}

/* 7. LIQUID GLASS: each theme as clear as it can be, every word readable, the ring as strong as ORIGINAL's (step 4, R1201-13) */
{
  // The page window and the music bar are glass over a moving background, so a word on them is read against the worst
  // one there is: black under a light glass, white under a dark one, with the sheen over it (at the top) and without it
  // (below). Each theme has its own fill (Luke, 2026-12-01: "Clear per theme"): the lowest whole percent that keeps 4.5:1,
  // so a theme too clear fails and so does one left more solid than it needs. A theme with no fill of its own takes the
  // base one. The keyboard's ring wears a halo on glass, a second plain outline in a solid colour, so in every theme it is
  // at least as strong as the same ring on ORIGINAL (against the window's sun-pale and the page's paper), whatever is
  // behind. A theme added later is held here too; `npm run contrast -- --constitution glass` reads the real page.
  const { THEMES } = require(path.join(OUT, 'lib/ui/themes.js'));
  const { contrastRatio } = require(path.join(OUT, 'lib/ui/colour.js'));
  const glass = require(path.join(OUT, 'lib/ui/glass.js'));
  const css = fs.readFileSync('app/theme/constitution.css', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  const rules = [...css.matchAll(/([^{};]+)\{([^{}]*)\}/g)].map((m) => ({ head: m[1].trim(), body: m[2] }));
  // The last one written wins, as in the browser.
  const lastIn = (list, re) => list.map((rule) => re.exec(rule.body)?.[1]).filter((v) => v !== undefined).at(-1);
  const base = rules.filter((rule) => rule.head === "html[data-constitution='glass']");
  const own = (id) => rules.filter((rule) => rule.head === `html[data-constitution='glass'][data-theme='${id}']`);
  const baseFill = Number(lastIn(base, /--con-glass-fill:\s*([\d.]+)%/)) / 100;
  const sheen = Number(lastIn(base, /--con-glass-sheen:\s*color-mix\(in srgb, var\(--dye-white\) ([\d.]+)%/)) / 100;
  const baseHalo = lastIn(base, /--con-glass-halo:\s*var\(--color-([\w-]+)\)/);
  assert.ok(baseFill > 0 && baseFill <= 1 && sheen >= 0 && sheen < 1, `the glass amounts are read (${baseFill}, ${sheen})`);
  assert.equal(glass.GLASS_FILL_BASE, Math.round(baseFill * 100), 'glass.ts holds the base fill as constitution.css draws it');
  assert.equal(glass.GLASS_SHEEN, Math.round(sheen * 100), 'glass.ts holds the sheen as constitution.css draws it');
  // The halo is drawn only where the keyboard is, only on glass: a box shadow round the focused thing, under its ring.
  const haloRules = rules.filter((rule) => /var\(--con-glass-halo\)/.test(rule.body));
  const drawn = haloRules.some((rule) => /:focus-visible/.test(rule.head) && /box-shadow:\s*0 0 0 var\(--con-glass-halo-width\) var\(--con-glass-halo\)/.test(rule.body));
  for (const rule of haloRules) assert.match(rule.head, /^html\[data-constitution='glass'\]/, `the halo is LIQUID GLASS's alone: "${rule.head}"`);
  const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const hex = (c) => `#${c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`;
  const over = (top, under, a) => top.map((v, i) => a * v + (1 - a) * under[i]);
  const surfaces = (theme, fill) => [[0, 0, 0], [255, 255, 255]].flatMap((behind) => {
    const glass = over(rgb(theme.tokens['sun-pale']), behind, fill);
    return [glass, over([255, 255, 255], glass, sheen)].map(hex);
  });
  const wordsAt = (theme, fill) => Math.min(...['ink', 'accent-ink', 'ink-quiet'].flatMap((ink) => surfaces(theme, fill).map((s) => contrastRatio(theme.tokens[ink], s))));
  const fills = [];
  for (const theme of THEMES) {
    const fill = Number(lastIn(own(theme.id), /--con-glass-fill:\s*([\d.]+)%/) ?? baseFill * 100) / 100;
    const words = wordsAt(theme, fill);
    assert.ok(words >= 4.5, `LIQUID GLASS on ${theme.id} at ${Math.round(fill * 100)}% keeps 4.5:1 over any background (worst ${words.toFixed(2)})`);
    // As clear as it can be: one point clearer and a word falls below 4.5:1.
    const clearer = wordsAt(theme, fill - 0.01);
    assert.ok(clearer < 4.5, `LIQUID GLASS on ${theme.id} is as clear as it can be: ${Math.round(fill * 100) - 1}% would still keep 4.5:1 (${clearer.toFixed(2)})`);
    // The ring: against its halo when there is one, else against the glass over the worst background.
    const ring = theme.tokens.bubble;
    const halo = lastIn(own(theme.id), /--con-glass-halo:\s*var\(--color-([\w-]+)\)/) ?? baseHalo;
    const onGlass = drawn && halo !== undefined ? contrastRatio(ring, theme.tokens[halo]) : Math.min(...surfaces(theme, fill).map((s) => contrastRatio(ring, s)));
    const onOriginal = Math.max(contrastRatio(ring, theme.tokens['sun-pale']), contrastRatio(ring, theme.tokens.paper));
    assert.ok(onGlass >= onOriginal - 0.005, `LIQUID GLASS on ${theme.id}: the focus ring is as strong as on ORIGINAL (${onGlass.toFixed(2)} vs ${onOriginal.toFixed(2)}${drawn ? `, halo ${halo}` : ', no halo'})`);
    // The code that works colours out against the glass (`app/lib/ui/glass.ts`, the top bar's module words) uses the same fill.
    assert.equal(glass.GLASS_FILL[theme.id] ?? glass.GLASS_FILL_BASE, Math.round(fill * 100), `glass.ts holds ${theme.id}'s fill as constitution.css draws it`);
    fills.push(`${theme.id} ${Math.round(fill * 100)}`);
  }
  console.log(`  glass      : ${THEMES.length} themes, each as clear as keeps 4.5:1 (${fills.join(', ')}); the ring with its halo as strong as on ORIGINAL`);
}

/* 8. a browser that can't wear one wears ORIGINAL, and keeps the choice (step 5) */
{
  install();
  stored.set('debaser.site.constitution.v2', 'bevel');
  for (const [what, set] of [
    ['a contrast theme is on', () => (browser.contrast = true)],
    ["the browser can't mix colours", () => (browser.mixes = false)],
  ]) {
    set();
    const c = fresh('lib/ui/constitution-slot.js');
    const doc = root();
    c.initConstitution(doc);
    assert.equal(doc.dataset.constitution, 'original', `${what}: <html> wears ORIGINAL`);
    assert.equal(boot(c.constitutionBootScript()), 'original', `${what}: so does the first paint`);
    assert.equal(c.constitutionState().id, 'bevel', `${what}: the choice is kept`);
    assert.notEqual(c.constitutionFallback(), null, `${what}: and PREFERENCES is told why`);
    browser.contrast = false;
    browser.mixes = true;
  }
  const c = fresh('lib/ui/constitution-slot.js');
  const doc = root();
  c.initConstitution(doc);
  assert.equal(doc.dataset.constitution, 'bevel', 'a browser that can wears the choice again');
  assert.equal(boot(c.constitutionBootScript()), 'bevel', 'from the first paint');
  // And with nothing stored, a browser that can't wear one shows ORIGINAL, not the default glass (R1201-34, PLAIN).
  stored.clear();
  browser.mixes = false;
  const plain = fresh('lib/ui/constitution-slot.js');
  const bare = root();
  plain.initConstitution(bare);
  assert.equal(bare.dataset.constitution, 'original', 'nothing stored, can\'t mix: <html> wears ORIGINAL');
  assert.equal(boot(plain.constitutionBootScript()), 'original', 'and so does the first paint');
  browser.mixes = true;
  stored.clear();
  const prefs = fs.readFileSync('app/components/PreferencesWindow.tsx', 'utf8');
  assert.match(prefs, /data-constitution-fallback={fallback}/, 'PREFERENCES says why ORIGINAL is showing');
  // The previews: one per row, a frame that runs no script and is out of the keyboard's and the reader's way.
  assert.match(prefs, /<ConstitutionPreview id={constitution.id}/, 'every constitution has its preview');
  // Compact (R1201-09): two columns of keys, one preview shown: the pointed key, else the focused one, else the one on.
  assert.match(prefs, /grid grid-cols-2 gap-1" role="group" aria-label="Constitution"/, 'the keys sit in two columns');
  assert.match(prefs, /const shown = pointed \?\? focused \?\? id;/, 'the preview shown: pointed, else focused, else on');
  assert.match(prefs, /event\.pointerType !== 'touch'/, 'touch is not pointing');
  assert.match(prefs, /onFocus=\{\(\) => setFocused\(constitution\.id\)\}/, 'the keyboard previews too');
  assert.match(prefs, /constitution\.id === shown \? undefined : 'hidden'/, 'only the shown preview is displayed');
  // Read without its commentary, which talks about what the frame is not allowed.
  const preview = fs
    .readFileSync('app/components/ConstitutionPreview.tsx', 'utf8')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/^\s*\/\/.*$/gm, '');
  assert.match(preview, /sandbox="allow-same-origin"/, 'the preview frame is sandboxed');
  assert.doesNotMatch(preview, /allow-scripts/, 'and runs no script');
  assert.match(preview, /aria-hidden="true"/, 'it is hidden from screen readers');
  assert.match(preview, /tabIndex={-1}/, 'and from the keyboard');
  console.log('  fallbacks  : a contrast theme or no colour mixing wears ORIGINAL from the first paint, choice kept; previews sandboxed');
}

console.log('constitution: LIQUID GLASS by default, ORIGINAL with no rule of its own; a choice is on <html>, remembered and synced; the setting is above THEME');
