/**
 * Nothing a room does to a YouTube video while YouTube is still loading may throw (Luke, 2026-12-19: "the site is crashing
 * currently after a few seconds on it").
 *
 * YouTube's player object is there at once, but its methods are put on it only when its frame answers. The room lets go of a
 * player by putting its speed back to 1 (the follower effect's clean-up in `WatchRoom.tsx`), and a page alone in its own room
 * does that a few seconds after it loads, as it takes charge of the room. While YouTube was still loading that was a method
 * that did not exist yet: an error in an effect's clean-up, which takes the whole page down.
 *
 * Held here, with no browser and a stand-in YouTube that gets its methods late, as the real one does: everything the room
 * says to a player or asks of it is safe before YouTube's script is in, while its frame loads, and after it is ready; and
 * what was asked for early (speed, volume, mute, place) reaches YouTube once it is ready. A ready player with no time yet says 0,
 * and nothing asked after it is taken away throws. Plants: `Temp/mutate-youtube-early.cjs`.
 *
 * Compiled fresh on every run:
 *   npx tsc app/lib/watch/youtube-player.ts --rootDir app --outDir Temp/youtube-early-out --module commonjs --target es2022 --lib es2022,dom,dom.iterable --moduleResolution node --skipLibCheck --esModuleInterop --strict
 */
const assert = require('node:assert/strict');
const path = require('node:path');

/* --- as little of a page as the player asks for ------------------------------------------------------------------------- */
const element = () => ({
  style: {}, dataset: {}, className: '', clientWidth: 640, clientHeight: 360,
  setAttribute() {}, appendChild: (child) => child, remove() {}, querySelector: () => null,
});
globalThis.document = { createElement: element, head: element() };
globalThis.ResizeObserver = class { observe() {} disconnect() {} };
globalThis.window = { setTimeout, clearTimeout, setInterval, clearInterval, devicePixelRatio: 1, location: { origin: 'https://debaser.site' }, getComputedStyle: () => ({ position: 'relative' }) };

/** YouTube's player as YouTube's own script makes it: an object at once, its methods only when its frame answers. */
const LATE = ['playVideo', 'pauseVideo', 'seekTo', 'getCurrentTime', 'getDuration', 'setVolume', 'mute', 'unMute', 'setPlaybackRate', 'getVideoData', 'loadModule', 'getOption', 'setOption'];
let youtube = null;
class StandInPlayer {
  constructor(mount, options) {
    this.events = options.events;
    this.calls = [];
    youtube = this;
  }
  destroy() {}
  frameAnswers() {
    for (const name of LATE) {
      this[name] = (...given) => {
        this.calls.push(`${name}(${given.join(', ')})`);
        return name === 'getVideoData' ? { isLive: false } : 0;
      };
    }
    this.events.onReady();
  }
}

const { YouTubePlayable } = require(path.join(__dirname, 'youtube-early-out', 'lib', 'watch', 'youtube-player.js'));
const settle = () => new Promise((then) => setTimeout(then, 5));

/** Everything the room, its keys and its bars say to a player or ask of it (`WatchRoom.tsx`, `playable.ts`). */
const SAID = {
  'the speed put back': (video) => { video.playbackRate = 1; },
  'a speed': (video) => { video.playbackRate = 1.5; },
  'the volume': (video) => { video.volume = 0.4; },
  'mute': (video) => { video.muted = true; },
  'unmute': (video) => { video.muted = false; },
  'a place': (video) => { video.currentTime = 90; },
  'pause': (video) => video.pause(),
  'play': (video) => void video.play().catch(() => undefined),
  'a quality': (video) => video.setQuality('low'),
  'no subtitle': (video) => video.setSubtitle(null),
  'a shape': (video) => video.setFit({ base: 4 / 3, x: 0, y: 0 }),
  'where it is': (video) => void [video.currentTime, video.duration, video.paused, video.ended, video.readyState, video.playbackRate, video.volume, video.muted],
  'is it live': (video) => void [video.isLive, video.liveEdge(), video.qualities(), video.subtitles()],
};

(async () => {
  /* --- YouTube's script not in yet: there is no player at all ------------------------------------------------------------ */
  // Asked first: the script is fetched once a page, and here it never comes.
  const waiting = new YouTubePlayable(element(), 'stand-in-id', false);
  await settle();
  assert.equal(youtube, null, 'with no script from YouTube there is no player yet');
  for (const [what, say] of Object.entries(SAID)) assert.doesNotThrow(() => say(waiting), `${what}, before YouTube's script is in`);
  waiting.destroy();

  /* --- its script in, its frame still loading: a player with no methods --------------------------------------------------- */
  window.YT = { Player: StandInPlayer };
  window.onYouTubeIframeAPIReady();
  for (const [what, say] of Object.entries(SAID)) {
    const video = new YouTubePlayable(element(), 'stand-in-id', false);
    await settle();
    assert.equal(typeof youtube.setPlaybackRate, 'undefined', 'the stand-in has no methods until its frame answers');
    assert.doesNotThrow(() => say(video), `${what}, while YouTube's frame loads: an error here takes the whole page down`);
    video.destroy();
  }

  /* --- what was asked for early arrives ------------------------------------------------------------------------------------ */
  const early = new YouTubePlayable(element(), 'stand-in-id', false);
  await settle();
  early.playbackRate = 2;
  early.playbackRate = 1.5;
  assert.equal(early.playbackRate, 1.5, 'the last speed asked for is the speed it says');
  early.volume = 0.4;
  early.muted = true;
  early.currentTime = 90;
  youtube.frameAnswers();
  for (const call of ['setPlaybackRate(1.5)', 'setVolume(40)', 'mute()', 'seekTo(90, true)']) {
    assert.ok(youtube.calls.includes(call), `${call} reaches YouTube once it is ready; it got: ${youtube.calls.join(' ')}`);
  }
  assert.equal(youtube.calls.filter((call) => call.startsWith('setPlaybackRate')).length, 1, 'one speed, the last asked for, not each in turn');
  early.destroy();

  const plain = new YouTubePlayable(element(), 'stand-in-id', false);
  await settle();
  plain.playbackRate = 1;
  youtube.frameAnswers();
  assert.ok(!youtube.calls.some((call) => call.startsWith('setPlaybackRate')), 'a speed left at 1 is not said to YouTube');

  /* --- ready: everything goes straight to YouTube --------------------------------------------------------------------------- */
  plain.playbackRate = 2;
  assert.equal(youtube.calls.at(-1), 'setPlaybackRate(2)', 'a speed asked for once YouTube is ready goes straight to it');
  for (const [what, say] of Object.entries(SAID)) assert.doesNotThrow(() => say(plain), `${what}, once YouTube is ready`);

  /* --- ready, but no time heard yet: YouTube's getCurrentTime then answers with nothing, and the room writes it with toFixed ---- */
  for (const nothing of [undefined, null, Number.NaN]) {
    youtube.getCurrentTime = () => nothing;
    assert.equal(plain.currentTime, 0, `a ready player whose time is ${String(nothing)} says 0`);
    assert.doesNotThrow(() => plain.currentTime.toFixed(1), 'and the room can write it');
  }
  youtube.getCurrentTime = () => 12.34;
  assert.equal(plain.currentTime, 12.34, 'a real time is given as it is');

  /* --- taken away: an effect's clean-up can run after its player has gone ------------------------------------------------------ */
  for (const answered of [false, true]) {
    const gone = new YouTubePlayable(element(), 'stand-in-id', false);
    await settle();
    if (answered) youtube.frameAnswers();
    gone.destroy();
    for (const [what, say] of Object.entries(SAID)) assert.doesNotThrow(() => say(gone), `${what}, after the player was taken away (${answered ? 'it had been ready' : 'it never was ready'})`);
  }
  plain.destroy();

  console.log(`ok - ${Object.keys(SAID).length} things a room does to a YouTube video are safe before, while and after YouTube loads, and what was asked for early arrives`);
  process.exit(0);
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
