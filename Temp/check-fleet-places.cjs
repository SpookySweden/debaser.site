/*
 * WHERE A RUN OF THE FLEET GOES (scripts/fleet-places.cjs): one setting (the git remote `fleet2`), and without it as before.
 * Nothing is asked of GitHub or git: both are stand-ins.
 *   node Temp/check-fleet-places.cjs
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const at = process.env.FLEET_SCRIPTS ?? path.join(__dirname, '..', 'scripts');
const { capOf, choose, jobsRunning, loadAt, places } = require(path.join(at, 'fleet-places.cjs'));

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
  const with3 = (a, b) => [{ ...three[0], load: null }, { ...three[1], load: a }, { ...three[2], load: b }];
  const pick = (a, b, need = 1) => choose(with3(a, b), need).remote;
  const l = (jobs, peak, stale = false) => ({ jobs, peak, stale });
  ok('a further place takes a run that fits under its limit of the moment, whatever the line here', pick(l(0, 0), l(0, 0)) === 'fleet2' && pick(l(0, 0), l(0, 0), 7) === 'fleet2');
  ok('its limit: the most of the last ten minutes, never under 5, plus 2, never over the plan\'s 20', capOf({ limit: 20, load: l(0, 0) }) === 7 && capOf({ limit: 20, load: l(0, 13) }) === 15 && capOf({ limit: 20, load: l(0, 20) }) === 20);
  ok('more than that stays here', pick(l(7, 5), l(7, 5)) === 'origin' && pick(l(0, 0), l(0, 0), 8) === 'origin');
  ok('the one with most room', pick(l(10, 13), l(2, 11)) === 'fleet3' && pick(l(2, 13), l(6, 13)) === 'fleet2');
  ok('one where something has stood over ten minutes, or that could not be asked, gets nothing', pick(l(0, 9, true), l(0, 0)) === 'fleet3' && pick(null, l(9, 0)) === 'origin');
  const T = 1e12;
  const iso = (min) => new Date(T - min * 60000).toISOString();
  const called = [];
  const api = (runs, jobs) => async (p) => { called.push(p); return p.includes('/jobs') ? { jobs: jobs[p.split('/')[2]] } : { workflow_runs: runs }; };
  const J = (status) => ({ status });
  const there = api([{ id: 1, status: 'in_progress', created_at: iso(3) }, { id: 2, status: 'completed', created_at: iso(30) }], { 1: [J('in_progress'), J('in_progress'), J('queued'), J('completed')] });
  const seen = [{ at: T - 70 * 60000, jobs: 20, running: 19, stale: false }, { at: T - 20 * 60000, jobs: 9, running: 9, stale: false }];
  const read = await loadAt(there, () => T, seen);
  ok('what stands there is read from the open runs alone: running and waiting, and the most seen in the last hour', read.jobs === 3 && read.peak === 9 && read.stale === false && called.length === 2 && seen.length === 2);
  called.length = 0;
  ok('a reading under 90 seconds old is handed on, and nothing is asked', (await loadAt(there, () => T + 60000, seen)).jobs === 3 && called.length === 0);
  await loadAt(there, () => T + 100000, seen);
  ok('an older one is read again', called.length === 2);
  ok('an old waiting run is told, and no answer is "could not be asked"', (await loadAt(api([{ id: 1, status: 'queued', created_at: iso(11) }], { 1: [] }), () => T)).stale === true && (await loadAt(async () => null)) === null);

  const asks = [];
  const api2 = (answers) => async (p) => { asks.push(p); return answers(p); };
  const jobsApi = api2((p) => (p.includes('/jobs') ? { jobs: [{ status: 'in_progress' }, { status: 'queued' }, { status: 'in_progress' }, { status: 'completed' }] } : { workflow_runs: p.includes('status=queued') ? [{ id: 3 }, { id: 2 }] : [{ id: 1 }, { id: 2 }] }));
  ok('counting by hand counts the jobs that run, in runs called "queued" too, and each run once', (await jobsRunning(jobsApi)) === 6);

  const fleet = fs.readFileSync(path.join(__dirname, '..', 'scripts', 'fleet.cjs'), 'utf8');
  // Only fleet/ branches are ever pushed, to either place: every push in the waiter names refs/heads/<a fleet branch>.
  const pushes = [...fleet.matchAll(/\['push', '-q', [^\]]*\]/g)].map((m) => m[0]);
  ok('every push the fleet makes names one fleet branch, nothing else', pushes.length >= 3 && pushes.every((push) => /refs\/heads\/\$\{(branch|asked|name)\}/.test(push)) && !/--all|--mirror|--tags/.test(pushes.join(' ')));
  ok('no account or organisation is named in the code', !/github\.com\/[A-Za-z0-9-]+\/debaser/.test(fleet + fs.readFileSync(path.join(at, 'fleet-places.cjs'), 'utf8').replace(/<organisation>/g, '')));
  console.log(`${claims}/${claims} checks passed: where a run of the fleet goes`);
})().catch((error) => { console.error(`FAILED: ${error.message}`); process.exit(1); });
