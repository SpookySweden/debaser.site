/*
 * DEBASER's phone worker: the pings (R1130-71; Luke's Q9 "Site's own web pings") and the asleep page (R1205-27; Luke's
 * Q14, 2026-12-05: "Yes, with the pings (Recommended)"). Registered on every phone page (app/lib/shell/asleep-worker.ts),
 * never inside the DEBASER Android app, and by PING THIS PHONE (app/lib/push/client.ts).
 *
 * It does three things and nothing else: shows a ping; opens the phone address a ping names when it is tapped; and when a
 * page cannot be loaded because the site is off (SERVER switched off: no answer at all, or the tunnel's "server down"
 * answer), shows the one page it keeps, /asleep. With no answer at all, a browser that keeps music offline is shown its
 * OFFLINE page instead, which the site's pages saved there (app/lib/offline/offline-page.ts; SPEC-listen-offline.md push 4).
 * Every page is asked of the site first and handed back as the site sent it; nothing else is cached, and nothing but page
 * loads (no data, pictures, scripts or sockets) ever passes through here.
 */

const SITE = self.location.origin;
const FALLBACK = '/m/notifications';
const STORE = 'debaser-asleep-v1';
const ASLEEP = '/asleep';
/** When the site last answered a page, for the asleep page's "IT LAST ANSWERED" line. */
const LAST = '/asleep/last';
/** Where a browser that keeps music offline saved its OFFLINE page (the site's pages write it; this only reads it). */
const OFFLINE_STORE = 'debaser-offline-v1';
const OFFLINE = '/offline';
/** What Cloudflare's tunnel answers when the computer behind it is off or not answering (502-504, 520-527, 530). */
const DOWN = new Set([502, 503, 504, 520, 521, 522, 523, 524, 525, 526, 527, 530]);

/** Only a phone address on this site is ever opened. */
function placeOf(url) {
  if (typeof url !== 'string' || !url.startsWith('/m') || url.startsWith('//')) return FALLBACK;
  return url;
}

/** Keeps a fresh asleep page; a failure (offline at install) leaves it for the next answered page to fetch. */
async function keepAsleepPage() {
  const store = await caches.open(STORE);
  await store.add(new Request(ASLEEP, { cache: 'reload' }));
}

/** Pages only: the browser is told that nothing else comes here, so scripts, pictures and data never wait for the worker. */
async function pagesOnly(event) {
  if (event.addRoutes) await event.addRoutes({ condition: { or: ['cors', 'no-cors', 'same-origin'].map((requestMode) => ({ requestMode })) }, source: 'network' });
}

self.addEventListener('install', (event) => {
  event.waitUntil(pagesOnly(event).catch(() => undefined));
  event.waitUntil(keepAsleepPage().catch(() => undefined).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const names = await caches.keys();
      await Promise.all(names.filter((name) => name.startsWith('debaser-asleep-') && name !== STORE).map((name) => caches.delete(name)));
      // The page is asked for while the worker starts, so a page load waits no longer than it did without it.
      if (self.registration.navigationPreload) await self.registration.navigationPreload.enable().catch(() => undefined);
      await self.clients.claim();
    })(),
  );
});

async function asleepPage() {
  const store = await caches.open(STORE);
  return (await store.match(ASLEEP)) || null;
}

async function offlinePage() {
  if (!(await caches.has(OFFLINE_STORE))) return null;
  return (await (await caches.open(OFFLINE_STORE)).match(OFFLINE)) || null;
}

/**
 * Which kept page a page load gets when the site can't give it one. The one place that chooses: a later page adds a
 * branch here, never a second fetch handler.
 *   why 'no-connection': no answer at all (this device offline, or the site gone without a word): OFFLINE where music is
 *     kept in this browser (Luke's B1, 2026-12-06), else /asleep.
 *   why 'server-down': the tunnel's down answer (DOWN): /asleep; OFFLINE only at its own address, which /asleep's key
 *     [ PLAY WHAT YOU KEPT ] opens (push 5).
 * Returns null when nothing is kept, so the caller hands back what it would have without the worker.
 */
async function keptPageFor(why, path) {
  if (why === 'no-connection') return (await offlinePage().catch(() => null)) || asleepPage().catch(() => null);
  if (why === 'server-down') return (path === OFFLINE && (await offlinePage().catch(() => null))) || asleepPage().catch(() => null);
  return null;
}

async function noteAnswered() {
  const store = await caches.open(STORE);
  await store.put(LAST, new Response(String(Date.now()), { headers: { 'content-type': 'text/plain' } }));
  if (!(await store.match(ASLEEP))) await keepAsleepPage();
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.mode !== 'navigate' || request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== SITE || url.pathname === ASLEEP || url.pathname.startsWith(`${ASLEEP}/`)) return;
  event.respondWith(
    (async () => {
      let answer;
      try {
        answer = (await event.preloadResponse) || (await fetch(request));
      } catch {
        // No answer at all: the site is off, or this phone is offline.
        return (await keptPageFor('no-connection', url.pathname)) || Response.error();
      }
      if (DOWN.has(answer.status)) return (await keptPageFor('server-down', url.pathname)) || answer;
      event.waitUntil(noteAnswered().catch(() => undefined));
      return answer;
    })(),
  );
});

self.addEventListener('push', (event) => {
  let ping = {};
  try {
    ping = event.data ? event.data.json() : {};
  } catch {
    ping = {};
  }
  const title = typeof ping.title === 'string' && ping.title !== '' ? ping.title.slice(0, 120) : 'DEBASER';
  const options = {
    body: typeof ping.body === 'string' ? ping.body.slice(0, 200) : '',
    tag: typeof ping.tag === 'string' ? ping.tag.slice(0, 120) : undefined,
    icon: '/app-icon-192.png',
    badge: '/app-icon-192.png',
    data: { url: placeOf(ping.url) },
  };
  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const target = new URL(placeOf(event.notification.data && event.notification.data.url), SITE).href;
  event.waitUntil(
    (async () => {
      const open = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      for (const client of open) {
        if (new URL(client.url).origin === SITE && 'focus' in client) {
          await client.focus();
          if ('navigate' in client) {
            try {
              await client.navigate(target);
              return;
            } catch {
              // An uncontrolled page cannot be navigated from here: a new window instead.
            }
          }
          break;
        }
      }
      await self.clients.openWindow(target);
    })(),
  );
});
