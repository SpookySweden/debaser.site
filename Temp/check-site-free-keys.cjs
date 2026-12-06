/*
 * check-site-free-keys: scripts/setup/site-free-keys.cjs, which copies the free-model keys into the live site's key file.
 * Every path is a stand-in folder under the system temp, the values are plainly fake, and the merge script under test is the
 * REAL scripts/host/merge-pasted-keys.cjs with its G:\ paths pointed at the stand-in folder and the three names added (what
 * LEAGUEBOT's push 5 does). Nothing here touches G:\DEBASER-HOST or a real key.
 */
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { run, NAMES } = require('../scripts/setup/site-free-keys.cjs');

let passed = 0;
let failed = 0;
const ok = (label, good, detail = '') => {
  if (good) passed += 1;
  else { failed += 1; console.log(`FAIL ${label}${detail ? `: ${detail}` : ''}`); }
};

const VALUES = { GROQ_API_KEY: 'gsk_STANDIN_groq_value_0001', CLOUDFLARE_ACCOUNT_ID: 'standin0account0id0000000000000002', CLOUDFLARE_AI_TOKEN: 'standin_cf_token_value_0003' };
const realMerge = fs.readFileSync(path.join(__dirname, '..', 'scripts', 'host', 'merge-pasted-keys.cjs'), 'utf8');

function world(options = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'fm-sitekeys-'));
  const f = (name) => path.join(dir, name);
  const mergeText = options.merge ?? realMerge
    .replace(/paste: '[^']*site-keys-paste[.]txt'/, () => `paste: ${JSON.stringify(f('site-keys-paste.txt'))}`)
    .replace(/file: '[^']*site[.]env'/, () => `file: ${JSON.stringify(f('site.env'))}`)
    .replace("'TWITCH_CLIENT_SECRET']", options.stock ? "'TWITCH_CLIENT_SECRET']" : "'TWITCH_CLIENT_SECRET', 'GROQ_API_KEY', 'CLOUDFLARE_ACCOUNT_ID', 'CLOUDFLARE_AI_TOKEN']")
    // Push 5 put the names in the real script: "stock" (the script before push 5) takes them out again.
    .replace(/,\s*\/\/[^\n]*\n\s*'GROQ_API_KEY', 'CLOUDFLARE_ACCOUNT_ID', 'CLOUDFLARE_AI_TOKEN'\]/, (m) => (options.stock ? ']' : m));
  fs.writeFileSync(f('merge.cjs'), mergeText);
  fs.writeFileSync(f('site.env'), options.siteEnv ?? 'TMDB_READ_TOKEN=tmdb-standin\nYOUTUBE_API_KEY=\nANTHROPIC_API_KEY=anthropic-standin\n');
  fs.writeFileSync(f('site-keys-paste.txt'), 'TMDB_READ_TOKEN=\nGROQ_API_KEY=\n');
  const main = (names, extra = '') => fs.writeFileSync(f('.env.local'), `${names.map((n) => `${n}=${VALUES[n]}`).join('\r\n')}\r\n${extra}`);
  main(options.main ?? ['GROQ_API_KEY']);
  const go = (flags = []) => {
    const lines = [];
    const status = run(['--env', f('.env.local'), '--site-env', f('site.env'), '--paste', f('site-keys-paste.txt'), '--merge', f('merge.cjs'), '--done', f('done.txt'), ...flags], (l) => lines.push(l));
    return { status, out: lines.join('\n') };
  };
  const read = (name) => (fs.existsSync(f(name)) ? fs.readFileSync(f(name), 'utf8') : null);
  const backups = () => fs.readdirSync(dir).filter((n) => n.startsWith('site.env.before-free-keys'));
  return { dir, f, main, go, read, backups };
}
const noValue = (text) => Object.values(VALUES).every((v) => !String(text).includes(v));

// 1. Not ready: the merge script does not know the names yet (the state before push 5): nothing at all is changed.
{
  const w = world({ stock: true });
  const before = w.read('site.env');
  const r = w.go();
  ok('not ready while the merge script does not know the names: exit 2', r.status === 2, `${r.status} ${r.out}`);
  ok('...and it says why in plain words', /not ready/.test(r.out) && /push 5/.test(r.out), r.out);
  ok('...site.env is untouched, no backup, no done-file', w.read('site.env') === before && w.backups().length === 0 && w.read('done.txt') === null);
  ok('...the paste file is untouched too', w.read('site-keys-paste.txt') === 'TMDB_READ_TOKEN=\nGROQ_API_KEY=\n');
}

// 2. Ready, only Groq in .env.local (Cloudflare waits for list item 1).
{
  const w = world();
  const original = w.read('site.env');
  const r = w.go();
  const site = w.read('site.env');
  ok('Groq alone: exit 0', r.status === 0, `${r.status} ${r.out}`);
  ok('...GROQ_API_KEY is now in the site file with the copied value', new RegExp(`^GROQ_API_KEY=${VALUES.GROQ_API_KEY}$`, 'm').test(site), site);
  ok('...the other keys in the file are as they were', /TMDB_READ_TOKEN=tmdb-standin/.test(site) && /ANTHROPIC_API_KEY=anthropic-standin/.test(site));
  ok('...Cloudflare is not invented', !/CLOUDFLARE/.test(site));
  ok('...a backup holds the file as it was', w.backups().length === 1 && fs.readFileSync(w.f('site.env.before-free-keys'), 'utf8') === original);
  ok('...the paste file is empty of values again', noValue(w.read('site-keys-paste.txt')), w.read('site-keys-paste.txt'));
  ok('...the screen shows names and lengths, never a value', noValue(r.out) && new RegExp(`GROQ_API_KEY: placed \\(${VALUES.GROQ_API_KEY.length} characters\\)`).test(r.out), r.out);
  ok('...it says Cloudflare waits for list item 1', /CLOUDFLARE_ACCOUNT_ID: not in \.env\.local \(Cloudflare waits for list item 1\)/.test(r.out), r.out);
  const done = w.read('done.txt');
  ok('...the done-file holds names and lengths, no value', done !== null && noValue(done) && /GROQ_API_KEY: in the site's file, 27 characters/.test(done) && /CLOUDFLARE_AI_TOKEN: not placed yet/.test(done), done);
}

// 3-4. A second run once Cloudflare is in .env.local fills it in; a third has nothing to do.
{
  const w = world();
  w.go();
  const firstBackup = fs.readFileSync(w.f('site.env.before-free-keys'), 'utf8');
  w.main(NAMES);
  const second = w.go();
  const site = w.read('site.env');
  ok('second run: the two Cloudflare names are placed', second.status === 0 && NAMES.every((n) => new RegExp(`^${n}=${VALUES[n]}$`, 'm').test(site)), `${second.status} ${second.out}`);
  ok('...Groq is still there exactly once', (site.match(/^GROQ_API_KEY=/gm) || []).length === 1);
  ok('...the first backup (the file before any of this) is never overwritten', fs.readFileSync(w.f('site.env.before-free-keys'), 'utf8') === firstBackup && w.backups().length === 2, w.backups().join());
  ok('...still no value on the screen or in the done-file', noValue(second.out) && noValue(w.read('done.txt')) && /CLOUDFLARE_AI_TOKEN: in the site's file, 27 characters/.test(w.read('done.txt')));
  const before = w.read('site.env');
  const third = w.go();
  ok('third run: nothing to place, nothing changes, no new backup', third.status === 0 && /Nothing to place/.test(third.out) && w.read('site.env') === before && w.backups().length === 2, third.out);
}

// 5. A value already in the site file is left alone (a separate site key put there later is never overwritten).
{
  const w = world({ siteEnv: 'GROQ_API_KEY=site-own-groq-key\n' });
  const r = w.go();
  ok('a name already set in the site file is left alone', /^GROQ_API_KEY=site-own-groq-key$/m.test(w.read('site.env')) && /left alone/.test(r.out) && w.backups().length === 0, `${w.read('site.env')} | ${r.out}`);
}

// 6. --check says and changes nothing.
{
  const w = world();
  const original = w.read('site.env');
  const r = w.go(['--check']);
  ok('--check names what it would place and changes nothing', r.status === 0 && /Would place: GROQ_API_KEY \(27 characters\)/.test(r.out) && w.read('site.env') === original && w.backups().length === 0 && w.read('done.txt') === null && noValue(r.out), r.out);
}

// 7. The merge script fails: everything is put back, no value is shown.
{
  const w = world();
  const original = w.read('site.env');
  fs.writeFileSync(w.f('merge.cjs'), `/* site: { keys: ['GROQ_API_KEY', 'CLOUDFLARE_ACCOUNT_ID', 'CLOUDFLARE_AI_TOKEN'] } */\nthrow new Error('boom ${VALUES.GROQ_API_KEY}');\n`);
  const r = w.go();
  ok('a failing merge puts the site file back exactly', r.status === 1 && w.read('site.env') === original, `${r.status} ${r.out}`);
  ok('...says which step failed, with no value in it', /FAILED at the merge script/.test(r.out) && noValue(r.out), r.out);
  ok('...the paste file holds no value after the failure', noValue(w.read('site-keys-paste.txt')), w.read('site-keys-paste.txt'));
  ok('...no done-file is written for a failure', w.read('done.txt') === null);
}

// 8. The merge script says yes but nothing landed: the read-back catches it.
{
  const w = world();
  const original = w.read('site.env');
  fs.writeFileSync(w.f('merge.cjs'), "/* site: { keys: ['GROQ_API_KEY', 'CLOUDFLARE_ACCOUNT_ID', 'CLOUDFLARE_AI_TOKEN'] } */\nprocess.exit(0);\n");
  const r = w.go();
  ok('a merge that exits 0 without placing anything is caught by the read-back and undone', r.status === 1 && /FAILED at the read-back/.test(r.out) && w.read('site.env') === original && noValue(w.read('site-keys-paste.txt')), `${r.status} ${r.out}`);
}

// 9. .env.local in the shapes it really has: CRLF, quotes, export, comments, other names.
{
  const w = world({ main: [] });
  fs.writeFileSync(w.f('.env.local'), `# keys\r\nexport GROQ_API_KEY="${VALUES.GROQ_API_KEY}"\r\nOTHER_KEY=other\r\nCLOUDFLARE_ACCOUNT_ID='${VALUES.CLOUDFLARE_ACCOUNT_ID}'\r\n`);
  const r = w.go();
  const site = w.read('site.env');
  ok('CRLF, export and quotes in .env.local are read; the quotes are not copied', new RegExp(`^GROQ_API_KEY=${VALUES.GROQ_API_KEY}$`, 'm').test(site) && new RegExp(`^CLOUDFLARE_ACCOUNT_ID=${VALUES.CLOUDFLARE_ACCOUNT_ID}$`, 'm').test(site) && !/OTHER_KEY/.test(site), `${r.out} | ${site}`);
}

// 10. No .env.local or no site file: says so, changes nothing.
{
  const w = world();
  fs.unlinkSync(w.f('.env.local'));
  const r = w.go();
  ok('without .env.local it stops and changes nothing', r.status === 3 && /no \.env\.local/.test(r.out) && w.backups().length === 0, r.out);
}

console.log(`site free keys: ${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
