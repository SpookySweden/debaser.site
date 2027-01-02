/*
 * BEDROCK HORIZONS' page on PROJECTS (SPEC-bedrock-horizons.md, step F), run from the root:
 *   npx tsc app/lib/projects/debaser.ts app/lib/projects/horizons.ts app/lib/minecraft/ping.ts app/lib/project-space/rules.ts app/api/minecraft/status/route.ts app/components/projects/HorizonsProjectBody.tsx --rootDir app --outDir Temp/horizons-out --module commonjs --target es2022 --moduleResolution node --jsx react-jsx --skipLibCheck --esModuleInterop
 *   node Temp/check-horizons.cjs
 *
 *   1. the row, the page, and that no member's project can take its address;
 *   2. the ping against a made-up game server on this machine: the counts come, in one piece or byte by byte; no name of a
 *      player comes with them; silence, a shut door and nonsense each give null, in time;
 *   3. the route: one ask for many visitors, two counts or "offline", never a name, and the made-up answer only when asked for;
 *   4. the page drawn: both addresses with their keys, the port, each way in, and nothing promised that isn't so.
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const net = require('node:net');
const path = require('node:path');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');

const OUT = './horizons-out';
const { ARCHIVE_PROJECTS, BEDROCK_HORIZONS_PROJECT } = require(`${OUT}/lib/projects/debaser.js`);
const { HORIZONS_DOORS, statusWords } = require(`${OUT}/lib/projects/horizons.js`);
const { pingMinecraft, readStatus } = require(`${OUT}/lib/minecraft/ping.js`);
const { RESERVED_ADDRESSES, projectAddress } = require(`${OUT}/lib/project-space/rules.js`);

/** Minecraft's answer, written out here by hand so that the reader is not checked against itself. */
const number = (n) => { const out = []; do { const low = n % 128; n = Math.floor(n / 128); out.push(n ? low + 128 : low); } while (n); return Buffer.from(out); };
const answer = (said) => { const text = Buffer.from(JSON.stringify(said)); const body = Buffer.concat([number(0), number(text.length), text]); return Buffer.concat([number(body.length), body]); };
const SAID = { version: { name: 'Paper 26.3', protocol: 800 }, players: { online: 3, max: 20, sample: [{ name: 'SomebodysName', id: '0' }] }, description: 'x'.repeat(3000) };

async function game(onAsk) {
  const asked = [];
  const open = new Set();
  const server = net.createServer((line) => { open.add(line); line.on('error', () => {}); line.once('data', (d) => { asked.push(d); onAsk(line); }); });
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
  return { port: server.address().port, asked, shut: () => new Promise((ok) => { for (const line of open) line.destroy(); server.close(ok); }) };
}

(async () => {
  // 1. The row and the page.
  assert.equal(ARCHIVE_PROJECTS.at(-1), BEDROCK_HORIZONS_PROJECT);
  assert.equal(BEDROCK_HORIZONS_PROJECT.href, '/projects/bedrock-horizons');
  assert.ok(fs.existsSync(path.join(__dirname, '..', 'app', 'projects', 'bedrock-horizons', 'page.tsx')), 'its page is there');
  assert.ok(RESERVED_ADDRESSES.includes('bedrock-horizons'));
  assert.equal(projectAddress('Bedrock Horizons', () => false), 'bedrock-horizons-2');

  // 2. The ping.
  const whole = await game((line) => line.end(answer(SAID)));
  const count = await pingMinecraft({ port: whole.port });
  assert.deepEqual(count, { players: 3, max: 20 }, 'two counts and nothing else');
  // What was asked: a hello that ends in "status" (1), then the empty request. Read by hand.
  const hello = whole.asked[0];
  assert.equal(hello[0], hello.length - 3, "the hello's own length");
  assert.equal(hello[hello.length - 3], 1, 'it asks for the status, not to play');
  assert.deepEqual([...hello.subarray(-2)], [1, 0]);
  await whole.shut();

  const drip = await game((line) => { const all = answer(SAID); let at = 0; const go = () => { if (at >= all.length) return line.end(); line.write(all.subarray(at, at + 700)); at += 700; setTimeout(go, 5); }; go(); });
  assert.deepEqual(await pingMinecraft({ port: drip.port }), { players: 3, max: 20 }, 'an answer in pieces');
  await drip.shut();

  const mute = await game(() => {});
  const from = Date.now();
  assert.equal(await pingMinecraft({ port: mute.port, waitMs: 200 }), null, 'a frozen server');
  assert.ok(Date.now() - from < 2000, 'and nobody waits for it');
  await mute.shut();
  assert.equal(await pingMinecraft({ port: mute.port, waitMs: 1500 }), null, 'a shut door');
  for (const nonsense of [Buffer.from('HTTP/1.1 400 Bad Request\r\n\r\n'), answer({ players: {} }), answer({ players: { online: -1, max: 20 } }), Buffer.from([255, 255, 255, 255, 255, 255])]) {
    const odd = await game((line) => line.end(nonsense));
    assert.equal(await pingMinecraft({ port: odd.port, waitMs: 1500 }), null, 'something that is not Minecraft');
    await odd.shut();
  }
  assert.equal(readStatus(answer(SAID).subarray(0, 50)), null, 'half an answer is no answer yet');

  // 3. The route, with the ping it uses pointed at the made-up game.
  const real = await game((line) => line.end(answer(SAID)));
  const ping = require(`${OUT}/lib/minecraft/ping.js`);
  const routeFile = require.resolve(`${OUT}/api/minecraft/status/route.js`);
  const fresh = (door) => { delete require.cache[routeFile]; Object.defineProperty(ping, 'pingMinecraft', { configurable: true, enumerable: true, value: () => pingMinecraft({ port: door, waitMs: 300 }) }); return require(routeFile); };
  delete process.env.NEXT_PUBLIC_MINECRAFT_DATA_SOURCE;
  const route = fresh(real.port);
  const texts = await Promise.all(Array.from({ length: 12 }, async () => (await route.GET()).text()));
  assert.deepEqual([...new Set(texts)], ['{"online":true,"players":3,"max":20}'], 'the same two counts for everybody, and no name');
  assert.equal(real.asked.length, 1, 'twelve visitors, one ask');
  await real.shut();
  assert.equal(await (await fresh(real.port).GET()).text(), '{"online":false}');
  process.env.NEXT_PUBLIC_MINECRAFT_DATA_SOURCE = 'mock';
  assert.equal(await (await fresh(1).GET()).text(), '{"online":true,"players":2,"max":20}');
  delete process.env.NEXT_PUBLIC_MINECRAFT_DATA_SOURCE;

  // 4. The page.
  assert.equal(statusWords({ online: true, players: 0, max: 20 }), 'ONLINE · 0 OF 20 PLAYERS');
  assert.equal(statusWords({ online: false }), 'NOT ANSWERING NOW');
  // Each required by name: check-structure counts a component as rendered from a plain require of it.
  const HorizonsProjectBody = require('./horizons-out/components/projects/HorizonsProjectBody.js').default;
  const HorizonsDoors = require('./horizons-out/components/projects/HorizonsDoors.js').default;
  assert.ok(renderToStaticMarkup(React.createElement(HorizonsDoors)).includes('THE SERVER'));
  const html = renderToStaticMarkup(React.createElement(HorizonsProjectBody));
  for (const door of HORIZONS_DOORS) assert.ok(html.includes(`>${door.address}<`), `${door.label}'s address can be picked up by hand`);
  assert.equal(html.split('[ COPY ]').length - 1, 3, 'a key for each address and for the port');
  assert.ok(html.includes('>19132<'));
  for (const words of ['FROM JAVA', 'FROM BEDROCK', 'FROM A CONSOLE', 'Not yet.', 'ASKING THE SERVER']) assert.ok(html.includes(words), words);
  assert.doesNotMatch(html, /backup|backed up/i, 'the nightly copy was found failing on 2 January 2027: nothing is promised');
  assert.equal((html.match(/data-explain="/g) || []).length, 3, 'every key explains itself');

  console.log('check-horizons: all passed');
})().catch((error) => { console.error(error); process.exit(1); });
