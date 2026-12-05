/*
 * THE LIVE SITE'S FREE-MODEL KEYS (item 11 on Luke's list, reworked 2026-12-05: Luke asked for a solution that needs no step from him).
 *
 *   node scripts/setup/site-free-keys.cjs            place them
 *   node scripts/setup/site-free-keys.cjs --check    say what would be placed, change nothing
 *
 * Copies GROQ_API_KEY, CLOUDFLARE_ACCOUNT_ID and CLOUDFLARE_AI_TOKEN from the main checkout's .env.local into the site's key file
 * G:\DEBASER-HOST\site.env, through the same paste file and merge script every other site key uses
 * (scripts/host/merge-pasted-keys.cjs site). The LEAGUEBOT ASK box reads them (SPEC-leaguebot-builds.md push 5).
 *
 *  - Refuses ("not ready") until that merge script knows all three names: LEAGUEBOT's push 5 teaches it.
 *  - A name that is not in .env.local yet (the two Cloudflare ones wait for list item 1) is skipped and said so; run again later.
 *  - A name already set in site.env is left alone (a separate debaser-site Groq key put there later is not overwritten).
 *  - Backs site.env up first (site.env.before-free-keys; an older backup is never overwritten); any failure puts it back.
 *  - A value is never printed, logged or written anywhere except site.env and the paste file for the moment of the merge
 *    (the merge script empties it): the screen and the done-file hold names and lengths only.
 *
 * Every path can be pointed elsewhere (the check does): --env, --site-env, --paste, --merge, --done.
 */
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const NAMES = ['GROQ_API_KEY', 'CLOUDFLARE_ACCOUNT_ID', 'CLOUDFLARE_AI_TOKEN'];
const LATER = { CLOUDFLARE_ACCOUNT_ID: 'Cloudflare waits for list item 1', CLOUDFLARE_AI_TOKEN: 'Cloudflare waits for list item 1' };

function args(argv) {
  const out = { check: false };
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (a === '--check') out.check = true;
    else if (/^--(env|site-env|paste|merge|done)$/.test(a)) out[a.slice(2)] = argv[(i += 1)];
  }
  return out;
}

const ROOT = path.resolve(__dirname, '..', '..');
const parse = (text) => {
  const found = {};
  for (const line of String(text).split(/\r?\n/)) {
    const m = /^\s*(?:export\s+)?([A-Z][A-Z0-9_]*)\s*=\s*(.*?)\s*$/.exec(line);
    if (m) found[m[1]] = m[2].replace(/^(["'])(.*)\1$/, '$2');
  }
  return found;
};

/** The names the merge script's `site` list holds (read as text: it is never run just to look). */
function mergeKnows(source) {
  const m = /site:\s*\{[^}]*?keys:\s*\[([^\]]*)\]/s.exec(source);
  return m ? [...m[1].matchAll(/'([A-Z_]+)'/g)].map((x) => x[1]) : [];
}

function run(argv, say = console.log) {
  const o = args(argv);
  // The main checkout's .env.local, where Luke's keys live (a session's worktree sits three folders inside it).
  const envFile = o.env ?? [path.join(ROOT, '..', '..', '..', '.env.local'), path.join(ROOT, '.env.local')].find((file) => fs.existsSync(file)) ?? path.join(ROOT, '.env.local');
  const siteEnv = o['site-env'] ?? 'G:\\DEBASER-HOST\\site.env';
  const paste = o.paste ?? 'G:\\DEBASER-HOST\\site-keys-paste.txt';
  const merge = o.merge ?? path.join(ROOT, 'scripts', 'host', 'merge-pasted-keys.cjs');
  const done = o.done ?? 'G:\\DEBASER-HOST\\site-free-keys-done.txt';
  const secrets = []; // every value read, so nothing printed can carry one
  const clean = (text) => secrets.reduce((t, v) => (v ? t.split(v).join('[value]') : t), String(text));
  const log = (text) => say(clean(text));

  // 1. Ready? The merge script must know all three names (LEAGUEBOT push 5).
  let mergeSource;
  try { mergeSource = fs.readFileSync(merge, 'utf8'); } catch { log(`not ready: no merge script at ${merge}`); return 2; }
  const known = mergeKnows(mergeSource);
  const missingNames = NAMES.filter((n) => !known.includes(n));
  if (missingNames.length) {
    log(`not ready: merge-pasted-keys.cjs does not know ${missingNames.join(', ')} yet (LEAGUEBOT's push 5 adds them). Nothing was changed.`);
    return 2;
  }

  // 2. What there is to place.
  let main;
  try { main = parse(fs.readFileSync(envFile, 'utf8')); } catch { log(`no .env.local at ${envFile}. Nothing was changed.`); return 3; }
  let site;
  try { site = parse(fs.readFileSync(siteEnv, 'utf8')); } catch { log(`no site key file at ${siteEnv}. Nothing was changed.`); return 3; }
  const place = {};
  const notes = [];
  for (const name of NAMES) {
    const have = main[name];
    if (have) secrets.push(have);
    if (site[name]) secrets.push(site[name]);
    if (!have) notes.push(`${name}: not in .env.local${LATER[name] ? ` (${LATER[name]})` : ''}`);
    else if (site[name]) notes.push(`${name}: already in the site's file (${site[name].length} characters), left alone`);
    else place[name] = have;
  }
  const names = Object.keys(place);
  for (const line of notes) log(`  ${line}`);
  if (!names.length) { log('Nothing to place.'); writeDone(); return 0; }
  if (o.check) { log(`Would place: ${names.map((n) => `${n} (${place[n].length} characters)`).join(', ')}.`); return 0; }

  // 3. Back up, place through the paste file and the merge script, read back, or put it all back.
  const original = fs.readFileSync(siteEnv);
  const originalPaste = fs.existsSync(paste) ? fs.readFileSync(paste) : null;
  const backup = `${siteEnv}.before-free-keys`;
  const backupAt = fs.existsSync(backup) ? `${backup}-${new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z')}` : backup;
  fs.writeFileSync(backupAt, original);
  const restore = (why) => {
    fs.writeFileSync(siteEnv, original);
    if (originalPaste) fs.writeFileSync(paste, originalPaste.toString('utf8').split(/\r?\n/).map((l) => (/^[A-Z_]+=/.test(l) ? `${l.split('=')[0]}=` : l)).join('\n'));
    log(`FAILED at ${why}. The site's key file is back as it was (backup kept at ${backupAt}). Nothing was placed.`);
    return 1;
  };
  try {
    const lines = (originalPaste ? originalPaste.toString('utf8') : '').split(/\r?\n/).filter((l) => l.trim() !== '');
    for (const name of names) {
      const at = lines.findIndex((l) => l.startsWith(`${name}=`));
      if (at >= 0) lines[at] = `${name}=${place[name]}`; else lines.push(`${name}=${place[name]}`);
    }
    fs.writeFileSync(paste, `${lines.join('\n')}\n`);
  } catch (error) { return restore(`writing the paste file (${clean(error.message)})`); }
  const merged = spawnSync(process.execPath, [merge, 'site'], { encoding: 'utf8', windowsHide: true });
  if (merged.status !== 0) return restore(`the merge script (exit ${merged.status}: ${clean(merged.stderr).trim().split('\n').pop()})`);

  // 4. Read back: names and lengths only, and the paste file empty again.
  const after = parse(fs.readFileSync(siteEnv, 'utf8'));
  const wrong = names.filter((n) => after[n] !== place[n]);
  if (wrong.length) return restore(`the read-back (${wrong.join(', ')} did not land as copied)`);
  const left = parse(fs.readFileSync(paste, 'utf8'));
  if (names.some((n) => left[n])) { fs.writeFileSync(paste, Object.keys(left).map((k) => `${k}=`).join('\n') + '\n'); }
  for (const n of names) log(`  ${n}: placed (${place[n].length} characters)`);
  log(`Placed ${names.length} of ${NAMES.length}. Backup: ${backupAt}. The site picks them up at its next rebuild.`);
  writeDone(after);
  return 0;

  function writeDone(current = site) {
    const rows = NAMES.map((n) => `${n}: ${current[n] ? `in the site's file, ${current[n].length} characters` : 'not placed yet'}${!current[n] && LATER[n] ? ` (${LATER[n]})` : ''}`);
    try { fs.writeFileSync(done, `site free keys, ${new Date().toISOString()}\n${rows.join('\n')}\n`); } catch { /* the folder is not there: the screen said it */ }
  }
}

if (require.main === module) process.exit(run(process.argv.slice(2)));
module.exports = { run, mergeKnows, NAMES };
