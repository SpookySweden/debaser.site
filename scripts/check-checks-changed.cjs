/*
 * `npm run checks:changed` has to pick the checks a change can break, and it fails quietly if it does not: the run
 * still says "all passed", about too few checks. So the picking is held here against the real tree.
 */
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const { mkdtempSync, mkdirSync, renameSync, rmSync, writeFileSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { dirname, join } = require('node:path');
const { changedFiles, pickChecks } = require('./checks-changed.cjs');

const root = mkdtempSync(join(tmpdir(), 'checks-changed-'));
const write = (path, text) => {
  mkdirSync(dirname(join(root, path)), { recursive: true });
  writeFileSync(join(root, path), text);
};

write('app/lib/leaf.ts', 'export const leaf = 1;\n');
write('app/lib/middle.ts', "import { leaf } from './leaf';\nexport const middle = leaf;\n");
write('app/components/Top.tsx', "import { middle } from '../lib/middle';\nexport default () => middle;\n");
write('app/components/Other.tsx', 'export default () => 2;\n');
write('app/components/Unwatched.tsx', 'export default () => 3;\n');
write('supabase/migrations/1_x.sql', 'select 1;\n');

const compiled = { name: 'check-compiled.cjs', path: 'Temp/check-compiled.cjs' };
const reader = { name: 'check-reader.cjs', path: 'Temp/check-reader.cjs' };
const walker = { name: 'check-walker.cjs', path: 'scripts/check-walker.cjs' };
const migrations = { name: 'check-migrations.cjs', path: 'scripts/check-migrations.cjs' };
write(compiled.path, '/*\n * npx tsc app/components/Top.tsx --outDir Temp/x-out\n */\n');
write(reader.path, "const code = codeOf('app/components/Other.tsx');\n");
write(walker.path, "for (const name of readdirSync('app')) look(name);\n");
write(migrations.path, "const all = readdirSync('supabase/migrations');\n");
const checks = [compiled, reader, walker, migrations];

const picked = (...changed) => [...pickChecks(changed, checks, root).picked].sort();

try {
  assert.deepEqual(picked('app/lib/leaf.ts'), ['check-compiled.cjs', 'check-walker.cjs'], 'a file imported two levels down picks the check that compiles it');
  assert.deepEqual(picked('app/components/Other.tsx'), ['check-reader.cjs', 'check-walker.cjs'], 'a file a check reads picks that check, and not the one compiling something else');
  assert.deepEqual(picked('app/components/Unwatched.tsx'), ['check-walker.cjs'], 'a file nothing names is still seen by a check that walks app/');
  assert.deepEqual(picked('supabase/migrations/2_new.sql'), ['check-migrations.cjs'], 'a new migration picks what reads the migrations');
  assert.deepEqual(picked('Temp/check-reader.cjs'), ['check-reader.cjs'], 'a changed check picks itself');
  assert.deepEqual(picked('SPEC-anything.md', 'HANDOFF.md'), [], 'a note changes no check');

  // SPLIT OMEGA: a check that knows OMEGA's galaxy by its one old name is picked by any piece cut from it, and by no other file beside it.
  const sky = { name: 'check-sky.cjs', path: 'Temp/check-sky.cjs' };
  write(sky.path, "compile('app/lib/backdrops/starfieldplus/sim.ts');\n");
  write('app/lib/backdrops/starfieldplus/draw-x.ts', "/* THE X. (Cut from `sim.ts`, 2026-12-22.) */\nexport const x = 1;\n");
  write('app/lib/backdrops/starfieldplus/other.ts', 'export const other = 1;\n');
  const sees = (file) => pickChecks([file], [sky], root).picked.has('check-sky.cjs');
  assert.deepEqual([sees('app/lib/backdrops/starfieldplus/draw-x.ts'), sees('app/lib/backdrops/starfieldplus/other.ts')], [true, false], "a piece of OMEGA's galaxy counts as sim.ts");

  // A check that reaches the site through a helper of its own (2026-12-25): the heart's checks draw the map through a kit that loads it by its short name, the dive's film is a script beside them.
  write('app/lib/backdrops/cyclical/map.ts', "import { knot } from './knot';\nexport const map = knot;\n");
  write('app/lib/backdrops/cyclical/knot.ts', 'export const knot = 1;\n');
  write('app/components/Sheet.tsx', "import { knot } from '../lib/backdrops/cyclical/knot';\nexport default () => knot;\n");
  write('Temp/kit/inner.cjs', "const { map } = load('cyclical/map');\n");
  write('Temp/kit/outer.cjs', "const kit = require('./inner.cjs');\n");
  write('scripts/film.cjs', "const kit = require('../Temp/kit/outer.cjs');\n");
  const helped = [
    ['by-kit', "const kit = require('./kit/outer.cjs');\n"],
    ['by-film', "const FILM = join(ROOT, 'scripts', 'film.cjs');\n"],
    ['by-page', "const words = read('app/components/Sheet.tsx');\n"],
    ['by-runner', "const runner = 'scripts/run-checks.cjs';\n"],
    ['by-other', "// as check-by-kit.cjs does\nconst other = 'check-by-kit.cjs';\n"],
  ].map(([name, text]) => {
    write(`Temp/check-${name}.cjs`, text);
    return { name, path: `Temp/check-${name}.cjs` };
  });
  write('scripts/run-checks.cjs', "const known = 'cyclical/map';\n");
  const through = (file) => [...pickChecks([file], helped, root).picked].sort();
  assert.deepEqual(through('app/lib/backdrops/cyclical/knot.ts'), ['by-film', 'by-kit'], "a file the check's helper loads, however deep, picks it; a page it only reads, the runner, and another check it names do not");
  assert.deepEqual(through('Temp/kit/inner.cjs'), ['by-film', 'by-kit'], "a changed helper picks every check that uses it");
  assert.deepEqual(through('app/components/Sheet.tsx'), ['by-page'], 'a page it reads still picks it');

  // A check that reads a component by its name and not its whole path (R1204-15): check-window-layout builds
  // `app/components/${file}.tsx` from a list of names, check-media-feed-rank joins 'app', 'components', 'WebStream.tsx'.
  write('app/components/MusicWindow.tsx', 'export default () => 4;\n');
  write('app/components/WebStream.tsx', 'export default () => 5;\n');
  write('app/components/MusicWindowFrame.tsx', 'export default () => 6;\n');
  write('app/lib/web/feed.ts', 'export const feed = 7;\n');
  write('app/lib/web/index.ts', 'export const index = 8;\n');
  const byList = { name: 'check-by-list.cjs', path: 'Temp/check-by-list.cjs' };
  const byJoin = { name: 'check-by-join.cjs', path: 'Temp/check-by-join.cjs' };
  const plainWords = { name: 'check-plain-words.cjs', path: 'Temp/check-plain-words.cjs' };
  write(byList.path, "for (const file of ['MusicWindow', 'QueueWindow']) min(readFileSync(`app/components/${file}.tsx`, 'utf8'));\n");
  write(byJoin.path, "const page = readFileSync(join(__dirname, '..', 'app', 'components', 'WebStream.tsx'), 'utf8');\n");
  write(plainWords.path, "// the feed, its index and the MusicWindowFrameless sketch\nconst a = feed(index);\n");
  const named = (...changed) => [...pickChecks(changed, [byList, byJoin, plainWords], root).picked].sort();
  assert.deepEqual(named('app/components/MusicWindow.tsx'), ['check-by-list.cjs'], 'a component a check names in a list of names picks that check');
  assert.deepEqual(named('app/components/WebStream.tsx'), ['check-by-join.cjs'], 'a component a check reads through join() picks that check');
  assert.deepEqual(named('app/components/MusicWindowFrame.tsx'), [], 'a longer name only starting with a named one picks nothing');
  assert.deepEqual(named('app/lib/web/feed.ts', 'app/lib/web/index.ts'), [], 'a plain short or common file name ("feed", "index") is not a name a check is about');

  // The same two, against the real checks (R1204-04 changed MusicWindow and QueueWindow; R1201-12 changed WebStream.tsx).
  const real = (file, check) => pickChecks([file], [{ name: check, path: `Temp/${check}` }]).picked.has(check);
  assert.ok(real('app/components/MusicWindow.tsx', 'check-window-layout.cjs'), 'a MusicWindow change picks check-window-layout');
  assert.ok(real('app/components/QueueWindow.tsx', 'check-window-layout.cjs'), 'a QueueWindow change picks check-window-layout');
  assert.ok(real('app/components/WebStream.tsx', 'check-media-feed-rank.cjs'), 'a WebStream.tsx change picks check-media-feed-rank');

  // A rule file some check reads (check-reveals and check-post-reel read frontend.md).
  const ruleReader = { name: 'check-rule.cjs', path: 'Temp/check-rule.cjs' };
  write(ruleReader.path, "const rules = read('.claude/rules/frontend.md');\n");
  assert.deepEqual([...pickChecks(['.claude/rules/frontend.md'], [ruleReader], root).picked], ['check-rule.cjs'], 'a rule file picks what reads it');

  // A real repository: a moved file is both paths, a commit not on GitHub counts, and no origin/main is "cannot say".
  const repo = join(root, 'repo');
  mkdirSync(join(repo, 'app'), { recursive: true });
  const git = (...args) => execFileSync('git', ['-c', 'user.name=check', '-c', 'user.email=check@example.invalid', ...args], { cwd: repo, stdio: 'pipe' });
  git('init', '-q');
  writeFileSync(join(repo, 'app', 'old.ts'), 'export const stays = "the same text, so git calls this a rename";\n');
  git('add', '.');
  git('commit', '-qm', 'start');
  assert.equal(changedFiles(repo), null, 'with no origin/main git cannot say, and the runner then runs everything');
  git('update-ref', 'refs/remotes/origin/main', 'HEAD');
  assert.deepEqual(changedFiles(repo), [], 'nothing changed yet');
  renameSync(join(repo, 'app', 'old.ts'), join(repo, 'app', 'new.ts'));
  git('add', '.');
  assert.deepEqual(changedFiles(repo).sort(), ['app/new.ts', 'app/old.ts'], 'a moved file, staged: both paths');
  git('commit', '-qm', 'moved');
  assert.deepEqual(changedFiles(repo).sort(), ['app/new.ts', 'app/old.ts'], 'and committed but not pushed: both paths');
  writeFileSync(join(repo, 'app', 'fresh.ts'), 'export const fresh = 1;\n');
  assert.ok(changedFiles(repo).includes('app/fresh.ts'), 'a new file nobody has added counts');

  for (const file of ['package.json', 'package-lock.json', 'tsconfig.json', 'scripts/run-checks.cjs', 'scripts/checks-changed.cjs']) {
    const result = pickChecks([file], checks, root);
    assert.equal(result.all, file, `${file} moves everything, and is named as the reason`);
    assert.equal(result.picked.size, checks.length, `${file} picks every check`);
  }
} finally {
  rmSync(root, { recursive: true, force: true });
}

console.log('ok: checks:changed picks by what a check compiles, reads and walks');
