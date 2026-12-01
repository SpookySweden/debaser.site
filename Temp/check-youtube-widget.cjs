/*
 * The room's second way to YouTube's player script (R1130-74; Luke, 2026-11-30: "find the solution to make sure this doesnt re occur
 * for other users"): what /api/watch/youtube-widget answers, with a pretend YouTube and a pretend clock.
 *   npx tsc app/lib/watch/youtube-widget.ts --rootDir app --outDir Temp/yt-widget-out --module commonjs --target es2020 --moduleResolution node --skipLibCheck --esModuleInterop --strictNullChecks
 *   node Temp/check-youtube-widget.cjs
 *
 * - only a YouTube player-script file is ever named, whatever the loader or the route says
 * - the loader's own line is read (slashes escaped), as YouTube wrote it on 2026-11-30
 * - YouTube asked at most once an hour; after a failure or an unreadable loader at most once a minute (the route is open to anyone)
 * - a failure keeps the last good file, and with none the known one; callers at the same moment share one ask
 * (scripts/drive-yt-fallback.cjs proves the room itself in a browser.)
 */
const assert = require('node:assert/strict');
const W = require('./yt-widget-out/lib/watch/youtube-widget.js');

const LOADER = `var scriptUrl = 'https:\\/\\/www.youtube.com\\/s\\/player\\/b485e332\\/www-widgetapi.vflset\\/www-widgetapi.js';try{var ttPolicy=window.trustedTypes.createPolicy("youtube-widget-api",{createScriptURL:function(x){return x}});scriptUrl=ttPolicy.createScriptURL(scriptUrl)}catch(e){}var YT;`;
const NEWER = LOADER.replace('b485e332', 'c0ffee11');
const FILE = (version) => `https://www.youtube.com/s/player/${version}/www-widgetapi.vflset/www-widgetapi.js`;

assert.equal(W.readWidgetScript(LOADER), FILE('b485e332'), "the loader's own line");
assert.equal(W.WIDGET_SCRIPT_FALLBACK, FILE('b485e332'));
for (const bad of [
  "var scriptUrl = 'https:\\/\\/evil.example\\/s\\/player\\/x1234\\/www-widgetapi.vflset\\/www-widgetapi.js';",
  "var scriptUrl = 'http:\\/\\/www.youtube.com\\/s\\/player\\/b485e332\\/www-widgetapi.vflset\\/www-widgetapi.js';",
  "var scriptUrl = 'https:\\/\\/www.youtube.com\\/s\\/player\\/b485e332\\/www-widgetapi.vflset\\/www-widgetapi.js?x=1';",
  "var scriptUrl = 'https:\\/\\/www.youtube.com.evil.example\\/s\\/player\\/b485e332\\/www-widgetapi.vflset\\/www-widgetapi.js';",
  '<!doctype html><html><body>Sign in</body></html>',
  '',
]) assert.equal(W.readWidgetScript(bad), null, `never named: ${bad.slice(0, 60)}`);
for (const bad of [5, null, undefined, {}, 'javascript:alert(1)', FILE('b485e332') + '#x', FILE('a/b')]) assert.equal(W.widgetScriptOr(bad), null, `not a player file: ${String(bad)}`);

// A promise left waiting would let Node end quietly with 0: the check fails unless it really reached its last line.
let finished = false;
process.on('exit', (code) => {
  if (code === 0 && !finished) {
    console.error('check-youtube-widget: ended before its last line (a promise never settled)');
    process.exitCode = 1;
  }
});

(async () => {
  let clock = 1_000_000;
  const now = () => clock;
  const MIN = 60_000;
  const HOUR = 60 * MIN;

  // A good answer: kept an hour, then asked again.
  {
    let asks = 0;
    let answer = LOADER;
    const ask = W.widgetAsker(async () => ((asks += 1), answer), now);
    assert.equal(await ask(), FILE('b485e332'));
    clock += 59 * MIN;
    answer = NEWER;
    assert.equal(await ask(), FILE('b485e332'), 'kept within the hour');
    assert.equal(asks, 1);
    clock += 2 * MIN;
    assert.equal(await ask(), FILE('c0ffee11'), 'asked again after the hour: the new file');
    assert.equal(asks, 2);
  }

  // YouTube away from the start: the known file, remembered for a minute (not asked on every request), then asked again.
  {
    let asks = 0;
    let away = true;
    const ask = W.widgetAsker(async () => {
      asks += 1;
      if (away) throw new Error('unreachable');
      return NEWER;
    }, now);
    for (let each = 0; each < 20; each += 1) assert.equal(await ask(), W.WIDGET_SCRIPT_FALLBACK);
    assert.equal(asks, 1, 'twenty requests while YouTube is away ask it once');
    clock += 61 * 1000;
    away = false;
    assert.equal(await ask(), FILE('c0ffee11'), 'a minute on, asked again, and the answer is kept');
    assert.equal(asks, 2);
  }

  // A loader that changed shape is a failure too.
  {
    let asks = 0;
    const ask = W.widgetAsker(async () => ((asks += 1), '/* a new loader */ loadPlayer("x")'), now);
    for (let each = 0; each < 5; each += 1) assert.equal(await ask(), W.WIDGET_SCRIPT_FALLBACK);
    assert.equal(asks, 1, 'an unreadable loader is remembered for a minute');
  }

  // A failure after a good answer keeps the good one, and is asked again in a minute, not an hour.
  {
    let asks = 0;
    let answer = NEWER;
    const ask = W.widgetAsker(async () => {
      asks += 1;
      if (answer === null) throw new Error('unreachable');
      return answer;
    }, now);
    assert.equal(await ask(), FILE('c0ffee11'));
    clock += HOUR + MIN;
    answer = null;
    assert.equal(await ask(), FILE('c0ffee11'), 'the last good file stands');
    assert.equal(await ask(), FILE('c0ffee11'));
    assert.equal(asks, 2);
    clock += 61 * 1000;
    answer = LOADER;
    assert.equal(await ask(), FILE('b485e332'));
    assert.equal(asks, 3);
  }

  // Callers at the same moment share one ask.
  {
    let asks = 0;
    const finishes = [];
    const ask = W.widgetAsker(() => ((asks += 1), new Promise((resolve) => finishes.push(resolve))), now);
    const all = [ask(), ask(), ask()];
    for (const finish of finishes) finish(LOADER);
    assert.deepEqual(await Promise.all(all), [FILE('b485e332'), FILE('b485e332'), FILE('b485e332')]);
    assert.equal(asks, 1);
  }

  finished = true;
  console.log('youtube widget: only a player file is named; YouTube asked once an hour, once a minute after a failure; last good kept; one ask at a time');
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
