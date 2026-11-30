/*
 * HEAR (0.9.3; Luke, 2026-11-30, to "HEAR without Edge's share strip: the extension needs one more permission ... Build it, and when?": "Yes,
 * build it now"; SPEC-seeing-machine decision 85). The sound graph on debaser.site can't hear a YouTube, Vimeo or Twitch player by itself.
 * The browser's own "share this tab" prompt can give it the tab's sound, but leaves a big "sharing this tab" strip up (Luke, 2026-11-29:
 * "jarring"). An extension may take a tab's sound with no strip (chrome.tabCapture), but only after the reader presses its toolbar key on
 * that tab: the browser itself holds to that, and so does this file.
 *
 * Its lines:
 * - only a debaser.site page, the tab's top frame, asks, and only for its own tab; nothing is taken until the reader presses the toolbar key
 *   on that tab while the page asks (the first press also asks the browser's leave, `tabCapture`, once);
 * - the sound goes to the extension's own hidden page (off.html), which plays it back out (taking it silences the tab) and measures it;
 * - the page is sent 128 numbers about 30 times a second, how loud each band of pitch is, and never the sound: nothing is recorded, kept or
 *   sent anywhere else;
 * - the page gone (closed, reloaded, moved on) or its STOP, the listening stops.
 * Edge and Chrome only: Firefox has no tabCapture and no hidden page, and keeps the browser's own share.
 */
import { SITE } from './sites.js';

/** Bands of pitch handed to the page: the sound graph's own analyser size (FFT 256) halved. */
const LEVELS = 128;
const level = (value) => Math.max(0, Math.min(255, Math.round(Number(value) || 0)));
/** The page asking to hear, by tab: its line, while it is open. */
const lines = new Map();
/** The tab being heard, or null. */
let hearing = null;
const pressedKey = (tab) => 'hear-pressed:' + tab;

const say = (port, message) => {
  try {
    port.postMessage(message);
  } catch {
    // The page went as it was told.
  }
};

/** Whether the reader pressed the toolbar key on this tab, while a debaser.site page there asked; kept while the browser is open. */
async function wasPressed(tab) {
  return (await chrome.storage.session.get(pressedKey(tab)))[pressedKey(tab)] === true;
}

const able = () => chrome.tabCapture?.getMediaStreamId !== undefined && chrome.offscreen?.createDocument !== undefined;

/** Whether a page in this tab is asking to hear: the toolbar key then hears it, instead of opening the panel. */
export const wantsHearing = (tab) => lines.has(tab) && hearing !== tab && able();

/**
 * One start at a time (a double press, or a press and an ask together, would make the hidden page twice). The first in line, when the
 * worker wakes: a hidden page left from before it slept, hearing for nobody, is closed.
 */
let queue = Promise.resolve().then(() => closeOff());
const startFor = (tab) => (queue = queue.then(() => startOnce(tab), () => startOnce(tab)));

async function startOnce(tab) {
  const port = lines.get(tab);
  if (port === undefined) return;
  if (hearing === tab) return say(port, { see: 'hear', on: true });
  let id;
  try {
    id = await new Promise((resolve, reject) => chrome.tabCapture.getMediaStreamId({ targetTabId: tab }, (got) => (chrome.runtime.lastError ? reject(new Error(chrome.runtime.lastError.message)) : resolve(got))));
  } catch {
    // The browser's own rule: the press no longer counts on this page (another site since, a new tab). One more press.
    await chrome.storage.session.remove(pressedKey(tab));
    return say(port, { see: 'hear', on: false, why: 'press' });
  }
  // Another tab was being heard: its page is told it ended (its key comes back), then it is let go.
  if (hearing !== null && hearing !== tab) {
    const before = lines.get(hearing);
    if (before !== undefined) say(before, { see: 'hear', on: false, why: 'ended' });
    await stopFor(hearing);
  }
  try {
    if (!(await chrome.offscreen.hasDocument())) await chrome.offscreen.createDocument({ url: 'off.html', reasons: ['USER_MEDIA'], justification: "Measures how loud a debaser.site tab is, for its sound graph, after the reader's press." });
    const started = await chrome.runtime.sendMessage({ to: 'hear-off', start: id });
    if (started?.ok !== true) throw new Error('not started');
  } catch {
    await closeOff();
    return say(port, { see: 'hear', on: false, why: 'failed' });
  }
  // The page went while it started: nobody to hear for.
  if (lines.get(tab) !== port) {
    await chrome.runtime.sendMessage({ to: 'hear-off', stop: true }).catch(() => undefined);
    return closeOff();
  }
  hearing = tab;
  say(port, { see: 'hear', on: true });
}

async function closeOff() {
  if (chrome.offscreen?.hasDocument === undefined) return;
  if (await chrome.offscreen.hasDocument().catch(() => false)) await chrome.offscreen.closeDocument().catch(() => undefined);
}

async function stopFor(tab) {
  lines.delete(tab);
  if (hearing !== tab) return;
  hearing = null;
  await chrome.runtime.sendMessage({ to: 'hear-off', stop: true }).catch(() => undefined);
  await closeOff();
}

/** The toolbar key pressed on a tab whose page asks: the browser's leave (asked once, on this press), then the tab's sound. */
export async function hearOnPress(tab) {
  const port = lines.get(tab.id);
  // First, while the press still counts as the reader's: a leave already given is given again at once, with no box.
  const allowed = await chrome.permissions.request({ permissions: ['tabCapture'] }).catch(() => false);
  if (port === undefined) return;
  if (!allowed) return say(port, { see: 'hear', on: false, why: 'refused' });
  await chrome.storage.session.set({ [pressedKey(tab.id)]: true });
  await startFor(tab.id);
}

/** A debaser.site page's line, asking to hear its own tab. */
export function hearLine(port) {
  if (port.name !== 'hear' || port.sender?.origin !== SITE || port.sender.tab?.id === undefined || port.sender.frameId !== 0) return port.disconnect();
  const tab = port.sender.tab.id;
  const before = lines.get(tab);
  if (before !== undefined && before !== port) before.disconnect();
  lines.set(tab, port);
  // The page gone: the listening stops, and its press goes with it (a page that comes next presses again). A line already replaced
  // (the page reloaded, its old line's goodbye late) leaves the new one be.
  port.onDisconnect.addListener(() => {
    if (lines.get(tab) !== port) return;
    void chrome.storage.session.remove(pressedKey(tab));
    void stopFor(tab);
  });
  port.onMessage.addListener((message) => {
    if (message?.see === 'stop') return void stopFor(tab).then(() => port.disconnect());
    if (message?.see !== 'hear') return;
    void (async () => {
      if (!able()) return say(port, { see: 'hear', on: false, why: 'unable' });
      if (hearing === tab) return say(port, { see: 'hear', on: true });
      if (!(await wasPressed(tab))) return say(port, { see: 'hear', on: false, why: 'press' });
      await startFor(tab);
    })();
  });
}

/** What the hidden page says: the levels, to the one page being heard; or that the sound ended (the tab closed, or went elsewhere). */
export function hearFromOff(message, sender) {
  if (sender.id !== chrome.runtime.id || sender.url !== chrome.runtime.getURL('off.html')) return false;
  const line = hearing === null ? undefined : lines.get(hearing);
  if (message.see === 'hear-levels' && Array.isArray(message.levels) && line !== undefined) {
    try {
      line.postMessage({ see: 'levels', levels: message.levels.slice(0, LEVELS).map(level) });
    } catch {
      // The page has just gone; its goodbye stops the listening.
    }
    return true;
  }
  if (message.see === 'hear-ended' && hearing !== null) {
    const tab = hearing;
    hearing = null;
    void closeOff();
    if (line !== undefined) say(line, { see: 'hear', on: false, why: 'ended' });
    void chrome.storage.session.remove(pressedKey(tab));
    return true;
  }
  return false;
}

chrome.tabs.onRemoved.addListener((tab) => void chrome.storage.session.remove(pressedKey(tab)));
