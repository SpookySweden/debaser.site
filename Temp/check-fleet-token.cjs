/*
 * THE FLEET'S SIGN-IN (scripts/fleet-token.cjs) and its branch asks without git (scripts/fleet-wait.cjs). Nothing is sent:
 * `gh`, `git` and GitHub are stand-ins.
 *   node Temp/check-fleet-token.cjs
 */
const assert = require('node:assert/strict');
const path = require('node:path');
const at = process.env.FLEET_SCRIPTS ?? path.join(__dirname, '..', 'scripts');
const { signIn, WAIT_MS } = require(path.join(at, 'fleet-token.cjs'));
const { github } = require(path.join(at, 'fleet-wait.cjs'));

let claims = 0;
const ok = (what, that) => { assert.ok(that, what); claims += 1; console.log(`ok   ${what}`); };

(async () => {
  const asked = [];
  const stand = (answers) => (command, args, options) => { asked.push({ command, args, options }); return answers[command]; };
  const GIT = { status: 0, stdout: 'protocol=https\nhost=github.com\nusername=x\npassword=from-git\n' };
  ok('gh answers: its token is taken and git is not asked', signIn({ spawn: stand({ gh: { status: 0, stdout: 'from-gh\n' } }) }) === 'from-gh' && asked.length === 1);
  ok('both are asked with a time limit', WAIT_MS <= 60000 && asked[0].options.timeout === WAIT_MS);
  {
    const low = require('node:os').constants.priority.PRIORITY_BELOW_NORMAL;
    let now = low;
    const priority = { get: () => now, set: (value) => { now = value; } };
    const seen = [];
    signIn({ priority, spawn: () => { seen.push(now); return { status: 1, stdout: '' }; } });
    ok('a waiter that stands behind a game asks both at normal priority, then stands where it did', seen.join() === '0,0' && now === low);
    now = 0;
    signIn({ priority, spawn: () => ({ status: 0, stdout: 't' }) });
    ok('one at normal is left as it is', now === 0);
  }
  asked.length = 0;
  ok('gh hangs (ended by its time limit): git\'s credential helper answers', signIn({ spawn: stand({ gh: { status: null, stdout: '' }, git: GIT }) }) === 'from-git' && asked[1].args.join(' ') === 'credential fill');
  ok('the helper is never let ask a person', asked[1].options.env.GCM_INTERACTIVE === 'never' && asked[1].options.env.GIT_TERMINAL_PROMPT === '0' && asked[1].options.timeout === WAIT_MS);
  ok('no token is ever put on a command line', asked.every((one) => !one.args.join(' ').match(/from-|token=|password=/)));
  ok('neither answers: nothing, so the send says "try again"', signIn({ spawn: stand({ gh: { status: 1, stdout: '' }, git: { status: null, stdout: '' } }) }) === '');

  const calls = [];
  const answer = (status, body) => ({ status, ok: status < 300, headers: { get: () => null }, json: async () => body, text: async () => '', body: null });
  let next = answer(200, [{ ref: 'refs/heads/fleet/X-abc', object: { sha: 'a'.repeat(40) } }]);
  const gh = github({ repo: 'o/r', token: 't', sleep: async () => {}, fetch: async (url, options) => { calls.push({ url, method: options.method ?? 'GET' }); if (next instanceof Error) throw next; return next; } });
  ok('the branches under a name come from GitHub itself, as sha and name', JSON.stringify(await gh.refs('fleet/X-')) === JSON.stringify([['a'.repeat(40), 'fleet/X-abc']]) && calls[0].url.endsWith('repos/o/r/git/matching-refs/heads/fleet/X-'));
  next = answer(204, null);
  ok('a branch is deleted there', (await gh.remove('fleet/X-abc')) === true && calls[1].method === 'DELETE' && calls[1].url.endsWith('git/refs/heads/fleet/X-abc'));
  next = answer(422, null);
  ok('one that is gone already counts as done', (await gh.remove('fleet/X-abc')) === true);
  next = answer(500, null);
  ok('GitHub did not: said so, and git is used instead', (await gh.remove('fleet/X-abc')) === false);
  next = new Error('no connection');
  ok('no connection: no list (git is asked instead), never an empty one', (await gh.refs('fleet/Y-')) === null);
  console.log(`${claims}/${claims} checks passed: the fleet's sign-in and branches`);
})().catch((error) => { console.error(`FAILED: ${error.message}`); process.exit(1); });
