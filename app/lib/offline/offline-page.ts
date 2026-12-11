/**
 * OPENS WITH NO CONNECTION (SPEC-listen-offline.md push 4, card R1205-23; Luke's B1, 2026-12-06): once something is kept
 * in this browser, the OFFLINE page (`/offline`) is saved in it, with whose keep it may show and the site's own lettering,
 * and the site's one worker (`public/sw.js`) is there to hand it over when the site gives no answer.
 *
 * The page is saved afresh once a visit, so a deploy's newer one replaces it; nothing else is ever saved. Signed out: the
 * page stays, and shows nothing of anyone's. Never inside the DEBASER Android app, which has its own screen
 * (`wantsAsleepWorker`). A browser that refuses any of it (a private window) goes on as before.
 */
import { ASLEEP_WORKER, wantsAsleepWorker } from '../shell/asleep-worker';
import { keepStatus, subscribeKeep } from './keep-fetch';

export const OFFLINE_STORE = 'debaser-offline-v1';
export const OFFLINE_PAGE = '/offline';
/** The account whose keep the page shows; not there: nobody is signed in. */
export const OFFLINE_WHOSE = '/offline/whose';
export const OFFLINE_FACE = '/offline/face';

let started = false;
let saving: Promise<void> | null = null;
/** The account last noted (undefined: not looked yet). */
let noted: string | null | undefined;

/** The file of the site face's plain Latin letters (next/font's own file on this site), from the page's stylesheets. */
function faceAddress(): string | null {
  for (const sheet of Array.from(document.styleSheets)) {
    let rules: CSSRuleList;
    try {
      rules = sheet.cssRules;
    } catch {
      continue;
    }
    for (const rule of Array.from(rules)) {
      if (!(rule instanceof CSSFontFaceRule) || !/IBM Plex Mono/i.test(rule.style.getPropertyValue('font-family'))) continue;
      if (!/^U\+0{0,4}(-0{0,2}FF|\?\?)/i.test(rule.style.getPropertyValue('unicode-range'))) continue;
      const found = /url\(["']?([^"')]+\.woff2)["']?\)/.exec(rule.style.getPropertyValue('src'));
      if (!found) continue;
      // Written against the stylesheet's own address, or the site's.
      const address = new URL(found[1], sheet.href ?? window.location.href);
      if (address.origin === window.location.origin) return address.href;
    }
  }
  return null;
}

/** The page saved, the worker there: once a visit. */
async function savePage(): Promise<void> {
  await navigator.serviceWorker.register(ASLEEP_WORKER, { scope: '/' });
  const store = await caches.open(OFFLINE_STORE);
  const page = await fetch(OFFLINE_PAGE, { cache: 'reload' });
  if (!page.ok) return;
  await store.put(OFFLINE_PAGE, page);
  const face = faceAddress();
  const letters = face === null ? null : await fetch(face).catch(() => null);
  if (letters?.ok) await store.put(OFFLINE_FACE, letters);
}

async function noteWhose(account: string | null): Promise<void> {
  if (noted === account) return;
  noted = account;
  if (!(await caches.has(OFFLINE_STORE))) {
    noted = undefined;
    return;
  }
  const store = await caches.open(OFFLINE_STORE);
  if (noted === null) await store.delete(OFFLINE_WHOSE);
  else if (noted !== undefined) await store.put(OFFLINE_WHOSE, new Response(noted, { headers: { 'content-type': 'text/plain' } }));
}

function follow(): void {
  const status = keepStatus();
  const account = status.account;
  if (account === null || !status.loaded || !wantsAsleepWorker() || typeof caches === 'undefined') return;
  if (status.kept.length > 0 && saving === null) {
    saving = savePage()
      .catch(() => {
        // No connection just now, or refused: the next visit asks again.
      })
      .then(() => {
        noted = undefined;
        const now = keepStatus().account;
        return now === null ? undefined : noteWhose(now).catch(() => undefined);
      });
  } else void noteWhose(account).catch(() => undefined);
}

/** Starts following the keep (once a page): the music bar calls it. */
export function startOfflinePage(): void {
  if (started || typeof window === 'undefined') return;
  started = true;
  subscribeKeep(follow);
  follow();
}

/** Nobody is signed in: the saved page shows nothing kept. */
export function offlineSignedOut(): void {
  if (typeof caches === 'undefined') return;
  void noteWhose(null).catch(() => undefined);
}
