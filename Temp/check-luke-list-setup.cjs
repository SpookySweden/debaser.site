/*
 * LUKE'S LIST hub and the Cloudflare token RUN-ME (coordinator-1205, 2026-12-05; Luke: "get a big list of stuff together that
 * only i can do, and make it as one clikc as possible"). Sources live in scripts/setup/ and are copied to C:\DEBASER-SETUP.
 * No outside call, no real secret: the token writer runs against synthetic env files with a FAKE token, and Cloudflare is a
 * stand-in server on this machine. What matters:
 *   - the writer replaces its two lines (or adds them), keeps every other byte, backs the file up first, never prints a value,
 *     leaves a done-file with no value, and touches nothing when a value is wrong or the file is missing;
 *   - the hub ticks items from their done-files, never reads the ntfy topic file, offers a button only when there is
 *     something to run, and its one-click actions (tick, save an id) write only their own small files.
 * Run: node Temp/check-luke-list-setup.cjs   (Windows only; PowerShell 5.1)
 */
const { spawn } = require('node:child_process');
const http = require('node:http');
const { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join, resolve } = require('node:path');

const ROOT = resolve(__dirname, '..');
const SETUP = join(ROOT, 'scripts', 'setup');
const WRITER = join(SETUP, 'cloudflare-token.ps1');
const HUB = join(SETUP, 'luke-list.ps1');
const ITEMS = join(SETUP, 'luke-list-items.json');

let passed = 0;
let failed = 0;
function ok(name, condition, detail = '') {
  if (condition) passed += 1;
  else {
    failed += 1;
    console.log(`FAIL ${name}${detail ? `: ${detail}` : ''}`);
  }
}

const ACCOUNT = 'a1b2c3d4e5f60718293a4b5c6d7e8f90';
const TOKEN = 'FAKE-cf_token-0123456789abcdefghijklmnopqrstuv';
const OLD_ACCOUNT = '00000000000000000000000000000000';
const OLD_TOKEN = 'OLD-token-must-be-gone-0123456789abcdefgh';
// Asynchronous on purpose: the stand-in Cloudflare below lives in this process and must answer while PowerShell waits for it.
const ps = (file, args) =>
  new Promise((done) => {
    const child = spawn('powershell.exe', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', file, ...args], { stdio: ['ignore', 'pipe', 'pipe'] });
    let stdout = '';
    let stderr = '';
    child.stdout.on('data', (d) => (stdout += d));
    child.stderr.on('data', (d) => (stderr += d));
    const timer = setTimeout(() => child.kill(), 90_000);
    child.on('close', (status) => {
      clearTimeout(timer);
      done({ status, stdout, stderr });
    });
  });

async function main() {
  const work = mkdtempSync(join(tmpdir(), 'fm-list-'));
  const hits = [];
  let status = 200;
  const server = http.createServer((request, response) => {
    hits.push({ url: request.url, auth: request.headers.authorization });
    response.writeHead(status, { 'Content-Type': 'application/json' });
    response.end(JSON.stringify({ success: status === 200 }));
  });
  await new Promise((done) => server.listen(0, '127.0.0.1', done));
  const base = `http://127.0.0.1:${server.address().port}`;

  try {
    ok('the token writer exists', existsSync(WRITER));
    ok('the hub exists', existsSync(HUB));
    ok('the hub item list exists', existsSync(ITEMS));
    if (!existsSync(WRITER) || !existsSync(HUB) || !existsSync(ITEMS)) return;

    // ---- the writer
    const run = async (name, content, extra = [], opts = {}) => {
      const dir = join(work, name);
      mkdirSync(dir, { recursive: true });
      const env = join(dir, 'env.local');
      if (content !== null) writeFileSync(env, content);
      const done = join(dir, 'cloudflare-done.txt');
      hits.length = 0;
      const result = await ps(WRITER, ['-EnvFile', env, '-DoneFile', done, '-NoBrowser', '-NoPause', '-ApiBase', opts.base ?? base, '-FakeAccountId', opts.account ?? ACCOUNT, '-FakeToken', opts.token ?? TOKEN, ...extra]);
      return { dir, env, done, result, out: `${result.stdout}${result.stderr}`, backups: readdirSync(dir).filter((n) => n.startsWith('env.local.bak-cloudflare-')) };
    };
    const noValues = (out) => !out.includes(TOKEN) && !out.includes(ACCOUNT) && !out.includes(OLD_TOKEN);

    // a: CRLF file, comments, blank lines, no Cloudflare lines yet
    const crlf = 'A=1\r\n# a comment with CLOUDFLARE words\r\n\r\nB="two words"\r\nCLOUDFLARE_NOTHING=keep\r\nLAST=z\r\n';
    let r = await run('add-crlf', crlf);
    let after = r.result.status === 0 ? readFileSync(r.env, 'utf8') : '';
    ok('a clean add exits 0', r.result.status === 0, r.out.slice(0, 300));
    ok('the two lines are added at the end, CRLF like the rest', after === `${crlf}CLOUDFLARE_ACCOUNT_ID=${ACCOUNT}\r\nCLOUDFLARE_AI_TOKEN=${TOKEN}\r\n`, JSON.stringify(after.slice(-120)));
    ok('the file was backed up first, byte for byte', r.backups.length === 1 && readFileSync(join(r.dir, r.backups[0]), 'utf8') === crlf);
    ok('the done-file says it is done and holds no value', existsSync(r.done) && !readFileSync(r.done, 'utf8').includes(TOKEN) && !readFileSync(r.done, 'utf8').includes(ACCOUNT) && /Cloudflare/.test(readFileSync(r.done, 'utf8')));
    ok('nothing printed holds the token or the account id', noValues(r.out), r.out.slice(0, 200));
    ok('Cloudflare was asked once, at the account, with the token as a Bearer header only', hits.length === 1 && hits[0].url.startsWith(`/client/v4/accounts/${ACCOUNT}/`) && hits[0].auth === `Bearer ${TOKEN}` && !hits[0].url.includes(TOKEN), JSON.stringify(hits));

    // b: old Cloudflare lines in the middle are replaced, never doubled
    const old = `A=1\nCLOUDFLARE_ACCOUNT_ID=${OLD_ACCOUNT}\nMID=2\n  CLOUDFLARE_AI_TOKEN = ${OLD_TOKEN}\nEND=3\n`;
    r = await run('replace-lf', old);
    after = readFileSync(r.env, 'utf8');
    ok('old lines are replaced: the others keep their place and bytes, the new pair sits at the end', after === `A=1\nMID=2\nEND=3\nCLOUDFLARE_ACCOUNT_ID=${ACCOUNT}\nCLOUDFLARE_AI_TOKEN=${TOKEN}\n`, JSON.stringify(after));
    ok('the old values are gone from the file but kept in the backup', !after.includes(OLD_TOKEN) && readFileSync(join(r.dir, r.backups[0]), 'utf8') === old);

    // c: no trailing newline, and a byte-order mark
    r = await run('bom-nonl', '\uFEFFA=1\r\nB=2');
    after = readFileSync(r.env, 'utf8');
    ok('a file with no final newline and a BOM keeps both, and the lines land on their own lines', after === `\uFEFFA=1\r\nB=2\r\nCLOUDFLARE_ACCOUNT_ID=${ACCOUNT}\r\nCLOUDFLARE_AI_TOKEN=${TOKEN}\r\n`, JSON.stringify(after));

    // d..i: refusals touch nothing
    const keep = 'A=1\r\nB=2\r\n';
    for (const [name, opts, why] of [
      ['bad-account', { account: 'not-an-account-id' }, 'an account id that is not 32 hex characters'],
      ['bad-token', { token: 'has a space in it 0123456789abcdefghijklmnopq' }, 'a token with a space'],
      ['short-token', { token: 'tooshort' }, 'a token that is too short'],
    ]) {
      r = await run(name, keep, [], opts);
      ok(`${why} writes nothing, makes no backup and no done-file, and exits 1`, r.result.status === 1 && readFileSync(r.env, 'utf8') === keep && r.backups.length === 0 && !existsSync(r.done) && hits.length === 0, `exit ${r.result.status} ${r.out.slice(0, 200)}`);
    }
    r = await run('no-env', null);
    ok('a missing env file is reported, nothing is created, exit 1', r.result.status === 1 && !existsSync(r.env) && !existsSync(r.done), `exit ${r.result.status}`);

    // The token can only go to Cloudflare's own address or this machine; stand-in values only against this machine.
    r = await run('evil-base', keep, [], { base: 'https://evil.example' });
    ok('an address that is not Cloudflare or this machine is refused before anything is read, written or sent (exit 1)', r.result.status === 1 && readFileSync(r.env, 'utf8') === keep && r.backups.length === 0 && !existsSync(r.done) && hits.length === 0, `exit ${r.result.status} ${r.out.slice(0, 160)}`);
    r = await run('evil-base-nocheck', keep, ['-NoCheck'], { base: 'https://evil.example' });
    ok('an address that is not Cloudflare is refused even with -NoCheck (exit 1, nothing written)', r.result.status === 1 && readFileSync(r.env, 'utf8') === keep && r.backups.length === 0 && !existsSync(r.done), `exit ${r.result.status} ${r.out.slice(0, 160)}`);
    r = await run('fake-real-base', keep, [], { base: 'https://api.cloudflare.com' });
    ok('stand-in values against the real address (no -NoCheck) are refused, nothing sent (exit 1)', r.result.status === 1 && readFileSync(r.env, 'utf8') === keep && !existsSync(r.done), `exit ${r.result.status} ${r.out.slice(0, 160)}`);

    // Cloudflare says no: kept, but never called done
    status = 403;
    r = await run('rejected', keep);
    ok('a token Cloudflare refuses is still saved, but no done-file is written, and it says so (exit 2)', r.result.status === 2 && readFileSync(r.env, 'utf8').includes(`CLOUDFLARE_AI_TOKEN=${TOKEN}`) && !existsSync(r.done) && /did not accept|not accept/i.test(r.out) && noValues(r.out), `exit ${r.result.status} ${r.out.slice(0, 300)}`);
    status = 200;
    r = await run('nocheck', keep, ['-NoCheck']);
    ok('-NoCheck asks nobody and still writes the done-file (noting it was not checked)', r.result.status === 0 && hits.length === 0 && existsSync(r.done) && /not checked/i.test(readFileSync(r.done, 'utf8')), `exit ${r.result.status}`);
    server.close();
    const dead = await run('unreachable', keep, [], { base: 'http://127.0.0.1:1' });
    ok('Cloudflare unreachable: saved, done-file notes it was not checked, exit 0', dead.result.status === 0 && existsSync(dead.done) && /not checked/i.test(readFileSync(dead.done, 'utf8')), `exit ${dead.result.status} ${dead.out.slice(0, 200)}`);

    // the script itself
    const writerSource = readFileSync(WRITER, 'utf8');
    ok('the writer reads the secrets with hidden input and empties the clipboard', /AsSecureString/.test(writerSource) && /Set-Clipboard/.test(writerSource));
    ok('the writer never echoes a value (no Write-Host with the token or id variables)', !/Write-(Host|Output)[^\n]*\$(token|accountId)\b/i.test(writerSource));
    ok('the writer sends the token only to the Cloudflare address it was given', (writerSource.match(/Invoke-WebRequest|Invoke-RestMethod/g) || []).length === 1);

    // ---- the hub
    const items = JSON.parse(readFileSync(ITEMS, 'utf8'));
    ok('every item has an id, a title, what it unblocks and what Luke will see', Array.isArray(items) && items.length >= 10 && items.every((i) => i.id && i.title && i.unblocks && (i.youllSee || i.kind === 'cancelled')), JSON.stringify(items.filter((i) => !(i.id && i.title && i.unblocks && (i.youllSee || i.kind === 'cancelled'))).map((i) => i.id)));
    ok('ids are unique', new Set(items.map((i) => i.id)).size === items.length);
    ok('the Cloudflare token is the first thing on the list', items[0]?.id === 'cloudflare' && items[0].run === 'RUN-ME-cloudflare-token.cmd' && items[0].done === 'cloudflare-done.txt', JSON.stringify(items[0]));

    const dir = join(work, 'hub');
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, 'RUN-ME-cloudflare-token.cmd'), '@echo off\r\n');
    writeFileSync(join(dir, 'ntfy-topic.txt'), 'SENTINEL-TOPIC-DO-NOT-READ\r\n');
    const hub = (...args) => ps(HUB, ['-Dir', dir, '-ItemsFile', ITEMS, ...args]);
    const dump = async () => {
      const out = await hub('-Dump');
      try {
        return { out, list: JSON.parse(out.stdout) };
      } catch {
        return { out, list: null };
      }
    };
    let state = await dump();
    ok('the hub lists every item with a state', state.list && state.list.length === items.length, `${state.out.stdout.slice(0, 200)} ${state.out.stderr.slice(0, 200)}`);
    if (!state.list) return;
    const by = (id) => state.list.find((i) => i.id === id);
    ok('an item whose RUN-ME exists is ready, with nothing ticked', by('cloudflare')?.state === 'ready' && state.list.every((i) => i.state !== 'done'), JSON.stringify(by('cloudflare')));
    ok('an item whose RUN-ME is not there yet is "notready", not clickable', state.list.some((i) => i.state === 'notready' && i.id !== 'cloudflare'), JSON.stringify(state.list.map((i) => `${i.id}:${i.state}`)));
    writeFileSync(join(dir, 'cloudflare-done.txt'), 'done\r\n');
    state = await dump();
    ok('a done-file ticks its item', by('cloudflare')?.state === 'done', JSON.stringify(by('cloudflare')));
    ok('done items sink below the ones still to do', state.list.findIndex((i) => i.state === 'done') > state.list.findIndex((i) => i.state !== 'done'), JSON.stringify(state.list.map((i) => `${i.id}:${i.state}`)));
    const manual = items.find((i) => !i.done && i.kind !== 'info' && i.kind !== 'cancelled' && !i.ask);
    ok('there is an item Luke ticks by hand (the ntfy app)', !!manual, 'none');
    if (manual) {
      await hub('-Tick', manual.id);
      ok('"I did this" writes its own small done-file and ticks the item', existsSync(join(dir, 'done', `${manual.id}.txt`)) && (await dump()).list.find((i) => i.id === manual.id)?.state === 'done');
    }
    const asked = items.find((i) => i.ask);
    ok('there is an item that asks for a value (the Edge store id)', !!asked && asked.ask.file && asked.ask.pattern);
    if (asked) {
      const wrong = await hub('-Save', asked.id, '-Value', 'not valid 123');
      ok('a value that does not fit the pattern is refused and writes nothing', wrong.status === 1 && !existsSync(join(dir, asked.ask.file)), `exit ${wrong.status}`);
      const good = 'abcdefghijklmnopabcdefghijklmnop';
      const right = await hub('-Save', asked.id, '-Value', good);
      ok('a value that fits is written where the other lane reads it, and ticks the item', right.status === 0 && readFileSync(join(dir, asked.ask.file), 'utf8').trim() === good && (await dump()).list.find((i) => i.id === asked.id)?.state === 'done', `exit ${right.status} ${right.stderr.slice(0, 120)}`);
    }
    const fan = items.find((i) => i.id === 'fan-kick');
    ok('fan-kick is cancelled with the reason in plain words and no run, open, folder or ask to press', fan?.kind === 'cancelled' && /^Cancelled: the PC's card fan needs replacing first/.test(fan.unblocks) && !fan.run && !fan.open && !fan.folder && !fan.ask, JSON.stringify(fan));
    const last = (await dump()).list;
    ok('a cancelled item shows as cancelled and sits at the very bottom', last.find((i) => i.id === 'fan-kick')?.state === 'cancelled' && last[last.length - 1].id === 'fan-kick', JSON.stringify(last.map((i) => i.id + ':' + i.state)));
    const tickFan = await hub('-Tick', 'fan-kick');
    ok('a cancelled item cannot be ticked', tickFan.status === 1 && !existsSync(join(dir, 'done', 'fan-kick.txt')), 'exit ' + tickFan.status);
    ok('Tick and Save refuse an id that is not on the list', (await hub('-Tick', '../evil')).status === 1 && !existsSync(join(dir, 'done', '..', 'evil.txt')));

    // the ntfy topic file is opened for him, never read by the hub
    const hubSource = readFileSync(HUB, 'utf8');
    const ntfy = items.find((i) => /ntfy/i.test(i.id));
    ok('the ntfy item opens the topic file in Notepad', ntfy?.open === 'ntfy-topic.txt');
    ok('the hub never reads the topic file (no read of it in the source, no secret read anywhere)', !/Get-Content[^\n]*ntfy|ReadAll[^\n]*ntfy|\.env\.local|ntfy-topic[^\n]*(Get-Content|ReadAll)/i.test(hubSource) && !/\.env/i.test(hubSource));
    ok('nothing in the hub deletes anything', !/Remove-Item|\bdel\b|\brm\b|rmdir/i.test(hubSource));

    // a picture of the window, looked at by a person once, and proved to build here
    const png = join(work, 'hub.png');
    const snap = await hub('-Snapshot', png);
    ok('the window builds and draws', existsSync(png) && statSync(png).size > 10_000, `exit ${snap.status} ${snap.stderr.slice(0, 300)}`);
    if (process.env.KEEP_LIST_PNG && existsSync(png)) writeFileSync(process.env.KEEP_LIST_PNG, readFileSync(png));
  } finally {
    server.close();
    rmSync(work, { recursive: true, force: true });
  }
}

main()
  .then(() => {
    console.log(`luke list setup: ${passed} passed, ${failed} failed`);
    process.exit(failed ? 1 : 0);
  })
  .catch((error) => {
    console.log(`FAIL check crashed: ${error.stack}`);
    process.exit(1);
  });
