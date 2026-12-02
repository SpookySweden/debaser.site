// Gathers everything the Android build needs into ONE folder outside the repo, ready to be sent to the build machine:
//   1. the files of android-app/ that git knows (never build output, never a key);
//   2. themes.json, made here from the site's own app/lib/ui/themes.ts, so the app's colours can never drift from
//      the site's (docs/android/THEMES.md);
//   3. Luke's icon, copied from public/ (nothing is drawn).
//
//   node android-app/tools/stage.mjs <a folder outside the repo>
//
// It downloads nothing, builds nothing and changes nothing in the repo.

import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const here = path.dirname(fileURLToPath(import.meta.url));
const appDir = path.resolve(here, '..');
const repo = path.resolve(appDir, '..');

// Which ink goes on which surface: the pairs the site's own check holds (docs/android/THEMES.md, section 3).
const ROLES = {
  field: { surface: 'paper', ink: 'ink', quiet: 'ink-quiet', accent: 'accent-ink' },
  panel: { surface: 'sun-pale', ink: 'ink', quiet: 'ink-quiet', accent: 'accent-ink' },
  pointed: { surface: 'pointed', ink: 'ink', quiet: 'ink-quiet', accent: 'accent-ink' },
  read: { surface: 'pointed-quiet', ink: 'ink', quiet: 'ink-quiet', accent: 'accent-ink' },
  inset: { surface: 'ice-pale', ink: 'ink' },
  idle: { surface: 'chrome-dark', ink: 'ink' },
  plate: { surface: 'sun', ink: 'ink-plate' },
  status: { surface: 'acid', ink: 'ink-plate' },
  bar: { surface: 'ena', ink: 'ink-bar' },
  fault: { surface: 'bubble-pale', ink: 'ink-bar' },
  screen: { surface: 'hardware', ink: 'ink-bar' },
  disabled: { surface: 'chrome', ink: 'ink-bar' },
  'page-light': { surface: 'reader-light-paper', ink: 'reader-light-ink' },
  'page-dark': { surface: 'reader-dark-paper', ink: 'reader-dark-ink' },
  'page-sepia': { surface: 'reader-sepia-paper', ink: 'reader-sepia-ink' },
  desk: { surface: 'desktop', pattern: 'desktop-dither' },
};

function stop(message) {
  console.error(`stage: ${message}`);
  process.exit(1);
}

function loadThemes() {
  const ts = createRequire(path.join(repo, 'package.json'))('typescript');
  const source = fs.readFileSync(path.join(repo, 'app/lib/ui/themes.ts'), 'utf8');
  const js = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const mod = { exports: {} };
  vm.runInNewContext(js, { module: mod, exports: mod.exports, require: () => ({}) });
  return mod.exports;
}

function themesFile() {
  const { THEMES, THEME_TOKEN_NAMES, themeById } = loadThemes();
  if (!Array.isArray(THEMES) || THEMES.length === 0) stop('no themes found in app/lib/ui/themes.ts');
  const names = [...THEME_TOKEN_NAMES];
  const themes = THEMES.map((theme) => {
    const tokens = {};
    for (const name of names) {
      const value = theme.tokens[name];
      if (typeof value !== 'string' || !/^#[0-9a-fA-F]{6}$/.test(value)) {
        stop(`theme ${theme.id}: token ${name} is not a six-digit hex colour`);
      }
      tokens[name] = value.toLowerCase();
    }
    return {
      id: theme.id,
      label: theme.label,
      family: theme.family ?? null,
      scheme: theme.scheme,
      tile: theme.tile ?? null,
      tokens,
    };
  });
  for (const [role, parts] of Object.entries(ROLES)) {
    for (const token of Object.values(parts)) {
      if (!names.includes(token)) stop(`role ${role} names a token the site does not have: ${token}`);
    }
  }
  let made = 'unknown';
  try {
    made = execFileSync('git', ['-C', repo, 'rev-parse', '--short', 'HEAD'], { encoding: 'utf8' }).trim();
  } catch {
    // Not a git checkout: the file still says so honestly.
  }
  return {
    v: 1,
    made,
    // The theme the site itself falls back to when it meets an id it does not know.
    default: themeById('\u0000no-such-theme').id,
    roles: ROLES,
    themes,
  };
}

function main() {
  const given = process.argv[2];
  if (!given) stop('give a folder outside the repo to stage into');
  const out = path.resolve(given);
  const inside = path.relative(repo, out);
  if (inside === '' || (!inside.startsWith('..') && !path.isAbsolute(inside))) {
    stop('the staging folder must be outside the repo, so the site\'s own steps never see a second copy');
  }

  // Tracked files, and new ones not yet committed; never anything .gitignore names.
  const listed = execFileSync('git', ['-C', repo, 'ls-files', '-co', '--exclude-standard', '-z', '--', 'android-app'], {
    encoding: 'utf8',
  })
    .split('\0')
    .filter(Boolean);
  if (listed.length === 0) stop('git lists no files under android-app/');

  fs.rmSync(out, { recursive: true, force: true });
  let copied = 0;
  for (const file of listed) {
    const from = path.join(repo, file);
    if (!fs.existsSync(from)) continue;
    const to = path.join(out, path.relative('android-app', file));
    fs.mkdirSync(path.dirname(to), { recursive: true });
    fs.copyFileSync(from, to);
    copied += 1;
  }

  const file = themesFile();
  const assets = path.join(out, 'app/src/main/assets');
  fs.mkdirSync(assets, { recursive: true });
  fs.writeFileSync(path.join(assets, 'themes.json'), `${JSON.stringify(file)}\n`);

  // The first frame, before the app's code runs, is Android's window colour: made here from the site's default theme
  // (its "field" ground), so it is the site's colour rather than black. Nothing is chosen by hand.
  const fallback = file.themes.find((theme) => theme.id === file.default);
  if (!fallback) stop(`the default theme ${file.default} is not in themes.json`);
  const ground = fallback.tokens[ROLES.field.surface];
  const values = path.join(out, 'app/src/main/res/values');
  fs.mkdirSync(values, { recursive: true });
  fs.writeFileSync(
    path.join(values, 'ground.xml'),
    `<?xml version="1.0" encoding="utf-8"?>\n<!-- Made by tools/stage.mjs from the site's default theme (${file.default}); never edited by hand. -->\n<resources>\n    <color name="ground">${ground}</color>\n</resources>\n`,
  );

  const icon = path.join(repo, 'public/app-icon-192.png');
  if (!fs.existsSync(icon)) stop('public/app-icon-192.png is missing: the app has no icon without it');
  const mipmap = path.join(out, 'app/src/main/res/mipmap-xxxhdpi');
  fs.mkdirSync(mipmap, { recursive: true });
  fs.copyFileSync(icon, path.join(mipmap, 'ic_launcher.png'));

  console.log(`staged ${copied} files to ${out}`);
  console.log(`themes.json: ${file.themes.length} themes, ${Object.keys(file.themes[0].tokens).length} colours each, default ${file.default}, made at ${file.made}`);
  console.log(`first frame: ${ground} (${file.default}'s ground)`);
  console.log('icon: public/app-icon-192.png');
}

main();
