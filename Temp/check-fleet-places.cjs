/*
 * WHERE A RUN OF THE FLEET GOES (scripts/fleet-places.cjs): one setting (the git remote `fleet2`), and without it as before.
 * Nothing is asked of GitHub or git: both are stand-ins.
 *   node Temp/check-fleet-places.cjs
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const at = process.env.FLEET_SCRIPTS ?? path.join(__dirname, '..', 'scripts');
const { jobsRunning, loadAt, places, share } = require(path.join(at, 'fleet-places.cjs'));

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
  const busy = (jobs, stale = false) => ({ jobs, peak: 0, stale });
  const three3 = (a, b, c) => [{ ...three[0], load: a }, { ...three[1], load: b }, { ...three[2], load: c }];
  const said = (found, need) => share(found, need).map((part) => `${part.place.remote} ${part.count}`).join(', ');
  ok('a run goes whole to where most is free, this repository on a tie', said(three3(busy(40), busy(4), busy(12)), 7) === 'fleet2 7' && said(three3(busy(0), busy(0), busy(0)), 7) === 'origin 7');
  ok('nothing stands in a line while computers sit free elsewhere', said(three3(busy(53), busy(4), busy(4)), 7) === 'fleet2 7');
  ok('a run larger than what is free in one place is shared by two, each by what it has free', said(three3(busy(34), busy(8), busy(16)), 16) === 'fleet2 11, origin 5' && said(three3(busy(0), busy(0), busy(0)), 24) === 'origin 12, fleet2 12');
  ok('no run counts on more than 16 computers in one place', said(three3(busy(0), null, null), 20) === 'origin 20' && said(three3(busy(0), busy(0), busy(20)), 16) === 'origin 16');
  ok('a small run is not cut up', said(three3(busy(38), busy(18), busy(19)), 3) === 'origin 3');
  ok('with nothing free, the shortest line for its size', said(three3(busy(60), busy(40), busy(25)), 5) === 'fleet3 5');
  ok('one where something has stood over ten minutes, or that could not be asked, gets nothing', said(three3(busy(40), busy(0, true), busy(5)), 5) === 'fleet3 5' && said(three3(null, null, null), 5) === 'origin 5');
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
  ok('a reading under two minutes old is handed on, and nothing is asked', (await loadAt(there, () => T + 60000, seen)).jobs === 3 && called.length === 0);
  await loadAt(there, () => T + 150000, seen);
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
