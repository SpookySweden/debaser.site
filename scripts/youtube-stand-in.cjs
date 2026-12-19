/*
 * YouTube's player for the browser drives, stood in for: the script a drive serves for https://www.youtube.com/iframe_api, so
 * YouTube itself is never asked. One for all of them, and as unready as the real one. The pretend players the drives had before
 * handed out their functions at once and jumped at once, which hid the crash of 2026-12-19 for weeks (Luke: "the site is crashing
 * currently after a few seconds on it") and the room that lost its place.
 *
 * What it copies was watched in YouTube's own player on 2026-12-19 (I:\DEBASER\sessions\handovers\crash-cause-1213.md):
 *   - The page gets an object at once, with nothing on it but `destroy`. Its functions arrive, and `onReady` is said, when its
 *     frame answers: after half a second here, later or only when told if the page asks.
 *   - Ready, it is cued (5) and knows its length. It says no state until it is told something.
 *   - A jump is not done when it is asked for. The old time is said for a moment longer: 55 ms on a player that never played, 90
 *     on a paused one, 13 on one that plays or has ended.
 *   - A JUMP STARTS A PLAYER THAT NEVER PLAYED, OR HAS ENDED, by itself. `pauseVideo()` straight after the jump keeps it still,
 *     at the new place. A paused one stays paused.
 *   - A jump past the end goes to the start, in whatever state it was.
 *
 * Set by a drive before the page's scripts (`context.addInitScript`):
 *   window.__youtubeAnswers    how long a player takes to answer, in ms, or 'when told' (`answer()` below); 500 if left out
 *   window.__youtubeRefuses    the error number it refuses the video with instead of getting ready
 *   window.__youtubeNoTime     how long after answering it has no time to say (`getCurrentTime()` gives nothing), in ms; 0 if left out
 *   window.__youtubeLength     the video's length in seconds; 600 if left out
 *
 * `window.__yt` holds every player made, in order: `calls` (what the page asked of it, in words), `said` (the states it told the
 * page), `answered`, `answer()`, `state()` ({ time, playing, paused, started, volume, muted, rate, gone }), and `press.play()`,
 * `press.pause()`, `press.seek(seconds)`: a press inside YouTube's own player, which is not one of the page's `calls`.
 */

const YOUTUBE_STAND_IN = `(() => {
  const STATE = { unstarted: -1, ended: 0, playing: 1, paused: 2, buffering: 3, cued: 5 };
  window.__yt = [];

  function Player(element, options) {
    const player = this;
    const events = options.events ?? {};
    const length = window.__youtubeLength ?? 600;
    const held = { videoId: options.videoId, calls: [], said: [], answered: false };
    let state = STATE.cued, base = 0, since = 0, rate = 1, volume = 100, muted = false;
    let started = false, gone = false, timeFrom = 0;
    /** What it was last told, or took upon itself after a jump. */
    let wants = null;
    /** What is still on its way. */
    const coming = { jump: 0, start: 0, pause: 0, end: 0 };

    const running = () => state === STATE.playing;
    const now = () => (running() ? Math.min(length, base + ((performance.now() - since) / 1000) * rate) : base);
    const stands = (at) => { base = at; since = performance.now(); };
    const enter = (next) => {
      stands(now());
      state = next;
      clearTimeout(coming.end);
      if (running()) {
        started = true;
        coming.end = setTimeout(() => { stands(length); enter(STATE.ended); }, ((length - base) / rate) * 1000);
      }
      held.said.push(next);
      events.onStateChange?.({ data: next });
    };
    const later = (what, ms, act) => {
      clearTimeout(coming[what]);
      coming[what] = setTimeout(() => { coming[what] = 0; if (!gone) act(); }, ms);
    };
    const drop = (what) => { clearTimeout(coming[what]); coming[what] = 0; };
    /** It loads, then it plays: 'plays' ms from now. */
    const start = (loads, plays) => later('start', loads, () => {
      if (state === STATE.ended) stands(0);
      if (state === STATE.cued) enter(STATE.unstarted);
      enter(STATE.buffering);
      later('start', plays - loads, () => enter(STATE.playing));
    });

    const play = () => {
      wants = 'play';
      drop('pause');
      if (coming.jump !== 0 && state === STATE.ended) return;
      if (!running() && state !== STATE.buffering) start(started ? 8 : 50, started ? 290 : 500);
    };
    const pause = () => {
      wants = 'pause';
      drop('start');
      if (running() || state === STATE.buffering) later('pause', 6, () => enter(started ? STATE.paused : STATE.unstarted));
    };
    const seek = (seconds) => {
      const before = state;
      const never = !started;
      if (never || before === STATE.ended) wants = 'play';
      later('jump', never ? 55 : before === STATE.paused ? 90 : 13, () => {
        stands(seconds >= length ? 0 : Math.max(0, seconds));
        if (never) {
          if (state === STATE.cued) enter(STATE.unstarted);
          if (wants === 'play' && coming.start === 0 && !running()) start(550, 1020);
        } else if (before === STATE.ended) {
          enter(STATE.playing);
          if (wants === 'pause') enter(STATE.paused);
          else { enter(STATE.buffering); later('start', 300, () => enter(STATE.playing)); }
        } else if (running()) {
          enter(STATE.buffering);
          later('start', 300, () => enter(STATE.playing));
        }
      });
    };

    const told = (name, act) => (...given) => { held.calls.push(name + '(' + given.join(', ') + ')'); return act(...given); };
    player.destroy = () => { gone = true; stands(now()); state = STATE.unstarted; for (const what of Object.keys(coming)) drop(what); };
    held.answer = () => {
      if (gone || held.answered) return;
      held.answered = true;
      if (window.__youtubeRefuses !== undefined) { events.onError?.({ data: window.__youtubeRefuses }); return; }
      timeFrom = performance.now() + (window.__youtubeNoTime ?? 0);
      Object.assign(player, {
        playVideo: told('playVideo', play),
        pauseVideo: told('pauseVideo', pause),
        seekTo: told('seekTo', seek),
        setVolume: told('setVolume', (next) => { volume = next; }),
        mute: told('mute', () => { muted = true; }),
        unMute: told('unMute', () => { muted = false; }),
        setPlaybackRate: told('setPlaybackRate', (next) => { stands(now()); rate = next; }),
        getCurrentTime: () => (performance.now() >= timeFrom ? now() : undefined),
        getDuration: () => length,
        getPlayerState: () => state,
        getVideoData: () => ({ isLive: false, video_id: options.videoId }),
      });
      events.onReady?.({ target: player });
    };
    held.state = () => ({ time: now(), playing: running(), paused: !running(), started, volume, muted, rate, gone });
    held.press = { play, pause, seek };

    const frame = document.createElement('iframe');
    frame.setAttribute('data-stand-in-youtube', options.videoId ?? '');
    element.replaceWith(frame);
    window.__yt.push(held);
    const answers = window.__youtubeAnswers ?? 500;
    if (answers !== 'when told') setTimeout(held.answer, answers);
  }

  window.YT = { PlayerState: STATE, Player };
  window.onYouTubeIframeAPIReady?.();
})()`;

/**
 * Serves the stand-in to every page of `context` in YouTube's place, with the two other things a room asks of YouTube: a video's
 * title and its stills. `title` is what every video is called.
 */
async function standInForYouTube(context, { title = 'A YOUTUBE VIDEO' } = {}) {
  await context.route(/^https:\/\/www\.youtube\.com\/iframe_api/, (route) => route.fulfill({ status: 200, contentType: 'text/javascript', body: YOUTUBE_STAND_IN }));
  await context.route(/^https:\/\/www\.youtube\.com\/oembed/, (route) =>
    route.fulfill({ status: 200, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: JSON.stringify({ title, width: 640, height: 360 }) }),
  );
  await context.route(/^https:\/\/(i\.ytimg\.com|www\.youtube-nocookie\.com)\//, (route) => route.fulfill({ status: 404, body: '' }));
}

module.exports = { YOUTUBE_STAND_IN, standInForYouTube };
