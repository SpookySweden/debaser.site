/**
 * The site knows who you are at once, however slow the server is (Luke, 2026-11-06: "it seems to take
 * ages to realise if a user is logged in or not"; the database was taking 40 seconds to answer).
 *
 * This drives the real page in Chrome. The session is a made-up one for a made-up person, put in this
 * browser's storage only, and every sign-in request is answered here, so nothing reaches Supabase.
 *
 *   node Temp/check-auth-at-once.cjs                 the local build (`npm run build` first); starts its
 *                                                    own `next start` on :3212 if none is up. On GitHub's computers
 *                                                    (FLEET=1) it builds first when there is no build
 *   node Temp/check-auth-at-once.cjs --url <origin>  any deployed copy, e.g. the live site
 *   ... --cpu-slow <n>                               Chrome runs the page n times slower (a machine under load)
 *
 * "At once" is measured against the same page on the same machine a moment before, with the server answering at
 * once: the silent server may add at most SLACK_MS to that, and nothing is failed under AT_ONCE_MS. Alone, the page
 * draws in about 2 s, so the limit stays 4 s; under a full run's load it grows with the page (R1204-19, 2026-12-04:
 * it timed out at 4000 ms in a full run on 360abbbe and passed alone).
 */
const assert = require('node:assert/strict');
const { spawn, spawnSync } = require('node:child_process');
const { existsSync, readFileSync } = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright-core');

const ROOT = path.resolve(__dirname, '..');
const PORT = 3212;
const urlAt = process.argv.indexOf('--url');
const BASE = urlAt === -1 ? `http://127.0.0.1:${PORT}` : process.argv[urlAt + 1].replace(/\/$/, '');
const AT_ONCE_MS = 4000;
const SLACK_MS = 2000;
// `--cpu-slow <n>`: Chrome runs the page n times slower (its own CPU throttle), standing in for a machine busy with a full run.
const slowAt = process.argv.indexOf('--cpu-slow');
const CPU_SLOW = slowAt === -1 ? 1 : Number(process.argv[slowAt + 1]);
if (!(CPU_SLOW >= 1)) throw new Error(`--cpu-slow wants a number from 1 up (got ${process.argv[slowAt + 1]})`);

// The address the build uses, read in Next's own order (2026-11-22: only `.env.production` was read, which still names the
// old cloud project, while the self-hosted build takes `api.debaser.site` from `.env.local`, so the stored session sat
// under a name the page never looked up and every signed-in step failed since the move to self-hosting).
const supabaseUrl = ['.env.production.local', '.env.local', '.env.production']
  .map((name) => path.join(ROOT, name))
  .filter((file) => existsSync(file))
  .map((file) => readFileSync(file, 'utf8').match(/^NEXT_PUBLIC_SUPABASE_URL=(.+)$/m)?.[1]?.trim())
  .find(Boolean);
const STORAGE_KEY = `sb-${new URL(supabaseUrl).hostname.split('.')[0]}-auth-token`;

const session = () => ({
  access_token: 'made.up.token',
  refresh_token: 'made-up',
  token_type: 'bearer',
  expires_in: 3600,
  expires_at: Math.floor(Date.now() / 1000) + 3600,
  user: {
    id: '00000000-0000-4000-8000-00000000a7ce',
    aud: 'authenticated',
    email: 'at-once-check@example.test',
    // Updated on purpose 2026-11-06: an account from before the loss is a lost one now (lost-account.ts), so this reader's is after it.
    created_at: '2026-12-01T00:00:00Z',
    user_metadata: { display_name: 'AT ONCE CHECK' },
  },
});

async function up() {
  try {
    return (await fetch(`${BASE}/forum`)).ok;
  } catch {
    return false;
  }
}

/** Opens /forum with `stored` in storage, the server answering `userReply`. What the top bar settles on, and when. */
async function open(browser, stored, userReply, where = '/forum', tokenReply = (route) => route.fulfill({ status: 504, contentType: 'text/plain', body: 'Gateway Timeout' })) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  if (stored !== null) {
    await context.addInitScript(([key, value]) => window.localStorage.setItem(key, value), [STORAGE_KEY, JSON.stringify(stored)]);
  }

  const page = await context.newPage();
  if (CPU_SLOW > 1) await (await context.newCDPSession(page)).send('Emulation.setCPUThrottlingRate', { rate: CPU_SLOW });
  let userCalls = 0;
  await page.route('**/auth/v1/user**', async (route) => {
    userCalls += 1;
    await userReply(route);
  });
  await page.route('**/auth/v1/token**', (route) => tokenReply(route));
  // Nothing else of the site's data is needed, and none of it should reach the real database from a check.
  await page.route('**/rest/v1/**', (route) => route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
  await page.route('**/realtime/v1/**', (route) => route.abort());

  const started = Date.now();
  await page.goto(`${BASE}${where}`, { waitUntil: 'domcontentloaded' });

  return { context, page, started, userCalls: () => userCalls };
}

const logInKey = (page) => page.getByText('LOG IN', { exact: false }).first();
const guestBanner = (page) => page.getByText('UNREGISTERED ENTITY', { exact: false }).first();
const signedOutShows = async (page) => (await logInKey(page).isVisible().catch(() => false)) || (await guestBanner(page).isVisible().catch(() => false));

const named = (page) => page.getByText(/at-once-check@example\.test|AT ONCE CHECK/i).first();
const answersUser = (route) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(session().user) });
const answersToken = (route) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(session()) });

/** How long `shown` takes to appear on this page, on this machine now, with the server answering at once; the limit for
 *  the same page with the server silent is that plus SLACK_MS (never under AT_ONCE_MS). */
async function limitFor(browser, stored, where, shown, tokenReply) {
  const { context, page, started } = await open(browser, stored, answersUser, where, tokenReply);
  await shown(page).waitFor({ state: 'visible', timeout: 30000 }).catch(() => {
    throw new Error(`${where} never drew, even with the server answering at once`);
  });
  const pace = Date.now() - started;
  await context.close();
  return { pace, limit: Math.max(AT_ONCE_MS, pace + SLACK_MS) };
}
const against = ({ pace, limit }) => `(server answering at once: ${pace} ms; limit ${limit} ms)`;

async function waitForSignedOut(page, ms) {
  await logInKey(page).waitFor({ state: 'visible', timeout: ms });
}

async function neverSignedOut(page, ms) {
  const until = Date.now() + ms;
  while (Date.now() < until) {
    assert.equal(await signedOutShows(page), false, 'a signed-in reader was shown as signed out');
    await page.waitForTimeout(150);
  }
}

(async () => {
  let server = null;
  const next = path.join(ROOT, 'node_modules', 'next', 'dist', 'bin', 'next');

  // A check job on GitHub starts from a clean copy with no build. At home the build is the caller's, as before.
  if (urlAt === -1 && process.env.FLEET === '1' && !existsSync(path.join(ROOT, '.next', 'BUILD_ID'))) {
    const built = spawnSync(process.execPath, [next, 'build'], { cwd: ROOT, stdio: 'inherit' });
    assert.equal(built.status, 0, 'the site built');
  }

  if (urlAt === -1 && !(await up())) {
    server = spawn(process.execPath, [next, 'start', '-p', String(PORT)], {
      cwd: ROOT,
      stdio: 'ignore',
    });
    for (let attempt = 0; attempt < 40 && !(await up()); attempt += 1) {
      await new Promise((resolve) => setTimeout(resolve, 1000));
    }
  }

  const browser = await chromium.launch({ channel: 'chrome', headless: true }).catch(() => chromium.launch({ channel: 'msedge', headless: true }));

  try {
    assert.ok(await up(), `nothing is serving ${BASE}/forum (run npm run build first)`);

    // Signed out: nobody stored, and the server never answers. The page must not wait for it.
    {
      const at = await limitFor(browser, null, '/forum', logInKey);
      const { context, page, started } = await open(browser, null, () => new Promise(() => {}));
      await waitForSignedOut(page, at.limit);
      console.log(`  ok    signed out: LOG IN drawn after ${Date.now() - started} ms ${against(at)}`);
      await context.close();
    }

    // Signed in, server hanging: the account page knows them at once, and the guest state never shows.
    {
      const at = await limitFor(browser, session(), '/account', named);
      const { context, page, started } = await open(browser, session(), () => new Promise(() => {}), '/account');
      await named(page).waitFor({ state: 'visible', timeout: at.limit });
      console.log(`  ok    signed in, server silent: named after ${Date.now() - started} ms ${against(at)}`);
      await neverSignedOut(page, 2000);
      console.log('  ok    signed in, server silent: never shown as signed out');
      await context.close();
    }

    // Back after an hour: the stored token has run out, so the sign-in library asks the server for a new
    // one before it says anything. This is the wait people actually sit through.
    {
      const expired = session();
      expired.expires_at = Math.floor(Date.now() / 1000) - 600;
      const at = await limitFor(browser, expired, '/account', named, answersToken);
      const { context, page, started } = await open(browser, expired, () => new Promise(() => {}), '/account', () => new Promise(() => {}));
      await named(page).waitFor({ state: 'visible', timeout: at.limit });
      console.log(`  ok    back after an hour, server silent: named after ${Date.now() - started} ms ${against(at)}`);
      await context.close();
    }

    // Signed in, server fails with a gateway timeout: that isn't signing out.
    {
      const { context, page } = await open(browser, session(), (route) =>
        route.fulfill({ status: 504, contentType: 'text/plain', body: 'Gateway Timeout' }),
      );
      await page.waitForLoadState('load').catch(() => {});
      await neverSignedOut(page, AT_ONCE_MS);
      console.log('  ok    signed in, server answers 504: still signed in');
      await context.close();
    }

    // The server says plainly that the session is over: the server still decides.
    {
      const { context, page, userCalls } = await open(browser, session(), (route) =>
        route.fulfill({ status: 403, contentType: 'application/json', body: JSON.stringify({ code: 403, error_code: 'user_not_found', msg: 'User from sub claim in JWT does not exist' }) }),
      );
      await waitForSignedOut(page, 15000);
      assert.ok(userCalls() > 0, 'the server was never asked');
      console.log('  ok    server says the account is gone: shown as signed out');
      await context.close();
    }

    console.log('PASS check-auth-at-once');
  } finally {
    await browser.close();
    if (server !== null) server.kill();
  }
})().catch((error) => {
  console.error(`FAILED: ${error.message}`);
  process.exit(1);
});
