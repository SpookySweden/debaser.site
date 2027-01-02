/*
 * What a database script may say when something fails (2 January 2027: a failed `npm run db` printed its whole command, and
 * the command held the database's address with its password).
 *
 * Node puts the full command line into the error of a program that fails (`error.message`, `spawnargs`, the stack). So no
 * database script prints an error as it comes: it prints `saidBy(error, secrets)`. Three guards, each enough by itself:
 * the command is never part of it; any address with a login in it is cut out, whoever wrote it; each secret the script holds is
 * cut out as it is and as an address spells it. Checked by Temp/check-db-quiet.cjs, with made-up passwords.
 */
const { spawn } = require('node:child_process');

const GONE = '***';

/** `text` without any login: addresses like scheme://name:password@host, `PGPASSWORD=...`, Supabase tokens, and the secrets given. */
function quiet(text, secrets = []) {
  let out = String(text ?? '');
  // The longest first, so that a secret inside another never leaves the rest of it behind. Every spelling an address may use.
  const spelt = [...new Set(secrets.filter((s) => typeof s === 'string' && s.length > 0).flatMap((s) => [s, encodeURIComponent(s), encodeURI(s), JSON.stringify(s).slice(1, -1)]))].sort((a, b) => b.length - a.length);
  for (const one of spelt) out = out.split(one).join(GONE);
  return out
    .replace(/\b([a-z][a-z0-9+.-]*):\/\/[^\s"'`<>]*@[^\s"'`<>]*/gi, '$1://' + GONE)
    .replace(/\b((?:PG|POSTGRES_|SUPABASE_DB_)PASSWORD)\s*[=:]\s*("[^"]*"|'[^']*'|\S+)/gi, `$1=${GONE}`)
    .replace(/\bpassword=("[^"]*"|'[^']*'|\S+)/gi, `password=${GONE}`)
    .replace(/\bsbp_[A-Za-z0-9]+/g, GONE);
}

/** Why a program failed, in words of our own: what it wrote, else how it ended. Never the command, never `error.message`. */
function saidBy(error, secrets = []) {
  const wrote = quiet(`${error?.stdout?.toString() ?? ''}\n${error?.stderr?.toString() ?? ''}`, secrets).trim();
  if (wrote !== '') return wrote;
  // An error that is no failed program carries no command: its own words, cleaned, are the useful ones.
  if (error?.spawnargs === undefined && error?.status === undefined && error?.signal === undefined && !/^Command failed|^spawn/.test(error?.message ?? '')) return quiet(error?.message ?? error, secrets);
  if (error.code === 'ETIMEDOUT') return 'the program was stopped: it took too long. It wrote nothing.';
  if (typeof error.code === 'string') return `the program could not be run (${error.code}).`;
  if (error.signal) return `the program was stopped (${error.signal}). It wrote nothing.`;
  return `the program failed (exit ${error.status ?? 'unknown'}) and wrote nothing about why. A machine under full load can do that: try once more when it is calm.`;
}

/** Runs a program and passes on what it writes as it comes, line by line, through `quiet`. Gives its exit number. */
function runQuietly(command, args, { secrets = [], env, cwd, out = process.stdout, err = process.stderr } = {}) {
  return new Promise((done) => {
    const child = spawn(command, args, { env, cwd, stdio: ['inherit', 'pipe', 'pipe'], windowsHide: true });
    const through = (from, to) => {
      let rest = '';
      let asking;
      from.setEncoding('utf8');
      from.on('data', (piece) => {
        clearTimeout(asking);
        const lines = (rest + piece).split('\n');
        rest = lines.pop();
        for (const line of lines) to.write(`${quiet(line, secrets)}\n`);
        // A question stands on a line that hasn't ended yet: shown once it has stood a moment, so that it can be answered.
        if (/[?:\])]\s*$/.test(rest)) asking = setTimeout(() => { to.write(quiet(rest, secrets)); rest = ''; }, 300);
      });
      from.on('end', () => { clearTimeout(asking); if (rest !== '') to.write(quiet(rest, secrets)); });
    };
    through(child.stdout, out);
    through(child.stderr, err);
    child.on('error', (error) => { err.write(`${saidBy(Object.assign(error, { spawnargs: [] }), secrets)}\n`); done(1); });
    child.on('close', (code) => done(code ?? 1));
  });
}

/** From here on, an error nobody caught says what went wrong, not what was being run. */
function guard(secrets = () => []) {
  const last = (error) => { process.stderr.write(`${saidBy(error, secrets())}\n`); process.exit(1); };
  process.on('uncaughtException', last);
  process.on('unhandledRejection', last);
}

module.exports = { quiet, saidBy, runQuietly, guard };
