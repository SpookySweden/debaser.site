/*
 * ROUNDS as the background of the site: framed with `?frame=1` by a page of our own origin. The few messages between the
 * two; opened by its own address the game has no host, and nothing here does anything.
 *
 * The site says { game: <what> }:    cover (it lies over the game now), play (it is gone again), set { id, value },
 *                                    ask, bye (the frame goes away)
 * The game says { rounds: <what> }:  ready, cannot { why }, state { online, paused }, settings { settings },
 *                                    key { key }
 * (`signal`, both ways, is far.js's: how two find each other when the site brings them together.)
 */

/** The frame holds the keyboard, so the site hears these only from here. */
const UP = ['Escape', 'Tab', 'F11'];

/** Who frames this page, if it is a page of ours that wants a background. */
function host() {
  if (!new URLSearchParams(location.search).has('frame')) return null;
  try { return parent !== window && parent.location.origin === location.origin ? parent : null; } catch { return null; }
}

/** `does`: what the site may ask for; `tells`: how the game stands, and what there is to set, both asked anew each time. */
export function makeHost({ does, tells }) {
  const site = host();
  const nothing = () => {};
  if (!site) return { ready: nothing, cannot: nothing, state: nothing, settings: nothing };
  const say = (what, more = {}) => site.postMessage({ rounds: what, ...more }, location.origin);
  const state = () => say('state', tells.state());
  const settings = () => say('settings', { settings: tells.settings() });
  const ready = () => { say('ready'); state(); settings(); };

  addEventListener('message', ({ source, origin, data }) => {
    if (source !== site || origin !== location.origin) return;
    if (data?.game === 'cover' || data?.game === 'play') { does.cover(data.game === 'cover'); state(); }
    else if (data?.game === 'set') { does.set(String(data.id), data.value); settings(); }
    else if (data?.game === 'ask') ready();
    else if (data?.game === 'bye') does.bye();
  });

  // Before anything else in the page hears them. In a text box TAB keeps its own work, and ESC leaves the box first.
  addEventListener('keydown', (event) => {
    if (!UP.includes(event.key)) return;
    // A screen that the browser itself has made full, only the browser can leave: that press stays its own.
    if (event.key === 'F11' && site.document.fullscreenElement === null && matchMedia('(display-mode: fullscreen)').matches) return;
    const box = event.target instanceof HTMLInputElement;
    if (box && event.key === 'Tab') return;
    event.preventDefault();
    event.stopImmediatePropagation();
    if (box && event.key === 'Escape') event.target.blur();
    else if (!event.repeat) say('key', { key: event.key });
  }, { capture: true });

  return { ready, state, settings, cannot: (why) => say('cannot', { why }) };
}
