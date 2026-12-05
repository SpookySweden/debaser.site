/*
 * DEBASER's phone pings (R1130-71; Luke's Q9 "Site's own web pings"). Registered only when a member turns PING THIS PHONE
 * on (app/lib/push/client.ts). It does two things and nothing else: shows a ping, and opens the phone address a ping
 * names when it is tapped. It has no fetch handler and caches nothing, so every page loads from the site exactly as it
 * would without it.
 */

const SITE = self.location.origin;
const FALLBACK = '/m/notifications';

/** Only a phone address on this site is ever opened. */
function placeOf(url) {
  if (typeof url !== 'string' || !url.startsWith('/m') || url.startsWith('//')) return FALLBACK;
  return url;
}

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));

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
