/*
 * WHERE A RUN OF THE FLEET GOES (scripts/fleet-places.cjs): one setting (the git remote `fleet2`), and without it as before.
 * Nothing is asked of GitHub or git: both are stand-ins.
 *   node Temp/check-fleet-places.cjs
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const at = process.env.FLEET_SCRIPTS ?? path.join(__dirname, '..', 'scripts');
const { choose, jobsRunning, places, waiting } = require(path.join(at, 'fleet-places.cjs'));

let claims = 0;
const ok = (what, that) => { assert.ok(that, what); claims += 1; console.log(`ok   ${what}`); };
const remotes = (set) => (list) => { const url = set[list[2].replace(/^remote\.|\.url$/g, '')]; if (!url) throw new Error('No such remote'); return url; };
const here = 'https://github.com/owner/debaser.site.git';

(async () => {
  ok('without the remote there is one place, this repository', JSON.stringify(places(remotes({ origin: here }))) === JSON.stringify([{ remote: 'origin', repo: 'owner/debaser.site', limit: 40 }]));
  const two = places(remotes({ origin: here, fleet2: 'https://github.com/some-org/debaser.site.git' }));
  ok('with it there are two, the second with the free plan\'s 20', two.length === 2 && two[1].repo === 'some-org/debaser.site' && two[1].limit === 20);
  ok('an ssh address is read the same', places(remotes({ origin: here, fleet2: 'git@github.com:some-org/debaser.site.git' }))[1].repo === 'some-org/debaser.site');
  ok('the same repository under a second name is no second place', places(remotes({ origin: here, fleet2: here.toUpperCase().replace('HTTPS://GITHUB.COM', 'https://github.com').replace('.GIT', '.git') })).length === 1);

  const three = places(remotes({ origin: here, fleet2: 'https://github.com/some-org/debaser.site.git', fleet3: 'https://github.com/another/debaser.site.git' }));
  ok('with two settings there are three, 80 computers', three.map((p) => p.remote).join() === 'origin,fleet2,fleet3' && three.reduce((n, p) => n + p.limit, 0) === 80);
  ok('the third named like the second is not counted twice, and a fourth setting is never read', places(remotes({ origin: here, fleet2: 'https://github.com/some-org/debaser.site.git', fleet3: 'https://github.com/SOME-ORG/debaser.site.git', fleet4: 'https://github.com/x/debaser.site.git' })).length === 2);
  const of3 = (a, b, c) => choose([{ ...three[0], load: a }, { ...three[1], load: b }, { ...three[2], load: c }]).remote;
  ok('of three, the one where least waits for its computers', of3({ queued: 9, running: 9 }, { queued: 3, running: 9 }, { queued: 0, running: 2 }) === 'fleet3' && of3({ queued: 9, running: 9 }, { queued: 0, running: 1 }, { queued: 0, running: 2 }) === 'fleet2');
  const load = (a, b) => [{ ...two[0], load: a }, { ...two[1], load: b }];
  const pick = (a, b) => choose(load(a, b)).remote;
  ok('nothing waits here: the run stays here, whatever is free there', pick({ queued: 0, running: 12 }, { queued: 0, running: 0 }) === 'origin');
  ok('runs wait here and none there: it goes there', pick({ queued: 5, running: 12 }, { queued: 0, running: 1 }) === 'fleet2');
  ok('both wait: to the one where less waits for each computer', pick({ queued: 2, running: 10 }, { queued: 4, running: 10 }) === 'origin' && pick({ queued: 8, running: 10 }, { queued: 1, running: 5 }) === 'fleet2');
  ok('one that could not be asked is not chosen', pick({ queued: 9, running: 9 }, null) === 'origin' && pick(null, { queued: 9, running: 9 }) === 'fleet2');
  ok('a tie stays here', pick({ queued: 2, running: 0 }, { queued: 1, running: 0 }) === 'origin');

  ok('a further place where something has waited over ten minutes is full, however short its line', pick({ queued: 9, running: 12 }, { queued: 1, running: 0, stale: true }) === 'origin' && of3({ queued: 20, running: 9 }, { queued: 3, running: 9 }, { queued: 1, running: 0, stale: true }) === 'fleet2');
  const ago = (min) => ({ total_count: 1, workflow_runs: [{ created_at: new Date(1e12 - min * 60000).toISOString() }] });
  const staleAt = (min) => waiting(async (p) => (p.includes('queued') ? ago(min) : { total_count: 0 }), () => 1e12);
  ok('it is told from the oldest waiting run: eleven minutes is, nine is not', (await staleAt(11)).stale === true && (await staleAt(9)).stale === false);
  const asks = [];
  const api = (answers) => async (p) => { asks.push(p); return answers(p); };
  ok('a look is two asks: how many runs wait, how many run', JSON.stringify(await waiting(api((p) => ({ total_count: p.includes('queued') ? 3 : 7 })))) === '{"queued":3,"running":7,"stale":false}' && asks.length === 2);
  ok('an answer that did not come is "could not be asked", never "nothing waits"', (await waiting(api((p) => (p.includes('queued') ? { total_count: 0 } : null)))) === null);
  const jobsApi = api((p) => (p.includes('/jobs') ? { jobs: [{ status: 'in_progress' }, { status: 'queued' }, { status: 'in_progress' }, { status: 'completed' }] } : { workflow_runs: p.includes('status=queued') ? [{ id: 3 }, { id: 2 }] : [{ id: 1 }, { id: 2 }] }));
  ok('counting by hand counts the jobs that run, in runs called "queued" too, and each run once', (await jobsRunning(jobsApi)) === 6);

  const fleet = fs.readFileSync(path.join(__dirname, '..', 'scripts', 'fleet.cjs'), 'utf8');
  // Only fleet/ branches are ever pushed, to either place: every push in the waiter names refs/heads/<a fleet branch>.
  const pushes = [...fleet.matchAll(/\['push', '-q', [^\]]*\]/g)].map((m) => m[0]);
  ok('every push the fleet makes names one fleet branch, nothing else', pushes.length >= 3 && pushes.every((push) => /refs\/heads\/\$\{(branch|asked|name)\}/.test(push)) && !/--all|--mirror|--tags/.test(pushes.join(' ')));
  ok('no account or organisation is named in the code', !/github\.com\/[A-Za-z0-9-]+\/debaser/.test(fleet + fs.readFileSync(path.join(at, 'fleet-places.cjs'), 'utf8').replace(/<organisation>/g, '')));
  console.log(`${claims}/${claims} checks passed: where a run of the fleet goes`);
})().catch((error) => { console.error(`FAILED: ${error.message}`); process.exit(1); });
