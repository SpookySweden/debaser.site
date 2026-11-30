/*
 * MEDIA IN ORDINARY TABS (0.9.5; SPEC-up-next.md step 8): put by the worker (tabwatch.js) in the top frame of ordinary tabs on the media
 * sites alone, and only while the reader's own switch is on. It tells the extension how many seconds of a video or sound played on this page,
 * with the page's address, its title and the thing's length. Nothing else: never a word of the page, never what is typed, never a cookie.
 *
 * Seconds are counted from the player itself: how far a playing video or sound moved between two of its own ticks (a jump is not play), from
 * events the browser made, never ones a page made up. A sound some sites play without putting it on the page (SoundCloud) is counted by the
 * browser's own media keys instead (`navigator.mediaSession` says playing), by the clock, while no player is on the page.
 */
(() => {
  if (window !== window.top || globalThis.debaserWatch !== undefined) return;
  globalThis.debaserWatch = true;
  /** Said every this many seconds of play, and whenever the page is left, hidden or moves to another address. */
  const EVERY = 10;
  const was = new WeakMap();
  let pending = { address: location.href.split('#')[0], title: '', length: null, seconds: 0 };
  let heardAt = 0;

  const say = () => {
    if (pending.seconds <= 0) return;
    const { address, title, length, seconds } = pending;
    pending = { ...pending, seconds: 0 };
    try {
      chrome.runtime.sendMessage({ see: 'watched', address, title, length, seconds: Math.round(seconds * 10) / 10 }).catch(() => undefined);
    } catch {
      // This copy of the extension has gone (updated, reloaded or switched off): nothing is said.
    }
  };

  /** The page moved to another address (a site that changes its page without loading one): what played before is said first, as before. */
  const here = () => {
    const now = location.href.split('#')[0];
    if (now !== pending.address) {
      say();
      pending = { address: now, title: '', length: null, seconds: 0 };
    }
  };

  const add = (seconds, length) => {
    here();
    pending.seconds += seconds;
    pending.title = document.title.slice(0, 200);
    if (length !== null) pending.length = length;
    if (pending.seconds >= EVERY) say();
  };

  document.addEventListener(
    'timeupdate',
    (event) => {
      const player = event.target;
      if (!event.isTrusted || !(player instanceof HTMLMediaElement)) return;
      const at = player.currentTime;
      const before = was.get(player);
      was.set(player, at);
      if (before === undefined || player.paused || player.seeking || player.muted || player.volume === 0) return;
      const moved = at - before;
      // A tick is a fraction of a second of play, up to a few at a fast speed: anything else is a jump.
      if (!(moved > 0 && moved <= 4)) return;
      heardAt = Date.now();
      add(moved, Number.isFinite(player.duration) && player.duration > 0 ? player.duration : null);
    },
    true,
  );
  for (const name of ['seeking', 'emptied', 'loadstart']) document.addEventListener(name, (event) => event.target instanceof HTMLMediaElement && was.delete(event.target), true);

  let tick = Date.now();
  setInterval(() => {
    here();
    // A sound not on the page: the browser's own media keys say it plays, and no player on the page was heard since the last look. By the
    // clock, since a tab in the background is looked at less often (a minute apart at most).
    const now = Date.now();
    const since = Math.min((now - tick) / 1000, 65);
    tick = now;
    if (navigator.mediaSession?.playbackState === 'playing' && now - heardAt > 1500 && document.querySelector('video,audio') === null) add(since, null);
  }, 1000);

  addEventListener('pagehide', say);
  document.addEventListener('visibilitychange', () => document.visibilityState === 'hidden' && say());
})();
