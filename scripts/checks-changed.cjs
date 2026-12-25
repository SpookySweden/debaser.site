/*
 * Which checks a change can affect: the picking behind `npm run checks:changed` (Luke's rule, 2026-11-04: every task
 * runs the checks for what it touched; the whole suite runs before a big feature or once a week).
 *
 * There is no hand-kept list of areas, because a list goes stale without saying so. A check is picked when:
 *   1. it IS a changed file;
 *   2. its own text names a changed file (a `codeOf('app/...')` read, or a compiled `render-out/components/X.js`), or
 *      an app/ file's own name when that can only be a name (`'MusicWindow'` in a list, `'WebStream.tsx'` in a join);
 *   3. a changed file is imported, at any depth, by a file its `npx tsc` lines compile;
 *   4. it walks the `app` folder itself, and anything under `app/` changed;
 *   5. (2026-12-25) a helper of its own in Temp/ or scripts/, at any depth, is changed, or names or loads a changed file: HEARTH's checks draw the map through `Temp/hearth/kit.cjs`, the dive's film is
 *      `scripts/omega-dive-film.cjs`, and a change of the map picked none of them (three were missed so in one day, and only the whole suite caught it). A file of the site that a check or its helper
 *      loads by its short name (`'cyclical/dive.ts'`, `'starfieldplus/sim'`) counts with everything it imports; a page or window (`.tsx`) does not: it is read as text, and
 *      what it imports changes no word of that. The files of EVERYTHING are nobody's helper (47 checks name this one, which names OMEGA's galaxy).
 * When in doubt it runs more, never less: a name that merely contains another picks the check too, and a change to the
 * build's own settings (or to this picking) picks everything. A file no check knows of picks nothing, and the run says so.
 */
const { execFileSync } = require('node:child_process');
const { existsSync, readFileSync, statSync } = require('node:fs');
const { basename, dirname, join } = require('node:path');

const ROOT = join(__dirname, '..');

/** A change to any of these can move every check, so none can be left out. */
const EVERYTHING = new Set([
  'package.json',
  'package-lock.json',
  'tsconfig.json',
  'next.config.ts',
  'postcss.config.mjs',
  'scripts/run-checks.cjs',
  'scripts/checks-changed.cjs',
]);

/** Only these folders hold what a check can be about: a spec or a note changes no check's answer. (`.claude`: two read the rules.) */
const CODE = /^(app|scripts|supabase|assets|docs|Temp|\.claude)\//;

const WALKS_APP = /\b(readdirSync|walk\w*|glob\w*)\b/;
const NAMES_APP = /['"`](\.\/)?app(\/[\w-]*)?\/?['"`]/;

/** File names under app/ too common to mean one file when a check says them. */
const COMMON_NAMES = new Set(['not-found', 'global-error', 'opengraph-image', 'twitter-image', 'apple-icon']);

/** The words in a check's text that would mean it is about this file. */
function needles(file) {
  const found = [file];
  if (file.startsWith('app/')) found.push(file.slice('app/'.length).replace(/\.\w+$/, ''));
  // A folder inside supabase/ (a check that reads every migration), not the word "supabase", which most checks say.
  if (file.startsWith('supabase/') && dirname(file) !== 'supabase') found.push(dirname(file));
  return found;
}

/**
 * The file's own name, for a check that reads it without spelling its path out whole (R1204-15, 2026-12-04):
 * check-window-layout builds `app/components/${file}.tsx` from a list of names, check-media-feed-rank joins
 * 'app', 'components', 'WebStream.tsx'. Only an app/ name that can only be a name (MusicWindow, use-ranked-feed),
 * matched whole: a plain word ("feed", "index", "page") is in too many checks to mean this file.
 */
function nameNeedle(file) {
  if (!file.startsWith('app/')) return null;
  const name = basename(file).replace(/\.\w+$/, '');
  if (name.length < 6 || !/[A-Z-]/.test(name) || COMMON_NAMES.has(name)) return null;
  return new RegExp(`(?<![\\w-])${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\w-])`);
}

const isFile = (path) => existsSync(path) && statSync(path).isFile();

/** The file an import names, or null for a package. */
function resolveImport(from, spec, root) {
  if (!spec.startsWith('.')) return null;
  const base = join(dirname(from), spec).split('\\').join('/');
  const tries = [base, `${base}.ts`, `${base}.tsx`, `${base}.js`, `${base}.cjs`, `${base}.css`, `${base}/index.ts`, `${base}/index.tsx`];
  return tries.find((path) => isFile(join(root, path))) ?? null;
}

/** Every file reached from `starts` by following imports. */
function reachable(starts, root, memo) {
  const seen = new Set();
  const stack = [...starts];
  while (stack.length > 0) {
    const file = stack.pop();
    if (seen.has(file) || !isFile(join(root, file))) continue;
    seen.add(file);
    if (!memo.has(file)) {
      const text = readFileSync(join(root, file), 'utf8');
      const specs = [...text.matchAll(/(?:from\s+|import\s+|import\(\s*|require\(\s*)['"]([^'"]+)['"]/g)].map((match) => match[1]);
      memo.set(file, specs.map((spec) => resolveImport(file, spec, root)).filter(Boolean));
    }
    stack.push(...memo.get(file));
  }
  return seen;
}

/** Folders a check's helpers name the site's files from. */
const HOMES = ['', 'app/', 'app/lib/', 'app/lib/backdrops/'];
const HELPER = /^(Temp|scripts)\/.+\.c?js$/;
/** What a check, or a helper, says: the helpers it uses, and the site's files it loads. */
function saysOf(file, root, memo) {
  if (memo.has(file)) return memo.get(file);
  const text = readFileSync(join(root, file), 'utf8');
  const [helpers, loads] = [new Set(), new Set()];
  for (const [, , said] of text.matchAll(/(['"`])((?:\.{1,2}\/)*[\w@-][\w@./[\]-]*)\1/g)) {
    // A helper: by its way from here, or by its name alone (`join(ROOT, 'scripts', 'omega-dive-film.cjs')`). Another check is no helper, unless it is asked for by its way.
    if (/\.c?js$/.test(said) || said.startsWith('.')) {
      const named = basename(said).startsWith('check-') ? [] : [resolveImport(file, `./${said}`, root), said, `scripts/${said}`, `Temp/${said}`];
      const one = (said.startsWith('.') ? [resolveImport(file, said, root)] : named).find((path) => path && HELPER.test(path) && !EVERYTHING.has(path) && isFile(join(root, path)));
      if (one && one !== file) helpers.add(one);
    }
    if (said.includes('/') && !said.startsWith('.')) {
      const key = `loads ${said}`;
      if (!memo.has(key)) memo.set(key, HOMES.flatMap((home) => [`${home}${said}`, `${home}${said}.ts`]).filter((path) => /^app\/.+\.ts$/.test(path) && isFile(join(root, path))));
      for (const path of memo.get(key)) loads.add(path);
    }
  }
  const says = { helpers: [...helpers], loads: [...loads] };
  memo.set(file, says);
  return says;
}
/** A check's helpers, theirs, and so on, and what all of them and the check load. */
function helpersOf(check, root, memo) {
  const [seen, loads] = [new Set([check]), new Set()];
  const stack = [check];
  while (stack.length > 0) {
    const says = saysOf(stack.pop(), root, memo);
    for (const path of says.loads) loads.add(path);
    for (const helper of says.helpers) if (!seen.has(helper)) { seen.add(helper); stack.push(helper); }
  }
  seen.delete(check);
  return { helpers: [...seen], loads: [...loads] };
}

/**
 * Picks from `checks` (`{ name, path }`, `path` relative to `root`) the ones `changed` can affect.
 * Returns `{ all: reason | null, picked: Set<name> }`.
 */
function pickChecks(changed, checks, root = ROOT) {
  // SPLIT OMEGA (2026-12-22): a piece cut from OMEGA's galaxy file counts as that file, whose name is the one the checks know
  // (many list it for the compiler by hand, so neither its text nor its compile line names the piece).
  const whole = 'app/lib/backdrops/starfieldplus/sim.ts';
  const cut = (file) => /^app\/lib\/backdrops\/starfieldplus\/[\w-]+\.ts$/.test(file) && existsSync(join(root, file)) && readFileSync(join(root, file), 'utf8').split('\n', 1)[0].includes('(Cut from `sim.ts`');
  if (!changed.includes(whole) && changed.some(cut)) changed = [...changed, whole];
  const trigger = changed.find((file) => EVERYTHING.has(file));
  if (trigger) return { all: trigger, picked: new Set(checks.map((check) => check.name)) };

  const code = changed.filter((file) => CODE.test(file));
  const words = code.flatMap(needles);
  const names = code.map(nameNeedle).filter(Boolean);
  const memo = new Map();
  const said = new Map();
  const picked = new Set();

  for (const check of checks) {
    const text = readFileSync(join(root, check.path), 'utf8');
    const own = code.includes(check.path);
    const named = words.some((word) => text.includes(word)) || names.some((name) => name.test(text));
    const walks = code.some((file) => file.startsWith('app/')) && WALKS_APP.test(text) && NAMES_APP.test(text);
    if (own || named || walks) {
      picked.add(check.name);
      continue;
    }

    const compiled = text
      .split('\n')
      .filter((line) => line.includes('tsc '))
      .flatMap((line) => line.match(/app\/[^\s"'`]+\.tsx?/g) ?? []);
    const { helpers, loads } = helpersOf(check.path, root, said);
    if (helpers.some((helper) => code.includes(helper))) {
      picked.add(check.name);
      continue;
    }
    const reach = reachable([...compiled, ...loads], root, memo);
    if (code.some((file) => reach.has(file))) picked.add(check.name);
  }
  return { all: null, picked };
}

/**
 * What this work has changed: commits not yet on GitHub, edits not yet committed, and new files. Null when git cannot
 * say (no `origin/main` here), which the runner treats as "everything" rather than "nothing".
 *
 * `--no-renames`: a moved file is both paths. With git's default only the new one is listed, and a check still reading
 * the old one would not be picked, so the run would say "all passed" about a check it never ran.
 */
function changedFiles(root = ROOT) {
  const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
  const lines = (text) => text.split('\n').map((line) => line.trim()).filter(Boolean);
  try {
    const base = git('merge-base', 'HEAD', 'origin/main').trim();
    return [...new Set([...lines(git('diff', '--name-only', '--no-renames', base)), ...lines(git('ls-files', '--others', '--exclude-standard'))])];
  } catch {
    return null;
  }
}

/**
 * The newest of the stamps that can be read, or null. One that cannot be read counts as none: it must never stop the
 * checks, or hide that a full run is owed.
 */
function newestStamp(files) {
  let newest = null;
  for (const file of files) {
    try {
      const stamp = JSON.parse(readFileSync(file, 'utf8'));
      if (!(Date.parse(newest?.at) >= Date.parse(stamp.at))) newest = stamp;
    } catch {
      // Missing or half written.
    }
  }
  return newest;
}

/**
 * Where the night shift's stamp is: SERVER's sessions folder, and the copy it leaves on the gaming PC. Plus the day stamp
 * (2026-12-02): heavy-step's copy of a daytime full run of origin/main's tip with nothing uncommitted, which counts the same.
 */
const NIGHT_STAMPS = ['I:\\DEBASER\\sessions\\night\\last-full.json', 'G:\\debaser-worker\\night-last-full.json', 'I:\\DEBASER\\sessions\\day\\last-full.json'];

/**
 * Why `checks:changed` says a full run is due, in words, or null. `own`: this folder's last full run. `night`: the night
 * shift's run of main (`free-models/night.mjs`), which counts like a daytime one. A failure in this folder's own run
 * stands whatever the night says (it was of other code); the night's failures count when its run is the newer.
 */
function fullRunDue({ own, night, knownRed, now = Date.now() }) {
  const at = (stamp) => Date.parse(stamp?.at) || 0;
  const last = at(night) > at(own) ? night : own;
  const days = Math.floor((now - Date.parse(last?.at)) / 86_400_000);
  // A failure owes another full run unless it is red on purpose. A stamp that does not say which failed counts as owed,
  // except this folder's own from before failures were named (2026-11-28) when a newer night run of main names its own:
  // that newer, named run answers for it (2026-12-01, R1201-04). A NAMED failure of the folder's own still stands.
  const nightAnswers = last === night && Array.isArray(night?.failedChecks);
  const ownCounts = own && !(nightAnswers && !Array.isArray(own.failedChecks));
  const judged = [ownCounts ? own : null, last === night ? night : null].filter(Boolean);
  const unexpected = [...new Set(judged.flatMap((stamp) => (Array.isArray(stamp.failedChecks) ? stamp.failedChecks : [])))].filter((name) => !knownRed.includes(name));
  const unnamed = judged.find((stamp) => !Array.isArray(stamp.failedChecks) && stamp.failed !== 0);
  if (Number.isFinite(days) && days < 7 && !unnamed && unexpected.length === 0) return null;
  if (!Number.isFinite(days)) return 'none on this machine yet';
  if (unexpected.length > 0) return `${days} day(s) ago, failed: ${unexpected.join(', ')}`;
  return `${days} day(s) ago, ${unnamed ? `${unnamed.failed} failed, which ones not recorded` : `${last.failed} failed`}`;
}

module.exports = { changedFiles, pickChecks, newestStamp, fullRunDue, NIGHT_STAMPS, EVERYTHING };
