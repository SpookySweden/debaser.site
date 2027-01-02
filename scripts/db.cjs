/*
 * Runs SQL against the deployed Supabase project, through the Supabase CLI:
 *
 *   npm run db -- "select count(*) from public.profiles;"
 *   npm run db -- --file supabase/cleanup/verify-live-schema.sql
 *   npm run db -- --read-only "select * from auth.users limit 5;"
 *   npm run db -- --json "select tablename from pg_tables where schemaname = 'public';"
 *   npm run db -- --cloud --read-only "select ..."   the OLD cloud project instead of the live one on Luke's PC
 *
 * Since 2026-11-18 (SPEC-self-hosting.md) it asks the live database, the self-hosted Supabase on Luke's desktop PC; the
 * notes below about the Management API, linking and the access token now apply to --cloud only.
 *
 * **Tracked in `scripts/`, not `Temp/`.** `package.json` names this file, and `Temp/` is gitignored,
 * so a copy kept there means `npm run db` does not exist on a fresh clone - the same defect
 * `read-site.cjs` and `run-checks.cjs` were moved out of. The scratch checks stay scratch; the
 * instrument a rule points at does not.
 *
 * Why it exists: every other script in `Temp/` talks to the project the way the *site* does - the
 * publishable key over PostgREST - and that key cannot run SQL. It can read the tables RLS lets it
 * read and call the functions the schema defines, and that is all; there is no SQL-over-HTTP door a
 * publishable key opens. So the checks can prove what a reader would see, and none of them can ask
 * why. This one can, and it is the same instrument the SQL editor uses: `supabase db query`, which
 * goes to the Management API with a personal access token.
 *
 * The token is the whole security story here, so it is worth being clear about what it is: a
 * **personal access token** (`sbp_...`) from https://supabase.com/dashboard/account/tokens, which
 * belongs to *you* and to every project you can see - not to this site. It is read from the
 * environment as `SUPABASE_ACCESS_TOKEN`, and the usual way to hold it is a line in `.env.local` -
 * which is gitignored, like `Temp/` but for its own reason. Nothing in `app/` ever reads it: the site is
 * built with the publishable key and nothing else, which is what keeps a bundling mistake from
 * shipping a database password to a browser.
 *
 * Two other things the CLI wants, and this script reports rather than hides when they are missing:
 *
 *   - `supabase login`, or `SUPABASE_ACCESS_TOKEN` in the environment - whichever is set wins;
 *   - `supabase link --project-ref <ref> [--password <db password>]`, once per checkout. `db query
 *     --linked` refuses without it, and the error the CLI gives is long enough to be worth
 *     translating. The project ref is derived here from `NEXT_PUBLIC_SUPABASE_URL`, which is already
 *     in `.env.local`, so there is nothing extra to find: `https://<ref>.supabase.co` is the ref.
 *
 * Writes are refused unless asked for. `db query` will happily run a `drop table`, so this script
 * looks at the statement and, when it is not a read, stops and prints what it is about to do and the
 * flag that says to do it. That is a courtesy rather than a guard - the CLI has no read-only mode -
 * but it is the difference between a typo and an outage:
 *
 *   --write      run a statement that changes something (`insert`, `update`, `alter`, `drop`, ...)
 *   --dry-run    print the statement and the command, and run nothing at all
 *
 * **What it refuses, since 2026-11-06.** A clean-up written over several lines went through `npm run db -- --write "..."`.
 * npm on Windows hands its arguments to cmd.exe, which keeps only the first line, so `delete from auth.users u` ran without its
 * `where` and removed every account on the site. So: a write through `npm run db` must come from `--file` (a file can't be cut
 * short), a `delete` or `update` must have a `where`, and anything emptying or dropping a table, or deleting from `auth`, needs
 * `--destructive` as well as `--write`. Checks hold this (`Temp/check-db-guard.cjs`).
 *
 * It writes nothing to the repository, holds no row of its own, and leaves the database as it found
 * it unless the SQL it was given says otherwise.
 */
const { execFileSync } = require('node:child_process');
const { readFileSync, existsSync, mkdtempSync, writeFileSync, rmSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join } = require('node:path');
const { guard, saidBy } = require('./db-quiet.cjs');

/** `.env.local`, read the way the other scripts read it, and the environment winning over it. */
function env() {
  const fromFile = existsSync('.env.local')
    ? Object.fromEntries(
        readFileSync('.env.local', 'utf8')
          .split(/\r?\n/)
          .filter((line) => line.includes('=') && !line.trimStart().startsWith('#'))
          .map((line) => {
            const at = line.indexOf('=');
            return [line.slice(0, at).trim(), line.slice(at + 1).trim().replace(/^["']|["']$/g, '')];
          }),
      )
    : {};

  return { ...fromFile, ...process.env };
}

/** The project, from the url the site already uses. `https://<ref>.supabase.co` is the whole trick. */
function projectRef(environment) {
  const url = environment.NEXT_PUBLIC_SUPABASE_URL;
  if (url === undefined) return undefined;

  const match = /^https:\/\/([a-z0-9]+)\.supabase\.(co|in)$/.exec(url.trim());
  return match === null ? undefined : match[1];
}

/**
 * Which database (SPEC-self-hosting.md). Since 2026-11-18 the live one is the self-hosted Supabase on Luke's desktop PC,
 * reached on this PC through its connection pooler (127.0.0.1:5432) with the password in its own settings file, which is
 * read here and never printed. `--cloud` reaches the old Supabase cloud project instead (kept as the way back, and for
 * copying its files in Stage 6), through the Management API as before. On a machine without G:\DEBASER-HOST (the laptop)
 * the live database can't be reached; it says so.
 */
const PC_SETTINGS = 'G:\\DEBASER-HOST\\supabase\\.env';
const CLOUD_REF = 'uekreahyooezywjgzirr';

function target(argv, environment) {
  if (argv.includes('--cloud')) return { kind: 'cloud', ref: projectRef(environment) ?? CLOUD_REF, label: `the OLD cloud project ${projectRef(environment) ?? CLOUD_REF}` };
  if (!existsSync(PC_SETTINGS)) return { error: 'the live database is the one on Luke\'s desktop PC (G:\\DEBASER-HOST), which this machine cannot reach. Run this on the desktop, or add --cloud for the old cloud project.' };
  const password = /^POSTGRES_PASSWORD=(.*)$/m.exec(readFileSync(PC_SETTINGS, 'utf8'))?.[1]?.trim();
  if (!password) return { error: `no POSTGRES_PASSWORD in ${PC_SETTINGS}` };
  return { kind: 'pc', url: `postgresql://postgres.debaser:${encodeURIComponent(password)}@127.0.0.1:5432/postgres?sslmode=disable`, secret: password, label: 'the live database on this PC' };
}

/**
 * The CLI, run from the repository root.
 *
 * It is invoked as `node node_modules/supabase/dist/supabase.js` rather than as `npx supabase`, and
 * that is not a style choice - it is the only form that works here. Node 24 on Windows refuses to
 * `execFileSync` a `.cmd` shim at all (`spawnSync npx.cmd EINVAL`), because the batch-file path is how
 * a shell-injection bug would arrive. `shell: true` gets around that, but then the arguments are
 * joined without escaping them, which Node itself warns about (`DEP0190`).
 *
 * Running the CLI's own entry point with the same `node` that is running this script sidesteps both:
 * no shim, no shell, no warning - and it uses the version pinned in package.json rather than whatever
 * `npx` might resolve. `npx supabase ...` typed into a terminal is unaffected; this is only about the
 * way a script spawns it.
 */
function cli(args, environment) {
  const entry = join('node_modules', 'supabase', 'dist', 'supabase.js');

  return execFileSync(process.execPath, [entry, ...args], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
    env: environment,
    // The CLI prints progress and colour to a terminal; a pipe gets neither, but a wider buffer is
    // what keeps a `select *` on a big table from being cut in half.
    maxBuffer: 32 * 1024 * 1024,
  });
}

/**
 * The statement with its comments, dollar-quoted bodies, double-quoted names, E'' strings and plain strings blanked (strings
 * become '' so they still show), in one pass left to right, so each is read as what it is: a `--` inside a string is not a
 * comment, a `'` inside a quoted name starts no string. Block comments nest in Postgres and are not followed here: one that
 * holds another `/*` is left as a bare `/*`, as one left open is, so isRead and writeProblem see a depth they can't tell and
 * treat it as a write (R1130-37, R1130-38). A dollar quote never starts inside a name (`a$b$` is one name, as in Postgres).
 * With `names`, a quoted name that is a plain word keeps its word without the quotes (`"auth".users` is auth.users,
 * `("analyze")` is analyze): for the looks where finding a word is the careful side, never for the where.
 */
// A name letter, as Postgres lexes one, is an ASCII letter, digit, _ or $, or any character past ASCII; a `--` comment also ends
// at a bare carriage return (Opus review of R1130-40).
const QUOTED = /\/\*[\s\S]*?\*\/|--[^\n\r]*|(?<![A-Za-z0-9_$\u0080-￿])\$([A-Za-z_\u0080-￿][A-Za-z0-9_\u0080-￿]*)?\$[\s\S]*?\$\1\$|"(?:[^"]|"")*"|(?<![A-Za-z0-9_$\u0080-￿])[eE]'(?:[^'\\]|\\[\s\S]|'')*'|'(?:[^']|'')*'/g;
/** A word that excuses (a where, a create function) counts only whole: `éwhere` and `whereé` are names, as in Postgres. */
const whole = (words) => new RegExp(`(?<![A-Za-z0-9_$\\u0080-\\uffff])(?:${words})(?![A-Za-z0-9_$\\u0080-\\uffff])`);
const WHERE = whole('where');
const CREATES_BODY = whole('create\\s+(?:or\\s+replace\\s+)?(?:function|trigger|policy|rule|procedure)');
const unquoted = (sql, names = false) =>
  sql.replace(QUOTED, (match) => {
    if (/^[eE]?'/.test(match)) return "''";
    if (match.startsWith('/*') && match.includes('/*', 2)) return ' /* ';
    if (names && /^"[A-Za-z_][A-Za-z0-9_$]*"$/.test(match)) return match.slice(1, -1);
    return ' ';
  });

/**
 * Is this statement allowed to change things?
 *
 * Deliberately crude: it strips the comments and quoted text, then looks at the first word left and
 * treats anything but a read keyword as a write. A `with` is a read only when no insert, update,
 * delete, merge or truncate word is left anywhere in it (`with gone as (delete ... returning id)
 * select ...` is a write: R1130-37, after the R1130-29 clean-up ran as a read), so a `with ... select
 * ... for update` counts as a write too, which is the right mistake to make - the cost of a false
 * "this is a write" is one extra flag, and the cost of a false "this is a read" is somebody's table.
 */
function isRead(sql) {
  // Quoted names kept as words: one can only add a write word or an analyze, the careful side.
  const plain = unquoted(sql, true).trimStart().toLowerCase();

  // A block comment inside another (Postgres nests them) or one left open leaves a `/*` or `*/` whose depth can't be told.
  if (/\/\*|\*\//.test(plain)) return false;
  // Anything but white space after a `;` is a second statement, and the read rule only looks at the first (R1130-40).
  if (/;[\s\S]*\S/.test(plain)) return false;
  return readWords(plain);
}

/** The read rule on a statement already stripped: `explain analyze` runs what it explains, so it is a read only when that is (R1130-38). */
function readWords(plain) {
  if (!/^(select|with|show|explain|table|values)\b/.test(plain)) return false;
  if (/^explain\b/.test(plain)) {
    const [, options, explained] = /^explain\s*(\([^()]*\)|(?:\s*\b(?:analy[sz]e|verbose)\b)*)\s*([\s\S]*)$/.exec(plain);
    return readWords(explained) || !/\banaly[sz]e\b/.test(options);
  }
  // `select ... into` makes a table (R1130-40); an `into` that is a quoted name counts too, the careful side.
  if (/\binto\b/.test(plain)) return false;
  return !/^with\b/.test(plain) || !/\b(insert|update|delete|merge|truncate)\b/.test(plain);
}

/**
 * Why this write must not run, or null. Pure, so a check can hold it. `viaNpm` is `npm run db`, whose command line loses everything
 * after a first newline with no way to tell from here; a file is read whole. Dollar-quoted bodies are left out of the look at the
 * statements: a `do $$ ... $$` block's own statements are its author's, and it always arrives from a file or from a script.
 */
function writeProblem(sql, { fromFile, viaNpm, destructive }) {
  if (viaNpm && !fromFile) return 'A write through `npm run db` must come from --file: this command line can lose everything after its first line.';
  // Quoted names: kept as words where a word means more care (`"auth".users`), blanked where it would excuse (a `"where"`).
  const plain = unquoted(sql, true).toLowerCase();
  const blind = unquoted(sql).toLowerCase().split(';');
  if (/\/\*|\*\//.test(plain)) return 'A block comment inside another, or one left open: where it ends can\'t be told here, so it could hide a where. Write it without one.';
  for (const [at, piece] of plain.split(';').entries()) {
    const text = piece.trim();
    const bare = blind[at].trim();
    if (text === '') continue;
    // A grant or revoke only names the right to update or delete (`grant select, update on t to r`): it changes no row.
    const changes = /\b(delete\s+from|update)\b/.test(text) && !CREATES_BODY.test(bare) && !/^(grant|revoke)\b/.test(bare);
    if (changes && !WHERE.test(bare)) return `No "where": this would change every row. ${describe(text)}`;
    if (destructive) continue;
    if (/\btruncate\b/.test(text) || /^drop\s+(table|schema|database)\b/.test(text)) return `This empties or drops a table, so it also needs --destructive. ${describe(text)}`;
    if (/\bdelete\s+from\s+"?auth"?\./.test(text)) return `This deletes accounts, so it also needs --destructive. ${describe(text)}`;
  }
  return null;
}

/** The statement in one line, for the summary - long ones are cut rather than printed whole. */
function describe(sql) {
  const flat = sql.replace(/\s+/g, ' ').trim();
  return flat.length <= 96 ? flat : `${flat.slice(0, 93)}...`;
}

/** The statements to run: `--file <path>`, or everything that is not a flag. */
function statement(argv) {
  const at = argv.indexOf('--file') !== -1 ? argv.indexOf('--file') : argv.indexOf('-f');

  if (at === -1) {
    return { sql: argv.filter((arg) => !arg.startsWith('-')).join(' ').trim(), from: 'the command line' };
  }

  const path = argv[at + 1];

  if (path === undefined) {
    return { error: '--file needs a path: npm run db -- --file supabase/cleanup/verify-live-schema.sql' };
  }

  if (!existsSync(path)) return { error: `no such file: ${path}` };

  return { sql: readFileSync(path, 'utf8'), from: path };
}

/** The credential, before anything is attempted, so the answer is a sentence rather than a stack. */
function hasCredential(environment) {
  if (environment.SUPABASE_ACCESS_TOKEN !== undefined) return true;

  try {
    cli(['projects', 'list', '--output-format', 'json'], environment);
    return true;
  } catch {
    return false;
  }
}

/**
 * The run itself.
 *
 * `--file` is the transport rather than a shell argument, because a multi-statement script with `$`
 * quoting in it does not survive being passed through a command line - and half of supabase/ is
 * exactly that (dollar-quoted `do $$ ... $$` blocks). The file is written to a temp directory and
 * removed in the `finally`, so nothing is left in the repository and the same statement can be run
 * twice without the second run finding a file from the first.
 */
function run(sql, from, where, environment, json) {
  const args = where.kind === 'pc' ? ['db', 'query', '--db-url', where.url] : ['db', 'query', '--linked', '--project-ref', where.ref];
  const ref = where.ref;
  if (json) args.push('--output-format', 'json');

  const dir = mkdtempSync(join(tmpdir(), 'debaser-sql-'));
  const tmp = join(dir, 'statement.sql');
  writeFileSync(tmp, sql, 'utf8');

  const started = Date.now();

  try {
    const out = cli([...args, '--file', tmp], environment);

    console.log(`${isRead(sql) ? 'read' : 'write'} :: ${from} :: ${where.label} :: ${Date.now() - started}ms`);
    console.log(`     ${describe(sql)}`);
    console.log('');
    process.stdout.write(out.trim() === '' ? '(no rows)\n' : `${out.trim()}\n`);
  } catch (error) {
    // Never the error's own message: it holds the whole command, and the command holds the password (scripts/db-quiet.cjs).
    const detail = saidBy(error, [where.secret, environment.SUPABASE_ACCESS_TOKEN]);

    // The failures that are a setup step or a credential, said in one line each. Anything else is the
    // database's own words about the statement, which is the thing worth reading.
    if (/not linked|Cannot find project ref|no linked project/i.test(detail)) {
      console.error(`the checkout is not linked to ${ref} yet. Run this once:`);
      console.error('');
      console.error(`  npx supabase link --project-ref ${ref}`);
      console.error('');
      console.error('It asks for the database password (Dashboard -> Project Settings -> Database).');
    } else if (/Unauthorized|Invalid access token|401|403/i.test(detail)) {
      console.error('the token was refused. Make a new one at');
      console.error('https://supabase.com/dashboard/account/tokens and put it in SUPABASE_ACCESS_TOKEN.');
    } else {
      console.error(detail);
    }

    process.exitCode = 1;
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

function main() {
  const argv = process.argv.slice(2);
  const environment = env();
  const json = argv.includes('--json');
  const readOnly = argv.includes('--read-only');
  const write = argv.includes('--write');
  const dryRun = argv.includes('--dry-run');

  const { sql, from, error } = statement(argv);

  if (error !== undefined) {
    console.error(error);
    process.exitCode = 1;
    return;
  }

  if (sql.length === 0) {
    console.error('nothing to run. Either:');
    console.error('  npm run db -- "select count(*) from public.profiles;"');
    console.error('  npm run db -- --file supabase/cleanup/verify-live-schema.sql');
    process.exitCode = 1;
    return;
  }

  if (readOnly && !isRead(sql)) {
    console.error('--read-only was given but the statement is not a read:');
    console.error(`  ${describe(sql)}`);
    console.error('Drop the flag if it is meant to change something.');
    process.exitCode = 1;
    return;
  }

  // Which database, before anything is printed: a dry run names it in its command.
  const where = target(argv, environment);
  if (where.error !== undefined) {
    console.error(where.error);
    process.exitCode = 1;
    return;
  }

  // A dry run is a preview, so it is answered before the write guard: seeing what a migration would
  // do is exactly the case a dry run is for, and it runs nothing either way.
  if (dryRun) {
    console.log(where.kind === 'pc' ? 'npx supabase db query --db-url <the live database on this PC> --file <temp>' : `npx supabase db query --linked --project-ref ${where.ref} --file <temp>`);
    console.log('(nothing is run)');
    console.log('');
    console.log(sql.trim());
    return;
  }

  // A write stops here unless it was asked for, and the SQL is printed rather than the flag, so the
  // review is of what is about to happen.
  if (!isRead(sql) && !write) {
    console.error('this statement changes the database:');
    console.error('');
    console.error(sql.trim());
    console.error('');
    console.error('Nothing was run. Re-run with --write to do it, or --dry-run to see the command.');
    process.exitCode = 1;
    return;
  }

  if (!isRead(sql)) {
    const fromFile = argv.includes('--file') || argv.includes('-f');
    const problem = writeProblem(sql, { fromFile, viaNpm: environment.npm_lifecycle_event === 'db', destructive: argv.includes('--destructive') });
    if (problem !== null) {
      console.error(`refused, and nothing was run. ${problem}`);
      process.exitCode = 1;
      return;
    }
  }

  if (where.kind === 'cloud' && !hasCredential(environment)) {
    console.error('no Supabase credential. One of these:');
    console.error('');
    console.error('  $env:SUPABASE_ACCESS_TOKEN = "sbp_..."   # this shell only');
    console.error('  SUPABASE_ACCESS_TOKEN=sbp_...            # a line in .env.local, gitignored');
    console.error('  npx supabase login                        # stores it for the machine, in the browser');
    console.error('');
    console.error('A token is made at https://supabase.com/dashboard/account/tokens - it is a *personal*');
    console.error('access token: it belongs to your account and reaches every project you can see, not just');
    console.error('this one. That is why it lives in .env.local and never in app/ or .env.production.');
    process.exitCode = 1;
    return;
  }

  run(sql, from, where, environment, json);
}

if (require.main === module) {
  guard();
  main();
}

module.exports = { isRead, writeProblem };
