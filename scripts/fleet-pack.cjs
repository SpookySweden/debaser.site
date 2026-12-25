/*
 * Several steps on one of GitHub's computers (scripts/fleet.cjs, 2026-12-25). Most steps are one program that uses one of its four processors, and each computer needs a minute before it begins:
 * four fifths of the fleet's time went that way, while others stood in the queue. So up to three go side by side, EACH IN A COPY OF THE TREE OF ITS OWN (a git worktree) with a Temp folder of its own: a planted
 * fault written to disk in one is never seen by another.
 *
 * Never packed: what wants the whole machine or something there is one of (a build, a server, a browser, a fixed place in /tmp, sudo), and what times anything: a step whose name says so stays alone, and with
 * `--pack` the end of the run says that its times don't count.
 *
 *   node scripts/fleet-pack.cjs <the steps, as JSON in base64>      on GitHub's computer: runs them, says of each ok or FAIL, ends red if one is
 */
const { execFileSync, spawn } = require('node:child_process');
const { createHash } = require('node:crypto');
const { cpSync, createWriteStream, existsSync, mkdirSync, readFileSync, symlinkSync } = require('node:fs');
const { dirname, join, relative, resolve } = require('node:path');

const SIDE_BY_SIDE = 3;
const BY_ITSELF = /\bbuild\b|\bverify\b|\bnext\b|playwright|chromium|firefox|webkit|drive|capture|audit|\bserve|localhost|\/tmp\/|\bsudo\b|\bapt|npm ci|npm install|git (push|fetch|checkout|worktree)|\btim(e|es|ed|ing)\b|speed|bench|measure|sweep|\bcost|\bfps\b|\bms\b|hitch|swift/i;
/** Packed without being asked: they say yes or no and nothing else, and use one processor. */
const ALWAYS = /^(npx tsc\b|npm run (-s )?(typecheck|lint)\b)|--plants?\b/;

/** The steps by computer: lists of their numbers. `all`: every step that may be packed, not only those that always are. */
function pack(commands, { all = false } = {}) {
  const [alone, together] = [[], []];
  commands.forEach((command, i) => (!BY_ITSELF.test(command) && (all || ALWAYS.test(command)) ? together : alone).push(i));
  const out = alone.map((i) => [i]);
  for (let i = 0; i < together.length; i += SIDE_BY_SIDE) out.push(together.slice(i, i + SIDE_BY_SIDE));
  return out.sort((a, b) => a[0] - b[0]);
}

/** `keep`: the folder whose files are to be brought back: the second step's are put under `step-2` in it, the third's under `step-3`. */
const order = (steps, keep = '') => `node scripts/fleet-pack.cjs ${Buffer.from(JSON.stringify(keep ? { steps, keep } : steps)).toString('base64')}`;

/** The word that marks the runner's own lines: made of the steps, so that no step's own words are taken for them. */
const wordOf = (steps) => `PACK-${createHash('sha256').update(JSON.stringify(steps)).digest('hex').slice(0, 10)}`;

/** What a computer said, taken apart by step: { ok, seconds, text }. A step it never came to, or never ended, is not ok. */
function apart(text, steps) {
  const word = wordOf(steps);
  return steps.map((_, n) => {
    const from = text.indexOf(`${word} BEGIN ${n}\n`);
    const end = new RegExp(`^${word} (ok|FAIL) ${n} (\\d+)$`, 'm').exec(text);
    return { ok: end?.[1] === 'ok', seconds: Number(end?.[2] ?? 0), text: from === -1 || !end ? text.slice(-4000) : text.slice(text.indexOf('\n', from) + 1, end.index) };
  });
}

async function main() {
  const given = JSON.parse(Buffer.from(process.argv[2], 'base64').toString('utf8'));
  const [steps, keep] = Array.isArray(given) ? [given, ''] : [given.steps, given.keep];
  const root = resolve(__dirname, '..');
  const word = wordOf(steps);
  let bad = 0;
  await Promise.all(steps.map(async (step, n) => {
    const from = Date.now();
    const tree = n === 0 ? root : join(dirname(root), `pack-${n}`);
    const temp = join(dirname(root), `pack-temp-${n}`);
    mkdirSync(temp, { recursive: true });
    if (n > 0) {
      execFileSync('git', ['worktree', 'add', '--detach', '-f', tree, 'HEAD'], { cwd: root, stdio: 'ignore' });
      symlinkSync(join(root, 'node_modules'), join(tree, 'node_modules'), 'dir');
      for (const made of ['.next', 'next-env.d.ts']) if (existsSync(join(root, made)) && !existsSync(join(tree, made))) cpSync(join(root, made), join(tree, made), { recursive: true });
    }
    const log = join(temp, 'said.txt');
    const file = createWriteStream(log);
    const code = await new Promise((done) => {
      const child = spawn('bash', ['-c', step], { cwd: tree, env: { ...process.env, TMPDIR: temp }, stdio: ['ignore', 'pipe', 'pipe'] });
      for (const stream of [child.stdout, child.stderr]) stream.on('data', (piece) => file.write(piece));
      child.on('close', (n2) => done(n2 ?? 1));
      child.on('error', () => done(1));
    });
    await new Promise((done) => file.end(done));
    // (Only what this step made or changed: the same folder may hold files of the repository.)
    if (keep && n > 0 && existsSync(join(tree, keep))) {
      const made = execFileSync('git', ['ls-files', '--others', '--modified', '-z', '--', keep], { cwd: tree, encoding: 'utf8', maxBuffer: 1 << 28 }).split('\0').filter(Boolean);
      for (const one of made) if (existsSync(join(tree, one))) cpSync(join(tree, one), join(root, keep, `step-${n + 1}`, relative(keep, one)), { recursive: true });
    }
    if (code !== 0) bad += 1;
    process.stdout.write(`${word} BEGIN ${n}\n${readFileSync(log, 'utf8').replace(/\n?$/, '\n')}${word} ${code === 0 ? 'ok' : 'FAIL'} ${n} ${Math.round((Date.now() - from) / 1000)}\n`);
  }));
  process.exitCode = bad ? 1 : 0;
}

module.exports = { SIDE_BY_SIDE, apart, order, pack, wordOf };
if (require.main === module) main().catch((error) => { console.error(`pack: ${error.message}`); process.exitCode = 1; });
