/*
 * UP NEXT's "what is this YouTube video" read (SPEC-up-next.md step 3), which spends the site's YouTube key: only
 * well-formed ids, at most 50 a question, answers kept a day, a day's limit on calls, and neither the key nor anything
 * YouTube says about an error ever comes back. Offline: a fake YouTube.
 *   npx tsc app/lib/web/youtube-about.ts --outDir Temp/out-up-next-about --rootDir app --module commonjs --target es2022 --lib es2022,dom,dom.iterable --skipLibCheck --esModuleInterop
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const { ABOUT_ADDRESS_CALLS, ABOUT_DAY_CALLS, ABOUT_KEEP_MS, ABOUT_MOST_IDS, aboutAddress, aboutIds, makeAboutReader } = require('./out-up-next-about/lib/web/youtube-about.js');

let passed = 0;
async function check(name, fn) {
  await fn();
  passed += 1;
  console.log(`ok  ${name}`);
}

const KEY = 'not-a-real-key-0123456789';
const id = (n) => `vid${String(n).padStart(8, '0')}`;
const asked = [];
const youtube = async (url) => {
  const wanted = new URL(url).searchParams.get('id').split(',');
  asked.push(wanted);
  return new Response(JSON.stringify({ items: wanted.filter((one) => one !== id(999)).map((one) => ({ id: one, snippet: { categoryId: '10', channelTitle: 'Cy', title: 'x' }, statistics: { viewCount: '9' } })) }), { status: 200, headers: { 'content-type': 'application/json' } });
};
const deps = (more = {}) => ({ key: KEY, fetchImpl: youtube, ...more });

async function main() {
  await check('only well-formed ids, at most 50 a question', () => {
    assert.equal(ABOUT_MOST_IDS, 50);
    assert.deepEqual(aboutIds(`${id(1)},${id(2)},${id(1)}`), [id(1), id(2)]);
    assert.equal(aboutIds(Array.from({ length: 50 }, (_, n) => id(n)).join(',')).length, 50);
    for (const bad of [null, '', Array.from({ length: 51 }, (_, n) => id(n)).join(','), 'short', `${id(1)},not valid id`, `${id(1)}&key=x`, `${id(1)},`, 'x'.repeat(5000)]) {
      assert.equal(aboutIds(bad), null, String(bad).slice(0, 40));
    }
  });

  await check('only the category and the channel come back, and only unkept ids are asked', async () => {
    asked.length = 0;
    const read = makeAboutReader();
    assert.deepEqual(await read([id(1), id(999)], 'a', deps()), { [id(1)]: { category: '10', channel: 'Cy' } });
    assert.deepEqual(await read([id(1), id(2), id(999)], 'a', deps()), { [id(1)]: { category: '10', channel: 'Cy' }, [id(2)]: { category: '10', channel: 'Cy' } });
    assert.deepEqual(asked, [[id(1), id(999)], [id(2)]]);
  });

  await check('a day later it is asked again', async () => {
    asked.length = 0;
    const read = makeAboutReader();
    await read([id(1)], 'a', deps({ now: () => 1_000 }));
    await read([id(1)], 'a', deps({ now: () => 1_000 + ABOUT_KEEP_MS - 1 }));
    assert.equal(asked.length, 1);
    await read([id(1)], 'a', deps({ now: () => 1_000 + ABOUT_KEEP_MS }));
    assert.equal(asked.length, 2);
  });

  await check('one visitor and everybody together have a day’s limit', async () => {
    asked.length = 0;
    const read = makeAboutReader();
    for (let n = 0; n < ABOUT_ADDRESS_CALLS + 5; n += 1) await read([id(n)], 'one', deps({ now: () => 5 }));
    assert.equal(asked.length, ABOUT_ADDRESS_CALLS);
    for (let n = 1000; n < 1000 + ABOUT_DAY_CALLS + 20; n += 1) await read([id(n)], `other-${n}`, deps({ now: () => 5 }));
    assert.equal(asked.length, ABOUT_DAY_CALLS);
    assert.ok(ABOUT_DAY_CALLS <= 1000, 'at most a tenth of the free 10,000 a day');
  });

  await check('no key or a refusal: nothing, and no word of the key or of YouTube’s error', async () => {
    const read = makeAboutReader();
    assert.deepEqual(await read([id(1)], 'a', deps({ key: undefined })), {});
    const logged = [];
    const keep = [console.log, console.warn, console.error];
    console.log = console.warn = console.error = (...words) => logged.push(words.join(' '));
    let answer;
    try {
      answer = await read([id(1)], 'a', deps({ fetchImpl: async () => new Response(JSON.stringify({ error: { message: `API key ${KEY} refused` } }), { status: 403 }) }));
    } finally {
      [console.log, console.warn, console.error] = keep;
    }
    assert.deepEqual(answer, {});
    assert.deepEqual(logged, []);
    const route = fs.readFileSync(path.join(__dirname, '..', 'app', 'api', 'web', 'youtube', 'about', 'route.ts'), 'utf8');
    assert.match(route, /aboutIds\(/, 'the route holds the ids to the rule');
    assert.match(route, /perAddress\.allow\(/, 'and limits one address a minute');
  });

  await check('a visitor is told apart by the address Cloudflare reports, not by one they can choose', () => {
    const from = (more) => aboutAddress(new Headers(more));
    assert.equal(from({ 'cf-connecting-ip': '203.0.113.7', 'x-real-ip': '10.9.9.9', 'x-forwarded-for': '10.8.8.8' }), '203.0.113.7');
    assert.equal(from({ 'cf-connecting-ip': '2001:db8:1:2:aaaa::1' }), from({ 'cf-connecting-ip': '2001:db8:1:2:bbbb::9' }));
    assert.equal(from({ 'x-real-ip': '198.51.100.4' }), '198.51.100.4');
    const route = fs.readFileSync(path.join(__dirname, '..', 'app', 'api', 'web', 'youtube', 'about', 'route.ts'), 'utf8');
    assert.match(route, /aboutAddress\(request\.headers\)/);
  });

  console.log(`${passed} up-next about checks passed`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
