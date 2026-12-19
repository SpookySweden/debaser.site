/**
 * Letting go of a streaming link never throws (2026-12-19, the same kind of fault as check-youtube-early.cjs: an error in an
 * effect's clean-up takes the whole page down). app/components/WatchRoom.tsx lets go of the stream in its clean-up, through
 * app/lib/watch/stream-player.ts; dash.js, in a browser that can't start it (no MediaSource: an iPhone's Safari before iOS
 * 17.1), says so and stays unstarted, and its own destroy() then throws "MediaPlayer not initialized!".
 *
 * dash.js here is the real one, the build the site loads, in a browser with no MediaSource. hls.js is a stand-in that breaks
 * as it goes, for the same promise. Run: node Temp/check-stream-detach.cjs [--plants]
 */
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { siteCode, plantAsked, everyPlant, ROOT } = require('./site-code.cjs');

const PLAYER = 'lib/watch/stream-player';
const PLANTS = {
  'as it was, the library torn down with nothing to catch it': { file: PLAYER, from: 'try {\n        undo();\n      } catch {', to: 'undo();\n      try {\n      } catch {' },
  'the library never torn down': { file: PLAYER, from: 'try {\n        undo();\n      } catch {', to: 'try {\n      } catch {' },
};
everyPlant(__filename, PLANTS);

/* A browser with no MediaSource: what dash.js looks for as it loads, and no more. */
const nothing = () => undefined;
const listeners = () => ({ addEventListener: nothing, removeEventListener: nothing });
Object.assign(globalThis, { window: globalThis, self: globalThis, ...listeners(), getComputedStyle: () => ({ getPropertyValue: () => '' }), location: { href: 'https://example.test/', protocol: 'https:', hostname: 'example.test' } });
globalThis.document = { ...listeners(), createElement: () => ({ canPlayType: () => '', style: {} }), documentElement: { style: {} } };
assert.equal(typeof globalThis.MediaSource, 'undefined', 'this browser has no MediaSource');

/** The stage's `<video>`: who listens to it, and what it was told. */
function stage() {
  const heard = [];
  return {
    heard,
    style: {},
    src: '',
    addEventListener: (type, run) => heard.push({ type, run }),
    removeEventListener: (type, run) => {
      const at = heard.findIndex((each) => each.type === type && each.run === run);
      if (at >= 0) heard.splice(at, 1);
    },
    setAttribute: nothing,
    removeAttribute: nothing,
    getAttribute: () => null,
    hasAttribute: () => false,
    canPlayType: () => '',
    load: nothing,
    pause: nothing,
  };
}
const settle = () => new Promise((done) => setTimeout(done, 0));

(async () => {
  const dashjs = await import(pathToFileURL(path.join(ROOT, 'node_modules/dashjs/dist/modern/esm/dash.all.min.js')).href);
  const torn = [];
  let breaks = true;
  /** hls.js as far as the site asks it: one that can be told to break as it is torn down. */
  class Hls {
    static isSupported = () => true;
    static Events = { LEVEL_LOADED: 'level', MANIFEST_PARSED: 'manifest', ERROR: 'error' };
    static ErrorTypes = { NETWORK_ERROR: 'network', MEDIA_ERROR: 'media' };
    levels = [];
    on() {}
    attachMedia() {}
    loadSource() {}
    destroy() {
      torn.push('hls');
      if (breaks) throw new Error('hls.js broke as it was torn down');
    }
  }
  const load = siteCode({ plant: plantAsked(PLANTS), standIns: { dashjs, 'hls.js': { __esModule: true, default: Hls } } });
  const { attachStream } = load(PLAYER);

  /* 1. dash.js, where it can't start ------------------------------------------------------------------------------------ */
  const player = dashjs.MediaPlayer().create();
  assert.throws(() => player.destroy(), (thrown) => /not initialized/i.test(String(thrown.message ?? thrown)), 'dash.js itself still throws when it is torn down unstarted (or this check has nothing to hold)');

  const video = stage();
  let given = null;
  const gaveUp = new Promise((done) => (given = done));
  const dash = attachStream(video, { kind: 'dash', url: 'https://example.test/a.mpd', title: '' }, { onLive: nothing, onFatal: given });
  await gaveUp;
  assert.doesNotThrow(() => dash.detach(), 'a DASH stream that never started is let go without an error');
  assert.equal(video.heard.some((each) => each.type === 'playing'), false, 'and the room no longer listens to the video');
  console.log('  ok    dash.js that could not start is let go quietly');

  /* 2. Any library that breaks as it is torn down, and one that does not -------------------------------------------------- */
  for (const broken of [true, false]) {
    breaks = broken;
    torn.length = 0;
    const screen = stage();
    const hls = attachStream(screen, { kind: 'hls', url: 'https://example.test/a.m3u8', title: '' }, { onLive: nothing, onFatal: nothing });
    await settle();
    assert.doesNotThrow(() => hls.detach(), `${broken ? 'a library that breaks' : 'a library that does not break'} as it is torn down is let go without an error`);
    assert.deepEqual(torn, ['hls'], 'it was torn down, once');
    assert.equal(screen.heard.length, 0, 'and nothing of the room is left on the video');
  }
  console.log('  ok    the library is always torn down, and never takes the room with it');

  /* 3. Let go before the library has come --------------------------------------------------------------------------------- */
  torn.length = 0;
  const early = attachStream(stage(), { kind: 'hls', url: 'https://example.test/a.m3u8', title: '' }, { onLive: nothing, onFatal: nothing });
  assert.doesNotThrow(() => early.detach());
  await settle();
  assert.deepEqual(torn, [], 'a stream let go before its library came starts nothing');
  console.log('  ok    let go before it loaded');
  process.exit(0);
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
