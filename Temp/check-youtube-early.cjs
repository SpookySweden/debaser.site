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
 * what was asked for early (speed, volume, mute) reaches YouTube once it is ready. A ready player with no time yet says 0,
 * and nothing asked after it is taken away throws.
 *
 * And a place (2026-12-19, a room left at 12:34 came back at 0:00). Measured on YouTube's own player that day: a jump starts a video
 * that has not played yet, or has ended, by itself; one past the end goes to the start; and for up to a tenth of a second after a jump
 * YouTube still says the old time. So a place asked for while nothing is to play is kept, said as where the player is, and told
 * to YouTube as it plays; and a jump on its way is said as done. Plants: `Temp/mutate-youtube-early.cjs`.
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
    /** What YouTube answers when asked: its length (0: not known), its time, and whether it is live. */
    this.says = { getDuration: 0, getCurrentTime: 0, isLive: false };
    youtube = this;
  }
  destroy() {}
  frameAnswers() {
    for (const name of LATE) {
      this[name] = (...given) => {
        this.calls.push(`${name}(${given.join(', ')})`);
        return name === 'getVideoData' ? { isLive: this.says.isLive } : (this.says[name] ?? 0);
      };
    }
    this.events.onReady();
  }
  state(now) {
    this.events.onStateChange({ data: now });
  }
  /** What it was told to do with the video: its jumps, plays and pauses, in order. */
  told() {
    return this.calls.filter((call) => /^(seekTo|playVideo|pauseVideo)/.test(call));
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
  youtube.frameAnswers();
  for (const call of ['setPlaybackRate(1.5)', 'setVolume(40)', 'mute()']) {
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
  const timeless = new YouTubePlayable(element(), 'stand-in-id', false);
  await settle();
  youtube.frameAnswers();
  for (const nothing of [undefined, null, Number.NaN]) {
    youtube.getCurrentTime = () => nothing;
    assert.equal(timeless.currentTime, 0, `a ready player whose time is ${String(nothing)} says 0`);
    assert.doesNotThrow(() => timeless.currentTime.toFixed(1), 'and the room can write it');
  }
  youtube.getCurrentTime = () => 12.34;
  assert.equal(timeless.currentTime, 12.34, 'a real time is given as it is');
  timeless.destroy();

  /* --- a place, while nothing is to play: kept, said, and told to YouTube as it plays -------------------------------------------- */
  const [ENDED, PLAYING, PAUSED] = [0, 1, 2];
  /** A player of its own, its length known or not, and every place it said as it told the room of a jump (`seeked`: the room writes what it says then). */
  const made = async ({ autoPlay = false, length = 600, isLive = false } = {}) => {
    const video = new YouTubePlayable(element(), 'stand-in-id', autoPlay);
    await settle();
    const yt = youtube;
    Object.assign(yt.says, { getDuration: length, isLive });
    const written = [];
    video.addEventListener('seeked', () => written.push(video.currentTime));
    return { video, yt, written };
  };
  const plays = (video) => void video.play().catch(() => undefined);

  const left = await made();
  left.video.currentTime = 90;
  assert.equal(left.video.currentTime, 90, 'a place asked for while YouTube loads is where the player says it is');
  left.yt.frameAnswers();
  await settle();
  assert.deepEqual(left.yt.told(), [], 'a place kept for a video nobody asked to play is not told to YouTube: that would start it');
  assert.deepEqual([left.video.currentTime, left.video.paused], [90, true], 'ready, it waits paused and still says its place');
  plays(left.video);
  assert.deepEqual(left.yt.told(), ['seekTo(90, true)', 'playVideo()'], 'asked to play, it plays from its place');
  assert.equal(left.video.currentTime, 90, 'and says its place while YouTube still says the start');

  const starts = await made({ autoPlay: true });
  starts.video.currentTime = 90;
  starts.yt.frameAnswers();
  assert.deepEqual(starts.yt.told(), ['seekTo(90, true)', 'playVideo()'], 'made to play, it plays from its place as soon as YouTube is ready');

  const onItsWay = await made();
  onItsWay.yt.frameAnswers();
  plays(onItsWay.video);
  onItsWay.video.currentTime = 90;
  assert.deepEqual(onItsWay.yt.told(), ['playVideo()', 'seekTo(90, true)'], 'asked to play and still on its way: a jump is told at once');

  const still = await made();
  still.yt.frameAnswers();
  still.video.currentTime = 90;
  assert.equal(still.video.currentTime, 90, 'ready but never played: a jump is where it says it is');
  await settle();
  assert.deepEqual([still.yt.told(), still.written], [[], [90]], 'not told to YouTube, and the room hears of it with the new place');
  still.yt.state(PLAYING);
  assert.deepEqual(still.yt.told(), ['seekTo(90, true)'], "started by a press on YouTube's own key, it goes to its place");

  /* --- a jump once it has played: told at once, and said as done while YouTube still says the old time ------------------------------ */
  for (const [what, state] of [['playing', PLAYING], ['paused', PAUSED]]) {
    const { video, yt, written } = await made();
    yt.frameAnswers();
    plays(video);
    yt.state(PLAYING);
    if (state === PAUSED) yt.state(PAUSED);
    yt.calls.length = 0;
    yt.says.getCurrentTime = 12;
    video.currentTime = 90;
    assert.deepEqual(yt.told(), ['seekTo(90, true)'], `${what}: a jump goes straight to YouTube`);
    await settle();
    assert.deepEqual(written, [90], `${what}: the room writes the new place, though YouTube still says the old one`);
    yt.says.getCurrentTime = 90.2;
    assert.equal(video.currentTime, 90.2, `${what}: once it has landed, YouTube's own time`);
    yt.says.getCurrentTime = 12;
    assert.equal(video.currentTime, 12, `${what}: and from then on whatever YouTube says`);
    video.currentTime = 300;
    assert.equal(video.currentTime, 300, `${what}: a second jump is on its way`);
    const now = Date.now;
    Date.now = () => now() + 5000;
    assert.equal(video.currentTime, 12, `${what}: a jump YouTube never took is not believed for ever`);
    Date.now = now;
    video.destroy();
  }

  /* --- ended: a jump would start it again by itself ---------------------------------------------------------------------------------- */
  for (const [to, what] of [[5, 'a place'], [0, 'the top']]) {
    const { video, yt, written } = await made();
    yt.frameAnswers();
    plays(video);
    yt.state(PLAYING);
    yt.says.getCurrentTime = 600;
    yt.state(ENDED);
    assert.equal(video.ended, true, 'it has ended');
    yt.calls.length = 0;
    video.currentTime = to;
    await settle();
    assert.deepEqual([yt.told(), written, video.currentTime, video.ended, video.paused], [[], [to], to, false, true], `ended, then put at ${what}: it waits there, paused, no longer ended`);
    plays(video);
    assert.deepEqual(yt.told(), [`seekTo(${to}, true)`, 'playVideo()'], `and plays from ${what} when asked`);
    video.destroy();
  }

  /* --- past its end is its start, which is where YouTube goes ------------------------------------------------------------------------- */
  const longGone = await made({ length: 600 });
  longGone.video.currentTime = 50000;
  assert.equal(longGone.video.currentTime, 50000, 'its length is not known yet');
  longGone.yt.frameAnswers();
  await settle();
  assert.deepEqual([longGone.video.currentTime, longGone.written, longGone.yt.told()], [0, [0], []], 'a room left playing for hours waits at the start, and the room hears so');
  plays(longGone.video);
  longGone.yt.state(PLAYING);
  longGone.yt.says.getCurrentTime = 12;
  longGone.video.currentTime = 700;
  assert.deepEqual([longGone.video.currentTime, longGone.yt.told().at(-1)], [0, 'seekTo(0, true)'], 'and so does a jump past the end while it plays');
  longGone.video.currentTime = 600;
  assert.deepEqual([longGone.video.currentTime, longGone.yt.told().at(-1)], [600, 'seekTo(600, true)'], 'a jump to its very end (the bar pulled all the way) is its end, where YouTube ends it, not its start');
  const live = await made({ length: 600, isLive: true });
  live.yt.frameAnswers();
  // The room's clock runs on ahead of the edge YouTube knows of: past it is still the edge, never the start.
  live.video.currentTime = 630;
  assert.equal(live.video.currentTime, 630, "a place past a live broadcast's edge is not its start");
  for (const { video } of [left, starts, onItsWay, still, longGone, live]) video.destroy();

  /* --- taken away: an effect's clean-up can run after its player has gone ------------------------------------------------------ */
  for (const answered of [false, true]) {
    const gone = new YouTubePlayable(element(), 'stand-in-id', false);
    await settle();
    if (answered) youtube.frameAnswers();
    gone.destroy();
    for (const [what, say] of Object.entries(SAID)) assert.doesNotThrow(() => say(gone), `${what}, after the player was taken away (${answered ? 'it had been ready' : 'it never was ready'})`);
  }
  plain.destroy();

  console.log(`ok - ${Object.keys(SAID).length} things a room does to a YouTube video are safe before, while and after YouTube loads, what was asked for early arrives, and a place is kept until it plays`);
  process.exit(0);
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
