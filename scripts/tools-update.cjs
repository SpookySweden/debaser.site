/*
 * The download tools on SERVER (SPEC-downloads-playlists.md "The tools", push 3; Luke, 2026-12-04, to "May DOWNLOADS
 * install yt-dlp ... and FFmpeg ... on SERVER, in C:\DEBASER-TOOLS, for YouTube, Vimeo and Twitch downloads?": "Yes,
 * install both (Recommended)"). Installs them the first time and updates them after, run by a session on the
 * coordinator's word (never by the site, and never on a timer: the weekly automatic update stays NO).
 *
 *   npm run tools:update                 both
 *   npm run tools:update -- yt-dlp       one (yt-dlp | ffmpeg)
 *   npm run tools:update -- --check      what is installed, fetched and changed nothing
 *
 * - From the official places only: yt-dlp.exe from its GitHub release, checked against that release's SHA2-256SUMS;
 *   FFmpeg's "release essentials" zip from gyan.dev (the Windows build ffmpeg.org links to), checked against the .sha256
 *   gyan.dev publishes beside it. A file whose checksum does not match is deleted and not used; the old copy stays.
 * - Each fetch lands in a fresh folder of its own under C:\DEBASER-TOOLS\fetch, outside the tools' folders, and only a
 *   checked file is moved into place. The copy it replaces is kept (yt-dlp.prev.exe, ffmpeg.prev\) to go back to.
 * - Each install writes a line to C:\DEBASER-TOOLS\INSTALLED.txt: when, name, version, source, size, sha256.
 * - The tools never update themselves: the site never runs `yt-dlp -U`.
 * DEBASER_TOOLS (a folder) moves all of it, for a check.
 */
const { createHash } = require('node:crypto');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = process.env.DEBASER_TOOLS || 'C:\\DEBASER-TOOLS';
const LOG = path.join(ROOT, 'INSTALLED.txt');
const args = process.argv.slice(2);
const CHECK_ONLY = args.includes('--check');
const asked = args.filter((one) => !one.startsWith('--'));
const which = asked.length === 0 ? ['yt-dlp', 'ffmpeg'] : asked;
for (const name of which) if (name !== 'yt-dlp' && name !== 'ffmpeg') throw new Error(`no tool called ${name} (yt-dlp | ffmpeg)`);

const UA = 'debaser-tools-update';
const mb = (bytes) => `${(bytes / 1048576).toFixed(1)} MB`;

async function text(url) {
  const res = await fetch(url, { headers: { 'user-agent': UA }, redirect: 'follow' });
  if (!res.ok) throw new Error(`${url}: ${res.status}`);
  return res.text();
}

/** Fetches a file to `into`, hashing it as it comes. */
async function download(url, into) {
  const res = await fetch(url, { headers: { 'user-agent': UA }, redirect: 'follow' });
  if (!res.ok || res.body === null) throw new Error(`${url}: ${res.status}`);
  const hash = createHash('sha256');
  const out = fs.createWriteStream(into);
  let size = 0;
  for await (const chunk of res.body) {
    hash.update(chunk);
    size += chunk.length;
    if (!out.write(chunk)) await new Promise((resolve) => out.once('drain', resolve));
  }
  await new Promise((resolve, reject) => out.end((error) => (error ? reject(error) : resolve())));
  return { sha256: hash.digest('hex'), size };
}

/** The first 64-hex word on the line naming `file` (or, with no file named, the first one at all). */
function expectedHash(sums, file) {
  for (const line of sums.split(/\r?\n/)) {
    const match = line.match(/^([0-9a-f]{64})\b\s*\*?(.*)$/i);
    if (match && (file === null || match[2].trim() === file || match[2].trim() === '')) return match[1].toLowerCase();
  }
  return null;
}

function freshFolder() {
  const base = path.join(ROOT, 'fetch');
  fs.mkdirSync(base, { recursive: true });
  return fs.mkdtempSync(path.join(base, 'f-'));
}

function note(fields) {
  fs.appendFileSync(LOG, `${new Date().toISOString()}  ${fields.join('  ')}\r\n`);
}

function versionOf(exe, flag) {
  if (!fs.existsSync(exe)) return null;
  try {
    return execFileSync(exe, [flag], { encoding: 'utf8', timeout: 30_000, windowsHide: true }).split(/\r?\n/)[0].trim();
  } catch {
    return 'there, but it did not answer';
  }
}

const YTDLP = path.join(ROOT, 'yt-dlp', 'yt-dlp.exe');
const FFMPEG = path.join(ROOT, 'ffmpeg', 'bin', 'ffmpeg.exe');

async function ytdlp() {
  const release = JSON.parse(await text('https://api.github.com/repos/yt-dlp/yt-dlp/releases/latest'));
  const exe = release.assets.find((one) => one.name === 'yt-dlp.exe');
  const sums = release.assets.find((one) => one.name === 'SHA2-256SUMS');
  if (!exe || !sums) throw new Error(`yt-dlp ${release.tag_name}: the release has no yt-dlp.exe or SHA2-256SUMS`);
  const have = versionOf(YTDLP, '--version');
  console.log(`yt-dlp: newest ${release.tag_name}, installed ${have ?? 'none'}`);
  if (CHECK_ONLY || have === release.tag_name) return;

  const dir = freshFolder();
  try {
    const want = expectedHash(await text(sums.browser_download_url), 'yt-dlp.exe');
    if (want === null) throw new Error('yt-dlp: SHA2-256SUMS names no yt-dlp.exe');
    const file = path.join(dir, 'yt-dlp.exe');
    const got = await download(exe.browser_download_url, file);
    if (got.sha256 !== want) throw new Error(`yt-dlp: CHECKSUM MISMATCH (got ${got.sha256}, the release says ${want}); deleted, not used`);
    fs.mkdirSync(path.dirname(YTDLP), { recursive: true });
    if (fs.existsSync(YTDLP)) fs.copyFileSync(YTDLP, path.join(path.dirname(YTDLP), 'yt-dlp.prev.exe'));
    fs.copyFileSync(file, YTDLP);
    const now = versionOf(YTDLP, '--version');
    if (now !== release.tag_name) throw new Error(`yt-dlp: put in place but it says ${now}`);
    note(['yt-dlp', release.tag_name, exe.browser_download_url, mb(got.size), `sha256 ${got.sha256}`]);
    console.log(`yt-dlp ${now}: ${mb(got.size)}, sha256 ${got.sha256} (matches the release)`);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

async function ffmpeg() {
  const version = (await text('https://www.gyan.dev/ffmpeg/builds/release-version')).trim();
  if (!/^\d+(\.\d+)*$/.test(version)) throw new Error(`ffmpeg: gyan.dev's release-version says "${version.slice(0, 40)}"`);
  const have = versionOf(FFMPEG, '-version');
  console.log(`ffmpeg: newest ${version}, installed ${have ?? 'none'}`);
  if (CHECK_ONLY || (have !== null && have.startsWith(`ffmpeg version ${version}-`))) return;

  const url = `https://www.gyan.dev/ffmpeg/builds/packages/ffmpeg-${version}-essentials_build.zip`;
  const dir = freshFolder();
  try {
    const want = expectedHash(await text(`${url}.sha256`), null);
    if (want === null) throw new Error('ffmpeg: no checksum in the .sha256 file');
    const zip = path.join(dir, 'ffmpeg.zip');
    const got = await download(url, zip);
    if (got.sha256 !== want) throw new Error(`ffmpeg: CHECKSUM MISMATCH (got ${got.sha256}, gyan.dev says ${want}); deleted, not used`);
    const out = path.join(dir, 'out');
    fs.mkdirSync(out);
    // Windows' own tar reads zip files (named in full: Git Bash's tar, first on its PATH, reads C: as a host name).
    execFileSync(path.join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'tar.exe'), ['-xf', zip, '-C', out], { stdio: 'inherit', windowsHide: true });
    const inner = fs.readdirSync(out).map((one) => path.join(out, one)).find((one) => fs.existsSync(path.join(one, 'bin', 'ffmpeg.exe')));
    if (!inner) throw new Error('ffmpeg: the zip has no bin\\ffmpeg.exe');
    const home = path.dirname(path.dirname(FFMPEG));
    const prev = `${home}.prev`;
    if (fs.existsSync(home)) {
      fs.rmSync(prev, { recursive: true, force: true });
      fs.renameSync(home, prev);
    }
    fs.renameSync(inner, home);
    const now = versionOf(FFMPEG, '-version');
    if (now === null || !now.startsWith(`ffmpeg version ${version}-`)) throw new Error(`ffmpeg: put in place but it says ${now}`);
    let unpacked = 0;
    const walk = (at) => {
      for (const entry of fs.readdirSync(at, { withFileTypes: true })) {
        const full = path.join(at, entry.name);
        if (entry.isDirectory()) walk(full);
        else unpacked += fs.statSync(full).size;
      }
    };
    walk(home);
    note(['ffmpeg', version, url, `${mb(got.size)} zip, ${mb(unpacked)} unpacked`, `sha256 ${got.sha256}`]);
    console.log(`${now}: ${mb(got.size)} zip, ${mb(unpacked)} unpacked, sha256 ${got.sha256} (matches gyan.dev's)`);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

(async () => {
  fs.mkdirSync(path.join(ROOT, 'tmp'), { recursive: true });
  let failed = false;
  for (const name of which) {
    try {
      await (name === 'yt-dlp' ? ytdlp() : ffmpeg());
    } catch (error) {
      failed = true;
      console.log(`FAILED ${String(error.message ?? error)}`);
    }
  }
  process.exitCode = failed ? 1 : 0;
})();
