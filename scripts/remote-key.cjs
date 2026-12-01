/**
 * The key of the headless REMOTE tool (R1201-16 part B; SPEC-screens.md, "The headless tool"). NOT TO BE RUN against
 * SERVER's .env.local until Luke says so (coordinator, 2026-12-01 18:29Z: "Nothing live until I say: no key made in
 * SERVER's .env.local").
 *
 *   node scripts/remote-key.cjs make [--replace] [--env-file <file>]   a new key (32 random bytes) into .env.local
 *   node scripts/remote-key.cjs hash [--env-file <file>]               the SHA-256 of the key that is there
 *
 * The key itself is never printed, logged or copied: only its SHA-256, which is no secret and is the one thing the
 * live site holds. Luke's step after `make`: in Notepad, the line SCREENS_HEADLESS_KEY_SHA256=<that hash> into
 * G:\DEBASER-HOST\site.env, save, then double-click C:\DEBASER-SETUP\RUN-ME-rebuild-site.cmd. To rotate it: `make
 * --replace`, then replace that line. To revoke it: delete that line (the off file I:\DEBASER\sessions\remote\off also
 * stops the tool at once).
 */
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

const NAME = 'SCREENS_HEADLESS_KEY';
const args = process.argv.slice(2);
const what = args[0];
const at = args.indexOf('--env-file');
const file = at >= 0 ? path.resolve(args[at + 1] || '') : path.join(__dirname, '..', '.env.local');
const hashOf = (key) => crypto.createHash('sha256').update(key, 'utf8').digest('hex');

function current(text) {
  const line = text.split(/\r?\n/).find((l) => l.startsWith(`${NAME}=`));
  const value = line ? line.slice(NAME.length + 1).trim() : '';
  return value || null;
}

function tellHash(hash) {
  console.log(`remote-key: the key's SHA-256 is ${hash}`);
  console.log(`remote-key: Luke's line for G:\\DEBASER-HOST\\site.env: SCREENS_HEADLESS_KEY_SHA256=${hash}`);
}

if (what === 'hash') {
  const key = fs.existsSync(file) ? current(fs.readFileSync(file, 'utf8')) : null;
  if (key === null) {
    console.log(`remote-key: no ${NAME} in ${file}`);
    process.exit(1);
  }
  tellHash(hashOf(key));
} else if (what === 'make') {
  const text = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '';
  if (current(text) !== null && !args.includes('--replace')) {
    console.log(`remote-key: ${file} already has a key; --replace makes a new one (the old one stops working once Luke replaces the line)`);
    process.exit(1);
  }
  const key = crypto.randomBytes(32).toString('base64url');
  const kept = text.split(/\r?\n/).filter((l) => !l.startsWith(`${NAME}=`));
  while (kept.length > 0 && kept[kept.length - 1] === '') kept.pop();
  const eol = text.includes('\r\n') ? '\r\n' : '\n';
  fs.writeFileSync(file, `${[...kept, `${NAME}=${key}`].join(eol)}${eol}`);
  console.log(`remote-key: a new key is in ${file} (not shown)`);
  tellHash(hashOf(key));
} else {
  console.log('usage: node scripts/remote-key.cjs make [--replace] [--env-file <file>] | hash [--env-file <file>]');
  process.exit(2);
}
