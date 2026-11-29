/*
 * Sends the Firefox copy of BROWSER's extension to Mozilla's store, addons.mozilla.org, LISTED (Luke, 2026-11-29: "On Mozilla's store too"),
 * for Mozilla to check and sign. The first time it makes the listing (docs/extension-store/firefox-listing.json); after that each run adds
 * the new version. Mozilla's people may review it, which can take days; Firefox readers get it, and each update, only once they have.
 *
 *   node scripts/sign-firefox.cjs            what would be sent, checked; nothing leaves this computer
 *   node scripts/sign-firefox.cjs --submit   sends it (ONLY when the coordinator has relayed that Luke's key is in place)
 *
 * The key: Luke's own, made by him at addons.mozilla.org and pasted by him into .env.local, as two lines, AMO_JWT_ISSUER=... and
 * AMO_JWT_SECRET=... (docs/extension-store/firefox.md, "Luke's steps"). It is read from .env.local and from nowhere else (not the
 * environment, not an argument), first this folder's, then the main checkout's (a worktree's own copy may be older). Without both lines
 * it refuses, before anything is built or sent. Neither value is ever printed, logged or written anywhere.
 */
const { execFileSync } = require('node:child_process');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { buildFirefox, GECKO_ID } = require('./build-firefox-extension.cjs');

const ROOT = path.join(__dirname, '..');
const API = 'https://addons.mozilla.org/api/v5';
const NAMES = ['AMO_JWT_ISSUER', 'AMO_JWT_SECRET'];

/** The .env.local files to look in: this checkout's, then the main checkout's. */
function envFiles() {
  const files = [path.join(ROOT, '.env.local')];
  try {
    const common = execFileSync('git', ['rev-parse', '--path-format=absolute', '--git-common-dir'], { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
    const main = path.join(path.dirname(common), '.env.local');
    if (path.resolve(main).toLowerCase() !== path.resolve(files[0]).toLowerCase()) files.push(main);
  } catch {
    // Not a git checkout: this folder's alone.
  }
  return files;
}

/** The two values from the first .env.local that holds both, or null. Only these two names are read. */
function keyFrom(files = envFiles()) {
  for (const file of files) {
    if (!fs.existsSync(file)) continue;
    const found = {};
    for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
      const match = /^\s*(AMO_JWT_ISSUER|AMO_JWT_SECRET)\s*=\s*(.*?)\s*$/.exec(line);
      if (match !== null) found[match[1]] = match[2].replace(/^(['"])(.*)\1$/, '$2');
    }
    if (NAMES.every((name) => typeof found[name] === 'string' && found[name].length > 0)) return { issuer: found.AMO_JWT_ISSUER, secret: found.AMO_JWT_SECRET, file };
  }
  return null;
}

const base64url = (value) => Buffer.from(value).toString('base64url');
/** A token for one request: HS256, good for one minute (Mozilla allows five at most). */
function tokenOf({ issuer, secret }, now = Math.floor(Date.now() / 1000)) {
  const head = base64url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const body = base64url(JSON.stringify({ iss: issuer, jti: crypto.randomUUID(), iat: now, exp: now + 60 }));
  return `${head}.${body}.${crypto.createHmac('sha256', secret).update(`${head}.${body}`).digest('base64url')}`;
}

/** The listing, checked before anything is sent. */
function listingOf(file = path.join(ROOT, 'docs', 'extension-store', 'firefox-listing.json')) {
  const listing = JSON.parse(fs.readFileSync(file, 'utf8'));
  const problems = [];
  if (!/^[a-z0-9-]{1,60}$/.test(listing.slug ?? '')) problems.push('slug');
  if (typeof listing.name !== 'string' || listing.name.length === 0 || listing.name.length > 50) problems.push('name (50 at most)');
  if (typeof listing.summary !== 'string' || listing.summary.length === 0 || listing.summary.length > 250) problems.push('summary (250 at most)');
  if (!Array.isArray(listing.categories) || listing.categories.length === 0 || listing.categories.length > 2) problems.push('categories (one or two)');
  for (const field of ['description', 'privacy_policy', 'approval_notes', 'license', 'homepage', 'release_notes']) if (typeof listing[field] !== 'string' || listing[field].length === 0) problems.push(field);
  if (problems.length > 0) throw new Error(`firefox-listing.json: ${problems.join(', ')}`);
  return listing;
}

/** Sends it. `ask` is fetch (a check may hand a stand-in); `say` prints. Returns what Mozilla said, never the key. */
async function submit({ key, zip, version, listing, ask = fetch, say = console.log, wait = (ms) => new Promise((go) => setTimeout(go, ms)) }) {
  const call = async (method, where, body) => {
    const headers = { Authorization: `JWT ${tokenOf(key)}` };
    if (body !== undefined && !(body instanceof FormData)) headers['Content-Type'] = 'application/json';
    const response = await ask(where.startsWith('https://') ? where : `${API}${where}`, { method, headers, body: body === undefined || body instanceof FormData ? body : JSON.stringify(body) });
    const text = await response.text();
    let json = null;
    try {
      json = text.length === 0 ? null : JSON.parse(text);
    } catch {
      json = { text: text.slice(0, 300) };
    }
    return { status: response.status, json };
  };

  const site = await call('GET', '/site/');
  if (site.json?.read_only === true) throw new Error(`addons.mozilla.org is read-only just now: ${site.json.notice ?? 'try later'}`);
  const there = await call('GET', `/addons/addon/${encodeURIComponent(GECKO_ID)}/`);
  if (there.status === 401 || there.status === 403) throw new Error(`Mozilla refused the key (${there.status}): ${there.json?.detail ?? ''}. Check the two lines in .env.local.`);
  const isNew = there.status === 404;
  say(isNew ? 'Not on addons.mozilla.org yet: this makes the listing.' : `On addons.mozilla.org already: this adds version ${version}.`);

  const form = new FormData();
  form.append('upload', new Blob([fs.readFileSync(zip)], { type: 'application/zip' }), path.basename(zip));
  form.append('channel', 'listed');
  const uploaded = await call('POST', '/addons/upload/', form);
  if (uploaded.status >= 300 || typeof uploaded.json?.uuid !== 'string') throw new Error(`the upload was refused (${uploaded.status}): ${JSON.stringify(uploaded.json).slice(0, 400)}`);
  say(`Uploaded; Mozilla's robot is checking it (${uploaded.json.uuid}).`);
  let upload = uploaded.json;
  for (let tries = 0; !upload.processed && tries < 120; tries += 1) {
    await wait(5000);
    upload = (await call('GET', `/addons/upload/${uploaded.json.uuid}/`)).json ?? upload;
  }
  if (!upload.processed) throw new Error('the robot had not finished after ten minutes: run it again later (nothing was submitted)');
  const messages = upload.validation?.messages ?? [];
  for (const each of messages.filter((one) => one.type === 'error' || one.type === 'warning').slice(0, 30)) say(`  ${each.type.toUpperCase()}: ${each.message}${each.file ? ` (${each.file})` : ''}`);
  if (!upload.valid) throw new Error("Mozilla's robot refused it (above); nothing was submitted");

  let made;
  if (isNew) {
    made = await call('POST', '/addons/addon/', {
      slug: listing.slug,
      name: { 'en-US': listing.name },
      summary: { 'en-US': listing.summary },
      description: { 'en-US': listing.description },
      homepage: { 'en-US': listing.homepage },
      categories: { firefox: listing.categories },
      version: { upload: upload.uuid, license: listing.license, approval_notes: listing.approval_notes, release_notes: { 'en-US': listing.release_notes } },
    });
    if (made.status >= 300) throw new Error(`the listing was refused (${made.status}): ${JSON.stringify(made.json).slice(0, 600)}`);
    const policy = await call('PATCH', `/addons/addon/${encodeURIComponent(GECKO_ID)}/eula_policy/`, { privacy_policy: { 'en-US': listing.privacy_policy } });
    say(policy.status < 300 ? 'Privacy policy set.' : `The privacy policy was not set (${policy.status}): paste it by hand on the listing's page.`);
  } else {
    made = await call('POST', `/addons/addon/${encodeURIComponent(GECKO_ID)}/versions/`, { upload: upload.uuid, approval_notes: listing.approval_notes, release_notes: { 'en-US': listing.release_notes } });
    if (made.status >= 300) throw new Error(`the new version was refused (${made.status}): ${JSON.stringify(made.json).slice(0, 600)}`);
  }
  const slug = made.json?.slug ?? listing.slug;
  say(`Submitted ${version}. Mozilla now checks it; its people may review it, which can take days. Its page for Luke: https://addons.mozilla.org/developers/addon/${slug}/versions`);
  return { slug, version, isNew };
}

module.exports = { keyFrom, tokenOf, listingOf, submit, envFiles };

if (require.main === module) {
  (async () => {
    const sending = process.argv.includes('--submit');
    const key = keyFrom();
    if (key === null) {
      console.error(`sign-firefox: REFUSED. No Mozilla key in .env.local (looked in ${envFiles().join(' and ')}).`);
      console.error('Luke makes it himself and pastes two lines, AMO_JWT_ISSUER=... and AMO_JWT_SECRET=..., into .env.local: docs/extension-store/firefox.md, "Luke\'s steps". Nothing was built or sent.');
      process.exit(1);
    }
    const listing = listingOf();
    const made = buildFirefox();
    console.log(`Firefox copy ${made.version} (${made.id}), listed channel, the key from ${key.file} (not shown).`);
    console.log(`  zip: ${made.zip}`);
    if (!sending) {
      console.log(`  listing: ${listing.name} / ${listing.slug} / ${listing.categories.join(', ')} / licence ${listing.license}`);
      console.log('Checked; nothing sent. --submit sends it.');
      return;
    }
    await submit({ key, zip: made.zip, version: made.version, listing });
  })().catch((error) => {
    // The message never holds the key: nothing above puts it into one.
    console.error(`sign-firefox: ${error.message}`);
    process.exit(1);
  });
}
