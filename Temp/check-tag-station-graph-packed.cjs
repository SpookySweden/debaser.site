/*
 * R1130-54 (in-repo half): TAG STATION's graph answer is made once per held map, not once per request, and goes out packed (brotli) to a browser that takes it.
 * Compiled fresh on every run:
 *   npx tsc app/lib/tag-station/graph-answer.ts --outDir Temp/tag-station-graph-answer-out --module commonjs --target es2020 --moduleResolution node --skipLibCheck --esModuleInterop
 *   node Temp/check-tag-station-graph-packed.cjs
 *
 * The real graphResponse runs with a controllable packer, so "the pack is still being made" and "packing failed" can be held still. Held here:
 *   1. one stringify and one pack for any number of askers of one held map; a rebuilt map gets its own (and the old one's answer is never reused);
 *   2. an asker who comes before the pack is ready gets the whole text at once and starts no second pack;
 *   3. once packed, a browser that takes br gets the packed bytes with Content-Encoding, Content-Length and the same JSON; one that does not (no header, gzip only, br;q=0)
 *      gets the text; both carry Cache-Control as before and Vary: Accept-Encoding;
 *   4. a pack that fails leaves the text (200, no Content-Encoding, no error) and is not tried again for that map;
 *   5. the real packer (async brotli) works on the real code path, and the route asks for the map only after the reader's token and answers with graphResponse.
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');

const { graphResponse, graphAnswer, acceptsBrotli } = require(path.join(__dirname, 'tag-station-graph-answer-out', 'graph-answer.js'));

/** A map whose stringify is counted (JSON.stringify calls toJSON once per run). */
function makeMap(label) {
  const seen = { stringified: 0 };
  const graph = { tags: [label, 'b', 'c'], items: Array.from({ length: 200 }, (_, i) => ({ id: i, label })), toJSON() { seen.stringified += 1; return { tags: this.tags, items: this.items }; } };
  return { graph, seen, text: JSON.stringify({ tags: graph.tags, items: graph.items }) };
}

/** A packer held still until the check lets it go, counting how often it is asked. */
function makePacker() {
  const seen = { calls: 0 };
  let release;
  let fail;
  const waiting = new Promise((resolve, reject) => { release = resolve; fail = reject; });
  waiting.catch(() => undefined);
  const pack = (text) => {
    seen.calls += 1;
    return waiting.then(() => zlib.brotliCompressSync(Buffer.from(text, 'utf8')));
  };
  return { pack, seen, release: () => release(), fail: () => fail(new Error('pack broke')) };
}

let finished = false;
const settle = () => new Promise((resolve) => setTimeout(resolve, 20));
const bodyOf = async (response) => Buffer.from(await response.arrayBuffer());

(async () => {
  // 1 and 2. Before the pack is ready: the text at once, one stringify, one pack.
  {
    const { graph, seen, text } = makeMap('one');
    const packer = makePacker();
    const first = graphResponse(graph, 'gzip, deflate, br', packer.pack);
    assert.equal(first.status, 200);
    assert.equal(first.headers.get('content-encoding'), null, 'before the pack is ready the answer is the plain text');
    assert.equal((await bodyOf(first)).toString('utf8'), text, 'and it is the whole map');
    const second = graphResponse(graph, 'br', packer.pack);
    assert.equal((await bodyOf(second)).toString('utf8'), text, 'a second asker meanwhile gets the whole text too');
    assert.equal(packer.seen.calls, 1, `one pack in progress, shared (started ${packer.seen.calls})`);
    assert.equal(seen.stringified, 1, `one stringify (${seen.stringified})`);
    console.log('  ok  before the pack is ready: the whole text at once, one pack shared, one stringify');

    // 3. Packed.
    packer.release();
    await settle();
    for (const asks of ['gzip, deflate, br', 'br', 'BR', 'gzip, br;q=0.8']) {
      const response = graphResponse(graph, asks, packer.pack);
      assert.equal(response.headers.get('content-encoding'), 'br', `"${asks}" gets the packed bytes`);
      const bytes = await bodyOf(response);
      assert.equal(response.headers.get('content-length'), String(bytes.length), 'with its length');
      assert.equal(zlib.brotliDecompressSync(bytes).toString('utf8'), text, 'which unpack to the same JSON');
      assert.equal(response.headers.get('content-type'), 'application/json');
      assert.equal(response.headers.get('cache-control'), 'private, max-age=300');
      assert.equal(response.headers.get('vary'), 'Accept-Encoding');
    }
    for (const asks of [null, '', 'gzip', 'gzip, deflate', 'br;q=0', 'identity']) {
      const response = graphResponse(graph, asks, packer.pack);
      assert.equal(response.headers.get('content-encoding'), null, `"${asks}" gets the text`);
      assert.equal((await bodyOf(response)).toString('utf8'), text);
      assert.equal(response.headers.get('cache-control'), 'private, max-age=300');
      assert.equal(response.headers.get('vary'), 'Accept-Encoding', 'the same URL answers two ways, so Vary on the text too');
    }
    assert.equal(packer.seen.calls, 1, 'still one pack after ten asks');
    assert.equal(seen.stringified, 1, 'still one stringify after ten asks');
    console.log('  ok  packed: br browsers get the bytes (same JSON, length, Vary, Cache-Control), others the text; one pack and one stringify for ten asks');

    // A rebuilt map is its own answer.
    const rebuilt = makeMap('two');
    const again = graphResponse(rebuilt.graph, 'br', packer.pack);
    assert.equal((await bodyOf(again)).toString('utf8'), rebuilt.text, 'a rebuilt map answers with its own words, not the old ones');
    assert.equal(packer.seen.calls, 2, 'and gets its own pack');
    assert.equal(rebuilt.seen.stringified, 1);
    console.log('  ok  a rebuilt map gets its own text and its own pack');
  }

  // 4. A failed pack: the text, no error, no second try.
  {
    const { graph, seen, text } = makeMap('failing');
    const packer = makePacker();
    graphResponse(graph, 'br', packer.pack);
    packer.fail();
    await settle();
    for (let ask = 0; ask < 3; ask += 1) {
      const response = graphResponse(graph, 'br', packer.pack);
      assert.equal(response.status, 200);
      assert.equal(response.headers.get('content-encoding'), null, 'no Content-Encoding after a failed pack');
      assert.equal((await bodyOf(response)).toString('utf8'), text, 'the text answers');
    }
    assert.equal(packer.seen.calls, 1, 'a failed pack is not tried again for that map');
    assert.equal(seen.stringified, 1);
    console.log('  ok  a failed pack leaves the text, no error, no second try');
  }

  // 5. The real packer, and the route.
  {
    const { graph, text } = makeMap('real');
    const first = graphAnswer(graph);
    assert.equal(first.text, text);
    assert.equal(first.packed, null, 'the first asker does not wait for the real pack');
    let packed = null;
    for (let wait = 0; wait < 100 && packed === null; wait += 1) {
      await settle();
      packed = graphAnswer(graph).packed;
    }
    assert.ok(packed !== null, 'the real async pack finished');
    assert.equal(zlib.brotliDecompressSync(packed).toString('utf8'), text);
    assert.equal(acceptsBrotli('gzip, br'), true);
    assert.equal(acceptsBrotli('gzip'), false);
    assert.equal(acceptsBrotli(null), false);

    const route = fs.readFileSync(path.join(__dirname, '..', 'app/api/tag-station/graph/route.ts'), 'utf8');
    assert.ok(route.includes('graphResponse(graph, request.headers.get(\'accept-encoding\'))'), 'the route answers with graphResponse');
    assert.ok(!route.includes('json(graph, 200)'), 'and no longer turns the map to text on every request');
    assert.ok(route.indexOf('readerToken(request)') < route.indexOf('sharedStationMap('), "the reader's token is still checked before the map is asked for");
    assert.ok(route.indexOf('perAddress.allow') < route.indexOf('readerToken(request)'), 'and the rate limit before that');
    console.log('  ok  the real async pack works, the first asker does not wait for it; the route uses it behind the token');
  }

  finished = true;
  console.log('check-tag-station-graph-packed: all passed');
})().catch((failure) => {
  console.error(`check-tag-station-graph-packed FAILED: ${failure.message}`);
  process.exitCode = 1;
});
process.on('exit', () => {
  if (!finished && !process.exitCode) {
    console.error('check-tag-station-graph-packed FAILED: it stopped before the end');
    process.exitCode = 1;
  }
});
