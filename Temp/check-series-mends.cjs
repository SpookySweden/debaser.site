/**
 * Series mends (SPEC-stream-series.md, 2027-01-01): a VidLink episode that isn't there says nothing, and the room says so.
 *
 * Steps (above the fold, because `run-checks.cjs` only reads the first 20 lines for these):
 *   npx tsc app/lib/watch/silent-episode.ts app/lib/watch/series.ts --rootDir app/lib --outDir Temp/series-mends-out --module commonjs --target es2020 --moduleResolution node --skipLibCheck --esModuleInterop
 *
 * The message types below are the ones VidLink really sent, and did not send, in a real browser on 2027-01-01.
 * The NO SUCH STREAM mend is held by `scripts/drive-series-mends.cjs` (it needs the room on the screen).
 */
const assert = require('node:assert/strict');

const silent = require('./series-mends-out/watch/silent-episode.js');
const series = require('./series-mends-out/watch/series.js');

let claims = 0;
const claim = (what, test) => {
  test();
  claims += 1;
  console.log(`ok  ${what}`);
};
const seconds = (count, n) => Array.from({ length: n }, () => count.second()).filter(Boolean).length;

claim("VidLink's player speaking: what it keeps, or its events, as text or as it comes", () => {
  assert.equal(silent.vidlinkSpoke(JSON.stringify({ type: 'MEDIA_DATA', data: {} })), true);
  assert.equal(silent.vidlinkSpoke({ type: 'PLAYER_EVENT', data: {} }), true);
});
claim("what a missing episode's page also says is not speaking", () => {
  for (const said of [JSON.stringify({ type: 'sr' }), JSON.stringify({ data: { type: 'initToParent' } }), 'junk', null, 7]) assert.equal(silent.vidlinkSpoke(said), false);
});
claim('a viewer who has not pressed play is never told anything', () => {
  assert.equal(seconds(silent.silenceCount(() => false), 600), 0);
});
claim('where VidLink has spoken before, silence is said once, after long enough', () => {
  const count = silent.silenceCount(() => true);
  assert.equal(seconds(count, silent.SILENT_SECONDS - 1), 0);
  assert.equal(count.second(), true);
  assert.equal(seconds(count, 300), 0);
});
claim('a press inside the player starts the count, and another starts it over (an advert takes the first)', () => {
  const count = silent.silenceCount(() => false);
  count.pressed();
  assert.equal(seconds(count, silent.SILENT_SECONDS - 5), 0);
  count.pressed();
  assert.equal(seconds(count, silent.SILENT_SECONDS - 1), 0);
  assert.equal(count.second(), true);
});
claim('a player that speaks is never called silent', () => {
  const count = silent.silenceCount(() => true);
  seconds(count, 10);
  count.spoke();
  assert.equal(seconds(count, 600), 0);
});

claim('the same episode on VidSrc, and nothing for anything else', () => {
  const link = { url: 'https://vidlink.pro/tv/1396/2/7', kind: 'embed', title: 'S2E7' };
  assert.deepEqual(series.onOtherSource(link), { url: 'https://vidsrc.sh/embed/tv/1396/2/7', kind: 'embed', title: 'S2E7' });
  for (const url of ['https://vidlink.pro/movie/550', 'https://vidsrc.sh/embed/tv/1396/2/7', 'https://example.com/tv/1/1/1']) assert.equal(series.onOtherSource({ url, kind: 'embed', title: 'x' }), null);
});
claim('PLAY ON off holds the room after an episode tried on another source too', () => {
  const tried = { series: { id: 'new', title: 'Show S2' } };
  const next = { series: { id: 'block', title: 'Show S2' } };
  assert.equal(series.holdsAtEnd(tried, next, false), true);
  assert.equal(series.holdsAtEnd(tried, next, true), false);
  assert.equal(series.holdsAtEnd(tried, { series: { id: 'other', title: 'Another' } }, false), false);
});

console.log(`\n${claims} claims passed`);
