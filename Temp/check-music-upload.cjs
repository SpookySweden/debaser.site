/*
 * The two upload addresses that write to the server's own disk (R1201-23, 2026-12-01): /api/music/upload and
 * /api/profile/avatar. They are the mock stores' half of the shelf. On the live switches (the stores on the database)
 * nothing on the site calls them, so they refuse (403) before reading the body; on the mock stores they work as before.
 * Offline: the routes are asked in this process, each from an empty folder of its own, and the check looks at that folder
 * as well as at the answer. A signed-in account is a stand-in on this machine.
 *   npx tsc app/api/music/upload/route.ts app/api/profile/avatar/route.ts --outDir Temp/out-music-upload --rootDir app --module commonjs --target es2022 --lib es2022,dom,dom.iterable --skipLibCheck --esModuleInterop --moduleResolution node
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const os = require('node:os');
const path = require('node:path');

const OUT = path.join(__dirname, 'out-music-upload');
const SWITCHES = [
  'NEXT_PUBLIC_MUSIC_DATA_SOURCE',
  'NEXT_PUBLIC_PROFILE_DATA_SOURCE',
  'NEXT_PUBLIC_AUTH_BACKEND',
  'NEXT_PUBLIC_SUPABASE_URL',
  'NEXT_PUBLIC_SUPABASE_ANON_KEY',
  'VERCEL',
];

let passed = 0;
let failed = 0;
async function check(name, fn) {
  try {
    await fn();
    passed += 1;
    console.log(`ok   ${name}`);
  } catch (error) {
    failed += 1;
    console.log(`FAIL ${name}: ${String(error.message).split('\n').filter(Boolean).join(' ').slice(0, 220)}`);
  }
}

/** The routes read the switches as they load, so each set of switches gets its own copy of them. */
function routes(env) {
  for (const name of SWITCHES) delete process.env[name];
  Object.assign(process.env, env);
  for (const loaded of Object.keys(require.cache)) if (loaded.startsWith(OUT)) delete require.cache[loaded];
  return {
    music: require(path.join(OUT, 'api/music/upload/route.js')),
    avatar: require(path.join(OUT, 'api/profile/avatar/route.js')),
  };
}

/** Every file under a folder. */
function filesUnder(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    return entry.isDirectory() ? filesUnder(full) : [path.relative(dir, full)];
  });
}

const PARTS = {
  music: { address: '/api/music/upload', file: () => new File([new Uint8Array([73, 68, 51, 0])], 'check tone.mp3', { type: 'audio/mpeg' }) },
  avatar: { address: '/api/profile/avatar', file: () => new File([new Uint8Array([137, 80, 78, 71])], 'check.png', { type: 'image/png' }) },
};

/** One upload of a small made-up file, from an empty folder: the answer, whether the body was read, what landed on disk. */
async function upload(route, kind, headers = {}) {
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'check-upload-'));
  const before = process.cwd();
  const form = new FormData();
  form.set('file', PARTS[kind].file());
  const request = new Request(`https://debaser.site${PARTS[kind].address}`, { method: 'POST', headers, body: form });
  try {
    process.chdir(folder);
    const response = await route.POST(request);
    return { status: response.status, body: await response.json(), read: request.bodyUsed, written: filesUnder(folder) };
  } finally {
    process.chdir(before);
    fs.rmSync(folder, { recursive: true, force: true });
  }
}

async function refused(route, kind, headers) {
  const got = await upload(route, kind, headers);
  assert.deepEqual(
    { status: got.status, bodyRead: got.read, written: got.written.length },
    { status: 403, bodyRead: false, written: 0 },
    `answered ${got.status}, body read: ${got.read}, files written: ${got.written.join(', ') || 'none'}`,
  );
  assert.match(got.body.error, /^[A-Z0-9 ,.'’-]+$/, `plain words expected, got ${JSON.stringify(got.body.error)}`);
}

async function taken(route, kind, headers) {
  const got = await upload(route, kind, headers);
  assert.equal(got.status, 200, `answered ${got.status} ${JSON.stringify(got.body)}`);
  assert.equal(got.written.length, 1, `files written: ${got.written.join(', ') || 'none'}`);
  assert.equal(path.basename(got.written[0]), path.basename(got.body.src));
}

/** Answers "who is this token" the way the database's sign-in service does, for one made-up account. */
function standInSignIn() {
  const server = http.createServer((request, response) => {
    response.writeHead(200, { 'Content-Type': 'application/json' });
    response.end(JSON.stringify({ id: '00000000-0000-4000-8000-000000000023', aud: 'authenticated', role: 'authenticated', is_anonymous: false }));
  });
  return new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve(server)));
}

async function main() {
  const server = await standInSignIn();
  const project = { NEXT_PUBLIC_SUPABASE_URL: `http://127.0.0.1:${server.address().port}`, NEXT_PUBLIC_SUPABASE_ANON_KEY: 'check-key' };
  const live = { ...project, NEXT_PUBLIC_AUTH_BACKEND: 'supabase', NEXT_PUBLIC_MUSIC_DATA_SOURCE: 'supabase', NEXT_PUBLIC_PROFILE_DATA_SOURCE: 'supabase' };
  const signedIn = { authorization: 'Bearer check-token' };

  let on = routes(live);
  await check('live switches, music: a visitor with no sign-in is refused, nothing read or written', () => refused(on.music, 'music'));
  await check('live switches, music: a signed-in account is refused too', () => refused(on.music, 'music', signedIn));
  await check('live switches, avatar: a visitor with no sign-in is refused, nothing read or written', () => refused(on.avatar, 'avatar'));
  await check('live switches, avatar: a signed-in account is refused too', () => refused(on.avatar, 'avatar', signedIn));

  on = routes({});
  await check('mock stores, music: the track is taken and written, as before', () => taken(on.music, 'music'));
  await check('mock stores, avatar: the drawing is taken and written, as before', () => taken(on.avatar, 'avatar'));

  // The profile's song comes to the music address when profiles are mock, whatever the music store is.
  on = routes({ ...project, NEXT_PUBLIC_MUSIC_DATA_SOURCE: 'supabase' });
  await check('music on the database, profiles mock: the music address stays open (the profile song uses it)', () => taken(on.music, 'music'));
  await check('music on the database, profiles mock: the avatar address stays open', () => taken(on.avatar, 'avatar'));

  on = routes({ ...project, NEXT_PUBLIC_PROFILE_DATA_SOURCE: 'supabase' });
  await check('profiles on the database, music mock: the music address stays open (the music shelf uses it)', () => taken(on.music, 'music'));
  await check('profiles on the database, music mock: the avatar address is refused', () => refused(on.avatar, 'avatar'));

  // A store only counts as the database when the database is set up: otherwise the site itself falls back to mock.
  on = routes({ NEXT_PUBLIC_MUSIC_DATA_SOURCE: 'supabase', NEXT_PUBLIC_PROFILE_DATA_SOURCE: 'supabase' });
  await check('switches say database but none is set up: both stay open, as the site falls back to mock', async () => {
    await taken(on.music, 'music');
    await taken(on.avatar, 'avatar');
  });

  server.close();
  console.log(`${passed} upload-address checks passed, ${failed} failed`);
  process.exit(failed === 0 ? 0 : 1);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
