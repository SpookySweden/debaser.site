/**
 * The build's file lists stay out of the scratch folders.
 *
 * `next build` writes, for every server route, a list of the project files that route needs at run time
 * (`.next/server/app/**\/*.nft.json`), and Turbopack reads and hashes every file on those lists while it
 * writes them. On 2026-10-21 the two upload routes (`app/api/music/upload`, `app/api/profile/avatar`)
 * listed about 3,900 files under `Temp/` - their `path.join(directory, `${name}-${stamp}${ext}`)` was read
 * by the tracer as "every file in the project with a dash in its path" - so a headless Chrome running on a
 * profile under `Temp/browse/` (a locked `Cookies-journal`, a locked `Sessions/` file) crashed every
 * session's build with "Failed to write app endpoint /page ... being used by another process". The fix
 * was a `/* turbopackIgnore: true *\/` on that inner `path.join`. `outputFileTracingExcludes` does NOT
 * help: it is applied after Turbopack has already read the files.
 *
 * So this reads the lists the last build actually wrote and holds four things:
 *
 *   1. no route lists a file under `Temp/` or `.claude/`;
 *   2. the upload routes list no project files at all (they only write; node_modules and chunks are fine);
 *   3. the `/assets/[...path]` route still lists every file in `assets/` - the `outputFileTracingIncludes`
 *      in next.config.ts is what ships the artwork on Vercel, and losing it would break every picture;
 *   4. the build is newer than the files it is about, or it proves nothing - run `npm run build` first.
 *
 * A STALE build (R1201-08, coordinator 2026-12-01) is none at all (no .next/server/app, or no list for an upload route), or
 * one whose upload-route lists are older (file time) than next.config.ts or either upload route's source. In a plain run
 * that is NOT JUDGED: one "NOT JUDGED: stale build: ..." line and exit 3, which run-checks counts apart, never as passed
 * (SERVER's .next is often older than the code because verify built on a worker). In a run that has just built
 * (DEBASER_JUST_BUILT=1: verify:clean, a whole checks:changed with --build) a stale build is a FAILURE. Faults 1 and 2 in
 * an old list fail either way (a list that reaches Temp/ crashes builds whatever changed); 3 waits for a fresh build.
 *
 * Steps: none to compile. It reads `.next/`, so it needs a build (`npm run verify` runs one).
 */
const { existsSync, readdirSync, readFileSync, statSync } = require('node:fs');
const path = require('node:path');

const ROOT = process.cwd();
const APP = path.join(ROOT, '.next', 'server', 'app');
const failures = [];
const JUST_BUILT = process.env.DEBASER_JUST_BUILT === '1';
/** A stale build: not judged in a plain run (exit 3, run-checks counts it apart), a failure right after a build. */
function staleBuild(why) {
  if (JUST_BUILT) {
    console.log(`FAIL stale build right after a build: ${why}`);
    process.exit(1);
  }
  console.log(`NOT JUDGED: stale build: ${why}; \`npm run build\` here, then run this check again to judge it`);
  process.exit(3);
}

if (!existsSync(APP)) staleBuild('no .next/server/app (no build in this folder)');

/** Every trace file, with its route and its entries resolved to project-relative paths. */
const traces = [];
function walk(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full);
    else if (entry.name.endsWith('.nft.json')) {
      const files = JSON.parse(readFileSync(full, 'utf8')).files.map((file) =>
        path.relative(ROOT, path.resolve(path.dirname(full), file)).split(path.sep).join('/'),
      );
      const route = path.relative(APP, full).split(path.sep).join('/').replace(/\.js\.nft\.json$/, '');
      traces.push({ route, full, files });
    }
  }
}
walk(APP);

const own = (file) => !file.startsWith('node_modules/') && !file.startsWith('.next/');

// 4. freshness, first: a stale list would make every other answer about old code.
const sources = ['next.config.ts', 'app/api/music/upload/route.ts', 'app/api/profile/avatar/route.ts'];
const stale = [];
for (const route of ['api/music/upload/route', 'api/profile/avatar/route']) {
  const trace = traces.find((t) => t.route === route);
  if (trace === undefined) {
    stale.push(`no list for ${route}`);
    continue;
  }
  const built = statSync(trace.full).mtimeMs;
  for (const source of sources) {
    if (statSync(path.join(ROOT, source)).mtimeMs > built && !stale.includes(`${source} is newer than the build`)) {
      stale.push(`${source} is newer than the build`);
    }
  }
}

// 1. nothing from the scratch folders, anywhere.
for (const { route, files } of traces) {
  const scratch = files.filter((file) => file.startsWith('Temp/') || file.startsWith('.claude/'));
  if (scratch.length > 0) failures.push(`${route} lists ${scratch.length} scratch files, e.g. ${scratch[0]}`);
}

// 2. the upload routes ship nothing of the project.
for (const route of ['api/music/upload/route', 'api/profile/avatar/route']) {
  const trace = traces.find((t) => t.route === route);
  const project = trace === undefined ? [] : trace.files.filter(own);
  if (project.length > 0) failures.push(`${route} lists ${project.length} project files, e.g. ${project[0]}`);
}

// 3. the artwork route still ships all of assets/.
const assetFiles = [];
(function list(dir) {
  for (const entry of readdirSync(path.join(ROOT, dir), { withFileTypes: true })) {
    const rel = `${dir}/${entry.name}`;
    if (entry.isDirectory()) list(rel);
    else assetFiles.push(rel);
  }
})('assets');
const assetTrace = traces.find((t) => t.route === 'assets/[...path]/route');
const shipped = new Set(assetTrace === undefined ? [] : assetTrace.files);
const missing = assetFiles.filter((file) => !shipped.has(file));
if (stale.length === 0) {
  if (assetTrace === undefined) failures.push('no trace for assets/[...path]/route');
  else if (missing.length > 0) failures.push(`/assets route is missing ${missing.length} artwork files, e.g. ${missing[0]}`);
}

if (failures.length > 0) {
  console.log(`FAIL ${failures[0]}${failures.length > 1 ? ` (+${failures.length - 1} more)` : ''}`);
  for (const failure of failures.slice(1)) console.log(`     ${failure}`);
  process.exit(1);
}
if (stale.length > 0) staleBuild(stale.join(', '));

console.log(
  `${traces.length} route file lists, none reach Temp/ or .claude/; the upload routes ship no project files; /assets ships all ${assetFiles.length} artwork files`,
);
