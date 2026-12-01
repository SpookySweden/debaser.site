/*
 * + ROOM in OWN EYE (0.9.6; BROWSER HOOKED IN stage 3, SPEC-browser-hooked-in.md; Luke, 2026-11-30: "the media button is basically hidden and
 * obscured ... easily adding to a room or queue, maybe even with a button added next to media within a site to make it more visible"). The
 * house draws this key on its own copy of a page (app/lib/seeing/hook.ts); a page OWN EYE shows is the real page, so only the extension can
 * draw it there. When BROWSER's page asks (`room-keys` on its held line), a `+ ROOM` key goes on the top right corner of each big player in
 * the one frame BROWSER made in that tab, never anywhere else. A real press (the browser's own event, never the page's script) says only that
 * player's address, and the worker hands it to BROWSER's page in that tab alone; what BROWSER's page answers is written on the key.
 * Nothing of the page is read but its players' addresses and boxes; nothing is kept but the per-tab look BROWSER asked for.
 */

/** Per tab, in the session's storage (the worker sleeps): the look BROWSER's page asked for, put again on each page the frame goes to. */
export const roomKeysKey = (tab) => 'roomKeys:' + tab;
const COLOUR = /^#[0-9a-f]{6}$/i;
/** Most an address may be, as BROWSER's page takes it. */
export const ADDRESS_MOST = 4000;
const WORDS_MOST = 120;

/** BROWSER's `room-keys`, as data the page script may be given: on, where a press sends, two colours. Null for anything else. */
export function roomKeysLook(message) {
  if (typeof message?.on !== 'boolean') return null;
  if (!message.on) return { on: false };
  if (!['play', 'queue'].includes(message.place) || !COLOUR.test(message.ink ?? '') || !COLOUR.test(message.paper ?? '')) return null;
  return { on: true, place: message.place, ink: message.ink, paper: message.paper };
}

/** An address a key may say: http(s), at most ADDRESS_MOST long. */
export const keyAddress = (address) => typeof address === 'string' && address.length <= ADDRESS_MOST && /^https?:\/\//i.test(address);

/** BROWSER's `room-said`, as data for the page: which key, its words (at most 120), whether it is a fault. Null for anything else. */
export function roomSaid(message) {
  if (!keyAddress(message?.address) || typeof message.words !== 'string' || typeof message.fault !== 'boolean') return null;
  return { address: message.address, words: message.words.replace(/\s+/g, ' ').trim().slice(0, WORDS_MOST), fault: message.fault };
}

/** Run inside the framed page (the extension's own world): the keys put, placed again as the page changes, or all taken away. */
export function roomKeysPage(look, host) {
  // Still the site the worker checked against the never-list a moment ago, or nothing.
  if (location.host !== host) return false;
  const NAME = 'debaser-room-key';
  const held = (globalThis.debaserRoomKeys ??= { look: null, bound: false, keys: [], address: new WeakMap(), said: new Map(), observer: null, later: 0, resize: 0 });
  held.look = look;
  // The same players lens.js's MEDIA finds: a video or sound of the page's own, or a YouTube, Vimeo or Twitch player in a frame.
  const PLATFORM = /^https:\/\/(?:(?:www\.|m\.)?youtube(?:-nocookie)?\.com\/(?:watch\?|embed\/|live\/|shorts\/)|youtu\.be\/|(?:www\.|player\.)?vimeo\.com\/(?:video\/)?\d|(?:www\.)?twitch\.tv\/videos\/\d)/i;
  const usable = (address) => (typeof address === 'string' && address.length <= 4000 && /^https?:\/\//i.test(address) ? address : null);
  const addressOf = (element) => {
    if (element instanceof HTMLIFrameElement) return PLATFORM.test(element.src) ? usable(element.src) : null;
    if (!(element instanceof HTMLMediaElement)) return null;
    return usable(element.currentSrc) ?? (element.hasAttribute('src') ? usable(element.src) : null) ?? usable(element.querySelector('source[src]')?.src);
  };
  const own = (node) => node instanceof Element && node.localName === NAME;
  const dress = (key) => {
    const now = held.look;
    if (now?.on !== true) return;
    const said = held.said.get(held.address.get(key)) ?? null;
    const fault = said?.fault === true;
    key.textContent = said?.words ?? '+ ROOM';
    key.title = (now.place === 'play' ? 'A press plays this in your room now' : 'A press adds this to the queue, after what is waiting') + ': the MEDIA tray says which, and changes it.';
    const style = {
      all: 'initial', position: 'absolute', 'z-index': '2147483647', display: 'block', 'box-sizing': 'border-box', 'max-width': key.dataset.wide + 'px',
      padding: '2px 6px', border: '2px solid ' + now.ink, background: fault ? now.ink : now.paper, color: fault ? now.paper : now.ink,
      'font-weight': 'bold', 'font-size': '12px', 'line-height': '1.4', 'font-family': 'monospace', 'white-space': 'normal', cursor: 'pointer',
      left: '0px', top: key.dataset.top + 'px',
    };
    key.removeAttribute('style');
    for (const [name, value] of Object.entries(style)) key.style.setProperty(name, value, 'important');
    key.style.setProperty('left', Math.max(0, Number(key.dataset.right) - key.offsetWidth) + 'px', 'important');
  };
  held.dress = dress;
  const place = () => {
    for (const key of held.keys) key.remove();
    held.keys = [];
    if (held.look?.on !== true) return;
    for (const element of document.querySelectorAll('video, audio, iframe')) {
      if (held.keys.length >= 20) break;
      const address = addressOf(element);
      const box = element.getBoundingClientRect();
      // Big ones only: a small player is a thumbnail or the page's own little one, and a key would cover its controls.
      if (address === null || box.width < 200 || box.height < 90) continue;
      const key = document.createElement(NAME);
      key.setAttribute('role', 'button');
      key.setAttribute('tabindex', '0');
      key.dataset.right = String(Math.round(box.right + window.scrollX - 6));
      key.dataset.top = String(Math.round(box.top + window.scrollY + 6));
      key.dataset.wide = String(Math.round(box.width - 12));
      // The address is kept here, out of the page's reach: a page that changes the key's attributes can't change what a press says.
      held.address.set(key, address);
      // Outside the page's body, so no lens or ERASE takes it for the page's.
      document.documentElement.append(key);
      dress(key);
      held.keys.push(key);
    }
  };
  held.place = place;
  if (!held.bound) {
    held.bound = true;
    const press = (event) => {
      const key = event.target instanceof Element ? event.target.closest(NAME) : null;
      if (key === null || !held.keys.includes(key)) return;
      // Tab and every other key go on as ever, so the keyboard can leave a key.
      if (event.type === 'keydown' && event.key !== 'Enter' && event.key !== ' ') return;
      // Nothing of a press on a key reaches the page or its player.
      event.preventDefault();
      event.stopImmediatePropagation();
      if (event.type !== 'click' && event.type !== 'keydown') return;
      // The browser's own event only: a page's script can make a click, never a trusted one.
      if (!event.isTrusted || (event.type === 'keydown' && event.key !== 'Enter' && event.key !== ' ')) return;
      const address = held.address.get(key);
      held.said.set(address, { words: 'SENDING...', fault: false });
      dress(key);
      try {
        chrome.runtime.sendMessage({ see: 'room-key', address }).catch(() => undefined);
      } catch {
        // This copy of the extension has gone (updated or reloaded): the key says nothing more.
      }
    };
    for (const type of ['click', 'keydown', 'pointerdown', 'pointerup', 'mousedown', 'mouseup']) window.addEventListener(type, press, true);
    window.addEventListener('resize', () => {
      if (held.look?.on !== true) return;
      clearTimeout(held.resize);
      held.resize = setTimeout(() => held.place(), 150);
    });
  }
  if (look.on !== true) {
    held.observer?.disconnect();
    held.observer = null;
    clearTimeout(held.later);
    held.later = 0;
    place();
    return true;
  }
  if (held.observer === null) {
    // A page that puts players in later, or moves them: placed again, at most once per 700 ms. Not put off by each change, or a page that never
    // stops changing would never get its keys. Our own keys coming and going are not news.
    held.observer = new MutationObserver((changes) => {
      if (held.later !== 0 || changes.every((change) => own(change.target) || ([...change.addedNodes].every(own) && [...change.removedNodes].every(own)))) return;
      held.later = setTimeout(() => {
        held.later = 0;
        held.place();
      }, 700);
    });
    held.observer.observe(document, { childList: true, subtree: true, attributes: true, attributeFilter: ['src'] });
  }
  place();
  return true;
}

/** Run inside the framed page: BROWSER's answer, written on the key(s) for that address. */
export function roomSaidPage(said, host) {
  if (location.host !== host) return false;
  const held = globalThis.debaserRoomKeys;
  if (held === undefined) return false;
  held.said.set(said.address, { words: said.words, fault: said.fault });
  for (const key of held.keys) if (held.address.get(key) === said.address) held.dress(key);
  return true;
}
